"use client";

import React from "react";
import dynamic from "next/dynamic";

const DynamicLottie = dynamic(
  () => import("lottie-react").then((mod) => mod.Lottie),
  { ssr: false }
);

/**
 * SSR-safe wrapper around lottie-react v3's named `Lottie` player.
 * Shows an optional image fallback while hydrating so stickers never flash grey.
 */
export function LottiePlayer({
  src,
  loop = true,
  autoplay = true,
  speed = 1,
  className = "",
  fallback,
}: {
  src: object;
  loop?: boolean | number;
  autoplay?: boolean;
  speed?: number;
  className?: string;
  fallback?: React.ReactNode;
}) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted && fallback) {
    return <span className={`inline-flex items-center justify-center ${className}`}>{fallback}</span>;
  }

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
