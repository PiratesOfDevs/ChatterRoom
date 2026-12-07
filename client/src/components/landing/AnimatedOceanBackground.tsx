import React, { useEffect, useRef } from 'react';
 
/** Where the "camera" sits for a section: sea height, wave size, and the ship's place and size. */
interface SceneStop {
  horizon: number; // 0-1, how far down the screen the first wave sits
  spread: number; // how far apart the wave layers are
  amp: number; // wave height multiplier
  ship: { x: number; size: number; layer: number }; // desktop: x 0-1, size vs screen height, wave it rides
  shipMobile: { x: number; size: number; layer: number };
}
 
/** One stop per section. Only the hero for now; the other sections get added in the next step. */
export const STOPS: SceneStop[] = [
  { horizon: 0.6, spread: 1.05, amp: 1.25, ship: { x: 0.7, size: 0.66, layer: 2 }, shipMobile: { x: 0.5, size: 0.42, layer: 0 } },
  //About
  { horizon: 0.3, spread: 0.8, amp: 0.6, ship: { x: 0.86, size: 0.15, layer: 0 }, shipMobile: { x: 0.8, size: 0.2, layer: 0 } },
  //Features
  { horizon: 0.32, spread: 0.8, amp: 0.6, ship: { x: 0.14, size: 0.11, layer: 0 }, shipMobile: { x: 0.25, size: 0.16, layer: 0 } },
  //Tech stack
  { horizon: 0.62, spread: 1, amp: 1, ship: { x: 0.74, size: 0.7, layer: 2 }, shipMobile: { x: 0.5, size: 0.3, layer: 0 } },
  //Crew
  { horizon: 0.86, spread: 0.4, amp: 0.45, ship: { x: 0.3, size: 0.08, layer: 0 }, shipMobile: { x: 0.5, size: 0.12, layer: 0 } },

];
 
const LAYERS = [
  { o: 0, a: 7, len: 320, s: 0.45, ph: 0, front: false, fill: ['#253650', '#18243a'] },
  { o: 0.07, a: 10, len: 260, s: 0.6, ph: 1.3, front: false, fill: ['#1f2e45', '#152033'] },
  { o: 0.14, a: 12, len: 230, s: 0.8, ph: 2.1, front: false, fill: ['#1a273b', '#111a29'] },
  { o: 0.24, a: 14, len: 280, s: 0.95, ph: 3.4, front: true, fill: ['#152033', '#0e1622'] },
  { o: 0.33, a: 11, len: 200, s: 1.15, ph: 0.7, front: true, fill: ['#111a29', '#0B111A'] },
];
type Layer = (typeof LAYERS)[number];
 
const TRANSITION_MS = 1300;
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
 
interface AnimatedOceanBackgroundProps {
  section: number;
}
 
/**
 * The animated night sea behind the landing page: stars, line-art waves and a rocking ship.
 * When `section` changes, the sea and ship glide to that section's stop.
 */
export const AnimatedOceanBackground: React.FC<AnimatedOceanBackgroundProps> = ({ section }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const shipRef = useRef<HTMLImageElement>(null);
  const move = useRef({ from: 0, to: 0, start: -Infinity });
 
  useEffect(() => {
    const m = move.current;
    if (section === m.to) return;
    m.from = m.to;
    m.to = section;
    m.start = performance.now();
  }, [section]);
 
  useEffect(() => {
    const box = boxRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    const ship = shipRef.current;
    if (!box || !back || !front || !ship) return;
    const bctx = back.getContext('2d');
    const fctx = front.getContext('2d');
    if (!bctx || !fctx) return;
 
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      resize();
      const t = reduce ? 0 : now / 1000;
      const m = move.current;
      const p = reduce ? 1 : ease(Math.min(1, (now - m.start) / TRANSITION_MS));
      const A = stopAt(m.from);
      const B = stopAt(m.to);
      const horizon = lerp(A.horizon, B.horizon, p);
      const spread = lerp(A.spread, B.spread, p);
      const amp = lerp(A.amp, B.amp, p);
 
      const waveY = (L: Layer, x: number) =>
        H * (horizon + L.o * spread) +
        amp * (L.a * Math.sin((x / L.len) * 2 * Math.PI + t * L.s + L.ph) + L.a * 0.45 * Math.sin((x / (L.len * 0.53)) * 2 * Math.PI - t * L.s * 1.3 + L.ph * 2));
 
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
        g.beginPath();
        for (let x = -10; x <= W + 10; x += 8) (x < 0 ? g.moveTo : g.lineTo).call(g, x, waveY(L, x));
        g.strokeStyle = `rgba(203,213,225,${0.42 + i * 0.06})`;
        g.lineWidth = 2;
        g.stroke();
      });
 
      // ship: glide between stops, ride its wave, and rock
      const mobile = W <= 760;
      const place = (stop: SceneStop) => {
        const s = mobile ? stop.shipMobile : stop.ship;
        const size = Math.min(H * s.size, W * (mobile ? 0.8 : 0.5));
        const x = W * s.x;
        const L = LAYERS[s.layer];
        const y1 = waveY(L, x - size * 0.3);
        const y2 = waveY(L, x + size * 0.3);
        return { x, size, y: (y1 + y2) / 2, ang: (Math.atan2(y2 - y1, size * 0.6) * 180) / Math.PI };
      };
      const a = place(A);
      const b = place(B);
      const size = lerp(a.size, b.size, p);
      const x = lerp(a.x, b.x, p);
      const y = lerp(a.y, b.y, p);
      const rock = reduce ? 0 : Math.sin(t * 1.25) * 2.2;
      ship.style.width = `${size}px`;
      ship.style.transform = `translate(${x - size / 2}px, ${y - size * 0.86}px) rotate(${lerp(a.ang, b.ang, p) + rock}deg)`;
 
      if (!reduce) raf = requestAnimationFrame(frame);
    };
 
    raf = requestAnimationFrame(frame);
    const onResize = () => reduce && requestAnimationFrame(frame);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);
 
  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B111A] via-[#131C2B] to-[#1e2b40]" />
      <div className="absolute left-[80%] top-[12%] aspect-square w-[clamp(60px,7vw,104px)] rounded-full bg-[radial-gradient(circle_at_38%_36%,#fffaf0,#fde68a_50%,#f5b84a_100%)] shadow-[0_0_60px_18px_rgba(251,191,36,0.2)]" />
      <canvas ref={backRef} className="absolute inset-0 h-full w-full" />
      <img
        ref={shipRef}
        src="/landing/ship.png"
        alt=""
        draggable={false}
        className="absolute left-0 top-0 origin-[50%_88%] select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]"
      />
      <canvas ref={frontRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
 