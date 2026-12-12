/* Pull-cord theme switch: a carbon arrow with gold vanes hangs from a little switch box on a cord.
   Pull it down and the cord comes out of the box against a spring, clicks at the bottom and the theme flips;
   let go and the spring yanks the cord back, so the arrow bounces and swings until it settles.
   The cord is a chain of light points and the arrow is a heavy rigid stick hung by its nock (Verlet physics),
   so it swings, goes slack when thrown up, drags behind the finger and can be brushed with the mouse.
   Tap it, or press Enter / Space, and it pulls itself. */
import { html, useEffect, useRef, useState } from '../../vendor/preact-htm.js';

const N = 11;          // points on the cord (the last one is the arrow's nock)
const LA = 66;         // arrow length, nock to tip
const MR = 0.06, MA = 1;               // cord point mass, arrow end mass
const G = 2300;                        // gravity, px/s²
const H = 1 / 120;                     // physics step
const MAX = 46, TRIG = 31, REARM = 9;  // how far the cord comes out of the box, where it clicks, where it re-arms
const KS = 430, CD = 23;               // the box's return spring and its damping

function sizes() { const s = matchMedia('(max-width: 640px)').matches; return { L0: s ? 22 : 26 }; }

/* a short crisp plastic click, made on the fly (no audio files) */
let AC = null;
function click(hi) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime, len = Math.floor(AC.sampleRate * .03), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
    const src = AC.createBufferSource(); src.buffer = buf;
    const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = hi ? 3400 : 1900; bp.Q.value = 2.2;
    const g = AC.createGain(); g.gain.setValueAtTime(hi ? .5 : .3, t); g.gain.exponentialRampToValueAtTime(.001, t + .05);
    src.connect(bp).connect(g).connect(AC.destination); src.start(t);
  } catch (e) { }
}

export function PullSwitch() {
  const root = document.documentElement;
  const [t, setT] = useState(root.getAttribute('data-theme') || 'dark');
  const [hint, setHint] = useState(() => { try { return localStorage.getItem('apl-pulled') !== '1'; } catch (e) { return true; } });
  const wrap = useRef(), cord = useRef(), cord2 = useRef(), arrow = useRef(), hit = useRef(), knob = useRef();
  const dark = t === 'dark';
  const S = useRef(null);

  useEffect(() => {
    const { L0 } = sizes();
    const P = [];   // {x, y, px, py, w}
    for (let i = 0; i < N; i++) { const y = L0 * i / (N - 1); P.push({ x: 0, y, px: 0, py: y, w: i === 0 ? 0 : (i === N - 1 ? 1 / MA : 1 / MR) }); }
    const B = { x: 0, y: L0 + LA, px: 0, py: L0 + LA, w: 1 / MA };
    // a little nudge so it swings when the page first appears, like something just bumped it
    const A = P[N - 1]; A.px -= .5; B.px -= 1.3;
    const st = S.current = { P, B, L0, ext: 0, extV: 0, held: null, armed: true, quiet: 0, raf: 0, acc: 0, last: 0, home: false };
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const flip = () => {
      const n = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      const apply = () => { root.setAttribute('data-theme', n); try { localStorage.setItem('apl-theme', n); } catch (e) { } setT(n); };
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
      try { localStorage.setItem('apl-pulled', '1'); } catch (e) { }
      st.learnt = true; setHint(false);
      if (calm || !document.startViewTransition) return apply();
      const r = wrap.current.getBoundingClientRect(), x = r.left + r.width / 2 + st.B.x, y = r.top + r.height / 2 + 12 + (st.P[N - 1].y + st.B.y) / 2;
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(apply);
      vt.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
    };

    function step() {
      const { P, B } = st, A = P[N - 1];
      // move every point on by its velocity, plus gravity
      for (let i = 1; i < N; i++) {
        const p = P[i], k = i === N - 1 ? .9955 : .985;
        const vx = (p.x - p.px) * k, vy = (p.y - p.py) * k; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + G * H * H;
      }
      { const vx = (B.x - B.px) * .9955, vy = (B.y - B.py) * .9955; B.px = B.x; B.py = B.y; B.x += vx; B.y += vy + G * H * H; }
      // the box: while held, the cord is drawn out as far as the hand takes it; let go and the spring reels it in
      const reach = Math.hypot(A.x, A.y) - st.L0;
      if (st.held) {
        const want = Math.max(0, Math.min(MAX, reach));
        st.extV = (want - st.ext) / H * .5; st.ext += (want - st.ext) * .5;
      } else {
        st.extV += (-KS * st.ext - CD * st.extV) * H; st.ext += st.extV * H;
        if (st.ext <= 0) { if (st.extV < -60 && !st.home) click(false); st.home = true; st.ext = 0; st.extV = 0; } else st.home = false;
      }
      // the hand: pulls the grabbed spot toward the finger through a spring that gets stiffer the further the cord is out
      if (st.held) {
        const h = st.held, gx = A.x + (B.x - A.x) * h.t, gy = A.y + (B.y - A.y) * h.t;
        const gain = .42 * (1 - .55 * st.ext / MAX);
        let dx = (h.x - gx) * gain, dy = (h.y - gy) * gain; const m = Math.hypot(dx, dy); if (m > 14) { dx *= 14 / m; dy *= 14 / m; }
        A.x += dx * (1 - h.t * .6); A.y += dy * (1 - h.t * .6); B.x += dx * (.4 + h.t * .6); B.y += dy * (.4 + h.t * .6);
      }
      // constraints: a cord can't stretch (but can go slack), the arrow is rigid
      const seg = (st.L0 + st.ext) / (N - 1);
      for (let it = 0; it < 16; it++) {
        for (let i = 0; i < N - 1; i++) {
          const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
          if (d <= seg) continue;
          const f = (d - seg) / d / (a.w + b.w); a.x += dx * f * a.w; a.y += dy * f * a.w; b.x -= dx * f * b.w; b.y -= dy * f * b.w;
        }
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-6, f = (d - LA) / d / (A.w + B.w);
        A.x += dx * f * A.w; A.y += dy * f * A.w; B.x -= dx * f * B.w; B.y -= dy * f * B.w;
      }
      // the click at the bottom of the pull
      if (st.armed && st.ext > TRIG) { st.armed = false; click(true); flip(); }
      if (!st.armed && st.ext < REARM && !st.held) st.armed = true;
    }

    function draw() {
      const { P, B } = st, A = P[N - 1];
      // smooth cord through the points (Catmull-Rom as cubic Béziers)
      let d = `M${P[0].x.toFixed(2)} ${P[0].y.toFixed(2)}`;
      for (let i = 0; i < N - 1; i++) {
        const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(N - 1, i + 2)];
        d += `C${(p1.x + (p2.x - p0.x) / 6).toFixed(2)} ${(p1.y + (p2.y - p0.y) / 6).toFixed(2)} ${(p2.x - (p3.x - p1.x) / 6).toFixed(2)} ${(p2.y - (p3.y - p1.y) / 6).toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
      }
      cord.current.setAttribute('d', d); cord2.current.setAttribute('d', d);
      const taut = st.ext / MAX;
      cord.current.style.strokeWidth = (2 - taut * .45).toFixed(2);
      const ang = Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI - 90;
      arrow.current.setAttribute('transform', `translate(${A.x.toFixed(2)} ${A.y.toFixed(2)}) rotate(${ang.toFixed(2)})`);
      knob.current.setAttribute('transform', `translate(0 ${(-taut * 1.6).toFixed(2)})`);
    }

    function frame(now) {
      st.raf = 0;
      const dt = Math.min(.05, st.last ? (now - st.last) / 1000 : H); st.last = now; st.acc += dt;
      let n = 0; while (st.acc >= H && n < 8) { step(); st.acc -= H; n++; }
      if (n === 8) st.acc = 0;
      draw();
      const { P, B } = st, A = P[N - 1];
      const moving = Math.abs(B.x - B.px) + Math.abs(B.y - B.py) + Math.abs(A.x - A.px) + Math.abs(A.y - A.py) > .004 || st.ext > .01 || st.held;
      st.quiet = moving ? 0 : st.quiet + 1;
      if (st.quiet < 40) st.raf = requestAnimationFrame(frame); else st.last = 0;
    }
    const wake = () => { st.quiet = 0; if (!st.raf) st.raf = requestAnimationFrame(frame); };
    st.wake = wake;

    // pointer position in cord space (origin = where the cord leaves the box)
    const local = e => { const r = wrap.current.getBoundingClientRect(); return { x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2 + 12) }; };
    const el = hit.current;
    let down = null;
    const onDown = e => {
      if (e.button > 0) return;
      e.preventDefault(); el.setPointerCapture && el.setPointerCapture(e.pointerId);
      const q = local(e), A = st.P[N - 1], ax = st.B.x - A.x, ay = st.B.y - A.y;
      const tt = Math.max(0, Math.min(1, ((q.x - A.x) * ax + (q.y - A.y) * ay) / (LA * LA)));
      st.held = { x: q.x, y: q.y, t: tt }; down = { x: e.clientX, y: e.clientY, at: performance.now(), moved: false };
      root.classList.add('ps-grabbing'); wake();
    };
    const onMove = e => {
      if (!st.held || !down) return;
      const q = local(e); st.held.x = q.x; st.held.y = q.y;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) down.moved = true;
      wake();
    };
    const onUp = () => {
      if (!down) return;
      const tap = !down.moved && performance.now() - down.at < 350; down = null;
      st.held = null; root.classList.remove('ps-grabbing');
      if (tap) autoPull(); else wake();
    };
    // a tap or a key pulls the cord by itself: down past the click, a beat at the bottom, then let go
    function autoPull() {
      if (st.auto) return; st.auto = true;
      const A = st.P[N - 1], x0 = A.x, y0 = A.y + LA * .3, t0 = performance.now();
      st.held = { x: x0, y: y0, t: .3 };
      const go = () => {
        const k = Math.min(1, (performance.now() - t0) / 230), e = 1 - Math.pow(1 - k, 3);
        st.held.x = x0 * (1 - e); st.held.y = y0 + (MAX + 18) * e; wake();
        if (k < 1) requestAnimationFrame(go); else setTimeout(() => { st.held = null; st.auto = false; wake(); }, 90);
      };
      requestAnimationFrame(go);
    }
    st.autoPull = autoPull;
    // until the visitor has pulled it once, the arrow gives itself a small tug every few seconds (not far enough to click)
    function tug() {
      if (st.learnt || st.held || st.auto || document.hidden) return;
      st.auto = true;
      const A = st.P[N - 1], x0 = A.x, y0 = A.y + LA * .3, t0 = performance.now();
      st.held = { x: x0, y: y0, t: .3 };
      const go = () => {
        const k = Math.min(1, (performance.now() - t0) / 260), e = Math.sin(k * Math.PI / 2);
        if (st.held) { st.held.x = x0; st.held.y = y0 + 15 * e; } wake();
        if (k < 1) requestAnimationFrame(go); else setTimeout(() => { st.held = null; st.auto = false; wake(); }, 110);
      };
      requestAnimationFrame(go);
    }
    try { st.learnt = localStorage.getItem('apl-pulled') === '1'; } catch (e) { }
    const tugT = !calm && setTimeout(() => { tug(); st.tugI = setInterval(tug, 5200); }, 1600);
    // brushing past with the mouse gives it a little push
    let lm = null;
    const onHover = e => {
      if (e.pointerType !== 'mouse' || st.held) { lm = null; return; }
      const q = local(e);
      if (lm) {
        const { B } = st, A = st.P[N - 1], vx = B.x - A.x, vy = B.y - A.y;
        const s = Math.max(0, Math.min(1, ((q.x - A.x) * vx + (q.y - A.y) * vy) / (LA * LA))), cx = A.x + vx * s, cy = A.y + vy * s;
        if (Math.hypot(q.x - cx, q.y - cy) < 9) {
          const mx = Math.max(-6, Math.min(6, (q.x - lm.x) * .22)), my = Math.max(-3, Math.min(3, (q.y - lm.y) * .1));
          A.px -= mx * (1 - s); B.px -= mx * (.3 + s); A.py -= my * (1 - s); B.py -= my * s; wake();
        }
      }
      lm = q;
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    window.addEventListener('pointermove', onHover, { passive: true });
    wake();
    return () => {
      cancelAnimationFrame(st.raf); clearTimeout(tugT); clearInterval(st.tugI);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointermove', onHover);
    };
  }, []);

  const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); S.current && S.current.autoPull(); } };
  const tip = dark ? 'Pull the arrow for the light theme' : 'Pull the arrow for the dark theme';
  return html`<span class=${'ps ' + t} ref=${wrap}>
    <svg class="ps-svg" width="1" height="1" aria-hidden="true">
      <defs>
        <linearGradient id="ps-carbon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a3e45" /><stop offset=".26" stop-color="#b9bfc7" /><stop offset=".42" stop-color="#2c3036" /><stop offset=".8" stop-color="#121417" /><stop offset="1" stop-color="#3a3f47" /></linearGradient>
        <linearGradient id="ps-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8e959e" /><stop offset=".3" stop-color="#ffffff" /><stop offset=".6" stop-color="#7d838b" /><stop offset="1" stop-color="#22262b" /></linearGradient>
        <linearGradient id="ps-wrap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8bcc2" /><stop offset=".28" stop-color="#ffffff" /><stop offset="1" stop-color="#7d838b" /></linearGradient>
        <linearGradient id="ps-nock" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc2c4" /><stop offset=".3" stop-color="#e5484d" /><stop offset="1" stop-color="#7d151a" /></linearGradient>
        <linearGradient id="ps-vg" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#b78400" /><stop offset=".55" stop-color="#f5c518" /><stop offset="1" stop-color="#fff0b3" /></linearGradient>
        <linearGradient id="ps-vgd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6200" /><stop offset="1" stop-color="#e0ad0c" /></linearGradient>
        <linearGradient id="ps-box" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="ps-b0" /><stop offset="1" class="ps-b1" /></linearGradient>
        <pattern id="ps-weave" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".7" height="1.6" fill="#fff" fill-opacity=".1" /></pattern>
      </defs>
      <path ref=${cord} class="ps-cord" d="M0 0" />
      <path ref=${cord2} class="ps-cord2" d="M0 0" />
      <g ref=${arrow}>
        <path class="ps-knot" d="M0 -3.2 C-2.6 -3.2 -2.6 1.2 0 1.6 C2.6 1.2 2.6 -3.2 0 -3.2Z" />
        <path d="M-2.2 1 L-2.2 5.6 L2.2 5.6 L2.2 1 L.6 1 L0 2.6 L-.6 1Z" fill="url(#ps-nock)" />
        <rect x="-1.6" y="5.4" width="3.2" height="56.6" rx=".4" fill="url(#ps-carbon)" />
        <rect x="-1.6" y="5.4" width="3.2" height="56.6" fill="url(#ps-weave)" />
        <rect x="-1.75" y="6.2" width="3.5" height="13" rx=".3" fill="url(#ps-wrap)" opacity=".95" />
        <path d="M1.4 8 C2.6 10 5.6 13.4 6.2 17.2 Q6.3 18.4 5.4 18.3 L1.4 17.6Z" fill="url(#ps-vgd)" />
        <path d="M-1.4 8 C-2.6 10 -5.6 13.4 -6.2 17.2 Q-6.3 18.4 -5.4 18.3 L-1.4 17.6Z" fill="url(#ps-vg)" />
        <path d="M-1.4 8 C-2.6 10 -5.6 13.4 -6.2 17.2" fill="none" stroke="#fff7d1" stroke-width=".35" />
        <path d="M0 8.6 C.5 10.6 .9 14 .9 17.4 L-.9 17.4 C-.9 14 -.5 10.6 0 8.6Z" fill="#ffd84a" fill-opacity=".9" />
        <line x1="-.75" y1="20" x2="-.75" y2="60.5" stroke="#fff" stroke-opacity=".45" stroke-width=".3" />
        <path d="M-1.6 61.6 L-1.6 63.4 L-.5 66 L.5 66 L1.6 63.4 L1.6 61.6Z" fill="url(#ps-steel)" />
        <rect x="-14" y="-8" width="28" height="84" class="ps-hit" ref=${hit} />
      </g>
      <g class="ps-box">
        <rect x="-12" y="-25" width="24" height="25" rx="6.5" fill="url(#ps-box)" class="ps-boxr" />
        <rect x="-11.2" y="-24.2" width="22.4" height="9" rx="5.6" class="ps-gloss" />
        <g class="ps-ico ps-sun" transform="translate(0 -13)"><circle r="3" />${[0, 45, 90, 135, 180, 225, 270, 315].map(a => html`<line x1="0" y1="-4.6" x2="0" y2="-5.9" transform=${`rotate(${a})`} />`)}</g>
        <g class="ps-ico ps-moon" transform="translate(0 -13)"><path d="M1.6 -4.4 A4.6 4.6 0 1 0 4.4 2 A3.7 3.7 0 1 1 1.6 -4.4Z" /></g>
        <g ref=${knob}><rect x="-3.4" y="-2.6" width="6.8" height="3.6" rx="1.6" class="ps-grom" /></g>
      </g>
    </svg>
    ${hint && html`<span class="ps-hint" aria-hidden="true"><b>Pull</b><i></i><i></i></span>`}
    <button class="ps-key" onClick=${() => S.current && S.current.autoPull()} onKeyDown=${key} role="switch" aria-checked=${dark} aria-label="Dark theme" title=${tip}></button>
  </span>`;
}
