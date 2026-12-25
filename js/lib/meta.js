/* The title, description and preview picture of every page. Used by the site itself (browser tab)
   and by api/page.js, which puts them in the page source for Google, WhatsApp, LinkedIn and Instagram. */
import { archers, standings, dayName } from './season.js';
import { CATS } from './rules.js';

export const SITE = 'https://aplanalytics.vercel.app';
const NAME = 'APL Analytics';
const OG = '/img/og/';
const PAGES = {
  '/': ['APL Analytics: Archery Premier League stats, arrow by arrow', 'Archery Premier League (APL) Season 2 stats: points table, teams, archers, matches and the numbers behind every arrow.'],
  '/teams': ['APL teams and points table', 'All six Archery Premier League teams in Season 2: the points table, squads, strongest archers and match by match form.'],
  '/players': ['APL archers and their averages', 'Every archer of Archery Premier League Season 2, recurve and compound kept apart: averages, tens, grouping and every arrow on the target.'],
  '/matches': ['APL match results, set by set', 'Every Archery Premier League Season 2 match: results, sets, shoot-offs and each arrow shot.'],
  '/analytics': ['APL leaderboard and archery analytics', 'Archery Premier League analytics: leaderboards, timing, pressure, shooting positions, strategy and comebacks for recurve and compound.'],
  '/dream': ['Pick your APL dream team', 'Pick your own Archery Premier League playing four and compare it, stat by stat, with the data-driven dream team.'],
  '/compare': ['Compare APL teams and archers', 'Put two Archery Premier League teams or two archers side by side, stat by stat.'],
  '/creator': ['Anshuman Dixit, archery data scientist', 'Meet Anshuman Dixit, the sports data scientist who recorded every arrow of APL Season 2 and built APL Analytics.'],
  '/contact': ['Contact Anshuman Dixit', 'Questions, stat ideas, data errors or collaboration on archery data: get in touch with the creator of APL Analytics.'],
  '/press': ['Press: APL Analytics', 'Ready-to-use descriptions, numbers, story ideas and images about APL Analytics for journalists.'],
  '/ideas': ['Ideas board', 'What is being built on APL Analytics.']
};
const SECS = { leaderboard: 'leaderboard', positions: 'shooting positions', time: 'time and shot clock', pressure: 'pressure', strategy: 'team strategy', comebacks: 'comebacks and shoot-offs', events: 'events' };
const page = (key, more) => ({ path: key, title: PAGES[key][0], desc: PAGES[key][1], img: OG + (key === '/creator' ? 'creator.jpg' : 'site.jpg'), ...more });
const score = (m, code) => (m.sp ? m.sp[m.teams.A === code ? 'A' : 'B'] : null);

/* the details of one address, or null when there is no such page */
export function metaFor(path, S) {
  let p; try { p = decodeURIComponent(path); } catch (e) { return null; }
  const [a = '', b, c] = p.replace(/^\/+|\/+$/g, '').split('/');
  if (a === 'about') return page('/creator');
  if (a === 'dream-team') return page('/dream');
  if (a === 'player' && b) {
    const ar = S.roster.teams.flatMap(t => t.archers).find(x => x.id === b); if (!ar) return null;
    const full = S.A(b), t = S.T(full.team), st = archers(S).find(x => x.id === b), cat = (CATS[full.cat] || '').toLowerCase();
    return { path: '/player/' + b, title: `${full.name}: APL Season 2 stats`, img: `${OG}player-${b}.jpg`,
      desc: st ? `${full.name} (${cat}, ${t.name}) averaged ${st.avg.toFixed(2)} over ${st.n} arrows in APL Season 2. See every arrow on the target, timing and scores under pressure.`
        : `${full.name} (${cat}, ${t.name}) in the Archery Premier League Season 2 squad.`,
      kind: 'player', name: full.name, team: t.name, code: full.team, cat: CATS[full.cat] || '', st };
  }
  if (a === 'team' && b) {
    const code = b.toUpperCase(), t = S.roster.teams.find(x => x.short === code); if (!t) return null;
    const st = standings(S), i = st.findIndex(x => x.t === code);
    return { path: '/team/' + code, title: `${t.name}: APL Season 2 stats`, img: `${OG}team-${code}.jpg`,
      desc: `${t.name}${t.state ? ` (${t.state})` : ''} in APL Season 2${i >= 0 ? `: number ${i + 1} in the league with ${st[i].Pts} points` : ''}. Squad averages, strongest archers, set strategy and every match.`,
      kind: 'team', name: t.name, code, state: t.state || '', rank: i + 1, pts: i >= 0 ? st[i].Pts : null, archers: t.archers.map(x => x.id) };
  }
  if (a === 'match' && b) {
    const m = S.matches.find(x => x.key === b); if (!m) return null;
    const A = S.T(m.teams.A).name, B = S.T(m.teams.B).name, stage = m.stage === 'League' ? `${dayName(m.d)}, match ${m.s}` : m.stage;
    const lose = m.win === m.teams.A ? m.teams.B : m.teams.A;
    const res = m.win ? `${S.T(m.win).name} beat ${S.T(lose).name}${m.so ? ' in a shoot-off' + (m.sp ? ` after a ${m.sp.A}–${m.sp.B} tie` : '') : m.sp ? ` ${score(m, m.win)}–${score(m, lose)}` : ''}. ` : '';
    return { path: '/match/' + m.key, title: `${A} v ${B}: ${stage}, APL Season 2`, img: `${OG}match-${m.key}.jpg`,
      desc: `${res}Every set, arrow and turning point of ${stage === m.stage ? stage.replace(/^The /, 'the ') : stage} in the Archery Premier League.`,
      kind: 'match', A, B, a: m.teams.A, b: m.teams.B, stage, sp: m.sp, so: m.so, win: m.win };
  }
  if (a === 'analytics') {
    if (!b || b === 'leaderboard') return page('/analytics');
    if (!SECS[b]) return null;
    return page('/analytics', { path: '/analytics/' + b, title: `APL ${SECS[b]} analytics` });
  }
  if (a === 'compare' && (!b || b === 'team' || b === 'player')) return page('/compare', b ? { path: '/compare/' + b, title: b === 'team' ? 'Compare APL teams' : 'Compare APL archers' } : {});
  const key = '/' + a;
  return PAGES[key] && !b ? page(key) : null;
}
export const fullTitle = m => (m.path === '/' ? m.title : `${m.title} | ${NAME}`);

/* every address Google should know about */
export function allPaths(S) {
  return ['/', '/teams', '/players', '/matches', '/analytics', ...Object.keys(SECS).filter(k => k !== 'leaderboard' && k !== 'events').map(k => '/analytics/' + k),
    '/dream', '/compare/team', '/compare/player', '/creator', '/contact', '/press',
    ...S.roster.teams.map(t => '/team/' + t.short), ...S.roster.teams.flatMap(t => t.archers.map(a => '/player/' + a.id)), ...S.matches.map(m => '/match/' + m.key)];
}
