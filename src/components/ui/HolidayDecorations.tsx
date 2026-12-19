"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { isSoundEnabled, playFestiveChime } from "@/lib/festive";
import { ConfettiBurst } from "./ConfettiBurst";
import { LottiePlayer } from "./LottiePlayer";

const lottieCache = new Map<string, object>();

const LOTTIE_FALLBACKS: Record<string, string> = {
  gift: "/festive/hero-gift.png",
  bell: "/festive/bell-3d.png",
  snowman: "/festive/hero-snowman.png",
  party: "/festive/candy-3d.png",
  sparkles: "/festive/tree-3d.png",
};

/**
 * Renders real official Google Noto Animated Emoji Lottie JSONs cached from /public/festive/,
 * with crisp Microsoft 3D Fluent PNG fallbacks while loading or under reduced-motion.
 */
export function FestiveLottieSticker({
  name,
  className = "h-10 w-10",
  speed = 0.9,
  alt = "",
}: {
  name: "gift" | "bell" | "snowman" | "party" | "sparkles";
  className?: string;
  speed?: number;
  alt?: string;
}) {
  const [data, setData] = useState<object | null>(
    () => lottieCache.get(name) ?? null
  );
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setReduced(true);
      return;
    }
    if (lottieCache.has(name)) {
      setData(lottieCache.get(name)!);
      return;
    }
    let alive = true;
    fetch(`/festive/${name}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!alive || !json) return;
        lottieCache.set(name, json);
        setData(json);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [name]);

  if (reduced || !data) {
    return (
      <img
        src={LOTTIE_FALLBACKS[name]}
        alt={alt}
        aria-hidden={alt ? undefined : true}
        className={`shrink-0 object-contain drop-shadow-sm ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden={alt ? undefined : true}
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
    >
      <LottiePlayer
        src={data}
        speed={speed}
        loop
        autoplay
        className="h-full w-full"
        fallback={
          <img
            src={LOTTIE_FALLBACKS[name]}
            alt={alt}
            aria-hidden={alt ? undefined : true}
            className="h-full w-full shrink-0 rounded-full object-cover"
          />
        }
      />
    </span>
  );
}

/**
 * Wraps a primary CTA button with a real Microsoft 3D gold bell hanging playfully
 * from the top-right corner. Gently sways and rings faster on hover.
 */
export function HangingBellWrap({
  children,
  className = "",
  bellSize = "h-6 w-6",
}: {
  children: React.ReactNode;
  className?: string;
  bellSize?: string;
}) {
  return (
    <span className={`group/bell relative inline-flex ${className}`}>
      {children}
      <img
        src="/festive/bell-3d.png"
        alt=""
        aria-hidden="true"
        className={`holiday-hanging-bell pointer-events-none absolute -right-2 -top-2.5 z-20 object-contain drop-shadow-[0_4px_6px_rgba(26,22,19,0.28)] ${bellSize}`}
      />
    </span>
  );
}

interface VisitorLine {
  text: string;
  tab?: "chat" | "wishlist" | "match";
  cta?: string;
}

interface VisitorDef {
  id: string;
  src: string;
  label: string;
  lines: VisitorLine[];
}

const VISITORS: VisitorDef[] = [
  {
    id: "santa",
    src: "/festive/hero-santa.png",
    label: "Santa Claus",
    lines: [
      { text: "Ho ho ho! Happy gifting!" },
      { text: "Shh… keep your match a secret!" },
      { text: "Checked your wishlist twice?", tab: "wishlist", cta: "Open My Wishlist →" },
    ],
  },
  {
    id: "elf",
    src: "/festive/hero-elf.jpg",
    label: "Workshop Elf",
    lines: [
      { text: "Elf tip: try the Vibe Card Deck!", tab: "wishlist", cta: "Open Vibe Deck →" },
      { text: "Zero bad gifts on our watch!" },
      { text: "Wrapped gifts make Santa proud!" },
    ],
  },
  {
    id: "deer",
    src: "/festive/hero-reindeer.jpg",
    label: "Dasher",
    lines: [
      { text: "Don't miss the shipping date!" },
      { text: "Tap me for festive confetti!" },
      { text: "Sleigh routes across India ready!" },
    ],
  },
  {
    id: "snowman",
    src: "/festive/hero-snowman.png",
    label: "Frosty",
    lines: [
      { text: "Cozy weather for gift picking!" },
      { text: "Psst — Gift Fit Check saves money!", tab: "match", cta: "Open My Match →" },
      { text: "Say hi in Anonymous Gift Chat!", tab: "chat" },
    ],
  },
];

/**
 * Playful non-blocking Santa / Elf / Reindeer / Snowman visitor that occasionally
 * peeks up from the corner of the screen. Clicking a tip bubble or character opens
 * the matching portal tab (e.g. Gift Chat) or bursts festive confetti!
 */
export function PeekingHolidayVisitor() {
  const pathname = usePathname() || "/";
  const isPortal = pathname.startsWith("/r/");
  const isAllowed =
    isPortal ||
    pathname.startsWith("/demo") ||
    pathname.startsWith("/join/") ||
    pathname.startsWith("/account");

  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [visitorIdx, setVisitorIdx] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const [confettiTick, setConfettiTick] = useState(0);
  const timerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("sss_visitor_hide") === "1") {
        setDismissed(true);
        return;
      }
    } catch {
      // Ignore
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const showOnce = (delayMs: number) => {
      timerRef.current = window.setTimeout(() => {
        setVisitorIdx((prev) => (prev + 1) % VISITORS.length);
        setLineIdx(Math.floor(Math.random() * 3));
        setVisible(true);
        hideTimerRef.current = window.setTimeout(() => {
          setVisible(false);
          // Peek back playfully every ~38s
          showOnce(38000);
        }, 7500);
      }, delayMs);
    };

    // First friendly peek arrives smoothly ~5s after landing
    showOnce(5000);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  if (dismissed || !isAllowed) return null;

  const visitor = VISITORS[visitorIdx % VISITORS.length];
  const rawLine = visitor.lines[lineIdx % visitor.lines.length];
  // Only show portal-tab prompts (e.g. Gift Chat / Vibe Deck) when actually on a participant portal
  const line =
    !isPortal && rawLine.tab
      ? visitor.lines.find((l) => !l.tab) ?? rawLine
      : rawLine;
  const activeTab = isPortal ? line.tab : undefined;

  function handleDismiss(e: React.MouseEvent) {
    e.stopPropagation();
    setVisible(false);
    setDismissed(true);
    try {
      sessionStorage.setItem("sss_visitor_hide", "1");
    } catch {
      // Ignore
    }
  }

  function handleTap() {
    if (activeTab) {
      window.dispatchEvent(
        new CustomEvent("sss:navigate-tab", { detail: { tab: activeTab } })
      );
      if (isSoundEnabled()) playFestiveChime("stamp");
      setVisible(false);
      return;
    }
    setConfettiTick((t) => t + 1);
    if (isSoundEnabled()) playFestiveChime("cheer");
    setVisible(false);
  }

  return (
    <>
      <ConfettiBurst triggerKey={confettiTick} />
      <AnimatePresence>
        {visible && (
          <motion.div
            key={`${visitor.id}-${lineIdx}`}
            initial={{ y: 80, opacity: 0, rotate: -6 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: 90, opacity: 0, rotate: 6 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="fixed bottom-20 right-2.5 z-40 flex items-end gap-1.5 md:bottom-5 md:right-6 md:gap-2"
          >
            <div className="relative max-w-[196px] rounded-2xl border border-gold/45 bg-white shadow-pill sm:max-w-[228px]">
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Hide holiday visitor"
                className="absolute -right-2 -top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-black/10 bg-surface text-ink-subtle hover:text-danger"
              >
                <X className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={handleTap}
                className="block w-full rounded-2xl px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-surface/60 sm:px-3.5 sm:py-2.5 sm:text-[13px]"
              >
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-danger">
                  {visitor.label}
                </p>
                <p className="mt-0.5 font-medium leading-snug text-ink">{line.text}</p>
                {activeTab && line.cta && (
                  <p className="mt-1 font-mono text-xs font-semibold text-accent">
                    {line.cta}
                  </p>
                )}
              </button>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.1, rotate: 8 }}
              whileTap={{ scale: 0.92 }}
              onClick={handleTap}
              aria-label={
                activeTab
                  ? line.cta
                    ? `${visitor.label} — ${line.cta}`
                    : `${visitor.label} — ${line.text}`
                  : `${visitor.label} — tap for festive confetti`
              }
              className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-gold/80 bg-[#1A1942] shadow-[0_10px_24px_-4px_rgba(26,25,66,0.42)] sm:h-[76px] sm:w-[76px]"
            >
              <img
                src={visitor.src}
                alt={visitor.label}
                className="h-full w-full object-cover object-top"
              />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
