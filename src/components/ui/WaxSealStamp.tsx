"use client";

import React, { useState } from "react";

/**
 * Interactive scalloped crimson wax seal stamp inspired by physical
 * winter dispatch stationery. Pressing stamps down tactilely and triggers celebration.
 */
export function WaxSealStamp({
  onStamp,
  label = "SEALED",
}: {
  onStamp?: () => void;
  label?: string;
}) {
  const [stamped, setStamped] = useState(false);

  function handleClick() {
    setStamped(true);
    onStamp?.();
    setTimeout(() => setStamped(false), 450);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Tap wax seal"
      aria-label="Tap wax seal stamp"
      className={`group relative flex h-14 w-14 shrink-0 select-none items-center justify-center rounded-full transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        stamped ? "scale-90" : "hover:scale-105 active:scale-90"
      }`}
    >
      <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-sm">
        {/* Scalloped outer wax edge */}
        <path
          d="M32 4 L38 7 L45 6 L49 11 L56 13 L57 20 L61 25 L59 32 L61 39 L57 44 L56 51 L49 53 L45 58 L38 57 L32 60 L26 57 L19 58 L15 53 L8 51 L7 44 L3 39 L5 32 L3 25 L7 20 L8 13 L15 11 L19 6 L26 7 Z"
          fill="#991B1B"
          stroke="#7F1D1D"
          strokeWidth="1.2"
        />
        {/* Inner debossed wax ring */}
        <circle
          cx="32"
          cy="32"
          r="20"
          fill="none"
          stroke="rgba(254, 226, 226, 0.4)"
          strokeWidth="1.2"
          strokeDasharray="2 2"
        />
        <circle
          cx="32"
          cy="32"
          r="16.5"
          fill="#7F1D1D"
          stroke="rgba(254, 226, 226, 0.25)"
          strokeWidth="1"
        />
        {/* Monogram S */}
        <text
          x="32"
          y="33"
          textAnchor="middle"
          fontSize="16"
          fontFamily="var(--font-serif), Georgia, serif"
          fontStyle="italic"
          fontWeight="600"
          fill="#FAF0E2"
        >
          S
        </text>
        <text
          x="32"
          y="44"
          textAnchor="middle"
          fontSize="5.5"
          letterSpacing="1.2"
          fontFamily="var(--font-mono), monospace"
          fill="rgba(250, 240, 226, 0.8)"
        >
          {label}
        </text>
      </svg>
    </button>
  );
}
