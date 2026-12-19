"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Dices, Sparkles, Volume2, VolumeX, Wand2 } from "lucide-react";
import {
  isSoundEnabled,
  playFestiveChime,
  setSoundEnabled,
} from "@/lib/festive";
import {
  FestiveLottieSticker,
  HangingBellWrap,
} from "./HolidayDecorations";
import { ShinyGoldText } from "./HolidayMotifs";

const REEL_ITEMS = [
  "Checking Santa's list…",
  "Measuring ribbon length…",
  "Shaking the snow globe…",
  "Polishing sleigh bells…",
  "Counting gingerbread stars…",
  "Warming up the cocoa…",
  "Wrapping your mystery match…",
  "Match locked & ready!",
];

const CIPHER_GLYPHS = "★✦❄❖◆●ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const SNOW_SPECKS = [
  { left: "6%", size: 5, dur: "7.2s", delay: "0s" },
  { left: "16%", size: 4, dur: "9.4s", delay: "1.4s" },
  { left: "28%", size: 6, dur: "8.1s", delay: "2.3s" },
  { left: "41%", size: 4, dur: "10.2s", delay: "0.7s" },
  { left: "54%", size: 5, dur: "7.8s", delay: "3.1s" },
  { left: "67%", size: 4, dur: "9.0s", delay: "1.8s" },
  { left: "79%", size: 6, dur: "8.6s", delay: "0.4s" },
  { left: "91%", size: 4, dur: "9.8s", delay: "2.6s" },
];

const FOIL_SPARKS = [
  { x: -120, y: -64, c: "#F6D686", r: -30 },
  { x: 124, y: -58, c: "#A61F24", r: 42 },
  { x: -84, y: -92, c: "#1C7A47", r: -70 },
  { x: 88, y: -96, c: "#F6D686", r: 65 },
  { x: -148, y: -8, c: "#D4A13E", r: -18 },
  { x: 150, y: -12, c: "#1C7A47", r: 28 },
  { x: -96, y: 66, c: "#A61F24", r: -55 },
  { x: 96, y: 72, c: "#D4A13E", r: 48 },
  { x: -38, y: -108, c: "#FFFFFF", r: -95 },
  { x: 36, y: -106, c: "#F6D686", r: 88 },
  { x: -18, y: 84, c: "#1C7A47", r: -40 },
  { x: 22, y: 86, c: "#A61F24", r: 52 },
];

/**
 * NON-ENVELOPE Holiday Scratch-Off Ticket & Lucky Spin Reveal Stage.
 * Combines:
 * - Magic UI `ScratchToReveal` (real HTML5 canvas metallic foil scratch card)
 * - Magic UI `BorderBeam` (rotating cranberry/gold/pine light border)
 * - React Bits `DecryptedText` (festive cipher scramble resolving into the reveal)
 * - Optional 1-tap "Spin to reveal" slot-reel drum + cute gift-box mascot!
 */
export function GiftUnwrapBox({
  participantName,
  onUnwrap,
}: {
  participantName: string;
  onUnwrap: () => void | Promise<void>;
}) {
  const [soundOn, setSoundOn] = useState(false);
  const [scratchPct, setScratchPct] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [reelText, setReelText] = useState(REEL_ITEMS[0]);
  const [cipherText, setCipherText] = useState("YOUR SECRET MATCH");
  const [sparks, setSparks] = useState<Array<{ id: number; x: number; y: number; color: string }>>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const doneRef = useRef(false);
  const sparkIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Paint shimmering metallic holiday foil onto the ScratchToReveal canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const w = 340;
    const h = 152;
    canvas.width = w;
    canvas.height = h;

    // Base rich burnished-gold & warm cranberry foil gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#E7C26B");
    grad.addColorStop(0.28, "#C99634");
    grad.addColorStop(0.55, "#F6DE98");
    grad.addColorStop(0.82, "#B87E1E");
    grad.addColorStop(1, "#E1B558");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Festive diagonal foil sheen stripes
    ctx.save();
    ctx.strokeStyle = "rgba(166, 31, 36, 0.22)";
    ctx.lineWidth = 10;
    for (let x = -h; x < w + h; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.7, h);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle sparkle dots across the metallic foil
    ctx.fillStyle = "rgba(255, 252, 240, 0.55)";
    for (let i = 0; i < 42; i++) {
      const px = ((i * 83) % (w - 16)) + 8;
      const py = ((i * 47) % (h - 16)) + 8;
      const r = (i % 3) + 1;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp inner dashed ticket frame
    ctx.strokeStyle = "rgba(26, 22, 19, 0.26)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.setLineDash([]);

    // Embossed instructions directly on the foil
    ctx.fillStyle = "#3D2607";
    ctx.textAlign = "center";
    ctx.font = "700 13px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText("★  SCRATCH GOLD FOIL HERE  ★", w / 2, h / 2 - 6);
    ctx.fillStyle = "rgba(61, 38, 7, 0.78)";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText("Drag mouse or finger to reveal your match", w / 2, h / 2 + 18);
  }, []);

  // React Bits DecryptedText cipher reveal
  const runCipherReveal = useCallback(() => {
    const target = "OPENING MATCH!";
    let iter = 0;
    const id = window.setInterval(() => {
      iter += 0.6;
      setCipherText(
        target
          .split("")
          .map((ch, idx) => {
            if (ch === " " || idx < iter) return ch;
            return CIPHER_GLYPHS[Math.floor(Math.random() * CIPHER_GLYPHS.length)];
          })
          .join("")
      );
      if (iter >= target.length) {
        window.clearInterval(id);
        setCipherText(target);
      }
    }, 36);
    timersRef.current.push(id);
  }, []);

  const triggerFinalReveal = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setScratchPct(100);
    setRevealed(true);
    if (soundOn) playFestiveChime("reveal");
    runCipherReveal();

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reduced ? 120 : 1200;
    const t = window.setTimeout(() => {
      void onUnwrap();
    }, delay);
    timersRef.current.push(t);
  }, [onUnwrap, runCipherReveal, soundOn]);

  function measureScratchedPct() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let transparent = 0;
    // Sample every 16th pixel for fast 60fps performance
    let total = 0;
    for (let i = 3; i < data.length; i += 64) {
      total++;
      if (data[i] < 120) transparent++;
    }
    const pct = total > 0 ? Math.min(100, Math.round((transparent / total) * 100)) : 0;
    setScratchPct(pct);
    if (pct >= 40) {
      triggerFinalReveal();
    }
  }

  function scratchAt(clientX: number, clientY: number) {
    if (doneRef.current || spinning) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    // Emit cute gold/crimson scratch dust sparks
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    const colors = ["#F6D686", "#D4A13E", "#C62828", "#248F55"];
    const sid = sparkIdRef.current++;
    setSparks((prev) => [
      ...prev.slice(-10),
      { id: sid, x: relX, y: relY, color: colors[sid % colors.length] },
    ]);

    measureScratchedPct();
  }

  function handleSpinReveal() {
    if (doneRef.current || spinning) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      triggerFinalReveal();
      return;
    }

    setSpinning(true);
    if (soundOn) playFestiveChime("stamp");
    let step = 0;
    const totalSteps = REEL_ITEMS.length;
    const advance = () => {
      if (step < totalSteps) {
        setReelText(REEL_ITEMS[step]);
        const wait = step < 4 ? 140 : step < 6 ? 210 : 280;
        step++;
        const id = window.setTimeout(advance, wait);
        timersRef.current.push(id);
      } else {
        setSpinning(false);
        triggerFinalReveal();
      }
    };
    advance();
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playFestiveChime("stamp");
  }

  return (
    <div className="holiday-border-beam rounded-3xl shadow-[0_24px_60px_-24px_rgba(11,25,19,0.55)]">
      <div className="relative overflow-hidden rounded-[22px] bg-[linear-gradient(155deg,#14153A_0%,#232056_52%,#4A1424_100%)] px-4 pb-9 pt-6 text-center text-[#F8F7FF] sm:px-10 sm:pb-11 sm:pt-8">
        {/* Subtle falling winter micro-snowflakes inside the reveal card */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {SNOW_SPECKS.map((s) => (
            <span
              key={s.left}
              className="ticket-snow-dot absolute -top-3 rounded-full bg-[#FFFDF7]/70"
              style={{
                left: s.left,
                width: s.size,
                height: s.size,
                animationDuration: s.dur,
                animationDelay: s.delay,
              }}
            />
          ))}
        </div>

        {/* Soft candlelight halo behind the ticket */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 50% at 50% 42%, rgba(246,214,134,0.22), transparent 72%)",
          }}
        />

        {/* Top bar: Chime toggle + eyebrow (stacked safely on mobile, zero overlap) */}
        <div className="relative z-10 mb-5 flex flex-col items-center gap-3 sm:mb-6 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? "Mute reveal chime" : "Enable reveal chime"}
            className="inline-flex items-center gap-1.5 self-end rounded-full border border-[#F6D686]/35 bg-black/25 px-3 py-1 font-mono text-xs font-medium text-[#F6D686] backdrop-blur-sm transition-colors hover:bg-black/40 sm:absolute sm:right-0 sm:top-1/2 sm:-translate-y-1/2"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{soundOn ? "Chime on" : "Chime off"}</span>
          </button>

          <span className="inline-flex items-center gap-2 rounded-full border border-[#F6D686]/40 bg-[#F6D686]/15 px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#F8DF9B]">
            <Sparkles className="h-3 w-3" />
            <span>Golden Holiday Ticket · 2026</span>
          </span>
        </div>

        {/* Cute Gift-Box Mascot peeking playfully above the scratch ticket */}
        <div className="relative z-10 mx-auto mb-3 flex w-fit flex-col items-center">
          <div className="cute-mascot-bob relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#F6D686]/70 bg-[#FFF8EE] p-1.5 shadow-[0_10px_28px_-6px_rgba(0,0,0,0.45)] sm:h-[72px] sm:w-[72px]">
            <FestiveLottieSticker name="gift" className="h-12 w-12 sm:h-14 sm:w-14" />
          </div>
          <p className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-[#F6D686]/90">
            Reserved for {participantName}
          </p>
        </div>

        <h2 className="relative z-10 font-serif text-2xl font-medium tracking-tight text-[#FFFBF2] sm:text-3xl">
          Scratch to reveal your Secret Santa match
        </h2>
        <p className="relative z-10 mx-auto mt-1.5 max-w-md text-xs text-[#E7DFD2]/85">
          Check nobody is peeking! Rub the gold foil pass below — or spin the
          mystery drum if you love a surprise countdown.
        </p>

        {/* Scalloped Holiday Scratch-Off Ticket Container */}
        <div className="relative z-10 mx-auto mt-6 w-full max-w-[348px]">
          {/* Celebration Burst when revealed */}
          <AnimatePresence>
            {revealed &&
              FOIL_SPARKS.map((p, idx) => (
                <motion.span
                  key={idx}
                  aria-hidden="true"
                  initial={{ x: 0, y: 0, scale: 0.3, opacity: 1, rotate: 0 }}
                  animate={{
                    x: p.x,
                    y: p.y,
                    scale: [0.4, 1.2, 0.8],
                    opacity: [1, 1, 0],
                    rotate: p.r * 3,
                  }}
                  transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                  style={{ backgroundColor: p.c }}
                  className="pointer-events-none absolute left-1/2 top-1/2 z-40 h-2.5 w-2.5 rounded-[2px]"
                />
              ))}
          </AnimatePresence>

          {/* Left & Right Ticket-Stub Scalloped Notches */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-[#F6D686]/65 bg-[#FFFBF2] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.55)]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-3 top-1/2 z-30 h-6 w-6 -translate-y-1/2 rounded-full border border-[#F6D686]/50 bg-[#122D20]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-3 top-1/2 z-30 h-6 w-6 -translate-y-1/2 rounded-full border border-[#F6D686]/50 bg-[#122D20]"
            />

            {/* Hidden Prize Underneath the Scratch Foil */}
            <div className="relative flex h-[152px] w-full flex-col items-center justify-center px-6 text-center text-[#1A1613]">
              <div className="holiday-airmail-bar absolute inset-x-0 top-0 h-[4px]" />
              <div className="holiday-airmail-bar absolute inset-x-0 bottom-0 h-[4px]" />

              {spinning ? (
                <motion.div
                  key={reelText}
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  className="space-y-1"
                >
                  <Dices className="mx-auto h-6 w-6 animate-spin text-[#A61F24]" />
                  <p className="font-serif text-lg font-medium text-[#1A1613]">
                    {reelText}
                  </p>
                </motion.div>
              ) : (
                <>
                  <span className="rounded-full bg-[#FDF1D4] px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#8C5F12]">
                    {revealed ? "Winner · Secret Dispatch" : "Keep Scratching!"}
                  </span>
                  <p className="mt-2 font-serif text-2xl font-medium tracking-tight">
                    <ShinyGoldText>{revealed ? cipherText : "Who did you draw?"}</ShinyGoldText>
                  </p>
                  <p className="mt-1 font-mono text-xs uppercase tracking-wider text-[#1E1D4A]">
                    {revealed ? "Revealing your match card now…" : "Keep it secret!"}
                  </p>
                </>
              )}
            </div>

            {/* Interactive ScratchToReveal Metallic Gold Foil Canvas */}
            <motion.canvas
              ref={canvasRef}
              aria-label="Scratch gold foil card to reveal your Secret Santa match"
              animate={{
                opacity: revealed || spinning ? 0 : 1,
                scale: revealed ? 1.06 : 1,
              }}
              transition={{ duration: 0.38, ease: "easeOut" }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drawingRef.current = true;
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current) return;
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                drawingRef.current = false;
              }}
              onPointerCancel={() => {
                drawingRef.current = false;
              }}
              style={{ touchAction: "none" }}
              className={`absolute inset-0 z-20 h-full w-full cursor-crosshair select-none ${
                revealed || spinning ? "pointer-events-none" : ""
              }`}
            />

            {/* Tiny Gold/Cranberry Dust Sparks while scratching */}
            {sparks.map((sp) => (
              <motion.span
                key={sp.id}
                aria-hidden="true"
                initial={{ opacity: 1, scale: 1, y: 0 }}
                animate={{ opacity: 0, scale: 0.2, y: -14 }}
                transition={{ duration: 0.45 }}
                style={{ left: sp.x, top: sp.y, backgroundColor: sp.color }}
                className="pointer-events-none absolute z-30 h-2 w-2 rounded-full"
              />
            ))}
          </div>

          {/* Scratch progress pill */}
          <div className="mt-3 flex items-center justify-center gap-2 font-mono text-xs text-[#E7DFD2]/80">
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D4A13E] to-[#F6D686] transition-all duration-150"
                style={{ width: `${Math.min(100, Math.round((scratchPct / 40) * 100))}%` }}
              />
            </div>
            <span>
              {revealed
                ? "Unwrapped!"
                : spinning
                  ? "Spinning drum…"
                  : `${Math.min(100, Math.round((scratchPct / 40) * 100))}% scratched`}
            </span>
          </div>
        </div>

        {/* 1-Tap Accessible Alternative: Lucky Spin Reveal Button with Hanging 3D Gold Bell */}
        <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-3">
          <HangingBellWrap bellSize="h-7 w-7">
            <button
              type="button"
              disabled={revealed || spinning}
              onClick={handleSpinReveal}
              className="btn-tactile inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#F6D686]/55 bg-[#A61F24] px-7 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#8E181D] disabled:opacity-60"
            >
              <Wand2 className="h-4 w-4 text-[#F8DF9B]" />
              <span>
                {revealed
                  ? "Revealing match…"
                  : spinning
                    ? "Drumroll please…"
                    : "Or spin & reveal"}
              </span>
            </button>
          </HangingBellWrap>
        </div>
      </div>
    </div>
  );
}
