"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Gift, Lock, Mail, Sparkles } from "lucide-react";
import { useBodyScrollLock } from "@/lib/scrollLock";

/**
 * Interactive Festive Blind-Draw Sealing Ceremony Overlay shown after the organizer locks the draw.
 */
export function DrawCeremonyModal({
  open,
  participantCount,
  onCopyAll,
  onClose,
}: {
  open: boolean;
  participantCount: number;
  onCopyAll?: () => void;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [tappedIdx, setTappedIdx] = useState<number | null>(null);

  useBodyScrollLock(open);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setCopiedAll(false);
      setTappedIdx(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function handleCopyAll() {
    onCopyAll?.();
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  }

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="draw-ceremony-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Blind draw sealed"
        >
          <div
            className="fixed inset-0 bg-ink/35 backdrop-blur-[6px]"
            onClick={onClose}
          />
          <motion.div
            data-scroll-lock-allow
            initial={{ opacity: 0, scale: 0.95, y: 12, filter: "blur(5px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.95, y: 10, filter: "blur(5px)" }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-accent/20 bg-white p-7 text-center shadow-pill"
          >
            {/* Interactive Wax-Sealed Envelope Deck */}
            <div className="mx-auto flex items-center justify-center gap-3">
              {[0, 1, 2].map((idx) => {
                const isCenter = idx === 1;
                const bounced = tappedIdx === idx;
                return (
                  <motion.button
                    key={idx}
                    type="button"
                    aria-label={`Sealed Secret Santa dispatch ${idx + 1}`}
                    onClick={() => setTappedIdx(idx)}
                    initial={{ y: 8, opacity: 0, rotate: idx === 0 ? -8 : idx === 2 ? 8 : 0 }}
                    animate={{
                      y: bounced ? -6 : 0,
                      opacity: 1,
                      scale: bounced ? 1.08 : 1,
                      rotate: bounced
                        ? idx === 0
                          ? -12
                          : idx === 2
                            ? 12
                            : 4
                        : idx === 0
                          ? -6
                          : idx === 2
                            ? 6
                            : 0,
                    }}
                    whileHover={{ y: -3, scale: 1.05 }}
                    whileTap={{ scale: 0.94 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                    className={`relative flex items-center justify-center rounded-2xl border shadow-sm transition-colors ${
                      isCenter
                        ? "h-14 w-14 border-accent/30 bg-accent text-white"
                        : "h-12 w-12 border-black/15 bg-surface text-danger hover:border-danger/40"
                    }`}
                  >
                    {isCenter ? (
                      <Gift className="h-6 w-6" />
                    ) : (
                      <Mail className="h-5 w-5" />
                    )}
                    <span
                      aria-hidden="true"
                      className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-white shadow-xs ${
                        isCenter ? "bg-danger text-white" : "bg-accent text-white"
                      }`}
                    >
                      <Lock className="h-2.5 w-2.5" />
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
              <Sparkles className="h-3 w-3" />
              AES-256-GCM Blind Seal Complete
            </div>

            <h2 className="mt-3 font-serif text-2xl font-medium tracking-tight text-ink">
              All {participantCount} Secret Santas paired!
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Every match is tucked inside its own private dispatch — even you as
              the organizer cannot peek. Copy all invite links now or nudge
              individual Santas from the tracker.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              {onCopyAll && (
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-black/15 bg-surface-subtle px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent/45 hover:text-accent"
                >
                  {copiedAll ? (
                    <Check className="h-4 w-4 text-accent" />
                  ) : (
                    <Copy className="h-4 w-4 text-accent" />
                  )}
                  <span>{copiedAll ? "All links copied" : "Copy all links"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile min-h-[44px] flex-1 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Open reveal tracker
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
