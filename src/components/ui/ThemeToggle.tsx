"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useSiteTheme } from "@/lib/theme";

/**
 * Compact header theme switcher synced with WinterVillageFooter and localStorage.
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, , toggle] = useSiteTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-black/15 bg-white px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle sm:min-h-[38px] sm:px-3"
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 shrink-0 text-amber-400" />
      ) : (
        <Moon className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
      )}
      {!compact && (
        <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
      )}
    </button>
  );
}
