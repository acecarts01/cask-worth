// Adds the bottles in content/new-products-2026-12.txt to the catalogue and builds their product pages.
//   node tools/add-products.mjs            (idempotent: a rerun refreshes the same entries and pages)
// Then run: phase5-products.mjs --new, related-bottles.mjs, rebuild-catalog-pages.mjs, sync-webpage-schema.mjs
// Facts come only from the data file; keywords from content/product-seo.json (written by this script from the kw column file).
import fs from 'fs';
import vm from 'vm';
import { rd, slugify, entry, buildPage } from './lib-product-page.mjs';
const KW = JSON.parse(rd('content/new-products-2026-12-keywords.json'));

export const items = rd('content/new-products-2026-12.txt').split(/\r?\n/).filter((l) => /^[\w@-]+\|/.test(l)).map((l) => {
  const [no, name, tag, sub, dist, region, abv, age, price, tags, nose, palate, finish, about] = l.split('|');
  return { no, name, tag, sub, dist, region, abv: +abv, age, price: +price, tasting: tags.split(','), nose, palate, finish, about, id: no.split('@')[1] || slugify(name) };
});
const src = rd('assets/js/catalog.source.js'), ctx = {};
vm.runInNewContext(src.replace('const PRODUCTS', 'var PRODUCTS'), ctx);
const RETIRED = ['forty-creek-blood-oath-pact-no7']; // was filed as Canadian; replaced by blood-oath-pact-no-7
const mine = new Set([...items.map((p) => p.id), ...RETIRED]);
const have = new Set(ctx.PRODUCTS.map((p) => p.id));
let sku = 0; const skuOf = {};
for (const f of fs.readdirSync('products')) { const m = rd('products/' + f).match(/"sku": "CW-(\d+)"/); if (m) { sku = Math.max(sku, +m[1]); skuOf[f.replace('.html', '')] = m[1]; } }

// catalogue: replace own lines, append new ones
{
  const nl = src.includes('\r\n') ? '\r\n' : '\n'; const end = src.lastIndexOf('];');
  let body = src.slice(0, end).split(nl).filter((l) => { const m = l.match(/^\s*\{\s*"?id"?:\s*"([^"]+)"/); return !(m && mine.has(m[1])); }).join(nl).trimEnd();
  if (!body.endsWith(',')) body += ',';
  const js = (o) => '  {' + Object.entries(o).map(([k, v]) => `${k}:${JSON.stringify(v)}`).join(',') + '}';
  fs.writeFileSync('assets/js/catalog.source.js', body + nl + items.map((p) => js(entry(p))).join(',' + nl) + nl + src.slice(end));
}
// keywords
const seo = JSON.parse(rd('content/product-seo.json'));
for (const r of RETIRED) delete seo[r];
for (const p of items) {
  const k = KW[p.no]; if (!k) throw new Error('no keyword ' + p.no);
  const base = k.kw.replace(/^buy /, '');
  seo[p.id] = { primary: k.kw, secondary: k.secondary || [`buy ${base}`, `${base} price`, `${base} for sale`, `buy ${base} online`, `${base} delivery`], src: k.src || `Semrush US Dec 2026: volume ${k.us}, KD ${k.kd || 'n/a'}; secondaries are buy-intent variants, volumes not checked` };
}
fs.writeFileSync('content/product-seo.json', JSON.stringify(seo, null, 2) + '\n');

// pages
for (const p of items) {
  const old = fs.existsSync(`products/${p.id}.html`) ? rd(`products/${p.id}.html`).replace(/\r\n/g, '\n') : '';
  const guide = (old.match(/<p class="pdp-guide"[\s\S]*?<\/p>/) || [])[0];
  fs.writeFileSync(`products/${p.id}.html`, buildPage(p, { sku: skuOf[p.id] || ++sku, keywords: [seo[p.id].primary, ...seo[p.id].secondary], guide }));
}
fs.writeFileSync('content/new-products-2026-12-ids.json', JSON.stringify(items.map((p) => p.id), null, 1) + '\n');
console.log('bottles', items.length, 'new to catalogue', items.filter((p) => !have.has(p.id)).length);
