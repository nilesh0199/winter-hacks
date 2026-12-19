"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GitBranch, HeartHandshake, RotateCcw, ShieldCheck, Sparkles, UserMinus } from "lucide-react";
import { analyzeGiftFitDeterministically } from "@/lib/gift-fit/analyzer";
import { buildCompatibilityGraph, checkFeasibility } from "@/lib/matching/feasibility";
import { repairMatchingAfterDropout } from "@/lib/matching/repair";
import type { ExclusionRule, Participant } from "@/lib/types";
import { SegmentedPillTabs } from "./ui/TapPillNav";
import { HolidayAirmailStripe, SantaMark } from "./ui/HolidayMotifs";

type ShowcaseTab = "exclusions" | "dropout" | "giftfit";

const DEMO_PEOPLE: Participant[] = [
  {
    id: "p1",
    name: "Aarav",
    city: "BLR",
    timezone: "Asia/Kolkata",
    status: "active",
    revealToken: "demo1",
    hasRevealed: false,
    assignmentVersion: 1,
    wishlist: [],
    updatedAt: "",
  },
  {
    id: "p2",
    name: "Diya",
    city: "BOM",
    timezone: "Asia/Kolkata",
    status: "active",
    revealToken: "demo2",
    hasRevealed: false,
    assignmentVersion: 1,
    wishlist: [],
    updatedAt: "",
  },
  {
    id: "p3",
    name: "Maya",
    city: "DXB",
    timezone: "Asia/Dubai",
    status: "active",
    revealToken: "demo3",
    hasRevealed: false,
    assignmentVersion: 1,
    wishlist: [],
    updatedAt: "",
  },
  {
    id: "p4",
    name: "Liam",
    city: "LDN",
    timezone: "Europe/London",
    status: "active",
    revealToken: "demo4",
    hasRevealed: false,
    assignmentVersion: 1,
    wishlist: [],
    updatedAt: "",
  },
];

const PAIR_OPTIONS = [
  { id: "e-12", giverId: "p1", receiverId: "p2", label: "Aarav ✕ Diya" },
  { id: "e-34", giverId: "p3", receiverId: "p4", label: "Maya ✕ Liam" },
  { id: "e-13", giverId: "p1", receiverId: "p3", label: "Aarav ✕ Maya" },
  { id: "e-14", giverId: "p1", receiverId: "p4", label: "Aarav ✕ Liam" },
];

const BASE_RING_EDGES = new Map<string, string>([
  ["p1", "p2"],
  ["p2", "p3"],
  ["p3", "p4"],
  ["p4", "p1"],
]);

const NODE_COORDS: Record<string, { x: number; y: number }> = {
  p1: { x: 64, y: 34 },
  p2: { x: 248, y: 34 },
  p3: { x: 248, y: 120 },
  p4: { x: 64, y: 120 },
};

const GIFT_PRESETS = [
  "Scented soy candle",
  "Single-origin coffee beans",
  "Almond truffle box",
  "Wireless noise-canceling earbuds",
];

function findDeterministicCycle(
  people: Participant[],
  exclusions: ExclusionRule[]
): Array<{ giverId: string; receiverId: string }> | null {
  const { participants: active, allowed } = buildCompatibilityGraph(
    people,
    exclusions
  );
  const n = active.length;
  const used = new Array<boolean>(n).fill(false);
  const next = new Array<number>(n).fill(-1);

  const dfs = (idx: number): boolean => {
    if (idx === n) {
      for (let i = 0; i < n; i++) {
        if (next[next[i]] === i) return false;
      }
      return true;
    }
    for (let j = 0; j < n; j++) {
      if (!used[j] && allowed[idx][j]) {
        used[j] = true;
        next[idx] = j;
        if (dfs(idx + 1)) return true;
        used[j] = false;
        next[idx] = -1;
      }
    }
    return false;
  };

  if (!dfs(0)) return null;
  return active.map((g, i) => ({
    giverId: g.id,
    receiverId: active[next[i]].id,
  }));
}

export function InteractiveShowcase() {
  const [tab, setTab] = useState<ShowcaseTab>("exclusions");

  // Tab 1: Exclusions simulator
  const [blockedIds, setBlockedIds] = useState<string[]>(["e-12"]);

  const activeExclusions: ExclusionRule[] = useMemo(
    () =>
      PAIR_OPTIONS.filter((opt) => blockedIds.includes(opt.id)).map((opt) => ({
        id: opt.id,
        giverId: opt.giverId,
        receiverId: opt.receiverId,
        bidirectional: true,
      })),
    [blockedIds]
  );

  const feasibility = useMemo(
    () => checkFeasibility(DEMO_PEOPLE, activeExclusions, 3),
    [activeExclusions]
  );

  const solvedEdges = useMemo(() => {
    if (!feasibility.feasible) return null;
    return findDeterministicCycle(DEMO_PEOPLE, activeExclusions);
  }, [feasibility.feasible, activeExclusions]);

  // Tab 2: Dropout Repair simulator
  const [droppedId, setDroppedId] = useState<string>("p3");

  const repairPreview = useMemo(() => {
    if (!droppedId) return null;
    return repairMatchingAfterDropout(
      DEMO_PEOPLE,
      [],
      BASE_RING_EDGES,
      droppedId,
      3
    );
  }, [droppedId]);

  // Tab 3: Gift Fit Check simulator
  const [giftIdea, setGiftIdea] = useState("Scented soy candle");

  const fitReport = useMemo(
    () =>
      analyzeGiftFitDeterministically({
        proposedGift: giftIdea.trim() || "Ceramic travel mug",
        budgetAmount: 1500,
        currency: "INR",
        recipientCity: "Dubai",
        recipientPreferences:
          "Vegan snacks only, fragrance migraine sensitive, loves specialty coffee and minimalist desk gear.",
        recipientWishlist: [
          {
            id: "w1",
            title: "Pour-over coffee dripper",
            notes: "Stainless or glass, easy to travel with",
            priceHint: "₹1,200",
          },
        ],
      }),
    [giftIdea]
  );

  const personById = useMemo(
    () => new Map(DEMO_PEOPLE.map((p) => [p.id, p])),
    []
  );

  function toggleExclusion(id: string) {
    setBlockedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <section className="min-w-0 space-y-6 lg:pt-1">
      <div>
        <div className="flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-danger">
          <SantaMark className="h-8 w-8" />
          <span>Try it live</span>
          <span className="h-px flex-1 bg-gold/30" />
        </div>

        <div className="mt-3.5 overflow-hidden">
          <h2 className="animate-mask-wipe font-serif text-[32px] font-medium leading-[1.08] tracking-[-0.025em] text-ink sm:text-[40px]">
            Test the planner before creating your room.
          </h2>
        </div>

        <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
          Test exclusion rules, drop a participant, or sanity-check a gift idea
          live below before setting up your exchange.
        </p>
      </div>

      {/* Interactive Feature Lab */}
      <div className="card-pine min-w-0 overflow-hidden rounded-2xl border-2 shadow-[0_18px_42px_-20px_rgba(20,96,52,0.28)]">
        <HolidayAirmailStripe heightClass="h-[4px]" />
        <div className="p-4 sm:p-5">
        <SegmentedPillTabs<ShowcaseTab>
          items={[
            {
              id: "exclusions",
              label: "Exclusions",
              icon: <ShieldCheck className="h-3.5 w-3.5" />,
            },
            {
              id: "dropout",
              label: "Dropouts",
              icon: <GitBranch className="h-3.5 w-3.5" />,
            },
            {
              id: "giftfit",
              label: "Gift Fit",
              icon: <HeartHandshake className="h-3.5 w-3.5" />,
            },
          ]}
          activeId={tab}
          onChange={setTab}
          className="w-full max-w-full justify-between overflow-x-auto no-scrollbar"
        />

        <AnimatePresence mode="wait" initial={false}>
          {tab === "exclusions" && (
            <motion.div
              key="exclusions"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mt-4 space-y-3.5"
            >
              <div className="flex flex-wrap gap-1.5">
                {PAIR_OPTIONS.map((opt) => {
                  const active = blockedIds.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleExclusion(opt.id)}
                      className={`rounded-full border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                        active
                          ? "border-red-300 bg-red-50 text-danger"
                          : "border-black/10 bg-surface text-ink-muted hover:text-ink"
                      }`}
                    >
                      {active ? `Blocked: ${opt.label}` : `Block ${opt.label}`}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-black/10 bg-surface p-3">
                <svg
                  viewBox="0 0 312 154"
                  className="mx-auto w-full max-w-[340px]"
                  aria-hidden="true"
                >
                  <defs>
                    <marker
                      id="mini-arrow-ok"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" className="fill-accent" />
                    </marker>
                  </defs>

                  {solvedEdges?.map((edge) => {
                    const a = NODE_COORDS[edge.giverId];
                    const b = NODE_COORDS[edge.receiverId];
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const len = Math.hypot(dx, dy) || 1;
                    const pad = 25;
                    return (
                      <line
                        key={`${edge.giverId}-${edge.receiverId}`}
                        x1={a.x + (dx / len) * pad}
                        y1={a.y + (dy / len) * pad}
                        x2={b.x - (dx / len) * pad}
                        y2={b.y - (dy / len) * pad}
                        stroke="#22824E"
                        strokeWidth="2"
                        markerEnd="url(#mini-arrow-ok)"
                        className="animate-cycle-flow"
                      />
                    );
                  })}

                  {DEMO_PEOPLE.map((person) => {
                    const pos = NODE_COORDS[person.id];
                    return (
                      <g key={person.id}>
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r="21"
                          className={`fill-surface-card ${
                            feasibility.feasible ? "stroke-ink" : "stroke-danger"
                          }`}
                          strokeWidth="1.5"
                        />
                        <text
                          x={pos.x}
                          y={pos.y - 1}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="600"
                          className="fill-ink"
                        >
                          {person.name}
                        </text>
                        <text
                          x={pos.x}
                          y={pos.y + 10}
                          textAnchor="middle"
                          fontSize="8.5"
                          fontFamily="monospace"
                          className="fill-ink-muted"
                        >
                          {person.city}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  feasibility.feasible
                    ? "border-accent/25 bg-accent/10 text-accent"
                    : "border-red-200 bg-red-50 text-danger"
                }`}
              >
                {feasibility.feasible
                  ? "Valid 4-person cycle verified with 0 mutual A ↔ B swaps."
                  : feasibility.issues[0]?.explanation ||
                    "Too many exclusions leave someone with no valid match."}
              </div>
            </motion.div>
          )}

          {tab === "dropout" && (
            <motion.div
              key="dropout"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mt-4 space-y-3.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {DEMO_PEOPLE.map((person) => {
                  const isDropped = droppedId === person.id;
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() =>
                        setDroppedId((prev) =>
                          prev === person.id ? "" : person.id
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                        isDropped
                          ? "border-red-300 bg-red-50 text-danger"
                          : "border-black/10 bg-surface text-ink-muted hover:text-ink"
                      }`}
                    >
                      <UserMinus className="h-3 w-3" />
                      {isDropped ? `Dropped: ${person.name}` : `Drop ${person.name}`}
                    </button>
                  );
                })}
                {droppedId && (
                  <button
                    type="button"
                    onClick={() => setDroppedId("")}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-xs text-ink-muted hover:text-ink"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              <div className="divide-y divide-black/10 rounded-xl border border-black/10 bg-surface">
                {DEMO_PEOPLE.map((giver) => {
                  const isDropped = droppedId === giver.id;
                  const nextEdge = repairPreview?.assignments?.find(
                    (a) => a.giverId === giver.id
                  );
                  const receiverId = droppedId
                    ? nextEdge?.receiverId
                    : BASE_RING_EDGES.get(giver.id);
                  const receiver = receiverId ? personById.get(receiverId) : null;
                  const changed =
                    Boolean(droppedId) &&
                    repairPreview?.changedGiverIds.includes(giver.id);

                  return (
                    <div
                      key={giver.id}
                      className={`flex items-center justify-between px-3.5 py-2.5 text-xs ${
                        isDropped ? "opacity-50" : ""
                      }`}
                    >
                      <span className="font-medium text-ink">
                        {giver.name}{" "}
                        <span className="font-mono text-xs text-ink-muted">
                          {giver.city}
                        </span>
                      </span>
                      {isDropped ? (
                        <span className="font-mono text-xs text-danger">
                          Stepped out
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-ink-muted">→</span>
                          <span className="font-medium text-ink">
                            {receiver?.name}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-xs ${
                              changed
                                ? "bg-accent text-white"
                                : "bg-black/5 text-ink-muted"
                            }`}
                          >
                            {changed ? "Rewired" : "Unchanged"}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="text-xs leading-relaxed text-ink-muted">
                {droppedId && repairPreview
                  ? repairPreview.explanation
                  : "Original 4-city loop. Tap any person above to simulate a late dropout."}
              </p>
            </motion.div>
          )}

          {tab === "giftfit" && (
            <motion.div
              key="giftfit"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mt-4 space-y-3"
            >
              <div className="rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-xs text-ink-muted">
                <span className="font-mono text-xs uppercase tracking-wider text-accent">
                  Sample Profile · Maya (Dubai)
                </span>
                <p className="mt-0.5">
                  Vegan snacks, fragrance migraine sensitive, loves specialty
                  coffee &amp; minimalist desk gear.
                </p>
              </div>

              <input
                type="text"
                value={giftIdea}
                onChange={(e) => setGiftIdea(e.target.value)}
                placeholder="Type any gift idea to test…"
                className="w-full rounded-xl border border-black/10 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent"
              />

              <div className="flex flex-wrap gap-1.5">
                {GIFT_PRESETS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setGiftIdea(sample)}
                    className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                      giftIdea === sample
                        ? "border-accent bg-accent text-white"
                        : "border-black/10 bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    {sample}
                  </button>
                ))}
              </div>

              <div
                className={`rounded-xl border p-3.5 ${
                  fitReport.verdict === "great"
                    ? "border-accent/30 bg-accent/10"
                    : fitReport.verdict === "caution"
                      ? "border-amber-300 bg-amber-50/70"
                      : "border-red-300 bg-red-50/85"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                    {fitReport.headline}
                  </span>
                  <span className="font-mono text-xs font-semibold text-ink">
                    {fitReport.score}/100
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">
                  {fitReport.wasteRisks[0] ||
                    fitReport.reasons[0] ||
                    "Tailored to their stated interests and restrictions."}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
