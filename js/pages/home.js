/* Home: team logos, the points table, how much of the season is recorded, and a few headline numbers. */
import { html } from '../../vendor/preact-htm.js';
import { TEAMS, standings, finalStandings, archers, pool, summarize } from '../lib/season.js';
import { app, f2, tc } from '../lib/ui.js';
import { Crest } from '../lib/media.js';
import { AnimatedLogo } from '../lib/logo.js';
import { TAGLINE, PROFILE } from './about.js';
import { PointsTable, Bracket, Leaders, SeasonAwards } from './homebits.js';
import { context, bowOf, ofBow, BOWS } from '../lib/insights.js';

const LINKEDIN = 'https://www.linkedin.com/in/anshumandixit26/';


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
        <p class="lead">Every arrow of the season: who shoots best, when, under what pressure, and how teams plan their sets.</p>
        <div class="h2-cta"><a class="btn pri" href="#/analytics">Explore the analytics</a><a class="btn" href="#/players">Find a player</a></div>
        <div class="h2-me"><a class="h2-me-who" href="#/creator"><img src=${PROFILE.portrait} alt="" width="44" height="44" /><span><small>Built by</small><b>${PROFILE.name}</b></span></a>
          <a class="h2-me-li" href=${LINKEDIN} target="_blank" rel="noopener" aria-label=${'Open ' + PROFILE.name + ' on LinkedIn'}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>Connect on LinkedIn</a></div></div>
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
