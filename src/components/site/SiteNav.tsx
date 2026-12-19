"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/ui/BrandLogo";
import "./site.css";

type IconName = "home" | "route" | "spark" | "shield" | "help";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/how", label: "How it works", icon: "route" },
  { href: "/features", label: "Features", icon: "spark" },
  { href: "/privacy", label: "Privacy", icon: "shield" },
  { href: "/faq", label: "FAQ", icon: "help" },
];

const ICONS: Record<IconName, React.ReactNode> = {
  home: <path d="M3.5 10.5 12 4l8.5 6.5V19a1 1 0 0 1-1 1H15v-5.5H9V20H4.5a1 1 0 0 1-1-1z" />,
  route: (
    <>
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <path d="M8 18h6.5a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6H16" />
    </>
  ),
  spark: <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9zM18.5 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />,
  shield: (
    <>
      <path d="M12 3.2 5 5.8v5.6c0 4.2 2.8 7.6 7 9.4 4.2-1.8 7-5.2 7-9.4V5.8z" />
      <path d="m9 12.2 2.2 2.2L15.2 10" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.8M12 16.6v.1" />
    </>
  ),
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" className="site-nav__icon" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

/**
 * Floating glass oval navigation.
 * - Constant-size desktop tabs eliminate layout reflow during switches.
 * - Clicking a tab starts a slow, silky 560ms bubble glide immediately without
 *   waiting for Next.js route compilation, and prefetches every tab route.
 */
export function SiteNav({ right }: { right?: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const routeActive = Math.max(
    0,
    TABS.findIndex((t) => (t.href === "/" ? pathname === "/" : pathname === t.href || pathname.startsWith(`${t.href}/`)))
  );
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const active = pendingIndex ?? routeActive;

  const nav = useRef<HTMLElement>(null);
  const glide = useRef<HTMLSpanElement>(null);
  const tabs = useRef<(HTMLAnchorElement | null)[]>([]);
  const mountedRef = useRef(false);
  const [mode, setMode] = useState<"top" | "down" | "up">("top");

  // Warm all marketing routes so tab content swaps feel immediate.
  useEffect(() => {
    TABS.forEach((t) => {
      if (t.href !== pathname) {
        try {
          router.prefetch(t.href);
        } catch {
          // Ignore prefetch errors in offline/dev states.
        }
      }
    });
  }, [router, pathname]);

  // Clear optimistic pending selection once Next.js route catches up.
  useEffect(() => {
    setPendingIndex(null);
  }, [pathname]);

  const placeGlide = useCallback((instant = false) => {
    const el = tabs.current[active];
    const g = glide.current;
    if (!el || !g) return;
    if (instant) {
      g.style.transition = "none";
    } else {
      g.style.transition = "";
    }
    g.style.transform = `translate3d(${el.offsetLeft}px, 0, 0)`;
    g.style.width = `${el.offsetWidth}px`;
    g.style.opacity = "1";
    if (instant) {
      // Flush style once so subsequent switches animate smoothly.
      void g.offsetWidth;
      g.style.transition = "";
    }
  }, [active]);

  useLayoutEffect(() => {
    const instant = !mountedRef.current;
    mountedRef.current = true;
    placeGlide(instant);
  }, [placeGlide]);

  useEffect(() => {
    const onResize = () => placeGlide(true);
    window.addEventListener("resize", onResize, { passive: true });
    document.fonts?.ready.then(() => placeGlide(true)).catch(() => undefined);
    return () => window.removeEventListener("resize", onResize);
  }, [placeGlide]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY;
      if (y < 40) setMode("top");
      else if (dy > 6) setMode("down");
      else if (dy < -6) setMode("up");
      if (Math.abs(dy) > 6) lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="site-nav" data-mode={mode}>
      <div className="site-nav__bar">
        <Link href="/" className="site-nav__brand" aria-label="Secret Santa, Sorted home">
          <BrandLogo size="md" href={null} />
          <span className="site-nav__word">
            Secret Santa<span>, Sorted</span>
          </span>
        </Link>

        <nav
          ref={nav}
          className="site-nav__pill"
          aria-label="Primary"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
            e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
          }}
        >
          <span ref={glide} className="site-nav__glide" aria-hidden="true" />
          {TABS.map((t, i) => {
            const on = i === active;
            return (
              <Link
                key={t.href}
                href={t.href}
                prefetch
                ref={(el) => { tabs.current[i] = el; }}
                className="site-nav__tab"
                data-active={on ? "1" : "0"}
                aria-current={i === routeActive ? "page" : undefined}
                onClick={(e) => {
                  if (i === routeActive && pendingIndex === null) {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    return;
                  }
                  setPendingIndex(i);
                }}
              >
                <Icon name={t.icon} />
                <span className="site-nav__label">{t.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="site-nav__right">
          {right}
          <Link href="/create" className="site-nav__cta">
            Start an exchange
          </Link>
        </div>
      </div>
    </header>
  );
}
