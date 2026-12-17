"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import wrappedGiftData from "@/assets/animations/wrapped-gift.json";
import partyPopperData from "@/assets/animations/party-popper.json";
import sparklesData from "@/assets/animations/sparkles.json";
import { LottiePlayer } from "./LottiePlayer";
import { MagneticWrap } from "./MagneticButton";

/**
 * Interactive Secret Santa Gift Box Unwrap Ceremony:
 * - Real Google Noto Animated Gift Lottie (`wrapped-gift.json`)
 * - Subtle cursor-driven 3D tilt (spring physics)
 * - Perforated paper dispatch tag
 * - Tapping bursts a party-popper Lottie & reveals your match
 */
export function GiftUnwrapBox({
  participantName,
  onUnwrap,
}: {
  participantName: string;
  onUnwrap: () => void | Promise<void>;
}) {
  const [opening, setOpening] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const boxRef = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (
      opening ||
      (typeof window !== "undefined" &&
        (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          window.matchMedia("(pointer: coarse)").matches))
    ) {
      return;
    }
    const el = boxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setTilt({ rx: -ny * 7, ry: nx * 8 });
  }

  function handleUnwrapClick() {
    if (opening) return;
    setOpening(true);
    setTilt({ rx: 0, ry: 0 });
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(
      () => {
        void onUnwrap();
      },
      reduced ? 10 : 420
    );
  }

  return (
    <div
      ref={boxRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="relative overflow-hidden rounded-xl border border-black/15 bg-white p-8 text-center"
    >
      {/* Perforated stationery tag header */}
      <div className="mx-auto mb-3 inline-flex items-center gap-2 border-b border-dashed border-black/20 pb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
        <span>Sealed Dispatch</span>
        <span>·</span>
        <span className="text-accent">For {participantName}</span>
      </div>

      <motion.div
        animate={{
          rotateX: tilt.rx,
          rotateY: tilt.ry,
          scale: opening ? [1, 1.09, 0.94] : 1,
        }}
        transition={{ type: "spring", stiffness: 280, damping: 20 }}
        style={{ transformPerspective: 700 }}
        className="relative mx-auto flex h-40 w-44 items-center justify-center"
      >
        {/* Subtle ambient sparkles behind gift */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
        >
          <LottiePlayer src={sparklesData} loop autoplay className="h-full w-full" />
        </div>

        {/* Party popper Lottie burst when unwrapping */}
        {opening && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 z-20"
          >
            <LottiePlayer
              src={partyPopperData}
              loop={false}
              autoplay
              className="h-full w-full"
            />
          </div>
        )}

        <motion.button
          type="button"
          onClick={handleUnwrapClick}
          whileHover={{ scale: 1.05, y: -3 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: "spring", stiffness: 380, damping: 22 }}
          aria-label="Tap gift box to unwrap your Secret Santa match"
          className="relative z-10 flex h-36 w-36 cursor-pointer items-center justify-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <LottiePlayer
            src={wrappedGiftData}
            loop
            autoplay
            speed={opening ? 2 : 1}
            className="h-36 w-36 drop-shadow-sm"
          />
        </motion.button>
      </motion.div>

      <h2 className="mt-2 font-serif text-2xl font-medium tracking-tight text-ink">
        Your Secret Santa match is wrapped &amp; ready
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-ink-muted">
        Make sure nobody is peeking at your screen. Pull the ribbon below to
        unbox who you&apos;re gifting to.
      </p>

      <div className="mt-6">
        <MagneticWrap strength={0.2}>
          <button
            type="button"
            disabled={opening}
            onClick={handleUnwrapClick}
            className="btn-tactile inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-70"
          >
            <Sparkles className="h-4 w-4" />
            {opening ? "Unwrapping…" : "Reveal who I drew"}
          </button>
        </MagneticWrap>
      </div>
    </div>
  );
}
