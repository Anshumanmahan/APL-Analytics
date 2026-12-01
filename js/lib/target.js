/* "Where the arrows landed" as an illustration: a shaded 122 cm target face seen through a sight-style bezel,
   every recorded arrow drawn head-on (team-colour nock, gold vanes, soft shadow), the 90% group and its centre,
   and a heat-map view that shows where the arrows bunch.
   Spots are in face units: radius 1 is the edge of the 1 ring, each ring is 0.1 wide, y grows downwards.
   Arrows not shot in time never reach here (they have no spot and are left out of the archer's list). */
import { html, useState } from '../../vendor/preact-htm.js';
import { FACE_TXT } from './rules.js';
import { FACE_CM } from './season.js';
import { label } from './season.js';
import { Seg } from '../pages/common.js';

/* close-up radius: recurve opens on rings 6 to 10, compound (tighter groups) on 8 to 10, widened if arrows sit further out */
const BASE = { R: 0.52, C: 0.32 };
/* colour bands, centre outwards: [inner radius, outer radius, light, dark] for a soft dome on each band */
const BANDS = [[0, 0.2, '#ffe45c', '#e9b10b'], [0.2, 0.4, '#ff6a62', '#d4252f'], [0.4, 0.6, '#5fb2ff', '#1f6fc4'], [0.6, 0.8, '#3a3d44', '#141518'], [0.8, 1, '#ffffff', '#dcdcd4']];
let uid = 0;
const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const cm = v => (v * FACE_CM).toFixed(1);

function viewRadius(bow, spots, full) {
  if (full) return 1.04;
  const base = BASE[bow] || BASE.R;
  const far = spots.map(s => Math.hypot(s.p[0], s.p[1])).sort((a, b) => a - b);
  const need = far.length ? far[Math.floor(0.97 * (far.length - 1))] + 0.03 : 0;
  return Math.min(1.04, Math.max(base, need > base ? Math.ceil(need * 10) / 10 + 0.02 : base));
}

/* one arrow seen from behind the line: shadow, three gold vanes, the shaft and a team-colour nock */
const Hit = ({ x, y, k, rot, color, title, delay }) => html`<g transform=${`translate(${x} ${y}) scale(${k})`}>
  <g class="ta-hit" style=${`animation-delay:${delay}s`}><title>${title}</title>
    <ellipse cx="0.007" cy="0.011" rx="0.019" ry="0.015" fill="#000" opacity=".14" /><ellipse cx="0.006" cy="0.009" rx="0.013" ry="0.011" fill="#000" opacity=".22" />
    <g transform=${`rotate(${rot})`}>
      ${[0, 120, 240].map(a => html`<path transform=${`rotate(${a})`} d="M0.004 -0.0042 L0.036 -0.0016 Q0.039 0 0.036 0.0016 L0.004 0.0042 Z" fill="#f5c518" stroke="#5a4300" stroke-width="0.0011" />`)}
      <path d="M-0.0055 0 H0.0055" stroke="rgba(0,0,0,.55)" stroke-width="0.0018" stroke-linecap="round" />
    </g>
    <circle r="0.0122" fill="#fff" opacity=".85" /><circle r="0.0105" fill=${color} stroke="rgba(0,0,0,.6)" stroke-width="0.0014" />
    <path transform=${`rotate(${rot + 60})`} d="M-0.0068 0 H0.0068" stroke="rgba(0,0,0,.55)" stroke-width="0.0022" stroke-linecap="round" />
    <circle cx="-0.0035" cy="-0.0038" r="0.0028" fill="#fff" opacity=".55" />
  </g></g>`;

/* list: [{ a, m }] scored arrows with a spot; color: the archer's team colour; g: grouping() of the spots; bow: 'R' | 'C' */
export function TargetArt({ list, color, g, bow, ms = [] }) {
  const [view, setView] = useState('arrows'); const [zoom, setZoom] = useState('close');
  const spots = list.filter(o => o.a.p).map(o => ({ p: o.a.p, o }));
  const V = viewRadius(bow, spots, zoom === 'full'), B = V * 1.13, k = 1.2 * V / 0.52 * (spots.length > 140 ? 0.78 : spots.length > 70 ? 0.9 : 1);
  const [id] = useState(() => 'ta' + (++uid));
  const fit = p => { const r = Math.hypot(p[0], p[1]), lim = V - 0.03 * k; return r > lim ? [p[0] * lim / r, p[1] * lim / r] : p; };
  const off = spots.filter(s => Math.hypot(s.p[0], s.p[1]) > V - 0.03 * k).length;
  const rings = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(s => (10 - s) / 10 < V);
  const ringIn = Math.max(1, Math.ceil(10 - V * 10 + 0.001));
  const grad = BANDS.flatMap(([r0, r1, l, d]) => [[r0, l], [r0 + (r1 - r0) * 0.35, l], [r1 - 0.002, d]]);
  const heatA = Math.min(0.7, 14 / Math.max(1, spots.length));
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return html`<div class="ta">
    <div class="ta-ctl">
      <${Seg} small label="View" value=${view} onPick=${setView} opts=${[['arrows', 'Arrows'], ['heat', 'Heat map']]} />
      <${Seg} small label="Zoom" value=${zoom} onPick=${setZoom} opts=${[['close', 'Close-up'], ['full', 'Whole face']]} />
    </div>
    <figure class="ta-fig" style=${`--tc:${color}`}>
      <svg class="ta-svg" viewBox=${`${-B} ${-B} ${2 * B} ${2 * B}`} role="img" aria-label=${`${spots.length} arrows on the target`}>
        <defs>
          <radialGradient id=${id + 'f'} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">${grad.map(([o, c]) => html`<stop offset=${o} stop-color=${c} />`)}</radialGradient>
          <linearGradient id=${id + 's'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22" /><stop offset=".45" stop-color="#fff" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".28" /></linearGradient>
          <radialGradient id=${id + 'v'} cx=".5" cy=".5" r=".5"><stop offset=".72" stop-color="#000" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".42" /></radialGradient>
          <filter id=${id + 'h'} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=${(0.035 * V / 0.52).toFixed(4)} />
            <feComponentTransfer><feFuncA type="discrete" tableValues="0 .2 .4 .6 .8 1 1" /></feComponentTransfer>
            <feColorMatrix values="0 0 0 1 0  0 0 0 1 0  0 0 0 1 0  0 0 0 1 0" />
            <feComponentTransfer><feFuncR type="discrete" tableValues="0 .15 .2 .95 1 1" /><feFuncG type="discrete" tableValues="0 .55 .9 .9 .55 .2" /><feFuncB type="discrete" tableValues="0 1 .65 .15 .05 .1" /><feFuncA type="discrete" tableValues="0 .5 .62 .74 .84 .92" /></feComponentTransfer></filter>
          <filter id=${id + 'g'}><feColorMatrix type="saturate" values=".12" /></filter>
          <radialGradient id=${id + 'o'}><stop offset=".86" stop-color="#000" stop-opacity=".5" /><stop offset="1" stop-color="#000" stop-opacity="0" /></radialGradient>
          <clipPath id=${id + 'c'}><circle r=${V} /></clipPath>
        </defs>
        <circle r=${V * 1.1} fill=${`url(#${id}o)`} />
        <g clip-path=${`url(#${id}c)`}>
          <g filter=${view === 'heat' ? `url(#${id}g)` : null} opacity=${view === 'heat' ? 0.55 : 1}>
          <rect x=${-V} y=${-V} width=${2 * V} height=${2 * V} fill="#2c2a25" />
          <circle r="1" fill=${`url(#${id}f)`} />
          ${rings.map(s => { const r = (11 - s) / 10, inBlack = s === 3 || s === 4; return s === 5 ? null : html`<circle r=${r} fill="none" stroke=${inBlack ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.55)'} class="ta-line" />`; })}
          <circle r="0.05" fill="none" stroke="rgba(0,0,0,.5)" class="ta-line" stroke-dasharray=".01 .006" />
          <path d="M-0.014 0H0.014M0 -0.014V0.014" stroke="rgba(0,0,0,.55)" class="ta-line" />
          ${rings.filter(s => s >= ringIn && s < 10).map(s => { const r = (10.5 - s) / 10; const fs = Math.min(0.045, 0.06 * V);
            return html`<text x=${r} y=${fs * 0.36} font-size=${fs} text-anchor="middle" fill=${FACE_TXT[s]} class="ta-num">${s}</text><text x=${-r} y=${fs * 0.36} font-size=${fs} text-anchor="middle" fill=${FACE_TXT[s]} class="ta-num">${s}</text>`; })}
          <rect x=${-V} y=${-V} width=${2 * V} height=${2 * V} fill=${`url(#${id}s)`} />
          </g>
          ${view === 'heat' && spots.length ? html`<g class="ta-heat" filter=${`url(#${id}h)`}>${spots.map(s => html`<circle cx=${s.p[0]} cy=${s.p[1]} r=${0.05 * V / 0.52} fill="#fff" opacity=${heatA} />`)}</g>` : ''}
          ${g && g.ell ? html`<g class="ta-grp">${['sh', ''].map(c => html`<ellipse class=${c || null} cx=${g.cx} cy=${g.cy} rx=${g.ell.rx} ry=${g.ell.ry} transform=${`rotate(${g.ell.ang} ${g.cx} ${g.cy})`} />`)}</g>` : ''}
          ${view === 'arrows' ? spots.map((s, i) => { const [x, y] = fit(s.p); const a = s.o.a;
            return html`<${Hit} x=${x} y=${y} k=${k} rot=${Math.round(rnd(i) * 120)} color=${color} delay=${Math.min(1.4, 0.2 + i * (1.2 / Math.max(1, spots.length))).toFixed(3)}
              title=${`${label(a)} · set ${a.set}${ms.includes(s.o.m) ? ' · Match ' + (ms.indexOf(s.o.m) + 1) : ''}`} />`; }) : ''}
          ${view === 'heat' ? spots.map(s => { const [x, y] = fit(s.p); return html`<circle cx=${x} cy=${y} r=${0.006 * k} fill="#0b0d12" opacity=".75" />`; }) : ''}
          ${g && g.ell ? html`<g class="ta-ctr" transform=${`translate(${g.cx} ${g.cy}) scale(${V / 0.52})`}>${['w', ''].map(c => html`<circle class=${c || null} r="0.022" /><path class=${c || null} d="M-0.036 0H-0.012M0.012 0H0.036M0 -0.036V-0.012M0 0.012V0.036" />`)}</g>` : ''}
          <circle r=${V} fill=${`url(#${id}v)`} />
        </g>
        <g class="ta-bezel">
          <circle r=${V} class="ta-rim" />
          ${ticks.map(t => { const long = t % 30 === 0, r0 = V * 1.035, r1 = V * (long ? 1.095 : 1.065), c = Math.cos(t * Math.PI / 180), sn = Math.sin(t * Math.PI / 180);
            return html`<line x1=${r0 * c} y1=${r0 * sn} x2=${r1 * c} y2=${r1 * sn} class=${long ? 'tk l' : 'tk'} />`; })}
          <circle r=${V * 1.12} class="ta-out" />
        </g>
      </svg>
    </figure>
    <dl class="ta-k">
      <div><dt>Group centre</dt><dd>${g && g.n ? (g.dir === 'centred' ? html`<span class="ta-ox">On the X</span>` : html`${cm(Math.hypot(g.cx, g.cy))}<small> cm ${g.dir}</small>`) : '–'}</dd></div>
      <div><dt>Group size</dt><dd>${g && g.n ? html`${g.group.toFixed(1)}<small> cm avg</small>` : '–'}</dd></div>
      <div><dt>Arrows</dt><dd>${spots.length}<small> spots</small></dd></div>
    </dl>
    <p class="ta-note">${view === 'heat' ? 'Warmer colours mean more arrows landed there: blue for a few, red for the busiest spot.' : 'Each arrow is drawn where it hit, seen from the shooting line. Hover or tap one for the score and match.'} Dashed ellipse: where 90% of arrows land. Cross: the group centre.${off ? ` ${off} arrow${off > 1 ? 's' : ''} further out drawn on the edge.` : ''}</p>
  </div>`;
}

/* how the arrows scored, ring by ring: a target-colour swatch, a bar sized against the busiest ring, the share and the count.
   dist: { X, 10, 9, 8, 7, low } (10 does not include X); n: scored arrows (time-outs are already left out) */
const MIX = [['X', 'X', '#ffd83d', '#1d1600'], ['10', '10', '#f5c518', '#1d1600'], ['9', '9', '#d9a90f', '#1d1600'], ['8', '8', '#e5484d', '#fff'], ['7', '7', '#b83a3f', '#fff'], ['low', '6 or lower', '#3b8fd9', '#fff']];
export function ScoreMix({ dist, n }) {
  const tot = n || Object.values(dist).reduce((x, v) => x + v, 0) || 1;
  const rows = MIX.filter(([k]) => dist[k]); const top = Math.max(...rows.map(([k]) => dist[k]), 1);
  const p = v => Math.round(100 * v / tot);
  const tens = (dist.X || 0) + (dist['10'] || 0), nines = tens + (dist['9'] || 0);
  return html`<div class="mix">
    <div class="mix-head">
      <div><b>${p(tens)}<small>%</small></b><span>10 or X</span></div>
      <div><b>${p(nines)}<small>%</small></b><span>9 or better</span></div>
      <div><b>${tot}</b><span>arrows scored</span></div>
    </div>
    <ul class="mix-rows">${rows.map(([k, l, bg, fg], i) => html`<li style=${`--c:${bg};--w:${(100 * dist[k] / top).toFixed(1)}%;--d:${(i * 0.07).toFixed(2)}s`}>
      <i class="mix-sw" style=${`color:${fg}`}>${k === 'low' ? '≤6' : k}</i>
      <span class="mix-bar" title=${`${l}: ${dist[k]} of ${tot} arrows`}><em></em></span>
      <b class="mix-p">${p(dist[k])}<small>%</small></b><span class="mix-n">${dist[k]}</span></li>`)}</ul>
  </div>`;
}
