"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SleepingCatIllustration } from "@/components/ui/SleepingCatIllustration";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface bg-editorial-grid px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-black/15 bg-white p-8 text-center">
        <div className="mb-3 flex justify-center">
          <BrandLogo size="lg" />
        </div>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
          Temporary Hiccup · Safe Recovery
        </p>

        <div className="my-4">
          <SleepingCatIllustration caption="All your exchanges stay safely sealed" />
        </div>

        <h1 className="font-serif text-2xl font-medium tracking-tight text-ink">
          Something paused for a quick catnap
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          Your exchanges and sealed assignments are untouched. Tap retry below
          or return home to resume your workspace.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="btn-tactile min-h-[44px] rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-black/15 bg-white px-5 py-2.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
