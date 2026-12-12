/* Champions confetti: a one-off burst of paper confetti falling over the page (canvas, removed when done).
   Used on the champion team's page only. Skipped for prefers-reduced-motion. */
import { html, useEffect } from '../../vendor/preact-htm.js';

export function celebrate(colors, { count = 170, ms = 5200 } = {}) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const c = document.createElement('canvas'); const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 60 });
  document.body.appendChild(c); const g = c.getContext('2d');
  let W, H; const size = () => { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  const R = (a, b) => a + Math.random() * (b - a);
  const bits = Array.from({ length: count }, (_, i) => ({
    x: R(0, W), y: R(-H * .9, -10), w: R(6, 11), h: R(8, 15), vy: R(1.8, 3.6), vx: R(-.6, .6),
    sway: R(.6, 1.8), ph: R(0, 6.28), rot: R(0, 6.28), vr: R(-.12, .12), flip: R(.04, .12),
    col: colors[i % colors.length], round: Math.random() < .25 }));
  const t0 = performance.now(); let raf;
  const tick = now => { const t = now - t0; g.clearRect(0, 0, W, H);
    const fade = t > ms - 900 ? Math.max(0, (ms - t) / 900) : 1;
    for (const b of bits) { b.ph += b.flip; b.rot += b.vr; b.y += b.vy; b.x += b.vx + Math.sin(b.ph) * b.sway * .5;
      g.save(); g.globalAlpha = fade; g.translate(b.x, b.y); g.rotate(b.rot); g.scale(1, Math.cos(b.ph)); g.fillStyle = b.col;
      if (b.round) { g.beginPath(); g.arc(0, 0, b.w / 2, 0, 6.28); g.fill(); } else g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      g.restore(); }
    if (t < ms) raf = requestAnimationFrame(tick); else stop(); };
  const stop = () => { cancelAnimationFrame(raf); removeEventListener('resize', size); c.remove(); };
  raf = requestAnimationFrame(tick);
  return stop;
}

/* drop <Confetti colors=[...] key=code once=code /> into a page; with `once` it fires only the first time per browser session */
export function Confetti({ colors, once }) {
  useEffect(() => { let stop = () => {};
    if (once) { const k = 'apl-confetti-' + once; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {} } const t = setTimeout(() => { stop = celebrate(colors); }, 350); return () => { clearTimeout(t); stop(); }; }, []);
  return null;
}
