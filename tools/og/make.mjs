/* Makes the preview pictures in img/og (1200 x 630), one per archer, team and match, plus creator.jpg and site.jpg.
   Run again when names, photos or results change:  node tools/og/make.mjs data.json
   data.json = the live site's /api/data. Needs Playwright with Chromium. */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSeason, COLOR } from '../../js/lib/season.js';
import { metaFor, allPaths } from '../../js/lib/meta.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../', import.meta.url)), tmp = '/tmp/og/ph'; mkdirSync(tmp, { recursive: true });
const S = buildSeason(JSON.parse(readFileSync(process.argv[2], 'utf8'))), only = process.argv[3];

/* photo and logo addresses, read from media.js */
const src = readFileSync(root + 'js/lib/media.js', 'utf8'), B = 'https://archerypremierleague.co.in';
const val = s => s.replace(/^BASE \+ /, `'${B}`).replace(/^P \+ /, `'${B}/api/public/media/players/`).replace(/^WAP \+ /, "'https://extranet.worldarchery.sport/ProfilePictures/?Id=").replace(/^'([^']*)''/, "'$1").replace(/'/g, '');
const pics = Object.fromEntries([...src.matchAll(/^\s+'?([a-zA-Z-]+)'?: ((?:BASE|P|WAP) \+ '[^']+'|'\/img[^']+'),?/gm)].map(m => [m[1], val(m[2])]));
const local = k => { const u = pics[k]; if (!u) return ''; if (u.startsWith('/img')) return pathToFileURL(root + u.slice(1)).href;
  const f = `${tmp}/${k}`; if (!existsSync(f)) try { execFileSync('curl', ['-sSfL', '-m', '40', '-o', f, u]); } catch (e) { console.log('no picture', k); return ''; }
  return pathToFileURL(f).href; };

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const logo = pathToFileURL(root + 'logo.svg').href;
const brand = `<div class="brand"><img src="${logo}">APL Analytics<i>Season 2</i></div>`;
const crest = (c, z) => (local(c) ? `<img class="crest" style="height:${z}px" src="${local(c)}">` : `<b class="code" style="color:${COLOR[c]}">${c}</b>`);
function card(m) {
  if (m.kind === 'player') return `<div class="l">${brand}<h1>${esc(m.name)}</h1><p>${esc(m.cat)} · ${esc(m.team)}</p>
    ${m.st ? `<div class="nums"><div><b>${m.st.avg.toFixed(2)}</b>average</div><div><b>${m.st.n}</b>arrows</div><div><b>${m.st.ten}</b>tens</div></div>` : ''}</div>
    <div class="ph" style="--c:${COLOR[m.code]}">${local(S.A && m.path.split('/')[2]) ? `<img src="${local(m.path.split('/')[2])}">` : crest(m.code, 300)}</div>`;
  if (m.kind === 'team') return `<div class="l">${brand}<h1>${esc(m.name)}</h1><p>${esc(m.state)}</p><div class="nums"><div><b>${m.rank}</b>league position</div><div><b>${m.pts}</b>points</div></div></div>
    <div class="ph mid" style="--c:${COLOR[m.code]}">${crest(m.code, 340)}</div>`;
  if (m.kind === 'match') return `<div class="full">${brand}<p class="st">${esc(m.stage)}</p><div class="vs"><div>${crest(m.a, 210)}<span>${esc(m.A)}</span></div>
    <b class="sc">${m.sp ? `${m.sp.A}<i>–</i>${m.sp.B}` : 'v'}</b><div>${crest(m.b, 210)}<span>${esc(m.B)}</span></div></div><p class="so">${m.so ? 'Decided in a shoot-off' : '&nbsp;'}</p></div>`;
  if (m.path === '/creator') return `<div class="l">${brand}<h1>Anshuman Dixit</h1><p>Archery data scientist, creator of APL Analytics</p><p>&nbsp;</p></div><div class="ph" style="--c:#f0a500"><img src="${pathToFileURL(root + 'img/creator-dp.jpg').href}"></div>`;
  return `<div class="l">${brand}<h1>Every arrow of the Archery Premier League</h1><p>Archers, teams, matches and pressure, one arrow at a time.</p></div><div class="big"><img src="${logo}"></div>`;
}
const css = `*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#1c1d21;color:#f4f4ef;font-family:'Space Grotesk',sans-serif;display:flex;overflow:hidden;border-bottom:12px solid #f0a500}
.l{flex:1;padding:54px 30px 44px 60px;display:flex;flex-direction:column}.brand{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:600}.brand img{height:50px}.brand i{font-style:normal;color:#f0a500;font-weight:500}
h1{font-size:74px;line-height:1.03;letter-spacing:-.02em;margin-top:auto}.l p{font-size:32px;color:#c3c7cf;margin-top:16px}.nums{display:flex;gap:46px;margin-top:auto;font-size:26px;color:#c3c7cf}.nums b{display:block;font-size:76px;line-height:1;color:#f0a500}
.ph{width:440px;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--c) 75%,#fff 10%),color-mix(in srgb,var(--c) 45%,#1c1d21));display:flex;align-items:flex-end;justify-content:center}.ph>img:not(.crest){width:100%;height:100%;object-fit:cover;object-position:50% 12%}.ph .crest{margin:auto;max-width:360px;object-fit:contain}
.code{font-size:120px;margin:auto}.big{width:440px;display:grid;place-items:center}.big img{width:380px}
.full{flex:1;padding:54px 60px 30px;display:flex;flex-direction:column}.st{font-size:36px;text-align:center;color:#f0a500;margin-top:14px;font-weight:600}.vs{flex:1;display:grid;grid-template-columns:1fr 330px 1fr;align-items:center;text-align:center}.vs span{display:block;font-size:36px;font-weight:600;margin-top:20px}.vs .crest{max-width:260px;object-fit:contain}.sc{font-size:150px;line-height:1;white-space:nowrap}.sc i{font-style:normal;color:#6c7078;padding:0 12px}.so{text-align:center;font-size:28px;color:#c3c7cf}`;
const F = process.env.OG_FONTS;   // optional folder with space-grotesk-latin-500/700-normal.woff2; otherwise Google Fonts
const font = F ? [500, 700].map(w => `@font-face{font-family:'Space Grotesk';src:url('${pathToFileURL(`${F}/space-grotesk-latin-${w}-normal.woff2`).href}');font-weight:${w === 500 ? '300 500' : '600 700'}}`).join('') : "@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400..700&display=swap');";
const list = [...new Map(allPaths(S).map(p => metaFor(p, S)).map(m => [m.img, m])).values()].filter(m => !only || m.img.includes(only));
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1200, height: 630 } });
for (const m of list) {
  writeFileSync('/tmp/og/card.html', `<!doctype html><meta charset="utf-8"><style>${font}${css}</style><body>${card(m)}</body>`);
  await pg.goto('file:///tmp/og/card.html'); await pg.evaluate(() => document.fonts.ready);
  // long names: shrink until they fit
  await pg.evaluate(() => { const h = document.querySelector('h1'); if (!h) return; let z = 74; while (z > 40 && (h.scrollWidth > h.clientWidth || h.offsetHeight > z * 3.2)) h.style.fontSize = --z + 'px'; });
  await pg.screenshot({ path: `${root}${m.img.slice(1)}`, type: 'jpeg', quality: 84 });
}
await br.close(); console.log(list.length, 'pictures');
