// Turns wrongly described listings into the real bottle, and retires listings with no real bottle behind them.
//   node tools/convert-listings.mjs <folder with sourced photos>
// Data: content/luxury-identities-2026-12.txt (old id -> real bottle) and content/retired-listings-2026-12.txt (old id -> where it redirects).
// Every old address gets a 301. Safe to rerun: rows whose old page is already gone are skipped unless the new page needs a rebuild.
// Then run: correct-products, phase5-products <ids>, related-bottles, rebuild-catalog-pages, christmas-promo apply, sync-webpage-schema, update-sitemap.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { rd, entry, buildPage, loadCatalog } from './lib-product-page.mjs';
const sharp = createRequire(import.meta.url)('sharp');
const PHOTOS = process.argv[2]; const PHOTO_V = '20261225a';
const lines = f => rd(f).split(/\r?\n/).filter(l => l && l[0] !== '#');
const rows = lines('content/luxury-identities-2026-12.txt').map(l => {
  const c = l.split('|'); if (c.length !== 15) throw new Error(`${c.length} columns: ${l.slice(0, 60)}`);
  const [id, old, name, tag, sub, dist, region, abv, age, price, tags, about, photo, kw, source] = c.map(x => x.trim());
  return { id, old, name, tag, sub, dist, region, abv: +abv, age, price: +price, tasting: tags.split(','), about, photo, kw, source };
});
const retired = lines('content/retired-listings-2026-12.txt').map(l => l.split(' => ').map(x => x.trim()));
const { src, list } = loadCatalog(); const by = new Map(list.map(p => [p.id, p]));
const seo = JSON.parse(rd('content/product-seo.json'));
const imgPath = id => `assets/images/products/${id}.webp`, page = id => `products/${id}.html`;
let maxSku = 0; for (const f of fs.readdirSync('products')) { const m = rd('products/' + f).match(/"sku": "CW-(\d+)"/); if (m) maxSku = Math.max(maxSku, +m[1]); }

const report = [], fresh = new Map(), gone = new Set(), missing = [];
for (const p of rows) {
  const was = by.get(p.old); if (!was) { console.log('already converted', p.id); continue; }
  const h = rd(page(p.old));
  // photo
  let imgv = was.imgv;
  if (p.photo === '=') { if (p.id !== p.old) fs.copyFileSync(imgPath(p.old), imgPath(p.id)); }
  else {
    const f = path.join(PHOTOS, p.photo + '.bin'); if (!fs.existsSync(f)) { missing.push(p.id); continue; }
    const [r0, g0, b0] = await sharp(f).flatten({ background: '#ffffff' }).extract({ left: 1, top: 1, width: 1, height: 1 }).raw().toBuffer(); // keep the photo's own backdrop
    await sharp(f).flatten({ background: '#ffffff' }).resize(480, 640, { fit: 'contain', background: { r: r0, g: g0, b: b0 } }).webp({ quality: 84 }).toFile(imgPath(p.id) + '.tmp');
    fs.renameSync(imgPath(p.id) + '.tmp', imgPath(p.id)); imgv = PHOTO_V;
  }
  const sku = (h.match(/"sku": "CW-(\d+)"/) || [])[1] || ++maxSku;
  const primary = p.kw; seo[p.id] = { primary, secondary: [`${p.kw} price`, `buy ${p.kw}`, `${p.kw} for sale`, `buy ${p.kw} online`, `${p.kw} delivery`], src: 'name-based; to be checked in Semrush' };
  const html = buildPage(p, { sku, keywords: [primary, ...seo[p.id].secondary], imgv });
  const e = entry(p); if (imgv) e.imgv = imgv; else delete e.imgv;
  fs.writeFileSync(page(p.id), html);
  fresh.set(p.old, e); report.push({ id: p.id, old: p.old, was: { name: was.name, abv: was.abv, price: was.price, age: was.age }, now: { name: p.name, abv: p.abv, price: p.price, age: p.age }, source: p.source });
  if (p.id !== p.old) { gone.add(p.old); delete seo[p.old]; }
}
if (missing.length) { console.log('NO PHOTO YET, left as they were:', missing.join(' ')); }
for (const [a] of retired) if (by.has(a)) { gone.add(a); delete seo[a]; }

// catalogue: replace converted lines in place, drop retired ones
const nl = src.includes('\r\n') ? '\r\n' : '\n';
const js = o => '  {' + Object.entries(o).map(([k, v]) => `${k}:${JSON.stringify(v)}`).join(',') + '}';
fs.writeFileSync('assets/js/catalog.source.js', src.split(nl).flatMap(l => {
  const m = l.match(/^\s*\{\s*"?id"?:\s*"([^"]+)"/); if (!m) return [l];
  if (fresh.has(m[1])) return [js(fresh.get(m[1])) + (l.trimEnd().endsWith(',') ? ',' : '')];
  return gone.has(m[1]) ? [] : [l];
}).join(nl));

// redirects: point old addresses at the new page and flatten any rule that already led to an old address
const to = new Map([...retired, ...rows.filter(p => p.id !== p.old && fresh.has(p.old)).map(p => [p.old, '/products/' + p.id])].filter(([a]) => gone.has(a)));
let r = rd('_redirects'); const rn = r.includes('\r\n') ? '\r\n' : '\n';
let L = r.split(rn).map(l => { const p = l.trim().split(/\s+/); const m = p[1] && p[0][0] === '/' && p[1].match(/^\/products\/([a-z0-9-]+)$/); return m && to.has(m[1]) ? `${p[0]}  ${to.get(m[1])}  ${p[2] || 301}` : l; });
const have = new Set(L.map(l => l.trim().split(/\s+/)[0]));
const add = []; for (const [a, b] of to) for (const s of [`/products/${a}`, `/products/${a}.html`]) if (!have.has(s)) add.push(`${s}  ${b}  301`);
const at = L.findIndex(l => /^\/products\//.test(l.trim())); L.splice(at < 0 ? L.length : at, 0, ...add);
L = L.filter(l => { const p = l.trim().split(/\s+/); return !(p.length > 1 && p[0] === p[1]); });
fs.writeFileSync('_redirects', L.join(rn));

// links and hidden references in every page
const files = []; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (/^(node_modules|\.git|Products to Stock|Reviews Folder|content|docs|tools)$/.test(e.name)) continue; const p = path.posix.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(html|txt|json|xml)$/.test(p) && p !== 'sitemap.xml') files.push(p); } }; walk('.');
let touched = 0;
for (const f of files) { if ([...gone].some(a => f === page(a))) continue; const h = rd(f); let o = h; for (const [a, b] of to) if (o.includes(a)) o = o.replace(new RegExp(`/products/${a}(?![a-z0-9-])(?:\\.html)?`, 'g'), b); if (o !== h) { fs.writeFileSync(f, o); touched++; } }
for (const a of gone) for (const f of [page(a), imgPath(a)]) if (fs.existsSync(f)) fs.unlinkSync(f);

fs.writeFileSync('content/product-seo.json', JSON.stringify(seo, null, 1) + '\n');
const RF = 'content/luxury-identities-2026-12-report.json'; const old = fs.existsSync(RF) ? JSON.parse(rd(RF)) : [];
fs.writeFileSync(RF, JSON.stringify([...old.filter(x => !report.some(y => y.id === x.id)), ...report], null, 1) + '\n');
console.log({ converted: report.length, retired: retired.filter(([a]) => gone.has(a)).length, redirectsAdded: add.length, pagesRelinked: touched, rules: L.filter(l => l.trim() && l.trim()[0] !== '#').length });
