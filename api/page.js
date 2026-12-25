// Every page address (/player/<id>, /team/MM ...) is answered here: the normal site, with that page's own
// title, description and preview picture in the source. vercel.json sends the addresses here.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pageHtml } from '../js/lib/pagehead.js';
import { season } from './_season.js';
const shell = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  let out;
  try { out = pageHtml(shell, '/' + (req.query.path || ''), await season()); }
  catch (e) { res.setHeader('Cache-Control', 'no-store'); return res.status(200).send(shell); }   // no data right now: the site still opens
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=86400');
  return res.status(out.found ? 200 : 404).send(out.html);
}
