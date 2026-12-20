"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** Classes applied to the outer relative wrapper (margins, grid spans, flex sizing). */
  wrapperClassName?: string;
  /** Accessible subject name for the eye button (defaults to "password"). */
  toggleLabel?: string;
}

/**
 * Accessible password / passcode input with a crisp Eye / EyeOff reveal toggle.
 * Supports light & dark themes, keyboard focus rings, and prevents accidental form submission.
 */
export function PasswordInput({
  className = "",
  wrapperClassName = "",
  toggleLabel = "password",
  disabled,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        {...props}
        type={visible ? "text" : "password"}
        disabled={disabled}
        className={`${className} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        disabled={disabled}
        aria-label={visible ? `Hide ${toggleLabel}` : `Show ${toggleLabel}`}
        aria-pressed={visible}
        title={visible ? `Hide ${toggleLabel}` : `Show ${toggleLabel}`}
        className="absolute inset-y-1 right-1 inline-flex w-9 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 hover:bg-black/5 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-white/10"
      >
        {visible ? (
          <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
