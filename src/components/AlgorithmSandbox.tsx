"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, GitBranch, RotateCcw, ShieldAlert, Sparkles, UserMinus } from "lucide-react";
import { checkFeasibility } from "@/lib/matching/feasibility";
import { repairMatchingAfterDropout } from "@/lib/matching/repair";
import { solveFairMatching } from "@/lib/matching/solver";
import type { ExclusionRule, Participant } from "@/lib/types";
import { BrandLogo } from "./ui/BrandLogo";
import { SegmentedPillTabs } from "./ui/TapPillNav";
import { ThemeToggle } from "./ui/ThemeToggle";
import { WinterVillageFooter } from "./ui/WinterVillageFooter";

type PresetKey = "bypass" | "blocked-bypass" | "hall-bottleneck";

function makeDemoPeople(names: string[]): Participant[] {
  return names.map((name, idx) => ({
    id: `demo-${idx + 1}`,
    name,
    timezone: "UTC",
    status: "active",
    revealToken: `demo-tok-${idx + 1}`,
    hasRevealed: false,
    assignmentVersion: 1,
    wishlist: [],
    updatedAt: "2026-12-01T00:00:00.000Z",
  }));
}

interface PresetState {
  title: string;
  description: string;
  participants: Participant[];
  exclusions: ExclusionRule[];
  minCycleLength: 2 | 3;
  initialEdges?: Array<{ giverId: string; receiverId: string }>;
}

function buildPreset(key: PresetKey): PresetState {
  if (key === "bypass") {
    const participants = makeDemoPeople([
      "Aarav",
      "Maya",
      "Liam",
      "Sofia",
      "Noah",
      "Hana",
    ]);
    const exclusions: ExclusionRule[] = [
      { id: "ex1", giverId: "demo-1", receiverId: "demo-2", bidirectional: true, reason: "Partners" },
      { id: "ex2", giverId: "demo-3", receiverId: "demo-4", bidirectional: true, reason: "Siblings" },
    ];
    const solved = solveFairMatching(participants, exclusions, 3);
    return {
      title: "Direct Bypass (1 Change)",
      description:
        "Click any node to simulate a late dropout. When W → Y is permitted, only 1 giver changes!",
      participants,
      exclusions,
      minCycleLength: 3,
      initialEdges: solved.assignments ?? [],
    };
  }

  if (key === "blocked-bypass") {
    const participants = makeDemoPeople([
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
    ]);
    const exclusions: ExclusionRule[] = [
      {
        id: "ex-block",
        giverId: "demo-1",
        receiverId: "demo-3",
        bidirectional: true,
        reason: "Household",
      },
    ];
    // Deterministic two-cycle scenario so dropping B highlights the exact 2-edge Hungarian cycle merge
    const initialEdges = [
      { giverId: "demo-1", receiverId: "demo-2" },
      { giverId: "demo-2", receiverId: "demo-3" },
      { giverId: "demo-3", receiverId: "demo-4" },
      { giverId: "demo-4", receiverId: "demo-1" },
      { giverId: "demo-5", receiverId: "demo-6" },
      { giverId: "demo-6", receiverId: "demo-7" },
      { giverId: "demo-7", receiverId: "demo-5" },
    ];
    return {
      title: "Blocked Bypass → Min-Cost Repair (2 Changes)",
      description:
        "Try dropping B: A ↔ C is excluded, so direct bypass fails. Hungarian cycle-repair merges the cycles by changing only 2 edges (4 preserved)!",
      participants,
      exclusions,
      minCycleLength: 3,
      initialEdges,
    };
  }

  // Hall bottleneck
  const participants = makeDemoPeople(["Alex", "Bea", "Carlos", "Dana", "Eli"]);
  const exclusions: ExclusionRule[] = [
    { id: "h1", giverId: "demo-1", receiverId: "demo-3", bidirectional: false },
    { id: "h2", giverId: "demo-1", receiverId: "demo-4", bidirectional: false },
    { id: "h3", giverId: "demo-1", receiverId: "demo-5", bidirectional: false },
    { id: "h4", giverId: "demo-2", receiverId: "demo-3", bidirectional: false },
    { id: "h5", giverId: "demo-2", receiverId: "demo-4", bidirectional: false },
    { id: "h6", giverId: "demo-2", receiverId: "demo-5", bidirectional: false },
    { id: "h7", giverId: "demo-3", receiverId: "demo-4", bidirectional: false },
    { id: "h8", giverId: "demo-3", receiverId: "demo-5", bidirectional: false },
  ];
  return {
    title: "Pre-Draw Hall Bottleneck Detection",
    description:
      "{Alex, Bea, Carlos} (3 givers) can only gift to {Alex, Bea} (2 targets). The checker catches this before any draw.",
    participants,
    exclusions,
    minCycleLength: 2,
  };
}

export function AlgorithmSandbox() {
  const [presetKey, setPresetKey] = useState<PresetKey>("blocked-bypass");
  const [state, setState] = useState<PresetState>(() => buildPreset("blocked-bypass"));
  const [droppedId, setDroppedId] = useState<string | null>(null);
  const [repairedEdges, setRepairedEdges] = useState<
    Array<{ giverId: string; receiverId: string }> | null
  >(null);
  const [changedIds, setChangedIds] = useState<Set<string>>(new Set());
  const [repairNote, setRepairNote] = useState<string | null>(null);
  const [repairStrategy, setRepairStrategy] = useState<string | null>(null);

  function selectPreset(next: PresetKey) {
    setPresetKey(next);
    setState(buildPreset(next));
    setDroppedId(null);
    setRepairedEdges(null);
    setChangedIds(new Set());
    setRepairNote(null);
    setRepairStrategy(null);
  }

  const feasibility = useMemo(
    () =>
      checkFeasibility(
        state.participants,
        state.exclusions,
        state.minCycleLength
      ),
    [state]
  );

  function simulateDropout(targetId: string) {
    if (!state.initialEdges || state.initialEdges.length === 0) return;
    const prevMap = new Map(
      state.initialEdges.map((e) => [e.giverId, e.receiverId])
    );
    const res = repairMatchingAfterDropout(
      state.participants,
      state.exclusions,
      prevMap,
      targetId,
      state.minCycleLength
    );
    setDroppedId(targetId);
    if (res.feasible && res.assignments) {
      setRepairedEdges(res.assignments);
      setChangedIds(new Set(res.changedGiverIds));
      setRepairNote(res.explanation);
      setRepairStrategy(res.strategy ?? null);
    } else {
      setRepairedEdges(null);
      setChangedIds(new Set());
      setRepairNote(res.explanation);
      setRepairStrategy(null);
    }
  }

  const displayedEdges = repairedEdges ?? state.initialEdges ?? [];

  // Circular layout coordinates for SVG
  const coords = useMemo(() => {
    const n = state.participants.length;
    const cx = 180;
    const cy = 160;
    const r = 112;
    const map = new Map<string, { x: number; y: number }>();
    state.participants.forEach((p, idx) => {
      const angle = (idx / n) * Math.PI * 2 - Math.PI / 2;
      map.set(p.id, {
        x: Math.round((cx + r * Math.cos(angle)) * 100) / 100,
        y: Math.round((cy + r * Math.sin(angle)) * 100) / 100,
      });
    });
    return map;
  }, [state.participants]);

  return (
    <div className="min-h-screen bg-surface pb-16">
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <BrandLogo size="md" className="hidden sm:block" />
            <div>
              <h1 className="text-base font-semibold text-ink">
                Algorithm &amp; Dropout Repair Sandbox
              </h1>
              <p className="text-xs text-ink-muted">
                Synthetic demo mode — real exchanges remain organizer-blind.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => selectPreset(presetKey)}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex justify-start overflow-x-auto pb-1">
          <SegmentedPillTabs<PresetKey>
            items={[
              {
                id: "blocked-bypass",
                label: "2-Edge Merge",
                icon: <GitBranch className="h-3.5 w-3.5" />,
              },
              {
                id: "bypass",
                label: "1-Edge Bypass",
                icon: <Sparkles className="h-3.5 w-3.5" />,
              },
              {
                id: "hall-bottleneck",
                label: "Hall Check",
                icon: <ShieldAlert className="h-3.5 w-3.5" />,
              },
            ]}
            activeId={presetKey}
            onChange={selectPreset}
          />
        </div>

        <div className="grid items-stretch gap-6 lg:grid-cols-[1.15fr_1fr]">
          {/* SVG Directed Cycle Visualizer */}
          <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">{state.title}</h2>
              <div className="flex items-center gap-3 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-4 rounded bg-ink/40" /> Preserved
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-4 rounded bg-accent" /> Repaired
                </span>
              </div>
            </div>
            <p className="mt-1 text-xs text-ink-muted">{state.description}</p>

            <svg
              viewBox="0 0 360 320"
              className="mt-4 w-full max-w-md mx-auto select-none"
            >
              <defs>
                <marker
                  id="arrow-preserved"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#78716C" />
                </marker>
                <marker
                  id="arrow-repaired"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#242A68" />
                </marker>
              </defs>

              {displayedEdges.map((edge) => {
                const from = coords.get(edge.giverId);
                const to = coords.get(edge.receiverId);
                if (!from || !to) return null;
                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const dist = Math.hypot(dx, dy) || 1;
                const pad = 22;
                const x1 = Math.round((from.x + (dx / dist) * pad) * 100) / 100;
                const y1 = Math.round((from.y + (dy / dist) * pad) * 100) / 100;
                const x2 = Math.round((to.x - (dx / dist) * pad) * 100) / 100;
                const y2 = Math.round((to.y - (dy / dist) * pad) * 100) / 100;
                const isRepaired = changedIds.has(edge.giverId);

                return (
                  <line
                    key={`${edge.giverId}->${edge.receiverId}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isRepaired ? "#242A68" : "#94A3B8"}
                    strokeWidth={isRepaired ? 2.6 : 1.6}
                    className={isRepaired ? "animate-cycle-flow" : ""}
                    markerEnd={
                      isRepaired
                        ? "url(#arrow-repaired)"
                        : "url(#arrow-preserved)"
                    }
                  />
                );
              })}

              {state.participants.map((p) => {
                const pt = coords.get(p.id)!;
                const isDropped = p.id === droppedId;
                const isChanged = changedIds.has(p.id);
                return (
                  <g
                    key={p.id}
                    onClick={() => simulateDropout(p.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={19}
                      className={
                        isDropped
                          ? "fill-danger-soft stroke-danger"
                          : isChanged
                            ? "fill-accent-soft stroke-accent"
                            : "fill-surface-card stroke-ink"
                      }
                      strokeWidth={isDropped || isChanged ? 2.2 : 1.4}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      className={isDropped ? "fill-danger" : "fill-ink"}
                    >
                      {p.name.slice(0, 6)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive Controls & Trace */}
          <div className="flex flex-col gap-4">
            <div className="flex-1 rounded-2xl border border-black/10 bg-white p-5 shadow-card">
              <h3 className="text-sm font-semibold text-ink">
                Feasibility &amp; Repair Inspector
              </h3>
              {!feasibility.feasible ? (
                <div className="mt-3 space-y-2">
                  {feasibility.issues.map((issue, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                        <ShieldAlert className="h-4 w-4" />
                        {issue.title}
                      </div>
                      <p className="mt-1 text-amber-950/80">
                        {issue.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <p className="text-xs text-ink-muted">
                    Click a participant below (or on the graph) to simulate
                    them dropping out after the draw:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {state.participants.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => simulateDropout(p.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                          droppedId === p.id
                            ? "border-red-300 bg-red-50 text-danger"
                            : "border-black/10 bg-surface text-ink hover:bg-surface-subtle"
                        }`}
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Drop {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {repairNote ? (
              <div className="rounded-2xl border border-accent/25 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                    <GitBranch className="h-3.5 w-3.5" />
                    Repair Outcome
                  </span>
                  {repairStrategy && (
                    <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-mono text-xs text-ink-muted">
                      {repairStrategy}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-ink">{repairNote}</p>
              </div>
            ) : (
              <div className="rounded-2xl border border-black/10 bg-surface-subtle/55 p-5 text-xs leading-relaxed text-ink-muted">
                <p className="font-mono font-semibold uppercase tracking-wider text-ink">
                  How to test it
                </p>
                <p className="mt-1.5">
                  Tap any guest button above — or click a circle right on the
                  graph — to watch the draw repair itself while keeping as many
                  existing pairs untouched as possible.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <WinterVillageFooter />
    </div>
  );
}
