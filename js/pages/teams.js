/* Teams: a card for each team, and a team page with its squad, who shot when, and its timing. */
import { html, useState } from '../../vendor/preact-htm.js';
import { TEAMS, standings, finalStandings, teamSets, archers, sideOf, opp } from '../lib/season.js';
import { app, cls, f1, f2, pct, tc, Result, Tiles, matchTitle } from '../lib/ui.js';
import { Crest, Avatar } from '../lib/media.js';
import { Form, Columns } from '../lib/charts.js';
import { Arch, Table, Panel, Seg } from './common.js';
import { RotationCard, CatKey, CAT_COL, SimpleRotation } from './rotation.js';
import { SubsPanel, SimpleSubs } from './subs.js';
import { TeamDrops } from './drops.js';
import { context, halves, shootingOrder, mean, CRUNCH, BOWS, ofBow, bowOf } from '../lib/insights.js';
import { summarize, dayName } from '../lib/season.js';
import { Confetti } from '../lib/confetti.js';
import { awards, teamAwards, awardDays, AwardMark, DayChips, Star } from '../lib/aotd.js';

const mpos = g => g.reduce((x, v, i) => x + v * i, 0) / Math.max(1, g.reduce((x, v) => x + v, 0));

const ordn = n => n + (['st', 'nd', 'rd'][n - 1] || 'th');

export function Teams() {
  const S = app.S; const st = finalStandings(S);
  const rec = code => { let w = 0, l = 0; S.matches.forEach(m => { if (!sideOf(m, code) || (m.win !== m.teams.A && m.win !== m.teams.B)) return; if (m.win === code) w++; else l++; }); return [w, l]; };
  return html`<div class="page"><div class="cmp-head"><h1 class="pt">Teams</h1><a class="cmp-cta" href="#/compare/team"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h11l-3-3M17 16H6l3 3" /></svg>Compare teams</a></div>
    <div class="tblocks">${st.map((o, i) => { const sets = teamSets(S, o.t); const t = S.T(o.t); const sd = o.SF - o.SA; const [w, l] = rec(o.t); const form = S.matches.filter(m => sideOf(m, o.t) && (m.win === m.teams.A || m.win === m.teams.B)).map(m => ({ m, won: m.win === o.t }));
      return html`<a class=${'tblock' + (o.tier === 0 ? ' champ' : '')} href=${'#/team/' + o.t} style=${`--tc:${tc(o.t)}`}>
        <span class="tb-glow"></span><span class="tb-rank">${String(i + 1).padStart(2, '0')}</span>
        <div class="tb-crest"><${Crest} code=${o.t} size=${132} /></div>
        <div class="tb-body">
          <small class="tb-pos"><span class="tb-stage">${o.tier === 0 ? '🏆 ' : ''}${o.stage}</span> · ${ordn(o.league)} in league</small>
          <b class="tb-name">${t.name}</b>
          <div class="tb-stats">
            <span><b>${w}–${l}</b><small>W–L, all</small></span>
            <span><b>${o.Pts}</b><small>Points</small></span>
            <span><b>${sd > 0 ? '+' : ''}${sd}</b><small>Sets ±</small></span>
            <span><b>${f1(mean(sets.map(x => x.tot)))}</b><small>Avg set</small></span>
          </div>
          <div class="tb-form"><small>Form</small><${Form} list=${form.slice(-5)} />${(n => n ? html`<span class="tb-aw" title="Archer of the Day awards"><${Star} />${n} Archer of the Day</span>` : '')(teamAwards(S, o.t).length)}</div>
        </div>
        <span class="tb-go">View team →</span></a>`; })}</div>
    </div>`;
}

/* the team's strongest archer in each category (RM, RW, CM, CW), by arrow average. Bows never mixed:
   each card only compares archers of the same category. Needs 8 recorded arrows, else whoever shot. */
const CATS = [['RM', 'Recurve', 'Men'], ['RW', 'Recurve', 'Women'], ['CM', 'Compound', 'Men'], ['CW', 'Compound', 'Women']];
function strongest(S, squad, code) {
  const league = archers(S);
  return CATS.map(([cat, bow, sex]) => {
    const l = squad.filter(a => a.ar.cat === cat && a.n > 0);
    const q = l.filter(a => a.n >= 8); const pool = (q.length ? q : l).slice().sort((x, y) => y.avg - x.avg);
    const top = pool[0]; if (!top) return { cat, bow, sex };
    const mate = l.filter(a => a.id !== top.id).sort((x, y) => y.n - x.n)[0];
    const lg = league.filter(a => a.ar.cat === cat && a.n >= 8).sort((x, y) => y.avg - x.avg);
    const rk = lg.findIndex(a => a.id === top.id);
    return { cat, bow, sex, top, mate, rank: rk >= 0 ? rk + 1 : null, of: lg.length };
  });
}
const StrongCard = ({ c, code, aw }) => {
  if (!c.top) return html`<div class="stc empty" style=${`--cc:${CAT_COL[c.cat]}`}><small class="stc-cat"><i>${c.bow}</i> ${c.sex}</small><p class="muted small">No recorded arrows yet.</p></div>`;
  const r = c.top; const gap = c.mate ? r.avg - c.mate.avg : null;
  return html`<a class=${'stc' + (c.rank === 1 ? ' lead1' : '')} href=${'#/player/' + r.id} style=${`--cc:${CAT_COL[c.cat]};--tc:${tc(code)}`}>
    <span class="stc-glow"></span>
    <small class="stc-cat"><i>${c.bow}</i> ${c.sex}</small>
    <div class="stc-face"><span class="stc-rings"></span><${Avatar} ar=${r.ar} size=${92} />${aw ? html`<span class="stc-aw" title="Archer of the Day awards"><${Star} />${aw}</span>` : ''}</div>
    <b class="stc-nm">${r.ar.name}</b>
    <div class="stc-avg"><b>${f2(r.avg)}</b><small>arrow average</small></div>
    ${c.rank ? html`<span class="stc-rank">${c.rank === 1 ? 'Best in the league' : ordn(c.rank) + ' of ' + c.of + ' in the league'}</span>` : ''}
    <div class="stc-st"><span><b>${r.n}</b><small>Arrows</small></span><span><b>${pct(r.tenRate)}</b><small><i class="nc">10s</i></small></span><span><b>${r.at ? f1(r.at) + ' s' : '–'}</b><small>Time</small></span></div>
    <small class="stc-vs">${c.mate ? Math.abs(gap) < 0.005 ? html`Level with ${c.mate.ar.name.split(' ')[0]}` : html`${gap >= 0 ? '+' : '−'}${Math.abs(gap).toFixed(2)} over ${c.mate.ar.name.split(' ')[0]}` : 'Only one in the category to shoot'}</small>
  </a>`;
};

/* time strategy at each place 1–8 of the set: how long this team spends on each arrow against the league,
   the clock left when it is shot, who usually shoots it, and the score there (recurve and compound apart) */
function placeTime(S, code) {
  const all = context(S); const mine = all.filter(o => o.code === code);
  return [1, 2, 3, 4, 5, 6, 7, 8].map(p => {
    const l = mine.filter(o => o.pos === p), lg = all.filter(o => o.pos === p);
    const dt = l.filter(o => o.a.dt != null).map(o => o.a.dt), ldt = lg.filter(o => o.a.dt != null).map(o => o.a.dt);
    const cl = l.filter(o => o.clBefore != null).map(o => o.clBefore);
    const cats = {}; l.forEach(o => { const c = o.a.a && S.A(o.a.a).cat; if (c) cats[c] = (cats[c] || 0) + 1; });
    const top = Object.entries(cats).sort((a, b) => b[1] - a[1])[0];
    return { p, n: l.length, at: mean(dt), lat: mean(ldt), cl: mean(cl), cat: top ? top[0] : null, catShare: top ? top[1] / l.length : 0,
      r: summarize(ofBow(l, 'Recurve')), c: summarize(ofBow(l, 'Compound')) };
  });
}
/* team page match list: league matches numbered, playoffs by stage, result badge, crest of the opponent, own score first */
function MatchList({ S, code, ms }) {
  const [all, setAll] = useState(false);
  let n = 0;
  const rows = ms.map(m => ({ m, lab: m.stage === 'League' ? `League match ${++n}` : m.stage }));
  const card = ({ m, lab }) => { const me = sideOf(m, code), o = me === 'A' ? 'B' : 'A', oc = m.teams[o], won = m.win === code, sp = m.sp;
    return html`<a class=${'ml-c ' + (m.win ? (won ? 'w' : 'l') : '')} href=${'#/match/' + m.key}>
      <span class="ml-b">${m.win ? (won ? 'W' : 'L') : '–'}</span>
      <span class="ml-t"><small>${lab}</small><span class="ml-o"><${Crest} code=${oc} size=${22} /><b>${S.T(oc).name || oc}</b></span></span>
      <span class="ml-s">${sp ? html`<b>${sp[me]}</b><i>–</i><b>${sp[o]}</b>` : ''}${m.so ? html`<em>SO</em>` : ''}</span></a>`; };
  const SHOW = 5, vis = all ? rows : rows.slice(-SHOW);
  const lg = vis.filter(r => r.m.stage === 'League'), po = vis.filter(r => r.m.stage !== 'League');
  return html`<div class="ml">${lg.length ? html`<p class="ml-h lg">League</p>${lg.map(card)}` : ''}${po.length ? html`<p class="ml-h">Playoffs</p>${po.map(card)}` : ''}
    ${rows.length > SHOW ? html`<button class="ml-more" onClick=${() => setAll(!all)}>${all ? 'Show less' : `Show all ${rows.length} matches`}</button>` : ''}</div>`;
}

function PlaceTime({ S, code }) {
  const rows = placeTime(S, code);
  if (!rows.some(r => r.at != null)) return html`<p class="empty">No timed arrows for this team yet.</p>`;
  const tot = rows.reduce((x, r) => x + (r.at || 0), 0);
  const sgn = v => (Math.abs(v) < 0.05 ? '' : v > 0 ? '+' : '−') + Math.abs(v).toFixed(1);
  // one row per arrow: who usually shoots it, a time bar with the league average as a tick, the gap, clock left, and the score there (that bow only)
  const mx = Math.max(...rows.map(r => Math.max(r.at || 0, r.lat || 0)), 1);
  return html`<div class="ptl" style=${`--tc:${tc(code)}`}>
    ${(() => { const t = rows.filter(r => r.at != null); const q = t.reduce((a, r) => (r.at < a.at ? r : a)); const sl = t.reduce((a, r) => (r.at > a.at ? r : a));
      return html`<div class="ptl-sum"><div><b>#${sl.p} · ${f1(sl.at)} s</b><span>Slowest arrow</span></div><div><b>#${q.p} · ${f1(q.at)} s</b><span>Quickest arrow</span></div></div>`; })()}
    <p class="ptl-leg"><span><i class="t"></i>This team</span><span><i class="lg"></i>League average</span></p>
    ${rows.map(r => html`<div class="ptl-row">
        <span class="ptl-p"><b>${r.p}</b></span>
        <span class="ptl-track"><i class="t" style=${`width:${(100 * (r.at || 0) / mx).toFixed(1)}%`}></i>${r.lat != null ? html`<i class="lg" style=${`left:${(100 * r.lat / mx).toFixed(1)}%`}></i>` : ''}</span>
        <span class="ptl-s">${r.at != null ? f1(r.at) + ' s' : '–'}<small>${r.lat != null ? 'league ' + f1(r.lat) : ''}</small></span>
      </div>`)}
  </div>`;
}

export function TeamPage({ code }) {
  const S = app.S; const t = S.T(code);
  const [sqBow, setSqBow] = useState('Recurve'); const [more, setMore] = useState(false);
  if (!TEAMS.includes(code)) return html`<div class="page"><p class="empty">No such team.</p></div>`;
  const st = standings(S); const me = st.find(o => o.t === code); const rank = st.indexOf(me) + 1; const fs = finalStandings(S); const fme = fs.find(o => o.t === code);
  const ctx = context(S).filter(o => o.code === code);
  const all = summarize(ctx); const sets = teamSets(S, code);
  const used = sets.map(x => x.used).filter(v => v != null);
  const squad = archers(S, it => it.code === code);
  const awN = {}; awards(S).forEach(w => { awN[w.id] = (awN[w.id] || 0) + 1; });
  const sq = t.archers.map(a => Object.assign({ ar: S.A(a.id), aw: awN[a.id] || 0 }, squad.find(x => x.id === a.id) || { n: 0 }));
  const ord = shootingOrder(S, code);
  // recurve and compound kept apart
  const teamArch = archers(S, it => it.code === code);  // AGI per archer from this team's arrows only
  const bw = BOWS.map(([b]) => { const c = ofBow(ctx, b); const cr = c.filter(o => o.clBefore != null && o.clBefore <= CRUNCH); const g = teamArch.filter(a => bowOf(a.ar.cat) === b && a.agi != null); const w = g.reduce((t, a) => t + a.spotN, 0);
    return { b, s: summarize(c), cr, agi: w ? g.reduce((t, a) => t + a.agi * a.spotN, 0) / w : null, hv: halves(c, () => code, 1)[0] }; });
  const ms = S.matches.filter(m => sideOf(m, code));
  const aw = teamAwards(S, code); const awBy = {}; aw.forEach(w => { (awBy[w.id] = awBy[w.id] || []).push(w); });
  const awDays = [...new Set(awards(S).map(w => w.d))].sort((x, y) => x - y);
  const awRank = (() => { const c = {}; awards(S).forEach(w => { c[w.team] = (c[w.team] || 0) + 1; }); const v = TEAMS.map(t => c[t] || 0); return 1 + v.filter(x => x > (c[code] || 0)).length; })();
  const champ = fs[0] && fs[0].tier === 0 && fs[0].t === code;  // champions only: confetti when the page opens
  return html`<div class="page">${champ ? html`<${Confetti} key=${code} once=${code} colors=${[tc(code), '#f5c518', '#ffe27a', '#ffffff', '#ff8a3d']} />` : ''}
    <p class="kicker tkick"><a href="#/teams">Teams</a> · ${t.state || ''}</p>
    <section class="thero2 tcen" style=${`--tc:${tc(code)}`}><${Crest} code=${code} size=${96} /><div><h1>${t.name}</h1>${fme.tier === 0 ? html`<span class="th-champ">🏆 Champions</span>` : html`<span class="th-stage">${fme.stage === 'League stage' ? ordn(fs.indexOf(fme) + 1) + ' overall' : fme.stage}</span>`}
      <div class="th-stats">
        <div><b>${ordn(rank)}</b><span>League</span></div>
        <div><b>${me.W}<i>–</i>${me.L}</b><span>Won–Lost</span></div>
        <div><b>${me.Pts}</b><span>Points</span></div>
        <div><b>${f1(mean(sets.map(x => x.tot)))}</b><span>Avg set</span></div>
      </div>
      <div class="th-form"><span>Season form</span><span class="form">${[['League', ms.filter(m => m.win && m.stage === 'League')], ['Playoffs', ms.filter(m => m.win && m.stage !== 'League')]].filter(g => g[1].length).map(([lab, l], gi) => html`${gi ? html`<i class="fm-sep"></i>` : ''}<span class=${'fm-g' + (gi ? ' po' : '')}><span class="fm-c">${l.map(m => { const won = m.win === code;
        return html`<a href=${'#/match/' + m.key} class=${(won ? 'w' : 'l') + (gi ? ' po' : '')} title=${matchTitle(m)}>${won ? 'W' : 'L'}</a>`; })}</span><small>${lab}</small></span>`)}</span></div></div></section>
    ${bw.map(x => html`<h3 class="bowh">${x.b}</h3><div class="ttiles"><${Tiles} items=${[[f2(x.s.avg), 'Arrow average', `${x.s.n} recorded arrows`], [pct(x.s.tenRate), html`<i class="nc">10s</i>`], [x.s.at ? f1(x.s.at) + ' s' : '–', 'Average time per arrow'], [x.agi != null ? f1(x.agi) : '–', 'Average grouping (AGI)']]} /></div>`)}

    <${Panel} title="Strongest archers">
      <div class="stgrid">${strongest(S, squad, code).map(c => html`<${StrongCard} c=${c} code=${code} aw=${c.top ? awN[c.top.id] : 0} />`)}</div>
    </${Panel}>

    <${Panel} title="Squad">
      <div class="sq-f"><${Seg} small label="Bow" value=${sqBow} onPick=${setSqBow} opts=${BOWS.map(([b]) => [b, b])} /></div>
      <div class="sq-tbl"><${Table} key=${sqBow} sort="n" rows=${sq.filter(r => bowOf(r.ar.cat) === sqBow)} cols=${[
        ['name', 'Archer', r => html`<span class="sqn"><${Avatar} ar=${r.ar} size=${28} /><a href=${'#/player/' + r.ar.id}><span class="nm-f">${r.ar.name}</span><span class="nm-s">${r.ar.name.split(' ')[0]}</span></a><${AwardMark} n=${r.aw} /></span>`, { sort: r => r.ar.name }],
        ['cat', 'Cat.', r => r.ar.cat, { sort: r => r.ar.cat }], ['matches', 'Matches', r => r.matches || 0, { num: 1, sm: 0 }], ['n', 'Arrows', r => r.n, { num: 1 }],
        ['avg', 'Average', r => f2(r.avg), { num: 1 }], ['tenRate', html`<i class="nc">10s</i>`, r => pct(r.tenRate), { num: 1, sm: 0 }], ['at', 'Avg time', r => (r.at ? f1(r.at) + ' s' : '–'), { num: 1 }], ['agi', html`<abbr title="Arrow Grouping Index">AGI</abbr>`, r => (r.agi != null ? r.agi.toFixed(1) : '–'), { num: 1 }]]} /></div>
      <${SquadCards} rows=${sq} bow=${sqBow} />
    </${Panel}>

    <${Panel} title="Archer of the Day">
      ${aw.length ? html`<div class="aod">
        <div class="aod-head"><span class="aod-big"><${Star} /><b>${aw.length}</b></span><span class="aod-lbl">Archer of the Day award${aw.length > 1 ? 's' : ''}</span>
          <span class="aod-rank">${awRank === 1 ? 'Most in the league' : ordn(awRank) + ' most in the league'}</span></div>
        <div class="aod-grid">${Object.entries(awBy).sort((a, b) => b[1].length - a[1].length || a[1][0].d - b[1][0].d).map(([id, l]) => { const ar = S.A(id); const won = new Set(l.map(w => w.d));
          return html`<a class="aod-c" href=${'#/player/' + id} style=${`--tc:${tc(code)}`}>
            <span class="aod-av"><${Avatar} ar=${ar} size=${64} /><i><${Star} />${l.length}</i></span>
            <b class="aod-n">${ar.name}</b><span class="aod-cat">${ar.cat}</span>
            <span class="aod-days" aria-label=${'Won on ' + l.map(w => dayName(w.d)).join(', ')}>${awDays.map(d => html`<i class=${won.has(d) ? 'on' : ''} title=${dayName(d) + (won.has(d) ? ' · Archer of the Day' : '')}></i>`)}</span>
            <small class="aod-dl">${l.map(w => dayName(w.d)).join(' · ')}</small>
          </a>`; })}</div></div>`
        : html`<p class="empty">No ${t.name} archer has been Archer of the Day yet.</p>`}
    </${Panel}>

    <${Panel} title="Matches"><${MatchList} S=${S} code=${code} ms=${ms} /></${Panel}>

    ${!more ? html`<button class="more-an" onClick=${() => setMore(true)}>More team analytics<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg></button>` : html`<div class="more-in">
    <${Panel} title="Points dropped">
      <${TeamDrops} S=${S} code=${code} />
    </${Panel}>

    <${Panel} title="Opening vs closing arrows">
      <div class="oc">${bw.map(({ b, hv }) => { const bc = b === 'Recurve' ? '#3d7ff0' : '#f08c2e';
        if (!hv || !hv.first.n || !hv.last.n) return html`<div class="oc-card" style=${`--bc:${bc}`}><small>${b}</small><p class="empty">Not enough data yet.</p></div>`;
        const f = hv.first.avg, l = hv.last.avg, d = l - f, lo = Math.max(0, Math.floor(Math.min(f, l) * 2 - 1) / 2), x = v => (100 * (v - lo) / (10 - lo)).toFixed(1);
        const dir = Math.abs(d) < 0.005 ? 'eq' : d > 0 ? 'up' : 'dn';
        return html`<div class="oc-card" style=${`--bc:${bc}`}>
          <small>${b}</small>
          <div class="oc-nums"><div><b>${f2(f)}</b><span>First 2</span></div><i class=${'oc-d ' + dir}>${dir === 'eq' ? '=' : (d > 0 ? '+' : '−') + f2(Math.abs(d))}</i><div><b>${f2(l)}</b><span>Last 2</span></div></div>
          <div class="oc-track"><i class="oc-ln" style=${`left:${Math.min(x(f), x(l))}%;width:${Math.abs(x(l) - x(f))}%`}></i><i class="oc-dot f" style=${`left:${x(f)}%`}></i><i class="oc-dot l" style=${`left:${x(l)}%`}></i></div>
          <div class="oc-ax"><span>${lo.toFixed(1)}</span><span>10</span></div>
        </div>`; })}</div>
    </${Panel}>

    <${Panel} title="Rotation across the 8 arrows">
      <${SimpleRotation} code=${code} />
    </${Panel}>

    <${Panel} title="Who shot when">
      ${Object.keys(ord.grid).length ? html`<div class="ws" style=${`--tc:${tc(code)}`}>
        <div class="ws-r ws-hd"><span>Arrow</span>${[1, 2, 3, 4, 5, 6, 7, 8].map(p => html`<b>${p}</b>`)}</div>
        ${Object.entries(ord.grid).sort((a, b) => mpos(a[1]) - mpos(b[1])).map(([id, g]) => { const mx = Math.max(...g), ar = S.A(id) || { name: id }, nm = ar.name.split(' ');
          return html`<a class="ws-r" href=${'#/player/' + id}><span class="ws-n"><i style=${`background:${CAT_COL[ar.cat] || 'var(--mut)'}`}></i><span class="nm-f">${ar.name}</span><span class="nm-s">${nm[0]} ${nm.length > 1 ? nm[nm.length - 1][0] + '.' : ''}</span></span>
            ${[1, 2, 3, 4, 5, 6, 7, 8].map(p => html`<em style=${`--h:${(g[p] || 0) / Math.max(1, mx)}`}>${g[p] || ''}</em>`)}</a>`; })}
      </div>` : html`<p class="empty">No recorded matches for this team yet.</p>`}
    </${Panel}>

    <${Panel} title="Substitutions">
      <${SimpleSubs} code=${code} />
    </${Panel}>

    <${Panel} title="Time per arrow, 1 to 8">
      <${PlaceTime} S=${S} code=${code} />
    </${Panel}>
    <button class="more-an less" onClick=${() => setMore(false)}>Show less<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" /></svg></button>
    </div>`}


  </div>`;
}

/* phones: the squad as cards instead of a sideways-scrolling table; recurve then compound, best average first */
function SquadCards({ rows, bow }) {
  return html`<div class="sq-cards">${BOWS.filter(([b]) => !bow || b === bow).map(([b]) => { const l = rows.filter(r => bowOf(r.ar.cat) === b).sort((x, y) => (y.n ? y.avg : -1) - (x.n ? x.avg : -1));
    return l.length ? html`${bow ? '' : html`<h4 class="sq-bow">${b}</h4>`}${l.map(r => html`<a class="sq-c" href=${'#/player/' + r.ar.id}>
      <${Avatar} ar=${r.ar} size=${42} />
      <span class="sq-nm"><b>${r.ar.name}</b><small><em>${r.ar.cat}</em>${r.matches ? ` · ${r.matches} matches` : ''}<${AwardMark} n=${r.aw} /></small></span>
      <span class="sq-avg"><b>${r.n ? f2(r.avg) : '–'}</b><small>avg</small></span>
      <span class="sq-st"><span><b>${r.n || 0}</b>arrows</span><span><b>${r.n ? pct(r.tenRate) : "–"}</b><i class="nc">10s</i></span><span><b>${r.at ? f1(r.at) + ' s' : '–'}</b>time</span><span><b>${r.agi != null ? r.agi.toFixed(1) : '–'}</b>AGI</span></span>
    </a>`)}` : ''; })}</div>`;
}
