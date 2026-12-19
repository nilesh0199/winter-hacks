"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useSiteTheme } from "@/lib/theme";
import { BrandLogo } from "./BrandLogo";
import { RealSnowCanvas } from "./RealSnowCanvas";

/**
 * Interactive Winter Valley Footer powered by @palakonweb's Rewamp-UI RealSnow
 * cursor-draft snowfall canvas, synced site-wide Day/Night toggle,
 * editorial wordmark, and Team Bugging Bad stationery colophon.
 */
export function WinterVillageFooter({ noTopMargin = false }: { noTopMargin?: boolean } = {}) {
  const [theme, , toggleTheme] = useSiteTheme();
  const night = theme === "dark";

  const groundBg = night ? "#0B0E24" : "#FAF9FF";
  const wordmarkColor = night ? "#F6F5FC" : "#16163B";
  const subTextColor = night ? "rgba(232,234,252,0.78)" : "rgba(22,22,59,0.72)";
  const skyTextColor = "rgba(255,249,245,0.95)";

  return (
    <footer className={`${noTopMargin ? "" : "mt-16 "}border-t border-gold/25`}>
      <div className="relative overflow-hidden">
        {/* Interactive multi-layer bokeh snowfall field matching hero twilight alpine sky */}
        <div
          className="relative h-44 w-full overflow-hidden sm:h-52"
          style={{
            background: night
              ? "linear-gradient(125deg, #0D0F2E 0%, #1E1C52 54%, #421C44 100%)"
              : "linear-gradient(125deg, #434796 0%, #7C6BB8 52%, #C982AD 100%)",
          }}
        >
          <div className="absolute inset-0">
            <RealSnowCanvas night={night} density={0.62} speed={1.0} wind={0.28} />
          </div>

          {/* Smooth horizon ridge transition into ground colophon */}
          <svg
            viewBox="0 0 1440 44"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 z-[5] h-7 w-full sm:h-9"
          >
            <path
              d="M0 32 C 260 4, 520 42, 820 18 C 1080 0, 1280 34, 1440 16 L 1440 44 L 0 44 Z"
              fill={night ? "#1C2150" : "#DCDCF4"}
              opacity="0.88"
            />
            <path
              d="M0 38 C 320 18, 640 42, 980 24 C 1180 14, 1340 30, 1440 24 L 1440 44 L 0 44 Z"
              fill={groundBg}
            />
          </svg>

          {/* Top overlay bar inside snow sky */}
          <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-4 pb-10 pt-5 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span
                  className="block font-mono text-xs uppercase tracking-[0.18em] transition-colors duration-300"
                  style={{ color: skyTextColor }}
                >
                  {night ? "Cozy Eve · Winter Valley" : "Crisp Morning · Winter Valley"}
                </span>
                <span
                  className="hidden font-mono text-xs opacity-80 sm:block"
                  style={{ color: skyTextColor }}
                >
                  Move cursor across the sky to stir the snowfall
                </span>
              </div>

              <motion.button
                type="button"
                role="switch"
                aria-checked={night}
                aria-label="Toggle site dark and light mode"
                whileTap={{ scale: 0.94 }}
                onClick={toggleTheme}
                className={`pointer-events-auto inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors duration-200 ${
                  night
                    ? "border-white/20 bg-white/10 text-white hover:bg-white/15"
                    : "border-black/15 bg-white/90 text-ink shadow-xs hover:bg-white"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {night ? (
                    <motion.span
                      key="moon"
                      initial={{ rotate: -25, opacity: 0, scale: 0.8 }}
                      animate={{ rotate: 0, opacity: 1, scale: 1 }}
                      exit={{ rotate: 25, opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.16 }}
                      className="inline-flex items-center gap-1.5"
                    >
                      <Moon className="h-3.5 w-3.5 text-amber-300" />
                      <span>Night</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="sun"
                      initial={{ rotate: 25, opacity: 0, scale: 0.8 }}
                      animate={{ rotate: 0, opacity: 1, scale: 1 }}
                      exit={{ rotate: -25, opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.16 }}
                      className="inline-flex items-center gap-1.5"
                    >
                      <Sun className="h-3.5 w-3.5 text-amber-600" />
                      <span>Day</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>

            {/* Subtle horizon caption + studio 3D winter figurines */}
            <div className="flex items-end justify-between gap-2 sm:gap-4">
              <span
                className="min-w-0 font-mono text-[11px] uppercase leading-tight tracking-[0.1em] opacity-90 sm:text-xs sm:tracking-[0.14em]"
                style={{ color: skyTextColor }}
              >
                Organizer-blind sealed dispatch
              </span>
              <div className="flex shrink-0 items-end gap-1.5 sm:gap-2.5" aria-hidden="true">
                <img
                  src="/festive/hero-santa.png"
                  alt=""
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-[#FCE6A6]/75 shadow-lg sm:h-12 sm:w-12"
                />
                <img
                  src="/festive/hero-gift.png"
                  alt=""
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-[#FCE6A6]/70 shadow-lg sm:h-10 sm:w-10"
                />
                <img
                  src="/festive/hero-snowman.png"
                  alt=""
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-[#FCE6A6]/75 shadow-lg sm:h-11 sm:w-11"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Ground strip with bold editorial Wordmark Cutout + Bugging Bad Colophon */}
        <div
          className="border-t border-black/10 px-4 py-6 dark:border-white/10 sm:px-6 lg:px-8"
          style={{ backgroundColor: groundBg }}
        >
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <Link
              href="/"
              className="group flex items-center gap-3.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <BrandLogo size="lg" href={null} />
              <div>
                <p
                  className="font-serif text-2xl font-medium tracking-[-0.02em] group-hover:underline sm:text-3xl"
                  style={{ color: wordmarkColor }}
                >
                  Secret Santa, Sorted
                </p>
                <p
                  className="mt-1 font-mono text-xs"
                  style={{ color: subTextColor }}
                >
                  Constraint-aware · Organizer-blind · Zero-waste gifting
                </p>
              </div>
            </Link>

            <div
              className="flex flex-wrap items-center gap-4 font-mono text-xs"
              style={{ color: subTextColor }}
            >
              <Link href="/create" className="hover:underline">
                New Exchange
              </Link>
              <Link href="/demo" className="hover:underline">
                Algorithm Sandbox
              </Link>
              <a
                href="https://github.com/nilesh0199/winter-hacks"
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                GitHub ↗
              </a>
            </div>
          </div>

          <div
            className={`mx-auto mt-5 flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t pt-4 font-mono text-xs ${
              night ? "border-white/10" : "border-black/10"
            }`}
            style={{ color: subTextColor }}
          >
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-[0.14em] opacity-75">
                Team
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-medium tracking-tight ${
                  night
                    ? "border-white/20 bg-white/5 text-[#F8F6F2]"
                    : "border-black/15 bg-white text-[#161615]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    night ? "bg-[#EF4444]" : "bg-danger"
                  }`}
                />
                Bugging Bad
              </span>
            </div>
            <span className="tracking-[0.06em]">
              Built for Winter Hacks
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
