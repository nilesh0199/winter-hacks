"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/ui/BrandLogo";
import "./site.css";

type IconName = "home" | "route" | "spark" | "shield" | "help";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/how-it-works", label: "How it works", icon: "route" },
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

function Icon({ name, pop }: { name: IconName; pop: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className={`site-nav__icon${pop ? " site-nav__icon--pop" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));

/**
 * Floating glass oval navigation.
 * - The active tab grows, gets a bigger label, and a dark pill glides to it.
 * - Scrolling down tucks it away (mobile) or compacts it (desktop); scrolling up brings it back.
 * - Tapping the active tab scrolls to the top. Respects reduced motion.
 */
export function SiteNav({ right }: { right?: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const active = Math.max(
    0,
    TABS.findIndex((t) => (t.href === "/" ? pathname === "/" : pathname === t.href || pathname.startsWith(`${t.href}/`)))
  );
  const nav = useRef<HTMLElement>(null);
  const glide = useRef<HTMLSpanElement>(null);
  const tabs = useRef<(HTMLAnchorElement | null)[]>([]);
  const state = useRef({ x: 0, w: 0, init: false, raf: 0 });
  const [mode, setMode] = useState<"top" | "down" | "up">("top");

  const follow = useCallback(() => {
    const s = state.current;
    cancelAnimationFrame(s.raf);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let last = start;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const el = tabs.current[active];
      const g = glide.current;
      if (!el || !g) return;
      const tx = el.offsetLeft;
      const tw = el.offsetWidth;
      if (!s.init || reduce) {
        s.x = tx; s.w = tw; s.init = true;
      } else {
        s.x = damp(s.x, tx, 15, dt);
        s.w = damp(s.w, tw, 15, dt);
      }
      // Liquid feel: the indicator stretches while it travels, then settles back to its natural size.
      const stretch = Math.min(Math.abs(tx - s.x) / 180, 0.26);
      g.style.transform = `translate3d(${s.x}px,0,0) scale(${1 + stretch}, ${1 - stretch * 0.4})`;
      g.style.width = `${s.w}px`;
      g.style.opacity = "1";
      // keep following while the tabs themselves are still resizing
      if (Math.abs(s.x - tx) > 0.4 || Math.abs(s.w - tw) > 0.4 || now - start < 520) s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  }, [active]);

  useEffect(() => {
    follow();
    return () => cancelAnimationFrame(state.current.raf);
  }, [follow]);

  useEffect(() => {
    if (!nav.current) return;
    const ro = new ResizeObserver(follow);
    ro.observe(nav.current);
    document.fonts?.ready.then(follow).catch(() => undefined);
    return () => ro.disconnect();
  }, [follow]);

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
                ref={(el) => { tabs.current[i] = el; }}
                className="site-nav__tab"
                data-active={on ? "1" : "0"}
                aria-current={on ? "page" : undefined}
                onClick={(e) => {
                  if (on) {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
              >
                <Icon key={on ? pathname : t.href} name={t.icon} pop={on} />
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
