/* Home: team logos, the points table, how much of the season is recorded, and a few headline numbers. */
import { html } from '../../vendor/preact-htm.js';
import { TEAMS, standings, finalStandings, archers, pool, summarize } from '../lib/season.js';
import { app, f2, tc } from '../lib/ui.js';
import { Crest } from '../lib/media.js';
import { AnimatedLogo } from '../lib/logo.js';
import { TAGLINE, PROFILE } from './about.js';
import { PointsTable, Bracket, Leaders, SeasonAwards } from './homebits.js';
import { context, bowOf, ofBow, BOWS } from '../lib/insights.js';

// Creator links on the home hero (people scanning the QR stickers land here): [class, label, href, svg path]
const ME_LINKS = [
  ['li', 'LinkedIn', 'https://www.linkedin.com/in/anshumandixit26/', 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z'],
  ['wa', 'WhatsApp', 'https://wa.me/919532964696', 'M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.43-9.43 9.43zm8.03-17.46A11.27 11.27 0 0 0 12.05.72C5.8.72.7 5.8.7 12.07c0 2 .52 3.95 1.52 5.67L.6 23.7l6.1-1.6a11.33 11.33 0 0 0 5.35 1.36h.01c6.25 0 11.34-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.03z'],
  ['ig', 'Instagram', 'https://www.instagram.com/arrowlyticx/', 'M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z']
];


export function Home() {
  const S = app.S;
  const st = standings(S); 
  const rec = S.matches.filter(m => m.src === 'recorded'), tv = S.matches.filter(m => m.src === 'broadcast');
  const ctx = context(S);
  const ar = archers(S).filter(a => a.n >= 16);
  // recurve and compound are always shown apart
  const byBow = BOWS.map(([b]) => { const l = ar.filter(a => bowOf(a.ar.cat) === b); const c = ofBow(ctx, b);
    // and within each bow, women and men apart (RW, RM, CW, CM)
    const cats = [['W', 'Women'], ['M', 'Men']].map(([g, name]) => { const gl = l.filter(a => (a.ar.cat || '')[1] === g);
      return { name, topAvg: gl.slice().sort((x, y) => y.avg - x.avg).slice(0, 3) }; });
    return { b, all: summarize(c), cats }; });
  const allN = summarize(pool(S)).n;
  const playoffs = S.matches.filter(m => m.stage !== 'League');
  const fs = finalStandings(S); const champ = fs[0] && fs[0].tier === 0 ? fs[0] : null;
  return html`<div class="page home">
    <section class="hero2">
      <div class="h2-text"><p class="kicker">Archery Premier League · Season 2</p><h1>APL Analytics</h1>
        <p class="cr-only hh-only"><i></i>${TAGLINE}</p>
        <div class="h2-cta"><a class="btn pri" href="#/analytics">Explore the analytics</a><a class="btn" href="#/players">Find a player</a></div>
        <div class="h2-me"><a class="h2-me-who" href="#/creator"><small>Built by</small><b>${PROFILE.name}</b></a>
          <div class="h2-me-links">${ME_LINKS.map(([k, label, href, d]) => html`<a class=${'h2-me-btn ' + k} href=${href} target=${href.startsWith('http') ? '_blank' : null} rel="noopener" aria-label=${label + ' · ' + PROFILE.name}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d=${d} /></svg>${label}</a>`)}</div></div></div>
      <div class="h2-logo"><span class="h2-halo"></span><${AnimatedLogo} size=${280} /></div>
    </section>

    <div class="h2-stats">
      <div><b>${allN.toLocaleString('en-IN')}</b><span>arrows analysed</span></div>
      <div><b>${rec.length}<i>/${S.matches.length}</i></b><span>matches arrow by arrow</span></div>
      ${byBow.map(x => html`<div><b>${f2(x.all.avg)}</b><span>${x.b.toLowerCase()} arrow average</span></div>`)}
    </div>

    ${champ ? html`<a class="champ-strip" href=${'#/team/' + champ.t} style=${`--tc:${tc(champ.t)}`}><${Crest} code=${champ.t} size=${46} /><span><small>Season 2 champions</small><b>${S.T(champ.t).name}</b></span><em>🏆</em></a>` : ''}

    <${SeasonAwards} S=${S} />

    <section class="hteams"><div class="ph"><h2>APL Teams</h2><span class="hteams-n">The short codes are used across the site</span><a class="more" href="#/teams">All teams →</a></div>
      <div class="hteam-grid">${TEAMS.slice().sort((a, b) => S.T(a).name.localeCompare(S.T(b).name)).map(code => html`<a class="hteam" href=${'#/team/' + code} style=${`--tc:${tc(code)}`}>
        <${Crest} code=${code} size=${72} /><b>${S.T(code).name}</b><em class="tchip">${code}</em></a>`)}</div>
    </section>

    <div class="grid2 home-g">
      <section class="panel"><h2>Points table</h2><p class="muted">League stage. 2 points a win; ties split on head-to-head, then set-point difference.</p>
        <${PointsTable} S=${S} st=${st} fs=${fs} />
      </section>
      <section class="panel ld-panel"><h2>Leaders so far</h2><p class="muted">Top 3 by arrow average in each category: recurve women, recurve men, compound women and compound men. At least 16 recorded arrows.</p>
        <${Leaders} S=${S} byBow=${byBow} />
        <a class="lnk" href="#/analytics">All analytics →</a>
      </section>
    </div>

    ${playoffs.length ? html`<section class="panel po-panel"><h2>Playoffs</h2><p class="muted">The top 4 after the league. First and second get two chances to reach The Final.</p><${Bracket} S=${S} /></section>` : ''}
  </div>`;
}
