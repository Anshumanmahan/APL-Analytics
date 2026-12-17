/* Players: everyone in the league, and a page per archer with position, timing and pressure numbers. */
import { html, useState } from '../../vendor/preact-htm.js';
import { archers, label, sideOf } from '../lib/season.js';
import { CATS, CAT_ORDER } from '../lib/rules.js';
import { app, f1, f2, pct, tc, Tiles, chipStyle, matchTitle, Team } from '../lib/ui.js';
import { Avatar } from '../lib/media.js';
import { Columns, Face } from '../lib/charts.js';
import { ScoreMix } from '../lib/scoremix.js';
import { Panel, Table, Seg, CrestPick } from './common.js';
import { context, TBUCKETS, bucketOf, mean, CRUNCH, CLOSE9, radius, bowOf } from '../lib/insights.js';
import { summarize } from '../lib/season.js';
import { awards, awardDays, AwardMark, AwardRibbon, Star, pots, PotsMark, PotsBadge, Trophy } from '../lib/aotd.js';

/* Filters without dropdowns: a bow switch, a division switch and a strip of team crests (tap to pick, tap again to drop).
   Recurve and compound stay in separate sections whatever is picked. */
const potsOfOne = (S, id) => { const b = PotsBadge({ S, id }); return b.length ? html`<div class="pots-rib">${b}</div>` : ''; };
const BOW_SEG = [['', 'All bows'], ['R', 'Recurve'], ['C', 'Compound']];
const DIV_SEG = [['', 'Everyone'], ['M', 'Men'], ['W', 'Women']];
/* filter cards with little drawn icons: a recurve, a compound, a target, archers. Picking one plays a short animation. */
const ICON = {
  all: html`<g class="ic-tg"><circle cx="24" cy="24" r="17" /><circle cx="24" cy="24" r="11" /><circle cx="24" cy="24" r="5" class="ic-fill" /></g><g class="ic-arr"><path d="M2 24h20" /><path d="M18 20l4 4-4 4" /><path d="M2 21l3 3-3 3" /></g>`,
  R: html`<path class="ic-limb" d="M27 5c-4 1-5 3-3 4 5 4 7 9 7 15s-2 11-7 15c-2 1-1 3 3 4" /><rect x="29" y="20" width="4" height="8" rx="1.5" class="ic-fill" /><path class="ic-str" d="M24.5 8.5L24.5 24L24.5 39.5" /><g class="ic-arr"><path d="M4 24h30" /><path d="M30 20.5l4.5 3.5-4.5 3.5" /><path d="M4 21l3 3-3 3" /></g>`,
  C: html`<path class="ic-limb" d="M30 12l-2-5M30 36l-2 5" /><path class="ic-limb" d="M30 12c2 4 3 8 3 12s-1 8-3 12" /><circle cx="27.5" cy="7" r="2.6" /><circle cx="27.5" cy="41" r="2.6" /><rect x="31" y="20" width="4" height="8" rx="1.5" class="ic-fill" /><path class="ic-cab" d="M27 9.5L27 38.5" /><path class="ic-str" d="M25 7L25 24L25 41" /><g class="ic-arr"><path d="M4 24h32" /><path d="M32 20.5l4.5 3.5-4.5 3.5" /><path d="M4 21l3 3-3 3" /></g>`,
  every: html`<g class="ic-pp"><circle cx="19" cy="27" r="9" /><path d="M25.5 20.5L35 11M28 11h7v7" /><circle cx="29" cy="21" r="9" /><path d="M29 30v11M24.5 36h9" /></g>`,
  M: html`<g class="ic-pp"><circle cx="20" cy="28" r="11" /><path d="M28 20L39 9M30 9h9v9" /></g>`,
  W: html`<g class="ic-pp"><circle cx="24" cy="18" r="11" /><path d="M24 29v13M18 36h12" /></g>`,
};
const Picks = ({ opts, value, onPick }) => html`<div class="pk" role="radiogroup" style=${`--n:${opts.length}`}>
  ${opts.map(([v, l, c, ic]) => html`<button type="button" role="radio" aria-checked=${value === v} class=${'pk-c' + (value === v ? ' on' : '')} style=${`--pc:${c}`} onClick=${() => onPick(v)}>
    <svg viewBox="0 0 48 48" aria-hidden="true" key=${value === v ? 'on' : 'off'}>${ICON[ic]}</svg><span>${l}</span></button>`)}</div>`;
export function Players() {
  const S = app.S; const [q, setQ] = useState(''); const [bow, setBow] = useState(''); const [div, setDiv] = useState(''); const [teams, setTeams] = useState([]);
  const stats = Object.fromEntries(archers(S).map(a => [a.id, a]));
  const all = S.roster.teams.flatMap(t => t.archers.map(a => S.A(a.id)));
  const ok = a => (!bow || (a.cat || '')[0] === bow) && (!div || (a.cat || '')[1] === div) && (!teams.length || teams.includes(a.team)) && (!q || a.name.toLowerCase().includes(q.toLowerCase()));
  const list = all.filter(ok);
  const aw = {}; awards(S).forEach(w => { aw[w.id] = (aw[w.id] || 0) + 1; });
  const pw = new Set(pots(S).map(w => w.id));
  const any = q || bow || div || teams.length;
  return html`<div class="page"><div class="cmp-head"><h1 class="pt">Players</h1><a class="cmp-cta" href="#/compare/player"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h11l-3-3M17 16H6l3 3" /></svg>Compare players</a></div>
    <div class="pf2">
      <input class="search pf2-q" type="search" placeholder="Search archers by name" value=${q} onInput=${e => setQ(e.target.value)} />
      <div class="pf2-g"><span class="pf2-l">Bow</span><${Picks} opts=${[['', 'All bows', 'var(--gold)', 'all'], ['R', 'Recurve', '#3d7ff0', 'R'], ['C', 'Compound', '#f08c2e', 'C']]} value=${bow} onPick=${setBow} /></div>
      <div class="pf2-g"><span class="pf2-l">Division</span><${Picks} opts=${[['', 'Everyone', 'var(--gold)', 'every'], ['M', 'Men', '#14b8a6', 'M'], ['W', 'Women', '#e0569b', 'W']]} value=${div} onPick=${setDiv} /></div>
      <div class="pf2-g"><span class="pf2-l">Teams</span><${CrestPick} value=${teams} onChange=${setTeams} counts=${Object.fromEntries(S.roster.teams.map(t => [t.short, all.filter(a => a.team === t.short).length]))} /></div>
      <div class="pf2-f"><span><b>${list.length}</b> of ${all.length} archers</span>${any ? html`<button type="button" class="pf2-x" onClick=${() => { setQ(''); setBow(''); setDiv(''); setTeams([]); }}>Clear all</button>` : ''}</div>
    </div>
    ${list.length ? '' : html`<p class="empty">No archers match these filters.</p>`}
    ${CAT_ORDER.map(c => { const l = list.filter(a => a.cat === c); if (!l.length) return null;
      return html`<h2 class="hsec">${CATS[c]}</h2><div class="pgrid">${l.map(a => { const s = stats[a.id];
        return html`<a class="pcard" href=${'#/player/' + a.id} style=${`--tc:${tc(a.team)}`}><${Avatar} ar=${a} size=${52} /><span class="pc-t"><b class="pc-n" title=${a.name}>${a.name}<${PotsMark} on=${pw.has(a.id)} /><${AwardMark} n=${aw[a.id]} /></b>
          <span class="pc-m"><i></i><span class="pc-tm">${S.T(a.team).name || a.team}</span>${a.country ? html`<em>${a.country}</em>` : ''}</span>
          <span class="pc-s">${s ? html`<b>${f2(s.avg)}</b> avg · ${s.n} arrows` : 'No recorded arrows yet'}</span></span></a>`; })}</div>`; })}
    ${Object.keys(aw).length ? html`<p class="aw-key">${pw.size ? html`<span class="pots-mark"><${Trophy} /></span> is Player of the Season. ` : ''}<span class="aw-mark"><${Star} />2</span> means Archer of the Day, and the number is how many times. ${awardDays(S)} league days have been awarded so far. Open an archer to see which days.</p>` : ''}
  </div>`;
}

/* each match: points scored against the 10-a-arrow maximum */
function Dropped({ S, id, ms }) {
  const rows = ms.map(m => { const l = m.arrows.filter(a => a.ph === 'S' && a.a === id && (a.to || a.s != null));
    const got = l.reduce((x, a) => x + (a.to ? 0 : a.s), 0), poss = 10 * l.length; return { m, n: l.length, got, poss, drop: poss - got, to: l.filter(a => a.to).length }; }).filter(r => r.n);
  if (!rows.length) return html`<p class="empty">No recorded set arrows yet.</p>`;
  const tm = S.A(id).team, lgNo = new Map(S.matches.filter(m => m.stage === 'League' && sideOf(m, tm)).map((m, i) => [m, i + 1])); // the team's own league match number
  const nm = new Map(rows.map(r => [r, r.m.stage && r.m.stage !== 'League' ? r.m.stage : lgNo.has(r.m) ? `League match ${lgNo.get(r.m)}` : matchTitle(r.m)]));
  const T = rows.reduce((x, r) => ({ d: x.d + r.drop, p: x.p + r.poss }), { d: 0, p: 0 });
  const pc = r => r.drop / r.poss, best = rows.reduce((a, b) => (pc(b) < pc(a) ? b : a)), top = Math.max(0.02, ...rows.map(pc));
  const h = r => (100 * pc(r) / top).toFixed(1), avg = 10 * T.d / T.p, mpm = T.d / rows.length; // bar depth = share of the possible points dropped
  return html`<div class="ppd" style=${`--n:${rows.length}`}>
    <div class="ppd-sum"><div><b>−${T.d}<small>/${T.p}</small></b><span>Season total</span></div><div><b>${mpm.toFixed(1)}</b><span>Per match</span></div><div><b>${avg.toFixed(2)}</b><span>Per arrow</span></div></div>
    <div class="ppd-list"><i class="ppd-avg" style=${`--a:${(T.d / T.p / top).toFixed(3)}`}></i>
      ${rows.map((r, i) => html`<a class=${'ppd-r' + (r === best ? ' best' : '')} href=${'#/match/' + r.m.key} title=${`${matchTitle(r.m)}: dropped ${r.drop} of ${r.poss}${r.to ? `, ${r.to} not shot` : ''}`}>
        <span class="ppd-m">${nm.get(r)}</span><span class="ppd-t"><i style=${`width:${h(r)}%;--d:${i * 50}ms`}></i></span>
        <span class="ppd-v"><b>${r.drop ? '−' + r.drop : '0'}</b><small>/${r.poss}</small></span></a>`)}</div>
  </div>`;
}

/* best position: one glowing bar per arrow of the set, the best one in gold */
/* under pressure: a gauge for the average pressure faced, then the arrow average in low, high and crunch moments */
function Pressure({ pi, rows }) {
  const v = rows.filter(r => r[2].n), lo = v.length ? Math.max(0, Math.floor(Math.min(...v.map(r => r[2].avg)) * 2 - 1) / 2) : 7;
  const p = Math.max(0, Math.min(100, pi || 0)), ang = Math.PI * (1 - p / 100), nx = 60 + 44 * Math.cos(ang), ny = 60 - 44 * Math.sin(ang);
  return html`<div class="pr">
    <div class="pr-g"><svg viewBox="0 0 120 70" aria-hidden="true"><defs><linearGradient id="prg" x1="0" x2="1"><stop offset="0" stop-color="#2fbf71" /><stop offset=".55" stop-color="#f5c518" /><stop offset="1" stop-color="#e5484d" /></linearGradient></defs>
      <path d="M12 60a48 48 0 0 1 96 0" class="pr-bg" /><path d="M12 60a48 48 0 0 1 96 0" class="pr-arc" pathLength="100" style=${`stroke-dasharray:${p} 100`} />
      <line x1="60" y1="60" x2=${nx.toFixed(1)} y2=${ny.toFixed(1)} class="pr-nd" /><circle cx="60" cy="60" r="4" class="pr-hub" /></svg>
      <div class="pr-gv"><b>${pi != null ? f1(pi) : '–'}</b><span>Average pressure faced</span></div></div>
    <div class="pr-rows">${rows.map(([t, sub, s, c]) => html`<div class="pr-r" style=${`--rc:${c}`}>
      <span class="pr-t"><b>${t}</b>${sub ? html`<small>${sub}</small>` : null}</span>
      <span class="pr-bar"><i style=${`width:${s.n ? (100 * (s.avg - lo) / (10 - lo)).toFixed(1) : 0}%`}></i></span>
      <span class="pr-v"><b>${s.n ? f2(s.avg) : '–'}</b><small>${s.n} arrows</small></span></div>`)}</div>
  </div>`;
}
function PosBars({ rows, color, unit = 'Arrow', axis = 'Arrow of the set', short = r => r.x, minN = 1 }) {
  const v = rows.filter(r => r.y != null); if (!v.length) return html`<p class="empty">No recorded arrows yet.</p>`;
  const pool = v.filter(r => r.n >= minN).length ? v.filter(r => r.n >= minN) : v; const best = pool.reduce((a, b) => (b.y > a.y ? b : a)), mean = v.reduce((t, r) => t + r.y * r.n, 0) / v.reduce((t, r) => t + r.n, 0);
  const lo = Math.max(0, Math.floor((Math.min(...v.map(r => r.y)) - 0.4) * 2) / 2), h = y => (100 * (y - lo) / (10 - lo)).toFixed(1);
  return html`<div class="pb" style=${`--tc:${color};--n:${rows.length}`}>
    <div class="pb-plot"><i class="pb-avg" style=${`bottom:${h(mean)}%`}><span>avg ${f2(mean)}</span></i>
      ${rows.map(r => html`<div class=${'pb-c' + (r === best ? ' best' : '') + (r.y == null ? ' none' : '')} title=${r.y != null ? `${unit} ${r.x}: ${f2(r.y)} from ${r.n} arrows` : `${unit} ${r.x}: no arrows`}>
        ${r.y != null ? html`<b>${f2(r.y)}</b>` : ''}<i style=${`height:${r.y != null ? h(r.y) : 0}%;--d:${r.x * 60}ms`}>${r === best ? html`<em>★</em>` : ''}</i></div>`)}</div>
    <div class="pb-x">${rows.map(r => html`<span class=${r === best ? 'best' : ''}>${short(r)}</span>`)}</div>
    <p class="pb-cap">${axis} · best is <b>${unit === 'Arrow' ? 'arrow ' + best.x : best.x}</b> at ${f2(best.y)}</p>
  </div>`;
}
export function PlayerPage({ id }) {
  const S = app.S; const ar = S.A(id);
  const me = archers(S).find(a => a.id === id);
  const ctx = context(S).filter(o => o.a.a === id);
  const header = html`<p class="kicker pkick"><a href="#/players">Players</a> · ${CATS[ar.cat] || ''} · ${bowOf(ar.cat)}</p>
    <section class="phero2 pcen" style=${`--tc:${tc(ar.team)}`}><${Avatar} ar=${ar} size=${96} /><div><h1>${ar.name}</h1><p class="lead"><${Team} code=${ar.team} full /> ${ar.country ? ' · ' + ar.country : ''}</p>${potsOfOne(S, id)}<${AwardRibbon} S=${S} id=${id} /></div></section>`;
  if (!me) return html`<div class="page">${header}<p class="empty">No recorded arrows for ${ar.name} yet. This page fills in once one of their matches is recorded in the scorebook.</p></div>`;
  const posRows = [1, 2, 3, 4, 5, 6, 7, 8].map(p => { const s = summarize(ctx.filter(o => o.pos === p)); return { x: p, y: s.n ? s.avg : null, n: s.n }; });
  const tRows = TBUCKETS.map(([, , l], i) => { const s = summarize(ctx.filter(o => bucketOf(o.a.dt) === i)); return { x: l, y: s.n ? s.avg : null, n: s.n }; });
  const best = tRows.filter(r => r.n >= 4).sort((a, b) => b.y - a.y)[0];
  const hi = summarize(ctx.filter(o => o.pi >= 55)), lo = summarize(ctx.filter(o => o.pi < 35));
  const cr = summarize(ctx.filter(o => o.clBefore != null && o.clBefore <= CRUNCH));
  const f4 = summarize(ctx.filter(o => o.pos <= 4)), l4 = summarize(ctx.filter(o => o.pos >= 5));
  const nines = ctx.filter(o => o.a.s === 9 && o.a.p); const close = nines.filter(o => radius(o.a.p) <= CLOSE9).length;
  const ms = [...new Set(ctx.map(o => o.m))];
  const peers = archers(S).filter(a => S.A(a.id).cat === ar.cat && a.n).sort((a, b) => b.avg - a.avg);
  const catRank = peers.length ? { r: 1 + peers.findIndex(a => a.id === id), of: peers.length } : null;
  const ordn = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th');
  return html`<div class="page">${header}
    <div class="ptiles"><${Tiles} items=${[[f2(me.avg), 'Arrow average', `${me.n} arrows · ${me.matches} matches${me.to ? ` · ${me.to} not shot in time (left out)` : ''}`], [pct(me.tenRate), '10s', `${me.x} X`], [me.agi != null ? me.agi.toFixed(1) : '–', 'Arrow Grouping Index (AGI)'], [me.at ? f1(me.at) + ' s' : '–', 'Average time'], [me.soN ? `${me.soHits}/${me.soN}` : '–', 'Shoot-off hits'], [catRank ? ordn(catRank.r) : '–', `Rank in ${(CATS[ar.cat] || 'category').toLowerCase()}`]]} /></div>
    <div class="grid2">
      <${Panel} title="Where the arrows landed" sub=${`${me.spotN || 0} spots. Dashed: the 90% group.`}>
        <div class="facewrap"><${Face} spots=${me.spots.map(p => ({ p, color: tc(ar.team) }))} ell=${me.g && me.g.ell ? me.g : null} size=${260} /></div>
        <${ScoreMix} dist=${me.dist} n=${me.n} />
        <p class="small">Close 9s (within a whisker of the 10): <b>${close}</b> of ${nines.length} nines.</p>
      </${Panel}>
      <${Panel} title="Best position to shoot">
        <${PosBars} rows=${posRows} color=${tc(ar.team)} />
      </${Panel}>
      <${Panel} title="Time taken vs score">
        <${PosBars} rows=${tRows} color=${tc(ar.team)} unit="Time" axis="Seconds taken per arrow" minN=${4} short=${r => r.x.replace(' s', '').replace('under ', '<').replace(' +', '+')} />
      </${Panel}>
      <${Panel} title="Under pressure">
        <${Pressure} pi=${mean(ctx.map(o => o.pi))} rows=${[['Low pressure', '', lo, '#2fbf71'], ['High pressure', '', hi, '#f08c2e'], ['Time crunch', `${CRUNCH} s or less left`, cr, '#e5484d']]} />
      </${Panel}>
    </div>
    <${Panel} title="Points dropped in each match">
      <${Dropped} S=${S} id=${id} ms=${ms} />
    </${Panel}>
  </div>`;
}
