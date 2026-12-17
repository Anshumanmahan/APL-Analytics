/* Matches: every match by day with its timings, and a page for each match. */
import { html } from '../../vendor/preact-htm.js';
import { NDAYS, dayName, label, positions } from '../lib/season.js';
import { app, cls, f1, f2, tc, Result, Src, chipStyle, matchTitle, Team } from '../lib/ui.js';
import { Crest } from '../lib/media.js';
import { Lines } from '../lib/charts.js';
import { Arch, Table } from './common.js';
import { context } from '../lib/insights.js';
import { CAT_COL, rotation } from './rotation.js';
import { Landing } from './landing.js';
import { MatchDrops } from './drops.js';
import { loadWeather, wxAt, wxStatus, wxModel, startOf, compass, sky, windWord, ms, VENUE, TIMES_SRC, WX_SRC } from '../lib/weather.js';

/* the arrow points the way the wind blows (it comes FROM the given direction) */
export const WindArrow = ({ dir, size = 18 }) => dir == null ? '' : html`<svg class="wx-arw" viewBox="0 0 24 24" width=${size} height=${size} style=${`transform:rotate(${dir + 180}deg)`} aria-hidden="true"><path d="M12 3v15" /><path d="M7 13l5 6 5-6" /><path d="M12 3 9 1M12 3l3-2" class="fl" /></svg>`;
export const WxChip = ({ m }) => { const w = wxAt(m); return w ? html`<span class="wx-chip" title=${`Wind at ${w.start} IST: ${Math.round(w.wind)} km/h from ${compass(w.dir)}, gusts ${Math.round(w.gust)} km/h · ${Math.round(w.temp)}°C · ${sky(w.code)}`}><${WindArrow} dir=${w.dir} size=${14} />${Math.round(w.wind)} km/h ${compass(w.dir)}<i>·</i>${Math.round(w.temp)}°</span>` : ''; };
function WxPanel({ m }) {
  const w = wxAt(m), t = startOf(m);
  return html`<section class="panel wxp"><div class="wx-head"><h2>Conditions at the start</h2><span class="wx-when">${t ? t + ' IST' : 'time not confirmed'} · ${VENUE.name}</span></div>
    ${w ? html`<div class="wx-grid">
      <div class="wx-wind"><span class="wx-dial"><${WindArrow} dir=${w.dir} size=${40} /><small>N</small></span><div><b>${Math.round(w.wind)}<small> km/h</small></b><span>${windWord(w.wind)} from the ${compass(w.dir)} (${Math.round(w.dir)}°) · ${ms(w.wind).toFixed(1)} m/s</span></div></div>
      <div><span>Gusts</span><b>${Math.round(w.gust)}<small> km/h</small></b>${w.gustMax != null && Math.round(w.gustMax) > Math.round(w.gust) ? html`<small class="muted">up to ${Math.round(w.gustMax)} during the match</small>` : ''}</div>
      <div><span>Temperature</span><b>${f1(w.temp)}<small>°C</small></b></div>
      <div><span>Humidity</span><b>${Math.round(w.rh)}<small>%</small></b></div>
      <div><span>Sky</span><b class="wx-sky">${sky(w.code)}</b><small class="muted">${Math.round(w.cloud)}% cloud${w.rain ? ` · ${w.rain} mm rain` : ''}</small></div>
    </div>` : html`<p class="muted">${wxStatus() === 'failed' ? 'Weather could not be loaded right now. Try Refresh later.' : 'Loading the weather…'}</p>`}
    <p class="wx-src">Modelled weather for the venue at 10 m height from <a href=${WX_SRC} target="_blank" rel="noopener">${wxModel()}</a>, not a reading taken on the field. Start time from the <a href=${TIMES_SRC} target="_blank" rel="noopener">official APL schedule</a>.</p></section>`;
}


const yt = (m, t) => `https://www.youtube.com/watch?v=${m.video}${t != null ? '&t=' + Math.max(0, Math.round(t)) + 's' : ''}`;
const span = m => { const v = m.arrows.map(a => a.vt).filter(x => x != null); return v.length ? { from: Math.min(...v), to: Math.max(...v) } : null; };

/* weather strip on a match card: a little compass dial with the wind arrow, then temperature and humidity with thin icons */
const ICO = {
  t: html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z" /><path d="M12 11v6" /></svg>`,
  h: html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z" /></svg>`,
};
function WxStrip({ m }) {
  const w = wxAt(m); if (!w) return '';
  return html`<span class="mwx" title=${`Wind ${Math.round(w.wind)} km/h from ${compass(w.dir)}, gusts ${Math.round(w.gust)} km/h · ${Math.round(w.temp)}°C · ${Math.round(w.rh)}% humidity · ${sky(w.code)}`}>
    <span class="mwx-w"><span class="mwx-d" style=${`--r:${w.dir + 180}deg`}><i></i></span><b>${Math.round(w.wind)}</b><small>km/h ${compass(w.dir)}</small></span>
    <span class="mwx-i">${ICO.t}<b>${Math.round(w.temp)}°</b></span>
    <span class="mwx-i">${ICO.h}<b>${Math.round(w.rh)}%</b></span></span>`;
}

/* one tappable card per match: crests, big score, winner bright and loser faded, team colours washing in from each side */
function MatchTile({ m }) {
  const S = app.S, a = m.teams.A, b = m.teams.B, sp = m.sp;
  const side = (c, r) => html`<span class=${cls('mtl-t', r && 'r', m.win === c && 'w', m.win && m.win !== c && 'l')}><${Crest} code=${c} size=${40} /><b>${c}</b></span>`;
  return html`<a class="mtl" href=${'#/match/' + m.key} title=${matchTitle(m)} style=${`--ca:${tc(a)};--cb:${tc(b)}`}>
    <span class="mtl-h">${m.stage === 'League' ? 'Match ' + m.s : m.stage}</span>
    <span class="mtl-m">${side(a)}
      <span class="mtl-s">${sp ? html`<b class=${m.win === a ? 'w' : ''}>${sp.A}</b><i>–</i><b class=${m.win === b ? 'w' : ''}>${sp.B}</b>` : html`<i>vs</i>`}${m.so ? html`<em title="Decided in a shoot-off">Shoot-off</em>` : ''}</span>
      ${side(b, true)}</span>
    <${WxStrip} m=${m} /></a>`;
}

export function Matches() {
  const S = app.S; loadWeather();
  return html`<div class="page">
    <h1 class="pt">Matches</h1>
    ${Array.from({ length: NDAYS }, (_, i) => i + 1).map(d => { const ms = S.matches.filter(m => m.d === d);
      return html`<section class="panel"><h2>${dayName(d)}</h2>
        <div class="mtls">${ms.map(m => html`<${MatchTile} m=${m} />`)}</div></section>`; })}
  </div>`;
}

/* the race inside a set: running gap after each pair of arrows. Above the line is team A ahead (its colour and crest),
   below is team B ahead; the area takes the colour of whoever leads at that point. */
function Race({ m, race }) {
  const S = app.S; const W = 440, H = 150, L = 26, R = 10, T = 22, B = 22;
  const mx = Math.max(2, ...race.map(Math.abs)); const n = race.length;
  const x = i => L + ((W - L - R) * (i + 1)) / n, y = v => T + ((H - T - B) / 2) * (1 - v / mx), y0 = y(0);
  const pts = [[L, y0], ...race.map((v, i) => [x(i), y(v)])];
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const area = line + `L${pts[pts.length - 1][0].toFixed(1)} ${y0}Z`;
  const cA = tc(m.teams.A), cB = tc(m.teams.B), id = 'rc' + m.key.replace(/\W/g, '') + race.join('');
  const end = race[n - 1];
  return html`<div class="race2"><svg viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`Running gap: ${end > 0 ? m.teams.A + ' ahead by ' + end : end < 0 ? m.teams.B + ' ahead by ' + -end : 'level'} after ${n} pairs`}>
    <defs><clipPath id=${id + 'a'}><rect x="0" y="0" width=${W} height=${y0} /></clipPath><clipPath id=${id + 'b'}><rect x="0" y=${y0} width=${W} height=${H - y0} /></clipPath></defs>
    <rect x=${L} y=${T} width=${W - L - R} height=${y0 - T} class="rc-band" style=${`fill:${cA}`} /><rect x=${L} y=${y0} width=${W - L - R} height=${H - B - y0} class="rc-band" style=${`fill:${cB}`} />
    <path d=${area} clip-path=${`url(#${id}a)`} style=${`fill:${cA}`} class="rc-area" /><path d=${area} clip-path=${`url(#${id}b)`} style=${`fill:${cB}`} class="rc-area" />
    <line x1=${L} x2=${W - R} y1=${y0} y2=${y0} class="rc-zero" />
    <path d=${line} class="rc-line" clip-path=${`url(#${id}a)`} style=${`stroke:${cA}`} /><path d=${line} class="rc-line" clip-path=${`url(#${id}b)`} style=${`stroke:${cB}`} />
    ${race.map((v, i) => html`<circle cx=${x(i)} cy=${y(v)} r="3.2" class="rc-dot" style=${`fill:${v > 0 ? cA : v < 0 ? cB : 'var(--mut)'}`}><title>${`After pair ${i + 1}: ${v > 0 ? m.teams.A + ' +' + v : v < 0 ? m.teams.B + ' +' + -v : 'level'}`}</title></circle>`)}
    ${race.map((_, i) => html`<text x=${x(i)} y=${H - 6} class="rc-x">${i + 1}</text>`)}
    <text x=${L - 6} y=${y0 + 3.5} class="rc-y">0</text>
    <text x=${L + 6} y=${T + 12} class="rc-lab" style=${`fill:${cA}`}>▲ ${m.teams.A} ahead</text>
    <text x=${L + 6} y=${H - B - 6} class="rc-lab" style=${`fill:${cB}`}>▼ ${m.teams.B} ahead</text>
    <text x=${W - R} y=${T - 8} class="rc-end">${end === 0 ? 'Level' : `${end > 0 ? m.teams.A : m.teams.B} by ${Math.abs(end)}`}</text>
  </svg><p class="rc-cap">Running gap after each pair of arrows</p></div>`;
}

export function MatchPage({ k }) {
  const S = app.S; const m = S.matches.find(x => x.key === k); loadWeather();
  if (!m) return html`<div class="page"><p class="empty">No such match. <a href="#/matches">All matches</a></p></div>`;
  const ctx = context(S).filter(o => o.m === m); const piOf = new Map(ctx.map(o => [o.a, o]));
  const pos = positions(m); const sp = span(m);
  const usual = {}; ['A', 'B'].forEach(t => { const r = m.src === 'recorded' ? rotation(S, m.teams[t]) : null; usual[t] = r && r.sig ? r.sig.join(' ') : ''; });
  const side = t => html`<a class="mside" href=${'#/team/' + m.teams[t]} style=${`--tc:${tc(m.teams[t])}`}><${Crest} code=${m.teams[t]} size=${56} /><b>${S.T(m.teams[t]).name}</b></a>`;
  return html`<div class="page">
    <p class="kicker"><a href="#/matches">Matches</a> · ${matchTitle(m)}${startOf(m) ? ' · ' + startOf(m) + ' IST' : ''} <${Src} m=${m} /></p>
    <section class="mhero2">${side('A')}<div class="mh-score">${m.sp ? html`<b class=${m.win === m.teams.A ? 'w' : ''}>${m.sp.A}</b><i>–</i><b class=${m.win === m.teams.B ? 'w' : ''}>${m.sp.B}</b>` : html`<span>${S.T(m.win).short} won</span>`}${m.so ? html`<small>after a shoot-off</small>` : ''}</div>${side('B')}</section>
    ${m.notes.map(n => html`<p class="note">${n}</p>`)}
    <${WxPanel} m=${m} />
    ${sp && html`<p class="small"><a href=${yt(m, sp.from - 20)} target="_blank" rel="noopener">Watch on YouTube ↗</a></p>`}
    ${!m.arrows.length ? html`<p class="empty">No arrows for this match yet. It will fill in when it is recorded in the scorebook.</p>` : html`
    <section class="panel"><h2>Sets</h2>
      <div class="tbl"><table><thead><tr><th>Set</th><th class="n">${m.teams.A}</th><th class="n">${m.teams.B}</th><th class="n">Points</th><th class="n">10s ${m.teams.A}</th><th class="n">10s ${m.teams.B}</th></tr></thead>
      <tbody>${m.sets.map(st => { const tens = t => m.arrows.filter(a => a.ph === 'S' && a.set === st.n && a.t === t && a.s === 10).length;
        return html`<tr><td>${st.n}${!st.full ? html` <small class="warn">incomplete</small>` : ''}</td><td class=${cls('n', st.tot.A > st.tot.B && 'w')}>${st.tot.A}</td><td class=${cls('n', st.tot.B > st.tot.A && 'w')}>${st.tot.B}</td><td class="n">${st.pts.A}–${st.pts.B}</td><td class="n">${tens('A')}</td><td class="n">${tens('B')}</td></tr>`; })}</tbody></table></div></section>

    <section class="panel"><h2>Points dropped by recurvers and compounders</h2><p class="muted">Out of a possible 10 for every set arrow, each bow compared only with the same bow on the other side. An arrow not shot in time counts as all 10 dropped.</p><${MatchDrops} S=${S} m=${m} /></section>

    <${Landing} m=${m} />

    ${m.sets.map(st => { const l = t => m.arrows.filter(a => a.ph === 'S' && a.set === st.n && a.t === t);
      // set race: running difference after each pair of arrows
      const race = []; let ra = 0, rb = 0; const A = l('A'), B = l('B');
      for (let i = 0; i < Math.max(A.length, B.length); i++) { ra += (A[i] && A[i].s) || 0; rb += (B[i] && B[i].s) || 0; race.push({ y: ra - rb }); }
      const won = st.tot.A > st.tot.B ? 'A' : st.tot.B > st.tot.A ? 'B' : null;
      return html`<section class="panel setp"><h2>Set ${st.n} <small class="muted">${st.tot.A}–${st.tot.B}</small>${won ? html`<span class="set-win" style=${`--tc:${tc(m.teams[won])}`}><${Crest} code=${m.teams[won]} size=${18} />${S.T(m.teams[won]).short || m.teams[won]} won the set</span>` : html`<span class="set-win tie">Set tied · 1 point each</span>`}</h2>
        <div class="arrowgrid">${['A', 'B'].map(t => { const cats = l(t).map(a => (a.a ? S.A(a.a).cat : '')); const off = cats.length >= 8 && cats.every(Boolean) && usual[t] && cats.slice(0, 8).join(' ') !== usual[t];
          return html`<div class=${cls('ag-row', won === t && 'won')} style=${`--tc:${tc(m.teams[t])}`}><span class="ag-t"><${Team} code=${m.teams[t]} /><small class="ag-tot">${st.tot[t]}${won === t ? ' ✓' : ''}</small>${off ? html`<small class="ag-new" title=${'Usual order: ' + usual[t]}>new order</small>` : ''}</span>${l(t).map(a => { const o = piOf.get(a); const c = a.a && S.A(a.a).cat;
          return html`<span class="ag-c" title=${`${a.a ? S.A(a.a).name : 'Archer not recorded'} · arrow ${pos.get(a)} · ${a.dt != null ? a.dt + ' s' : 'time n/a'}${o ? ' · pressure ' + o.pi : ''}`}>
            <span class="schip" style=${chipStyle(a)}>${label(a)}</span><small>${a.a ? S.A(a.a).name.split(' ')[0] : '·'}</small>${c ? html`<small class="ag-cat" style=${`--c:${CAT_COL[c]}`}>${c}</small>` : ''}<small class="muted">${a.dt != null ? Math.round(a.dt) + 's' : ''}</small>${o ? html`<i class="pi" style=${`--p:${o.pi}`} title=${'Pressure ' + o.pi}></i>` : ''}</span>`; })}</div>`; })}</div>
        ${race.length > 1 && html`<${Race} m=${m} race=${race.map(r => r.y)} />`}
      </section>`; })}

    ${m.soArrows.length ? html`<section class="panel"><h2>Shoot-off</h2><div class="arrowgrid">${['A', 'B'].map(t => html`<div class="ag-row"><span class="ag-t"><${Team} code=${m.teams[t]} /></span>${m.soArrows.filter(a => a.t === t).map(a => html`<span class="ag-c"><span class="schip" style=${chipStyle(a)}>${label(a)}</span><small>${a.a ? S.A(a.a).name.split(' ')[0] : '·'}</small></span>`)}</div>`)}</div></section>` : ''}

    ${ctx.length ? html`<section class="panel"><h2>Highest-pressure arrows</h2><p class="muted">Pressure index 0–100: time left per arrow, how close the set was late on, and what the match was worth.</p>
      <${Table} rows=${ctx.slice().sort((a, b) => b.pi - a.pi).slice(0, 8)} cols=${[
        ['pi', 'Pressure', r => html`<b>${r.pi}</b>`, { num: 1 }], ['set', 'Set', r => r.a.set], ['pos', 'Arrow', r => r.pos, { num: 1 }],
        ['who', 'Archer', r => (r.a.a ? html`<${Arch} id=${r.a.a} />` : html`<${Team} code=${r.code} />`)], ['diff', 'Set score before', r => (r.diff > 0 ? '+' : '') + r.diff, { num: 1 }],
        ['cl', 'Clock left', r => (r.clBefore != null ? Math.round(r.clBefore) + ' s' : '–'), { num: 1 }], ['s', 'Scored', r => html`<span class="schip" style=${chipStyle(r.a)}>${label(r.a)}</span>`]]} /></section>` : ''}
    `}
  </div>`;
}
