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
  const [hov, setHov] = useState(null);
  if (N < 10) return html`<p class="empty">Too few complete sets so far to say what score wins one.</p>`;
  const r = hov != null ? rows.find(x => x.t === hov) : null; const ri = r ? rows.indexOf(r) : 0;
  const A = Math.PI * 52;
  return html`<div class="ss2" onMouseLeave=${() => setHov(null)}>
    <div class="ss2-c" style=${`--n:${rows.length}`}><div class="ss2-y" aria-hidden="true">${[25, 50, 75, 100].map(v => html`<i style=${`bottom:${v}%`}><span>${v}%</span></i>`)}</div>${rows.map(x => html`<button type="button" class=${'ss2-b' + (hov === x.t ? ' on' : '') + (even && x.t >= even.t ? ' up' : '') + (even && x.t === even.t ? ' key' : '')}
      onMouseEnter=${() => setHov(x.t)} onFocus=${() => setHov(x.t)} onClick=${() => setHov(x.t)} aria-label=${`${x.t}: ${Math.round(100 * x.win)}% win, ${Math.round(100 * x.tie)}% draw`}>
      ${even && x.t === even.t ? html`<span class="ss2-tag">${x.t}</span>` : ''}<i style=${`height:${Math.max(3, 100 * x.win).toFixed(1)}%`}></i><u style=${`height:${(100 * x.tie).toFixed(1)}%`}></u></button>`)}
      ${r ? html`<div class="ss2-tip" style=${`--x:${(100 * (ri + 0.5) / rows.length).toFixed(1)}%`}>
        <span class="ss2-g"><svg viewBox="0 0 120 68" aria-hidden="true"><path class="bg" d="M8 62a52 52 0 0 1 104 0" /><path class="dr" d="M8 62a52 52 0 0 1 104 0" style=${`stroke-dasharray:0 ${(r.win * A).toFixed(1)} ${(r.tie * A).toFixed(1)} ${A.toFixed(1)}`} /><path class="fg" d="M8 62a52 52 0 0 1 104 0" style=${`stroke-dasharray:${(r.win * A).toFixed(1)} ${A.toFixed(1)}`} /></svg>
          <b>${Math.round(100 * r.win)}<small>%</small></b></span>
        <span class="ss2-tt"><small>Set score</small><b>${r.t}</b><span><i class="w"></i>${Math.round(100 * r.win)}% win</span><span><i></i>${Math.round(100 * r.tie)}% draw</span><em>${r.n ? `won ${r.w} of ${r.n}` : 'never scored yet'}</em></span>
      </div>` : ''}
    </div>
    <div class="ss2-ax"><span>${lo}</span>${even ? html`<em>${even.t}+ usually wins</em>` : ''}<span>${hi}</span></div>
  </div>`;
}
