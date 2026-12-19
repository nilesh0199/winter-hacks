import React from "react";
import Link from "next/link";
import "./site.css";

const COLS = [
  {
    title: "Product",
    links: [
      { href: "/create", label: "Start an exchange" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/features", label: "Features" },
      { href: "/demo", label: "Algorithm sandbox" },
    ],
  },
  {
    title: "Your account",
    links: [
      { href: "/account", label: "Sign in or resume" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "https://github.com/nilesh0199/winter-hacks", label: "Source on GitHub ↗" },
    ],
  },
];

/** Sitemap columns that sit above the winter footer. */
export function SiteLinks() {
  return (
    <nav className="site-links" aria-label="Site map">
      <div className="site-links__inner">
        <div className="site-links__intro">
          <p className="site-links__title">Secret Santa, Sorted</p>
          <p>Fair, sealed gift exchanges for friends in any city. Built by Team Bugging Bad.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h2>{c.title}</h2>
            <ul>
              {c.links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith("http") ? (
                    <a href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
                  ) : (
                    <Link href={l.href}>{l.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
