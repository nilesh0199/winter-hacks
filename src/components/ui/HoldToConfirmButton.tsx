"use client";

import React, { useEffect, useRef, useState } from "react";

interface HoldToConfirmButtonProps {
  label: string;
  holdingLabel?: string;
  completedLabel?: string;
  onConfirm: () => boolean | void | Promise<boolean | void>;
  disabled?: boolean;
  variant?: "danger" | "accent";
  durationMs?: number;
  icon?: React.ReactNode;
  className?: string;
}

/**
 * Hold-to-confirm destructive/irreversible button (UI Motion PDF #2):
 * - Vivid left-to-right fill (`scaleX(0 -> 1)`) while pressed
 * - Dual-layer clipped crisp white text over the advancing fill
 * - Releasing early cancels safely without firing the action
 * - Always preserves hold safety & progress fill even under reduced-motion
 */
export function HoldToConfirmButton({
  label,
  holdingLabel = "Keep holding…",
  completedLabel = "Confirmed",
  onConfirm,
  disabled = false,
  variant = "danger",
  durationMs = 1000,
  icon,
  className = "",
}: HoldToConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [earlyHint, setEarlyHint] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const completedRef = useRef(false);
  const holdingRef = useRef(false);

  function cancelHold() {
    if (!holdingRef.current && rafRef.current === null) return;
    const elapsed = performance.now() - startRef.current;
    holdingRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
    if (elapsed > 20 && elapsed < durationMs && !completedRef.current) {
      setEarlyHint(true);
      setTimeout(() => setEarlyHint(false), 1600);
    }
  }

  async function triggerConfirm() {
    holdingRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(1);
    setBusy(true);
    try {
      const result = await onConfirm();
      if (result === false) {
        setProgress(0);
        return;
      }
      setDone(true);
      setTimeout(() => {
        setDone(false);
        setProgress(0);
      }, 1200);
    } catch {
      setProgress(0);
    } finally {
      setBusy(false);
    }
  }

  function startHold(e?: React.PointerEvent<HTMLButtonElement>) {
    if (disabled || busy || done || holdingRef.current) return;
    if (e && e.button !== 0 && e.pointerType === "mouse") return;

    completedRef.current = false;
    holdingRef.current = true;
    setHolding(true);
    setProgress(0.02);
    startRef.current = performance.now();

    const tick = (now: number) => {
      if (!holdingRef.current) return;
      const elapsed = Math.max(0, now - startRef.current);
      const pct = Math.min(1, Math.max(0.02, elapsed / durationMs));
      setProgress(pct);
      if (pct >= 1) {
        if (!completedRef.current) {
          completedRef.current = true;
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate?.(12);
          }
          void triggerConfirm();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }

  useEffect(() => {
    const onGlobalRelease = () => cancelHold();
    window.addEventListener("pointerup", onGlobalRelease);
    window.addEventListener("pointercancel", onGlobalRelease);
    return () => {
      window.removeEventListener("pointerup", onGlobalRelease);
      window.removeEventListener("pointercancel", onGlobalRelease);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const isDanger = variant === "danger";
  const baseFrame = isDanger
    ? "border-red-300 bg-red-50/85 text-danger hover:bg-red-50"
    : "border-accent/40 bg-accent/10 text-accent hover:bg-accent/15";

  const solidFill = isDanger ? "bg-danger" : "bg-accent";
  const percent = Math.round(progress * 100);
  const displayText = done
    ? completedLabel
    : busy
      ? "Processing…"
      : holding
        ? holdingLabel
        : earlyHint
          ? "Press & hold to confirm"
          : label;

  return (
    <button
      type="button"
      disabled={disabled || busy}
      onPointerDown={(e) => startHold(e)}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          cancelHold();
        }
      }}
      aria-label={`${label} (press and hold to confirm)`}
      data-holding={holding ? "true" : "false"}
      data-progress={percent}
      className={`relative min-h-[44px] min-w-[200px] select-none overflow-hidden rounded-xl border px-4 py-2.5 text-sm font-medium transition-transform duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
        holding ? "scale-[0.985]" : "scale-100"
      } ${baseFrame} ${className}`}
    >
      {/* Expanding solid left-to-right fill */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 origin-left ${solidFill}`}
        style={{
          transform: `scaleX(${done ? 1 : progress})`,
          transition: holding ? "none" : "transform 180ms ease-out",
        }}
      />

      {/* Base text layer */}
      <span className="relative z-10 flex items-center justify-center gap-2 whitespace-nowrap">
        {done ? (
          <svg
            viewBox="0 0 16 16"
            className="h-4 w-4 shrink-0 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3.5 8.5L6.5 11.5L12.5 4.5" className="animate-check-draw" />
          </svg>
        ) : (
          icon
        )}
        <span>{displayText}</span>
      </span>

      {/* Inverted crisp white text clipped cleanly to match fill edge */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium text-white"
        style={{
          clipPath: `inset(0 ${done ? 0 : (1 - progress) * 100}% 0 0)`,
          transition: holding ? "none" : "clip-path 180ms ease-out",
        }}
      >
        {done ? (
          <svg
            viewBox="0 0 16 16"
            className="h-4 w-4 shrink-0 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3.5 8.5L6.5 11.5L12.5 4.5" className="animate-check-draw" />
          </svg>
        ) : (
          icon
        )}
        <span>{displayText}</span>
      </span>

      {done && (
        <span
          aria-hidden="true"
          className={`animate-success-ring pointer-events-none absolute inset-0 rounded-xl border-2 ${
            isDanger ? "border-danger" : "border-accent"
          }`}
        />
      )}
    </button>
  );
}
