// Rebuilds everything that is derived from the catalogue, so it can never drift from it:
//   category grids and "All ..." lists, the shop hub list, brand-page cards, counts and price ranges,
//   CW_VALID_PDP + minified JS, api/products.json, the Merchant feed and the numbers quoted in llms.txt etc.
//   node tools/rebuild-catalog-pages.mjs          (idempotent; run after any edit to catalog.source.js)
// Brand membership of bottles that are not on a brand page yet comes from content/brand-additions.json.
import fs from 'fs';
import vm from 'vm';
import { execFileSync } from 'child_process';

const V = '20261226a'; // cache version for app.js / catalog.js
const rd = (f) => fs.readFileSync(f, 'utf8');
const stats = {};
const note = (k, n = 1) => { stats[k] = (stats[k] || 0) + n; };
function edit(f, fn) { // keeps the file's own line endings, writes only when something changed
  const raw = rd(f), crlf = raw.includes('\r\n');
  const h = raw.replace(/\r\n/g, '\n'), o = fn(h);
  if (o !== h) { fs.writeFileSync(f, crlf ? o.replace(/\n/g, '\r\n') : o); note('files'); }
}
const ctx = {};
vm.runInNewContext(rd('assets/js/catalog.source.js').replace('const PRODUCTS', 'var PRODUCTS'), ctx);
const P = JSON.parse(JSON.stringify(ctx.PRODUCTS));
const byId = new Map(P.map((p) => [p.id, p]));
if (byId.size !== P.length) throw new Error('duplicate product id');
for (const p of P) if (!fs.existsSync(`products/${p.id}.html`)) throw new Error('no page for ' + p.id);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => '$' + Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const short = (n) => (n >= 1000 ? '$' + Math.round(n).toLocaleString('en-US') : '$' + Number(n).toFixed(2)); // same as app.js
const crypto = (n) => Math.round(n * 0.9 * 100) / 100;
const TODAY = '2026-12-25';

const CATS = { bourbon: 'Bourbon', scotch: 'Scotch Whisky', japanese: 'Japanese Whisky', irish: 'Irish Whiskey', rye: 'Rye Whiskey', canadian: 'Canadian Whisky', world: 'World Whisky', allocated: 'Rare & Allocated', cognac: 'Cognac', brandy: 'Brandy & Armagnac', gifts: 'Gift Sets' };
const inCat = (t) => P.filter((p) => p.tag === t);
const range = (l) => [Math.min(...l.map((p) => p.price)), Math.max(...l.map((p) => p.price))];

const link = (p) => `<a href="/products/${p.id}" style="font-size:12px;color:var(--muted2);text-decoration:none;line-height:1.6;">${esc(p.name)}</a>`;
const badge = (p) => (p.badge ? `<span class="pc-badge badge-${p.badge}">${{ hot: 'Hot', new: 'New', rare: 'Rare' }[p.badge] || ''}</span>` : '');
const imgV = (p) => p.imgv || '20260811';
const card = (p, inline) => `<div class="pc" data-pid="${p.id}"><a href="/products/${p.id}" class="pc-img-link"><div class="pc-img-wrap">${badge(p)}<img src="${p.img}?v=${imgV(p)}" alt="${esc(p.name)} — Premium Whisky at Caskworth" loading="lazy" onerror="this.onerror=null;this.src='/assets/images/placeholder.svg'" width="220" height="280"></div></a><div class="pc-info"><div class="pc-cat">${p.cat}</div><a href="/products/${p.id}" class="pc-name-link"><div class="pc-name">${esc(p.name)}</div></a><div class="pc-dist">${esc(p.dist)}</div><div class="pc-price">${short(p.price)}</div><div class="pc-crypto">&#127881; ${short(crypto(p.price))} with crypto</div><div class="pc-btns"><button class="pc-atc" type="button"${inline ? ` onclick="addToCart('${p.id}',1)"` : ''}>Add to Cart</button><a href="/products/${p.id}" class="pc-view-btn">Details ↗</a></div></div></div>`;

// 1. category pages
const oldCount = {};
for (const t of Object.keys(CATS)) {
  const f = `shop/${t}/index.html`; const list = inCat(t); if (!fs.existsSync(f)) { if (list.length) throw new Error('no page for category ' + t); continue; }
  edit(f, (h) => {
    const g0 = h.indexOf('id="shop-grid">'); const g1 = h.indexOf('</div></section>', g0);
    const seg = h.indexOf('</div>\n</div></section>', g0);
    if (g0 < 0 || seg < 0) throw new Error('grid not found ' + f);
    h = h.slice(0, g0 + 15) + list.map((p) => card(p, false)).join('') + h.slice(seg);
    const hm = h.match(/<h2 class="section-title">All [^<]*\((\d+)\)<\/h2>/); if (!hm) throw new Error('list heading not found ' + f);
    const n = hm[1]; oldCount[t] = +n;
    h = h.replace(hm[0], () => hm[0].replace(`(${n})`, `(${list.length})`));
    const l0 = h.indexOf('<div style="display:flex;flex-wrap:wrap;', h.indexOf('<h2 class="section-title">All ')); const l1 = h.indexOf('</div>', l0);
    const open = h.slice(l0, h.indexOf('>', l0) + 1);
    h = h.slice(0, l0) + open + '\n    ' + list.map(link).join('\n      ') + '\n  ' + h.slice(l1);
    const [lo, hi] = range(list);
    h = h.replace(/\$[\d,]+\.\d\d( (?:to|and runs to) )\$[\d,]+\.\d\d( across )\d+( bottles)/g, (m, a, b, c) => { note('ranges'); return money(lo) + a + money(hi) + b + list.length + c; });
    const cheap = list.reduce((a, b) => (b.price < a.price ? b : a));
    h = h.replace(/( at Caskworth ranges from )\$[\d,.]*\d( to )\$[\d,.]*\d/g, (m, a, b) => a + money(lo) + b + money(hi));
    h = h.replace(/(The most affordable [^<"]*? bottle is )[^<"]*? at \$[\d,]+\.\d\d/g, (m, a) => { note('cheapest'); return a + esc(cheap.name) + ' at ' + money(cheap.price); });
    h = h.replace(new RegExp(`(carries )${n}( [A-Z])`, 'g'), (m, a, b) => { note('counts'); return a + list.length + b; });
    return h;
  });
}
// 2. shop hub list
const total = P.length;
edit('shop/index.html', (h) => {
  const s = h.indexOf('<section class="product-index-seo"'); const e = h.indexOf('</section>', s); let b = h.slice(s, e);
  for (const [t, label] of Object.entries(CATS)) {
    const list = inCat(t); if (!list.length) continue;
    const re = new RegExp(`(text-transform:uppercase;[^>]*>)${label.replace(/&/g, '(?:&amp;|&)')} \\(\\d+\\)(</h3>)`);
    if (!re.test(b)) {
      const block = `  <div class="pi-cat" style="margin-bottom:22px;">\n    <h3 style="font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-a11y);margin-bottom:10px;">${esc(label)} (${list.length})</h3>\n    <p style="font-size:12px;color:var(--muted);margin:-4px 0 12px;">Single malts from outside the classic whisky countries. See the <a href="/shop/${t}/">${label} page</a>.</p>\n    <div style="display:flex;flex-wrap:wrap;gap:6px 16px;">\n    </div>\n  </div>\n`;
      const at = b.indexOf('  <div class="pi-cat"', b.indexOf('Canadian Whisky (')); b = b.slice(0, at) + block + b.slice(at);
    }
    b = b.replace(re, (m, a, c) => a + esc(label) + ` (${list.length})` + c);
    const at = b.search(re); const l0 = b.indexOf('<div style="display:flex', at); const o = b.indexOf('>', l0) + 1; const l1 = b.indexOf('</div>', o);
    b = b.slice(0, o) + '\n      ' + list.map(link).join('\n      ') + '\n    ' + b.slice(l1); note('hub', list.length);
  }
  return h.slice(0, s) + b + h.slice(e);
});
// 3. brand pages: refresh every card, add new bottles, fix counts and price range
const add = fs.existsSync('content/brand-additions.json') ? JSON.parse(rd('content/brand-additions.json')) : {};
for (const d of fs.readdirSync('shop/brands')) {
  const f = `shop/brands/${d}/index.html`; if (!fs.existsSync(f)) continue;
  edit(f, (h) => {
    const g0 = h.indexOf('id="brand-grid">'); if (g0 < 0) return h; const g1 = h.indexOf('\n  </div>', g0);
    const old = [...h.slice(g0, g1).matchAll(/class="pc" data-pid="([^"]+)"/g)].map((m) => m[1]);
    const ids = [...new Set([...old, ...(add[d] || [])])].filter((i) => byId.has(i));
    const list = ids.map((i) => byId.get(i)).sort((a, b) => a.price - b.price || a.id.localeCompare(b.id));
    const mv = h.slice(g0, g1);
    const vOf = (p) => (mv.match(new RegExp(`products/${p.id}\\.webp\\?v=(\\w+)`)) || [])[1] || p.imgv || '20260915b';
    h = h.slice(0, g0 + 16) + '\n' + list.map((p) => '      ' + card({ ...p, imgv: p.imgv || vOf(p) }, true)).join('\n') + h.slice(g1);
    const d0 = h.indexOf('link list</summary>'); if (d0 > 0) { const l0 = h.indexOf('<div', d0), o = h.indexOf('>', l0) + 1, l1 = h.indexOf('</div>', o); h = h.slice(0, o) + '\n      ' + list.map(link).join('\n      ') + '\n    ' + h.slice(l1); }
    const n0 = old.length, n1 = list.length; const [lo, hi] = range(list);
    if (n0 !== n1) {
      note('brandPagesGrown'); let k = 0;
      h = h.replace(new RegExp(`(<h2 class="section-title">All [^<]*\\()${n0}(\\)</h2>)`), (m, a, b) => { k++; return a + n1 + b; });
      h = h.replace(new RegExp(`\\b((?:we carry|carries|stocks|have|has|across|all) )${n0}( [^<"]{0,60}?\\b(?:bottles?|expressions?|products?)\\b)`, 'gi'), (m, a, b) => { k++; return a + n1 + (n0 === 1 ? b.replace(/\bbottle\b/, 'bottles').replace(/\bexpression\b/, 'expressions').replace(/\bproduct\b/, 'products') : b); });
      console.log(`brand ${d}: ${n0} -> ${n1} bottles, ${k} counts updated`);
    }
    // every "N Brand bottles from $a to $b" sentence, and "Brand at $a at Caskworth" when there is now more than one
    const span = n1 === 1 ? `at ${money(lo)}` : `from ${money(lo)} to ${money(hi)}`;
    h = h.replace(/\b\d+ ([A-Z][^<>"$:]{0,50}?) bottles? (?:from \$[\d,]+\.\d\d(?: to \$[\d,]+\.\d\d)?|at \$[\d,]+\.\d\d)/g, (m, a) => { note('brandRange'); return `${n1} ${a} bottle${n1 === 1 ? '' : 's'} ${span}`; });
    if (n1 > 1) h = h.replace(/(: )([A-Z][^<>"$:]{0,50}?) at \$[\d,]+\.\d\d( at Caskworth, with)/g, (m, a, b, c) => { note('brandRange'); return `${a}${n1} ${b} bottles ${span}${c}`; });
    h = h.replace(/(most affordable [^<"]*?bottle at Caskworth is )[^<"]*? at \$[\d,]+\.\d\d/g, (m, a) => { note('brandCheapest'); return `${a}${esc(list[0].name)} at ${money(list[0].price)}`; });
    h = h.replace(/( at Caskworth (?:ranges|range) from )\$[\d,.]*\d( to )\$[\d,.]*\d/g, (m, a, b) => a + money(lo) + b + money(hi));
    h = h.replace(/(Prices run from )\$[\d,]+\.\d\d( to )\$[\d,]+\.\d\d/g, (m, a, b) => a + money(lo) + b + money(hi));
    // the other sentence shapes that quote the brand's range or count
    const D = '\\$[\\d,]+(?:\\.\\d\\d)?', bt = n1 === 1 ? '1 bottle' : n1 + ' bottles';
    h = h.replace(new RegExp(`(price at Caskworth )(?:starts at ${D} and runs to ${D}|runs from ${D} to ${D}|is ${D})( across )\\d+ bottles?`, 'g'), (m, a, b) => n1 === 1 ? `${a}is ${money(lo)}` : `${a}runs from ${money(lo)} to ${money(hi)}${b}${bt}`)
      .replace(new RegExp(`( across )\\d+ bottles?, (?:from ${D} to ${D}|at ${D})`, 'g'), (m, a) => n1 === 1 ? `: 1 bottle at ${money(lo)}` : `${a}${bt}, from ${money(lo)} to ${money(hi)}`)
      .replace(new RegExp(`(at Caskworth) (?:is|are) priced (?:at ${D}|from ${D} to ${D})\\.`, 'g'), (m, a) => n1 === 1 || lo === hi ? `${a} is priced at ${money(lo)}.` : `${a} ranges from ${money(lo)} to ${money(hi)}.`)
      .replace(new RegExp(`(price range runs from )${D} to ${D}( across )\\d+ bottles?`, 'g'), (m, a, b) => `${a}${money(lo)} to ${money(hi)}${b}${bt}`);
    return h;
  });
}
// 4. app.js + catalog.js
edit('assets/js/app.source.js', (s) => s
  .replace(/const CW_VALID_PDP = new Set\(\[[^\]]*\]\);?/, () => `const CW_VALID_PDP = new Set(${JSON.stringify(P.map((p) => p.id))});`)
  .replace('const slug=makeProductSlug(p.name);\n    const hasPdp=', 'const slug=String(p.id);\n    const hasPdp=')
  .replace(/CATALOG_V = '\w+'/, `CATALOG_V = '${V}'`));
for (const [a, b] of [['app.source.js', 'app.js'], ['catalog.source.js', 'catalog.js']]) execFileSync(process.execPath, ['node_modules/terser/bin/terser', `assets/js/${a}`, '--compress', '--mangle', '-o', `assets/js/${b}`]);
// 5. API and feed
const api = JSON.parse(rd('api/products.json')); api.generated = TODAY; api.count = total;
const strip = (h) => (h.match(/<p class="pdp-description">([\s\S]*?)<\/p>/) || [])[1]?.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
api.products = P.map((p) => ({ slug: p.id, name: p.name, category: p.cat, subcategory: p.sub, distillery: p.dist, region: p.region, age: p.age, abv_percent: p.abv || null, price_usd: p.price, currency: 'USD', tasting_notes: p.tasting, description: p.desc, url: `https://caskworth.com/products/${p.id}`, image: `https://caskworth.com${p.img}` }));
fs.writeFileSync('api/products.json', JSON.stringify(api, null, 2) + '\n');
{
  const raw = rd('feeds/google-merchant.tsv'), nl = raw.includes('\r\n') ? '\r\n' : '\n'; const L = raw.split(/\r?\n/).filter(Boolean); const head = L[0];
  const old = new Map(L.slice(1).map((l) => { const r = l.split('\t'); return [r[3].split('/').pop(), r]; }));
  const rows = P.map((p) => {
    const h = rd(`products/${p.id}.html`); const o = JSON.parse(h.match(/<script type="application\/ld\+json">(\{\s*"@context": "https:\/\/schema\.org",\s*"@type": "Product"[\s\S]*?)<\/script>/)[1]);
    const r = old.get(p.id) || []; const image = o.image;
    return [r[0] || o.sku, p.name, strip(h) || p.desc, `https://caskworth.com/products/${p.id}`, image, p.price.toFixed(2) + ' USD', r[6] || 'in_stock', 'new', p.dist, r[9] || 'no', r[10] || 'Food, Beverages & Tobacco > Beverages > Alcoholic Beverages > Liquor & Spirits', p.cat].map((x) => String(x).replace(/[\t\r\n]+/g, ' ')).join('\t');
  });
  fs.writeFileSync('feeds/google-merchant.tsv', [head, ...rows].join(nl) + nl);
}
// 6. numbers quoted elsewhere
const oldTotal = +((rd('llms.txt').match(/(\d+) bottles across/) || [])[1] || 0);
const brands = fs.readdirSync('shop/brands').filter((d) => fs.existsSync(`shop/brands/${d}/index.html`)).length;
if (oldTotal && oldTotal !== total) for (const f of ['index.html', 'llms.txt', '.well-known/mcp/server-card.json', 'shop/index.html', 'shop/brands/index.html', 'openapi.json', 'api/health.json'])
  edit(f, (h) => h.replace(new RegExp(`(numberOfItems": |carries |Explore all |across |"products": |Returns all |provinces\\. )${oldTotal}\\b`, 'g'), (m, a) => { note('totals'); return a + total; }));
edit('llms.txt', (h) => {
  for (const [t] of Object.entries(CATS)) { const n = inCat(t).length; h = h.replace(new RegExp(`(\\(https://caskworth\\.com/shop/${t}/\\): )\\d+( bottles)`), (m, a, b) => a + n + b); }
  if (inCat('world').length && !h.includes('/shop/world/')) h = h.replace(/(- \[Rare & Allocated\])/, () => `- [World Whisky](https://caskworth.com/shop/world/): ${inCat('world').length} bottles\n- [Rare & Allocated]`);
  return h;
});
// 7. cache version on every page that loads the scripts
const SKIP = new Set(['node_modules', '.git', 'Reviews Folder', 'Products to Stock', 'docs', 'content', 'tools', 'backlink-outreach', 'New Keywords Cluster for Cask Worth', 'New CASK WORTH Product images', 'new cask worth images']);
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (SKIP.has(e.name)) continue; const p = d + '/' + e.name; if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) { const h = rd(p); const o = h.replace(/(\/assets\/js\/(?:app|catalog)\.js\?v=)\w+/g, (m, a) => a + V); if (o !== h) { fs.writeFileSync(p, o); note('versioned'); } } } })('.');
console.log({ total, ...Object.fromEntries(Object.keys(CATS).map((t) => [t, inCat(t).length])), ...stats });
