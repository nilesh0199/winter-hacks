"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Lock, Mail, Sparkles } from "lucide-react";

/**
 * Festive Blind-Draw Sealing Ceremony Overlay shown after the organizer locks the draw.
 */
export function DrawCeremonyModal({
  open,
  participantCount,
  onClose,
}: {
  open: boolean;
  participantCount: number;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Blind draw sealed"
    >
      <div
        className="fixed inset-0 bg-ink/35 backdrop-blur-[4px]"
        onClick={onClose}
      />
      <div className="animate-gift-emerge relative z-10 w-full max-w-md rounded-2xl border border-accent/20 bg-white p-7 text-center shadow-pill">
        <div className="mx-auto flex items-center justify-center gap-3">
          <div className="animate-envelope-shuffle flex h-12 w-12 items-center justify-center rounded-2xl border border-black/10 bg-surface text-ink">
            <Mail className="h-5 w-5" />
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-white shadow-sm">
            <Lock className="h-6 w-6" />
          </div>
          <div
            className="animate-envelope-shuffle flex h-12 w-12 items-center justify-center rounded-2xl border border-black/10 bg-surface text-danger"
            style={{ animationDelay: "180ms" }}
          >
            <Mail className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
          <Sparkles className="h-3 w-3" />
          AES-256-GCM Blind Seal Complete
        </div>

        <h2 className="mt-3 text-xl font-semibold text-ink">
          All {participantCount} Secret Santas paired!
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          Every match is sealed inside its own private link — even you as the
          organizer cannot peek. Share each person&apos;s invite link from the
          People tab.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[44px] w-full rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          View invite links
        </button>
      </div>
    </div>,
    document.body
  );
}
