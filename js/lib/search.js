/* Header search, beside "Meet the creator": teams, archers, matches and pages in one box.
   Laptops: a pill in the top bar (press / to jump in). Phones and tablets: a magnifier that opens a sheet under the bar.
   Arrow keys move, Enter opens, Esc closes. Matches can be found by day ("day 4"), stage ("final") or two teams ("MM KK"). */
import { html, useState, useEffect, useRef } from '../../vendor/preact-htm.js';
import { app, cls, tc, f2 } from './ui.js';
import { archers } from './season.js';
import { CATS } from './rules.js';
import { Crest, Avatar } from './media.js';

const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[·–—-]/g, ' ');
const PAGES = [['Home', '#/', 'home start'], ['Teams', '#/teams', 'standings table'], ['Players', '#/players', 'archers squad'], ['Matches', '#/matches', 'results fixtures schedule'],
  ['Analytics', '#/analytics', 'leaderboard stats pressure time'], ['Dream team', '#/dream', 'best eight lineup'], ['Compare teams', '#/compare/team', 'versus vs head to head'],
  ['Compare players', '#/compare/player', 'versus vs head to head archers'], ['Meet the creator', '#/creator', 'about'], ['Contact us', '#/contact', 'email message']];

let cache = null;
function index(S) {
  if (cache && cache.S === S) return cache.items;
  const st = Object.fromEntries(archers(S).map(a => [a.id, a]));
  const items = [];
  S.roster.teams.forEach(t => items.push({ g: 'Teams', k: 'team', id: t.short, t: t.name, sub: `${t.short}${t.state ? ' · ' + t.state : ''}`, href: '#/team/' + t.short, terms: norm(`${t.name} ${t.short} ${t.state || ''} team`) }));
  S.roster.teams.forEach(t => t.archers.forEach(a0 => { const a = S.A(a0.id); const s = st[a.id];
    items.push({ g: 'Players', k: 'player', id: a.id, ar: a, t: a.name, sub: `${CATS[a.cat] || ''} · ${a.team}${s ? ' · ' + f2(s.avg) + ' avg' : ''}`, href: '#/player/' + a.id, terms: norm(`${a.name} ${a.team} ${t.name} ${CATS[a.cat] || ''} ${a.country || ''}`) }); }));
  S.matches.forEach(m => { const A = S.T(m.teams.A), B = S.T(m.teams.B);
    const title = m.stage === 'League' ? `Day ${m.d} · match ${m.s}` : `${m.stage} · Day ${m.d}`;
    const res = m.win ? `${m.win} won${m.sp ? ` ${m.sp[m.win === m.teams.A ? 'A' : 'B']}–${m.sp[m.win === m.teams.A ? 'B' : 'A']}` : ''}${m.so ? ' in a shoot-off' : ''}` : '';
    items.push({ g: 'Matches', k: 'match', t: title, sub: `${m.teams.A} vs ${m.teams.B}${res ? ' · ' + res : ''}`, codes: [m.teams.A, m.teams.B], href: '#/match/' + m.key,
      terms: norm(`day ${m.d} day#${m.d} match ${m.s} match#${m.s} ${m.stage} ${m.teams.A} ${m.teams.B} ${A.name} ${B.name} vs`) }); });
  PAGES.forEach(([t, href, x]) => items.push({ g: 'Pages', k: 'page', t, href, terms: norm(t + ' ' + x) }));
  cache = { S, items }; return items;
}
const LIMIT = { Teams: 4, Players: 6, Matches: 4, Pages: 3 };
function find(S, q) {
  const ws = norm(q).replace(/\b(day|match)\s*(\d+)/g, '$1#$2').split(/\s+/).filter(Boolean); if (!ws.length) return [];
  const hit = (terms, w) => (/^(day#|match#)?\d+$/.test(w) ? new RegExp('(^|[^\\d#])' + w + '(\\D|$)').test(terms) : terms.includes(w));
  const scored = index(S).filter(it => ws.every(w => hit(it.terms, w))).map(it => {
    const t = norm(it.t); let sc = 0;
    if (t === ws.join(' ')) sc += 50; if (t.startsWith(ws[0])) sc += 20; if (t.split(' ').some(p => p.startsWith(ws[0]))) sc += 10; if (it.id && it.id.toLowerCase() === ws[0]) sc += 30;
    return { it, sc };
  }).sort((a, b) => b.sc - a.sc);
  const out = []; const n = {};
  ['Teams', 'Players', 'Matches', 'Pages'].forEach(g => scored.filter(x => x.it.g === g).slice(0, LIMIT[g]).forEach(x => { out.push(x.it); n[g] = (n[g] || 0) + 1; }));
  return out;
}

const Glass = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>`;
const Mark = ({ it }) => it.k === 'team' ? html`<span class="hs-ic"><${Crest} code=${it.id} size=${26} /></span>`
  : it.k === 'player' ? html`<span class="hs-ic"><${Avatar} ar=${it.ar} size=${28} /></span>`
  : it.k === 'match' ? html`<span class="hs-ic hs-m"><i style=${`background:${tc(it.codes[0])}`}></i><i style=${`background:${tc(it.codes[1])}`}></i></span>`
  : html`<span class="hs-ic hs-p">→</span>`;

export function HeaderSearch() {
  const S = app.S; const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [i, setI] = useState(0);
  const inp = useRef(null); const box = useRef(null);
  const list = S ? find(S, q) : [];
  const close = () => { setOpen(false); setQ(''); setI(0); if (inp.current) inp.current.blur(); };
  const goTo = it => { close(); if (location.hash !== it.href) location.hash = it.href; };
  useEffect(() => {
    const key = e => { const t = e.target; const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); setOpen(true); setTimeout(() => inp.current && inp.current.focus(), 0); } };
    const down = e => { if (box.current && !box.current.contains(e.target)) { setOpen(false); } };
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', down);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', down); };
  }, []);
  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setI(x => Math.min(list.length - 1, x + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI(x => Math.max(0, x - 1)); }
    else if (e.key === 'Enter' && list[i]) { e.preventDefault(); goTo(list[i]); }
  };
  const openSheet = () => { setOpen(true); setTimeout(() => inp.current && inp.current.focus(), 30); };
  let last = null;
  return html`<div class=${cls('hs', open && 'open')} ref=${box}>
    <button type="button" class="hs-btn toplink" onClick=${openSheet} aria-label="Search" title="Search"><${Glass} /></button>
    <div class="hs-box" role="search">
      <label class="hs-in"><${Glass} /><input ref=${inp} type="search" placeholder="Search teams, archers…" value=${q} aria-label="Search teams, archers and matches" autocomplete="off" spellcheck="false"
        role="combobox" aria-expanded=${open && !!q} aria-controls="hs-list" aria-activedescendant=${list[i] ? 'hs-o' + i : null}
        onFocus=${() => setOpen(true)} onInput=${e => { setQ(e.target.value); setI(0); setOpen(true); }} onKeyDown=${onKey} /><kbd>/</kbd>
        <button type="button" class="hs-close" onClick=${close} aria-label="Close search">Esc</button></label>
      ${open ? html`<div class="hs-drop" id="hs-list" role="listbox">
        ${!q ? html`<div class="hs-hint"><p>Find a team, an archer or a match. Try <button type="button" onClick=${() => setQ('Day 4')}>Day 4</button><button type="button" onClick=${() => setQ('MM KK')}>MM KK</button><button type="button" onClick=${() => setQ('final')}>final</button></p>
            <div class="hs-quick"><a href="#/compare/team" onClick=${close}>Compare teams</a><a href="#/compare/player" onClick=${close}>Compare players</a><a href="#/dream" onClick=${close}>Dream team</a></div></div>`
          : !list.length ? html`<p class="hs-none">Nothing matches “${q}”.</p>`
          : list.map((it, j) => { const head = it.g !== last; last = it.g;
            return html`${head ? html`<p class="hs-g">${it.g}</p>` : ''}<a id=${'hs-o' + j} role="option" aria-selected=${j === i} class=${cls('hs-o', j === i && 'on')} href=${it.href} style=${it.k === 'player' ? `--tc:${tc(it.ar.team)}` : it.k === 'team' ? `--tc:${tc(it.id)}` : ''}
              onPointerEnter=${() => setI(j)} onClick=${e => { e.preventDefault(); goTo(it); }}><${Mark} it=${it} /><span class="hs-t"><b>${it.t}</b>${it.sub ? html`<small>${it.sub}</small>` : ''}</span></a>`; })}
      </div>` : ''}
    </div></div>`;
}
