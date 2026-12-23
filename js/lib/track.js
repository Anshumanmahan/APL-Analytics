/* Page counts for Vercel Web Analytics and for our own counter (api/visit.js). The site's pages live after the "#", which Vercel ignores,
   so each page is reported under a plain address instead: #/player/x is counted as /player/x.
   index.html turns Vercel's own automatic count off, so nothing is counted twice. */
const PLAIN = ['teams', 'players', 'matches', 'creator', 'contact', 'press', 'ideas'];

export function pagePath(hash) {
  let h; try { h = decodeURIComponent(hash); } catch (e) { h = hash; }
  h = h.replace(/^#\/?/, '').split('/');
  const p = h[0], x = h[1];
  if (p === 'team' && x) return '/team/' + x.toUpperCase();
  if ((p === 'player' || p === 'match') && x) return `/${p}/${x}`;
  if (p === 'analytics') return '/analytics/' + (x || 'leaderboard');   // both bows count as the same page
  if (p === 'compare') return '/compare' + (x === 'team' || x === 'player' ? '/' + x : '');
  if (p === 'dream' || p === 'dream-team') return '/dream';
  if (p === 'about') return '/creator';
  return PLAIN.includes(p) ? '/' + p : '/';
}

const va = (...a) => { if (window.va) window.va(...a); };
/* where the visitor came from: a campaign tag if the link has one, else the site that linked here */
function source() {
  const tag = new URLSearchParams(location.search).get('utm_source');
  if (tag) return tag;
  try { const h = new URL(document.referrer).hostname; return h === location.hostname ? null : h; } catch (e) { return null; }
}
/* counting must never get in the visitor's way, so every failure is ignored */
function own(path, first) {
  if (navigator.webdriver) return;
  try {
    fetch('/api/visit', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path, source: first ? source() : null }) }).catch(() => {});
  } catch (e) {}
}
let last = null;
function count() {
  const path = pagePath(location.hash);
  if (path === last) return;
  own(path, last === null);
  last = path; va('pageview', { path });
}

export function startTracking() {
  // send the plain address, keeping campaign tags such as ?utm_source=instagram
  va('beforeSend', ev => { const u = new URL(ev.url); u.hash = ''; u.search = location.search; return { ...ev, url: u.href }; });
  window.addEventListener('hashchange', count);
  count();
}
