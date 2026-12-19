import React from "react";
import "./site.css";

const ITEMS = [
  "Share one room link to join",
  "PIN-protected private portals",
  "Impossible rules caught before drawing",
  "Minimum-change dropout repair",
  "Golden scratch-off reveal",
  "Anonymous gift chat with codenames",
  "Zero-waste gift-fit check",
  "INR and IST by default",
];

/** Slow ticker of what the app does. Pauses on hover and stops under reduced motion. */
export function Marquee() {
  const row = (hidden: boolean) => (
    <ul className="marquee__row" aria-hidden={hidden || undefined}>
      {ITEMS.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
  return (
    <div className="marquee" role="region" aria-label="Highlights">
      <div className="marquee__track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
