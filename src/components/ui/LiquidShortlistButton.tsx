"use client";

import React, { useState } from "react";
import { Heart } from "lucide-react";

/**
 * Liquid Heart shortlist button (UI Motion PDF #10):
 * Elastic scale pop (1 -> 1.32 -> 1) + crimson fill when shortlisting a gift idea.
 */
export function LiquidShortlistButton({
  active,
  onToggle,
}: {
  active: boolean;
  onToggle: () => void;
}) {
  const [popping, setPopping] = useState(false);

  function handleClick() {
    setPopping(true);
    onToggle();
    setTimeout(() => setPopping(false), 380);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? "Remove gift shortlist" : "Shortlist this gift idea"}
      className={`relative inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
        active
          ? "border-red-200 bg-red-50 text-danger"
          : "border-black/10 bg-white text-ink-muted hover:border-black/20 hover:text-ink"
      }`}
    >
      {popping && active && (
        <span
          aria-hidden="true"
          className="animate-success-ring pointer-events-none absolute inset-0 rounded-full border border-danger"
        />
      )}
      <Heart
        className={`h-3.5 w-3.5 transition-colors duration-200 ${
          active ? "fill-danger text-danger" : "fill-transparent text-ink-subtle"
        } ${popping ? "animate-liquid-pop" : ""}`}
      />
      <span>{active ? "Shortlisted" : "Save idea"}</span>
    </button>
  );
}
