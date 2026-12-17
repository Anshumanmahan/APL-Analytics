/* Points dropped by recurvers and compounders: out of a possible 10 for every set arrow, for a match (both teams)
   and for a team across its matches. Recurve and compound are never added together. An arrow not shot in time
   counts as all 10 dropped here (and is named), as on the player page. */
import { html } from '../../vendor/preact-htm.js';
import { TEAMS, sideOf } from '../lib/season.js';
import { f2, tc, matchTitle, Team } from '../lib/ui.js';
import { Table } from './common.js';

const BOW = [['R', 'Recurve'], ['C', 'Compound']];
const blank = () => ({ got: 0, poss: 0, n: 0, to: 0 });

/* set arrows of one side of a match, split by the bow of the archer who shot (or should have shot) them */
export function bowDrops(S, m, side) {
  const o = { R: blank(), C: blank() };
  m.arrows.forEach(a => {
    if (a.ph !== 'S' || a.t !== side || !a.a || !(a.to || a.s != null)) return;
    const b = (S.A(a.a).cat || '')[0]; if (!o[b]) return;
    const r = o[b]; r.n++; r.poss += 10; r.got += a.to ? 0 : a.s; if (a.to) r.to++;
  });
  return o;
}
const add = (x, y) => ({ got: x.got + y.got, poss: x.poss + y.poss, n: x.n + y.n, to: x.to + y.to });
const per = r => (r.n ? (r.poss - r.got) / r.n : null); // points dropped an arrow

/* season totals for every team, by bow */
export function teamBowDrops(S) {
  const t = Object.fromEntries(TEAMS.map(c => [c, { R: blank(), C: blank(), m: 0 }]));
  S.matches.forEach(m => ['A', 'B'].forEach(s => { const c = m.teams[s]; if (!t[c]) return; const d = bowDrops(S, m, s); if (!d.R.n && !d.C.n) return;
    t[c].R = add(t[c].R, d.R); t[c].C = add(t[c].C, d.C); t[c].m++; }));
  return t;
}

const Bar = ({ r, color }) => html`<span class="dr-bar" style=${`--k:${(100 * r.got / r.poss).toFixed(1)}%;--tc:${color}`}><i></i></span>`;
const Val = ({ r }) => html`<span class="dr-v"><b>−${r.poss - r.got}</b><small class="muted"> of ${r.poss}</small>${r.to ? html`<small class="bd-to">${r.to} not shot</small>` : ''}</span>`;
const Key = () => html`<p class="dr-key small"><span><i class="k"></i>Points scored</span><span><i class="d"></i>Points dropped</span></p>`;

/* match page: recurve block and compound block, both teams in each */
export function MatchDrops({ S, m }) {
  const d = { A: bowDrops(S, m, 'A'), B: bowDrops(S, m, 'B') };
  if (!BOW.some(([b]) => d.A[b].n || d.B[b].n)) return html`<p class="empty">No set arrows with a named archer yet.</p>`;
  const BCOL = { R: '#3d7ff0', C: '#f08c2e' };
  // head to head per bow: each side's bar grows outwards from the middle, longer = more dropped an arrow; the cleaner side glows
  const head = s => html`<span class=${'mdx-tm' + (s === 'B' ? ' r' : '')} style=${`--tc:${tc(m.teams[s])}`}><i></i><b>${m.teams[s]}</b></span>`;
  return html`<div class="mdx">
    <div class="mdx-hd">${head('A')}<span></span>${head('B')}</div>
    ${BOW.map(([b, name]) => { const A = d.A[b], B = d.B[b]; if (!A.n && !B.n) return '';
      const pa = per(A), pb = per(B), mx = Math.max(pa || 0, pb || 0, 0.01), lo = pa != null && pb != null && pa !== pb ? (pa < pb ? 'A' : 'B') : null;
      const side = (s, r, p) => html`<span class=${'mdx-s ' + s + (lo === s ? ' best' : '')} style=${`--tc:${tc(m.teams[s])}`}>
        <span class="mdx-v">${r.n ? html`<b>−${r.poss - r.got}</b><small>/${r.poss}</small>` : html`<small>–</small>`}</span>
        <span class="mdx-bar"><i style=${`width:${r.n ? (100 * p / mx).toFixed(1) : 0}%`}></i></span>
        <span class="mdx-pa">${r.n ? f2(p) + ' an arrow' : ''}${r.to ? html` · <em>${r.to} not shot</em>` : ''}</span></span>`;
      return html`<div class="mdx-row" style=${`--bc:${BCOL[b]}`}>${side('A', A, pa)}<span class="mdx-b">${name}</span>${side('B', B, pb)}</div>`; })}
  </div>`;
}

/* team page: two bow tiles for the season, then one row per match (league matches numbered, playoffs by stage name) */
const BC = { R: '#3d7ff0', C: '#f08c2e' };
export function TeamDrops({ S, code }) {
  const rows = S.matches.filter(m => sideOf(m, code)).map(m => ({ m, d: bowDrops(S, m, sideOf(m, code)) })).filter(r => r.d.R.n || r.d.C.n);
  if (!rows.length) return html`<p class="empty">No recorded set arrows for this team yet.</p>`;
  const all = teamBowDrops(S), me = all[code];
  const rank = b => { const v = TEAMS.map(c => per(all[c][b])).filter(x => x != null).sort((x, y) => x - y); const mine = per(me[b]); return mine == null ? null : { r: 1 + v.filter(x => x < mine - 1e-9).length, of: v.length }; };
  const ord = n => n + (['st', 'nd', 'rd'][n - 1] || 'th');
  let lg = 0;
  const lab = m => (m.stage === 'League' ? `League match ${++lg}` : m.stage);
  const mx = { R: Math.max(1, ...rows.map(r => r.d.R.poss - r.d.R.got)), C: Math.max(1, ...rows.map(r => r.d.C.poss - r.d.C.got)) };
  return html`
    <div class="pd-sum">${BOW.map(([b, name]) => { const r = me[b], k = rank(b); return r.n ? html`<div class="pd-tile" style=${`--bc:${BC[b]}`}>
      <small>${name}</small><b>−${r.poss - r.got}</b><span>${f2(per(r))} an arrow</span>
      ${k ? html`<em>${ord(k.r)} of ${k.of} teams</em>` : ''}</div>` : ''; })}</div>
    <div class="pd-hd"><span></span><span style=${`color:${BC.R}`}>Recurve</span><span style=${`color:${BC.C}`}>Compound</span></div>
    <div class="pd-list">${rows.map(r => { const o = r.m.teams.A === code ? r.m.teams.B : r.m.teams.A;
      return html`<a class="pd-row" href=${'#/match/' + r.m.key} title=${matchTitle(r.m)}>
      <span class="pd-m"><b>${lab(r.m)}</b><small>v <span style=${`color:${tc(o)}`}>${o}</span></small></span>
      ${BOW.map(([b]) => { const x = r.d[b], v = x.poss - x.got; return x.n ? html`<span class="pd-c" style=${`--bc:${BC[b]}`}>
        <b>−${v}</b><i style=${`width:${(100 * v / mx[b]).toFixed(0)}%`}></i>${x.to ? html`<small>${x.to} not shot</small>` : ''}</span>` : html`<span class="pd-c muted">–</span>`; })}</a>`; })}</div>`;
}

/* teams list: every team, recurve and compound in their own columns, sortable */
export function LeagueDrops({ S }) {
  const all = teamBowDrops(S);
  const rows = TEAMS.map(c => ({ t: c, m: all[c].m, R: all[c].R, C: all[c].C, rp: per(all[c].R), cp: per(all[c].C) })).filter(r => r.m);
  if (!rows.length) return html`<p class="empty">No recorded matches yet.</p>`;
  return html`<${Table} sort="rp" dir=${1} rows=${rows} cols=${[
    ['t', 'Team', r => html`<${Team} code=${r.t} />`, { sort: r => r.t }], ['m', 'Matches', null, { num: 1, sm: 0 }],
    ['rp', 'Recurve dropped / arrow', r => (r.rp != null ? f2(r.rp) : '–'), { num: 1 }], ['rd', 'Recurve total', r => (r.R.n ? html`−${r.R.poss - r.R.got} <small class="muted">of ${r.R.poss}</small>` : '–'), { num: 1, sm: 0, sort: r => r.R.poss - r.R.got }],
    ['cp', 'Compound dropped / arrow', r => (r.cp != null ? f2(r.cp) : '–'), { num: 1 }], ['cd', 'Compound total', r => (r.C.n ? html`−${r.C.poss - r.C.got} <small class="muted">of ${r.C.poss}</small>` : '–'), { num: 1, sm: 0, sort: r => r.C.poss - r.C.got }]]} />`;
}
