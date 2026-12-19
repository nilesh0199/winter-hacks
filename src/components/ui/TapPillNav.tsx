"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface NavTabItem<T extends string> {
  id: T;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
  badgeDot?: boolean;
  shortcuts?: Array<{ label: string; onSelect: () => void }>;
}

interface SegmentedPillTabsProps<T extends string> {
  items: NavTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
}

/**
 * Tap pill glide segmented control (UI Motion PDF #4) with ResizeObserver,
 * Tap-to-top (Nav PDF #11), and subtle haptic feedback.
 */
export function SegmentedPillTabs<T extends string>({
  items,
  activeId,
  onChange,
  className = "",
}: SegmentedPillTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const update = () => {
      const activeEl = tabRefs.current[activeId];
      if (!activeEl) return;
      setPillStyle({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        ready: true,
      });
    };
    update();
    if (typeof ResizeObserver === "undefined" || !containerRef.current) return;
    const ro = new ResizeObserver(update);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [activeId, items]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={`relative inline-flex items-center rounded-full border border-black/10 bg-surface-subtle p-1 ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 top-1 rounded-full bg-white shadow-sm"
        style={{
          transform: `translateX(${Math.max(0, pillStyle.left - 4)}px)`,
          width: `${pillStyle.width}px`,
          opacity: pillStyle.ready ? 1 : 0,
          transition: pillStyle.ready
            ? "transform 220ms cubic-bezier(0.3, 1.25, 0.5, 1), width 220ms cubic-bezier(0.3, 1.25, 0.5, 1)"
            : "none",
        }}
      />
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              if (isActive) {
                window.scrollTo({ top: 0, behavior: "smooth" });
              } else {
                if (typeof navigator !== "undefined" && "vibrate" in navigator) {
                  navigator.vibrate?.(8);
                }
                onChange(item.id);
              }
            }}
            className={`relative z-10 flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-[38px] sm:px-3.5 sm:py-1.5 sm:text-sm ${
              isActive ? "text-ink" : "text-ink-muted hover:text-ink"
            }`}
          >
            <span className={isActive ? "animate-tab-bounce" : ""}>
              {item.icon}
            </span>
            <span>{item.label}</span>
            {item.badgeCount !== undefined && item.badgeCount > 0 ? (
              <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] font-semibold text-white">
                {item.badgeCount}
              </span>
            ) : item.badgeDot ? (
              <span
                aria-label="Needs attention"
                className="h-2 w-2 rounded-full bg-amber-500"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

interface FloatingBottomPillProps<T extends string> {
  items: NavTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  hidden?: boolean;
}

/**
 * Mobile floating pill navigation bar:
 * - #1 Shrinks on scroll (hides labels & tucks down when reading, expands on scroll up)
 * - #2 Floating rounded blurred pill
 * - #5 Animated icons
 * - #8 Hold for shortcuts (long-press tab for quick actions)
 * - #11 Tap active tab to scroll to top
 * - #13 Focus mode (hidden during modals/curtains)
 * - #14 Badges + #15 Haptics
 */
export function FloatingBottomPill<T extends string>({
  items,
  activeId,
  onChange,
  hidden = false,
}: FloatingBottomPillProps<T>) {
  const [compact, setCompact] = useState(false);
  const [shortcutTab, setShortcutTab] = useState<T | null>(null);
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 70 && y > lastY + 5) {
        setCompact(true);
      } else if (y < lastY - 5 || y < 30) {
        setCompact(false);
      }
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (hidden) return null;

  const activeShortcutItem = shortcutTab
    ? items.find((i) => i.id === shortcutTab)
    : null;

  return (
    <nav
      aria-label="Primary navigation"
      className={`fixed bottom-4 left-1/2 z-40 -translate-x-1/2 transition-all duration-200 md:hidden ${
        compact
          ? "translate-y-1.5 scale-[0.92] opacity-95"
          : "translate-y-0 scale-100 opacity-100"
      }`}
    >
      {activeShortcutItem?.shortcuts && activeShortcutItem.shortcuts.length > 0 && (
        <div className="animate-origin-menu mb-2 origin-bottom rounded-2xl border border-black/10 bg-white/95 p-1.5 shadow-pill backdrop-blur-md">
          {activeShortcutItem.shortcuts.map((sc, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setShortcutTab(null);
                sc.onSelect();
              }}
              className="block w-full rounded-xl px-3.5 py-2 text-left text-xs font-medium text-ink hover:bg-surface-subtle"
            >
              {sc.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-1 rounded-full border border-black/10 bg-white/90 px-2 py-1.5 shadow-pill backdrop-blur-md">
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={() => {
                if (!item.shortcuts?.length) return;
                longPressRef.current = setTimeout(() => {
                  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
                    navigator.vibrate?.(12);
                  }
                  setShortcutTab((prev) =>
                    prev === item.id ? null : item.id
                  );
                }, 420);
              }}
              onPointerUp={() => {
                if (longPressRef.current) {
                  clearTimeout(longPressRef.current);
                  longPressRef.current = null;
                }
              }}
              onPointerLeave={() => {
                if (longPressRef.current) {
                  clearTimeout(longPressRef.current);
                  longPressRef.current = null;
                }
              }}
              onClick={() => {
                setShortcutTab(null);
                if (isActive) {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                } else {
                  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
                    navigator.vibrate?.(8);
                  }
                  onChange(item.id);
                }
              }}
              className={`relative flex min-h-[44px] min-w-[64px] flex-col items-center justify-center rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? "bg-accent/10 text-accent"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <span className="relative flex items-center justify-center">
                <span className={isActive ? "animate-tab-bounce" : ""}>
                  {item.icon}
                </span>
                {item.badgeCount !== undefined && item.badgeCount > 0 ? (
                  <span className="absolute -right-2.5 -top-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] font-semibold text-white ring-2 ring-white">
                    {item.badgeCount}
                  </span>
                ) : item.badgeDot ? (
                  <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                ) : null}
              </span>
              {!compact && <span className="mt-0.5 whitespace-nowrap">{item.label}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
