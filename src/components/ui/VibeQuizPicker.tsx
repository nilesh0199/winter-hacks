"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Check,
  Coffee,
  Compass,
  Cookie,
  Copy,
  Cpu,
  CupSoda,
  Dices,
  Flame,
  Heart,
  Home,
  Layers,
  List,
  Moon,
  Music,
  Palette,
  RotateCcw,
  ShieldBan,
  Shuffle,
  Sparkles,
  Star,
  Sun,
  Wand2,
  Wrench,
} from "lucide-react";
import {
  computeVibePersona,
  VIBE_DEALBREAKERS,
  VIBE_QUIZ_QUESTIONS,
  type VibeQuestion,
} from "@/lib/festive";
import { copyToClipboard } from "./CopyButton";
import { HolidayAirmailStripe, ShinyGoldText } from "./HolidayMotifs";

const ICON_MAP: Record<string, React.ReactNode> = {
  cookie: <Cookie className="h-5 w-5" />,
  flame: <Flame className="h-5 w-5" />,
  home: <Home className="h-5 w-5" />,
  compass: <Compass className="h-5 w-5" />,
  wrench: <Wrench className="h-5 w-5" />,
  sparkles: <Sparkles className="h-5 w-5" />,
  coffee: <Coffee className="h-5 w-5" />,
  cup: <CupSoda className="h-5 w-5" />,
  wand: <Wand2 className="h-5 w-5" />,
  bookmark: <Bookmark className="h-5 w-5" />,
  layers: <Layers className="h-5 w-5" />,
  palette: <Palette className="h-5 w-5" />,
  dice: <Dices className="h-5 w-5" />,
  music: <Music className="h-5 w-5" />,
  star: <Star className="h-5 w-5" />,
  heart: <Heart className="h-5 w-5" />,
  cpu: <Cpu className="h-5 w-5" />,
  sun: <Sun className="h-5 w-5" />,
  moon: <Moon className="h-5 w-5" />,
};

const DECK_STYLES: Record<
  VibeQuestion["deck"],
  { border: string; badge: string; soft: string; active: string }
> = {
  cranberry: {
    border: "border-danger/35",
    badge: "bg-danger-soft text-danger",
    soft: "bg-danger-soft/30",
    active: "border-danger bg-danger text-white",
  },
  pine: {
    border: "border-accent/35",
    badge: "bg-accent-soft text-accent",
    soft: "bg-accent-soft/35",
    active: "border-accent bg-accent text-white",
  },
  gold: {
    border: "border-gold/45",
    badge: "bg-gold-soft text-gold",
    soft: "bg-gold-soft/40",
    active: "border-gold bg-gold text-white",
  },
};

function pickDeckQuestions(seed: number): VibeQuestion[] {
  const core = VIBE_QUIZ_QUESTIONS.filter((q) => q.core);
  const bonus = VIBE_QUIZ_QUESTIONS.filter((q) => !q.core);
  if (seed === 0) return core;
  // Mix 3 core + 2 rotating bonus questions so replaying always feels fresh!
  const rotatedCore = [...core].sort(
    (a, b) =>
      ((a.id.charCodeAt(0) * 17 + seed * 31) % 97) -
      ((b.id.charCodeAt(0) * 17 + seed * 31) % 97)
  );
  const rotatedBonus = [...bonus].sort(
    (a, b) =>
      ((a.id.charCodeAt(0) * 23 + seed * 19) % 89) -
      ((b.id.charCodeAt(0) * 23 + seed * 19) % 89)
  );
  return [...rotatedCore.slice(0, 3), ...rotatedBonus.slice(0, 2)];
}

/**
 * Interactive, replayable Holiday "This or That" Stamp Deck & Gift Vibe Persona Card.
 * - Card-by-card tactile deck with spring transitions (plus compact List toggle)
 * - 10-question rotating pool via "Shuffle deck" so friends actually love replaying
 * - Generates a shareable Gift Vibe Persona Stamp Card with dealbreaker chips!
 */
export function VibeQuizPicker({
  value,
  onChange,
  compact = false,
  wide = false,
}: {
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  compact?: boolean;
  wide?: boolean;
}) {
  const [deckSeed, setDeckSeed] = useState(0);
  const [listMode, setListMode] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [slideDir, setSlideDir] = useState(1);
  const [copiedPersona, setCopiedPersona] = useState(false);
  const [showPersona, setShowPersona] = useState(false);

  const deck = useMemo(() => pickDeckQuestions(deckSeed), [deckSeed]);
  const answeredInDeck = deck.filter((q) => Boolean(value[q.id])).length;
  const totalAnswered = Object.keys(value).filter((k) => !k.startsWith("_")).length;
  const selectedDealbreakers = (value._dealbreakers || "")
    .split("|")
    .filter(Boolean);
  const persona = useMemo(() => computeVibePersona(value), [value]);

  const safeIdx = Math.min(stepIdx, deck.length - 1);
  const currentQ = deck[safeIdx];
  const deckStyle = DECK_STYLES[currentQ.deck];

  function pick(questionId: string, optionValue: string, advance = false) {
    const next = { ...value, [questionId]: optionValue };
    onChange(next);
    if (advance) {
      setSlideDir(1);
      if (safeIdx < deck.length - 1) {
        window.setTimeout(() => setStepIdx(safeIdx + 1), 160);
      } else {
        window.setTimeout(() => setShowPersona(true), 200);
      }
    }
  }

  function toggleDealbreaker(label: string) {
    const set = new Set(selectedDealbreakers);
    if (set.has(label)) set.delete(label);
    else set.add(label);
    const next = { ...value };
    if (set.size > 0) next._dealbreakers = Array.from(set).join("|");
    else delete next._dealbreakers;
    onChange(next);
  }

  function shuffleDeck() {
    setSlideDir(1);
    setDeckSeed((s) => s + 1);
    setStepIdx(0);
    setShowPersona(false);
  }

  function resetRound() {
    const next: Record<string, string> = {};
    if (value._dealbreakers) next._dealbreakers = value._dealbreakers;
    onChange(next);
    setStepIdx(0);
    setShowPersona(false);
  }

  async function handleCopyPersona() {
    const line = `My Secret Santa Vibe Stamp: ${persona.title} — "${persona.tagline}" (${persona.clues.join(" · ")})${
      selectedDealbreakers.length
        ? ` | Please skip: ${selectedDealbreakers.join(", ")}`
        : ""
    }`;
    if (await copyToClipboard(line)) {
      setCopiedPersona(true);
      setTimeout(() => setCopiedPersona(false), 1800);
    }
  }

  const personaAccent =
    persona.theme === "cranberry"
      ? "border-danger/45 bg-danger-soft/35"
      : persona.theme === "gold"
        ? "border-gold/50 bg-gold-soft/45"
        : "border-accent/45 bg-accent-soft/40";

  return (
    <div className="space-y-3">
      {/* Top Bar: Stamp Progress + Mode Switch + Shuffle Deck */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {deck.map((q, idx) => {
            const stamped = Boolean(value[q.id]);
            const active = !listMode && !showPersona && idx === safeIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setListMode(false);
                  setShowPersona(false);
                  setSlideDir(idx >= safeIdx ? 1 : -1);
                  setStepIdx(idx);
                }}
                aria-label={`Question ${idx + 1}: ${q.prompt}`}
                className={`flex h-6 min-w-[24px] items-center justify-center rounded-full border font-mono text-xs font-bold transition-all ${
                  active
                    ? "scale-105 border-gold bg-gold text-white"
                    : stamped
                      ? "border-accent/50 bg-accent text-white"
                      : "border-black/15 bg-surface text-ink-subtle hover:border-gold/60"
                }`}
              >
                {stamped && !active ? <Check className="h-3 w-3" /> : idx + 1}
              </button>
            );
          })}
          <span className="ml-1 font-mono text-xs text-ink-muted">
            {answeredInDeck}/{deck.length} stamped
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={shuffleDeck}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-gold/35 bg-gold-soft/50 px-2.5 py-1 font-mono text-xs font-semibold text-ink transition-colors hover:border-gold"
          >
            <Shuffle className="h-3 w-3 text-gold" />
            <span>{deckSeed > 0 ? "New deck" : "Bonus round"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setListMode((v) => !v);
              setShowPersona(false);
            }}
            aria-label={listMode ? "Switch to card game view" : "Switch to list view"}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-black/10 bg-surface px-2.5 py-1 font-mono text-xs text-ink-muted transition-colors hover:text-ink"
          >
            <List className="h-3 w-3" />
            <span>{listMode ? "Cards" : "All"}</span>
          </button>
        </div>
      </div>

      <div
        className={
          wide && !listMode
            ? "grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[1.35fr_0.65fr]"
            : "space-y-3"
        }
      >
      {/* Mode 1: Completed Shareable Vibe Persona Stamp Card */}
      <AnimatePresence mode="wait" initial={false}>
        {showPersona && !listMode ? (
          <motion.div
            key="persona-stamp"
            initial={{ opacity: 0, scale: 0.94, rotate: -1 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className={`overflow-hidden rounded-2xl border-2 ${personaAccent}`}
          >
            <HolidayAirmailStripe heightClass="h-[4px]" />
            <div className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-white/80 px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-gold">
                    <Sparkles className="h-3 w-3" />
                    {persona.stampCode} · {totalAnswered} picks
                  </span>
                  <h4 className="mt-2 font-serif text-2xl font-medium tracking-tight text-ink">
                    <ShinyGoldText>{persona.title}</ShinyGoldText>
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {persona.tagline}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyPersona()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-gold/40 bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-gold"
                >
                  {copiedPersona ? (
                    <Check className="h-3.5 w-3.5 text-accent" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-gold" />
                  )}
                  <span>{copiedPersona ? "Copied!" : "Copy badge"}</span>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {persona.clues.map((clue) => (
                  <span
                    key={clue}
                    className="rounded-lg border border-black/10 bg-white/80 px-2.5 py-1 font-mono text-xs font-semibold text-ink"
                  >
                    {clue}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/10 pt-3">
                <button
                  type="button"
                  onClick={shuffleDeck}
                  className="btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Play bonus round
                </button>
                <button
                  type="button"
                  onClick={resetRound}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retake
                </button>
              </div>
            </div>
          </motion.div>
        ) : !listMode ? (
          /* Mode 2: Tactile Animated Single-Card Game Deck */
          <motion.div
            key={`${deckSeed}-${currentQ.id}`}
            initial={{ opacity: 0, x: slideDir * 24, rotate: slideDir * 1.4 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            exit={{ opacity: 0, x: slideDir * -24, rotate: slideDir * -1.4 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className={`rounded-2xl border-2 p-4 sm:p-5 ${deckStyle.border} ${deckStyle.soft}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-[0.14em] ${deckStyle.badge}`}
              >
                Stamp {safeIdx + 1} of {deck.length}
                {currentQ.core ? "" : " · Bonus"}
              </span>
              {totalAnswered >= 3 && (
                <button
                  type="button"
                  onClick={() => setShowPersona(true)}
                  className="font-mono text-xs font-semibold text-gold hover:underline"
                >
                  See my stamp →
                </button>
              )}
            </div>

            <h4 className="mt-2.5 font-serif text-xl font-medium text-ink sm:text-[22px]">
              {currentQ.prompt}
            </h4>

            <div
              className={`mt-3.5 grid gap-2.5 ${
                compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {currentQ.options.map((opt) => {
                const active = value[currentQ.id] === opt.value;
                return (
                  <motion.button
                    key={opt.value}
                    type="button"
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => pick(currentQ.id, opt.value, true)}
                    aria-pressed={active}
                    className={`flex min-h-[76px] items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-colors ${
                      active
                        ? deckStyle.active
                        : "border-black/10 bg-white text-ink hover:border-gold/55"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-surface-subtle text-gold"
                      }`}
                    >
                      {ICON_MAP[opt.iconKey] ?? <Sparkles className="h-5 w-5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-tight">
                        {opt.label}
                      </span>
                      <span
                        className={`mt-0.5 block text-xs leading-snug ${
                          active ? "text-white/85" : "text-ink-muted"
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          /* Mode 3: Full Overview List View */
          <motion.div
            key="list-mode"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-2"
          >
            {VIBE_QUIZ_QUESTIONS.map((q) => {
              const selected = value[q.id];
              const style = DECK_STYLES[q.deck];
              return (
                <div
                  key={q.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 bg-surface px-3 py-2"
                >
                  <span className="text-xs font-medium text-ink">
                    {q.prompt}
                    {!q.core && (
                      <span className="ml-1.5 font-mono text-xs uppercase text-gold">
                        Bonus
                      </span>
                    )}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {q.options.map((opt) => {
                      const active = selected === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => pick(q.id, opt.value, false)}
                          aria-pressed={active}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? style.active
                              : "border-black/10 bg-white text-ink-muted hover:border-gold/50 hover:text-ink"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optional "Please Skip" Dealbreaker Pills (feeds right into Smart Gift Check!) */}
      <div className="flex flex-col justify-between rounded-xl border border-dashed border-danger/30 bg-danger-soft/20 px-4 py-3.5">
        <div>
        <p className="mb-2 flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-danger">
          <ShieldBan className="h-3 w-3" />
          Quick &ldquo;please skip&rdquo; hints (optional)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {VIBE_DEALBREAKERS.map((item) => {
            const active = selectedDealbreakers.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleDealbreaker(item)}
                aria-pressed={active}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-danger bg-danger text-white"
                    : "border-danger/25 bg-white text-ink-muted hover:border-danger/55 hover:text-ink"
                }`}
              >
                {active ? `Skip: ${item.replace(/^No /, "")}` : item}
              </button>
            );
          })}
        </div>
        </div>
        {wide && !listMode && (
          <p className="mt-3 border-t border-danger/15 pt-2 font-mono text-xs text-ink-subtle">
            Picked skips warn your Santa automatically during Gift Fit Check.
          </p>
        )}
      </div>
      </div>
    </div>
  );
}
