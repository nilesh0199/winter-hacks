"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { Check, Copy, Link2, Lock, MessageSquare, ShieldAlert, ShieldCheck, Sparkles, X } from "lucide-react";
import "./home.css";

/** Adds data-in once the element scrolls into view. Visible content is never hidden. */
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 1.15) return;
    el.setAttribute("data-armed", "");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.setAttribute("data-in", "");
          io.disconnect();
        }
      },
      { threshold: 0.02 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

function StatementHeading({ text, className = "" }: { text: string; className?: string }) {
  const ref = useInView<HTMLHeadingElement>();
  return (
    <h2 ref={ref} className={`hs-rise ${className}`}>
      {text}
    </h2>
  );
}

function spotlight(e: React.PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

const Arrow = () => (
  <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
    <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const STEPS = [
  {
    n: "01",
    tag: "Invite",
    title: "Share one room link",
    body: "Set your budget, shipping deadline, and reveal time once, then drop the link in your group chat so everyone adds their own wishlist and Vibe Quiz.",
    art: (
      <div className="hs-mini hs-mini--invite" aria-hidden="true">
        <div className="hs-mini__url">
          <span className="hs-mini__url-icon">
            <Link2 size={13} strokeWidth={2.2} />
          </span>
          <span className="hs-mini__url-text">santasorted/join/HOSTEL</span>
          <span className="hs-mini__copy">
            <Copy size={11} strokeWidth={2.2} />
            <span className="hs-mini__copy-label">Copy</span>
          </span>
        </div>
        <div className="hs-mini__roster">
          <div className="hs-mini__avatars">
            <span className="hs-mini__av hs-mini__av--1">A</span>
            <span className="hs-mini__av hs-mini__av--2">R</span>
            <span className="hs-mini__av hs-mini__av--3">M</span>
          </div>
          <div className="hs-mini__roster-meta">
            <strong>Asha, Rohan &amp; Maya</strong>
            <span>3 joined · BLR, BOM, DEL</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    n: "02",
    tag: "Verify",
    title: "Check rules, then draw",
    body: "Mark couples, roommates, or last year’s match as exclusions. Impossible setups are caught early with plain explanations before you seal the draw.",
    art: (
      <div className="hs-mini hs-mini--rules" aria-hidden="true">
        <div className="hs-mini__rule-chip">
          <X size={12} strokeWidth={2.6} />
          <span>Blocked: Aarav ↔ Diya</span>
          <em>Couple</em>
        </div>
        <div className="hs-mini__verified">
          <span className="hs-mini__verified-icon">
            <ShieldCheck size={16} strokeWidth={2.2} />
          </span>
          <div>
            <strong>Valid cycle verified</strong>
            <span>0 conflicts · Ready to seal</span>
          </div>
          <span className="hs-mini__dot" />
        </div>
      </div>
    ),
  },
  {
    n: "03",
    tag: "Reveal",
    title: "Scratch, chat & gift",
    body: "Guests unlock their private portal with a 4-digit PIN, scratch off a golden card to reveal their match, chat anonymously, and check gift ideas before buying.",
    art: (
      <div className="hs-mini hs-mini--scratch" aria-hidden="true">
        <div className="hs-mini__portal-back">
          <Lock size={12} strokeWidth={2.2} />
          <span>PIN • • • •</span>
        </div>
        <div className="hs-mini__foil">
          <span className="hs-mini__foil-shine" />
          <span className="hs-mini__foil-badge">
            <Sparkles size={11} strokeWidth={2.4} />
            Golden Ticket
          </span>
          <strong className="hs-mini__foil-text">SCRATCH TO REVEAL</strong>
        </div>
      </div>
    ),
  },
];

function FeasibilityArt() {
  const left = [
    { name: "Aarav", city: "BLR", y: 26 },
    { name: "Diya", city: "BOM", y: 66 },
    { name: "Liam", city: "LDN", y: 106 },
    { name: "Maya", city: "DEL", y: 146 },
  ];
  const right = [
    { name: "BOM", y: 38 },
    { name: "DEL", y: 86 },
    { name: "BLR", y: 134 },
  ];
  return (
    <div className="hs-bcard hs-bcard--graph" aria-hidden="true">
      <div className="hs-bcard__head">
        <span>Exclusion Matrix</span>
        <span className="hs-pill-warn">
          <ShieldAlert size={12} strokeWidth={2.2} />
          Forced swap caught
        </span>
      </div>
      <div className="hs-graph">
        <div className="hs-graph__col">
          {left.map((p, i) => (
            <div key={p.name} className={`hs-node ${i >= 2 ? "hs-node--hot" : ""}`}>
              <b>{p.name}</b>
              <small>{p.city}</small>
            </div>
          ))}
        </div>
        <svg viewBox="0 0 220 172" preserveAspectRatio="none" className="hs-graph__lines">
          {[
            { y1: 22, y2: 28, hot: false },
            { y1: 22, y2: 86, hot: false },
            { y1: 64, y2: 28, hot: false },
            { y1: 64, y2: 86, hot: false },
            { y1: 106, y2: 142, hot: true },
            { y1: 148, y2: 142, hot: true },
          ].map((e, idx) => (
            <path
              key={idx}
              d={`M 0 ${e.y1} C 82 ${e.y1}, 138 ${e.y2}, 220 ${e.y2}`}
              fill="none"
              stroke={e.hot ? "#f6ca68" : "rgba(165, 180, 252, 0.38)"}
              strokeWidth={e.hot ? 2.2 : 1.4}
              strokeDasharray={e.hot ? "6 5" : undefined}
              className={e.hot ? "hs-dash" : undefined}
            />
          ))}
        </svg>
        <div className="hs-graph__col hs-graph__col--right">
          {right.map((t, j) => (
            <div key={t.name} className={`hs-node hs-node--target ${j === 2 ? "hs-node--conflict" : ""}`}>
              <b>{t.name}</b>
              {j === 2 && <small>Conflict</small>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CycleArt() {
  return (
    <div className="hs-bcard hs-bcard--cycle" aria-hidden="true">
      <div className="hs-bcard__head">
        <span>Repair route</span>
        <span className="hs-pill-gold">1 swap only</span>
      </div>
      <div className="hs-cycle">
        <div className="hs-cycle__row">
          <span className="hs-cnode">BLR</span>
          <span className="hs-cedge" />
          <span className="hs-cnode">BOM</span>
          <span className="hs-cedge hs-cedge--cut" />
          <span className="hs-cnode hs-cnode--out">
            DEL
            <small>Dropped</small>
          </span>
          <span className="hs-cedge hs-cedge--cut" />
          <span className="hs-cnode">LDN</span>
        </div>
        <svg viewBox="0 0 320 40" className="hs-cycle__bypass" preserveAspectRatio="none">
          <path
            d="M 116 4 C 155 36, 232 36, 286 4"
            fill="none"
            stroke="#f6ca68"
            strokeWidth="2.2"
            strokeDasharray="6 5"
            className="hs-dash"
          />
        </svg>
        <p className="hs-cycle__cap">BOM now gifts LDN — BLR stays untouched.</p>
      </div>
    </div>
  );
}

function TicketArt() {
  return (
    <div className="hs-bcard hs-bcard--ticket" aria-hidden="true">
      <img src="/festive/hero-gift.png" alt="" className="hs-ticket-img" />
      <div className="hs-ticket-body">
        <span className="hs-ticket-kicker">
          <Lock size={11} strokeWidth={2.4} />
          Golden Ticket
        </span>
        <div className="hs-ticket-dots" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <span className="hs-ticket-sub">Organizer can’t view</span>
      </div>
    </div>
  );
}

function ChatArt() {
  return (
    <div className="hs-chat" aria-hidden="true">
      <div className="hs-chat__msg hs-chat__msg--in">
        <span className="hs-chat__alias">
          <MessageSquare size={10} strokeWidth={2.2} />
          Snowflake Owl · Match
        </span>
        <span className="hs-bubble hs-bubble--in">Dark chocolate or milk chocolate?</span>
      </div>
      <div className="hs-chat__msg hs-chat__msg--out">
        <span className="hs-chat__alias hs-chat__alias--right">Crimson Fox · Your Santa</span>
        <span className="hs-bubble hs-bubble--out">Dark chocolate all the way!</span>
      </div>
    </div>
  );
}

function FitArt() {
  return (
    <div className="hs-bcard hs-bcard--fit" aria-hidden="true">
      <div className="hs-fit-top">
        <div>
          <strong>Pour-over coffee kit</strong>
          <span>Budget ₹750</span>
        </div>
        <span className="hs-fit-score">92% fit</span>
      </div>
      <div className="hs-fit-bar">
        <i />
      </div>
      <ul className="hs-fit">
        {["Vibe Deck", "Allergy-safe", "In budget"].map((t) => (
          <li key={t}>
            <Check size={11} strokeWidth={2.8} />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

const TILES = [
  {
    id: "check",
    cls: "hs-tile--wide",
    k: "Exclusion & feasibility checks",
    v: "Catches impossible rules and forced two-person swaps before the draw, then explains the conflict clearly so you can adjust one rule and go.",
    art: <FeasibilityArt />,
  },
  {
    id: "repair",
    k: "Minimal-change dropout repair",
    v: "If someone leaves after names are drawn, only the smallest group of people changes — everyone else keeps their match.",
    art: <CycleArt />,
    link: { href: "/demo", label: "Try the sandbox" },
  },
  {
    id: "reveal",
    k: "Private scratch-off reveal",
    v: "Organizers never see assignments, wishlists, or addresses on their dashboard. Guests unlock their own portal with a personal PIN.",
    art: <TicketArt />,
  },
  {
    id: "chat",
    k: "Two-channel anonymous chat",
    v: "Ask your recipient for size or flavor tips and reply to your own Santa using secret codenames and quiet-hour hints.",
    art: <ChatArt />,
  },
  {
    id: "fit",
    k: "Zero-waste gift-fit check",
    v: "Test a gift idea against your match’s wishlist, Vibe Card Deck, dealbreakers, and budget before spending a rupee.",
    art: <FitArt />,
  },
];

export function HomeSections() {
  const stats = useInView<HTMLDivElement>();
  return (
    <>
      <section className="hs hs-statement">
        <span className="hs-glow" aria-hidden="true" />
        <div className="hs-wrap">
          <StatementHeading
            className="hs-display"
            text="Fair gift matching that survives late dropouts, without spoiling the draw."
          />
          <p className="hs-lead">
            Built for friends, hostel crews, and teams across cities. Share one room link, catch tricky exclusions before drawing, and keep every match hidden from the organizer.
          </p>
          <div ref={stats} className="hs-stats hs-rise">
            <div>
              <b>1 link</b>
              <span>share in your group chat so everyone joins and adds their own wishlist</span>
            </div>
            <div>
              <b>4-digit PIN</b>
              <span>locks every guest portal so a forwarded URL can’t reveal a match</span>
            </div>
            <div>
              <b>
                1<em>→</em>n
              </b>
              <span>the fewest possible swaps when someone drops out after the draw</span>
            </div>
          </div>
        </div>
      </section>

      <section className="hs hs-steps" aria-labelledby="hs-steps-title">
        <div className="hs-wrap">
          <div className="hs-head">
            <p className="hs-eyebrow">
              <i /> How a draw works
            </p>
            <h2 id="hs-steps-title" className="hs-title">
              Three calm steps, no spreadsheets.
            </h2>
          </div>
          <ol className="hs-cards">
            {STEPS.map((s, i) => (
              <li key={s.n} className="hs-card hs-rise" style={{ transitionDelay: `${i * 70}ms` }} onPointerMove={spotlight}>
                <div className="hs-card__meta">
                  <span className="hs-card__tag">{s.tag}</span>
                  <span className="hs-card__n">{s.n}</span>
                </div>
                <div className="hs-card__art">{s.art}</div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
          <Link href="/how-it-works" className="hs-link">
            See the full walkthrough <Arrow />
          </Link>
        </div>
      </section>

      <section className="hs hs-bento" aria-labelledby="hs-bento-title">
        <span className="hs-bento__grain" aria-hidden="true" />
        <div className="hs-wrap">
          <div className="hs-head hs-head--light">
            <p className="hs-eyebrow">
              <i /> Built for real exchanges
            </p>
            <h2 id="hs-bento-title" className="hs-title">
              Everything a fair draw needs, nothing it doesn’t.
            </h2>
          </div>
          <div className="hs-grid">
            {TILES.map((t, i) => (
              <article key={t.id} className={`hs-tile hs-rise ${t.cls ?? ""}`} style={{ transitionDelay: `${i * 55}ms` }} onPointerMove={spotlight}>
                <div className="hs-tile__art">{t.art}</div>
                <h3>{t.k}</h3>
                <p>{t.v}</p>
                {t.link && (
                  <Link href={t.link.href} className="hs-link hs-link--light">
                    {t.link.label} <Arrow />
                  </Link>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
