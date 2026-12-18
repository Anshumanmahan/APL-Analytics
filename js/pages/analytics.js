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
function Time({ S, ctx, rctx, full, bow }) {
  const tv = I.timeVsScore(ctx);
  const ideal = I.idealTime(rctx);
  const eff = I.efficiency(rctx.filter(o => o.a.a), o => o.a.a, 16);
  const win = I.bestInWindow(rctx);
  const tt = I.teamTime(S, ctx);
  const l2 = I.lastTwo(ctx);
  return html`
    <${Panel} title=${'Score vs time: ' + bow.toLowerCase() + ' archers'} sub="Each photo is an archer: how long they take per arrow against what they score. Quick and accurate archers sit top left.">
      <${Quadrant} ctx=${rctx} bow=${bow} />
    </${Panel}>
    <div class="grid2">
      <${Panel} title="Time taken vs score" sub="Every recorded arrow with a clean clock reading, by seconds taken.">
        <${Columns} data=${tv.map(r => ({ x: r.label, y: r.avg, n: r.n }))} yMin=${8} yMax=${10} fmt=${f2} xLabel="Seconds taken" tip=${d => html`<b>${d.x}</b><span>${f2(d.y)} from ${d.n}</span>`} />
      </${Panel}>
      <${Panel} title="Last 2 arrows: time left vs result" sub="Clock left when the 7th arrow was shot, against the total of the last two (only sets where both were shot with this bow).">
        <${Columns} data=${l2.map(r => ({ x: r.label, y: r.avg, n: r.n }))} yMin=${16} yMax=${20} fmt=${f1} xLabel="Seconds left for the last two" tip=${d => html`<b>${d.x}</b><span>${f1(d.y)} from ${d.n} pairs</span>`} />
      </${Panel}>
    </div>
    <${Panel} title="Who manages time best" sub=${`Per team, ${bow.toLowerCase()} arrows only: average seconds per arrow, time-outs, and scoring with ${I.CRUNCH} s or less left on the clock.`}>
      <${Table} sort="at" dir=${1} rows=${tt} empty="No team has clock readings yet." cols=${[
        ['t', 'Team', r => html`<${Team} code=${r.t} full />`], ['at', 'Avg time', r => f1(r.at) + ' s', { num: 1 }], ['avg', 'Average', r => f2(r.avg), { num: 1 }],
        ['crunchN', 'Crunch arrows', null, { num: 1, sm: 0 }], ['crunchAvg', 'Crunch avg', r => f2(r.crunchAvg), { num: 1 }], ['to', 'Time-outs', null, { num: 1, sm: 0 }]]} />
    </${Panel}>
    <div class="grid2">
      <${Panel} title="Most efficient: less time, more score" sub="Points per second of clock used. At least 16 timed arrows.">
        <${Table} sort="pps" rows=${eff} limit=${10} empty="No archer has 16 timed arrows yet." cols=${[['k', 'Archer', r => html`<${Arch} id=${r.k} />`], ['pps', 'Pts / s', r => f2(r.pps), { num: 1 }], ['avg', 'Avg', r => f2(r.avg), { num: 1 }], ['at', 'Time', r => f1(r.at) + ' s', { num: 1 }]]} />
      </${Panel}>
      <${Panel} title="Ideal time for each archer" sub="The time window where each archer has scored best (at least 4 arrows in it).">
        <${Table} sort="bavg" empty="No archer has enough timed arrows to find a best window yet." rows=${ideal.map(r => Object.assign(r, { bavg: r.best.avg }))} limit=${10} cols=${[['id', 'Archer', r => html`<${Arch} id=${r.id} />`], ['w', 'Best window', r => r.best.label, { sort: r => r.best.i }], ['bavg', 'Avg there', r => f2(r.best.avg), { num: 1 }], ['avg', 'Overall', r => f2(r.avg), { num: 1 }]]} />
      </${Panel}>
    </div>
    <${CatTime} S=${S} full=${full} bow=${bow} />
    <${Panel} title="Best player in each time window">
      <div class="tbl"><table><thead><tr><th>Seconds taken</th><th>1st</th><th>2nd</th><th>3rd</th></tr></thead><tbody>${win.map(w => html`<tr><td>${w.label}</td>${[0, 1, 2].map(i => html`<td>${w.best[i] ? html`<${Pick} id=${w.best[i].k} v=${f2(w.best[i].avg)} n=${w.best[i].n} />` : '–'}</td>`)}</tr>`)}</tbody></table></div>
    </${Panel}>
    <${Panel} title="Time crunch vs shot made" sub=${`Archers with ${I.CRUNCH} s or less left when they shot, against their other arrows.`}>
      <${Table} sort="n" empty=${`Nobody has shot two arrows with ${I.CRUNCH} s or less on the clock yet.`} rows=${I.crunch(rctx.filter(o => o.a.a), o => o.a.a, 2)} limit=${12} cols=${[['k', 'Archer', r => html`<${Arch} id=${r.k} />`], ['n', 'Crunch arrows', null, { num: 1 }], ['avg', 'Crunch avg', r => f2(r.avg), { num: 1 }], ['r', 'Other arrows', r => f2(r.rest.avg), { num: 1, sort: r => r.rest.avg }]]} />
    </${Panel}>`;
}

/* best archer in each of the four categories, in 2-second bands of time taken */
function CatTime({ S, full, bow }) {
  const [cat, setCat] = useState('');
  const rows = I.bestByCatTime(S, full);
  // the bow picked at the top goes first; each category is ranked only within itself
  const order = bow === 'Compound' ? ['CM', 'CW', 'RM', 'RW'] : ['RM', 'RW', 'CM', 'CW'];
  const cell = (r, c, i) => { const p = r.cats[c].best[i]; return p ? html`<${Pick} id=${p.k} v=${f2(p.avg)} n=${p.n} />` : html`<span class="muted">–</span>`; };
  return html`<${Panel} title="Best archer in each category, by time taken" sub="Seconds an archer took for the arrow, in 2-second bands. Each category is ranked only against itself (at least 3 arrows in the band). Tap a category for its top three.">
    <div class="fbar"><${FGroup} label="Category"><${Seg} small label="Category" value=${cat} onPick=${setCat} opts=${[['', 'All four'], ...order.map(c => [c, CATS[c]])]} /></${FGroup}></div>
    ${rows.length ? html`<div class="tbl cattime"><table><thead><tr><th>Seconds taken</th>${cat ? ['1st', '2nd', '3rd'].map(l => html`<th>${l}</th>`) : order.map(c => html`<th>${CATS[c]}</th>`)}</tr></thead><tbody>
      ${rows.map(r => html`<tr><td>${r.label}</td>${cat ? [0, 1, 2].map(i => html`<td>${cell(r, cat, i)}</td>`) : order.map(c => html`<td>${cell(r, c, 0)}</td>`)}</tr>`)}</tbody></table></div>` : html`<p class="empty">No timed arrows yet.</p>`}
  </${Panel}>`;
}

/* ---------- pressure ---------- */
function Pressure({ S, ctx, rctx }) {
  const bands = I.PBANDS.map(([a, b, l]) => Object.assign({ l }, summarize(ctx.filter(o => o.pi >= a && o.pi < b))));
  const arch = I.pressure(rctx.filter(o => o.a.a), o => o.a.a).filter(r => r.lift != null);
  const crucialT = I.groupBy(ctx.filter(I.isCrucial), o => o.code, 1).sort((a, b) => b.avg - a.avg);
  const crucialA = I.groupBy(rctx.filter(o => o.a.a && I.isCrucial(o)), o => o.a.a, 3).sort((a, b) => b.avg - a.avg);
  return html`
    <${Panel} title="Pressure index" sub="Every set arrow gets a score from 0 to 100: 35% time left per remaining arrow, 40% how close the set is (weighted to later arrows), 25% what the match is worth (set points already on the board). A first rough formula, easy to tune.">
      <${Columns} data=${bands.map(b => ({ x: b.l, y: b.avg, n: b.n }))} yMin=${8} yMax=${10} fmt=${f2} xLabel="Pressure band" tip=${d => html`<b>${d.x}</b><span>${f2(d.y)} from ${d.n}</span>`} />
    </${Panel}>
    <div class="grid2">
      <${Panel} title="Crucial arrow: best team" sub="Last two arrows of a set while it is within 3 points.">
        <${Bars} rows=${crucialT.map(r => ({ label: S.T(r.k).name, swatch: tc(r.k), color: tc(r.k), value: r.avg, sub: ` · ${r.n}` }))} min=${7} max=${10} fmt=${f2} />
      </${Panel}>
      <${Panel} title="Crucial arrow: best archers">
        <${Table} sort="avg" rows=${crucialA} limit=${10} empty="No archer has shot 3 crucial arrows yet." cols=${[['k', 'Archer', r => html`<${Arch} id=${r.k} />`], ['avg', 'Avg', r => f2(r.avg), { num: 1 }], ['n', 'Arrows', null, { num: 1 }]]} />
      </${Panel}>
    </div>
    <${Panel} title="Who rises under pressure" sub="Average on high-pressure arrows (55+) minus low-pressure arrows (under 35).">
      <${Table} sort="lift" rows=${arch} limit=${15} empty="No archer has arrows at both low and high pressure yet." cols=${[['k', 'Archer', r => html`<${Arch} id=${r.k} />`], ['hi', 'High', r => html`${f2(r.hi.avg)} <small class="muted">${r.hi.n}</small>`, { num: 1, sort: r => r.hi.avg }], ['lo', 'Low', r => html`${f2(r.lo.avg)} <small class="muted">${r.lo.n}</small>`, { num: 1, sort: r => r.lo.avg }], ['lift', 'Lift', r => html`<b class=${r.lift >= 0 ? 'pos' : 'neg'}>${r.lift >= 0 ? '+' : ''}${f2(r.lift)}</b>`, { num: 1 }]]} />
    </${Panel}>
    <${Panel} title="Close 9s" sub="Nines that landed within a whisker of the 10 line.">
      <${Table} sort="close" rows=${I.close9s(rctx)} limit=${10} empty="No close 9s recorded yet." cols=${[['id', 'Archer', r => html`<${Arch} id=${r.id} />`], ['close', 'Close 9s', null, { num: 1 }], ['nines', 'All 9s', null, { num: 1 }], ['share', 'Share', r => pct(r.share), { num: 1 }]]} />
    </${Panel}>`;
}

/* ---------- comebacks & shoot-offs ---------- */
function Comebacks({ S }) {
  const cb = I.comebacks(S); const so = I.shootOffs(S);
  return html`
    <${Panel} title="What set score wins a set?" sub="Each row is a set score. The bar shows how likely a set with that score is to be won."><${SetScoreChance} S=${S} /></${Panel}>
    <${Panel} title="Sets won from behind" sub="Set-level, so both bows together by format. Sets a team won after trailing at the halfway point (4 arrows each) or after 6 arrows, and matches won after being behind on set points.">
      <${Table} sort="won4" rows=${cb} empty="No team has trailed in a set yet." cols=${[['t', 'Team', r => html`<${Team} code=${r.t} full />`], ['won4', 'Won from behind at 4', r => `${r.won4} of ${r.behind4}`, { num: 1 }], ['won6', 'Won from behind at 6', r => `${r.won6} of ${r.behind6}`, { num: 1 }], ['matchWon', 'Matches won from behind', r => `${r.matchWon} of ${r.matchBehind}`, { num: 1 }]]} />
    </${Panel}>
    <div class="grid2">
      <${Panel} title="Shoot-offs by team" sub=${`${so.total} matches went to a shoot-off.`}>
        <${Table} sort="so" rows=${so.teams} empty="No shoot-offs yet." cols=${[['t', 'Team', r => html`<${Team} code=${r.t} full />`], ['so', 'Shoot-offs', null, { num: 1 }], ['won', 'Won', null, { num: 1 }], ['hr', 'Hit rate', r => (r.arrows ? pct(r.hits / r.arrows) : '–'), { num: 1, sort: r => (r.arrows ? r.hits / r.arrows : null) }]]} />
      </${Panel}>
      <${Panel} title="Shoot-off archers" sub="Recorded shoot-off arrows only.">
        <${Table} sort="hits" rows=${so.archers} empty="No shoot-off arrows yet." cols=${[['id', 'Archer', r => html`<${Arch} id=${r.id} />`], ['hits', 'Hits', null, { num: 1 }], ['n', 'Arrows', null, { num: 1 }]]} />
      </${Panel}>
    </div>`;
}

/* ---------- team strategy ---------- */
function Strategy({ S, ctx, rctx, full, bow }) {
  const pr = I.predictability(S, full); const subs = I.substitutes(S, rctx);
  return html`
    <${Panel} title="How teams rotate their archers" sub="Every set, each team's four archers (recurve man, recurve woman, compound man, compound woman) shoot two arrows each. This is the order they choose across the 8 arrows. Recorded matches only.">
      <${Rotations} S=${S} />
    </${Panel}>
    <${Panel} title=${'Squad depth: ' + bow.toLowerCase()} sub="How close each team's archers are inside a category, so a coach can rotate the bench without losing points. Every dot is an archer at their arrow average; compare lanes across teams. Switch bow at the top.">
      <${SquadDepth} bow=${bow} />
    </${Panel}>
    <${Panel} title="How predictable is each team?" sub="Set totals always combine both bows (every set has two recurve and two compound archers). Spread of set totals (lower is steadier), and how close a set total lands to what the four archers' season averages predict.">
      <${Table} sort="sd" dir=${1} rows=${pr} empty="No team has played enough sets yet." cols=${[['t', 'Team', r => html`<${Team} code=${r.t} full />`], ['n', 'Sets', null, { num: 1 }], ['avg', 'Avg set', r => f1(r.avg), { num: 1 }], ['sd', 'Spread (±)', r => f1(r.sd), { num: 1 }], ['mae', 'Prediction miss', r => (r.mae != null ? '±' + f1(r.mae) : '–'), { num: 1 }], ['en', 'Sets predicted', null, { num: 1 }]]} />
    </${Panel}>
    <${Panel} title=${'Best ' + bow.toLowerCase() + ' substitute'} sub="Archers who were not in the first-set line-up but came in later in the match.">
      <${Table} sort="avg" rows=${subs} empty="No substitute has come on yet." cols=${[['k', 'Archer', r => html`<${Arch} id=${r.k} />`], ['apps', 'Times subbed in', null, { num: 1 }], ['n', 'Arrows', null, { num: 1 }], ['avg', 'Average', r => f2(r.avg), { num: 1 }]]} empty="No substitutions in the recorded matches yet." />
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
