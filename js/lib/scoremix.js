/* Player page: the ring-by-ring score mix under "Where the arrows landed". */
import { html } from '../../vendor/preact-htm.js';

/* how the arrows scored, ring by ring: a target-colour swatch, a bar sized against the busiest ring, the share and the count.
   dist: { X, 10, 9, 8, 7, low } (10 does not include X); n: scored arrows (time-outs are already left out) */
const MIX = [['X', 'X', '#ffd83d', '#1d1600'], ['10', '10', '#f5c518', '#1d1600'], ['9', '9', '#d9a90f', '#1d1600'], ['8', '8', '#e5484d', '#fff'], ['7', '7', '#b83a3f', '#fff'], ['low', '6 or lower', '#3b8fd9', '#fff']];
export function ScoreMix({ dist, n }) {
  const tot = n || Object.values(dist).reduce((x, v) => x + v, 0) || 1;
  const rows = MIX.filter(([k]) => dist[k]); const top = Math.max(...rows.map(([k]) => dist[k]), 1);
  const p = v => Math.round(100 * v / tot);
  const tens = (dist.X || 0) + (dist['10'] || 0), nines = tens + (dist['9'] || 0);
  return html`<div class="mix">
    <div class="mix-head">
      <div><b>${p(tens)}<small>%</small></b><span>10 or X</span></div>
      <div><b>${p(nines)}<small>%</small></b><span>9 or better</span></div>
      <div><b>${tot}</b><span>arrows scored</span></div>
    </div>
    <ul class="mix-rows">${rows.map(([k, l, bg, fg], i) => html`<li style=${`--c:${bg};--w:${(100 * dist[k] / top).toFixed(1)}%;--d:${(i * 0.07).toFixed(2)}s`}>
      <i class="mix-sw" style=${`color:${fg}`}>${k === 'low' ? '≤6' : k}</i>
      <span class="mix-bar" title=${`${l}: ${dist[k]} of ${tot} arrows`}><em></em></span>
      <b class="mix-p">${p(dist[k])}<small>%</small></b><span class="mix-n">${dist[k]}</span></li>`)}</ul>
  </div>`;
}
