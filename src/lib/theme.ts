"use client";

import { useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "sss-theme";
const THEME_EVENT = "sss-theme-change";

export function readAppliedTheme(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applySiteTheme(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", mode === "dark");
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / private browsing errors
  }
  window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: mode }));
}

export function toggleSiteTheme(): ThemeMode {
  const next: ThemeMode = readAppliedTheme() === "dark" ? "light" : "dark";
  applySiteTheme(next);
  return next;
}

export function useSiteTheme(): [ThemeMode, (mode: ThemeMode) => void, () => void] {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    setMode(readAppliedTheme());

    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<ThemeMode>).detail;
      if (detail === "light" || detail === "dark") {
        setMode(detail);
      } else {
        setMode(readAppliedTheme());
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) {
        document.documentElement.classList.toggle("dark", e.newValue === "dark");
        setMode(e.newValue);
      }
    };

    window.addEventListener(THEME_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return [mode, applySiteTheme, () => void toggleSiteTheme()];
}
