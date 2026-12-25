/* Page addresses. Every page has a plain address (/player/<id>, /team/MM, /match/11-3), so Google can list it
   and a shared link gets its own preview (api/page.js). Links from before, /#/player/<id>, still open the same page. */
const oldHash = () => /^#\//.test(location.hash);
const fromHash = () => { if (oldHash()) history.replaceState(history.state, '', location.hash.slice(1) + location.search); };

export const path = () => location.pathname.replace(/\/+$/, '') || '/';

let changed = () => { };
export function go(href) {
  if (href !== location.pathname) history.pushState(null, '', href);
  changed(); window.scrollTo(0, 0);
}

export function startNav(onChange) {
  changed = onChange;
  fromHash();
  window.addEventListener('popstate', () => { fromHash(); changed(); });   // back, forward, or an old #/ link opened in this tab
  // a plain click on one of our own page links changes the page in place; new-tab clicks, files and outside links are left alone
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href^="/"]');
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin || /^\/api\/|\.[a-z0-9]+$/i.test(a.pathname)) return;
    e.preventDefault(); go(a.pathname);
  });
}
