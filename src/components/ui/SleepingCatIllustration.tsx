"use client";

import React from "react";
import sleepingCatData from "@/assets/animations/sleeping-cat.json";
import { LottiePlayer } from "./LottiePlayer";

/**
 * Calm, smoothly animated sleeping cat Lottie illustration (Sleeping Cat
 * Breathing Loop by MereCalm) used on 404 and recovery cards.
 */
export function SleepingCatIllustration({ caption }: { caption?: string }) {
  return (
    <div className="relative mx-auto flex w-fit flex-col items-center select-none">
      <div
        role="img"
        aria-label="Sleeping cat illustration"
        className="relative flex h-56 w-80 max-w-full items-center justify-center overflow-hidden rounded-2xl sm:h-64 sm:w-96"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-5 h-6 w-52 rounded-full bg-black/[0.07] blur-md"
        />

        <div className="relative z-10 h-full w-full origin-center scale-[1.75]">
          <LottiePlayer
            src={sleepingCatData}
            loop
            autoplay
            className="h-full w-full"
          />
        </div>
      </div>

      {caption && (
        <span className="mt-1 font-mono text-[10px] text-ink-subtle">
          {caption}
        </span>
      )}
    </div>
  );
}
