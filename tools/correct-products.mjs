// Applies checked corrections (name, strength, price, age, description) from content/corrections-2026-12.txt
// to the catalogue and to the matching product pages. Slugs never change.
//   node tools/correct-products.mjs          (idempotent; compares with content/corrections-2026-12-before.json, written on the first run)
// Rows without "about" are patched in place; rows with "about" get a freshly built page.
// Then run: phase5-products.mjs <ids from content/corrections-2026-12-ids.json>, related-bottles, rebuild-catalog-pages, sync-webpage-schema
import fs from 'fs';
import { rd, r2, money, esc, entry, buildPage, loadCatalog } from './lib-product-page.mjs';

const COLS = ['id', 'name', 'abv', 'price', 'age', 'sub', 'dist', 'region', 'tags', 'nose', 'palate', 'finish', 'about', 'source'];
const CORR = process.argv[2] || 'content/corrections-2026-12'; // a second file keeps its own before/ids/report
const rows = rd(CORR + '.txt').split(/\r?\n/).filter((l) => /^[a-z0-9-]+\|/.test(l)).map((l) => {
  const c = l.split('|'); if (c.length !== COLS.length) throw new Error(`${c.length} columns: ${l.slice(0, 80)}`);
  return Object.fromEntries(COLS.map((k, i) => [k, c[i].trim()]));
});
const dup = rows.map((r) => r.id).filter((x, i, a) => a.indexOf(x) !== i); if (dup.length) throw new Error('twice: ' + dup);
const BF = CORR + '-before.json';
const before = fs.existsSync(BF) ? JSON.parse(rd(BF)) : {};
const { src, list } = loadCatalog(); const by = new Map(list.map((p) => [p.id, p]));
const seo = JSON.parse(rd('content/product-seo.json'));
const SAME = '-', fmt = (a) => (Number.isInteger(r2(a * 10)) ? Number(a).toFixed(1) : String(a));
// the closing sentence of a description depends on the price band
const band = (p) => (p < 100 ? 'every' : p <= 1000 ? 'step' : 'rare');
const LINES = {
  A: { every: "it's an easy, versatile bottle for everyday drinking or gifting, with same-day delivery available in 33 U.S. states and 7 Canadian provinces", step: "it's a genuine step up for a special occasion, with same-day delivery available in 33 U.S. states and 7 Canadian provinces", rare: "this is a serious collector's bottle — allocated and rare, with delivery arranged directly where in stock" },
  B: { every: "it's a reliable everyday pour, with same-day delivery available in 33 U.S. states and 7 Canadian provinces", step: 'it rewards drinkers looking to move beyond entry-level bottles, with same-day delivery available where in stock', rare: "it's aimed squarely at collectors rather than everyday drinking, with delivery arranged directly where in stock" },
};
const out = [], report = [], warn = [];
for (const r of rows) {
  const cur = by.get(r.id); if (!cur) throw new Error('unknown bottle ' + r.id);
  before[r.id] ??= { name: cur.name, abv: cur.abv, price: cur.price, age: cur.age };
  const p = { ...cur };
  for (const k of ['name', 'age', 'sub', 'dist', 'region']) if (r[k] && r[k] !== SAME) p[k] = r[k];
  if (r.abv && r.abv !== SAME) p.abv = +r.abv; if (r.price && r.price !== SAME) p.price = +r.price;
  if (Number.isNaN(p.abv) || Number.isNaN(p.price)) throw new Error('bad number ' + r.id);
  if (r.tags && r.tags !== SAME) p.tasting = r.tags.split(',').map((x) => x.trim());
  const f = `products/${r.id}.html`; let h = rd(f).replace(/\r\n/g, '\n');
  if (r.about) {
    const x = { ...p, about: r.about, nose: r.nose, palate: r.palate, finish: r.finish };
    const e = entry(x); p.desc = e.desc; p.metaDesc = e.metaDesc;
    const guide = (h.match(/<p class="pdp-guide"[\s\S]*?<\/p>/) || [])[0];
    const bp = r.nose ? '' : (h.match(/<!--bp-start-->[\s\S]*?<!--bp-end-->/) || [])[0];
    const sku = (h.match(/"sku": "CW-(\d+)"/) || [])[1]; const k = seo[r.id];
    const v = (h.match(/fetchpriority="high" src="[^"?]*\?v=(\w+)"/) || [])[1];
    h = buildPage(x, { sku, keywords: [k.primary, ...(k.secondary || [])], guide, bp, imgv: p.imgv || v });
    if (!sku) h = h.split('CW-undefined').join((rd(f).match(/"sku": "([^"]+)"/) || [])[1]); // older pages use codes such as ca_can126
  } else {
    if (p.name !== cur.name) throw new Error('a new name needs a new description: ' + r.id);
    const i0 = h.indexOf('<!--related-start-->'), i1 = h.indexOf('<!--related-end-->');
    const rel = i0 > 0 && i1 > i0 ? h.slice(i0, i1) : ''; if (rel) h = h.slice(0, i0) + '@@REL@@' + h.slice(i1);
    if (p.price !== cur.price) {
      const map = new Map(); const add = (a, b) => { map.set(money(a), money(b)); map.set('$' + a.toFixed(2), money(b)); map.set('"' + a.toFixed(2) + '"', '"' + b.toFixed(2) + '"'); };
      const s = (x) => [x, r2(x * 0.85), r2(x - r2(x * 0.85)), r2(x * 0.9)];
      const A = s(cur.price), B = s(p.price); for (const q of [3, 2, 1, 0]) add(A[q], B[q]);
      const re = new RegExp([...map.keys()].sort((a, b) => b.length - a.length).map((x) => x.replace(/[$.]/g, '\\$&') + (x[0] === '$' ? '(?![\\d,]*\\d)' : '')).join('|'), 'g');
      h = h.replace(re, (m) => map.get(m));
      if ((cur.price > 900) !== (p.price > 900)) h = h.replace(/("shippingRate":\s*\{[^}]*"value":\s*)"?[\d.]+"?/, (m, a) => a + (p.price > 900 ? 0 : 24.35));
      if (band(cur.price) !== band(p.price)) {
        const w = band(p.price);
        h = h.replace(/(At \$[\d,.]+\d, )(?:it's an easy, versatile bottle|it's a genuine step up|this is a serious collector's bottle)[^.<"]*(?:U\.S\. states and 7 Canadian provinces|where in stock)/g, (m, a) => a + LINES.A[w])
          .replace(/(riced at \$[\d,.]+\d, )(?:it's a reliable everyday pour|it rewards drinkers|it's aimed squarely)[^.<"]*(?:U\.S\. states and 7 Canadian provinces|where in stock)/g, (m, a) => a + LINES.B[w]);
      }
    }
    if (p.abv !== before[r.id].abv) {
      // strength appears in the spec box, the meta description, the FAQ and the summary; some pages held two different values
      const N = '\\d+(?:\\.\\d+)?', B = (m) => (m[0] === 'B' ? 'Bottled' : 'bottled');
      if (p.abv) {
        h = h.replace(new RegExp(`(<span class="spec-val">)${N}%(</span><span class="spec-key">ABV)`), (m, x, y) => `${x}${fmt(p.abv)}%${y}`)
          .replace(new RegExp(`[Bb]ottled at ${N}% ABV`, 'g'), (m) => `${B(m)} at ${p.abv}% ABV`)
          .replace(new RegExp(`((?:in stock|online) at Caskworth for \\$[\\d,.]+\\d), ${N}% ABV`, 'g'), (m, x) => `${x}, ${p.abv}% ABV`);
      } else {
        h = h.replace(new RegExp(`<span class="spec-val">${N}%</span><span class="spec-key">ABV`), '<span class="spec-val">Varies</span><span class="spec-key">Strength')
          .replace(new RegExp(`bottled at ${N}% ABV as an? [^.<"]*release`, 'g'), 'bottled at a strength that varies by release and is printed on the label')
          .replace(new RegExp(`[Bb]ottled at ${N}% ABV`, 'g'), (m) => `${B(m)} at a strength that varies by release`)
          .replace(new RegExp(`((?:in stock|online) at Caskworth for \\$[\\d,.]+\\d), ${N}% ABV`, 'g'), '$1');
      }
      for (const m of h.matchAll(new RegExp(`(?<![\\d.])(${N})% ABV`, 'g'))) if (+m[1] !== p.abv) warn.push(r.id + ': ' + h.slice(Math.max(0, m.index - 60), m.index + 12).replace(/\n/g, ' '));
    }
    if (rel) h = h.replace('@@REL@@', () => rel);
    p.metaDesc = (p.metaDesc || '').replace(/\$[\d,.]+\d\.$/, money(p.price) + '.');
    if (p.abv && cur.abv && p.abv !== cur.abv) for (const k of ['desc', 'metaDesc']) p[k] = p[k].replace(new RegExp(`(?<![\\d.])${String(cur.abv).replace('.', '\\.')}%`, 'g'), p.abv + '%');
  }
  fs.writeFileSync(f, h);
  by.set(r.id, p); out.push(r.id); report.push({ id: r.id, was: before[r.id], now: { name: p.name, abv: p.abv, price: p.price, age: p.age }, source: r.source });
}
// catalogue lines
const nl = src.includes('\r\n') ? '\r\n' : '\n'; const ids = new Set(out); let n = 0;
const js = (o) => '  {' + Object.entries(o).map(([k, v]) => `${k}:${JSON.stringify(v)}`).join(',') + '}';
fs.writeFileSync('assets/js/catalog.source.js', src.split(nl).map((l) => { const m = l.match(/^\s*\{\s*"?id"?:\s*"([^"]+)"/); if (!m || !ids.has(m[1])) return l; n++; return js(by.get(m[1])) + (l.trimEnd().endsWith(',') ? ',' : ''); }).join(nl));
if (n !== ids.size) throw new Error(`catalogue lines changed ${n}, expected ${ids.size}`);
fs.writeFileSync(BF, JSON.stringify(before, null, 1) + '\n');
fs.writeFileSync(CORR + '-ids.json', JSON.stringify(out, null, 1) + '\n');
fs.writeFileSync(CORR + '-report.json', JSON.stringify(report, null, 1) + '\n');
console.log('corrected', out.length, 'rebuilt', rows.filter((r) => r.about).length);
if (warn.length) console.log('strengths to read by hand:\n' + warn.join('\n'));
