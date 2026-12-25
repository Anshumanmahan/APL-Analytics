// The season, read the same way as api/data.js (GET only). A test deployment has no passcode of its own,
// so it reads the public copy from the live site instead.
import { buildSeason } from '../js/lib/season.js';
const API = 'https://upbndoknwrzeohsdwkbi.supabase.co/rest/v1/docs?select=col,id,data&col=in.(matches,imports,config)&order=col,id&limit=2000';
const KEY = 'sb_publishable_3fFIIVzx3HmdGz2yuo_IgQ_VZdt3Rdb';
const LIVE = 'https://aplanalytics.vercel.app/api/data';
export async function rows() {
  const pass = process.env.APL_KEY;
  if (!pass && process.env.VERCEL_ENV === 'production') return null;
  const r = await (pass ? fetch(API, { headers: { apikey: KEY, 'x-apl-key': pass } }) : fetch(LIVE));
  if (!r.ok) throw new Error('upstream ' + r.status);
  return r.json();
}
let kept = null;   // one warm copy, for a minute
export async function season() {
  if (kept && Date.now() - kept.at < 60000) return kept.S;
  const list = await rows(); if (!list) throw new Error('not configured');
  kept = { at: Date.now(), S: buildSeason(list) }; return kept.S;
}
