"use client";

import React from "react";

function Bar({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  const radiusClass = /\brounded-/.test(className) ? "" : "rounded-md";
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer ${radiusClass} ${className}`}
      style={style}
    />
  );
}

/**
 * Generic fallback skeleton matching classic rounded-lg stationery proportions.
 */
export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="rounded-lg border border-black/15 bg-white p-6">
      <Bar className="h-5 w-44" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <Bar
            key={idx}
            className="h-4"
            style={{ width: `${88 - idx * 14}%` }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * 1:1 Layout-matched skeleton for OrganizerDashboard (/e/[organizerCode]).
 * Mirrors the exact sticky header, editorial masthead, 3-column hairline
 * readiness strip, and participant directory rows so zero layout jump occurs.
 */
export function OrganizerSkeleton() {
  return (
    <div
      className="min-h-screen bg-surface pb-28 md:pb-14"
      aria-busy="true"
      aria-label="Loading organizer workspace"
    >
      {/* Sticky header mirror */}
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Bar className="h-9 w-9 rounded-full" />
            <Bar className="h-3.5 w-44" />
          </div>
          <div className="flex items-center gap-2">
            <Bar className="hidden h-10 w-80 rounded-full md:block" />
            <Bar className="h-9 w-24 rounded-full" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* Masthead + 3-col hairline readiness strip mirror */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <Bar className="h-9 w-72 sm:h-10 sm:w-96" />
            <Bar className="h-4 w-24" />
          </div>

          <div className="grid grid-cols-1 divide-y divide-black/10 border-y border-black/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex items-center justify-between py-3 sm:pr-4">
              <div className="space-y-1.5">
                <Bar className="h-2.5 w-16" />
                <Bar className="h-4 w-24" />
              </div>
              <Bar className="h-9 w-16 rounded-md" />
            </div>
            <div className="space-y-1.5 py-3 sm:px-4">
              <Bar className="h-2.5 w-24" />
              <Bar className="h-4 w-44" />
            </div>
            <div className="space-y-1.5 py-3 sm:pl-4">
              <Bar className="h-2.5 w-16" />
              <Bar className="h-4 w-40" />
            </div>
          </div>
        </section>

        {/* Directory header + search mirror */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1.5">
              <Bar className="h-5 w-48" />
              <Bar className="h-3 w-72" />
            </div>
            <Bar className="h-10 w-10 rounded-full" />
          </div>

          {/* 2-col participant card grid mirror */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/15 bg-white p-4 sm:px-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <Bar className="h-4 w-24" />
                    <span className="flex items-center gap-1.5">
                      <Bar className="h-1.5 w-1.5 rounded-full" />
                      <Bar className="h-3 w-20" />
                    </span>
                  </div>
                  <Bar className="h-3 w-52" />
                </div>
                <div className="flex items-center gap-2">
                  <Bar className="h-10 w-32 rounded-md" />
                  <Bar className="h-10 w-24 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

/**
 * 1:1 Layout-matched skeleton for ParticipantPortal (/r/[token]).
 * Mirrors the exact header, 3-col hairline metadata strip, account lock row,
 * and engraved Secret Santa Dispatch card.
 */
export function ParticipantSkeleton() {
  return (
    <div
      className="min-h-screen bg-surface bg-editorial-grid pb-28 md:pb-14"
      aria-busy="true"
      aria-label="Loading Secret Santa portal"
    >
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="space-y-1.5">
            <Bar className="h-2.5 w-36" />
            <Bar className="h-6 w-28" />
          </div>
          <Bar className="hidden h-10 w-72 rounded-full md:block" />
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* 3-col hairline metadata ledger mirror */}
        <div className="grid grid-cols-1 divide-y divide-black/10 border-y border-black/10 py-2 text-center sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[0, 1, 2].map((col) => (
            <div key={col} className="flex flex-col items-center space-y-1.5 py-2">
              <Bar className="h-2.5 w-20" />
              <Bar className="h-4 w-28" />
            </div>
          ))}
        </div>

        {/* Hairline account lock row mirror */}
        <div className="flex items-center justify-between border-b border-black/10 pb-3">
          <Bar className="h-3.5 w-60" />
          <Bar className="h-7 w-24 rounded-md" />
        </div>

        {/* Engraved Dispatch Card mirror */}
        <div className="rounded-lg border border-black/15 bg-white p-6 ring-1 ring-inset ring-black/[0.05] sm:p-7">
          <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-5">
            <div className="space-y-2.5">
              <Bar className="h-2.5 w-40" />
              <Bar className="h-9 w-44 sm:h-10" />
              <Bar className="h-4 w-36" />
              <Bar className="h-3 w-48" />
            </div>
            <Bar className="h-14 w-14 rounded-full" />
          </div>

          <div className="space-y-3 border-b border-black/10 py-4">
            <Bar className="h-2.5 w-32" />
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-3/4" />
          </div>

          <div className="space-y-2 pt-4">
            <Bar className="h-2.5 w-36" />
            <Bar className="h-4 w-64" />
          </div>
        </div>
      </main>
    </div>
  );
}

/**
 * 1:1 Layout-matched skeleton for AccountHub (/account).
 */
export function AccountSkeleton() {
  return (
    <div
      className="min-h-screen bg-surface bg-editorial-grid"
      aria-busy="true"
      aria-label="Loading account hub"
    >
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Bar className="h-9 w-9 rounded-full" />
            <Bar className="h-3.5 w-36" />
          </div>
          <Bar className="h-9 w-24 rounded-full" />
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <section className="space-y-2 border-b border-black/10 pb-6">
          <Bar className="h-2.5 w-52" />
          <Bar className="h-9 w-64 sm:h-10" />
        </section>

        {[0, 1].map((sec) => (
          <section key={sec} className="space-y-3">
            <div className="flex items-center justify-between">
              <Bar className="h-4 w-48" />
              <Bar className="h-3.5 w-20" />
            </div>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {[0, 1].map((row) => (
                <div
                  key={row}
                  className="flex items-center justify-between gap-3 rounded-xl border border-black/15 bg-white p-4 sm:px-5"
                >
                  <div className="space-y-2">
                    <Bar className="h-4 w-52" />
                    <Bar className="h-3 w-44" />
                  </div>
                  <Bar className="h-4 w-24" />
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

/**
 * 1:1 Layout-matched skeleton for GroupInviteClient (/join/[joinCode]).
 */
export function GroupInviteSkeleton() {
  return (
    <div
      className="flex min-h-screen flex-col justify-between bg-surface bg-editorial-grid"
      aria-busy="true"
      aria-label="Loading group invite"
    >
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Bar className="h-9 w-9 rounded-full" />
            <Bar className="hidden h-4 w-36 min-[410px]:block" />
          </div>
          <div className="flex items-center gap-2">
            <Bar className="h-9 w-9 rounded-full" />
            <Bar className="h-9 w-24 rounded-full" />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full space-y-5 rounded-xl border border-black/15 bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <Bar className="h-3 w-40" />
            <Bar className="h-3 w-28" />
          </div>
          <Bar className="h-9 w-3/4 rounded-lg" />
          <div className="grid grid-cols-3 gap-3 border-y border-black/10 py-4">
            <Bar className="h-10 rounded-lg" />
            <Bar className="h-10 rounded-lg" />
            <Bar className="h-10 rounded-lg" />
          </div>
          <Bar className="h-11 w-full rounded-xl" />
          <Bar className="h-11 w-full rounded-xl" />
        </div>
      </main>
    </div>
  );
}
