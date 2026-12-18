"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Gift,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { copyToClipboard } from "./CopyButton";

interface StripParticipant {
  id: string;
  name: string;
  revealToken: string;
  hasRevealed: boolean;
  wishlistCount: number;
  hasDeliveryInfo: boolean;
}

interface OrganizerMissionStripProps {
  status: "draft" | "drawn";
  feasible: boolean;
  participants: StripParticipant[];
  exchangeDate: string;
  exchangeTime: string;
  origin: string;
  onJumpToDraw: () => void;
  onCopyAllLinks: () => void;
  onCelebrate: () => void;
}

function getCountdownText(dateStr: string, timeStr: string): string | null {
  if (!dateStr) return null;
  const iso = `${dateStr}T${timeStr || "20:00"}:00`;
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) return "Exchange day is here";
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  if (days > 0) return `${days}d ${hours}h until gift open`;
  const mins = Math.max(1, Math.floor((diff % 3600000) / 60000));
  return `${hours}h ${mins}m until gift open`;
}

/**
 * Interactive organizer launch & post-draw unwrap tracker strip.
 * Keeps editorial flat surfaces while adding festive envelope telemetry and quick actions.
 */
export function OrganizerMissionStrip({
  status,
  feasible,
  participants,
  exchangeDate,
  exchangeTime,
  origin,
  onJumpToDraw,
  onCopyAllLinks,
  onCelebrate,
}: OrganizerMissionStripProps) {
  const [mounted, setMounted] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const total = participants.length;
  const revealedCount = participants.filter((p) => p.hasRevealed).length;
  const readyCount = participants.filter(
    (p) => p.wishlistCount > 0 || p.hasDeliveryInfo
  ).length;
  const progressPct =
    total === 0
      ? 0
      : Math.round(
          ((status === "drawn" ? revealedCount : readyCount) / total) * 100
        );
  const countdown = mounted ? getCountdownText(exchangeDate, exchangeTime) : null;

  async function handleCopyChip(p: StripParticipant) {
    if (!origin) return;
    const ok = await copyToClipboard(`${origin}/r/${p.revealToken}`);
    if (ok) {
      setCopiedId(p.id);
      setTimeout(() => setCopiedId((prev) => (prev === p.id ? null : prev)), 1500);
    }
  }

  function handleCopyAll() {
    onCopyAllLinks();
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  }

  return (
    <section
      aria-label={status === "drawn" ? "Reveal celebration tracker" : "Exchange launch pad"}
      className="rounded-xl border border-black/15 bg-white p-4 sm:px-5 sm:py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${
              status === "drawn"
                ? "bg-accent-soft text-accent"
                : feasible
                  ? "bg-surface-subtle text-ink"
                  : "bg-red-50 text-danger"
            }`}
          >
            {status === "drawn" ? (
              <Gift className="h-3.5 w-3.5 text-danger" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-accent" />
            )}
            {status === "drawn"
              ? `${revealedCount}/${total} Santas unwrapped`
              : `${readyCount}/${total} profiles prepped`}
          </span>

          {countdown && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted">
              <Clock className="h-3.5 w-3.5 text-ink-subtle" />
              {countdown}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === "drawn" ? (
            <>
              <button
                type="button"
                onClick={onCelebrate}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-black/15 bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-danger/40 hover:text-danger dark:border-white/15 dark:bg-[#1A2D24] dark:text-[#F4F1EA]"
              >
                <Sparkles className="h-3.5 w-3.5 text-danger" />
                <span>Toast group</span>
              </button>
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                {copiedAll ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedAll ? "All links copied" : "Copy all invite links"}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onJumpToDraw}
              className="btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <span>Seal &amp; draw Secret Santas</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tactile Animated Progress Bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
        <motion.div
          initial={false}
          animate={{ width: `${Math.max(progressPct, status === "drawn" ? 8 : 6)}%` }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
          className={`h-full rounded-full ${
            status === "drawn" ? "bg-accent" : "bg-ink/70"
          }`}
        />
      </div>

      {/* Interactive Envelope Chips: tap any Santa to copy their private dispatch link */}
      {participants.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
            {status === "drawn" ? "Tap envelope to nudge:" : "Quick copy link:"}
          </span>
          {participants.map((p) => {
            const isCopied = copiedId === p.id;
            const highlighted =
              status === "drawn" ? p.hasRevealed : p.wishlistCount > 0;
            return (
              <motion.button
                key={p.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                whileHover={{ y: -1 }}
                onClick={() => handleCopyChip(p)}
                title={`Copy private link for ${p.name}`}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isCopied
                    ? "border-accent bg-accent-soft text-accent"
                    : highlighted
                      ? "border-accent/35 bg-accent-soft/45 text-ink hover:border-accent"
                      : "border-black/10 bg-surface text-ink-muted hover:border-black/25 hover:text-ink"
                }`}
              >
                {isCopied ? (
                  <Check className="h-3 w-3 text-accent" />
                ) : status === "drawn" && p.hasRevealed ? (
                  <Gift className="h-3 w-3 text-accent" />
                ) : (
                  <Mail
                    className={`h-3 w-3 ${
                      status === "drawn" ? "text-danger" : "text-ink-subtle"
                    }`}
                  />
                )}
                <span>{p.name}</span>
                {status === "drawn" && (
                  <span className="font-mono text-[10px] opacity-75">
                    {isCopied
                      ? "copied"
                      : p.hasRevealed
                        ? "opened"
                        : "sealed"}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      )}
    </section>
  );
}
