import { describe, expect, it } from "vitest";
import type { ExclusionRule, Participant } from "../../types";
import { checkFeasibility } from "../feasibility";
import { repairMatchingAfterDropout } from "../repair";
import { solveFairMatching } from "../solver";

function makeParticipants(names: string[]): Participant[] {
  return names.map((name, idx) => ({
    id: `p-${idx + 1}`,
    name,
    timezone: "UTC",
    status: "active",
    revealToken: `tok-${idx + 1}`,
    hasRevealed: false,
    assignmentVersion: 1,
    wishlist: [],
    updatedAt: "2026-12-01T00:00:00.000Z",
  }));
}

function validateCycleCover(
  assignments: Array<{ giverId: string; receiverId: string }>,
  activeIds: string[],
  exclusions: ExclusionRule[],
  minCycleLength: 2 | 3
) {
  expect(assignments).toHaveLength(activeIds.length);
  const givers = new Set(assignments.map((a) => a.giverId));
  const receivers = new Set(assignments.map((a) => a.receiverId));
  expect(givers.size).toBe(activeIds.length);
  expect(receivers.size).toBe(activeIds.length);

  const map = new Map(assignments.map((a) => [a.giverId, a.receiverId]));
  for (const id of activeIds) {
    const rec = map.get(id);
    expect(rec).toBeDefined();
    expect(rec).not.toBe(id);
    if (minCycleLength >= 3) {
      expect(map.get(rec!)).not.toBe(id);
    }
    for (const rule of exclusions) {
      if (rule.giverId === id && rule.receiverId === rec) {
        throw new Error(`Violated exclusion ${rule.giverId} -> ${rule.receiverId}`);
      }
      if (rule.bidirectional && rule.receiverId === id && rule.giverId === rec) {
        throw new Error(`Violated bidirectional exclusion ${rule.receiverId} -> ${rule.giverId}`);
      }
    }
  }
}

describe("Feasibility Checker", () => {
  it("detects Hall bottleneck when a subgroup has fewer allowed targets than members", () => {
    const participants = makeParticipants(["Alex", "Bea", "Carlos", "Dana", "Eli"]);
    // Alex, Bea, Carlos can only gift to {Alex, Bea} (3 givers -> 2 targets),
    // while Dana & Eli exchange among {Carlos, Dana, Eli} so everyone has >=1 in/out degree.
    const exclusions: ExclusionRule[] = [
      { id: "e1", giverId: "p-1", receiverId: "p-3", bidirectional: false },
      { id: "e2", giverId: "p-1", receiverId: "p-4", bidirectional: false },
      { id: "e3", giverId: "p-1", receiverId: "p-5", bidirectional: false },
      { id: "e4", giverId: "p-2", receiverId: "p-3", bidirectional: false },
      { id: "e5", giverId: "p-2", receiverId: "p-4", bidirectional: false },
      { id: "e6", giverId: "p-2", receiverId: "p-5", bidirectional: false },
      { id: "e7", giverId: "p-3", receiverId: "p-4", bidirectional: false },
      { id: "e8", giverId: "p-3", receiverId: "p-5", bidirectional: false },
    ];
    const report = checkFeasibility(participants, exclusions, 2);
    expect(report.feasible).toBe(false);
    expect(report.issues.some((i) => i.code === "HALL_BOTTLENECK")).toBe(true);
  });

  it("detects cycle-length conflict when only 2-cycles are possible under minCycleLength=3", () => {
    const participants = makeParticipants(["A", "B", "C", "D"]);
    // Allow only A<->B and C<->D
    const exclusions: ExclusionRule[] = [
      { id: "e1", giverId: "p-1", receiverId: "p-3", bidirectional: true },
      { id: "e2", giverId: "p-1", receiverId: "p-4", bidirectional: true },
      { id: "e3", giverId: "p-2", receiverId: "p-3", bidirectional: true },
      { id: "e4", giverId: "p-2", receiverId: "p-4", bidirectional: true },
    ];
    const report2 = checkFeasibility(participants, exclusions, 2);
    expect(report2.feasible).toBe(true);

    const report3 = checkFeasibility(participants, exclusions, 3);
    expect(report3.feasible).toBe(false);
    expect(report3.issues[0]?.code).toBe("CYCLE_LENGTH_CONFLICT");
  });
});

describe("Fair Constrained Solver", () => {
  it("produces valid assignments respecting bidirectional exclusions and no 2-cycles", () => {
    const participants = makeParticipants([
      "Alice",
      "Bob",
      "Carol",
      "Dave",
      "Eve",
      "Frank",
    ]);
    const exclusions: ExclusionRule[] = [
      { id: "e1", giverId: "p-1", receiverId: "p-2", bidirectional: true },
      { id: "e2", giverId: "p-3", receiverId: "p-4", bidirectional: true },
      { id: "e3", giverId: "p-5", receiverId: "p-6", bidirectional: true },
    ];

    for (let run = 0; run < 10; run++) {
      const res = solveFairMatching(participants, exclusions, 3);
      expect(res.ok).toBe(true);
      validateCycleCover(
        res.assignments!,
        participants.map((p) => p.id),
        exclusions,
        3
      );
    }
  });
});

describe("Minimal-Change Dropout Repair", () => {
  it("uses direct bypass (1 change only) when W -> Y is permitted", () => {
    const participants = makeParticipants(["A", "B", "C", "D", "E"]);
    const previousEdges = new Map<string, string>([
      ["p-1", "p-2"],
      ["p-2", "p-3"],
      ["p-3", "p-4"],
      ["p-4", "p-5"],
      ["p-5", "p-1"],
    ]);

    // p-2 (B) drops out -> p-1 (A) should bypass directly to p-3 (C)
    const repaired = repairMatchingAfterDropout(
      participants,
      [],
      previousEdges,
      "p-2",
      3
    );

    expect(repaired.feasible).toBe(true);
    expect(repaired.strategy).toBe("direct-bypass");
    expect(repaired.changedGiverIds).toEqual(["p-1"]);
    expect(repaired.unchangedGiverIds).toHaveLength(3);
    validateCycleCover(
      repaired.assignments!,
      ["p-1", "p-3", "p-4", "p-5"],
      [],
      3
    );
  });

  it("finds minimal-change repair via Hungarian / cycle-repair when direct bypass W -> Y is blocked", () => {
    const participants = makeParticipants(["A", "B", "C", "D", "E", "F", "G"]);
    const exclusions: ExclusionRule[] = [
      // Block A <-> C so direct bypass after B drops out is forbidden
      { id: "e1", giverId: "p-1", receiverId: "p-3", bidirectional: true },
    ];
    // Cycle 1: A->B->C->D->A and Cycle 2: E->F->G->E
    // When B drops out and A<->C is blocked, optimal repair changes only 2 edges (A->E and G->C)
    // and preserves 4 edges (C->D, D->A, E->F, F->G)!
    const previousEdges = new Map<string, string>([
      ["p-1", "p-2"],
      ["p-2", "p-3"],
      ["p-3", "p-4"],
      ["p-4", "p-1"],
      ["p-5", "p-6"],
      ["p-6", "p-7"],
      ["p-7", "p-5"],
    ]);

    const repaired = repairMatchingAfterDropout(
      participants,
      exclusions,
      previousEdges,
      "p-2",
      3
    );

    expect(repaired.feasible).toBe(true);
    expect(repaired.changedGiverIds).toHaveLength(2);
    expect(repaired.unchangedGiverIds).toHaveLength(4);
    validateCycleCover(
      repaired.assignments!,
      ["p-1", "p-3", "p-4", "p-5", "p-6", "p-7"],
      exclusions,
      3
    );
  });

  it("handles dropout from a 2-cycle (W <-> X) cleanly", () => {
    const participants = makeParticipants(["A", "B", "C", "D", "E"]);
    const previousEdges = new Map<string, string>([
      ["p-1", "p-2"],
      ["p-2", "p-1"],
      ["p-3", "p-4"],
      ["p-4", "p-5"],
      ["p-5", "p-3"],
    ]);

    const repaired = repairMatchingAfterDropout(
      participants,
      [],
      previousEdges,
      "p-2",
      2
    );

    expect(repaired.feasible).toBe(true);
    expect(repaired.changedGiverIds.length).toBe(2);
    expect(repaired.unchangedGiverIds.length).toBe(2);
    validateCycleCover(
      repaired.assignments!,
      ["p-1", "p-3", "p-4", "p-5"],
      [],
      2
    );
  });
});
