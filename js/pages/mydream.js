/* Make your own dream team: the visitor picks a playing 4 (one archer per category, at most 1 foreign man and
   1 foreign woman), then compares it with Anshuman's team (the data-backed dream team's playing 4) on the same
   scoreboard as Compare teams / players.
   Both teams are rated by the same model (js/lib/dream.js) and both get their own best order on the 120 s clock.
   Recurve and compound are never added together: every arrow number is per category or per bow.
   The picks are kept in this browser only (localStorage); nothing is sent anywhere. */
import { html, useState } from '../../vendor/preact-htm.js';
import { app, cls, f1, f2, pct, tc } from '../lib/ui.js';
import { Avatar } from '../lib/media.js';
import { CATS, CAT_ORDER } from '../lib/rules.js';
import { CLOCK } from '../lib/season.js';
import { bestOrder, RULES, LATE } from '../lib/dream.js';
import { awardsOf } from '../lib/aotd.js';
import { CAT_COL } from './rotation.js';
import { Board, invert } from './compare.js';

const KEY = 'apl.mydream.v2';
const CAT_INK = { RM: '#fff', RW: '#04223a', CM: '#fff', CW: '#2b2000' };
const CatTag = ({ c }) => html`<span class="dt-cat" style=${`background:${CAT_COL[c]};color:${CAT_INK[c]}`}>${c}</span>`;
const sec = v => String(Math.round(v));
const first = ar => ar.name.split(' ')[0];
const lastN = ar => { const p = ar.name.split(' '); return p[p.length - 1]; };
const blank = () => ({ pick: {} });
function load() { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.pick) return v; } catch (e) { } return blank(); }
function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } }

const fx = (a, g) => a && a.foreign && a.cat[1] === g;
/* rule checks: 4 picked, at most 1 foreign man and 1 foreign woman */
function check(T, byId) {
  const all = CAT_ORDER.map(c => byId[T.pick[c]]).filter(Boolean);
  const fm = all.filter(a => fx(a, 'M')).length, fw = all.filter(a => fx(a, 'W')).length;
  return [
    { ok: all.length === 4, t: `${all.length} of 4 picked (one in each category)` },
    { ok: fm <= RULES.foreignMen, t: `${fm} foreign man (max ${RULES.foreignMen})` },
    { ok: fw <= RULES.foreignWomen, t: `${fw} foreign woman (max ${RULES.foreignWomen})` }];
}
/* would picking a put a second foreign man or woman in? (the other category of the same gender holds one) */
function blocked(T, byId, a) {
  if (!a.foreign) return false; const g = a.cat[1];
  return CAT_ORDER.some(c => c !== a.cat && c[1] === g && fx(byId[T.pick[c]], g));
}

/* ---------- picking: tap a slot, its archers open right below it as compact chips ---------- */
const ONE = { RM: 'recurve man', RW: 'recurve woman', CM: 'compound man', CW: 'compound woman' };
function Opts({ D, T, byId, cat, choose }) {
  const pool = D.R.archers.filter(a => a.cat === cat).sort((x, y) => y.score - x.score); const cur = T.pick[cat];
  return html`<div class="md-opts" style=${`--cc:${CAT_COL[cat]}`} role="group" aria-label=${`Pick a ${ONE[cat]}`}>
    ${pool.map(a => { const on = cur === a.id; const no = !on && blocked(T, byId, a);
      return html`<button type="button" class=${cls('md-opt', on && 'on')} disabled=${no} aria-pressed=${on} title=${no ? `You already have a foreign ${a.cat[1] === 'M' ? 'man' : 'woman'}` : a.ar.name} style=${`--tc:${tc(a.ar.team)}`} onClick=${() => choose(cat, a.id)}>
        <${Avatar} ar=${a.ar} size=${28} /><span class="md-on"><b>${a.ar.name}</b><small>${a.foreign ? html`<em class="dt-fx">${a.ar.country}</em>` : 'India'} · ${a.ar.team}</small></span><span class="md-os">${f2(a.score)}</span></button>`; })}
  </div>`;
}
function Squad({ D, T, set, byId }) {
  const [open, setOpen] = useState(() => CAT_ORDER.find(c => !T.pick[c]) || null);
  const choose = (c, id) => {
    const pick = Object.assign({}, T.pick, { [c]: T.pick[c] === id ? null : id }); set({ pick });
    if (T.pick[c] !== id) setOpen(CAT_ORDER.find(k => !pick[k]) || null);
  };
  return html`<div class="md-squad">${CAT_ORDER.flatMap(c => { const a = byId[T.pick[c]]; const isOpen = open === c;
    const slot = html`<button type="button" class=${cls('md-slot', a && 'play', !a && 'empty', isOpen && 'open')} style=${`--cc:${CAT_COL[c]};--tc:${a ? tc(a.ar.team) : 'var(--line)'}`} aria-expanded=${isOpen} onClick=${() => setOpen(isOpen ? null : c)}>
      <${CatTag} c=${c} />
      ${a ? html`<${Avatar} ar=${a.ar} size=${34} /><span class="md-sn"><b>${a.ar.name}</b><small>${a.foreign ? a.ar.country : 'India'} · ${f2(a.score)}</small></span>`
        : html`<span class="md-sn"><b>Pick a ${ONE[c]}</b><small>Tap to choose</small></span>`}
      <i class="md-chev" aria-hidden="true">${isOpen ? '▴' : '▾'}</i></button>`;
    return isOpen ? [slot, html`<${Opts} D=${D} T=${T} byId=${byId} cat=${c} choose=${choose} />`] : [slot]; })}</div>`;
}

/* ---------- comparison numbers ---------- */
function teamNums(S, line, R) {
  const set = bestOrder(line, R);
  const play = CAT_ORDER.map(c => line[c]);
  const pooled = (l, b) => { const x = l.filter(a => a.bow === b); const n = x.reduce((s, a) => s + a.n, 0);
    return { n, avg: n ? x.reduce((s, a) => s + a.raw * a.n, 0) / n : null, ten: n ? x.reduce((s, a) => s + a.tens, 0) / n : null,
      pace: x.length ? x.reduce((s, a) => s + a.pace, 0) / x.length : null }; };
  return { set, line, R: pooled(play, 'R'), C: pooled(play, 'C'),
    late: play.reduce((s, a) => s + a.lateDelta, 0) / play.length, arrows: play.reduce((s, a) => s + a.n, 0),
    aotd: play.reduce((s, a) => s + awardsOf(S, a.id).length, 0) };
}

function Lane({ set, label }) {
  return html`<div class="md-lane"><small class="muted">${label}</small><div class="dt-lane md-lane-bar" role="img" aria-label=${`${label}: ${set.slots.map(s => `${s.i} ${first(s.a.ar)}`).join(', ')}`}>
    ${set.slots.map(s => html`<div class="dt-blk" style=${`width:${(100 * s.used / CLOCK).toFixed(2)}%;background:${CAT_COL[s.cat]};color:${CAT_INK[s.cat]}`} title=${`Arrow ${s.i}: ${s.a.ar.name}, ${sec(s.used)} s`}><b>${s.i}</b><small>${lastN(s.a.ar)}</small></div>`)}
    ${set.left > 0.2 ? html`<div class="dt-spare" style=${`width:${(100 * set.left / CLOCK).toFixed(2)}%`}></div>` : ''}</div>
    <span class="md-lane-t"><b>${f2(set.total)}</b> a set · ${sec(set.left)} s spare</span></div>`;
}

function Versus({ D, U }) {
  const S = app.S; const ca = 'var(--cyan)', cb = 'var(--gold)';
  const nm = a => html`<small>${lastN(a.ar)}</small>`;
  const groups = [
    { title: 'One set on the 120 s clock', rows: [
      { label: 'Expected set total', a: U.set.total, b: D.set.total, better: 1, fmt: f2, lo: 72 },
      { label: 'Seconds spare', a: U.set.left, b: D.set.left, better: 1, fmt: v => sec(v) + ' s' },
      { label: 'Seconds hurried', a: U.set.hurried, b: D.set.hurried, better: -1, fmt: v => sec(v) + ' s', hint: 'shot faster than their pace' } ] },
    { title: 'Rated points an arrow', rows: CAT_ORDER.map(c => ({ label: html`<span>${CATS[c]}</span><small>${lastN(U.line[c].ar)} v ${lastN(D.line[c].ar)}</small>`,
      a: U.line[c].score, b: D.line[c].score, better: 1, fmt: f2, lo: c[0] === 'C' ? 9 : 8 })) },
    { title: 'Recurve arrows', rows: [
      { label: 'Arrow average', a: U.R.avg, b: D.R.avg, better: 1, fmt: f2, lo: 8 },
      { label: html`<i class="nc">10s</i>`, a: U.R.ten, b: D.R.ten, better: 1, fmt: v => pct(v) },
      { label: 'Pace an arrow', a: U.R.pace, b: D.R.pace, better: 0, fmt: v => f1(v) + ' s' } ] },
    { title: 'Compound arrows', rows: [
      { label: 'Arrow average', a: U.C.avg, b: D.C.avg, better: 1, fmt: f2, lo: 9 },
      { label: html`<i class="nc">10s</i>`, a: U.C.ten, b: D.C.ten, better: 1, fmt: v => pct(v) },
      { label: 'Pace an arrow', a: U.C.pace, b: D.C.pace, better: 0, fmt: v => f1(v) + ' s' } ] },
    { title: 'Experience and nerve', rows: [
      { label: html`<span>With ${LATE} s or less left</span><small>against their own average</small>`, a: U.late, b: D.late, better: 1, fmt: v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2), lo: Math.min(U.late, D.late, 0) - 0.2 },
      { label: 'Recorded arrows', a: U.arrows, b: D.arrows, better: 1, hint: 'experience' },
      { label: 'Archer of the Day awards', a: U.aotd, b: D.aotd, better: 1 } ] }];
  invert(groups);
  const d = U.set.total - D.set.total;
  return html`<div class="md-vs">
    <p class="lead small md-verdict">${Math.abs(d) < 0.005 ? "Dead level: your team is expected to score the same set total as Anshuman's." : d > 0 ? html`Your team is expected to score <b>${f2(d)}</b> more a set than Anshuman's. Nice pick.` : html`Anshuman's team is expected to score <b>${f2(-d)}</b> more a set than yours.`}</p>
    <${Board} groups=${groups} ca=${ca} cb=${cb} na="Your team" nb="Anshuman's team" ma=${html`<span class="md-badge you">You</span>`} mb=${html`<span class="md-badge us">A</span>`} />
    <div class="md-lanes"><${Lane} set=${U.set} label="Your best order" /><${Lane} set=${D.set} label="Anshuman's team order" /></div>
    <p class="muted small">Both teams are rated the same way: arrow average adjusted for small samples, each archer's pace and their scoring with ${LATE} s or less left. Each team gets the best order it can shoot on the 120 s clock. Recurve and compound are never added together.</p>
  </div>`;
}

export function MyDream({ D }) {
  const S = app.S; const [T, setT] = useState(load); const [show, setShow] = useState(false);
  const byId = Object.fromEntries(D.R.archers.map(a => [a.id, a]));
  CAT_ORDER.forEach(c => { if (T.pick[c] && !byId[T.pick[c]]) T.pick[c] = null; }); // data changed: drop unknown picks
  const set = v => { setT(v); save(v); };
  const rules = check(T, byId); const ok = rules.every(r => r.ok);
  const copyOurs = () => set({ pick: Object.fromEntries(CAT_ORDER.map(c => [c, D.line[c].id])) });
  const U = ok ? teamNums(S, Object.fromEntries(CAT_ORDER.map(c => [c, byId[T.pick[c]]])), D.R) : null;
  const O = teamNums(S, D.line, D.R);
  const same = ok && CAT_ORDER.every(c => T.pick[c] === D.line[c].id);
  return html`<div class="md">
    <section class="panel"><h2>Your playing 4</h2>
      <${Squad} D=${D} T=${T} set=${set} byId=${byId} key=${CAT_ORDER.map(c => T.pick[c] ? 1 : 0).join('') === '0000' ? 'e' : 's'} />
      <ul class="md-rules">${rules.map(r => html`<li class=${r.ok ? 'ok' : 'no'}><i aria-hidden="true">${r.ok ? '✓' : '•'}</i>${r.t}</li>`)}</ul>
      <div class="md-acts">
        <button type="button" class="md-go" disabled=${!ok} onClick=${() => { setShow(true); setTimeout(() => { try { document.getElementById('md-vs').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } }, 30); }}>Compare with Anshuman's team</button>
        <button type="button" class="md-btn" onClick=${() => { set(blank()); setShow(false); }}>Clear</button>
        <button type="button" class="md-btn" onClick=${copyOurs}>Start from Anshuman's</button>
      </div>
    </section>
    ${show && ok ? html`<section class="panel" id="md-vs"><h2>Your team vs Anshuman's team</h2>${same ? html`<p class="muted small">You picked exactly Anshuman's team, so everything is level. Swap someone in to see the difference.</p>` : ''}<${Versus} D=${O} U=${U} /></section>` : ''}
  </div>`;
}
