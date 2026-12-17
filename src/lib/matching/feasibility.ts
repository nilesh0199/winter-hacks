import type {
  ExclusionRule,
  FeasibilityIssue,
  FeasibilityReport,
  Participant,
} from "../types";

export interface CompatibilityGraph {
  participants: Participant[];
  indexById: Map<string, number>;
  allowed: boolean[][];
  allowedEdgeCount: number;
}

/**
 * Builds the directed compatibility matrix for active participants.
 * allowed[i][j] === true iff participant i is permitted to gift to participant j.
 */
export function buildCompatibilityGraph(
  participants: Participant[],
  exclusions: ExclusionRule[]
): CompatibilityGraph {
  const active = participants.filter((p) => p.status === "active");
  const n = active.length;
  const indexById = new Map<string, number>();
  active.forEach((p, idx) => indexById.set(p.id, idx));

  const allowed: boolean[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => i !== j)
  );

  for (const rule of exclusions) {
    const u = indexById.get(rule.giverId);
    const v = indexById.get(rule.receiverId);
    if (u === undefined || v === undefined) continue;
    allowed[u][v] = false;
    if (rule.bidirectional) {
      allowed[v][u] = false;
    }
  }

  let allowedEdgeCount = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (allowed[i][j]) allowedEdgeCount++;
    }
  }

  return { participants: active, indexById, allowed, allowedEdgeCount };
}

/**
 * Maximum bipartite matching (Kuhn's augmenting path) on givers -> receivers.
 * Also supports extracting a minimal Hall's Marriage Theorem witness when incomplete.
 */
export function computeMaxBipartiteMatching(allowed: boolean[][]): {
  matchSize: number;
  matchToGiver: number[];
  giverToMatch: number[];
} {
  const n = allowed.length;
  const matchToGiver = new Array<number>(n).fill(-1);
  const giverToMatch = new Array<number>(n).fill(-1);

  function tryAugment(u: number, visitedR: boolean[]): boolean {
    for (let v = 0; v < n; v++) {
      if (!allowed[u][v] || visitedR[v]) continue;
      visitedR[v] = true;
      if (matchToGiver[v] === -1 || tryAugment(matchToGiver[v], visitedR)) {
        matchToGiver[v] = u;
        giverToMatch[u] = v;
        return true;
      }
    }
    return false;
  }

  let matchSize = 0;
  for (let u = 0; u < n; u++) {
    const visitedR = new Array<boolean>(n).fill(false);
    if (tryAugment(u, visitedR)) {
      matchSize++;
    }
  }

  return { matchSize, matchToGiver, giverToMatch };
}

/**
 * Extracts a Hall bottleneck subset S of givers where |N(S)| < |S|
 * by traversing the alternating residual graph from an unmatched giver.
 */
function findHallWitness(
  allowed: boolean[][],
  matchToGiver: number[],
  giverToMatch: number[]
): { givers: number[]; receivers: number[] } | null {
  const n = allowed.length;
  const unmatched = giverToMatch.findIndex((m) => m === -1);
  if (unmatched === -1) return null;

  const visitedL = new Set<number>([unmatched]);
  const visitedR = new Set<number>();
  const queue: number[] = [unmatched];

  while (queue.length > 0) {
    const u = queue.shift()!;
    for (let v = 0; v < n; v++) {
      if (!allowed[u][v] || visitedR.has(v)) continue;
      visitedR.add(v);
      const nextU = matchToGiver[v];
      if (nextU !== -1 && !visitedL.has(nextU)) {
        visitedL.add(nextU);
        queue.push(nextU);
      }
    }
  }

  return {
    givers: Array.from(visitedL),
    receivers: Array.from(visitedR),
  };
}

/**
 * Checks if any valid cycle cover exists where every cycle has length >= minCycleLength.
 */
export function hasValidCycleCover(
  allowed: boolean[][],
  minCycleLength: 2 | 3
): boolean {
  const n = allowed.length;
  if (n < minCycleLength) return false;

  const usedReceiver = new Array<boolean>(n).fill(false);
  const assignment = new Array<number>(n).fill(-1);

  // Order givers by fewest valid options (MRV) for fast pruning
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
    const degA = allowed[a].filter(Boolean).length;
    const degB = allowed[b].filter(Boolean).length;
    return degA - degB;
  });

  function backtrack(pos: number): boolean {
    if (pos === n) return true;
    const u = order[pos];
    for (let v = 0; v < n; v++) {
      if (!allowed[u][v] || usedReceiver[v]) continue;
      if (minCycleLength >= 3 && assignment[v] === u) continue;
      assignment[u] = v;
      usedReceiver[v] = true;
      if (backtrack(pos + 1)) return true;
      assignment[u] = -1;
      usedReceiver[v] = false;
    }
    return false;
  }

  return backtrack(0);
}

/**
 * Evaluates whether a valid Secret Santa assignment exists and explains
 * any blocking constraint bottlenecks in plain language.
 */
export function checkFeasibility(
  participants: Participant[],
  exclusions: ExclusionRule[],
  minCycleLength: 2 | 3 = 2
): FeasibilityReport {
  const graph = buildCompatibilityGraph(participants, exclusions);
  const { participants: active, allowed, allowedEdgeCount } = graph;
  const n = active.length;
  const issues: FeasibilityIssue[] = [];

  if (n < minCycleLength) {
    issues.push({
      code: "TOO_FEW_PARTICIPANTS",
      title: `Need at least ${minCycleLength} active participants`,
      explanation:
        minCycleLength === 3
          ? `Avoiding mutual pairs (A ↔ B) requires at least 3 active participants. Currently ${n} active.`
          : `A gift exchange requires at least 2 active participants. Currently ${n} active.`,
      involvedParticipantIds: active.map((p) => p.id),
    });
    return {
      feasible: false,
      activeCount: n,
      allowedEdgeCount,
      maxMatchingSize: 0,
      issues,
    };
  }

  // Check zero out-degree (can't give to anyone) and zero in-degree (can't receive from anyone)
  for (let i = 0; i < n; i++) {
    const outCount = allowed[i].filter(Boolean).length;
    if (outCount === 0) {
      issues.push({
        code: "NO_VALID_RECIPIENT",
        title: `${active[i].name} has no valid recipient`,
        explanation: `Exclusions block ${active[i].name} from gifting to every other active participant. Remove at least one exclusion involving ${active[i].name}.`,
        involvedParticipantIds: [active[i].id],
      });
    }
    let inCount = 0;
    for (let j = 0; j < n; j++) {
      if (allowed[j][i]) inCount++;
    }
    if (inCount === 0) {
      issues.push({
        code: "NO_VALID_GIVER",
        title: `${active[i].name} cannot receive from anyone`,
        explanation: `No active participant is allowed to gift to ${active[i].name}. Remove at least one exclusion pointing to ${active[i].name}.`,
        involvedParticipantIds: [active[i].id],
      });
    }
  }

  const { matchSize, matchToGiver, giverToMatch } =
    computeMaxBipartiteMatching(allowed);

  if (matchSize < n && issues.length === 0) {
    const witness = findHallWitness(allowed, matchToGiver, giverToMatch);
    if (witness) {
      const giverNames = witness.givers.map((i) => active[i].name).join(", ");
      const receiverNames =
        witness.receivers.length > 0
          ? witness.receivers.map((i) => active[i].name).join(", ")
          : "no one";
      issues.push({
        code: "HALL_BOTTLENECK",
        title: "Exclusion bottleneck prevents a valid draw",
        explanation: `${giverNames} (${witness.givers.length} people) can collectively only gift to ${receiverNames} (${witness.receivers.length} ${
          witness.receivers.length === 1 ? "person" : "people"
        }). Relax an exclusion involving this group.`,
        involvedParticipantIds: witness.givers.map((i) => active[i].id),
      });
    }
  }

  if (matchSize === n && minCycleLength >= 3) {
    const cycleOk = hasValidCycleCover(allowed, minCycleLength);
    if (!cycleOk) {
      issues.push({
        code: "CYCLE_LENGTH_CONFLICT",
        title: "Only mutual pairs (A ↔ B) are possible",
        explanation:
          "A matching exists, but every valid draw forces at least one 2-person mutual swap (A ↔ B). Either allow mutual pairs or relax one exclusion.",
        involvedParticipantIds: active.map((p) => p.id),
      });
    }
  }

  return {
    feasible: issues.length === 0 && matchSize === n,
    activeCount: n,
    allowedEdgeCount,
    maxMatchingSize: matchSize,
    issues,
  };
}
