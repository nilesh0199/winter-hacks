"use client";

import React, { useState } from "react";
import { Copy } from "lucide-react";

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}

/**
 * Copy button with crossfade scale+blur icon swap, SVG stroke draw-in checkmark,
 * and expanding ring pulse (UI Motion PDF Part B #1 & #3).
 */
export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  className = "",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`relative inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle ${className}`}
    >
      {copied && (
        <span
          aria-hidden="true"
          className="animate-success-ring pointer-events-none absolute inset-0 rounded-lg border border-accent"
        />
      )}
      <span className="relative h-3.5 w-3.5">
        <Copy
          className={`absolute inset-0 h-3.5 w-3.5 transition-all duration-200 ${
            copied
              ? "scale-75 opacity-0 blur-[3px]"
              : "scale-100 opacity-100 blur-0"
          }`}
        />
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`absolute inset-0 h-3.5 w-3.5 text-accent transition-all duration-200 ${
            copied
              ? "scale-100 opacity-100 blur-0"
              : "scale-75 opacity-0 blur-[3px]"
          }`}
        >
          {copied && (
            <path d="M3 8.5L6.5 12L13 4.5" className="animate-check-draw" />
          )}
        </svg>
      </span>
      <span className={copied ? "text-accent" : ""}>
        {copied ? copiedLabel : label}
      </span>
    </button>
  );
}
