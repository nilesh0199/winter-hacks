import type { ExclusionRule, Participant } from "../types";
import { buildCompatibilityGraph, checkFeasibility } from "./feasibility";

export interface DrawAssignment {
  giverId: string;
  receiverId: string;
}

function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
    let val = 0;
    do {
      globalThis.crypto.getRandomValues(arr);
      val = arr[0];
    } while (val >= limit);
    return val % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Generates a fair, uniformly-mixed valid Secret Santa assignment using
 * randomized MRV backtracking followed by Markov Chain Monte Carlo (MCMC)
 * 2-opt and 3-opt edge-swap mixing steps.
 */
export function solveFairMatching(
  participants: Participant[],
  exclusions: ExclusionRule[],
  minCycleLength: 2 | 3 = 2
): {
  ok: boolean;
  assignments?: DrawAssignment[];
  error?: string;
} {
  const report = checkFeasibility(participants, exclusions, minCycleLength);
  if (!report.feasible) {
    return {
      ok: false,
      error:
        report.issues[0]?.explanation ??
        "No valid assignment satisfies the current exclusions.",
    };
  }

  const { participants: active, allowed } = buildCompatibilityGraph(
    participants,
    exclusions
  );
  const n = active.length;

  const usedReceiver = new Array<boolean>(n).fill(false);
  const assignment = new Array<number>(n).fill(-1);

  // Order givers by most constrained first, breaking ties randomly
  const giverOrder = shuffleInPlace(Array.from({ length: n }, (_, i) => i)).sort(
    (a, b) => {
      const degA = allowed[a].filter(Boolean).length;
      const degB = allowed[b].filter(Boolean).length;
      return degA - degB;
    }
  );

  function backtrack(pos: number): boolean {
    if (pos === n) return true;
    const u = giverOrder[pos];
    const candidates: number[] = [];
    for (let v = 0; v < n; v++) {
      if (!allowed[u][v] || usedReceiver[v]) continue;
      if (minCycleLength >= 3 && assignment[v] === u) continue;
      candidates.push(v);
    }
    shuffleInPlace(candidates);
    for (const v of candidates) {
      assignment[u] = v;
      usedReceiver[v] = true;
      if (backtrack(pos + 1)) return true;
      assignment[u] = -1;
      usedReceiver[v] = false;
    }
    return false;
  }

  if (!backtrack(0)) {
    return {
      ok: false,
      error: "Could not find a valid assignment under the current constraints.",
    };
  }

  // MCMC mixing: run random valid 2-opt and 3-opt edge swaps to sample fairly
  const steps = Math.min(4000, Math.max(300, 15 * n * n));
  for (let step = 0; step < steps; step++) {
    if (n >= 3 && cryptoRandomInt(4) === 0) {
      // 3-opt rotation: u1->v2, u2->v3, u3->v1
      const u1 = cryptoRandomInt(n);
      const u2 = cryptoRandomInt(n);
      const u3 = cryptoRandomInt(n);
      if (u1 === u2 || u2 === u3 || u1 === u3) continue;
      const v1 = assignment[u1];
      const v2 = assignment[u2];
      const v3 = assignment[u3];
      if (!allowed[u1][v2] || !allowed[u2][v3] || !allowed[u3][v1]) continue;
      if (minCycleLength >= 3) {
        // Temporarily apply to verify no 2-cycles form
        assignment[u1] = v2;
        assignment[u2] = v3;
        assignment[u3] = v1;
        const createsShortCycle =
          assignment[v2] === u1 ||
          assignment[v3] === u2 ||
          assignment[v1] === u3;
        if (createsShortCycle) {
          assignment[u1] = v1;
          assignment[u2] = v2;
          assignment[u3] = v3;
        }
      } else {
        assignment[u1] = v2;
        assignment[u2] = v3;
        assignment[u3] = v1;
      }
    } else {
      // 2-opt swap: u1->v2, u2->v1
      const u1 = cryptoRandomInt(n);
      const u2 = cryptoRandomInt(n);
      if (u1 === u2) continue;
      const v1 = assignment[u1];
      const v2 = assignment[u2];
      if (!allowed[u1][v2] || !allowed[u2][v1]) continue;
      if (minCycleLength >= 3) {
        if (v2 === assignment[u2] && assignment[v2] === u1) continue;
        assignment[u1] = v2;
        assignment[u2] = v1;
        const createsShortCycle =
          assignment[v2] === u1 || assignment[v1] === u2;
        if (createsShortCycle) {
          assignment[u1] = v1;
          assignment[u2] = v2;
        }
      } else {
        assignment[u1] = v2;
        assignment[u2] = v1;
      }
    }
  }

  return {
    ok: true,
    assignments: active.map((giver, idx) => ({
      giverId: giver.id,
      receiverId: active[assignment[idx]].id,
    })),
  };
}
