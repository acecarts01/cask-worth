// Keeps sitemap.xml in step with the site: adds missing indexable product, category and brand pages,
// drops entries whose page is gone or noindex, refreshes image versions, and sets lastmod for changed pages.
//   node tools/update-sitemap.mjs 2026-12-24 [file-with-changed-paths]     idempotent
import fs from 'fs';
const DATE = process.argv[2] || new Date().toISOString().slice(0, 10);
const changed = new Set(process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8').split(/\r?\n/).filter(Boolean) : []);
const PRODUCTS = new Function(fs.readFileSync('assets/js/catalog.source.js', 'utf8') + ';return PRODUCTS')(); const by = new Map(PRODUCTS.map(p => [p.id, p]));
const B = 'https://caskworth.com'; let x = fs.readFileSync('sitemap.xml', 'utf8');
const file = u => { const p = u.slice(B.length); if (p === '' || p === '/') return 'index.html'; if (p.endsWith('/')) return p.slice(1) + 'index.html'; return p.slice(1) + (/\.\w+$/.test(p) ? '' : '.html'); };
const live = f => fs.existsSync(f) && !/<meta name="robots" content="[^"]*noindex/i.test(fs.readFileSync(f, 'utf8'));
const seen = new Set(); let dropped = [], dated = 0, img = 0, added = [];
x = x.replace(/\s*<url>[\s\S]*?<\/url>/g, e => {
  const u = e.match(/<loc>([^<]*)<\/loc>/)[1], f = file(u);
  if (!live(f)) { dropped.push(u); return ''; }
  seen.add(u); let n = e;
  const p = by.get((u.match(/\/products\/([^/]+)$/) || [])[1]);
  if (p) n = n.replace(/(<image:loc>)[^<]*(<\/image:loc>)/, (m, a, b) => { const v = `${a}${B}${p.img}${p.imgv ? '?v=' + p.imgv : (m.match(/\?v=\w+/) || [''])[0]}${b}`; if (v !== m) img++; return v; });
  if (changed.has(f)) { n = n.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${DATE}</lastmod>`); dated++; }
  return n;
});
const want = [...PRODUCTS.map(p => [`${B}/products/${p.id}`, p]), ...fs.readdirSync('shop', { withFileTypes: true }).filter(d => d.isDirectory() && !['brands', 'product'].includes(d.name)).map(d => [`${B}/shop/${d.name}/`]), ...fs.readdirSync('shop/brands', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => [`${B}/shop/brands/${d.name}/`]), ...fs.readdirSync('blog', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => [`${B}/blog/${d.name}/`])];
let out = '';
for (const [u, p] of want) { if (seen.has(u) || !live(file(u))) continue; added.push(u); out += `\n<url><loc>${u}</loc><lastmod>${DATE}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>${p ? `<image:image><image:loc>${B}${p.img}${p.imgv ? '?v=' + p.imgv : ''}</image:loc></image:image>` : ''}</url>`; }
x = x.replace(/\s*<\/urlset>\s*$/, out + '\n</urlset>\n');
fs.writeFileSync('sitemap.xml', x);
console.log({ kept: seen.size, added: added.length, nonProductsAdded: added.filter(u => !u.includes('/products/')), dropped, dated, img });
