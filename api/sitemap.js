// /sitemap.xml: every page, for Google Search Console.
import { allPaths, SITE } from '../js/lib/meta.js';
import { season } from './_season.js';
export default async function handler(req, res) {
  try {
    const urls = allPaths(await season()).map(p => `<url><loc>${SITE}${p}</loc></url>`).join('\n');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  } catch (e) { return res.status(503).send('unavailable'); }
}
