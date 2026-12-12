/* Make your own dream team: the visitor picks a squad of 8 under the same APL rules as the data dream team
   (2 per category, 1 foreign man + 1 foreign woman + 6 Indian, a playing 4 with at least one foreign archer),
   then compares it with the data-backed dream team on the same scoreboard as Compare teams / players.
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

const KEY = 'apl.mydream.v1';
const CAT_INK = { RM: '#fff', RW: '#04223a', CM: '#fff', CW: '#2b2000' };
const CatTag = ({ c }) => html`<span class="dt-cat" style=${`background:${CAT_COL[c]};color:${CAT_INK[c]}`}>${c}</span>`;
const sec = v => String(Math.round(v));
const first = ar => ar.name.split(' ')[0];
const lastN = ar => { const p = ar.name.split(' '); return p[p.length - 1]; };
const blank = () => ({ picks: Object.fromEntries(CAT_ORDER.map(c => [c, []])), play: {} });
function load() { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.picks) return v; } catch (e) { } return blank(); }
function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } }

/* rule checks for a pick: what is still missing, in plain words */
function check(T, byId) {
  const all = CAT_ORDER.flatMap(c => T.picks[c]).map(id => byId[id]).filter(Boolean);
  const fm = all.filter(a => a.foreign && a.cat[1] === 'M').length, fw = all.filter(a => a.foreign && a.cat[1] === 'W').length;
  const playF = CAT_ORDER.filter(c => T.play[c] && byId[T.play[c]] && byId[T.play[c]].foreign).length;
  return [
    { ok: all.length === RULES.squad, t: `${all.length} of ${RULES.squad} picked (2 in each category)` },
    { ok: fm === RULES.foreignMen, t: `${fm} of ${RULES.foreignMen} foreign man` },
    { ok: fw === RULES.foreignWomen, t: `${fw} of ${RULES.foreignWomen} foreign woman` },
    { ok: all.length - fm - fw === RULES.indian, t: `${all.length - fm - fw} of ${RULES.indian} Indian` },
    { ok: playF >= RULES.foreignInPlay, t: `at least ${RULES.foreignInPlay} foreign archer in the playing 4` }];
}

/* ---------- the picker ---------- */
function Picker({ D, T, set, byId }) {
  const S = app.S; const [cat, setCat] = useState('RM');
  const pool = D.R.archers.filter(a => a.cat === cat).sort((x, y) => y.score - x.score);
  const mine = T.picks[cat];
  const toggle = id => {
    const l = mine.includes(id) ? mine.filter(x => x !== id) : mine.length >= RULES.perCat ? mine : [...mine, id];
    const play = Object.assign({}, T.play);
    if (!l.includes(play[cat])) play[cat] = l[0] || null;
    set({ picks: Object.assign({}, T.picks, { [cat]: l }), play });
  };
  return html`<div class="md-pick">
    <div class="md-cats" role="tablist" aria-label="Category">${CAT_ORDER.map(c => html`<button type="button" role="tab" aria-selected=${cat === c} class=${cls('md-cat', cat === c && 'on')} style=${`--cc:${CAT_COL[c]}`} onClick=${() => setCat(c)}>
      <${CatTag} c=${c} /><span>${CATS[c]}</span><b class=${cls(T.picks[c].length === 2 && 'full')}>${T.picks[c].length}/2</b></button>`)}</div>
    <p class="muted small md-hint">Tap two ${CATS[cat].toLowerCase()}. ${mine.length >= 2 ? 'Tap a picked archer to drop them.' : ''}</p>
    <div class="md-chips">${pool.map(a => { const on = mine.includes(a.id); const full = !on && mine.length >= 2;
      return html`<button type="button" class=${cls('md-chip', on && 'on')} disabled=${full} aria-pressed=${on} style=${`--tc:${tc(a.ar.team)};--cc:${CAT_COL[cat]}`} onClick=${() => toggle(a.id)}>
        <${Avatar} ar=${a.ar} size=${36} /><span class="md-cn"><b>${a.ar.name}</b><small>${a.ar.team}${a.foreign ? html` · <em class="dt-fx">${a.ar.country}</em>` : ' · India'} · ${a.n} arrows</small></span>
        <span class="md-cv"><b>${f2(a.score)}</b><small>rated</small></span>${on ? html`<i class="md-tick" aria-hidden="true">✓</i>` : ''}</button>`; })}</div>
  </div>`;
}

/* the 8 slots: two per category, the playing one marked; tap the star to choose who plays */
function Squad({ T, set, byId }) {
  const setPlay = (c, id) => set({ picks: T.picks, play: Object.assign({}, T.play, { [c]: id }) });
  return html`<div class="md-squad">${CAT_ORDER.map(c => html`<div class="md-col" style=${`--cc:${CAT_COL[c]}`}><h3><${CatTag} c=${c} /> ${CATS[c]}</h3>
    ${[0, 1].map(i => { const id = T.picks[c][i]; const a = id && byId[id];
      if (!a) return html`<div class="md-slot empty"><span>Pick a ${CATS[c].toLowerCase().replace(/s$/, '').replace(/men$/, 'man').replace(/women$/, 'woman')}</span></div>`;
      const playing = T.play[c] === id;
      return html`<div class=${cls('md-slot', playing && 'play')} style=${`--tc:${tc(a.ar.team)}`}>
        <${Avatar} ar=${a.ar} size=${34} /><span class="md-sn"><b>${a.ar.name}</b><small>${a.foreign ? a.ar.country : 'India'} · ${f2(a.score)}</small></span>
        <button type="button" class=${cls('md-star', playing && 'on')} aria-pressed=${playing} title=${playing ? 'In the playing 4' : 'Put in the playing 4'} onClick=${() => setPlay(c, id)}>${playing ? 'Playing' : 'Reserve'}</button></div>`; })}</div>`)}</div>`;
}

/* ---------- comparison numbers ---------- */
function teamNums(S, line, reserves, R) {
  const set = bestOrder(line, R);
  const play = CAT_ORDER.map(c => line[c]); const res = CAT_ORDER.map(c => reserves[c]);
  const pooled = (l, b) => { const x = l.filter(a => a.bow === b); const n = x.reduce((s, a) => s + a.n, 0);
    return { n, avg: n ? x.reduce((s, a) => s + a.raw * a.n, 0) / n : null, ten: n ? x.reduce((s, a) => s + a.tens, 0) / n : null,
      pace: x.length ? x.reduce((s, a) => s + a.pace, 0) / x.length : null, rated: x.length ? x.reduce((s, a) => s + a.score, 0) / x.length : null }; };
  const squad = [...play, ...res];
  return { set, line, reserves, R: pooled(play, 'R'), C: pooled(play, 'C'), bR: pooled(res, 'R'), bC: pooled(res, 'C'),
    late: play.reduce((s, a) => s + a.lateDelta, 0) / play.length, arrows: squad.reduce((s, a) => s + a.n, 0),
    aotd: squad.reduce((s, a) => s + awardsOf(S, a.id).length, 0), nf: squad.filter(a => a.foreign).length };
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
    { title: 'Playing 4, rated points an arrow', rows: CAT_ORDER.map(c => ({ label: html`<span>${CATS[c]}</span><small>${lastN(U.line[c].ar)} v ${lastN(D.line[c].ar)}</small>`,
      a: U.line[c].score, b: D.line[c].score, better: 1, fmt: f2, lo: c[0] === 'C' ? 9 : 8 })) },
    { title: 'Recurve arrows (playing pair)', rows: [
      { label: 'Arrow average', a: U.R.avg, b: D.R.avg, better: 1, fmt: f2, lo: 8 },
      { label: html`<i class="nc">10s</i>`, a: U.R.ten, b: D.R.ten, better: 1, fmt: v => pct(v) },
      { label: 'Pace an arrow', a: U.R.pace, b: D.R.pace, better: 0, fmt: v => f1(v) + ' s' } ] },
    { title: 'Compound arrows (playing pair)', rows: [
      { label: 'Arrow average', a: U.C.avg, b: D.C.avg, better: 1, fmt: f2, lo: 9 },
      { label: html`<i class="nc">10s</i>`, a: U.C.ten, b: D.C.ten, better: 1, fmt: v => pct(v) },
      { label: 'Pace an arrow', a: U.C.pace, b: D.C.pace, better: 0, fmt: v => f1(v) + ' s' } ] },
    { title: 'Bench and squad', rows: [
      { label: 'Recurve reserves, rated', a: U.bR.rated, b: D.bR.rated, better: 1, fmt: f2, lo: 8 },
      { label: 'Compound reserves, rated', a: U.bC.rated, b: D.bC.rated, better: 1, fmt: f2, lo: 9 },
      { label: html`<span>With ${LATE} s or less left</span><small>against their own average</small>`, a: U.late, b: D.late, better: 1, fmt: v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2), lo: Math.min(U.late, D.late, 0) - 0.2 },
      { label: 'Recorded arrows in the squad', a: U.arrows, b: D.arrows, better: 1, hint: 'experience' },
      { label: 'Archer of the Day awards', a: U.aotd, b: D.aotd, better: 1 } ] }];
  invert(groups);
  const d = U.set.total - D.set.total;
  return html`<div class="md-vs">
    <p class="lead small md-verdict">${Math.abs(d) < 0.005 ? 'Dead level: your playing 4 is expected to score the same set total as ours.' : d > 0 ? html`Your team is expected to score <b>${f2(d)}</b> more a set than ours. Nice pick.` : html`Ours is expected to score <b>${f2(-d)}</b> more a set than yours.`}</p>
    <${Board} groups=${groups} ca=${ca} cb=${cb} na="Your team" nb="Data dream team" ma=${html`<span class="md-badge you">You</span>`} mb=${html`<span class="md-badge us">Data</span>`} />
    <div class="md-lanes"><${Lane} set=${U.set} label="Your best order" /><${Lane} set=${D.set} label="Data dream team's order" /></div>
    <p class="muted small">Both teams are rated the same way: arrow average adjusted for small samples, each archer's pace and their scoring with ${LATE} s or less left. Each team gets the best order it can shoot on the 120 s clock. Recurve and compound are never added together.</p>
  </div>`;
}

export function MyDream({ D }) {
  const S = app.S; const [T, setT] = useState(load); const [show, setShow] = useState(false);
  const byId = Object.fromEntries(D.R.archers.map(a => [a.id, a]));
  // drop any pick that no longer has a rating (data changed) so the page never breaks
  CAT_ORDER.forEach(c => { T.picks[c] = (T.picks[c] || []).filter(id => byId[id]); if (T.play[c] && !byId[T.play[c]]) T.play[c] = T.picks[c][0] || null; });
  const set = v => { setT(v); save(v); };
  const rules = check(T, byId); const ok = rules.every(r => r.ok);
  const copyOurs = () => set({ picks: Object.fromEntries(CAT_ORDER.map(c => [c, [D.line[c].id, D.reserves[c].id]])), play: Object.fromEntries(CAT_ORDER.map(c => [c, D.line[c].id])) });
  const U = ok ? teamNums(S, Object.fromEntries(CAT_ORDER.map(c => [c, byId[T.play[c]]])), Object.fromEntries(CAT_ORDER.map(c => [c, byId[T.picks[c].find(id => id !== T.play[c])]])), D.R) : null;
  const O = teamNums(S, D.line, D.reserves, D.R);
  const same = ok && CAT_ORDER.every(c => T.play[c] === D.line[c].id && T.picks[c].includes(D.reserves[c].id));
  return html`<div class="md">
    <section class="panel"><h2>Your squad</h2><p class="muted">Same rules as ours: two archers in each category, ${RULES.foreignMen} foreign man and ${RULES.foreignWomen} foreign woman, the other ${RULES.indian} Indian, and at least ${RULES.foreignInPlay} foreign archer in the playing 4. Your picks stay in this browser.</p>
      <${Squad} T=${T} set=${set} byId=${byId} />
      <ul class="md-rules">${rules.map(r => html`<li class=${r.ok ? 'ok' : 'no'}><i aria-hidden="true">${r.ok ? '✓' : '•'}</i>${r.t}</li>`)}</ul>
      <div class="md-acts">
        <button type="button" class="md-go" disabled=${!ok} onClick=${() => { setShow(true); setTimeout(() => { try { document.getElementById('md-vs').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } }, 30); }}>Compare with our dream team</button>
        <button type="button" class="md-btn" onClick=${() => { set(blank()); setShow(false); }}>Clear</button>
        <button type="button" class="md-btn" onClick=${copyOurs}>Start from ours</button>
      </div>
    </section>
    <section class="panel"><h2>Pick your archers</h2><p class="muted">Every archer with recorded arrows, best rated first. Rated = arrow average adjusted for small samples.</p>
      <${Picker} D=${D} T=${T} set=${set} byId=${byId} /></section>
    ${show && ok ? html`<section class="panel" id="md-vs"><h2>Your team vs the data dream team</h2>${same ? html`<p class="muted small">You picked exactly our team, so everything is level. Swap someone in to see the difference.</p>` : ''}<${Versus} D=${O} U=${U} /></section>` : ''}
  </div>`;
}
