import type { ExclusionRule, Participant, RepairResult } from "../types";
import { buildCompatibilityGraph, checkFeasibility } from "./feasibility";

const INF = 1e9;

/**
 * Exact O(n^3) Hungarian (Jonker-Volgenant potential) algorithm for
 * minimum-weight perfect bipartite assignment on an n x n cost matrix.
 */
function hungarianMinCost(cost: number[][]): {
  totalCost: number;
  assignment: number[];
} {
  const n = cost.length;
  const u = new Array<number>(n + 1).fill(0);
  const v = new Array<number>(n + 1).fill(0);
  const p = new Array<number>(n + 1).fill(0);
  const way = new Array<number>(n + 1).fill(0);

  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array<number>(n + 1).fill(INF);
    const used = new Array<boolean>(n + 1).fill(false);

    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = INF;
      let j1 = 0;

      for (let j = 1; j <= n; j++) {
        if (!used[j]) {
          const cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
          if (cur < minv[j]) {
            minv[j] = cur;
            way[j] = j0;
          }
          if (minv[j] < delta) {
            delta = minv[j];
            j1 = j;
          }
        }
      }

      for (let j = 0; j <= n; j++) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else {
          minv[j] -= delta;
        }
      }
      j0 = j1;
    } while (p[j0] !== 0);

    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0 !== 0);
  }

  const assignment = new Array<number>(n).fill(-1);
  for (let j = 1; j <= n; j++) {
    if (p[j] > 0) {
      assignment[p[j] - 1] = j - 1;
    }
  }

  let totalCost = 0;
  for (let i = 0; i < n; i++) {
    const j = assignment[i];
    if (j === -1 || cost[i][j] >= INF / 2) {
      return { totalCost: INF, assignment };
    }
    totalCost += cost[i][j];
  }

  return { totalCost, assignment };
}

/**
 * Finds the provably minimum-change valid cycle cover when minCycleLength >= 3
 * using iterative-deepening branch-and-bound over maximum allowed changes.
 */
function minCostCycleCoverWithNo2Cycles(
  allowed: boolean[][],
  prevTarget: number[],
  lowerBound: number
): number[] | null {
  const n = allowed.length;

  // Order givers so those whose previous partner is invalid/dropped are decided early
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
    const keepA = prevTarget[a] !== -1 && allowed[a][prevTarget[a]] ? 1 : 0;
    const keepB = prevTarget[b] !== -1 && allowed[b][prevTarget[b]] ? 1 : 0;
    if (keepA !== keepB) return keepA - keepB;
    const degA = allowed[a].filter(Boolean).length;
    const degB = allowed[b].filter(Boolean).length;
    return degA - degB;
  });

  const assignment = new Array<number>(n).fill(-1);
  const usedReceiver = new Array<boolean>(n).fill(false);

  for (let budget = Math.max(1, lowerBound); budget <= n; budget++) {
    assignment.fill(-1);
    usedReceiver.fill(false);

    function search(pos: number, changesSoFar: number): boolean {
      if (changesSoFar > budget) return false;
      if (pos === n) return true;

      const u = order[pos];
      const preferred = prevTarget[u];

      // Try keeping previous edge first (cost 0)
      if (
        preferred !== -1 &&
        allowed[u][preferred] &&
        !usedReceiver[preferred] &&
        assignment[preferred] !== u
      ) {
        assignment[u] = preferred;
        usedReceiver[preferred] = true;
        if (search(pos + 1, changesSoFar)) return true;
        assignment[u] = -1;
        usedReceiver[preferred] = false;
      }

      if (changesSoFar + 1 <= budget) {
        for (let v = 0; v < n; v++) {
          if (v === preferred) continue;
          if (!allowed[u][v] || usedReceiver[v]) continue;
          if (assignment[v] === u) continue;
          assignment[u] = v;
          usedReceiver[v] = true;
          if (search(pos + 1, changesSoFar + 1)) return true;
          assignment[u] = -1;
          usedReceiver[v] = false;
        }
      }

      return false;
    }

    if (search(0, 0)) {
      return [...assignment];
    }
  }

  return null;
}

/**
 * Repairs an active Secret Santa assignment after a participant drops out,
 * minimizing the number of participants whose recipient changes while
 * preserving all exclusions and cycle-length rules.
 */
export function repairMatchingAfterDropout(
  allParticipants: Participant[],
  exclusions: ExclusionRule[],
  previousEdges: Map<string, string>,
  droppedParticipantId: string,
  minCycleLength: 2 | 3 = 2
): RepairResult {
  const remainingParticipants = allParticipants.filter(
    (p) => p.id !== droppedParticipantId && p.status === "active"
  );

  const feasibility = checkFeasibility(
    remainingParticipants,
    exclusions,
    minCycleLength
  );

  if (!feasibility.feasible) {
    return {
      feasible: false,
      changedGiverIds: [],
      unchangedGiverIds: [],
      explanation:
        feasibility.issues[0]?.explanation ??
        "Remaining participants cannot form a valid draw under current exclusions.",
      feasibility,
    };
  }

  const { participants: active, indexById, allowed } = buildCompatibilityGraph(
    remainingParticipants,
    exclusions
  );
  const n = active.length;

  // Map previous edges onto remaining indices (-1 if receiver was dropped)
  const prevTarget = new Array<number>(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const prevRecId = previousEdges.get(active[i].id);
    if (prevRecId && indexById.has(prevRecId)) {
      prevTarget[i] = indexById.get(prevRecId)!;
    }
  }

  // Find W (giver who had dropped person) and Y (recipient who lost their giver)
  let giverOfDroppedId: string | undefined;
  for (const [giver, receiver] of previousEdges.entries()) {
    if (receiver === droppedParticipantId && indexById.has(giver)) {
      giverOfDroppedId = giver;
      break;
    }
  }
  const orphanReceiverId = previousEdges.get(droppedParticipantId);

  // Strategy 1: Direct Bypass (W -> X -> Y becomes W -> Y)
  if (
    giverOfDroppedId &&
    orphanReceiverId &&
    giverOfDroppedId !== orphanReceiverId &&
    indexById.has(orphanReceiverId)
  ) {
    const w = indexById.get(giverOfDroppedId)!;
    const y = indexById.get(orphanReceiverId)!;
    const createsForbidden2Cycle =
      minCycleLength >= 3 && prevTarget[y] === w;

    if (allowed[w][y] && !createsForbidden2Cycle) {
      const assignments = active.map((giver, idx) => ({
        giverId: giver.id,
        receiverId: idx === w ? orphanReceiverId : active[prevTarget[idx]].id,
      }));
      const unchangedGiverIds = active
        .filter((_, idx) => idx !== w)
        .map((p) => p.id);

      return {
        feasible: true,
        assignments,
        changedGiverIds: [giverOfDroppedId],
        unchangedGiverIds,
        strategy: "direct-bypass",
        explanation: `Direct bypass succeeded: only 1 giver needed a new match; ${unchangedGiverIds.length} assignments stayed identical.`,
      };
    }
  }

  // Strategy 2: Exact Minimum-Cost Bipartite Assignment (Hungarian Algorithm)
  const cost: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (!allowed[i][j]) return INF;
      return prevTarget[i] === j ? 0 : 1;
    })
  );

  const { totalCost, assignment } = hungarianMinCost(cost);
  if (totalCost >= INF / 2) {
    return {
      feasible: false,
      changedGiverIds: [],
      unchangedGiverIds: [],
      explanation: "No valid repair assignment exists for the remaining group.",
      feasibility,
    };
  }

  const has2Cycle = assignment.some((v, u) => assignment[v] === u);
  let finalAssignment = assignment;
  let strategy: RepairResult["strategy"] = "min-cost-matching";

  if (minCycleLength >= 3 && has2Cycle) {
    const cycleSafe = minCostCycleCoverWithNo2Cycles(
      allowed,
      prevTarget,
      totalCost
    );
    if (!cycleSafe) {
      return {
        feasible: false,
        changedGiverIds: [],
        unchangedGiverIds: [],
        explanation:
          "Repairing without mutual pairs (A ↔ B) is impossible under current exclusions.",
        feasibility,
      };
    }
    finalAssignment = cycleSafe;
    strategy = "min-cost-cycle-repair";
  }

  const changedGiverIds: string[] = [];
  const unchangedGiverIds: string[] = [];
  const assignments = active.map((giver, idx) => {
    const recIdx = finalAssignment[idx];
    if (prevTarget[idx] === recIdx) {
      unchangedGiverIds.push(giver.id);
    } else {
      changedGiverIds.push(giver.id);
    }
    return {
      giverId: giver.id,
      receiverId: active[recIdx].id,
    };
  });

  return {
    feasible: true,
    assignments,
    changedGiverIds,
    unchangedGiverIds,
    strategy,
    explanation: `Minimal-change repair resolved a blocked bypass: ${changedGiverIds.length} ${
      changedGiverIds.length === 1 ? "assignment" : "assignments"
    } updated and ${unchangedGiverIds.length} preserved.`,
  };
}
