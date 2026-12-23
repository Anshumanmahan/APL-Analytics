// Adds one page view to our own visit counter (Supabase table site_visits, separate from the scorebook's data).
// No cookie and no IP address is stored: a visitor is a one-way code that changes every day (India time).
import { createHash } from 'node:crypto';

const API = 'https://upbndoknwrzeohsdwkbi.supabase.co/rest/v1/site_visits';
const KEY = 'sb_publishable_3fFIIVzx3HmdGz2yuo_IgQ_VZdt3Rdb';
const BOT = /(?<!cu)bot|crawl|spider|slurp|preview|externalhit|facebookcatalog|headless|lighthouse|curl|wget|python|axios|node-fetch|whatsapp\/|^$/i;
const PATH = /^\/[a-z0-9/-]{0,79}$/i;

const osOf = ua => /iphone|ipad|ipod/i.test(ua) ? 'iOS' : /android/i.test(ua) ? 'Android' : /windows/i.test(ua) ? 'Windows'
  : /cros/i.test(ua) ? 'ChromeOS' : /mac os/i.test(ua) ? 'Mac' : /linux/i.test(ua) ? 'Linux' : 'Other';
const deviceOf = ua => /ipad|tablet/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua)) ? 'Tablet' : /mobi|iphone|ipod/i.test(ua) ? 'Mobile' : 'Desktop';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const pass = process.env.APL_KEY, h = req.headers, ua = String(h['user-agent'] || '');
  const { path, source } = req.body && typeof req.body === 'object' ? req.body : {};
  // only the live site counts, only from its own pages, and never bots
  if (!pass || process.env.VERCEL_ENV !== 'production' || BOT.test(ua) || (h['sec-fetch-site'] && h['sec-fetch-site'] !== 'same-origin')) return res.status(204).end();
  if (typeof path !== 'string' || !PATH.test(path)) return res.status(400).end();
  const ip = String(h['x-real-ip'] || h['x-forwarded-for'] || '').split(',')[0].trim();
  const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const row = {
    visitor: createHash('sha256').update([pass, day, ip, ua].join('|')).digest('hex').slice(0, 16),
    path,
    source: typeof source === 'string' && /^[a-z0-9._-]{1,80}$/i.test(source) ? source.toLowerCase() : null,
    country: /^[A-Z]{2}$/.test(h['x-vercel-ip-country'] || '') ? h['x-vercel-ip-country'] : null,
    device: deviceOf(ua), os: osOf(ua)
  };
  try {
    const r = await fetch(API, { method: 'POST', headers: { apikey: KEY, 'x-apl-key': pass, 'content-type': 'application/json', prefer: 'return=minimal' }, body: JSON.stringify(row) });
    return res.status(r.ok ? 204 : 502).end();
  } catch (e) { return res.status(502).end(); }
}
