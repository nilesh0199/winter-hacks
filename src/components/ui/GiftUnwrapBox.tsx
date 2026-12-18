"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { MailOpen } from "lucide-react";

type UnwrapStage = "sealed" | "flipped" | "opened" | "rising";

/**
 * Interactive 3D Crimson Stationery Envelope Reveal
 * Inspired by Josh Puckett's "Interface Craft Gift" interaction:
 * - Crimson linen front inscribed "For <Name>" with subtle cursor-driven 3D spring tilt
 * - Click triggers a 3D Y-axis flip (0 -> 180deg) to the envelope back
 * - Triangular flap folds upward in 3D as the cream dispatch card slides out of the pocket
 * - Envelope retracts smoothly as the card expands into the live match dispatch
 */
export function GiftUnwrapBox({
  participantName,
  onUnwrap,
}: {
  participantName: string;
  onUnwrap: () => void | Promise<void>;
}) {
  const [stage, setStage] = useState<UnwrapStage>("sealed");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (
      stage !== "sealed" ||
      (typeof window !== "undefined" &&
        (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          window.matchMedia("(pointer: coarse)").matches))
    ) {
      return;
    }
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setTilt({ rx: -ny * 7, ry: nx * 9 });
  }

  function startUnwrap() {
    if (stage !== "sealed") return;
    setTilt({ rx: 0, ry: 0 });

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setStage("rising");
      const t = window.setTimeout(() => void onUnwrap(), 90);
      timersRef.current.push(t);
      return;
    }

    setStage("flipped");
    timersRef.current.push(
      window.setTimeout(() => setStage("opened"), 380),
      window.setTimeout(() => setStage("rising"), 860),
      window.setTimeout(() => void onUnwrap(), 1260)
    );
  }

  const isFlipped = stage !== "sealed";
  const isFlapOpen = stage === "opened" || stage === "rising";
  const isRising = stage === "rising";

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="relative overflow-hidden rounded-xl border border-black/15 bg-white px-6 py-10 text-center sm:px-10 sm:py-12"
    >
      {/* Subtle stationery eyebrow (fades out cleanly once envelope opens) */}
      <div
        className={`mx-auto mb-8 inline-flex items-center gap-2 border-b border-dashed border-black/20 pb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted transition-opacity duration-200 ${
          isFlipped ? "opacity-0" : "opacity-100"
        }`}
      >
        <span>Sealed Dispatch</span>
        <span>·</span>
        <span className="text-accent">Winter Exchange 2026</span>
      </div>

      {/* 3D Perspective Envelope Stage */}
      <div
        className="relative mx-auto mt-2 flex h-[230px] w-full max-w-[330px] items-center justify-center sm:h-[246px] sm:max-w-[360px]"
        style={{ perspective: "1200px" }}
      >
        <motion.div
          role="button"
          tabIndex={0}
          aria-label={`Open sealed envelope for ${participantName}`}
          onClick={startUnwrap}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              startUnwrap();
            }
          }}
          animate={{
            rotateX: isFlipped ? 0 : tilt.rx,
            rotateY: isFlipped ? 180 : tilt.ry,
          }}
          whileHover={stage === "sealed" ? { y: -4, scale: 1.02 } : undefined}
          transition={{
            rotateY: { duration: 0.44, ease: [0.22, 1, 0.36, 1] },
            rotateX: { type: "spring", stiffness: 260, damping: 24 },
          }}
          style={{ transformStyle: "preserve-3d" }}
          className="relative h-[188px] w-[286px] cursor-pointer select-none focus:outline-none sm:h-[208px] sm:w-[322px]"
        >
          {/* FRONT FACE — Classic Crimson Linen Envelope ("For Name") */}
          <motion.div
            initial={false}
            animate={{ opacity: isFlipped ? 0 : 1 }}
            transition={{ duration: 0.05, delay: isFlipped ? 0.17 : 0 }}
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(0deg) translateZ(1px)",
            }}
            className="absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-black/15 bg-gradient-to-br from-[#C83728] via-[#B42A1E] to-[#911F16] px-6 shadow-[0_18px_36px_-14px_rgba(22,22,21,0.38)]"
          >
            {/* Subtle paper linen sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-lg border border-white/15"
            />
            <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#FBF8F3]/65">
              Personal Dispatch
            </span>
            <p className="mt-1.5 max-w-full truncate font-serif text-2xl font-medium tracking-tight text-[#FBF8F3] sm:text-3xl">
              For {participantName}
            </p>
            <div
              aria-hidden="true"
              className="mt-3 h-px w-10 bg-[#FBF8F3]/35"
            />
          </motion.div>

          {/* BACK FACE — Folding 3D Flap + Pocket + Emerging Cream Letter */}
          <div
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg) translateZ(1px)",
            }}
            className="absolute inset-0 rounded-xl"
          >
            {/* Inner crimson pocket lining */}
            <motion.div
              animate={{ opacity: isRising ? 0 : 1, y: isRising ? 28 : 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 rounded-xl border border-black/20 bg-gradient-to-b from-[#6F1710] to-[#8C2017] shadow-[0_20px_40px_-14px_rgba(22,22,21,0.42)]"
            />

            {/* Emerging Cream Dispatch Letter Card (stays crisp & opaque as pocket fades) */}
            <motion.div
              initial={false}
              animate={{
                y: stage === "opened" ? -54 : stage === "rising" ? -78 : 12,
                scale: isRising ? 1.05 : 1,
                opacity: stage === "opened" || stage === "rising" ? 1 : 0,
              }}
              transition={{
                duration: 0.46,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="pointer-events-none absolute inset-x-4 top-3 z-20 flex h-[174px] flex-col justify-between rounded-lg border border-black/15 bg-[#FBF8F3] p-5 text-left text-[#161615] shadow-lg sm:h-[188px]"
            >
              <div className="flex items-center justify-between border-b border-black/10 pb-2">
                <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[#14532D]">
                  Secret Santa Dispatch
                </span>
                <span className="font-mono text-[9px] text-[#575652]">
                  SEALED
                </span>
              </div>
              <div className="my-auto">
                <p className="font-serif text-sm italic text-[#575652]">
                  Dear {participantName},
                </p>
                <p className="mt-1 font-serif text-lg font-medium leading-snug text-[#161615]">
                  Opening your match…
                </p>
              </div>
              <div className="h-1 w-12 rounded-full bg-[#14532D]/25" />
            </motion.div>

            {/* Front Lower Pocket V-Fold (masks bottom of letter until it rises) */}
            <motion.div
              aria-hidden="true"
              animate={{ opacity: isRising ? 0 : 1, y: isRising ? 28 : 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              style={{
                clipPath: "polygon(0 20%, 50% 58%, 100% 20%, 100% 100%, 0 100%)",
              }}
              className="pointer-events-none absolute inset-0 z-30 rounded-xl bg-gradient-to-b from-[#BA2E22] to-[#982017]"
            />
            <motion.div
              aria-hidden="true"
              animate={{ opacity: isRising ? 0 : 1, y: isRising ? 28 : 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              style={{
                clipPath: "polygon(0 98%, 50% 56%, 100% 98%, 100% 100%, 0 100%)",
              }}
              className="pointer-events-none absolute inset-0 z-30 rounded-xl bg-black/15"
            />

            {/* 3D Animated Top Envelope Flap */}
            <motion.div
              initial={false}
              animate={{
                rotateX: isFlapOpen ? 180 : 0,
                zIndex: isFlapOpen ? 10 : 40,
                opacity: isRising ? 0 : 1,
                y: isRising ? 28 : 0,
              }}
              transition={{
                rotateX: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                opacity: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
                y: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
              }}
              style={{
                transformOrigin: "top center",
                transformStyle: "preserve-3d",
              }}
              className="pointer-events-none absolute inset-x-0 top-0 h-[102px] sm:h-[112px]"
            >
              {/* Outer crimson triangle */}
              <div
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  backfaceVisibility: "hidden",
                }}
                className="absolute inset-0 rounded-t-xl bg-gradient-to-b from-[#D23D2D] to-[#B0291D]"
              />
              {/* Inner flap triangle revealed once folded open */}
              <div
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  backfaceVisibility: "hidden",
                  transform: "rotateX(180deg)",
                }}
                className="absolute inset-0 rounded-t-xl bg-[#7D1A12]"
              />
            </motion.div>
          </div>
        </motion.div>
      </div>

      <div className="relative z-20">
        <h2 className="mt-4 font-serif text-2xl font-medium tracking-tight text-ink">
          Your Secret Santa envelope is ready
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-ink-muted">
          Make sure nobody is peeking at your screen. Tap the envelope to break
          the fold and reveal who you drew.
        </p>

        <div className="mt-6">
          <button
            type="button"
            disabled={stage !== "sealed"}
            onClick={startUnwrap}
            className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-65"
          >
            <MailOpen className="h-4 w-4" />
            {stage === "sealed" ? "Open envelope" : "Opening dispatch…"}
          </button>
        </div>
      </div>
    </div>
  );
}
