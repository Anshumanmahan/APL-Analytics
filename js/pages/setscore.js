/* What set score wins a set: one row per set total (80 at the top down to the lowest recorded), the bar is the
   chance a set with that total is won. The chance comes from every complete set this season: how many of the
   set totals teams scored it beats (and how many it ties). Every set has the same mix of two recurve and two
   compound archers, so set totals compare fairly across teams. */
import { html, useState } from '../../vendor/preact-htm.js';

export function setTotals(S) {
  const out = [];
  S.matches.forEach(m => m.sets.forEach(st => { if (!st.full) return;
    out.push({ t: st.tot.A, r: st.tot.A > st.tot.B ? 'W' : st.tot.A < st.tot.B ? 'L' : 'T' }, { t: st.tot.B, r: st.tot.B > st.tot.A ? 'W' : st.tot.B < st.tot.A ? 'L' : 'T' }); }));
  return out;
}

export function SetScoreChance({ S }) {
  const all = setTotals(S);
  const N = all.length; const lo = N ? Math.min(...all.map(o => o.t)) : 0, hi = Math.max(80, ...all.map(o => o.t));
  const rows = []; for (let t = lo; t <= hi; t++) {
    const below = all.filter(o => o.t < t).length, same = all.filter(o => o.t === t).length;
    const here = all.filter(o => o.t === t);
    rows.push({ t, win: N ? below / N : 0, tie: N ? same / N : 0, n: here.length, w: here.filter(o => o.r === 'W').length });
  }
  const even = rows.find(r => r.win + r.tie / 2 >= 0.5);
  const [pick, setPick] = useState(null);
  if (N < 10) return html`<p class="empty">Too few complete sets so far to say what score wins one.</p>`;
  const r = rows.find(x => x.t === (pick ?? (even ? even.t : hi))) || rows[rows.length - 1];
  const p = r.win, A = Math.PI * 52;
  return html`<div class="ss2">
    <div class="ss2-top">
      <div class="ss2-g"><svg viewBox="0 0 120 68" aria-hidden="true"><path class="bg" d="M8 62a52 52 0 0 1 104 0" /><path class="dr" d="M8 62a52 52 0 0 1 104 0" style=${`stroke-dasharray:0 ${(p * A).toFixed(1)} ${(r.tie * A).toFixed(1)} ${A.toFixed(1)}`} /><path class="fg" d="M8 62a52 52 0 0 1 104 0" style=${`stroke-dasharray:${(p * A).toFixed(1)} ${A.toFixed(1)}`} /></svg>
        <b>${Math.round(100 * p)}<small>%</small></b><span>win</span><span class="ss2-dr"><i></i>${Math.round(100 * r.tie)}% draw</span></div>
      <div class="ss2-s"><span>Set score</span><b>${r.t}</b>${r.n ? html`<small>won ${r.w} of ${r.n} times</small>` : html`<small>never scored yet</small>`}</div>
    </div>
    <div class="ss2-c" style=${`--n:${rows.length}`}>${rows.map(x => html`<button type="button" class=${'ss2-b' + (x.t === r.t ? ' on' : '') + (even && x.t >= even.t ? ' up' : '')} onClick=${() => setPick(x.t)} aria-label=${`${x.t}: ${Math.round(100 * x.win)}% win, ${Math.round(100 * x.tie)}% draw`}>
      <i style=${`height:${Math.max(3, 100 * x.win).toFixed(1)}%`}></i><u style=${`height:${(100 * x.tie).toFixed(1)}%`}></u></button>`)}</div>
    <div class="ss2-ax"><span>${lo}</span>${even ? html`<em>${even.t}+ usually wins</em>` : ''}<span>${hi}</span></div>
  </div>`;
}
