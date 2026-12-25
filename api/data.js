// GET-only, read-only proxy to the scorebook's data. Needs the APL_KEY environment variable
// (the scorebook passcode) on this Vercel project; without it the site falls back to asking for the passcode.
import { rows } from './_season.js';
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'read only' });
  try {
    const list = await rows();
    if (!list) return res.status(503).json({ error: 'not configured' });
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(list);
  } catch (e) { return res.status(502).json({ error: 'unreachable' }); }
}
