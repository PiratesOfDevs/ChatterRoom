import React, { useEffect, useRef } from 'react';
 
/** Where the "camera" sits for a section: sea height, wave size, and the ship's place and size. */
interface SceneStop {
  horizon: number; // 0-1, how far down the screen the first wave sits
  spread: number; // how far apart the wave layers are
  amp: number; // wave height multiplier
  ship: { x: number; size: number; layer: number }; // desktop: x 0-1, size vs screen height, wave it rides
  shipMobile: { x: number; size: number; layer: number };
  shipOpacity?: number; // 0 = the ship has sailed out of sight (default 1)
  bottle?: { x: number; size: number; layer: number }; // floating message bottle (desktop): x 0-1, width vs screen width, wave it floats in
  bottleMobile?: { x: number; size: number; layer: number }; // the bottle in the phone layout's About picture
}
 
/** One stop per section, in page order. */
export const STOPS: SceneStop[] = [
  // Home
  { horizon: 0.6, spread: 1.05, amp: 1.25, ship: { x: 0.73, size: 0.66, layer: 2 }, shipMobile: { x: 0.46, size: 0.68, layer: 1 } },
  // About
  { horizon: 0.45, spread: 0.85, amp: 0.7, ship: { x: 0.83, size: 0.05, layer: 0 }, shipMobile: { x: 0.8, size: 0.06, layer: 0 }, shipOpacity: 0, bottle: { x: 0.27, size: 0.3, layer: 3 }, bottleMobile: { x: 0.48, size: 0.62, layer: 3 } },
  // The ocean retains its About position behind subsequent sections.
  { horizon: 0.45, spread: 0.85, amp: 0.7, ship: { x: 0.83, size: 0.05, layer: 0 }, shipMobile: { x: 0.8, size: 0.06, layer: 0 }, shipOpacity: 0 },
  { horizon: 0.45, spread: 0.85, amp: 0.7, ship: { x: 0.83, size: 0.05, layer: 0 }, shipMobile: { x: 0.8, size: 0.06, layer: 0 }, shipOpacity: 0 },
  { horizon: 0.45, spread: 0.85, amp: 0.7, ship: { x: 0.83, size: 0.05, layer: 0 }, shipMobile: { x: 0.8, size: 0.06, layer: 0 }, shipOpacity: 0 },
];
 
const LAYERS = [
  { o: 0, a: 7, len: 320, s: 0.45, ph: 0, front: false, fill: ['#2a3b57', '#1c2a42'] },
  { o: 0.07, a: 10, len: 260, s: 0.6, ph: 1.3, front: false, fill: ['#22324b', '#18253a'] },
  { o: 0.14, a: 12, len: 230, s: 0.8, ph: 2.1, front: false, fill: ['#1a283e', '#121d2e'] },
  { o: 0.24, a: 14, len: 280, s: 0.95, ph: 3.4, front: true, fill: ['#121c2c', '#0d1522'] },
  { o: 0.33, a: 11, len: 200, s: 1.15, ph: 0.7, front: true, fill: ['#0e1622', '#0B111A'] },
];
type Layer = (typeof LAYERS)[number];

// The message bottle's size and wave, taken from the About stop
const BOTTLE = STOPS[1].bottle!;
const BOTTLE_MOBILE = STOPS[1].bottleMobile!;
 
const TRANSITION_MS = 1300;
const BOTTLE_IN_DELAY = 250; // the bottle follows the sea in a moment later
const BOTTLE_OUT_MS = 650; // the bottle drifts back out quicker, so it has cleared before the next scene
const BOTTLE_GONE_X = -0.35; // centre x (share of width) where the bottle is fully off screen
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * A move between stops. `from` is either a stop or the move that was still under way when this one began,
 * so a new section can start mid-glide without the sea, ship or bottle jumping.
 */
interface Move {
  from: Move | number;
  to: number;
  start: number;
}
const progressOf = (m: Move, now: number) => ease(clamp01((now - m.start) / TRANSITION_MS));
/** Drops moves that have finished (including the bottle's late start), keeping the chain short. */
const settle = (m: Move | number, now: number): Move | number =>
  typeof m === 'number' ? m : now - m.start >= TRANSITION_MS + BOTTLE_IN_DELAY ? m.to : { ...m, from: settle(m.from, now) };
 
interface AnimatedOceanBackgroundProps {
  section: number;
  picture?: boolean; // drawn as a picture inside the phone layout, using the phone placements whatever its width
  scrollProgress?: () => number; // phone pictures: scroll progress 0-1 (Home: the ship sails off; About: the bottle drifts in)
}
 
/**
 * The animated night sea behind the landing page: stars, line-art waves and a rocking ship.
 * When `section` changes, the sea and ship glide to that section's stop.
 */
export const AnimatedOceanBackground: React.FC<AnimatedOceanBackgroundProps> = ({ section, picture = false, scrollProgress }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const shipRef = useRef<HTMLImageElement>(null);
  const moonRef = useRef<HTMLDivElement>(null);
  const bottleRef = useRef<HTMLImageElement>(null);
  const move = useRef<Move | number>(section);
  const scrolled = useRef(scrollProgress);
  scrolled.current = scrollProgress;
  const requestDraw = useRef<(() => void) | null>(null);
 
  useEffect(() => {
    const now = performance.now();
    const m = settle(move.current, now);
    if ((typeof m === 'number' ? m : m.to) === section) return;
    move.current = { from: m, to: section, start: now };
    // With reduced motion there is no running draw loop to pick up the new section
    requestDraw.current?.();
  }, [section]);
 
  useEffect(() => {
    const box = boxRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    const ship = shipRef.current;
    const moon = moonRef.current;
    const bottle = bottleRef.current;
    if (!box || !back || !front || !ship || !moon || !bottle) return;
    const bctx = back.getContext('2d');
    const fctx = front.getContext('2d');
    if (!bctx || !fctx) return;
 
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = motionQuery.matches;
    const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.7, r: Math.random() * 1.4 + 0.3, p: Math.random() * 6 }));
    let W = 0;
    let H = 0;
    let raf = 0;
 
    const resize = () => {
      const r = box.getBoundingClientRect();
      if (r.width === W && r.height === H) return;
      W = r.width;
      H = r.height;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [back, front]) {
        c.width = Math.round(W * d);
        c.height = Math.round(H * d);
        c.getContext('2d')?.setTransform(d, 0, 0, d, 0, 0);
      }
    };
 
    const stopAt = (i: number) => STOPS[Math.min(i, STOPS.length - 1)];
 
    const frame = (now: number) => {
      raf = 0;
      resize();
      const t = reduce ? 0 : now / 1000;
      // Phone Home picture: scroll position, not time, moves the ship towards About's stop
      const scroll = picture && !reduce && scrolled.current ? clamp01(scrolled.current()) : null;
      const m =
        scroll !== null && section === 0
          ? scroll > 0
            ? { from: 0, to: 1, start: now - scroll * TRANSITION_MS }
            : 0
          : (move.current = reduce ? (typeof move.current === 'number' ? move.current : move.current.to) : settle(move.current, now));
      // Blend any per-stop value along the chain of moves
      const mix = (c: Move | number, f: (stop: SceneStop) => number): number =>
        typeof c === 'number' ? f(stopAt(c)) : lerp(mix(c.from, f), f(stopAt(c.to)), progressOf(c, now));
      const horizon = mix(m, (st) => st.horizon);
      const spread = mix(m, (st) => st.spread);
      const amp = mix(m, (st) => st.amp);
 
      const waveY = (L: Layer, x: number) =>
        H * (horizon + L.o * spread) +
        amp * (L.a * Math.sin((x / L.len) * 2 * Math.PI + t * L.s + L.ph) + L.a * 0.45 * Math.sin((x / (L.len * 0.53)) * 2 * Math.PI - t * L.s * 1.3 + L.ph * 2));
 
      // Ship: glide between stops and ride its wave (worked out first so the water can be drawn around it)
      const mobile = picture || W <= 760;
      const place = (stop: SceneStop) => {
        const s = mobile ? stop.shipMobile : stop.ship;
        const size = Math.min(H * s.size, W * (mobile ? 0.8 : 0.5));
        const x = W * s.x;
        const L = LAYERS[s.layer];
        const y1 = waveY(L, x - size * 0.3);
        const y2 = waveY(L, x + size * 0.3);
        return { x, size, y: (y1 + y2) / 2, ang: (Math.atan2(y2 - y1, size * 0.6) * 180) / Math.PI };
      };
      const size = mix(m, (st) => place(st).size);
      const x = mix(m, (st) => place(st).x);
      const y = mix(m, (st) => place(st).y);
      const ang = mix(m, (st) => place(st).ang);
      // Ship fades out late while sailing away, and in early while sailing back
      const shipOpacity = (c: Move | number): number => {
        if (typeof c === 'number') return stopAt(c).shipOpacity ?? 1;
        const from = shipOpacity(c.from);
        const to = stopAt(c.to).shipOpacity ?? 1;
        const p = progressOf(c, now);
        return lerp(from, to, to < from ? Math.max(0, (p - 0.45) / 0.55) : Math.min(1, p / 0.55));
      };
      const horizonY = H * horizon;
      // Moon sits a fixed share of the way down to the horizon, so it and its reflection move together
      const moonR = moon.offsetWidth / 2;
      const moonX = moon.offsetLeft + moonR;
      moon.style.top = `${horizonY * 0.36 - moonR}px`;

      // Message bottle: sweeps in from the left when About opens, drifts back out to the left when it closes, and floats half-sunk in its wave
      const bottleX = (c: Move | number): number => {
        if (typeof c === 'number') return stopAt(c).bottle?.x ?? BOTTLE_GONE_X;
        const arriving = !!stopAt(c.to).bottle;
        const p = arriving
          ? ease(clamp01((now - c.start - BOTTLE_IN_DELAY) / TRANSITION_MS))
          : ease(clamp01((now - c.start) / BOTTLE_OUT_MS));
        return lerp(bottleX(c.from), stopAt(c.to).bottle?.x ?? BOTTLE_GONE_X, p);
      };
      let bottleAt: { x: number; y: number; w: number } | null = null;
      // Phone layout: the bottle only appears in About's picture, drifting in with scroll
      const bottleSpec = mobile ? BOTTLE_MOBILE : BOTTLE;
      const here = typeof m === 'number' ? m : m.to;
      const bxShare = picture
        ? section === 1
          ? lerp(BOTTLE_GONE_X, BOTTLE_MOBILE.x, ease(scroll ?? 1))
          : BOTTLE_GONE_X
        : mobile
          ? stopAt(here).bottleMobile
            ? BOTTLE_MOBILE.x
            : BOTTLE_GONE_X
          : bottleX(m);
      if (bxShare > BOTTLE_GONE_X + 0.001) {
        const bx = W * bxShare;
        const bw = Math.min(W * bottleSpec.size, H * 0.75);
        const bh = bw * (278 / 600);
        const L = LAYERS[bottleSpec.layer];
        const y1 = waveY(L, bx - bw * 0.3);
        const y2 = waveY(L, bx + bw * 0.3);
        const by = (y1 + y2) / 2;
        const tilt = (Math.atan2(y2 - y1, bw * 0.6) * 180) / Math.PI;
        const bob = reduce ? 0 : Math.sin(t * 1.4) * 4;
        const roll = reduce ? 0 : Math.sin(t * 1.1 + 0.6) * 3;
        bottle.style.width = `${bw}px`;
        bottle.style.opacity = '1';
        bottle.style.transform = `translate(${bx - bw / 2}px, ${by - bh * 0.68 + bob}px) rotate(${tilt * 0.7 + roll - 4}deg)`;
        bottleAt = { x: bx, y: by, w: bw };
      } else {
        bottle.style.opacity = '0';
      }

      bctx.clearRect(0, 0, W, H);
      fctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        bctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 + s.p));
        bctx.fillStyle = '#fdf6e3';
        bctx.beginPath();
        bctx.arc(s.x * W, s.y * H * horizon, s.r, 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.globalAlpha = 1;

      // Distant island silhouette with a blinking lighthouse on the horizon
      const iw = W * (mobile ? 0.3 : 0.1);
      const ix = W * (mobile ? 0.18 : 0.46);
      bctx.fillStyle = '#0d1522';
      bctx.beginPath();
      bctx.moveTo(ix - iw / 2, horizonY + 4);
      bctx.quadraticCurveTo(ix - iw * 0.3, horizonY - iw * 0.12, ix - iw * 0.1, horizonY - iw * 0.08);
      bctx.quadraticCurveTo(ix + iw * 0.05, horizonY - iw * 0.16, ix + iw * 0.25, horizonY - iw * 0.06);
      bctx.quadraticCurveTo(ix + iw * 0.4, horizonY - iw * 0.02, ix + iw / 2, horizonY + 4);
      bctx.fill();
      bctx.fillRect(ix - iw * 0.12, horizonY - iw * 0.2, iw * 0.03, iw * 0.12);
      bctx.fillStyle = `rgba(251,191,36,${0.35 + 0.65 * Math.max(0, Math.sin(t * 1.6))})`;
      bctx.beginPath();
      bctx.arc(ix - iw * 0.105, horizonY - iw * 0.21, Math.max(1.5, iw * 0.012), 0, Math.PI * 2);
      bctx.fill();

      // Low mist resting on the horizon
      const mist = bctx.createLinearGradient(0, horizonY - 50, 0, horizonY + 40);
      mist.addColorStop(0, 'rgba(148,163,184,0)');
      mist.addColorStop(0.55, `rgba(148,163,184,${0.08 + 0.03 * Math.sin(t * 0.4)})`);
      mist.addColorStop(1, 'rgba(148,163,184,0)');
      bctx.fillStyle = mist;
      bctx.fillRect(0, horizonY - 50, W, 90);

      // Moonlight on the water: rows of glints under the moon, narrow at the horizon and wider toward the foreground
      const drawMoonPath = (g: CanvasRenderingContext2D, fromY: number, skip: (ry: number, rx: number, w: number) => boolean) => {
        let row = 0;
        for (let ry = horizonY + 3; ry < H; row++) {
          const d = (ry - horizonY) / (H - horizonY);
          const step = 3 + d * 9;
          if (ry >= fromY) {
            const half = moonR * (0.35 + d * 2.2);
            const sway = Math.sin(t * 1.1 + row * 0.7) * half * 0.22;
            const pieces = 1 + Math.floor(d * 3);
            for (let k = 0; k < pieces; k++) {
              const seed = Math.sin(row * 12.9898 + k * 78.233) * 43758.5453;
              const rnd = seed - Math.floor(seed);
              const flicker = 0.55 + 0.45 * Math.sin(t * 2 + row * 1.3 + k * 2.1);
              const w = half * (pieces === 1 ? 1.4 : 0.3 + 0.45 * rnd) * flicker;
              const cx = moonX + sway + (pieces === 1 ? 0 : (k / (pieces - 1) - 0.5) * half * 1.2 + (rnd - 0.5) * half * 0.3);
              const rx = cx - w / 2;
              const gy = ry + Math.sin(t * 1.6 + cx * 0.02) * (1 + d * 2);
              if (skip(gy, rx, w)) continue;
              g.fillStyle = `rgba(253,230,138,${(0.42 - d * 0.22) * flicker})`;
              g.fillRect(rx, gy, w, 1 + d * 1.6);
            }
          }
          ry += step;
        }
      };

      // Foam strength: only when the ship is up close on the water
      const foam = Math.max(0, Math.min(1, (size / H - 0.3) * 3));
      const hullBottom = y + size * 0.14;

      LAYERS.forEach((L, i) => {
        const g = L.front ? fctx : bctx;
        g.beginPath();
        g.moveTo(-10, H + 10);
        for (let x = -10; x <= W + 10; x += 8) g.lineTo(x, waveY(L, x));
        g.lineTo(W + 10, H + 10);
        g.closePath();
        const grad = g.createLinearGradient(0, H * (horizon + L.o * spread) - 20, 0, H);
        grad.addColorStop(0, L.fill[0]);
        grad.addColorStop(1, L.fill[1]);
        g.fillStyle = grad;
        g.fill();

        // Faint crest line, plus short drifting highlights instead of a solid outline
        g.beginPath();
        for (let x = -10; x <= W + 10; x += 8) (x < 0 ? g.moveTo : g.lineTo).call(g, x, waveY(L, x));
        g.strokeStyle = `rgba(203,213,225,${0.06 + i * 0.015})`;
        g.lineWidth = 1.2;
        g.stroke();
        g.setLineDash([16 + i * 8, 70 + i * 25]);
        g.lineDashOffset = -t * (8 + i * 6);
        g.strokeStyle = 'rgba(241,245,249,0.16)';
        g.lineWidth = 1.6;
        g.stroke();
        g.setLineDash([]);

        // Moonlight sits on the back water; it continues on the front water below the hull
        if (i === 2) drawMoonPath(bctx, horizonY, () => false);
        if (i === LAYERS.length - 1) drawMoonPath(fctx, H * (horizon + LAYERS[3].o * spread), (ry, rx, w) => ry < hullBottom && rx + w > x - size * 0.45 && rx < x + size * 0.45);

        // Ripples spreading from the bottle on its wave (front half only, so they pass in front of it)
        if (bottleAt && i === bottleSpec.layer) {
          for (let r = 0; r < 3; r++) {
            const phase = reduce ? r / 3 : (t * 0.35 + r / 3) % 1;
            const rw = bottleAt.w * (0.45 + phase * 0.5);
            g.beginPath();
            g.ellipse(bottleAt.x, bottleAt.y + 6, rw, rw * 0.09, 0, 0.05 * Math.PI, 0.95 * Math.PI);
            g.strokeStyle = `rgba(226,232,240,${0.4 * (1 - phase) * Number(bottle.style.opacity)})`;
            g.lineWidth = 1.6;
            g.stroke();
          }
        }

        // White water where the hull meets the first front wave
        if (i === 3 && foam > 0) {
          g.beginPath();
          for (let fx = x - size * 0.32; fx <= x + size * 0.36; fx += 6) (fx === x - size * 0.32 ? g.moveTo : g.lineTo).call(g, fx, waveY(L, fx));
          g.strokeStyle = `rgba(241,245,249,${0.45 * foam})`;
          g.lineWidth = 2.2;
          g.stroke();
        }
      });

      // Ship: gentle bob and roll
      const rock = reduce ? 0 : Math.sin(t * 0.9) * 1.4;
      ship.style.width = `${size}px`;
      ship.style.opacity = String(shipOpacity(m));
      ship.style.transform = `translate(${x - size / 2}px, ${y - size * 0.86}px) rotate(${ang + rock}deg)`;

      if (!reduce && onScreen) raf = requestAnimationFrame(frame);
    };
 
    // At most one frame is ever pending, so a draw request never starts a second loop
    const draw = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    requestDraw.current = draw;

    // Stop drawing while the sea is scrolled out of view (phone layout), and pick up again when it returns
    let onScreen = true;
    const visibility = new IntersectionObserver(([entry]) => {
      const was = onScreen;
      onScreen = entry.isIntersecting;
      if (onScreen && !was) draw();
    });
    visibility.observe(box);
    draw();
    const onResize = () => reduce && draw();
    window.addEventListener('resize', onResize);
    // Turning reduced motion on draws the destination scene once; turning it off restarts the loop
    const onMotionChange = () => {
      reduce = motionQuery.matches;
      draw();
    };
    motionQuery.addEventListener('change', onMotionChange);
    return () => {
      cancelAnimationFrame(raf);
      requestDraw.current = null;
      visibility.disconnect();
      window.removeEventListener('resize', onResize);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);
 
  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B111A] via-[#131C2B] to-[#1e2b40]" />
      <div ref={moonRef} className="landing-moon-glow absolute left-[80%] aspect-square w-[clamp(60px,7vw,104px)] rounded-full">
        {/* Illustrated moon: shaded rim, darker maria patches and craters with lit and shadowed edges */}
        <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <defs>
            <clipPath id="landing-moon-disc">
              <circle cx="50" cy="50" r="50" />
            </clipPath>
          </defs>
          <g clipPath="url(#landing-moon-disc)">
            <circle cx="50" cy="50" r="50" fill="#e8c47a" />
            <circle cx="45" cy="44" r="49" fill="#f6dfa4" />
            <circle cx="41" cy="39" r="40" fill="#fbebc2" />
            <path d="M22 30 C30 20 46 22 50 30 C54 38 44 44 36 42 C28 46 16 40 22 30 Z" fill="#ecd08e" />
            <path d="M56 50 C64 42 80 46 82 58 C84 70 72 76 64 72 C56 70 50 60 56 50 Z" fill="#e8c983" />
            <path d="M30 62 C36 56 46 60 44 68 C42 74 32 74 30 62 Z" fill="#ecd08e" />
            <circle cx="64" cy="24" r="7" fill="#e2bf74" />
            <path d="M58.5 20 A7 7 0 0 1 69 19" fill="none" stroke="#c99f55" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M70 27 A7 7 0 0 1 60 30" fill="none" stroke="#fff3d6" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="30" cy="50" r="4.5" fill="#e2bf74" />
            <path d="M26.5 48 A4.5 4.5 0 0 1 32 46" fill="none" stroke="#c99f55" strokeWidth="1.1" strokeLinecap="round" />
            <path d="M34 52 A4.5 4.5 0 0 1 29 54.5" fill="none" stroke="#fff3d6" strokeWidth="1" strokeLinecap="round" />
            <circle cx="70" cy="62" r="5" fill="#d9b468" />
            <path d="M66 59.5 A5 5 0 0 1 72 57.5" fill="none" stroke="#c19650" strokeWidth="1.1" strokeLinecap="round" />
            <circle cx="50" cy="80" r="3.5" fill="#e0bc72" />
            <circle cx="42" cy="14" r="2.5" fill="#ecd08e" />
            <circle cx="80" cy="40" r="2.2" fill="#e0bc72" />
            <circle cx="20" cy="70" r="2" fill="#e8c983" />
            <circle cx="56" cy="40" r="1.4" fill="#e8c983" />
            <circle cx="38" cy="30" r="1.2" fill="#e2bf74" />
            <circle cx="84" cy="70" r="1.6" fill="#d9b468" />
          </g>
        </svg>
      </div>
      <canvas ref={backRef} className="absolute inset-0 h-full w-full" />
      <img
        ref={shipRef}
        src="/landing/ship.png"
        alt=""
        draggable={false}
        className="absolute left-0 top-0 origin-[50%_88%] select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]"
      />
      <img
        ref={bottleRef}
        src="/landing/bottle.png"
        alt=""
        draggable={false}
        className="absolute left-0 top-0 select-none opacity-0"
      />
      <canvas ref={frontRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
 