"use client";

import React from "react";

/**
 * Vintage 4px holiday airmail stripe — cranberry, ivory, evergreen pine, burnished gold.
 * Gives the whole stationery dispatch system unmistakable festive warmth.
 */
export function HolidayAirmailStripe({
  className = "",
  heightClass = "h-[4px]",
}: {
  className?: string;
  heightClass?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`holiday-airmail-bar w-full shrink-0 ${heightClass} ${className}`}
    />
  );
}

/**
 * Delicate warm-editorial fairy string lights on a graceful SVG wire.
 * Tasteful, crisp micro-bulbs in gold, cranberry, and pine with gentle CSS twinkle.
 */
export function HolidayStringLights({ className = "" }: { className?: string }) {
  const bulbs = [
    { x: 40, y: 12, color: "#D99B2B", glow: "#F6CF73", delay: "0s" },
    { x: 112, y: 19, color: "#B8292F", glow: "#F27D7D", delay: "0.7s" },
    { x: 190, y: 15, color: "#1C7A47", glow: "#6EE7B7", delay: "1.3s" },
    { x: 268, y: 11, color: "#D99B2B", glow: "#F6CF73", delay: "0.4s" },
    { x: 348, y: 18, color: "#B8292F", glow: "#F27D7D", delay: "1.8s" },
    { x: 430, y: 14, color: "#D99B2B", glow: "#F6CF73", delay: "1.1s" },
    { x: 512, y: 19, color: "#1C7A47", glow: "#6EE7B7", delay: "0.2s" },
    { x: 594, y: 12, color: "#B8292F", glow: "#F27D7D", delay: "1.5s" },
    { x: 676, y: 17, color: "#D99B2B", glow: "#F6CF73", delay: "0.9s" },
    { x: 758, y: 15, color: "#1C7A47", glow: "#6EE7B7", delay: "2.1s" },
    { x: 840, y: 12, color: "#B8292F", glow: "#F27D7D", delay: "0.6s" },
    { x: 922, y: 19, color: "#D99B2B", glow: "#F6CF73", delay: "1.4s" },
    { x: 1004, y: 13, color: "#1C7A47", glow: "#6EE7B7", delay: "0.3s" },
    { x: 1086, y: 18, color: "#B8292F", glow: "#F27D7D", delay: "1.7s" },
    { x: 1168, y: 13, color: "#D99B2B", glow: "#F6CF73", delay: "1.0s" },
  ];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none h-6 w-full overflow-hidden select-none ${className}`}
    >
      <svg
        viewBox="0 0 1200 26"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <path
          d="M 0 6 Q 150 23 300 8 T 600 10 T 900 10 T 1200 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-ink/20"
        />
        {bulbs.map((b) => (
          <g key={b.x}>
            <rect
              x={b.x - 1.8}
              y={b.y - 4.5}
              width="3.6"
              height="3.2"
              rx="0.8"
              className="fill-ink/45"
            />
            <circle
              cx={b.x}
              cy={b.y + 1.5}
              r="5.5"
              fill={b.glow}
              opacity="0.22"
              className="twinkle-bulb-glow"
              style={{ animationDelay: b.delay }}
            />
            <ellipse
              cx={b.x}
              cy={b.y + 1.2}
              rx="2.6"
              ry="3.4"
              fill={b.color}
              className="twinkle-bulb"
              style={{ animationDelay: b.delay }}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Circular vintage holiday postmark SVG stamp for stationery headers & envelopes.
 */
export function HolidayPostmark({
  topText = "NORTH POLE MAIL",
  centerText = "DEC 26",
  bottomText = "SECRET SANTA",
  className = "",
}: {
  topText?: string;
  centerText?: string;
  bottomText?: string;
  className?: string;
}) {
  const uid = topText.replace(/\W+/g, "").toLowerCase();
  return (
    <svg
      viewBox="0 0 112 112"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <path id={`pm-top-${uid}`} d="M 18 56 A 38 38 0 1 1 94 56" />
        <path id={`pm-bot-${uid}`} d="M 94 56 A 38 38 0 1 1 18 56" />
      </defs>
      <circle
        cx="56"
        cy="56"
        r="50"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />
      <circle
        cx="56"
        cy="56"
        r="43"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <circle
        cx="56"
        cy="56"
        r="27"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <text
        fontSize="8.2"
        fontWeight="700"
        letterSpacing="2.2"
        fill="currentColor"
        className="font-mono"
      >
        <textPath href={`#pm-top-${uid}`} startOffset="50%" textAnchor="middle">
          {topText}
        </textPath>
      </text>
      <text
        fontSize="7.8"
        fontWeight="600"
        letterSpacing="2.4"
        fill="currentColor"
        className="font-mono"
      >
        <textPath href={`#pm-bot-${uid}`} startOffset="50%" textAnchor="middle">
          {bottomText}
        </textPath>
      </text>
      <text
        x="56"
        y="53"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fill="currentColor"
        className="font-mono"
      >
        {centerText}
      </text>
      <path
        d="M 42 60 L 70 60"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="2 2"
      />
      <text
        x="56"
        y="70"
        textAnchor="middle"
        fontSize="6.5"
        letterSpacing="1.6"
        fill="currentColor"
        className="font-mono"
      >
        SEALED
      </text>
    </svg>
  );
}

/**
 * Hero Santa Claus snow-globe medallion (/festive/hero-santa-mark.png)
 * cropped straight from the landing page helicopter Santa illustration.
 */
export function SantaMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <img
      src="/festive/hero-santa-mark.png"
      alt=""
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full object-cover object-center ring-2 ring-gold/65 shadow-sm ${className}`}
    />
  );
}

/**
 * React Bits ShinyText-inspired sweeping metallic gold sheen text.
 */
export function ShinyGoldText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`shiny-gold-text ${className}`}>{children}</span>
  );
}
