/* Builds the page source api/page.js sends: index.html with this page's own title, description, preview picture
   and a short plain-text version for readers that don't run scripts. No browser code here. */
import { metaFor, fullTitle, SITE } from './meta.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const CREATOR = { '@type': 'Person', name: 'Anshuman Dixit', jobTitle: 'Sports data scientist', description: 'Archery data scientist and creator of APL Analytics.',
  image: SITE + '/img/creator-dp.jpg', url: SITE + '/creator', knowsAbout: ['Archery', 'Sports analytics', 'Archery Premier League'],
  sameAs: ['https://www.linkedin.com/in/anshumandixit26/', 'https://www.instagram.com/arrowlyticx/'] };

function links(m, S) {
  const a = (href, t) => `<li><a href="${esc(href)}">${esc(t)}</a></li>`;
  const player = id => a('/player/' + id, S.A(id).name);
  if (m.kind === 'player') return a('/team/' + m.code, m.team) + a('/players', 'All archers');
  if (m.kind === 'team') return m.archers.map(player).join('') + S.matches.filter(x => x.teams.A === m.code || x.teams.B === m.code).map(x => a('/match/' + x.key, metaFor('/match/' + x.key, S).title)).join('');
  if (m.kind === 'match') return a('/team/' + m.a, m.A) + a('/team/' + m.b, m.B) + a('/matches', 'All matches');
  if (m.path === '/players') return S.roster.teams.flatMap(t => t.archers).map(x => player(x.id)).join('');
  if (m.path === '/matches') return S.matches.map(x => a('/match/' + x.key, metaFor('/match/' + x.key, S).title)).join('');
  return S.roster.teams.map(t => a('/team/' + t.short, t.name)).join('') + a('/players', 'Archers') + a('/matches', 'Matches') + a('/analytics', 'Analytics') + a('/creator', 'Meet the creator');
}

export function pageHtml(shell, path, S) {
  const m = metaFor(path, S);
  const t = m ? fullTitle(m) : 'Page not found | APL Analytics', url = SITE + (m ? m.path : '/');
  const ld = m && m.path === '/creator' ? { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: CREATOR } : null;
  const head = m ? `<title>${esc(t)}</title>
<meta name="description" content="${esc(m.desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="APL Analytics"><meta property="og:type" content="${m.path === '/creator' ? 'profile' : 'website'}">
<meta property="og:title" content="${esc(m.title)}">
<meta property="og:description" content="${esc(m.desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${SITE}${esc(m.img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">${ld ? `\n<script type="application/ld+json">${json(ld)}</script>` : ''}` : `<title>${t}</title>\n<meta name="robots" content="noindex">`;
  const text = m ? `<noscript><h1>${esc(m.title)}</h1><p>${esc(m.desc)}</p><ul>${links(m, S)}</ul></noscript>` : '';
  return { found: !!m, html: shell.replace(/<!-- page-head:[\s\S]*?<!-- \/page-head -->/, () => head).replace('<div id="root"></div>', () => text + '<div id="root"></div>') };
}
