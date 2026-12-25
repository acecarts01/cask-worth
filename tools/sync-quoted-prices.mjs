// Updates prices, per-pour costs and strengths quoted in guides and brand pages after bottles were corrected.
//   node tools/sync-quoted-prices.mjs [--apply] [folder ...]     (default: blog shop/brands; dry run unless --apply)
// Reads content/corrections-2026-12-report.json. A number changes only when it equals an old value of a corrected
// bottle AND that bottle is the nearest one named in the same sentence block, card or table row.
// Everything that cannot be tied to one bottle is listed for reading by hand.
import fs from 'fs';
import path from 'path';
import { loadCatalog } from './lib-product-page.mjs';

const args = process.argv.slice(2), APPLY = args.includes('--apply'), dirs = args.filter((a) => a[0] !== '-');
const rep = JSON.parse(fs.readFileSync('content/corrections-2026-12-report.json', 'utf8')); const R = new Map(rep.map((r) => [r.id, r]));
const { list } = loadCatalog(); const P = new Map(list.map((p) => [p.id, p]));
const r2 = (x) => Math.round((x + 1e-9) * 100) / 100;
const kinds = (p) => [p, r2(p * 0.85), r2(p * 0.9), r2(p - r2(p * 0.85)), r2(p / 25), r2(p * 0.85 / 25), r2(p * 0.1), r2(p / 17), r2(p / 16)];
const fmt = (n, like) => { const dec = /\.\d\d$/.test(like); const s = dec ? n.toFixed(2) : String(Math.round(n)); const [a, b] = s.split('.'); const g = Number(a) >= 1000 && !/^\$\d{4,}/.test(like) ? Number(a).toLocaleString('en-US') : a; return '$' + g + (b ? '.' + b : ''); };
const AP = "(?:'|’|&rsquo;|&#39;|&#x27;|&#x2019;)?";
const rx = (n) => n.split(/\s+/).map((w) => w.replace(/['’]/g, '\u0001').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\u0001/g, AP).replace(/\\\./g, '\\.?').replace(/&/g, '&(?:amp;)?')).join('\\s+');
const TAIL = /\s+(?:Bourbon|Whisk(?:e)?y|Rye|Cognac|Brandy|Scotch|Old|Single Barrel|Kentucky Straight.*|Calvados|Armagnac)$/i;
const alias = new Map();
for (const p of list) { const S = new Set(); for (const n of [p.name, R.get(p.id)?.was.name]) { if (!n) continue; let x = n; S.add(x); for (let i = 0; i < 2 && TAIL.test(x); i++) { x = x.replace(TAIL, ''); if (x.split(' ').length > 1) S.add(x); } } alias.set(p.id, [...S].map((n) => new RegExp('(?<![A-Za-z])' + rx(n) + '(?![A-Za-z])', 'gi'))); }
// "GlenDronach 12 Year Original" is usually written "GlenDronach 12 Year" or "GlenDronach 12": add those when only one bottle fits
const short = new Map();
for (const p of list) for (const n of new Set([p.name, R.get(p.id)?.was.name].filter(Boolean))) { const m = n.match(/^(?:The )?(.+?) (\d+)(?: Year)\b/); if (m) for (const x of [`${m[1]} ${m[2]} Year`, `${m[1]} ${m[2]}`]) { if (!short.has(x)) short.set(x, new Set()); short.get(x).add(p.id); } }
for (const [x, ids] of short) if (ids.size === 1) alias.get([...ids][0]).push(new RegExp('(?<![A-Za-z])' + rx(x) + '(?![A-Za-z\\d])', 'gi'));
const files = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) walk(p); else if (p.endsWith('.html')) files.push(p); } };
for (const d of dirs.length ? dirs : ['blog', 'shop/brands']) walk(d);
const BLOCK = /<\/(?:p|li|tr|h[1-6]|button|dd|dt|title|figcaption)>|<meta [^>]*>|"text":|"name":|"description":|"headline":|"\}|<div class="faq-a/g;
const weakL = [], left = [], stats = { price: 0, abv: 0, files: 0 }; const done = [];
for (const f of files) {
  const h = fs.readFileSync(f, 'utf8'); const s0 = h.search(/<main|<article|class="post|<h1/); const edits = [];
  const m0 = Math.max(0, h.search(/<main/)), m1 = h.indexOf('</main>') > 0 ? h.indexOf('</main>') : h.length, main = h.slice(m0, m1);
  const linked = new Set([...main.matchAll(/\/products\/([a-z0-9-]+)["?]/g)].map((m) => m[1]).filter((i) => P.has(i)));
  for (const id of alias.keys()) if (!linked.has(id) && alias.get(id).some((r) => { r.lastIndex = 0; return r.test(main); })) linked.add(id);
  for (const a of alias.values()) for (const r of a) r.lastIndex = 0;
  const chg = [...linked].filter((i) => R.has(i) && (R.get(i).was.price !== P.get(i).price || R.get(i).was.abv !== P.get(i).abv)); if (!chg.length) continue;
  const cuts = [0, ...[...h.matchAll(BLOCK)].map((m) => m.index + (m[0].startsWith('<meta') ? 0 : m[0].length)), h.length].sort((a, b) => a - b);
  for (let c = 0; c + 1 < cuts.length; c++) {
    const a = cuts[c], t = h.slice(a, cuts[c + 1]); if (a > m1 || (a < m0 && !/<meta|"/.test(h.slice(a - 12, a + 5)))) continue; if (!/\$\d|\d%/.test(t)) continue;
    const men = [];
    for (const id of linked) { for (const m of t.matchAll(new RegExp(`/products/${id}["?]`, 'g'))) men.push([m.index, id, 9]); for (const r of alias.get(id)) for (const m of t.matchAll(r)) men.push([m.index, id, m[0].length]); }
    // a longer name at the same place wins (Weller 12 inside "Van Winkle ... 12")
    const M = men.filter(([i, id, l]) => !men.some(([j, jd, k]) => jd !== id && j <= i && j + k >= i + l && k > l)).sort((x, y) => x[0] - y[0]);
    const own = (pos, ok) => { const cs = M.filter(([, id]) => ok(id)); if (!cs.length) return null; const pre = cs.filter((x) => x[0] <= pos).pop(); return pre ? pre[1] : cs[0][1]; };
    for (const m of t.matchAll(/\$(\d[\d,]*)(\.\d\d)?(?![\d])/g)) {
      const v = Number((m[1] + (m[2] || '')).replace(/,/g, '')); const same = (x) => (m[2] ? x === v : Math.round(x) === v || Math.floor(x) === v);
      const k = (id) => kinds(R.get(id)?.was.price ?? P.get(id).price).findIndex(same);
      const full = (id) => { const i = k(id); return i >= 0 && (i < 4 || /pour|glass|serv|per |<td/i.test(t)); };
      if (!m[2] && v < 40) continue;
      if (v === 249.99 && /minimum|orders? (?:of|over|at)|or more|qualif|same-day/i.test(t.slice(Math.max(0, m.index - 60), m.index + 40).replace(/<[^>]*>/g, ' '))) continue; // the shop's minimum order, not a bottle price
      let id = own(m.index, full), weak = false;
      if (!id) { const cs = chg.filter((i) => R.get(i).was.price !== P.get(i).price && (k(i) === 0 || (m[2] && k(i) > 0 && k(i) < 3))); const others = [...linked].filter((i) => !cs.includes(i) && k(i) === 0); if (cs.length && m[2] && cs.length === 1 && !others.length && k(cs[0]) === 0) { edits.push([a + m.index, m[0].length, fmt(P.get(cs[0]).price, m[0])]); stats.weak = (stats.weak || 0) + 1; weakL.push([f, cs[0], m[0], fmt(P.get(cs[0]).price, m[0]), t.slice(Math.max(0, m.index - 110), m.index + 60)]); } else if (cs.length) left.push([f, `${m[0]} (${cs.join(', ')})`, t, m.index]); continue; }
      if (!R.has(id) || R.get(id).was.price === P.get(id).price) continue;
      const nv = fmt(kinds(P.get(id).price)[k(id)], m[0]); if (nv !== m[0]) { edits.push([a + m.index, m[0].length, nv]); stats.price++; done.push([f, id, m[0], nv]); }
    }
    for (const m of t.matchAll(/(?<![\d.$])(\d{2}(?:\.\d{1,2})?)%/g)) {
      const v = +m[1]; const id = own(m.index, (i) => (R.get(i)?.was.abv ?? P.get(i).abv) === v); if (!id || !R.has(id) || R.get(id).was.abv === P.get(id).abv) continue;
      if (P.get(id).abv === 0 && /<td[^>]*>\s*$/.test(t.slice(0, m.index)) && /^\s*(?:<|$)/.test(t.slice(m.index + m[0].length))) { edits.push([a + m.index, m[0].length, 'Varies']); stats.abv++; continue; }
      if (P.get(id).abv === 0) { left.push([f, `${m[0]} varies now (${id})`, t, m.index]); continue; }
      edits.push([a + m.index, m[0].length, P.get(id).abv + '%']); stats.abv++; done.push([f, id, m[0], P.get(id).abv + '%']);
    }
  }
  if (!edits.length) continue; stats.files++;
  let o = h; for (const [i, l, n] of edits.sort((x, y) => y[0] - x[0])) o = o.slice(0, i) + n + o.slice(i + l);
  if (APPLY) fs.writeFileSync(f, o);
}
console.log(stats, 'by hand', left.length);
fs.writeFileSync('content/quoted-prices-by-hand.json', JSON.stringify(left.map(([f, w, t, i]) => ({ f, w, t: t.slice(Math.max(0, i - 160), i + 90).replace(/\s+/g, ' ') })), null, 1));
fs.writeFileSync('content/quoted-prices-done.json', JSON.stringify(done));
fs.writeFileSync('content/quoted-prices-weak.json', JSON.stringify(weakL, null, 1));
