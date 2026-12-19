import React from "react";
import Link from "next/link";
import "./site.css";

type Gift = "sage" | "blush" | "cream" | "butter" | "crimson" | "lilac";

const GIFT_ART: Record<Gift, { src: string; framed?: boolean }> = {
  sage: { src: "/santa/gift-green.webp" },
  blush: { src: "/festive/hero-gift.png", framed: true },
  cream: { src: "/festive/hero-gift.png", framed: true },
  butter: { src: "/santa/gift-blue.webp" },
  crimson: { src: "/santa/gift-red.webp" },
  lilac: { src: "/santa/gift-blue.webp" },
};

/** Soft lavender band with grain, a floating 3D gift and a serif headline. Every inner page opens with one. */
export function PageHero({
  eyebrow,
  title,
  accent,
  lead,
  gift = "sage",
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  lead: string;
  gift?: Gift;
}) {
  const art = GIFT_ART[gift];
  return (
    <header className="page-hero">
      <span className="page-hero__glow" aria-hidden="true" />
      <div className="page-hero__inner">
        <div className="page-hero__copy">
          <p className="page-hero__eyebrow">{eyebrow}</p>
          <h1 className="page-hero__title">
            {title} {accent && <em>{accent}</em>}
          </h1>
          <p className="page-hero__lead">{lead}</p>
        </div>
        <img
          className={`page-hero__gift${art.framed ? " page-hero__gift--framed" : ""}`}
          src={art.src}
          alt=""
          draggable={false}
        />
      </div>
      <span className="page-hero__grain" aria-hidden="true" />
    </header>
  );
}

export function Section({ children, id, tone = "paper" }: { children: React.ReactNode; id?: string; tone?: "paper" | "tint" }) {
  return (
    <section id={id} className={`site-section site-section--${tone}`}>
      <div className="site-section__inner">{children}</div>
    </section>
  );
}

/** Closing call to action, in the footer's night-pine colour. */
export function CtaBand({ title = "Ready to draw names?", body = "Set up a private exchange in about two minutes. No account needed." }: { title?: string; body?: string }) {
  return (
    <section className="cta-band">
      <span className="cta-band__grain" aria-hidden="true" />
      <div className="cta-band__inner">
        <div>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
        <div className="cta-band__actions">
          <Link href="/create" className="btn btn--crimson">Start an exchange</Link>
          <Link href="/demo" className="btn btn--ghost">Try the sandbox</Link>
        </div>
      </div>
    </section>
  );
}
