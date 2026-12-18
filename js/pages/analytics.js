/* Analytics: the ideas list grouped into sections. Each section says how much data it stands on. */
import { html, useState } from '../../vendor/preact-htm.js';
import { archers, TEAMS, dayName } from '../lib/season.js';
import { CATS } from '../lib/rules.js';
import { app, cls, f1, f2, pct, tc, Team } from '../lib/ui.js';
import { Columns, Bars, Scatter } from '../lib/charts.js';
import { Arch, Pick, Table, catOk, Panel, Seg, Steps, CrestPick, FGroup } from './common.js';
import * as I from '../lib/insights.js';
import { summarize } from '../lib/season.js';
import { loadWeather, wxAt, compass, wxStatus } from '../lib/weather.js';
import { WindArrow } from './matches.js';
import { Avatar, Crest } from '../lib/media.js';
import { SquadDepth } from './depth.js';
import { Rotations } from './rotation.js';
import { SetScoreChance } from './setscore.js';
import { Quadrant } from './quadrant.js';
import { AnHead } from './anhead.js';

/* average wind over a day's match start times */
function dayWind(ms) {
  loadWeather();
  const w = ms.map(wxAt).filter(Boolean); if (!w.length) return html`<span class="muted">${wxStatus() === 'failed' ? 'unavailable' : '…'}</span>`;
  const sp = w.reduce((x, o) => x + o.wind, 0) / w.length;
  // average direction as a vector, so 350° and 10° average to north
  const vx = w.reduce((x, o) => x + Math.sin(o.dir * Math.PI / 180), 0), vy = w.reduce((x, o) => x + Math.cos(o.dir * Math.PI / 180), 0);
  const dir = (Math.atan2(vx, vy) * 180 / Math.PI + 360) % 360;
  return html`<span class="wx-chip"><${WindArrow} dir=${dir} size=${13} />${Math.round(sp)} km/h ${compass(dir)}</span>`;
}

/* arrow average in calmer and windier matches, recurve and compound apart */
function WindScores({ ctx, S }) {
  loadWeather();
  const ms = S.matches.filter(m => m.arrows.length && wxAt(m)); if (ms.length < 6) return '';
  const ws = ms.map(m => wxAt(m).wind).sort((a, b) => a - b);
  const q1 = ws[Math.floor(ws.length / 3)], q2 = ws[Math.floor(2 * ws.length / 3)];
  const band = m => { const v = wxAt(m).wind; return v < q1 ? 0 : v < q2 ? 1 : 2; };
  const names = [`Calmer (under ${Math.round(q1)} km/h)`, `Middle (${Math.round(q1)}–${Math.round(q2)} km/h)`, `Windier (${Math.round(q2)}+ km/h)`];
  return html`<${Panel} title="Wind and scores" sub="Matches split into three equal groups by the modelled wind at their start time. Recurve and compound are kept apart. A few matches per group, so treat it as a first look, not proof.">
    ${I.BOWS.map(([b]) => { const c = I.ofBow(ctx, b).filter(o => wxAt(o.m));
      return html`<h3 class="bowh">${b}</h3><div class="tbl"><table><thead><tr><th>Wind at start</th><th class="n">Matches</th><th class="n">Arrows</th><th class="n">Avg</th><th class="n"><i class="nc">10s</i></th></tr></thead><tbody>
      ${[0, 1, 2].map(i => { const l = c.filter(o => band(o.m) === i), z = summarize(l), nm = new Set(l.map(o => o.m.key)).size;
        return html`<tr><td>${names[i]}</td><td class="n">${nm}</td><td class="n">${z.n}</td><td class="n"><b>${z.n ? f2(z.avg) : '–'}</b></td><td class="n">${z.n ? pct(z.tenRate) : '–'}</td></tr>`; })}</tbody></table></div>`; })}
  </${Panel}>`;
}

export const SECTIONS = [
  ['leaderboard', 'Leaderboard'], ['positions', 'Positions 1–8'], ['time', 'Time'], ['pressure', 'Pressure & clutch'],
  ['comebacks', 'Comebacks & shoot-offs'], ['strategy', 'Team strategy']
];

const MIN = { v: '1' }; // minimum arrows: Any by default, kept while moving between topics
export function Analytics({ sec, bow: b0 }) {
  const S = app.S; const bow = b0 === 'C' ? 'Compound' : 'Recurve'; const bk = bow[0];
  const full = I.context(S);
  // recurve and compound are kept apart everywhere: arrow-level numbers only use arrows of the chosen bow
  const [min, setMinS] = useState(MIN.v);
  const setMin = v => { MIN.v = v; setMinS(v); };
  const ctx = I.ofBow(full, bow);
  // archer-level views only count archers with at least `min` arrows of this bow; team numbers use every arrow
  const cnt = {}; ctx.forEach(o => { if (o.a.a) cnt[o.a.a] = (cnt[o.a.a] || 0) + 1; });
  const mx = Math.max(1, ...Object.values(cnt)); const nAll = Object.keys(cnt).length, nIn = Object.values(cnt).filter(n => n >= +min).length;
  const rctx = +min > 1 ? ctx.filter(o => !o.a.a || cnt[o.a.a] >= +min) : ctx;
  const Sec = { leaderboard: Leaderboard, positions: Positions, time: Time, pressure: Pressure, comebacks: Comebacks, strategy: Strategy }[sec] || Leaderboard;
  return html`<div class=${cls('page an', bk)}><${AnHead} sec=${sec} bow=${bow} full=${full} />
    ${sec === 'comebacks' ? '' : html`<p class="an2-step">How many arrows at least?</p><div class="an-min2" style=${`--p:${((Math.min(+min, mx) - 1) / Math.max(1, mx - 1) * 100).toFixed(1)}%`}>
      <div class="am-h"><span>At least</span><b>${Math.min(+min, mx)}</b><span>arrow${+min === 1 ? '' : 's'}</span><em>${nIn} of ${nAll} archers</em></div>
      <div class="am-tr"><input type="range" min="1" max=${mx} step="1" value=${Math.min(+min, mx)} aria-label="Minimum arrows per archer" onInput=${e => setMin(String(e.target.value))} /><i class="am-fill"></i></div>
      <div class="am-ms">${[['8', '8'], ['16', '16'], ['32', '32'], ['64', '64'], ['1', 'Any']].filter(([v]) => +v <= mx).map(([v, l]) => html`<button type="button" class=${cls(+min === +v && 'on')} onClick=${() => setMin(v)}>${l}</button>`)}</div></div>`}
    <${Sec} S=${S} ctx=${ctx} rctx=${rctx} full=${full} bow=${bow} min=${min} key=${sec + bk} /></div>`;
}

/* ---------- leaderboard with filters ---------- */
function Leaderboard({ S, rctx, bow, min }) {
  const [cat, setCat] = useState(''); const [teams, setTeams] = useState([]); const [stage, setStage] = useState(''); const [set, setSet] = useState(''); const [half, setHalf] = useState('');
  const f = it => (!stage || (stage === 'League' ? it.m.stage === 'League' : it.m.stage !== 'League')) && (!set || String(it.a.set) === set) && (!half || (half === 'f' ? it.pos <= 4 : it.pos >= 5));
  const rows = archers(S, f).filter(a => I.bowOf(a.ar.cat) === bow && catOk(a.ar.cat, cat) && (!teams.length || teams.includes(a.ar.team)) && a.n >= +min);
  // the best man and best woman of the chosen bow only (at least 16 arrows, or 8 when nobody has 16)
  const bestOf = c => { const all = archers(S, f).filter(a => a.ar.cat === c); let l = all.filter(a => a.n >= Math.max(16, +min)); if (!l.length) l = all.filter(a => a.n >= Math.max(8, +min)); return l.sort((x, y) => y.avg - x.avg)[0]; };
  const best = [bow[0] + 'W', bow[0] + 'M'].map(c => ({ c, a: bestOf(c) }));
  const [sort, setSort] = useState('avg'); const [open, setOpen] = useState(false); const [all, setAll] = useState(false);
  const nf = [stage, set, half, teams.length ? 't' : ''].filter(Boolean).length;
  const reset = () => { setStage(''); setSet(''); setHalf(''); setTeams([]); };
  const SORTS = [['avg', 'Average', r => r.avg, 0], ['tenRate', '10s', r => r.tenRate, 0], ['agi', 'AGI', r => r.agi, 0], ['at', 'Time', r => r.at, 1], ['n', 'Arrows', r => r.n, 0]];
  const [, , sv, asc] = SORTS.find(x => x[0] === sort);
  const ranked = rows.slice().sort((x, y) => { const a = sv(x), b = sv(y); if (a == null) return 1; if (b == null) return -1; return asc ? a - b : b - a; });
  const shown = all ? ranked : ranked.slice(0, 10);
  const lead = ranked.length ? sv(ranked[0]) : null;
  const val = r => sort === 'avg' ? f2(r.avg) : sort === 'tenRate' ? pct(r.tenRate) : sort === 'agi' ? (r.agi != null ? r.agi.toFixed(1) : '–') : sort === 'at' ? (r.at ? f1(r.at) + ' s' : '–') : r.n;
  const bar = r => { const v = sv(r); if (v == null || lead == null) return 0; if (asc) return Math.max(.08, lead / v); const lo = sort === 'avg' ? (bow === 'Recurve' ? 8 : 9) : sort === 'agi' ? 80 : 0; return Math.max(.08, (v - lo) / Math.max(1e-9, lead - lo)); };
  return html`
    <section class="panel lb-best"><h2>${bow === 'Recurve' ? 'Best recurvers' : 'Best compounders'}</h2>
      <div class="lbb">${best.map(({ c, a }) => html`<div class="lbb-c" style=${a ? `--tc:${tc(a.ar.team)}` : ""}>
        <span class="lbb-k">${c[1] === 'W' ? 'Women' : 'Men'}</span>
        ${a ? html`<a class="lbb-p" href=${'#/player/' + a.id}>
          <span class="lbb-av"><${Avatar} ar=${a.ar} size=${58} /></span>
          <b class="lbb-n">${a.ar.name}</b>
          <span class="lbb-t"><${Crest} code=${a.ar.team} size=${16} />${a.ar.team}</span>
          <span class="lbb-v">${f2(a.avg)}</span>
          <small class="lbb-s">${a.n} arrows · AGI ${a.agi != null ? a.agi.toFixed(1) : '–'}</small>
        </a>` : html`<p class="empty">No ${bow.toLowerCase()} ${c[1] === 'W' ? 'woman' : 'man'} has ${Math.max(8, +min)} arrows yet.</p>`}</div>`)}</div>
    </section>
    <${Panel} title=${bow + ' leaderboard'}>
      <div class="lb-top">
        <${Seg} small label="Division" value=${cat} onPick=${setCat} opts=${[['', 'All'], [bow[0] + 'M', 'Men'], [bow[0] + 'W', 'Women']]} />
        <button type="button" class=${cls('lb-fbtn', (open || nf) && 'on')} aria-expanded=${open} onClick=${() => setOpen(!open)}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3" /></svg>Filters${nf ? html`<i>${nf}</i>` : ''}</button>
      </div>
      ${open ? html`<div class="fbar lb-fbar">
        <${FGroup} label="Stage"><${Seg} small label="Stage" value=${stage} onPick=${setStage} opts=${[['', 'All'], ['League', 'League'], ['PO', 'Playoffs']]} /></${FGroup}>
        <${FGroup} label="Set"><${Seg} small label="Set" value=${set} onPick=${setSet} opts=${[['', 'All'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']]} /></${FGroup}>
        <${FGroup} label="Arrows of the set"><${Seg} small label="Arrows of the set" value=${half} onPick=${setHalf} opts=${[['', 'All 8'], ['f', 'First 4'], ['l', 'Last 4']]} /></${FGroup}>
        <div class="fg fg-wide"><span class="fg-l">Teams</span><${CrestPick} compact value=${teams} onChange=${setTeams} /></div>
        ${nf ? html`<button type="button" class="lb-reset" onClick=${reset}>Clear filters</button>` : ''}
      </div>` : ''}
      <div class="lb-sort" role="radiogroup" aria-label="Rank by">${SORTS.map(([k, l]) => html`<button type="button" role="radio" aria-checked=${sort === k} class=${cls(sort === k && 'on')} onClick=${() => setSort(k)}>${l === '10s' ? html`<i class="nc">10s</i>` : l}</button>`)}</div>
      ${ranked.length ? html`<ol class="lb-list">${shown.map((r, i) => html`<li><a href=${'#/player/' + r.id} style=${`--tc:${tc(r.ar.team)};--w:${bar(r).toFixed(3)}`} class=${cls(i < 3 && 'top')}>
        <span class="lb-r">${i + 1}</span>
        <${Avatar} ar=${r.ar} size=${36} />
        <span class="lb-nm"><b>${r.ar.name}</b><small><${Crest} code=${r.ar.team} size=${13} />${r.ar.team} · ${r.ar.cat} · ${r.n} arrows</small></span>
        <span class="lb-v">${val(r)}</span>
        <i class="lb-bar"></i>
      </a></li>`)}</ol>
      ${ranked.length > 10 ? html`<button type="button" class="lb-more" onClick=${() => setAll(!all)}>${all ? 'Show top 10' : `Show all ${ranked.length}`}</button>` : ''}` : html`<p class="empty">No archers match these filters.</p>`}
    </${Panel}>`;
}

/* ---------- positions ---------- */
function Positions({ S, rctx, bow, min }) {
  const rows = I.byPosition(rctx, 3);
  const [dir, setDir] = useState('up'); const [all, setAll] = useState(false);
  const hv = I.halves(rctx.filter(o => o.a.a), o => o.a.a, 4).filter(r => r.delta != null).sort((a, b) => dir === 'up' ? b.delta - a.delta : a.delta - b.delta);
  const th = I.halves(rctx, o => o.code, 4).filter(r => r.delta != null).sort((a, b) => b.delta - a.delta);
  const vals = [...hv, ...th].flatMap(r => [r.first.avg, r.last.avg]);
  const lo = vals.length ? Math.floor(Math.min(...vals) * 4) / 4 - 0.05 : 8, hi = 10;
  const x = v => (100 * (v - lo) / (hi - lo)).toFixed(1);
  const Dumb = ({ r }) => { const f = r.first.avg, l = r.last.avg, up = r.delta >= 0;
    return html`<span class="hv-tr"><i class="hv-ln" style=${`left:${Math.min(x(f), x(l))}%;width:${Math.abs(x(l) - x(f))}%`}></i><i class="hv-d f" style=${`left:${x(f)}%`}></i><i class=${'hv-d l ' + (up ? 'up' : 'dn')} style=${`left:${x(l)}%`}></i></span>`; };
  const Delta = ({ d }) => html`<b class=${'hv-dl ' + (d >= 0 ? 'up' : 'dn')}>${d >= 0 ? '+' : '−'}${f2(Math.abs(d))}</b>`;
  const shown = all ? hv : hv.slice(0, 8);
  return html`<${Panel} title=${'Best ' + bow.toLowerCase() + ' archer at each arrow'}>
      <ol class="bp">${rows.map(r => { const [w] = r.best; const ar = w && S.A(w.k);
        return html`<li class="bp-r" style=${ar ? `--tc:${tc(ar.team)}` : ''}>
          <span class="bp-n"><small>Arrow</small><b>${r.pos}</b></span>
          ${w ? html`<a class="bp-w" href=${'#/player/' + w.k}><${Avatar} ar=${ar} size=${38} /><span class="bp-wn"><b>${ar.name}</b><small><${Crest} code=${ar.team} size=${12} />${ar.team} · ${w.n} arrows</small></span><span class="bp-v">${f2(w.avg)}</span></a>` : html`<span class="bp-w empty">${+min > 1 ? `No archer with ${min}+ arrows has shot arrow ${r.pos} three times yet` : `Nobody has shot arrow ${r.pos} three times yet`}</span>`}
        </li>`; })}</ol>
    </${Panel}>
    <${Panel} title="First vs last arrow of the set">
      <div class="hv-top"><${Seg} small label="Order" value=${dir} onPick=${v => { setDir(v); setAll(false); }} opts=${[['up', 'Finish stronger'], ['dn', 'Start stronger']]} />
        <span class="hv-key"><i class="hv-d f"></i>First arrow<i class="hv-d l up"></i>Last arrow</span></div>
      ${hv.length ? html`<ol class="hv">${shown.map(r => { const ar = S.A(r.k);
        return html`<li><a href=${'#/player/' + r.k} style=${`--tc:${tc(ar.team)}`}><${Avatar} ar=${ar} size=${30} /><span class="hv-nm"><b>${ar.name.split(' ')[0]}</b><small>${f2(r.first.avg)} → ${f2(r.last.avg)}</small></span><${Dumb} r=${r} /><${Delta} d=${r.delta} /></a></li>`; })}</ol>
      ${hv.length > 8 ? html`<button type="button" class="lb-more" onClick=${() => setAll(!all)}>${all ? 'Show fewer' : `Show all ${hv.length}`}</button>` : ''}` : html`<p class="empty">${+min > 1 ? `No archer with ${min}+ arrows has 4 first and 4 last arrows yet.` : 'Nobody has 4 first and 4 last arrows of a set yet.'}</p>`}
    </${Panel}>
    <${Panel} title="Teams: first 4 vs last 4 arrows of the set">
      <span class="hv-key hv-key-t"><i class="hv-d f"></i>Arrows 1 to 4<i class="hv-d l up"></i>Arrows 5 to 8</span>
      <ol class="hv">${th.map(r => html`<li><span class="hv-row" style=${`--tc:${tc(r.k)}`}><${Crest} code=${r.k} size=${30} /><span class="hv-nm"><b>${r.k}</b><small>${f2(r.first.avg)} → ${f2(r.last.avg)}</small></span><${Dumb} r=${r} /><${Delta} d=${r.delta} /></span></li>`)}</ol>
    </${Panel}>`;
}

/* ---------- time ---------- */
/* shared bits for the redesigned topics: ranked archer rows, band bars, a dumbbell */
function RankRows({ S, rows, limit = 8 }) {
  const [all, setAll] = useState(false); if (!rows.length) return '';
  const shown = all ? rows : rows.slice(0, limit);
  return html`<ol class="lb-list">${shown.map((r, i) => { const ar = S.A(r.id);
    return html`<li><a href=${'#/player/' + r.id} style=${`--tc:${tc(ar.team)};--w:${Math.max(0.06, Math.min(1, r.w || 0)).toFixed(3)}`} class=${cls(i < 3 && 'top')}>
      <span class="lb-r">${i + 1}</span><${Avatar} ar=${ar} size=${36} />
      <span class="lb-nm"><b>${ar.name}</b><small><${Crest} code=${ar.team} size=${13} />${r.sub}</small></span>
      <span class="lb-v">${r.v}</span><i class="lb-bar"></i></a></li>`; })}</ol>
    ${rows.length > limit ? html`<button type="button" class="lb-more" onClick=${() => setAll(!all)}>${all ? 'Show fewer' : `Show all ${rows.length}`}</button>` : ''}`;
}
function BandBars({ rows, lo, hi, fmt, unit = '', n = 'arrows' }) {
  const ok = rows.filter(r => r.n); if (!ok.length) return html`<p class="empty">No timed arrows yet.</p>`;
  const big = Math.max(...ok.map(r => r.n)), fair = ok.filter(r => r.n >= Math.max(5, big * 0.1));
  const top = Math.max(...(fair.length ? fair : ok).map(r => r.avg));
  return html`<div class="bb">${rows.map(r => { const w = r.n ? Math.max(0.04, (r.avg - lo) / (hi - lo)) : 0;
    return html`<div class=${cls('bb-r', r.n && r.avg === top && (!fair.length || fair.includes(r)) && 'best')}><span class="bb-l">${r.label}</span>
      <span class="bb-t"><i style=${`width:${(Math.min(1, w) * 100).toFixed(1)}%`}></i></span>
      <span class="bb-v">${r.n ? fmt(r.avg) + unit : '–'}<small>${r.n} ${n}</small></span></div>`; })}</div>`;
}
const DUMB_LO = { Recurve: 7.5, Compound: 8.5 };

function Time({ S, ctx, rctx, full, bow }) {
  const tv = I.timeVsScore(ctx);
  const ideal = I.idealTime(rctx).sort((a, b) => b.best.avg - a.best.avg);
  const tt = I.teamTime(S, ctx);
  const cr = I.crunch(rctx.filter(o => o.a.a), o => o.a.a, 2).filter(r => r.rest.n).sort((a, b) => (b.avg - b.rest.avg) - (a.avg - a.rest.avg));
  const ttMin = tt.length ? Math.min(...tt.filter(r => r.at).map(r => r.at)) : 1;
  const lo = DUMB_LO[bow], x = v => (100 * (Math.max(lo, v) - lo) / (10 - lo)).toFixed(1);
  const [more, setMore] = useState(false);
  return html`
    <${Panel} title=${'Score vs time: ' + bow.toLowerCase() + ' archers'}>
      <div class="qd-big"><${Quadrant} ctx=${rctx} bow=${bow} /></div>
    </${Panel}>
    <${CatTime} S=${S} ctx=${rctx} bow=${bow} />
    ${!more ? html`<button class="more-an" onClick=${() => setMore(true)}>More time analytics<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg></button>` : html`<div class="more-in">
    <${Panel} title="Each archer's best time window">
      ${ideal.length ? html`<${IdealRows} S=${S} rows=${ideal} />` : html`<p class="empty">No archer has 4 arrows in one time window yet.</p>`}
    </${Panel}>
    <${Panel} title="Under 15 seconds left: crunch vs other arrows">
      ${cr.length ? html`<span class="hv-key hv-key-t"><i class="hv-d f"></i>Other arrows<i class="hv-d l up"></i>With ${I.CRUNCH} s or less left</span>
      <ol class="hv">${cr.slice(0, 10).map(r => { const ar = S.A(r.k), d = r.avg - r.rest.avg, f = r.rest.avg, l = r.avg;
        return html`<li><a href=${'#/player/' + r.k} style=${`--tc:${tc(ar.team)}`}><${Avatar} ar=${ar} size=${30} /><span class="hv-nm"><b>${ar.name.split(' ')[0]}</b><small>${r.n} crunch arrow${r.n === 1 ? '' : 's'}</small></span>
          <span class="hv-tr"><i class="hv-ln" style=${`left:${Math.min(x(f), x(l))}%;width:${Math.abs(x(l) - x(f))}%`}></i><i class="hv-d f" style=${`left:${x(f)}%`}></i><i class=${'hv-d l ' + (d >= 0 ? 'up' : 'dn')} style=${`left:${x(l)}%`}></i></span>
          <b class=${'hv-dl ' + (d >= 0 ? 'up' : 'dn')}>${d >= 0 ? '+' : '−'}${f2(Math.abs(d))}</b></a></li>`; })}</ol>` : html`<p class="empty">Nobody has shot two arrows with ${I.CRUNCH} s or less on the clock yet.</p>`}
    </${Panel}>
    <${Panel} title="Who manages time best">
      ${tt.length ? html`<ol class="tt">${tt.map((r, i) => html`<li style=${`--tc:${tc(r.t)};--w:${r.at ? (ttMin / r.at).toFixed(3) : 0}`}>
        <span class="lb-r">${i + 1}</span><${Crest} code=${r.t} size=${34} />
        <span class="tt-nm"><b>${S.T(r.t).name}</b><small>avg ${f2(r.avg)} · ${r.to} time-out${r.to === 1 ? '' : 's'}</small></span>
        <span class="lb-v">${r.at ? f1(r.at) + ' s' : '–'}</span><i class="lb-bar"></i></li>`)}</ol>` : html`<p class="empty">No team has clock readings yet.</p>`}
    </${Panel}>
    <${Panel} title="Time taken vs score">
      <${BandBars} rows=${tv} lo=${bow === 'Recurve' ? 8 : 9} hi=${10} fmt=${f2} />
    </${Panel}>
    <button class="more-an less" onClick=${() => setMore(false)}>Show less<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" /></svg></button></div>`}`;
}

/* each archer's best window, with a strip of all six windows */
function IdealRows({ S, rows }) {
  const [all, setAll] = useState(false); const shown = all ? rows : rows.slice(0, 8);
  return html`<ol class="it">${shown.map(r => { const ar = S.A(r.id); const has = new Set(r.windows.map(w => w.i));
    return html`<li><a href=${'#/player/' + r.id} style=${`--tc:${tc(ar.team)}`}><${Avatar} ar=${ar} size=${30} />
      <span class="hv-nm"><b>${ar.name.split(' ')[0]}</b><small>${r.best.label}</small></span>
      <span class="it-s">${I.TBUCKETS.map((_, i) => html`<i class=${cls(has.has(i) && 'has', r.best.i === i && 'on')}></i>`)}</span>
      <b class="it-v">${f2(r.best.avg)}</b></a></li>`; })}</ol>
    <div class="it-ax"><span><i>fast</i><i>slow</i></span></div>
    ${rows.length > 8 ? html`<button type="button" class="lb-more" onClick=${() => setAll(!all)}>${all ? 'Show fewer' : `Show all ${rows.length}`}</button>` : ''}`;
}

/* best man and best woman of the chosen bow in 2-second bands of time taken */
function CatTime({ S, ctx, bow }) {
  const rows = I.bestByCatTime(S, ctx);
  const cats = [bow[0] + 'M', bow[0] + 'W'];
  const cell = (r, c) => { const p = r.cats[c].best[0]; if (!p) return html`<span class="ct-c muted">–</span>`; const ar = S.A(p.k);
    return html`<a class="ct-c" href=${'#/player/' + p.k} style=${`--tc:${tc(ar.team)}`}><${Avatar} ar=${ar} size=${26} /><span><b>${ar.name.split(' ')[0]}</b><small>${f2(p.avg)}</small></span></a>`; };
  return html`<${Panel} title="Best at every speed">
    ${rows.length ? html`<div class="ct"><div class="ct-r ct-h"><span>Seconds</span><span>Men</span><span>Women</span></div>
      ${rows.map(r => html`<div class="ct-r"><span class="ct-l">${r.label.replace('under ', '<').replace(' s +', '+').replace(' s', '')}</span>${cats.map(c => cell(r, c))}</div>`)}</div>` : html`<p class="empty">No timed arrows yet.</p>`}
  </${Panel}>`;
}

/* ---------- pressure ---------- */
function Pressure({ S, ctx, rctx, bow }) {
  const bands = I.PBANDS.map(([a, b, l]) => Object.assign({ l }, summarize(ctx.filter(o => o.pi >= a && o.pi < b))));
  const arch = I.pressure(rctx.filter(o => o.a.a), o => o.a.a).filter(r => r.lift != null).sort((a, b) => b.lift - a.lift);
  const crucialT = I.groupBy(ctx.filter(I.isCrucial), o => o.code, 1).sort((a, b) => b.avg - a.avg);
  const crucialA = I.groupBy(rctx.filter(o => o.a.a && I.isCrucial(o)), o => o.a.a, 3).sort((a, b) => b.avg - a.avg);
  const lo = bow === 'Recurve' ? 8 : 9;
  return html`
    <${Panel} title="Score as the pressure rises">
      <${HeatCols} bands=${bands} lo=${lo - 0.5} hi=${10} />
    </${Panel}>
    <${Panel} title="Who rises under pressure">
      ${arch.length ? html`<${Dumbbells} S=${S} lo=${DUMB_LO[bow]} keyA="Low pressure" keyB="High pressure"
        rows=${arch.map(r => ({ k: r.k, a: r.lo.avg, b: r.hi.avg, sub: `${r.hi.n} high · ${r.lo.n} low` }))} />` : html`<p class="empty">Nobody has shot enough arrows at both low and high pressure yet.</p>`}
    </${Panel}>
    <${Panel} title="Crucial arrows: best teams">
      ${crucialT.length ? html`<${TeamRows} S=${S} rows=${crucialT.map(r => ({ t: r.k, v: f2(r.avg), w: Math.max(0, (r.avg - (lo - 1)) / (10 - (lo - 1))), sub: `${r.n} crucial arrows` }))} />` : html`<p class="empty">No team has shot the last two arrows of a close set yet.</p>`}
    </${Panel}>
    <${Panel} title="Crucial arrows: best archers">
      ${crucialA.length ? html`<${RankRows} S=${S} rows=${crucialA.map(r => ({ id: r.k, v: f2(r.avg), w: Math.max(0, (r.avg - (lo - 1)) / (10 - (lo - 1))), sub: `${r.n} crucial arrows` }))} />` : html`<p class="empty">No archer has shot 3 arrows at the end of a close set yet.</p>`}
    </${Panel}>`;
}

/* three heat columns: calm, building, hot */
function HeatCols({ bands, lo, hi }) {
  const ok = bands.filter(b => b.n); if (!ok.length) return html`<p class="empty">No arrows with a pressure reading yet.</p>`;
  const top = Math.max(...ok.map(b => b.avg));
  return html`<div class="hc">${bands.map((b, i) => { const h = b.n ? Math.max(0.06, Math.min(1, (b.avg - lo) / (hi - lo))) : 0;
    return html`<div class=${cls('hc-c', 'h' + i, b.n && b.avg === top && 'best')}>
      <b class="hc-v">${b.n ? f2(b.avg) : '–'}</b>
      <span class="hc-t"><i style=${`height:${(h * 100).toFixed(1)}%`}></i></span>
      <span class="hc-l"><${Flame} n=${i + 1} />${b.l}</span><small>${b.n} arrows</small></div>`; })}</div>`;
}
const Flame = ({ n }) => html`<svg class="hc-f" viewBox="0 0 ${n * 9} 12" width=${n * 9} height="12" aria-hidden="true">${Array.from({ length: n }, (_, i) => html`<path transform=${`translate(${i * 9} 0)`} d="M4 11c-2 0-3.2-1.4-3.2-3.1 0-2 1.6-2.9 2-5.4 1.4 1 2.3 2.3 2.3 3.4.5-.4.8-1 .9-1.7 1 .9 1.8 2.2 1.8 3.7C7.8 9.6 6.1 11 4 11z" />`)}</svg>`;

/* generic dumbbells: hollow dot = a, filled dot = b */
function Dumbbells({ S, rows, lo, keyA, keyB, limit = 10 }) {
  const [all, setAll] = useState(false); const shown = all ? rows : rows.slice(0, limit);
  const x = v => (100 * (Math.max(lo, Math.min(10, v)) - lo) / (10 - lo)).toFixed(1);
  return html`<span class="hv-key hv-key-t"><i class="hv-d f"></i>${keyA}<i class="hv-d l up"></i>${keyB}</span>
    <ol class="hv">${shown.map(r => { const ar = S.A(r.k), d = r.b - r.a;
      return html`<li><a href=${'#/player/' + r.k} style=${`--tc:${tc(ar.team)}`}><${Avatar} ar=${ar} size=${30} /><span class="hv-nm"><b>${ar.name.split(' ')[0]}</b><small>${r.sub}</small></span>
        <span class="hv-tr"><i class="hv-ln" style=${`left:${Math.min(x(r.a), x(r.b))}%;width:${Math.abs(x(r.b) - x(r.a))}%`}></i><i class="hv-d f" style=${`left:${x(r.a)}%`}></i><i class=${'hv-d l ' + (d >= 0 ? 'up' : 'dn')} style=${`left:${x(r.b)}%`}></i></span>
        <b class=${'hv-dl ' + (d >= 0 ? 'up' : 'dn')}>${d >= 0 ? '+' : '−'}${f2(Math.abs(d))}</b></a></li>`; })}</ol>
    ${rows.length > limit ? html`<button type="button" class="lb-more" onClick=${() => setAll(!all)}>${all ? 'Show fewer' : `Show all ${rows.length}`}</button>` : ''}`;
}

/* generic team rows with a bar behind */
function TeamRows({ S, rows }) {
  return html`<ol class="tt">${rows.map((r, i) => html`<li style=${`--tc:${tc(r.t)};--w:${Math.max(0.04, Math.min(1, r.w || 0)).toFixed(3)}`}>
    <span class="lb-r">${i + 1}</span><${Crest} code=${r.t} size=${34} />
    <span class="tt-nm"><b>${S.T(r.t).name}</b><small>${r.sub}</small></span>
    <span class="lb-v">${r.v}</span><i class="lb-bar"></i></li>`)}</ol>`;
}

/* ---------- comebacks & shoot-offs ---------- */
function Comebacks({ S }) {
  const cb = I.comebacks(S).sort((a, b) => (b.won4 + b.won6 + b.matchWon) - (a.won4 + a.won6 + a.matchWon)); const so = I.shootOffs(S);
  const soA = so.archers.filter(r => r.n);
  return html`
    <${Panel} title="What set score wins a set?"><${SetScoreChance} S=${S} /></${Panel}>
    <${Panel} title="Comeback kings"><${Comeback} S=${S} rows=${cb} /></${Panel}>
    <${Panel} title="Shoot-offs"><${ShootOffs} S=${S} so=${so} /></${Panel}>
    <${Panel} title="Shoot-off archers">
      ${soA.length ? html`<${RankRows} S=${S} rows=${soA.map(r => ({ id: r.id, v: `${r.hits}/${r.n}`, w: r.hits / r.n, sub: `${r.n} shoot-off arrow${r.n === 1 ? '' : 's'}` }))} />` : html`<p class="empty">No shoot-off arrow has a recorded archer yet.</p>`}
    </${Panel}>`;
}
const CBK = [['4', 'After 4 arrows', 'won4', 'behind4', 'sets'], ['6', 'After 6 arrows', 'won6', 'behind6', 'sets'], ['m', 'In the match', 'matchWon', 'matchBehind', 'matches']];
function Comeback({ S, rows }) {
  const [k, setK] = useState('4'); const [, , w, b, unit] = CBK.find(x => x[0] === k);
  const l = rows.filter(r => r[b]).map(r => ({ t: r.t, won: r[w], of: r[b], p: r[w] / r[b] })).sort((x, y) => y.p - x.p || y.won - x.won);
  const top = l[0];
  return html`<div class="cb2-seg"><${Seg} small label="When behind" value=${k} onPick=${setK} opts=${CBK.map(x => [x[0], x[1]])} /></div>
    ${!l.length ? html`<p class="empty">No team has been behind ${k === 'm' ? 'in a match' : `after ${k} arrows of a set`} yet.</p>` : html`
    <a class="cb2-hero" href=${'#/team/' + top.t} style=${`--tc:${tc(top.t)}`}><${Crest} code=${top.t} size=${54} />
      <span class="cb2-hn"><small>Comeback kings</small><b>${S.T(top.t).name}</b><span>turned ${top.won} of ${top.of} ${unit} around</span></span>
      <span class="cb2-hp">${Math.round(100 * top.p)}<small>%</small></span></a>
    <ol class="cb2">${l.slice(1).map((r, i) => html`<li style=${`--tc:${tc(r.t)}`}><span class="lb-r">${i + 2}</span><${Crest} code=${r.t} size=${30} />
      <span class="cb2-m"><b>${S.T(r.t).name}</b><span class="cb2-p">${Array.from({ length: r.of }, (_, j) => html`<i class=${j < r.won ? 'w' : ''}></i>`)}</span></span>
      <span class="cb2-v"><b>${Math.round(100 * r.p)}%</b><small>${r.won} of ${r.of}</small></span></li>`)}</ol>
    <span class="hv-key hv-key-t cb2-k"><i class="cb2-d w"></i>turned around<i class="cb2-d"></i>still lost</span>`}`;
}
function ShootOffs({ S, so }) {
  const ms = S.matches.filter(m => m.so).sort((a, b) => b.no - a.no);
  if (!ms.length) return html`<p class="empty">No match has needed a shoot-off yet.</p>`;
  const rec = so.teams.slice().sort((a, b) => b.won - a.won || (a.so - a.won) - (b.so - b.won));
  return html`<div class="so2-rec">${rec.map(r => html`<span style=${`--tc:${tc(r.t)}`}><${Crest} code=${r.t} size=${24} /><b>${r.won}–${r.so - r.won}</b></span>`)}</div>
    <div class="so2">${ms.map(m => { const side = k => { const t = m.teams[k], won = m.win === t, ar = m.soArrows.filter(a => a.t === k);
        return html`<span class=${'so2-s' + (won ? ' won' : '')} style=${`--tc:${tc(t)}`}><${Crest} code=${t} size=${36} /><b>${t}</b>
          <span class="so2-a">${ar.length ? ar.map(a => html`<i class=${a.h ? 'h' : ''}></i>`) : html`<small>–</small>`}</span>${won ? html`<em>Won</em>` : ''}</span>`; };
      return html`<a class="so2-m" href=${'#/match/' + m.key}><small class="so2-st">${m.stage === 'League' ? dayName(m.d) : m.stage}</small>
        <span class="so2-row">${side('A')}<span class="so2-vs">SO</span>${side('B')}</span></a>`; })}</div>`;
}

/* ---------- team strategy ---------- */
function Strategy({ S, ctx, rctx, full, bow, min }) {
  const pr = I.predictability(S, full).filter(r => r.n && r.sd != null); const subs = I.substitutes(S, rctx);
  const lo = pr.length ? Math.floor(Math.min(...pr.map(r => r.avg - r.sd)) / 2) * 2 : 60, hi = pr.length ? Math.ceil(Math.max(...pr.map(r => r.avg + r.sd)) / 2) * 2 : 80;
  const x = v => (100 * (v - lo) / Math.max(1, hi - lo)).toFixed(1);
  const sl = bow === 'Recurve' ? 8 : 9;
  return html`
    <${Panel} title="How teams rotate their archers">
      <${Rotations} S=${S} />
    </${Panel}>
    <${Panel} title=${'Squad depth: ' + bow.toLowerCase()}>
      <${SquadDepth} bow=${bow} min=${min} />
    </${Panel}>
    <${Panel} title="Steadiest teams: set totals">
      ${pr.length ? html`<span class="hv-key hv-key-t"><i class="sp-k"></i>Usual range<i class="hv-d l up"></i>Average set</span>
        <ol class="sp">${pr.map((r, i) => html`<li style=${`--tc:${tc(r.t)}`}><span class="lb-r">${i + 1}</span><${Crest} code=${r.t} size=${28} />
          <span class="sp-tr"><i class="sp-band" style=${`left:${x(r.avg - r.sd)}%;width:${(x(r.avg + r.sd) - x(r.avg - r.sd)).toFixed(1)}%`}></i><i class="sp-dot" style=${`left:${x(r.avg)}%`}></i></span>
          <span class="sp-v"><b>±${f1(r.sd)}</b><small>avg ${f1(r.avg)}</small></span></li>`)}</ol>
        <div class="sp-ax"><span>${lo}</span><span>set total</span><span>${hi}</span></div>` : html`<p class="empty">No team has played enough full sets yet.</p>`}
    </${Panel}>
    <${Panel} title=${'Best ' + bow.toLowerCase() + ' substitutes'}>
      ${subs.length ? html`<${RankRows} S=${S} rows=${subs.map(r => ({ id: r.k, v: f2(r.avg), w: Math.max(0, (r.avg - (sl - 1)) / (10 - (sl - 1))), sub: `came on ${r.apps}× · ${r.n} arrows` }))} />` : html`<p class="empty">No ${bow.toLowerCase()} archer has come off the bench yet.</p>`}
    </${Panel}>`;
}

/* ---------- events and days ---------- */
function Events({ S, ctx }) {
  const days = I.byDay(S, ctx);
  const stage = I.groupBy(ctx, o => (o.m.stage === 'League' ? 'League' : 'Playoffs'), 1);
  return html`
    <${Panel} title="Day by day" sub="Arrow average per match day, how much of each day is recorded, and the average wind at match start times (modelled for the venue).">
      <${Columns} data=${days.map(d => ({ x: +d.d === 11 ? 'F' : 'D' + d.d, y: d.n ? d.avg : null, n: d.n }))} yMin=${8} yMax=${10} fmt=${f2} xLabel="Match day" tip=${d => html`<b>${d.x}</b><span>${f2(d.y)} from ${d.n}</span>`} />
      <div class="tbl"><table><thead><tr><th>Day</th><th class="n">Matches</th><th class="n">Recorded</th><th class="n">Arrows</th><th class="n">Avg</th><th class="n">Avg time</th><th>Wind</th></tr></thead><tbody>
      ${days.map(d => html`<tr><td>${dayName(d.d)}</td><td class="n">${d.matches.length}</td><td class="n">${d.rec}</td><td class="n">${d.n}</td><td class="n">${f2(d.avg)}</td><td class="n">${d.at ? f1(d.at) + ' s' : '–'}</td><td>${dayWind(d.matches)}</td></tr>`)}</tbody></table></div>
    </${Panel}>
    <${WindScores} ctx=${ctx} S=${S} />
    <${Panel} title="League vs playoffs">
      <div class="kv">${stage.map(s => html`<span>${s.k}</span><b>${f2(s.avg)} <small class="muted">${s.n} arrows · ${pct(s.tenRate)} 10s</small></b>`)}</div>
    </${Panel}>`;
}
