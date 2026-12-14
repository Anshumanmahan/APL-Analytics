/* Dream team page: the best squad of 8 the recorded data can build under APL rules, its playing 4,
   who shoots which of the 8 arrows on the 120 s clock, the reasons for every pick, and the
   per-position rankings behind it. The numbers come from js/lib/dream.js. */
import { html, useState } from '../../vendor/preact-htm.js';
import { app, cls, f1, f2, tc } from '../lib/ui.js';
import { Avatar } from '../lib/media.js';
import { CATS, CAT_ORDER } from '../lib/rules.js';
import { CLOCK } from '../lib/season.js';
import { dreamTeam, ranking, RULES, MIN, K, LATE, BUFFER } from '../lib/dream.js';
import { CAT_COL } from './rotation.js';
import { Panel, Seg } from './common.js';
import { MyDream } from './mydream.js';

const sec = v => String(Math.round(v));
const first = ar => ar.name.split(' ')[0];
const last = ar => { const p = ar.name.split(' '); return p[p.length - 1]; };
const ONE = { RM: 'recurve man', RW: 'recurve woman', CM: 'compound man', CW: 'compound woman' };
const CAT_INK = { RM: '#fff', RW: '#04223a', CM: '#fff', CW: '#2b2000' };
const CatTag = ({ c }) => html`<span class="dt-cat" style=${`background:${CAT_COL[c]};color:${CAT_INK[c]}`}>${c}</span>`;
const signed = (v, d = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);

function Card({ a, role }) {
  const S = app.S; const ar = a.ar;
  return html`<a class=${cls('dt-card', role)} href=${'#/player/' + a.id} style=${`--tc:${tc(ar.team)};--cc:${CAT_COL[a.cat]}`}>
    <span class="dt-role">${role === 'play' ? 'Playing 4' : 'Reserve'}</span>
    <${Avatar} ar=${ar} size=${role === 'play' ? 64 : 42} />
    <span class="dt-nm"><b>${ar.name}</b><small>${S.T(ar.team).name}${a.foreign ? html` · <em class="dt-fx">Foreign · ${ar.country}</em>` : ' · India'}</small></span>
    <span class="dt-st"><span><em>${f2(a.score)}</em>rated</span><span><em>${f2(a.raw)}</em>avg</span><span><em>${sec(a.pace)}s</em>pace</span><span><em>${a.n}</em>arrows</span></span>
  </a>`;
}

/* the team's 120 s clock as one lane: a block per arrow, as wide as the seconds it takes */
function ClockLane({ set }) {
  return html`<div class="dt-lane" role="img" aria-label=${`Set plan: ${set.slots.map(s => `arrow ${s.i} ${first(s.a.ar)} ${sec(s.used)} s`).join(', ')}; ${sec(set.left)} s spare`}>
    ${set.slots.map(s => html`<div class="dt-blk" style=${`width:${(100 * s.used / CLOCK).toFixed(2)}%;background:${CAT_COL[s.cat]};color:${CAT_INK[s.cat]}`} title=${`Arrow ${s.i}: ${s.a.ar.name}, ${sec(s.used)} s, clock ${sec(s.before)} → ${sec(s.after)}`}>
      <b>${s.i}</b><small>${last(s.a.ar)}</small></div>`)}
    ${set.left > 0.2 && html`<div class="dt-spare" style=${`width:${(100 * set.left / CLOCK).toFixed(2)}%`} title=${`${sec(set.left)} s spare`}></div>`}
    <i class="dt-late" style=${`left:${(100 * (CLOCK - LATE) / CLOCK).toFixed(2)}%`}><span>last ${LATE} s</span></i>
  </div>
  <div class="dt-ticks"><span>120 s</span><span>90</span><span>60</span><span>30</span><span>0</span></div>`;
}

function Plan({ D }) {
  const set = D.set;
  return html`<div class="dt-plan">
    <${ClockLane} set=${set} />
    <ol class="dt-seq">${set.slots.map(s => html`<li style=${`--cc:${CAT_COL[s.cat]}`}>
      <span class="dt-no">${s.i}</span><${CatTag} c=${s.cat} /><a href=${'#/player/' + s.a.id}>${s.a.ar.name}</a>
      <span class="dt-clk">${sec(s.before)} → ${sec(s.after)} s</span><span class="dt-exp">${f2(s.exp)}</span></li>`)}</ol>
    <p class="muted small">Clock before → after each arrow; right: expected score.</p>
  </div>`;
}

/* ---------- the key reasons, one line each ---------- */
function Why({ D }) {
  const set = D.set, lastA = set.slots[7].a;
  const g = D.gain.filter(x => x.d != null && (D.line[x.cat].foreign || D.reserves[x.cat].foreign) && (D.line[x.cat] === x.f || D.reserves[x.cat] === x.f));
  const sw = D.swaps.filter(s => s.v).sort((x, y) => (D.set.total - x.v.total) - (D.set.total - y.v.total))[0];
  return html`<ul class="dt-why">
    ${g.length ? html`<li><b>Foreign picks:</b> ${g.map((x, i) => html`${i ? ', ' : ''}<${CatTag} c=${x.cat} /> ${x.f.ar.name} (${signed(x.d)} over the best Indian)`)}.</li>` : ''}
    ${sw ? html`<li><b>Playing 4:</b> any swap with a reserve lowers the set; the closest is ${sw.cat} (${signed(sw.v.total - D.set.total)}).</li>` : ''}
    <li><b>Order:</b> ${set.cats.map((c, i) => html`${i ? ' → ' : ''}<${CatTag} c=${c} />`)}, nobody shoots twice in a row, <b>${sec(set.left)} s</b> spare.</li>
    <li><b>Last arrow:</b> ${lastA.ar.name} (${sec(lastA.pace)} s an arrow${lastA.lateN ? `, ${f2(lastA.lateRaw)} with ${LATE} s or less left` : ''}).</li>
    ${D.real && D.realSet ? html`<li><b>Vs the league's usual order:</b> ${signed(set.total - D.realSet.total)} a set.</li>` : ''}
  </ul>`;
}

/* ---------- best at each position ---------- */
function Rankings({ D }) {
  const [cat, setCat] = useState('RM'); const [by, setBy] = useState('time');
  const rows = ranking(D.R, cat, by === 'time');
  const pick = id => (D.line[cat].id === id ? 'play' : D.reserves[cat].id === id ? 'res' : '');
  return html`<div class="dt-rank">
    <div class="dt-filters">
      <div class="seg" role="radiogroup" aria-label="Category">${CAT_ORDER.map(c => html`<button type="button" role="radio" aria-checked=${cat === c} class=${cls(cat === c && 'on')} style=${`--cc:${CAT_COL[c]}`} onClick=${() => setCat(c)}><i class="dt-dot"></i>${CATS[c]}</button>`)}</div>
      <${Seg} label="Rank by" small opts=${[['time', 'Score + time'], ['score', 'Score only']]} value=${by} onPick=${setBy} />
    </div>
    <div class="tbl"><table><thead><tr><th class="n">#</th><th>Archer</th><th class="n">Arrows</th><th class="n">Avg</th><th class="n">Rated</th><th class="n">Pace</th><th class="n">Last ${LATE} s</th><th class="n">${by === 'time' ? 'Value' : 'Rated'}</th><th></th></tr></thead><tbody>
      ${rows.map((a, i) => { const p = pick(a.id); return html`<tr class=${cls(p && 'dt-on', a.n < MIN && 'dt-thin')}>
        <td class="n">${i + 1}</td>
        <td><a class="dt-who" href=${'#/player/' + a.id} style=${`--tc:${tc(a.ar.team)}`}><${Avatar} ar=${a.ar} size=${26} /><span>${a.ar.name}<small>${a.ar.team}${a.foreign ? ' · ' + a.ar.country : ''}</small></span></a></td>
        <td class="n">${a.n}</td><td class="n">${f2(a.raw)}</td><td class="n">${f2(a.score)}</td><td class="n">${sec(a.pace)} s</td>
        <td class="n">${a.lateN ? html`${f2(a.lateRaw)} <small class="muted">(${a.lateN})</small>` : html`<span class="muted">–</span>`}</td>
        <td class="n"><b>${f2(a.value)}</b></td>
        <td>${p === 'play' ? html`<span class="dt-badge">Playing</span>` : p === 'res' ? html`<span class="dt-badge res">Reserve</span>` : a.n < MIN ? html`<span class="muted small">under ${MIN} arrows</span>` : ''}</td></tr>`; })}
    </tbody></table></div>
    <p class="muted small">${by === 'time' ? `Value = rated score minus a penalty for pace slower than ${sec(CLOCK / 8)} s an arrow.` : 'Rated score only.'} Rated = arrow average adjusted for small samples.</p>
  </div>`;
}

let memo = { S: null, D: null };
export function DreamTeam({ mode = 'data' }) {
  const [showRes, setRes] = useState(false);
  const S = app.S; if (memo.S !== S) memo = { S, D: dreamTeam(S) }; const D = memo.D;
  const rec = S.matches.filter(m => m.src === 'recorded').length;
  if (D.empty) return html`<div class="page"><h1 class="pt">Dream team</h1><p class="empty">Not enough recorded arrows yet to pick two archers in every category.</p></div>`;
  const nf4 = CAT_ORDER.filter(c => D.line[c].foreign).length;
  const nf = CAT_ORDER.reduce((x, c) => x + (D.line[c].foreign ? 1 : 0) + (D.reserves[c].foreign ? 1 : 0), 0);
  return html`<div class="page dt">
    <h1 class="pt">Dream team</h1>
    <div class="md-mode"><${Seg} label="Dream team" opts=${[['data', "Anshuman's team"], ['mine', 'Make your own']]} value=${mode} onPick=${v => { location.hash = v === 'mine' ? '#/dream/mine' : '#/dream'; }} /></div>
    ${mode === 'mine' ? html`<p class="lead">Pick your own playing 4 and see how it stacks up against Anshuman's team.</p><${MyDream} D=${D} />` : html`
    <p class="lead">The strongest squad the ${rec} recorded matches can build.</p>
    <a class="md-cta" href="#/dream/mine"><b>Think you can beat it?</b><span>Make your own dream team and compare it with this one</span><i aria-hidden="true">→</i></a>

    <${Panel} title="Playing 4">
      <div class="dt-grid">${CAT_ORDER.map(c => html`<div class="dt-col" style=${`--cc:${CAT_COL[c]}`}>
        <h3><${CatTag} c=${c} /> ${CATS[c]}</h3>
        <${Card} a=${D.line[c]} role="play" />${showRes ? html`<${Card} a=${D.reserves[c]} role="res" />` : ''}</div>`)}</div>
      <button type="button" class="md-btn dt-resbtn" aria-expanded=${showRes} onClick=${() => setRes(!showRes)}>${showRes ? 'Hide reserves' : 'Show reserves'}</button>
      <div class="dt-tiles">
        <div><em>${f2(D.set.total)}</em><span>expected set total</span><small>${D.avgSet ? `real teams average ${f1(D.avgSet.avg)} (best ${D.avgSet.best})` : ''}</small></div>
        <div><em>${sec(D.set.used)} s</em><span>of the ${CLOCK} s clock</span><small>${sec(D.set.left)} s spare, keeps ≥ ${BUFFER} s</small></div>
        <div><em>${nf4} + ${4 - nf4}</em><span>foreign + Indian</span><small>in the playing 4</small></div>
      </div>
    </${Panel}>

    <${Panel} title="Who shoots when"><${Plan} D=${D} /></${Panel}>

    <${Panel} title="Why this team"><${Why} D=${D} /></${Panel}>

    <${Panel} title="Best at each position"><${Rankings} D=${D} /></${Panel}>
    `}
  </div>`;
}
