"use client";

import React, { useState } from "react";

interface SquashToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

/**
 * Toggle squash switch (UI Motion PDF Part A #1):
 * Knob physically stretches (scaleX(1.25)) as it slides with springy cubic-bezier,
 * and track turns pine green when active.
 */
export function SquashToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: SquashToggleProps) {
  const [squashing, setSquashing] = useState(false);

  function handleToggle() {
    if (disabled) return;
    setSquashing(true);
    onChange(!checked);
    setTimeout(() => setSquashing(false), 220);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={handleToggle}
      className="flex items-center justify-between gap-3 text-left disabled:opacity-50"
    >
      <div>
        <span className="text-xs font-medium text-ink">{label}</span>
        {description && (
          <p className="text-[11px] text-ink-muted">{description}</p>
        )}
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
          checked ? "bg-accent" : "bg-black/15"
        }`}
      >
        <span
          className="h-5 w-5 rounded-full bg-white shadow-sm"
          style={{
            transform: `translateX(${checked ? 20 : 0}px) scaleX(${
              squashing ? 1.26 : 1
            })`,
            transition:
              "transform 250ms cubic-bezier(0.3, 1.5, 0.5, 1)",
          }}
        />
      </span>
    </button>
  );
}
