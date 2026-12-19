"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import {
  Gift,
  Globe,
  Link2,
  Lock,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import "./site.css";

const FEATURE_CHIPS = [
  { label: "Room-link invites", icon: Link2 },
  { label: "4-digit PIN locks", icon: Lock },
  { label: "Organizer-blind draw", icon: ShieldCheck },
  { label: "Minimal dropout repair", icon: RefreshCw },
  { label: "Scratch-off reveal", icon: Gift },
  { label: "Codename gift chat", icon: MessageSquare },
  { label: "Zero-waste Gift-Fit check", icon: Sparkles },
  { label: "INR & IST by default", icon: Globe },
];

const EDITORIAL_PHRASES = [
  "No spreadsheets",
  "No spoiled matches",
  "Survives late dropouts",
  "Friends in any city",
  "No wasted gifts",
  "Sealed until Reveal Night",
];

function wrap(min: number, max: number, v: number) {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
}

/**
 * Scroll-Based Velocity Marquee (Magic UI / Motion pattern):
 * Moves smoothly at a gentle idle pace, accelerates with scroll velocity,
 * reverses direction when scrolling up, pauses on hover, and respects reduced motion.
 */
function VelocityRow({
  children,
  baseVelocity,
  paused,
  className = "",
}: {
  children: React.ReactNode;
  baseVelocity: number;
  paused: boolean;
  className?: string;
}) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 52,
    stiffness: 380,
  });
  const velocityFactor = useTransform(smoothVelocity, [0, 1200], [0, 4.2], {
    clamp: false,
  });

  const directionFactor = useRef(baseVelocity >= 0 ? 1 : -1);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Seamless two-copy loop spans -50%..0%
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduced || paused) return;
    const clampedDelta = Math.min(delta, 50) / 1000;
    const vf = velocityFactor.get();
    if (vf < -0.15) directionFactor.current = baseVelocity >= 0 ? -1 : 1;
    else if (vf > 0.15) directionFactor.current = baseVelocity >= 0 ? 1 : -1;

    const speed = Math.abs(baseVelocity);
    let moveBy = directionFactor.current * speed * clampedDelta;
    moveBy += directionFactor.current * moveBy * Math.min(Math.abs(vf), 4.5);
    baseX.set(baseX.get() + moveBy);
  });

  return (
    <div className={`vmarq__row-wrap ${className}`}>
      <motion.div className="vmarq__track" style={{ x }}>
        <div className="vmarq__group">{children}</div>
        <div className="vmarq__group" aria-hidden="true">
          {children}
        </div>
      </motion.div>
    </div>
  );
}

export function Marquee() {
  const [hovered, setHovered] = useState(false);

  return (
    <section
      className="vmarq"
      aria-label="Key features"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <span className="vmarq__glow" aria-hidden="true" />
      <VelocityRow baseVelocity={-2.6} paused={hovered}>
        {FEATURE_CHIPS.map(({ label, icon: Icon }) => (
          <span key={label} className="vmarq__chip">
            <span className="vmarq__chip-icon">
              <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span>{label}</span>
          </span>
        ))}
      </VelocityRow>

      <VelocityRow baseVelocity={2.1} paused={hovered} className="vmarq__row-wrap--editorial">
        {EDITORIAL_PHRASES.map((phrase) => (
          <span key={phrase} className="vmarq__phrase">
            <span>{phrase}</span>
            <i className="vmarq__star" aria-hidden="true" />
          </span>
        ))}
      </VelocityRow>
    </section>
  );
}
