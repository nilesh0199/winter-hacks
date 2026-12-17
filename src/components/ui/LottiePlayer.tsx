"use client";

import React from "react";
import dynamic from "next/dynamic";

const DynamicLottie = dynamic(
  () => import("lottie-react").then((mod) => mod.Lottie),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="h-full w-full rounded-2xl bg-surface-subtle/60 skeleton-shimmer"
      />
    ),
  }
);

/**
 * SSR-safe wrapper around lottie-react v3's named `Lottie` player.
 * Supports reactive `speed`, `loop`, and `autoplay` directly via props.
 */
export function LottiePlayer({
  src,
  loop = true,
  autoplay = true,
  speed = 1,
  className = "",
}: {
  src: object;
  loop?: boolean | number;
  autoplay?: boolean;
  speed?: number;
  className?: string;
}) {
  return (
    <DynamicLottie
      src={src}
      loop={loop}
      autoplay={autoplay}
      speed={speed}
      className={className}
    />
  );
}
