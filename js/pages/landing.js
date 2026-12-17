/* Where the arrows landed: one shared target face, each team in its colour, like the scorebook spot plot, with recurve and compound
   kept apart (a tap switches bow). Tap a set to see just that set, tap an archer to light only their arrows.
   Spots are in face units: radius 1 is the edge of the 1 ring, each ring is 0.1 wide, y grows downwards. */
import { html, useState } from '../../vendor/preact-htm.js';
import { FACE } from '../lib/rules.js';
import { app, cls, tc, f1, f2 } from '../lib/ui.js';
import { Crest } from '../lib/media.js';
import { label, grouping } from '../lib/season.js';
import { Seg } from './common.js';

const BOW = { R: ['RM', 'RW'], C: ['CM', 'CW'] };
const ini = n => n.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
/* how much of the face to show: recurve rings 6 to 10, compound (tighter groups) rings 8 to 10 */
const VIEW = { R: [0.52, 6], C: [0.32, 8] };
const mean = l => l.reduce((x, v) => x + v, 0) / l.length;

/* plain words for where a group sits */
function drift(cx, cy) {
  const d = Math.hypot(cx, cy); if (d < 0.025) return 'Centred';
  const v = cy > 0.015 ? 'low' : cy < -0.015 ? 'high' : '', h = cx > 0.015 ? 'right' : cx < -0.015 ? 'left' : '';
  return 'Sits ' + [v, h].filter(Boolean).join(' and ');
}

/* one target face for both teams: each team's arrows in its own colour */
function Board({ m, lists, pick, setPick, S, bow }) {
  const [R, ring] = VIEW[bow]; const z = R / 0.52; // dot sizes follow the zoom
  const T = ['A', 'B'];
  const show = t => { const l = lists[t]; return !pick ? l : pick === t ? l : pick.length > 1 ? l.filter(a => a.a === pick) : []; };
  const st = T.map(t => { const sh = show(t), sp = sh.filter(a => a.p), sc = sh.filter(a => !a.to && a.s != null);
    const cx = sp.length ? mean(sp.map(a => a.p[0])) : 0, cy = sp.length ? mean(sp.map(a => a.p[1])) : 0;
    const spread = sp.length > 1 ? mean(sp.map(a => Math.hypot(a.p[0] - cx, a.p[1] - cy))) : 0;
    return { t, code: m.teams[t], sp, sc, cx, cy, spread }; });
  const off = st.reduce((n, o) => n + o.sp.filter(a => Math.hypot(a.p[0], a.p[1]) > R - 0.01).length, 0);
  const dots = st.flatMap(o => o.sp.map(a => [o, a])).sort((x, y) => (x[1].set - y[1].set) || ((x[1].i || 0) - (y[1].i || 0)));
  const ids = T.map(t => [t, [...new Set(lists[t].map(a => a.a).filter(Boolean))]]);
  const chip = (v, body, code) => html`<button type="button" style=${code ? `--tc:${tc(code)}` : ''} class=${cls(pick === v && 'on')} aria-pressed=${pick === v} onClick=${() => setPick(pick === v ? '' : v)}>${body}</button>`;
  const val = (o, k) => k === 'avg' ? (o.sc.length ? f2(mean(o.sc.map(a => a.s))) : '–') : k === 'ten' ? (o.sc.length ? html`${o.sc.filter(a => a.s === 10).length}<small>/${o.sc.length}</small>` : '–') : (o.sp.length > 2 ? f1(grouping(o.sp.map(a => a.p)).agi) : '–');
  return html`<figure class="lf lf1">
    <svg viewBox=${`${-R} ${-R} ${2 * R} ${2 * R}`} role="img" aria-label=${st.map(o => `${S.T(o.code).name}: ${o.sp.length} arrows`).join(', ')}>
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => html`<circle r=${(11 - k) / 10} fill=${FACE[k]} stroke="rgba(0,0,0,.35)" stroke-width="0.003" />`)}
      <circle r="0.05" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="0.003" />
      <path d="M-0.012 0H0.012M0 -0.012V0.012" stroke="rgba(0,0,0,.45)" stroke-width="0.003" />
      ${st.map(o => o.sp.length > 2 ? html`<circle class="lf-grp" style=${`stroke:${tc(o.code)}`} cx=${o.cx} cy=${o.cy} r=${Math.max(0.01, o.spread)} />` : '')}
      ${dots.map(([o, a], i) => { const ar = a.a ? S.A(a.a) : null; const [x, y] = Math.hypot(a.p[0], a.p[1]) > R - 0.02 ? (k => [a.p[0] * k, a.p[1] * k])((R - 0.025 * z) / Math.hypot(a.p[0], a.p[1])) : a.p;
        return html`<g class="lf-dot" style=${`animation-delay:${Math.min(1.2, i * 0.01).toFixed(3)}s`}><title>${S.T(o.code).name} · ${ar ? ar.name : 'Archer not recorded'} · set ${a.set} · ${label(a)}</title>
          <circle cx=${x} cy=${y} r=${0.022 * z} fill=${tc(o.code)} stroke="#fff" stroke-width=${0.005 * z} />
          <text x=${x} y=${y + 0.0075 * z} font-size=${0.021 * z} letter-spacing="0" style="letter-spacing:0" text-anchor="middle" fill="#fff" font-weight="700">${ar ? ini(ar.name) : '?'}</text></g>`; })}
      ${st.map(o => o.sp.length > 2 ? html`<g class="lf-c" style=${`stroke:${tc(o.code)}`}><path d=${`M${o.cx - 0.03 * z} ${o.cy}H${o.cx + 0.03 * z}M${o.cx} ${o.cy - 0.03 * z}V${o.cy + 0.03 * z}`} /></g>` : '')}
    </svg>
    <div class="lf-who lf-teams" role="group" aria-label="Teams">
      ${chip('', 'All')}
      ${T.map(t => chip(t, html`<${Crest} code=${m.teams[t]} size=${20} />${m.teams[t]}`, m.teams[t]))}
    </div>
    <div class="lf-who" role="group" aria-label="Archers">
      ${ids.map(([t, l]) => l.map(id => { const ar = S.A(id); return chip(id, html`<i>${ini(ar.name)}</i>${ar.name.split(' ')[0]}`, m.teams[t]); }))}
    </div>
    <div class="lf-vs">
      <div class="lf-vs-h">${st.map((o, j) => html`<span style=${`--tc:${tc(o.code)}`}><${Crest} code=${o.code} size=${22} />${o.code}</span>${j ? '' : html`<i></i>`}`)}</div>
      ${[['avg', 'Average'], ['ten', html`<i class="nc">10s</i>`], ['agi', 'AGI']].map(([k, lab]) => html`<div class="lf-vs-r"><b>${val(st[0], k)}</b><span>${lab}</span><b>${val(st[1], k)}</b></div>`)}
    </div>
    ${off ? html`<p class="lf-off">${off} arrow${off > 1 ? 's' : ''} outside the ${ring} ring, drawn on the edge.</p>` : ''}
  </figure>`;
}

export function Landing({ m, S = app.S, detail }) {
  const [bow, setBow] = useState('R'); const [set, setSet] = useState(0); const [pick, setPick] = useState('');
  const of = (t, b) => m.arrows.filter(a => a.ph === 'S' && a.t === t && a.a && BOW[b].includes(S.A(a.a).cat) && (!set || a.set === set));
  const has = m.arrows.some(a => a.ph === 'S' && a.p && a.a); if (!has && !detail) return '';
  const sets = [...new Set(m.arrows.filter(a => a.ph === 'S').map(a => a.set))].sort();
  const choose = v => { setBow(v); setPick(''); };
  return html`<section class="panel lfp"><h2>Arrow by arrow</h2>
    <div class="lf-ctl">
      ${has ? html`<${Seg} label="Bow" value=${bow} onPick=${choose} opts=${[['R', 'Recurve'], ['C', 'Compound']]} />` : ''}
      <${Seg} small label="Set" value=${set} onPick=${v => { setSet(v); setPick(''); }} opts=${[[0, 'All sets'], ...sets.map(n => [n, 'Set ' + n])]} />
    </div>
    ${has ? html`<${Board} m=${m} S=${S} lists=${{ A: of('A', bow), B: of('B', bow) }} bow=${bow} pick=${pick} setPick=${setPick} />` : ''}
    ${detail ? html`<div class="lf-sets">${detail(set)}</div>` : ''}
  </section>`;
}
