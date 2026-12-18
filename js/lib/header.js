/* Page header: logo, section tabs, search, creator + contact links and the theme switch.
   On phones the section tabs move to a glass dock at the bottom of the screen (same links, with icons),
   so the top bar keeps only the logo, the two links and the hanging arrow. */
import { html } from '../../vendor/preact-htm.js';
import { cls } from './ui.js';
import { HeaderSearch } from './search.js';

export const TABS = [['home', 'Home', '#/'], ['teams', 'Teams', '#/teams'], ['players', 'Players', '#/players'], ['matches', 'Matches', '#/matches'], ['analytics', 'Analytics', '#/analytics'], ['dream', 'Dream team', '#/dream']];

const ICON = {
  home: html`<path d="M4 11.5 12 5l8 6.5" /><path d="M6.5 10v9h11v-9" /><path d="M10.5 19v-5h3v5" />`,
  teams: html`<path d="M12 3.5 19 6v5.5c0 4.3-3 7.4-7 9-4-1.6-7-4.7-7-9V6z" /><path d="M9 11.5l2 2 4-4" />`,
  players: html`<circle cx="12" cy="7.5" r="3.2" /><path d="M5.5 20c.5-4 3.1-6.3 6.5-6.3s6 2.3 6.5 6.3" />`,
  matches: html`<rect x="3.5" y="6" width="17" height="12" rx="2.5" /><path d="M12 6v12" /><path d="M7 10.5v3M16 10.5h1.6v3H16" />`,
  analytics: html`<path d="M4.5 19.5h15" /><rect x="6" y="11" width="2.8" height="6" rx=".8" /><rect x="10.6" y="6.5" width="2.8" height="10.5" rx=".8" /><rect x="15.2" y="9" width="2.8" height="8" rx=".8" />`,
  dream: html`<path d="m12 4 2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 15.8l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" />`,
  ideas: html`<path d="M9 17.5h6M10 20.5h4" /><path d="M8.6 14.6A5.6 5.6 0 1 1 15.4 14.6c-.6.5-.9 1.1-.9 1.9H9.5c0-.8-.3-1.4-.9-1.9z" />`,
};

export function Header({ tab, sw }) {
  return html`<header class="top"><a class="brand" href="#/" aria-label="APL Analytics home"><img src="/logo.svg" alt="" width="32" height="32" /><span class="wm"><b>APL</b><small>ANALYTICS</small></span></a>
      <nav class="tabs" aria-label="Sections">${TABS.map(([k, l, h]) => html`<a class=${cls(tab === k && 'on')} href=${h} aria-current=${tab === k ? 'page' : null}>${l}</a>`)}</nav>
      <div class="topr"><${HeaderSearch} /><a class=${cls('toplink tl2 tl-me', tab === 'about' && 'on')} href="#/creator" aria-label="Meet the creator" title="Meet the creator" aria-current=${tab === 'about' ? 'page' : null}><img class="tl-av" src="/img/creator-dp-kim.jpg" alt="" width="22" height="22" /><span>Meet the creator</span></a><a class=${cls('toplink tl2 tl-ct', tab === 'contact' && 'on')} href="#/contact" title="Contact us" aria-label="Contact us" aria-current=${tab === 'contact' ? 'page' : null}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></svg><span>Contact us</span></a>${sw}</div></header>
    <nav class="dock" aria-label="Sections">${TABS.map(([k, l, h]) => html`<a class=${cls(tab === k && 'on')} href=${h} aria-current=${tab === k ? 'page' : null}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><span>${l}</span></a>`)}</nav>`;
}
