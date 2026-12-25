// Adds crawlable internal links to every product page, and offers.validFrom to the product schema.
//   node tools/related-bottles.mjs          rebuild the block on every page (idempotent)
//
// Why: Search Console listed product pages as "Discovered - currently not indexed" and 281 of 690
// had two or fewer internal links pointing at them. Bottles are ordered by style and price inside
// each category and every page links to its three neighbours on each side, so every bottle also
// RECEIVES six links. The brand page and one buying guide are linked only when that page already
// features the bottle.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALE_START = '2026-11-18'; // the day the current sale price went live (commit 4010d866)
const START = '<!--related-start-->', END = '<!--related-end-->';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');

const ctx = {};
vm.runInNewContext(read('assets/js/catalog.source.js').replace('const PRODUCTS', 'var PRODUCTS'), ctx);
const P = ctx.PRODUCTS.filter((p) => fs.existsSync(path.join(R, 'products', p.id + '.html')));

// category ring
const near = new Map();
for (const cat of new Set(P.map((p) => p.cat))) {
  const ring = P.filter((p) => p.cat === cat).sort((a, b) => a.sub.localeCompare(b.sub) || a.price - b.price || a.id.localeCompare(b.id));
  ring.forEach((p, i) => {
    const out = [];
    for (const d of [1, -1, 2, -2, 3, -3]) {
      const q = ring[(((i + d) % ring.length) + ring.length) % ring.length];
      if (q !== p && !out.includes(q)) out.push(q);
    }
    near.set(p.id, out);
  });
}

// which brand pages and posts already feature each bottle
function featuredIn(dir) {
  const m = new Map();
  for (const d of fs.readdirSync(path.join(R, dir), { withFileTypes: true })) {
    const f = path.join(R, dir, d.name, 'index.html');
    if (!d.isDirectory() || !fs.existsSync(f)) continue;
    const h = fs.readFileSync(f, 'utf8');
    if (/name="robots" content="[^"]*noindex/.test(h)) continue;
    const main = (h.match(/<main[\s\S]*<\/main>/) || [h])[0];
    const title = ((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const slugs = new Set([...main.matchAll(/href="(?:https:\/\/caskworth\.com)?\/products\/([a-z0-9-]+)"/g)].map((x) => x[1]));
    for (const s of slugs) { if (!m.has(s)) m.set(s, []); m.get(s).push({ slug: d.name, title, url: `/${dir}/${d.name}/`, size: slugs.size }); }
  }
  return m;
}
const brands = featuredIn('shop/brands'), posts = featuredIn('blog');
const used = new Map(); // spread the guide links: the least-linked matching guide wins
const stats = { pages: 0, brand: 0, guide: 0, validFrom: 0, noAnchor: [] };

for (const p of P) {
  const f = path.join(R, 'products', p.id + '.html');
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let h = raw.replace(/\r\n/g, '\n');
  const before = h;

  const cards = near.get(p.id).map((q) => `<a href="/products/${q.id}" style="display:block;text-decoration:none;color:inherit;border:1px solid var(--border);border-radius:6px;padding:10px;text-align:center"><img src="${q.img}" alt="${esc(q.name)} bottle" width="120" height="160" loading="lazy" decoding="async" style="width:100%;height:130px;object-fit:contain"><span style="display:block;margin-top:8px;font-size:13px;font-weight:600;line-height:1.35">${esc(q.name)}</span><span style="display:block;font-size:12px;opacity:.75">${esc(q.region.split(',')[0])}${/\d/.test(q.age) ? ' &middot; ' + esc(q.age.replace(/yr$/, ' years')) : ''}</span></a>`);

  const more = [];
  const b = (brands.get(p.id) || []).sort((x, y) => x.size - y.size)[0];
  if (b) { more.push(`<a href="${b.url}">${esc(b.title.replace(/&amp;/g, '&'))}</a>`); stats.brand++; }
  const g = (posts.get(p.id) || []).sort((x, y) => (used.get(x.slug) || 0) - (used.get(y.slug) || 0) || x.size - y.size)[0];
  if (g) { used.set(g.slug, (used.get(g.slug) || 0) + 1); more.push(`<a href="${g.url}">${esc(g.title.replace(/&amp;/g, '&'))}</a>`); stats.guide++; }

  const block = `${START}
<section class="pdp-related" style="margin-top:32px;padding-top:24px;border-top:1px solid var(--border)" aria-label="Similar bottles">
<div class="pdp-section-label">Similar Bottles</div>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;margin-top:12px">
${cards.join('\n')}
</div>${more.length ? `\n<p style="margin-top:14px;font-size:14px">See also: ${more.join(' &middot; ')}</p>` : ''}
</section>
${END}\n`;

  const s = h.indexOf(START), e = h.indexOf(END);
  if (s >= 0 && e > s) h = h.slice(0, s) + h.slice(e + END.length).replace(/^\n/, '');
  const at = h.indexOf('</div><!-- /pdp-wrap -->');
  if (at < 0) { stats.noAnchor.push(p.id); continue; }
  h = h.slice(0, at) + block + h.slice(at);

  h = h.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, body) => {
    let o; try { o = JSON.parse(body); } catch { return m; }
    if (o['@type'] !== 'Product' || !o.offers || !o.offers.priceSpecification || o.offers.validFrom === SALE_START) return m;
    o.offers.validFrom = SALE_START; stats.validFrom++;
    return `<script type="application/ld+json">${JSON.stringify(o, null, 2)}</script>`;
  });
  if (h !== before) { stats.pages++; fs.writeFileSync(f, crlf ? h.replace(/\n/g, '\r\n') : h); }
}
console.log(stats);
