"use client";

import React, { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  z: number;
  isBokeh: boolean;
  isTinted: boolean;
  radius: number;
  baseSpeed: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  twinklePhase: number;
  twinkleSpeed: number;
  baseOpacity: number;
  vx: number;
  vy: number;
}

/**
 * Interactive multi-layer bokeh snowfall canvas inspired by @palakonweb's Rewamp-UI RealSnow.
 * Responds to cursor movement with natural air-draft turbulence and adapts smoothly
 * between pine-night and crisp-stationery-day winter skies.
 */
export function RealSnowCanvas({
  night = true,
  density = 0.6,
  speed = 1.0,
  wind = 0.28,
  interactive = true,
  className = "",
}: {
  night?: boolean;
  density?: number;
  speed?: number;
  wind?: number;
  interactive?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({
    x: -1000,
    y: -1000,
    vx: 0,
    vy: 0,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motionScale = reducedMotion ? 0.35 : 1;

    let width = canvas.parentElement?.clientWidth || canvas.offsetWidth || 1024;
    let height = canvas.parentElement?.clientHeight || canvas.offsetHeight || 208;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId: number | null = null;

    const flakeCount = Math.floor(
      Math.max(85, Math.min(200, ((width * height) / 3400) * (density * 1.4)))
    );

    const flakes: Flake[] = Array.from({ length: flakeCount }, () => {
      const z = Math.random();
      const isBokeh = Math.random() < 0.09;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        isBokeh,
        isTinted: !night && Math.random() < 0.25,
        radius: isBokeh ? 6.5 + Math.random() * 7.5 : 1.2 + z * 3.1 + Math.random() * 0.7,
        baseSpeed: (0.65 + z * 1.65) * speed * motionScale,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: (0.7 + Math.random() * 1.5) * motionScale,
        swayAmp: 0.7 + z * 2.0,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: (0.02 + Math.random() * 0.035) * motionScale,
        baseOpacity: isBokeh
          ? night
            ? 0.24 + Math.random() * 0.26
            : 0.34 + Math.random() * 0.28
          : night
            ? 0.42 + z * 0.5
            : 0.62 + z * 0.36,
        vx: 0,
        vy: 0,
      };
    });

    let lastTime = performance.now();
    let globalTime = 0;

    const drawFrame = (time: number, advance = true) => {
      const rawDt = Math.min(32, Math.max(0, time - lastTime)) / 1000;
      const dt = advance ? rawDt : 0;
      lastTime = time;
      globalTime += dt;

      if (width <= 0 || height <= 0) return;

      ctx.clearRect(0, 0, width, height);

      // Sky gradient calibrated to the landing hero's Twilight Alpine Village sky
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      if (night) {
        bgGrad.addColorStop(0, "#0D0F2E");
        bgGrad.addColorStop(0.55, "#1E1C52");
        bgGrad.addColorStop(1, "#421C44");
      } else {
        bgGrad.addColorStop(0, "#434796");
        bgGrad.addColorStop(0.52, "#7C6BB8");
        bgGrad.addColorStop(1, "#C982AD");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Ambient radial winter glow behind snow (matches twilight moonlight / sunset rose)
      const glowGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.24,
        8,
        width * 0.5,
        height * 0.24,
        width * 0.65
      );
      if (night) {
        glowGrad.addColorStop(0, "rgba(165, 180, 252, 0.16)");
        glowGrad.addColorStop(0.5, "rgba(124, 74, 224, 0.12)");
        glowGrad.addColorStop(1, "transparent");
      } else {
        glowGrad.addColorStop(0, "rgba(255, 232, 244, 0.24)");
        glowGrad.addColorStop(0.55, "rgba(246, 202, 104, 0.10)");
        glowGrad.addColorStop(1, "transparent");
      }
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, width, height);

      const naturalWind =
        (Math.sin(globalTime * 0.55) * 0.55 +
          Math.cos(globalTime * 0.25) * 0.28 +
          wind) *
        22;

      mouseRef.current.vx *= 0.92;
      mouseRef.current.vy *= 0.92;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (advance) {
          f.swayPhase += f.swaySpeed * dt;
          f.twinklePhase += f.twinkleSpeed;

          const swayOffset = Math.sin(f.swayPhase) * f.swayAmp;
          const currentSpeed = f.baseSpeed * (1 + Math.sin(f.swayPhase * 0.5) * 0.14);

          if (interactive) {
            const dx = f.x - mouseRef.current.x;
            const dy = f.y - mouseRef.current.y;
            const distSq = dx * dx + dy * dy;
            const interactionRadius = 92;
            const radiusSq = interactionRadius * interactionRadius;

            if (distSq < radiusSq && distSq > 4) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / interactionRadius) * 210 * dt;
              f.vx += (dx / dist) * force + mouseRef.current.vx * 0.22;
              f.vy += (dy / dist) * force + mouseRef.current.vy * 0.22;
            }
          }

          f.vx *= 0.94;
          f.vy *= 0.94;

          f.x += naturalWind * f.z * dt + swayOffset * 14 * dt + f.vx;
          f.y += currentSpeed * 38 * dt + f.vy;

          if (f.y > height + f.radius * 2) {
            f.y = -f.radius * 2;
            f.x = Math.random() * width;
            f.vx = 0;
            f.vy = 0;
          } else if (f.y < -f.radius * 2) {
            f.y = height + f.radius * 2;
          }

          if (f.x > width + f.radius * 2) {
            f.x = -f.radius * 2;
          } else if (f.x < -f.radius * 2) {
            f.x = width + f.radius * 2;
          }
        }

        const twinkle = 0.85 + Math.sin(f.twinklePhase) * 0.15;
        const alpha = Math.min(1, f.baseOpacity * twinkle);

        const [r, g, b] = night
          ? [255, 255, 255]
          : f.isTinted
            ? [226, 242, 250]
            : [255, 255, 255];

        const flakeGrad = ctx.createRadialGradient(
          f.x,
          f.y,
          0,
          f.x,
          f.y,
          f.radius
        );

        if (f.isBokeh) {
          flakeGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha * 0.78})`);
          flakeGrad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${alpha * 0.46})`);
          flakeGrad.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, ${alpha * 0.14})`);
          flakeGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        } else {
          flakeGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
          flakeGrad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${alpha * 0.86})`);
          flakeGrad.addColorStop(0.76, `rgba(${r}, ${g}, ${b}, ${alpha * 0.34})`);
          flakeGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        }

        ctx.fillStyle = flakeGrad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      const rect = parent?.getBoundingClientRect() ?? canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame(performance.now(), false);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement ?? canvas);

    const loop = (time: number) => {
      drawFrame(time, true);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      mouseRef.current.vx = cx - mouseRef.current.lastX;
      mouseRef.current.vy = cy - mouseRef.current.lastY;
      mouseRef.current.x = cx;
      mouseRef.current.y = cy;
      mouseRef.current.lastX = cx;
      mouseRef.current.lastY = cy;
    };

    const handleMouseLeave = () => {
      mouseRef.current.x = -1000;
      mouseRef.current.y = -1000;
      mouseRef.current.vx = 0;
      mouseRef.current.vy = 0;
    };

    canvas.addEventListener("mousemove", handleMouseMove, { passive: true });
    canvas.addEventListener("mouseleave", handleMouseLeave, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [night, density, speed, wind, interactive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full select-none pointer-events-auto ${className}`}
      style={{
        width: "100%",
        height: "100%",
        background: night
          ? "linear-gradient(125deg, #0D0F2E 0%, #1E1C52 54%, #421C44 100%)"
          : "linear-gradient(125deg, #434796 0%, #7C6BB8 52%, #C982AD 100%)",
      }}
    />
  );
}
