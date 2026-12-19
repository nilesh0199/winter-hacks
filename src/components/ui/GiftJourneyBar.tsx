"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, Gift, PackageCheck, ShoppingBag, Sparkles } from "lucide-react";
import {
  GIFT_JOURNEY_STEPS,
  getGiftJourneyMeta,
  type GiftJourneyStep,
} from "@/lib/festive";

const STEP_ICONS: Record<GiftJourneyStep, React.ReactNode> = {
  picked: <Sparkles className="h-3.5 w-3.5" />,
  ordered: <ShoppingBag className="h-3.5 w-3.5" />,
  wrapped: <Gift className="h-3.5 w-3.5" />,
  dispatched: <PackageCheck className="h-3.5 w-3.5" />,
};

const STEP_COLORS: Record<
  GiftJourneyStep,
  { active: string; reached: string }
> = {
  picked: {
    active: "border-gold bg-gold text-white",
    reached: "border-gold/45 bg-gold-soft/65 text-gold hover:border-gold",
  },
  ordered: {
    active: "border-accent bg-accent text-white",
    reached: "border-accent/45 bg-accent-soft/65 text-accent hover:border-accent",
  },
  wrapped: {
    active: "border-danger bg-danger text-white",
    reached: "border-danger/45 bg-danger-soft/65 text-danger hover:border-danger",
  },
  dispatched: {
    active: "border-accent bg-accent text-white",
    reached: "border-accent/50 bg-accent-soft text-accent hover:border-accent",
  },
};

/**
 * Interactive 4-stop stamp trail used by the Secret Santa to update progress
 * without leaking their identity.
 */
export function GiftJourneyEditor({
  status,
  note,
  saving = false,
  onSave,
}: {
  status: GiftJourneyStep | null;
  note: string;
  saving?: boolean;
  onSave: (nextStatus: GiftJourneyStep | null, nextNote: string) => void | Promise<void>;
}) {
  const [draftNote, setDraftNote] = useState(note);
  const currentIdx = status
    ? GIFT_JOURNEY_STEPS.findIndex((s) => s.id === status)
    : -1;

  return (
    <div className="card-gold flex h-full flex-col justify-between overflow-hidden rounded-2xl border-2 shadow-sm">
      <div className="h-[3px] w-full bg-gradient-to-r from-gold via-accent to-danger" />
      <div className="flex flex-1 flex-col justify-between p-5 sm:px-6">
        <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-gold">
            Gift Journey Stamp Trail
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Stamp your progress — your recipient sees anonymous updates only.
          </p>
        </div>
        {status && (
          <span className="inline-flex items-center gap-1 rounded-full border border-gold/35 bg-gold-soft/65 px-2.5 py-1 font-mono text-xs font-semibold text-gold">
            <Check className="h-3 w-3" />
            {getGiftJourneyMeta(status)?.label}
          </span>
        )}
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {GIFT_JOURNEY_STEPS.map((step, idx) => {
          const active = status === step.id;
          const reached = idx <= currentIdx;
          const c = STEP_COLORS[step.id];
          return (
            <motion.button
              key={step.id}
              type="button"
              disabled={saving}
              whileTap={{ scale: 0.96 }}
              onClick={() =>
                void onSave(active ? null : step.id, draftNote.trim())
              }
              aria-pressed={active}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors disabled:opacity-60 ${
                active
                  ? c.active
                  : reached
                    ? c.reached
                    : "border-black/10 bg-surface text-ink-muted hover:border-gold/45 hover:text-ink"
              }`}
            >
              {STEP_ICONS[step.id]}
              <span>{step.shortLabel}</span>
            </motion.button>
          );
        })}
      </div>
        </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-gold/20 pt-3">
        <input
          type="text"
          value={draftNote}
          maxLength={140}
          onChange={(e) => setDraftNote(e.target.value)}
          placeholder="Optional anonymous note (e.g. Arriving Tue via BlueDart)…"
          className="min-w-[200px] flex-1 rounded-xl border border-black/10 bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent focus:bg-white"
        />
        <button
          type="button"
          disabled={saving || !status}
          onClick={() => void onSave(status, draftNote.trim())}
          className="min-h-[36px] rounded-xl border border-gold/35 bg-gold-soft/55 px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-gold disabled:opacity-45"
        >
          {saving ? "Stamping…" : "Save note"}
        </button>
      </div>
      </div>
    </div>
  );
}

/**
 * Anonymous incoming gift progress tracker shown to the recipient.
 */
export function IncomingGiftJourneyCard({
  status,
  note,
  santaCodename,
}: {
  status: GiftJourneyStep | null;
  note?: string;
  santaCodename: string;
}) {
  const currentIdx = status
    ? GIFT_JOURNEY_STEPS.findIndex((s) => s.id === status)
    : -1;
  const meta = getGiftJourneyMeta(status ?? undefined);

  return (
    <div className="card-pine overflow-hidden rounded-2xl border-2 shadow-sm">
      <div className="holiday-airmail-bar h-[3px] w-full" />
      <div className="p-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-danger/25 bg-danger-soft/65 text-danger">
            {status ? STEP_ICONS[status] : <Gift className="h-4 w-4" />}
          </span>
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-danger">
              From {santaCodename} · Your Secret Santa
            </p>
            <p className="text-xs font-medium text-ink sm:text-sm">
              {meta
                ? meta.recipientMessage
                : "Your Secret Santa hasn't stamped a step yet — stay tuned!"}
            </p>
          </div>
        </div>
        {note && (
          <span className="rounded-lg border border-gold/30 bg-gold-soft/55 px-2.5 py-1 font-mono text-xs text-ink">
            {note}
          </span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {GIFT_JOURNEY_STEPS.map((step, idx) => {
          const done = idx <= currentIdx;
          const barColor =
            step.id === "picked"
              ? "bg-gold"
              : step.id === "wrapped"
                ? "bg-danger"
                : "bg-accent";
          const txtColor =
            step.id === "picked"
              ? "text-gold"
              : step.id === "wrapped"
                ? "text-danger"
                : "text-accent";
          return (
            <div key={step.id} className="space-y-1">
              <div
                className={`h-2 w-full rounded-full transition-colors ${
                  done ? barColor : "bg-surface-subtle"
                }`}
              />
              <p
                className={`truncate font-mono text-xs ${
                  done ? `font-semibold ${txtColor}` : "text-ink-subtle"
                }`}
              >
                {step.shortLabel}
              </p>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
