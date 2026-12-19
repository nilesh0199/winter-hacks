/**
 * Flight, throw, gift-drop, push-in and snow engine for <SantaHero />.
 * Plain DOM + one requestAnimationFrame loop. Only transform/opacity are animated.
 *
 * The scene is a still winter-village plate. As Santa flies closer the plate pushes in
 * (zooms), as he flies away it eases back out. Santa's arm only moves while a gift is thrown:
 * a patch of the "throwing" pose is cross-faded over the idle (waving) sprite for the throw.
 */

/** Native size of the helicopter sprite (px) and the points on it that matter. */
export const SPRITE = { w: 977, h: 626 };
const PIVOT = { x: 0.45, y: 0.48 };
/** Where the thrown gift leaves Santa's hand, as a fraction of the sprite. */
const HAND = { x: 0.698, y: 0.653 };
const GIFTS = ["red", "green", "blue"] as const;

const LOOP_SECONDS = 22;
const THROW_EVERY = 1.9;

type Drop = {
  el: HTMLImageElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  age: number;
  spin: number;
  phase: number;
  trail: { x: number; y: number }[];
};

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; rot: number; tw: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const smooth = (t: number) => { const s = clamp(t, 0, 1); return s * s * (3 - 2 * s); };

/** Monotone cubic interpolation, so the flight never overshoots or reverses. */
function curve(points: [number, number][], t: number) {
  const n = points.length;
  let i = 0;
  while (i < n - 2 && t > points[i + 1][0]) i++;
  const slope = (k: number) => (points[k + 1][1] - points[k][1]) / (points[k + 1][0] - points[k][0]);
  const tangent = (k: number) => {
    if (k === 0) return slope(0);
    if (k === n - 1) return slope(n - 2);
    const a = slope(k - 1);
    const b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [x0, y0] = points[i];
  const [x1, y1] = points[i + 1];
  const h = x1 - x0;
  const s = (t - x0) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  return (
    y0 * (2 * s3 - 3 * s2 + 1) + tangent(i) * h * (s3 - 2 * s2 + s) +
    y1 * (-2 * s3 + 3 * s2) + tangent(i + 1) * h * (s3 - s2)
  );
}

export interface FlightElements {
  hero: HTMLElement;
  plate: HTMLElement;
  heli: HTMLElement;
  patch: HTMLElement;
  wave: HTMLElement;
  snow: HTMLCanvasElement;
  giftBase: string;
  onReady?: () => void;
}

export function startFlight(els: FlightElements, moving: boolean) {
  const { hero, plate, heli, patch, wave, snow, giftBase, onReady } = els;
  const waveHand = wave.querySelector<HTMLElement>(".santa-hero__hand");
  const ctx = snow.getContext("2d");
  let W = 0, H = 0, hw = 0, hh = 0, rest = { cx: 0, cy: 0 }, narrow = false;
  let flakes: { x: number; y: number; r: number; v: number; p: number; a: number; z: number }[] = [];
  const drops: Drop[] = [];
  const sparks: Spark[] = [];
  let raf = 0, last = 0, clock = LOOP_SECONDS * 0.02, sinceThrow = 99, giftIndex = 0, visible = true;
  let throwT = -1, released = false;
  let prevCx = 0, vxS = 0, zoomS = 1.04, pitchS = 0;
  let tp = 0, tv = 0, kick = 0, kv = 0;            // throw-reach spring and body recoil spring
  let pcx = 0, pcy = 0, ptilt = 0, pscale = 1;       // where the helicopter was actually drawn this frame
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let scrollP = 0;

  // One soft sprite, drawn at every size: cheap bokeh without shadowBlur.
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const sctx = sprite.getContext("2d");
  if (sctx) {
    const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 64, 64);
  }

  const gold = document.createElement("canvas");
  gold.width = gold.height = 64;
  const gctx = gold.getContext("2d");
  if (gctx) {
    const g = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,236,170,1)");
    g.addColorStop(0.35, "rgba(255,190,70,.65)");
    g.addColorStop(1, "rgba(255,160,40,0)");
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 64, 64);
  }

  /** Four-point twinkle star. */
  const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0);
    c.quadraticCurveTo(r * 0.12, r * 0.12, 0, r);
    c.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0);
    c.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r);
    c.fill();
    c.restore();
  };

  const paint = (dt: number) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += Math.sin((f.p += dt * (0.4 + f.z * 0.5))) * (6 + f.z * 12) * dt + pointer.sx * f.z * 6 * dt;
      if (f.y > H + f.r) { f.y = -f.r; f.x = Math.random() * W; }
      if (f.x < -f.r) f.x = W + f.r; else if (f.x > W + f.r) f.x = -f.r;
      ctx.globalAlpha = f.a;
      ctx.drawImage(sprite, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    // Golden glow trail + twinkling glitter behind every thrown gift.
    ctx.globalCompositeOperation = "lighter";
    for (const d of drops) {
      const n = d.trail.length;
      const fade = Math.min(1, d.age * 3);
      for (let i = 0; i < n - 3; i++) {
        const k = (i + 1) / n;
        const p = d.trail[i];
        const r = d.w * (0.16 + 0.3 * k);
        ctx.globalAlpha = k * k * 0.2 * fade;
        ctx.drawImage(gold, p.x - r, p.y - r, r * 2, r * 2);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life += dt;
      if (sp.life >= sp.max) { sparks.splice(i, 1); continue; }
      sp.vy += 140 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const k = sp.life / sp.max;
      const tw = 0.55 + 0.45 * Math.sin(sp.life * sp.tw);
      ctx.globalAlpha = (1 - k) * tw;
      ctx.fillStyle = k < 0.4 ? "#fff6d2" : "#ffc95a";
      star(ctx, sp.x, sp.y, sp.size * (1 - k * 0.6), sp.rot + sp.life * 2);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  };

  /** Helicopter size and resting spot. Wide screens: left half. Phones: above the headline. */
  const layout = () => {
    narrow = W < 900;
    hw = narrow ? Math.min(W * 0.96, 560) : Math.min(W * 0.4, 820);
    hh = (hw * SPRITE.h) / SPRITE.w;
    rest = narrow ? { cx: W * 0.5, cy: 78 + hh * 0.5 } : { cx: W * 0.31, cy: H * 0.4 };
    const nextHeliH = `${Math.round(hh + 70)}px`;
    if (hero.style.getPropertyValue("--heli-h") !== nextHeliH) {
      hero.style.setProperty("--heli-h", nextHeliH);
    }
    heli.style.width = `${hw}px`;
    heli.style.height = `${hh}px`;
    heli.style.setProperty("--u", `${hw / SPRITE.w}px`);
  };

  const place = (cx: number, cy: number, scale: number, tilt: number) => {
    const x = cx - PIVOT.x * hw;
    const y = cy - PIVOT.y * hh;
    heli.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg) scale(${scale})`;
  };

  const zoomFor = (scale: number) => 1.04 + 0.26 * smooth((scale - 0.16) / 0.84);
  const setPlate = (zoom: number) => {
    const px = pointer.sx * -10;
    const py = pointer.sy * -6 - scrollP * 30;
    plate.style.transform = `translate3d(${px}px, ${py}px, 0) scale(${zoom})`;
  };

  const measure = () => {
    const r = hero.getBoundingClientRect();
    W = r.width;
    H = r.height;
    layout();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snow.width = W * dpr;
    snow.height = H * dpr;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(clamp(W / 11, 40, 150));
    flakes = Array.from({ length: count }, () => {
      const z = Math.random() ** 1.8;
      return { x: Math.random() * W, y: Math.random() * H, z, r: 1.6 + z * 13, v: 16 + z * 52, p: Math.random() * 6, a: 0.28 + (1 - z) * 0.5 - z * 0.08 };
    });
    if (!moving) {
      place(rest.cx, rest.cy, 1, 0);
      setPlate(1.2);
      patch.style.opacity = "0";
      wave.style.opacity = "0";
      if (waveHand) waveHand.style.transform = "none";
      paint(0);
    }
    onReady?.();
  };

  const spawn = (x: number, y: number, thrown: boolean) => {
    const el = document.createElement("img");
    el.src = `${giftBase}/gift-${GIFTS[giftIndex++ % GIFTS.length]}.webp`;
    el.alt = "";
    el.draggable = false;
    el.className = "santa-hero__gift";
    hero.appendChild(el);
    const base = Math.max(54, hw * 0.1);
    drops.push({
      el, x, y, w: base, age: 0, spin: (Math.random() - 0.5) * 40,
      vx: (thrown ? 0.13 : 0.02) * W, vy: (thrown ? -0.3 : 0.02) * H, phase: Math.random() * 6, trail: [],
    });
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!visible) { last = 0; return; }
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    clock += dt;
    const t = (clock % LOOP_SECONDS) / LOOP_SECONDS;

    pointer.sx = damp(pointer.sx, pointer.x, 3.2, dt);
    pointer.sy = damp(pointer.sy, pointer.y, 3.2, dt);

    // Right to left. Far and small along the top lane, then closer (bigger, plate pushes in),
    // hover and throw, then away again to the left.
    const lane = narrow ? 70 + hh * 0.1 : H * 0.15;
    const cx = curve([[0, W + hw * 0.2], [0.17, W * 0.52], [0.31, (W * 0.52 + rest.cx) / 2], [0.45, rest.cx], [0.76, rest.cx - hw * 0.03], [0.94, -hw * 0.5], [1, -hw * 0.8]], t);
    const cyBase = curve([[0, lane], [0.17, lane + 4], [0.31, (lane + rest.cy) / 2], [0.45, rest.cy], [0.76, rest.cy + hh * 0.02], [0.94, rest.cy - hh * 0.45], [1, rest.cy - hh * 0.6]], t);
    const hover = clamp((t - 0.4) / 0.1, 0, 1) * (1 - clamp((t - 0.78) / 0.1, 0, 1));
    const cy = cyBase + Math.sin(clock * 1.9) * hh * 0.012 * (0.35 + hover * 0.65) - scrollP * 120;
    const scale = curve([[0, 0.2], [0.17, 0.24], [0.31, 0.58], [0.45, 1], [0.76, 1.02], [0.94, 0.62], [1, 0.5]], t);
    const tiltBase = curve([[0, -3], [0.17, -2], [0.31, -4], [0.45, -1], [0.76, 1], [0.94, -8], [1, -9]], t);
    // Secondary motion so it never looks like a flat cut-out: the nose dips when speeding up,
    // and a slow, slightly irregular roll and drift ride on top.
    const vx = prevCx ? (cx - prevCx) / Math.max(dt, 0.001) : 0;
    prevCx = cx;
    vxS = damp(vxS, vx, 2.2, dt);
    pitchS = damp(pitchS, clamp((vxS / Math.max(W, 1)) * 30, -5, 5), 2.6, dt);
    const roll = Math.sin(clock * 1.15) * 0.9 + Math.sin(clock * 2.3 + 1.3) * 0.45;
    const driftX = (Math.sin(clock * 0.9) + Math.sin(clock * 1.7 + 0.8) * 0.5) * hw * 0.006 * (0.4 + hover * 0.6);
    const tilt = tiltBase + pitchS + roll;
    // Recoil spring (anticipation, then a kick at release) nudges the whole machine a touch.
    kv += (-95 * kick - 9 * kv) * dt;
    kick += kv * dt;
    pcx = cx + driftX + pointer.sx * 14 * hover;
    pcy = cy + pointer.sy * 8 * hover + kick * hh * 0.012;
    ptilt = tilt + pointer.sx * 1.4 * hover + kick * 1.1;
    pscale = scale;
    place(pcx, pcy, pscale, ptilt);
    zoomS = damp(zoomS, zoomFor(scale), 5, dt);
    setPlate(zoomS);

    // Throw: lean in (arm out), release the gift, settle back. The arm only moves during this.
    sinceThrow += dt;
    if (throwT < 0 && sinceThrow > THROW_EVERY && t > 0.47 && t < 0.69) {
      throwT = 0;
      released = false;
      kv += 2.6;                                                      // small lean back as he winds up
    }
    if (throwT >= 0) {
      throwT += dt;
      if (!released && throwT > 0.36) {
        released = true;
        kv -= 9;                                                      // the throw kicks the machine forward
        // Hand position in the world, following the helicopter's tilt and scale.
        const dx = (HAND.x - PIVOT.x) * hw * pscale;
        const dy = (HAND.y - PIVOT.y) * hh * pscale;
        const r = (ptilt * Math.PI) / 180;
        spawn(pcx + dx * Math.cos(r) - dy * Math.sin(r), pcy + dx * Math.sin(r) + dy * Math.cos(r), true);
      }
      if (throwT > 1.6) { throwT = -1; sinceThrow = 0; }
    }
    // The arm is a spring: it reaches out slightly past the pose, then settles back.
    {
      const target = throwT >= 0 && throwT < 1.15 ? 1 : 0;
      tv += (170 * (target - tp) - 15 * tv) * dt;
      tp += tv * dt;
      const reach = clamp(tp, 0, 1.12);
      const u = hw / SPRITE.w;
      const p = 1 - reach;
      patch.style.opacity = clamp(reach * 1.15, 0, 1).toFixed(3);
      patch.style.transform = `translate3d(${(-8 * p * u).toFixed(2)}px, ${(5 * p * u).toFixed(2)}px, 0) rotate(${(-5 * p).toFixed(2)}deg) scale(${(0.96 + 0.04 * reach).toFixed(4)})`;

      // Gentle cheer wave while coming in (0..0.46) and going out (0.71..1.0); hide cleanly during throws.
      const entering = 1 - smooth((t - 0.44) / 0.04);
      const exiting = smooth((t - 0.71) / 0.04);
      const waveWant = Math.max(entering, exiting) * (1 - clamp(tp * 2.5, 0, 1));
      wave.style.opacity = waveWant.toFixed(3);
      if (waveHand) {
        const waveAngle = Math.sin(clock * 5.2) * 8.5 * waveWant;
        waveHand.style.transform = `rotate(${waveAngle.toFixed(2)}deg)`;
      }
    }

    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.age += dt;
      d.vy += H * 1.05 * dt;
      d.vx = damp(d.vx, W * 0.12, 0.9, dt);
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const grow = 1 - Math.exp(-d.age * 1.5);                       // flying toward the viewer
      const pk = clamp(d.age / 0.2, 0, 1);
      const pop = 1 + 2.2 * Math.pow(pk - 1, 3) + 1.2 * Math.pow(pk - 1, 2); // ease-out-back: leaves the hand with a little overshoot
      d.w = Math.max(54, hw * 0.1) * (0.55 + 2.5 * grow) * (0.3 + 0.7 * pop);
      d.trail.push({ x: d.x, y: d.y });
      if (d.trail.length > 14) d.trail.shift();
      const em = dt * 80;                                              // glitter
      for (let e = Math.random() < em % 1 ? Math.ceil(em) : Math.floor(em); e > 0; e--) {
        sparks.push({
          x: d.x + (Math.random() - 0.5) * d.w * 0.7, y: d.y + (Math.random() - 0.5) * d.w * 0.7,
          vx: -d.vx * 0.12 + (Math.random() - 0.5) * 40, vy: -d.vy * 0.05 + (Math.random() - 0.3) * 40,
          life: 0, max: 0.6 + Math.random() * 0.7, size: 3 + Math.random() * 7 + d.w * 0.03, rot: Math.random() * 3, tw: 10 + Math.random() * 14,
        });
      }
      if (sparks.length > 260) sparks.splice(0, sparks.length - 260);
      const sway = Math.sin(d.age * 3.1 + d.phase);
      const rz = d.spin * Math.min(d.age, 2.2) + sway * 10;
      const rx = Math.sin(d.age * 3 + d.phase) * 34;
      const ry = Math.sin(d.age * 2.3 + d.phase * 1.7) * 42;
      d.el.style.width = `${d.w}px`;
      d.el.style.transform = `translate3d(${d.x - d.w / 2}px, ${d.y - d.w * 0.48}px, 0) perspective(620px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
      if (d.y - d.w > H * 1.05 || d.x - d.w > W) {
        d.el.remove();
        drops.splice(i, 1);
      }
    }
    paint(dt);
  };

  const onPointer = (e: PointerEvent) => {
    const r = hero.getBoundingClientRect();
    pointer.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    pointer.y = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
  };
  const onClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("a,button,input,[role=dialog]")) return;
    const r = hero.getBoundingClientRect();
    spawn(e.clientX - r.left, e.clientY - r.top, false);
  };
  const onScroll = () => {
    scrollP = clamp(window.scrollY / Math.max(H, 1), 0, 1);
  };

  let measureRaf = 0;
  measure();
  const resize = new ResizeObserver(() => {
    cancelAnimationFrame(measureRaf);
    measureRaf = requestAnimationFrame(measure);
  });
  resize.observe(hero);
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(hero);
  if (moving) {
    hero.addEventListener("click", onClick);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(frame);
  }

  return () => {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(measureRaf);
    resize.disconnect();
    io.disconnect();
    hero.removeEventListener("click", onClick);
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("scroll", onScroll);
    hero.style.removeProperty("--heli-h");
    drops.forEach((d) => d.el.remove());
  };
}
