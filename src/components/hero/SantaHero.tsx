"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MagneticWrap } from "@/components/ui/MagneticButton";
import { startFlight } from "./santaFlight";
import "./santa-hero.css";

const DEFAULT_ASSETS = {
  plate: "/santa/plate.jpg",
  body: "/santa/heli-body.webp",
  soft: "/santa/heli-soft.webp",
  discMain: "/santa/rotor-main-blur.webp",
  discTail: "/santa/rotor-tail-blur.webp",
  waveErase: "/santa/wave-erase.webp",
  waveHand: "/santa/wave-hand.webp",
  throwing: "/santa/heli-throw.webp",
  giftBase: "/santa",
};

const Arrow = () => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" className="santa-hero__arrow">
    <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Play = () => (
  <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
    <path d="M6 4.5v11l9-5.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

/** Real photographed plush crimson-velvet Santa hat (mirrored & cropped from pngimg) worn snugly on the ?. */
const Hat = () => (
  <img
    src="/santa/santa-hat-real.webp"
    alt=""
    draggable={false}
    aria-hidden="true"
    className="santa-hero__hat"
  />
);
const Sparks = () => (
  <svg className="santa-hero__sparks" viewBox="0 0 40 36" aria-hidden="true">
    <path d="M6 30 2 20M16 18 12 6M28 14l8-6" fill="none" stroke="#f6b81a" strokeWidth="3.4" strokeLinecap="round" />
  </svg>
);
const Swoosh = () => (
  <svg className="santa-hero__swoosh" viewBox="0 0 220 14" preserveAspectRatio="none" aria-hidden="true">
    <path d="M2 10C50 2 120 2 218 6" fill="none" stroke="#f2a900" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/**
 * Landing hero. A winter-village plate pushes in as Santa's helicopter flies closer.
 * The helicopter and the throwing pose are cut from the approved renders, so with motion
 * off the hero is a still of that same scene.
 */
export function SantaHero({ assets = DEFAULT_ASSETS }: { assets?: typeof DEFAULT_ASSETS }) {
  const hero = useRef<HTMLElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const heli = useRef<HTMLDivElement>(null);
  const patch = useRef<HTMLImageElement>(null);
  const wave = useRef<HTMLDivElement>(null);
  const snow = useRef<HTMLCanvasElement>(null);
  const [moving, setMoving] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  // Follow the computer's animation setting, including live changes.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMoving(!query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (moving === null || !hero.current || !plate.current || !heli.current || !patch.current || !wave.current || !snow.current) return;
    return startFlight(
      { hero: hero.current, plate: plate.current, heli: heli.current, patch: patch.current, wave: wave.current, snow: snow.current, giftBase: assets.giftBase, onReady },
      moving
    );
  }, [moving, assets, onReady]);

  return (
    <section
      ref={hero}
      className={`santa-hero${moving ? " santa-hero--moving" : ""}${ready ? " santa-hero--ready" : ""}`}
      aria-labelledby="santa-hero-title"
    >
      <div ref={plate} className="santa-hero__plate" aria-hidden="true">
        <img src={assets.plate} alt="" draggable={false} fetchPriority="high" />
      </div>

      <div className="santa-hero__stage">
        <div className="santa-hero__copy">
          <h1 id="santa-hero-title" className="santa-hero__title">
            <span className="santa-hero__line santa-hero__ho">Ho ho hold on…</span>
            <span className="santa-hero__line santa-hero__who" style={{ animationDelay: "160ms" }}>
              who’s your{" "}
              <span className="santa-hero__santa">
                Santa
                <span className="santa-hero__q">
                  ?
                  <Hat />
                  <Sparks />
                </span>
              </span>
            </span>
          </h1>
          <p className="santa-hero__lead">
            The names are drawn. The surprises are{" "}
            <span className="santa-hero__wait">
              waiting.
              <Swoosh />
            </span>
          </p>
          <div className="santa-hero__cta">
            <MagneticWrap strength={0.18}>
              <Link className="santa-hero__btn santa-hero__btn--main" href="/create">
                <span>Start an exchange</span>
                <Arrow />
              </Link>
            </MagneticWrap>
            <Link className="santa-hero__btn santa-hero__btn--glass" href="/how">
              <Play />
              How it works
            </Link>
          </div>
        </div>
      </div>

      {/* Flying layer: sits between the plate and the copy. */}
      <div ref={heli} className="santa-hero__heli" role="img" aria-label="Santa riding a red helicopter, dropping gifts">
        <img src={assets.body} alt="" draggable={false} />
        {/* Photorealistic 3D-rendered main rotor with motion blur (spinning when moving, frozen mid-flight when paused) */}
        <div
          className="santa-hero__disc"
          style={{ left: "50.2%", top: "20.2%", transform: "matrix(0.92,-0.092,-0.06,0.20,0,0)" }}
        >
          <img
            src={assets.discMain}
            alt=""
            draggable={false}
            className="santa-hero__spin santa-hero__spin--main"
            style={{ animationDuration: "0.38s" }}
          />
        </div>

        {/* Photorealistic 3D-rendered tail rotor with motion blur (spinning when moving, frozen mid-flight when paused) */}
        <div
          className="santa-hero__disc"
          style={{ left: "85.7%", top: "56.1%", transform: "matrix(0.118,0.014,0.008,0.225,0,0)" }}
        >
          <img
            src={assets.discTail}
            alt=""
            draggable={false}
            className="santa-hero__spin santa-hero__spin--tail"
            style={{ animationDuration: "0.22s" }}
          />
        </div>

        {/* Goodbye wave: the idle hand is covered, and a copy of it swings from the wrist. */}
        <div ref={wave} className="santa-hero__wave">
          <img src={assets.waveErase} alt="" draggable={false} />
          <img src={assets.waveHand} alt="" draggable={false} className="santa-hero__hand" />
        </div>
        <img ref={patch} src={assets.throwing} alt="" draggable={false} className="santa-hero__patch" />
      </div>

      <canvas ref={snow} className="santa-hero__snow" aria-hidden="true" />
      <span className="santa-hero__veil" aria-hidden="true" />

      <Link className="santa-hero__scroll" href="/create" aria-label="Start an exchange">
        <span className="santa-hero__mouse"><i /></span>
        <span>Scroll</span>
      </Link>

      {moving !== null && (
        <button type="button" className="santa-hero__toggle" aria-pressed={!moving} onClick={() => setMoving(!moving)}>
          <span className="santa-hero__toggle-dot" data-on={moving ? "1" : "0"} />
          {moving ? "Pause motion" : "Play motion"}
        </button>
      )}
    </section>
  );
}
