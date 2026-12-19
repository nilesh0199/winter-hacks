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
  Megaphone,
  PartyPopper,
  Share2,
  Sparkles,
} from "lucide-react";
import { buildWhatsAppShareUrl, CHEER_PRESETS } from "@/lib/festive";
import type { GiftProgressStats } from "@/lib/sanitize";
import type { GroupCheer } from "@/lib/types";
import { copyToClipboard } from "./CopyButton";
import { HangingBellWrap } from "./HolidayDecorations";
import { HolidayAirmailStripe } from "./HolidayMotifs";

interface StripParticipant {
  id: string;
  name: string;
  revealToken: string;
  hasRevealed: boolean;
  wishlistCount: number;
  hasDeliveryInfo: boolean;
  hasVibeQuiz?: boolean;
}

interface OrganizerMissionStripProps {
  title: string;
  joinCode: string;
  status: "draft" | "drawn";
  feasible: boolean;
  participants: StripParticipant[];
  exchangeDate: string;
  exchangeTime: string;
  origin: string;
  giftStats: GiftProgressStats;
  guessStats: { guessedCount: number; correctCount: number | null };
  revealNightOpen: boolean;
  latestCheer?: GroupCheer;
  onJumpToDraw: () => void;
  onSendCheer: (message: string) => Promise<void>;
  onToggleRevealNight: () => Promise<void>;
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
 * Interactive Room Launch Pad & Post-Draw Celebration Tracker.
 * Shares ONLY the safe /join/ room link for group chats — never dumps private /r/ tokens publicly.
 */
export function OrganizerMissionStrip({
  title,
  joinCode,
  status,
  feasible,
  participants,
  exchangeDate,
  exchangeTime,
  origin,
  giftStats,
  guessStats,
  revealNightOpen,
  latestCheer,
  onJumpToDraw,
  onSendCheer,
  onToggleRevealNight,
}: OrganizerMissionStripProps) {
  const [mounted, setMounted] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [cheerOpen, setCheerOpen] = useState(false);
  const [cheerDraft, setCheerDraft] = useState("");
  const [sendingCheer, setSendingCheer] = useState(false);
  const [togglingReveal, setTogglingReveal] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const roomUrl = origin ? `${origin}/join/${joinCode}` : `/join/${joinCode}`;
  const shareText = `Join my Secret Santa room "${title}"! Enter your own details & wishlist here:\n${roomUrl}\n(Room Code: ${joinCode})`;
  const waUrl = buildWhatsAppShareUrl(shareText);

  const total = participants.length;
  const revealedCount = participants.filter((p) => p.hasRevealed).length;
  const readyCount = participants.filter(
    (p) => p.wishlistCount > 0 || p.hasDeliveryInfo || p.hasVibeQuiz
  ).length;
  const progressPct =
    total === 0
      ? 0
      : Math.round(
          ((status === "drawn" ? revealedCount : readyCount) / total) * 100
        );
  const countdown = mounted ? getCountdownText(exchangeDate, exchangeTime) : null;

  async function handleCopyRoomLink() {
    if (await copyToClipboard(shareText)) {
      setCopiedRoom(true);
      setTimeout(() => setCopiedRoom(false), 1800);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text: shareText, url: roomUrl });
        return;
      } catch {
        // User canceled or unsupported
      }
    }
    await handleCopyRoomLink();
  }

  async function handleCopyDmLink(p: StripParticipant) {
    if (!origin) return;
    const ok = await copyToClipboard(
      `Hey ${p.name}! Here is your private Secret Santa link for "${title}" — keep it secret:\n${origin}/r/${p.revealToken}`
    );
    if (ok) {
      setCopiedId(p.id);
      setTimeout(() => setCopiedId((prev) => (prev === p.id ? null : prev)), 1500);
    }
  }

  async function submitCheer(msg: string) {
    const clean = msg.trim();
    if (!clean) return;
    setSendingCheer(true);
    try {
      await onSendCheer(clean);
      setCheerDraft("");
      setCheerOpen(false);
    } finally {
      setSendingCheer(false);
    }
  }

  async function handleRevealToggle() {
    setTogglingReveal(true);
    try {
      await onToggleRevealNight();
    } finally {
      setTogglingReveal(false);
    }
  }

  return (
    <section
      aria-label={status === "drawn" ? "Reveal celebration tracker" : "Room launch pad"}
      className="card-gold overflow-hidden rounded-2xl border-2 shadow-[0_14px_34px_-18px_rgba(178,118,22,0.3)]"
    >
      <HolidayAirmailStripe heightClass="h-[4px]" />
      <div className="p-4 sm:px-5 sm:py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider ${
              status === "drawn"
                ? "border-accent/35 bg-accent-soft/75 text-accent"
                : feasible
                  ? "border-gold/35 bg-gold-soft/70 text-gold"
                  : "border-danger/35 bg-danger-soft/75 text-danger"
            }`}
          >
            {status === "drawn" ? (
              <Gift className="h-3.5 w-3.5 text-danger" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-accent" />
            )}
            {status === "drawn"
              ? `${revealedCount}/${total} unwrapped`
              : total === 0
                ? "Waiting for friends to join"
                : `${total} joined · ${readyCount} prepped`}
          </span>

          {countdown && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted">
              <Clock className="h-3.5 w-3.5 text-ink-subtle" />
              {countdown}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyRoomLink}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-black/15 bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:text-accent"
          >
            {copiedRoom ? (
              <Check className="h-3.5 w-3.5 text-accent" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-accent" />
            )}
            <span>{copiedRoom ? "Room link copied" : "Copy room link"}</span>
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-accent/30 bg-accent-soft/60 px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent-soft"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="hidden min-h-[36px] items-center gap-1.5 rounded-xl border border-black/15 bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink sm:inline-flex"
          >
            Share
          </button>

          {status === "drawn" ? (
            <>
              <button
                type="button"
                onClick={() => setCheerOpen((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-black/15 bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-danger/40 hover:text-danger"
              >
                <Megaphone className="h-3.5 w-3.5 text-danger" />
                <span>Send cheer</span>
              </button>
              <HangingBellWrap>
                <button
                  type="button"
                  disabled={togglingReveal}
                  onClick={() => void handleRevealToggle()}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 ${
                    revealNightOpen
                      ? "border border-danger/35 bg-red-50 text-danger hover:bg-red-100"
                      : "bg-accent text-white hover:bg-accent-hover"
                  }`}
                >
                  <PartyPopper className="h-3.5 w-3.5" />
                  <span>
                    {revealNightOpen ? "Reveal Night live" : "Start Reveal Night"}
                  </span>
                </button>
              </HangingBellWrap>
            </>
          ) : (
            <HangingBellWrap>
              <button
                type="button"
                onClick={onJumpToDraw}
                className="btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <span>{total < 3 ? "Rules & Draw" : "Seal & draw"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </HangingBellWrap>
          )}
        </div>
      </div>

      {/* Tactile Animated Festive Progress Bar */}
      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle">
        <motion.div
          initial={false}
          animate={{
            width: `${Math.max(progressPct, total > 0 ? 6 : 2)}%`,
          }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
          className={`h-full rounded-full ${
            status === "drawn"
              ? "bg-gradient-to-r from-accent via-gold to-danger"
              : "bg-gradient-to-r from-gold to-accent"
          }`}
        />
      </div>

      {/* Post-draw Aggregate Gift Journey & Guess-Your-Santa Telemetry (zero spoilers!) */}
      {status === "drawn" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
            <span>Picked: {giftStats.picked}/{total}</span>
            <span>Ordered: {giftStats.ordered}/{total}</span>
            <span className="text-accent">Wrapped: {giftStats.wrapped}/{total}</span>
            <span>Shipped: {giftStats.dispatched}/{total}</span>
          </div>
          <div className="font-mono text-xs">
            <span>Guesses: {guessStats.guessedCount}/{total}</span>
            {revealNightOpen && guessStats.correctCount !== null && (
              <span className="ml-2 font-semibold text-accent">
                · {guessStats.correctCount}/{total} nailed it!
              </span>
            )}
          </div>
        </div>
      )}

      {/* Shared Group Cheer Composer */}
      {cheerOpen && (
        <div className="mt-3 space-y-2.5 rounded-xl border border-black/10 bg-surface p-3.5">
          <div className="flex flex-wrap gap-1.5">
            {CHEER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={sendingCheer}
                onClick={() => void submitCheer(preset)}
                className="rounded-lg border border-black/10 bg-white px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-accent/40 hover:text-accent"
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={cheerDraft}
              maxLength={180}
              onChange={(e) => setCheerDraft(e.target.value)}
              placeholder="Send a festive cheer to everyone's portal…"
              className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-ink outline-none focus:border-accent"
            />
            <button
              type="button"
              disabled={sendingCheer || !cheerDraft.trim()}
              onClick={() => void submitCheer(cheerDraft)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-accent px-4 py-1.5 text-xs font-medium text-white disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {sendingCheer ? "Sending…" : "Send"}
            </button>
          </div>
        </div>
      )}

      {latestCheer && !cheerOpen && (
        <p className="mt-2.5 truncate rounded-lg border border-gold/30 bg-gold-soft/55 px-3 py-1.5 text-xs text-ink">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-gold">
            Latest Cheer ·
          </span>{" "}
          &ldquo;{latestCheer.message}&rdquo;
        </p>
      )}

      {/* Interactive Envelope Chips: copy individual private DM link safely */}
      {participants.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
            {status === "drawn" ? "Copy private DM link:" : "Joined friends:"}
          </span>
          {participants.map((p) => {
            const isCopied = copiedId === p.id;
            const highlighted =
              status === "drawn"
                ? p.hasRevealed
                : p.wishlistCount > 0 || p.hasVibeQuiz;
            return (
              <motion.button
                key={p.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                whileHover={{ y: -1 }}
                onClick={() => void handleCopyDmLink(p)}
                title={`Copy private DM link for ${p.name} (send 1-to-1 only)`}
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
                  <span className="font-mono text-xs opacity-75">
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
      </div>
    </section>
  );
}
