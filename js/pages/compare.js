/* Compare: pick Teams or Players first, then two of them, and see the numbers side by side.
   Opened from the "Compare teams" button on the Teams page and "Compare players" on the Players page
   (#/compare/team, #/compare/player, with the two picks after: #/compare/player/<id>/<id>).
   No dropdowns: a kind switch, tappable crests, a search box with archer chips.
   Recurve and compound never meet: players are compared within one bow, and team arrow averages are split by bow.
   Arrows not shot in time (M/0) are left out of every arrow number. */
import { html, useState } from '../../vendor/preact-htm.js';
import { archers, standings, finalStandings, teamSets, sideOf, summarize, grouping } from '../lib/season.js';
import { CATS } from '../lib/rules.js';
import { app, cls, f1, f2, pct, tc } from '../lib/ui.js';
import { Crest, Avatar } from '../lib/media.js';
import { Face } from '../lib/charts.js';
import { context, mean, CRUNCH } from '../lib/insights.js';
import { teamAwards, awardsOf } from '../lib/aotd.js';
import { Seg } from './common.js';

const BOW = { R: 'Recurve', C: 'Compound' };
const ordn = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ---------- numbers ---------- */
function teamStats(S, code) {
  const lg = standings(S).find(o => o.t === code) || {}; const lpos = standings(S).findIndex(o => o.t === code) + 1;
  const fs = finalStandings(S); const fin = fs.find(o => o.t === code) || {};
  let w = 0, l = 0, soP = 0, soW = 0;
  S.matches.forEach(m => { if (!sideOf(m, code) || (m.win !== m.teams.A && m.win !== m.teams.B)) return; if (m.win === code) w++; else l++; if (m.so) { soP++; if (m.win === code) soW++; } });
  const sets = teamSets(S, code); const full = sets.filter(x => x.full);
  const ctx = context(S).filter(o => o.code === code);
  const bow = b => { const c = ctx.filter(o => o.bow === b), g = grouping(c.map(o => o.a.p).filter(Boolean)); return Object.assign(summarize(c), { agi: g.agi }); };
    return { code, finish: fs.indexOf(fin) + 1, stage: fin.stage, lpos, Pts: lg.Pts, W: w, L: l, sd: (lg.SF || 0) - (lg.SA || 0),
    setAvg: mean(sets.map(x => x.tot)), setBest: sets.length ? Math.max(...sets.map(x => x.tot)) : null, setWin: full.length ? full.filter(x => x.won).length / full.length : null, setN: full.length,
    R: bow('Recurve'), C: bow('Compound'), soP, soW, aotd: teamAwards(S, code).length };
}
function playerStats(S, id) {
  const ar = S.A(id); const me = archers(S).find(a => a.id === id);
  const ctx = context(S).filter(o => o.a.a === id);
  const sm = f => summarize(ctx.filter(f));
  const lg = archers(S).filter(a => a.ar.cat === ar.cat && a.n >= 8).sort((x, y) => y.avg - x.avg); const rk = lg.findIndex(a => a.id === id);
  return { id, ar, me, rank: rk >= 0 ? rk + 1 : null, of: lg.length, f4: sm(o => o.pos <= 4), l4: sm(o => o.pos >= 5), hi: sm(o => o.pi >= 55), cr: sm(o => o.clBefore != null && o.clBefore <= CRUNCH), aotd: awardsOf(S, id).length };
}

/* one stat line: a bar each side growing out from the middle; the better side lights up in its team colour */
function Row({ r, ca, cb }) {
  const { a, b } = r; const has = a != null && b != null && !isNaN(a) && !isNaN(b);
  const lo = r.lo != null ? r.lo : 0; const top = has ? Math.max(a, b, lo + 1e-9) : 1;
  const w = v => (v == null || isNaN(v) || v <= lo ? 0 : Math.max(4, Math.min(100, 100 * (v - lo) / (top - lo))));
  const win = has ? winner(r) : 0;
  const fmt = r.fmt || (v => v);
  const show = v => (v == null || isNaN(v) ? '–' : fmt(v));
  return html`<div class=${cls('cmp-r', win === -1 && 'wa', win === 1 && 'wb')}>
    <span class="cmp-v a">${show(a)}</span>
    <span class="cmp-bar a" style=${`--w:${w(a)}%;--c:${ca}`}><i></i></span>
    <span class="cmp-l">${r.label}</span>
    <span class="cmp-bar b" style=${`--w:${w(b)}%;--c:${cb}`}><i></i></span>
    <span class="cmp-v b">${show(b)}</span></div>`;
}
/* places (1st, 2nd…): lower is better, so the bars run on the inverse and 1st gets the longest one */
export function invert(groups) {
  groups.forEach(g => g.rows.forEach(r => { if (!r.inv) return; r.lo = 0; r.better = 1;
    if (r.a == null || r.b == null) return;
    const m = Math.max(r.a, r.b) + 1, fa = r.a, fb = r.b; r.a = m - fa; r.b = m - fb; r.fmt = v => ordn(m - v); }));
}
/* who takes a row: -1 first side, 1 second side, 0 level or not scored */
const winner = r => (!r.better || r.a == null || r.b == null || isNaN(r.a) || isNaN(r.b) || Math.abs(r.a - r.b) < 1e-9 ? 0 : (r.a > r.b) === (r.better > 0) ? -1 : 1);
/* the scoreboard: both sides with their crest, name and big count of categories won, and the count drawn between them */
export function Board({ groups, ca, cb, na, nb, ma, mb, one }) {
  const rows = groups.flatMap(g => g.rows.filter(r => r.better).map(r => ({ r, g: g.title, w: winner(r) })));
  const wa = rows.filter(x => x.w === -1).length, wb = rows.filter(x => x.w === 1).length, dr = rows.length - wa - wb;
  const lead = wa === wb ? 0 : wa > wb ? -1 : 1;
  return html`<div class="cmp-board" style=${`--ca:${ca};--cb:${cb}`}>
    <div class=${cls('cmp-sb', lead < 0 && 'la', lead > 0 && 'lb')}>
      <div class="cmp-sb-side a"><span class="cmp-sb-m">${ma}</span><span class="cmp-sb-n">${na}</span><b class="cmp-sb-c">${wa}</b></div>
      <div class=${cls('cmp-sb-dr', !dr && 'none')}>${dr ? html`<b>${dr}</b><small>Drawn</small>` : ''}</div>
      <div class="cmp-sb-side b"><b class="cmp-sb-c">${wb}</b><span class="cmp-sb-n">${nb}</span><span class="cmp-sb-m">${mb}</span></div>
    </div>
    ${groups.map(g => html`<section class="cmp-g"><h3>${g.title}</h3>${g.rows.map(r => html`<${Row} r=${r} ca=${ca} cb=${cb} />`)}</section>`)}</div>`;
}

function TeamCompare({ S, a, b }) {
  const A = teamStats(S, a), B = teamStats(S, b); const ca = tc(a), cb = tc(b);
  const n = (x, b2) => x[b2].n;
  const groups = [
    { title: 'Season', rows: [
      { label: 'Final position', a: A.finish, b: B.finish, better: -1, fmt: ordn, sa: A.stage, sb: B.stage, inv: 1 },
      { label: 'League points', a: A.Pts, b: B.Pts, better: 1 },
      { label: 'Matches won', a: A.W, b: B.W, better: 1, sa: `of ${A.W + A.L}`, sb: `of ${B.W + B.L}`, hint: 'all stages' },
      { label: 'League set points ±', a: A.sd, b: B.sd, better: 1, fmt: v => (v > 0 ? '+' : '') + v, lo: Math.min(A.sd, B.sd, 0) - 1, hint: 'league' },
      { label: 'Shoot-offs won', a: A.soW, b: B.soW, better: 1, sa: `of ${A.soP}`, sb: `of ${B.soP}` },
      { label: 'Archer of the Day awards', a: A.aotd, b: B.aotd, better: 1 } ] },
    { title: 'Sets', rows: [
      { label: 'Average set total', a: A.setAvg, b: B.setAvg, better: 1, fmt: f1, lo: 72 },
      { label: 'Best set', a: A.setBest, b: B.setBest, better: 1, lo: 72 },
      { label: 'Sets won', a: A.setWin, b: B.setWin, better: 1, fmt: v => pct(v), sa: `of ${A.setN}`, sb: `of ${B.setN}` } ] },
    { title: 'Recurve arrows', rows: [
      { label: 'Arrow average', a: A.R.avg, b: B.R.avg, better: 1, fmt: f2, lo: 8, sa: n(A, 'R') ? `${n(A, 'R')} arrows` : '', sb: n(B, 'R') ? `${n(B, 'R')} arrows` : '' },
      { label: html`<i class="nc">10s</i>`, a: A.R.tenRate, b: B.R.tenRate, better: 1, fmt: v => pct(v) },
      { label: 'Grouping index (AGI)', a: A.R.agi, b: B.R.agi, better: 1, fmt: f1, lo: 80 },
      { label: 'Time an arrow', a: A.R.at, b: B.R.at, better: 0, fmt: v => f1(v) + ' s' } ] },
    { title: 'Compound arrows', rows: [
      { label: 'Arrow average', a: A.C.avg, b: B.C.avg, better: 1, fmt: f2, lo: 9, sa: n(A, 'C') ? `${n(A, 'C')} arrows` : '', sb: n(B, 'C') ? `${n(B, 'C')} arrows` : '' },
      { label: html`<i class="nc">10s</i>`, a: A.C.tenRate, b: B.C.tenRate, better: 1, fmt: v => pct(v) },
      { label: 'Grouping index (AGI)', a: A.C.agi, b: B.C.agi, better: 1, fmt: f1, lo: 85 },
      { label: 'Time an arrow', a: A.C.at, b: B.C.at, better: 0, fmt: v => f1(v) + ' s' } ] }];
  invert(groups);
  const h2h = S.matches.filter(m => sideOf(m, a) && sideOf(m, b));
  const hw = h2h.filter(m => m.win === a).length, hl = h2h.filter(m => m.win === b).length;
  return html`
    <section class="panel cmp-h2h"><h2>Head to head</h2>
      ${h2h.length ? html`<div class="h2x" style=${`--ca:${ca};--cb:${cb}`}>
        <div class="h2x-top"><span class="h2x-t"><${Crest} code=${a} size=${52} /><b>${a}</b></span>
          <span class="h2x-n"><b class=${hw > hl ? 'w' : ''}>${hw}</b><i>–</i><b class=${hl > hw ? 'w' : ''}>${hl}</b><small>${h2h.length} meeting${h2h.length > 1 ? 's' : ''}</small></span>
          <span class="h2x-t"><${Crest} code=${b} size=${52} /><b>${b}</b></span></div>
        <div class="h2x-bar"><i style=${`flex:${hw || 0.0001}`}></i><i style=${`flex:${hl || 0.0001}`}></i></div>
        <div class="h2x-ms">${h2h.map((m, i) => { const wa = m.win === a; const sa = m.sp ? m.sp[sideOf(m, a)] : null, sb = m.sp ? m.sp[sideOf(m, b)] : null;
          return html`<a class="h2x-m" href=${'#/match/' + m.key} style=${`--w:${tc(m.win)};--d:${i * 70}ms`}><small>${m.stage === 'League' ? 'League · Day ' + m.d : m.stage}</small>
            <span class="h2x-s"><b class=${cls(wa && 'w')}>${sa != null ? sa : wa ? 'W' : 'L'}</b><i>–</i><b class=${cls(!wa && 'w')}>${sb != null ? sb : wa ? 'L' : 'W'}</b></span>
            <span class="h2x-won"><${Crest} code=${m.win} size=${18} />${m.so ? 'won in shoot-off' : 'won'}</span></a>`; })}</div></div>`
        : html`<p class="muted small">These two never met.</p>`}</section>
    <${Board} groups=${groups} ca=${ca} cb=${cb} na=${S.T(a).name} nb=${S.T(b).name} ma=${html`<${Crest} code=${a} size=${56} />`} mb=${html`<${Crest} code=${b} size=${56} />`} />
`;
}

function PlayerCompare({ S, a, b }) {
  const A = playerStats(S, a), B = playerStats(S, b); const ca = tc(A.ar.team), cb = tc(B.ar.team);
  const same = A.ar.team === B.ar.team; const cbx = same ? 'var(--cyan)' : cb; // teammates: keep the two sides apart
  if (!A.me || !B.me) return html`<p class="empty">${!A.me ? A.ar.name : B.ar.name} has no recorded arrows yet, so there is nothing to compare.</p>`;
  const x = A.me, y = B.me;
  const groups = [
    { title: 'Scoring', rows: [
      { label: 'Arrow average', a: x.avg, b: y.avg, better: 1, fmt: f2, lo: A.ar.cat[0] === 'C' ? 9 : 8 },
      { label: 'Arrows shot', a: x.n, b: y.n, better: 0 },
      { label: 'Rank in category', a: A.rank, b: B.rank, better: -1, fmt: ordn, sa: A.rank ? `of ${A.of} · ${A.ar.cat}` : 'under 8 arrows', sb: B.rank ? `of ${B.of} · ${B.ar.cat}` : 'under 8 arrows', inv: 1 },
      { label: html`<i class="nc">10s</i>`, a: x.tenRate, b: y.tenRate, better: 1, fmt: v => pct(v), sa: `${x.x} X`, sb: `${y.x} X` },
      { label: 'First arrow of the set', a: A.f4.avg, b: B.f4.avg, better: 1, fmt: f2, lo: 7 },
      { label: 'Second arrow of the set', a: A.l4.avg, b: B.l4.avg, better: 1, fmt: f2, lo: 7 } ] },
    { title: 'Grouping', rows: [
      { label: 'Grouping index (AGI)', a: x.agi, b: y.agi, better: 1, fmt: f1, lo: 80, hint: 'higher is tighter' },
      { label: 'Distance from the X', a: x.fromX, b: y.fromX, better: -1, fmt: v => f1(v) + ' cm' } ] },
    { title: 'Clock and pressure', rows: [
      { label: 'Time an arrow', a: x.at, b: y.at, better: 0, fmt: v => f1(v) + ' s' },
      { label: 'Under high pressure', a: A.hi.avg, b: B.hi.avg, better: 1, fmt: f2, lo: 7, sa: A.hi.n ? `${A.hi.n} arrows` : '', sb: B.hi.n ? `${B.hi.n} arrows` : '', hint: 'index 55+' },
      { label: 'In a time crunch', a: A.cr.avg, b: B.cr.avg, better: 1, fmt: f2, lo: 7, sa: A.cr.n ? `${A.cr.n} arrows` : '', sb: B.cr.n ? `${B.cr.n} arrows` : '', hint: `≤${CRUNCH} s left` },
      { label: 'Arrows not shot in time', a: x.to, b: y.to, better: -1, hint: 'left out of averages' } ] },
    { title: 'Season', rows: [
      { label: 'Matches recorded', a: x.matches, b: y.matches, better: 0 },
      { label: 'Shoot-off hits', a: x.soHits, b: y.soHits, better: 1, sa: x.soN ? `of ${x.soN}` : '', sb: y.soN ? `of ${y.soN}` : '' },
      { label: 'Archer of the Day awards', a: A.aotd, b: B.aotd, better: 1 } ] }];
  invert(groups);
  const met = S.matches.filter(m => m.src === 'recorded' && m.arrows.some(z => z.a === a) && m.arrows.some(z => z.a === b));
  return html`
    <div class="cmp-faces">
      ${[[A, x, ca], [B, y, cbx]].map(([P, s, c]) => html`<div class="panel cmp-face"><h3><span style=${`color:${c}`}>●</span> ${P.ar.name.split(' ')[0]}</h3><${Face} spots=${s.spots.map(p => ({ p, color: c }))} ell=${s.g && s.g.ell ? s.g : null} size=${200} /><small class="muted">${s.spotN || 0} spots · dashed line = 90% group</small></div>`)}
    </div>
    <${Board} groups=${groups} ca=${ca} cb=${cbx} na=${A.ar.name.split(' ')[0]} nb=${B.ar.name.split(' ')[0]} ma=${html`<${Avatar} ar=${A.ar} size=${56} />`} mb=${html`<${Avatar} ar=${B.ar} size=${56} />`} one />
`;
}

/* ---------- pickers ---------- */
function Slot({ kind, id, side, active, onTap, onClear }) {
  const S = app.S; const lbl = side === 'a' ? 'First' : 'Second';
  if (!id) return html`<button type="button" class=${cls('cmp-slot empty', active && 'act')} onClick=${onTap}><span class="cmp-plus">+</span><b>${lbl} ${kind === 'team' ? 'team' : 'player'}</b><small>${active ? 'Pick below' : 'Tap to pick'}</small></button>`;
  if (kind === 'team') { const t = S.T(id);
    return html`<div key=${id} class=${cls('cmp-slot full pop', active && 'act')} style=${`--tc:${tc(id)}`}><button type="button" class="cmp-pick" onClick=${onTap} title="Change"><${Crest} code=${id} size=${72} /><b>${t.name}</b><small>${id} · tap to change</small></button><button type="button" class="cmp-x" onClick=${onClear} aria-label=${'Remove ' + t.name}>×</button></div>`; }
  const ar = S.A(id);
  return html`<div key=${id} class=${cls('cmp-slot full pop', active && 'act')} style=${`--tc:${tc(ar.team)}`}><button type="button" class="cmp-pick" onClick=${onTap} title="Change"><${Avatar} ar=${ar} size=${72} /><b>${ar.name}</b><small>${CATS[ar.cat] || ''} · ${ar.team}</small></button><button type="button" class="cmp-x" onClick=${onClear} aria-label=${'Remove ' + ar.name}>×</button></div>`;
}

function TeamPicker({ taken, onPick }) {
  const S = app.S;
  return html`<div class="cmp-crests">${S.roster.teams.map((t, i) => html`<button type="button" class=${cls('cmp-crest', taken.includes(t.short) && 'on')} style=${`--tc:${tc(t.short)};--d:${i * 45}ms`} disabled=${taken.includes(t.short)} onClick=${() => onPick(t.short)}>
    <${Crest} code=${t.short} size=${54} /><b>${t.short}</b><small>${t.name}</small></button>`)}</div>`;
}

function PlayerPicker({ bow, setBow, taken, onPick }) {
  const S = app.S; const [q, setQ] = useState(''); const [div, setDiv] = useState('');
  const stats = Object.fromEntries(archers(S).map(a => [a.id, a]));
  const all = S.roster.teams.flatMap(t => t.archers.map(a => S.A(a.id))).filter(a => (a.cat || '')[0] === bow);
  const qs = norm(q).split(/\s+/).filter(Boolean);
  const list = all.filter(a => (!div || a.cat[1] === div) && qs.every(w => norm(a.name + ' ' + a.team + ' ' + S.T(a.team).name).includes(w)))
    .sort((x, y) => (stats[y.id] ? stats[y.id].avg : -1) - (stats[x.id] ? stats[x.id].avg : -1) || x.name.localeCompare(y.name));
  return html`<div class="cmp-pp">
    <div class="cmp-pp-bar"><label class="cmp-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg><input type="search" placeholder=${`Search ${BOW[bow].toLowerCase()} archers or teams`} value=${q} onInput=${e => setQ(e.target.value)} aria-label="Search archers" /></label>
      <div class="cmp-pp-f"><${Seg} label="Bow" opts=${[['R', 'Recurve'], ['C', 'Compound']]} value=${bow} onPick=${setBow} small /><${Seg} label="Division" opts=${[['', 'All'], ['M', 'Men'], ['W', 'Women']]} value=${div} onPick=${setDiv} small /></div></div>
    <div class="cmp-fg">${list.length ? list.map((a, i) => { const s = stats[a.id], on = taken.includes(a.id), nm = a.name.split(' '), last = nm.slice(1).join(' ');
      return html`<button type="button" class=${cls('cmp-pf', on && 'on')} disabled=${on || !s} style=${`--tc:${tc(a.team)};--d:${Math.min(i, 20) * 25}ms`} onClick=${() => onPick(a.id)} title=${s ? a.name : 'No recorded arrows yet'}>
        <${Avatar} ar=${a} size=${46} /><b>${nm[0]}</b><small>${last || ' '}</small><em>${s ? f2(s.avg) : '–'}</em></button>`; }) : html`<p class="muted small">No ${BOW[bow].toLowerCase()} archer matches “${q}”.</p>`}</div></div>`;
}

export function Compare({ kind: k0, a: a0, b: b0 }) {
  const S = app.S;
  const firstBow = a0 && k0 === 'player' ? (S.A(a0).cat || 'R')[0] : 'R';
  const [kind, setKind] = useState(k0 === 'team' || k0 === 'player' ? k0 : '');
  const [bow, setBowS] = useState(firstBow);
  const [pick, setPick] = useState({ a: a0 || null, b: b0 || null });
  const [act, setAct] = useState(!a0 ? 'a' : !b0 ? 'b' : null);
  const sync = (k, p) => { const parts = ['compare', k, p.a, p.b].filter(Boolean); try { history.replaceState(null, '', '#/' + parts.map(encodeURIComponent).join('/')); } catch (e) { } };
  const go = (k, p, next) => { setPick(p); setAct(next); sync(k, p); };
  const chooseKind = k => { if (k === kind) return; setKind(k); go(k, { a: null, b: null }, 'a'); };
  const setBow = b => { if (b === bow) return; setBowS(b); go(kind, { a: null, b: null }, 'a'); };
  const onPick = id => { const side = act || (!pick.a ? 'a' : 'b'); const p = Object.assign({}, pick, { [side]: id }); go(kind, p, !p.a ? 'a' : !p.b ? 'b' : null); };
  const clear = side => go(kind, Object.assign({}, pick, { [side]: null }), side);
  const swap = () => go(kind, { a: pick.b, b: pick.a }, act === 'a' ? 'b' : act === 'b' ? 'a' : null);
  const taken = [pick.a, pick.b].filter(Boolean);
  const ready = pick.a && pick.b;
  const ICON_T = html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 19 6v5.5c0 4.3-3 7.4-7 9-4-1.6-7-4.7-7-9V6z" /><path d="M9 11.5l2 2 4-4" /></svg>`;
  const ICON_P = html`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3" /><circle cx="16.5" cy="9" r="2.5" /><path d="M3.5 19c.4-3.4 2.6-5.4 5.5-5.4s5.1 2 5.5 5.4" /><path d="M14.5 14.2c.6-.3 1.3-.5 2-.5 2.4 0 4 1.7 4.3 4.6" /></svg>`;
  return html`<div class="page cmp">
    <p class="kicker"><a href=${kind === 'player' ? '#/players' : '#/teams'}>${kind === 'player' ? 'Players' : 'Teams'}</a> · Compare</p>
    <h1 class="pt">Compare</h1>
    <div class="cmp-kind" role="radiogroup" aria-label="What to compare">
      <button type="button" role="radio" aria-checked=${kind === 'team'} class=${cls(kind === 'team' && 'on')} onClick=${() => chooseKind('team')}>${ICON_T}<b>Teams</b><small>Results, sets and arrows by bow</small></button>
      <button type="button" role="radio" aria-checked=${kind === 'player'} class=${cls(kind === 'player' && 'on')} onClick=${() => chooseKind('player')}>${ICON_P}<b>Players</b><small>Averages, grouping and pressure</small></button>
    </div>
    ${!kind ? html`<p class="muted cmp-start">Pick what to compare first.</p>` : html`
      <div class="cmp-slots">
        <${Slot} kind=${kind} id=${pick.a} side="a" active=${act === 'a'} onTap=${() => setAct(act === 'a' && pick.a ? null : 'a')} onClear=${() => clear('a')} />
        <button type="button" class=${cls('cmp-vs', pick.a && pick.b && 'ready')} onClick=${swap} disabled=${!pick.a && !pick.b} title="Swap sides" aria-label="Swap sides"><b>VS</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h11l-3-3M17 16H6l3 3" /></svg></button>
        <${Slot} kind=${kind} id=${pick.b} side="b" active=${act === 'b'} onTap=${() => setAct(act === 'b' && pick.b ? null : 'b')} onClear=${() => clear('b')} />
      </div>
      ${act ? html`<div class="panel cmp-picker"><p class="cmp-ask">${act === 'a' ? 'First' : 'Second'} ${kind === 'team' ? 'team' : BOW[bow].toLowerCase() + ' archer'}</p>
        ${kind === 'team' ? html`<${TeamPicker} taken=${taken} onPick=${onPick} />` : html`<${PlayerPicker} bow=${bow} setBow=${setBow} taken=${taken} onPick=${onPick} key=${bow} />`}</div>` : ''}
      ${ready ? (kind === 'team' ? html`<${TeamCompare} S=${S} a=${pick.a} b=${pick.b} key=${pick.a + pick.b} />` : html`<${PlayerCompare} S=${S} a=${pick.a} b=${pick.b} key=${pick.a + pick.b} />`) : ''}
    `}
  </div>`;
}
