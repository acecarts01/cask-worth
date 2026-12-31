// Phase 4 of the 26-rule set: category pages. Adds a catalogue-based guide and a FAQ item carrying the Phase 2 primary. Idempotent.
//   node tools/phase4-categories.mjs <changed-out-file>
import fs from 'fs';
const [, , OUT] = process.argv; const TODAY = '2026-12-31'; const HUMAN = 'December 31, 2026';
const MAP = JSON.parse(fs.readFileSync('docs/keyword-map-2026-12-31.json', 'utf8')).filter((r) => r.type === 'category');
const CAT = new Map(JSON.parse(fs.readFileSync('api/products.json', 'utf8')).products.map((p) => [p.slug, p]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const dec = (s) => String(s).replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&mdash;/g, '—').replace(/&amp;/g, '&');
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
const CAPS = { xo: 'XO', vsop: 'VSOP', vs: 'VS', usa: 'USA' }; const SMALL = new Set(['for', 'of', 'the', 'and', 'near', 'in']);
function title(kw, brand) {
  let t = kw.split(' ').map((w, i) => CAPS[w] || (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  const words = brand.split(' '); // keep the house's own spelling (apostrophes, accents)
  const rx = new RegExp(words.map((w) => norm(w).split('').join("['’.]?")).join('[ ]?'), 'i');
  if (norm(brand) && rx.test(t)) t = t.replace(rx, brand);
  return t;
}
const changed = []; const report = [];
for (const r of MAP) {
  const slug = r.url.split('/')[2]; const f = `shop/${slug}/index.html`; let h = fs.readFileSync(f, 'utf8'); const orig = h; const eol = h.includes('\r\n') ? '\r\n' : '\n';
  h = h.replace(/<!--p4c-start-->[\s\S]*?<!--p4c-end-->\s*/, '');
  const main = h.slice(h.indexOf('<main'), h.indexOf('<!--buying-guides-->') > 0 ? h.indexOf('<!--buying-guides-->') : h.indexOf('</main>'));
  const items = [...new Set([...main.matchAll(/href="\/products\/([a-z0-9-]+)"/g)].map((m) => m[1]))].map((x) => CAT.get(x)).filter(Boolean).sort((a, b) => a.price_usd - b.price_usd);
  const label = dec(h.match(/<h3[^>]*>([^<]*?) (?:&mdash;|—) Frequently Asked Questions<\/h3>/)[1]).trim();
  const P = title(r.primary, ''); const n = items.length; const unit = slug === 'gifts' ? 'sets' : 'bottles';
  const L = (p) => `<a href="/products/${p.slug}">${esc(p.name)}</a>`;
  const h2 = (t) => `<h2 style="font-size:20px;margin:22px 0 8px;">${esc(t)}</h2>`;
  const h3 = (t) => `<h3 style="font-size:16px;margin:16px 0 6px;">${esc(t)}</h3>`;
  const short = (p) => String(p.description || '').split(/(?<=\.)\s+/).slice(0, 1).join(' ');
  const count = (get) => Object.entries(items.reduce((a, p) => { for (const k of [].concat(get(p) || [])) a[k] = (a[k] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
  const bands = [['under $50', 0, 50], ['$50 to $100', 50, 100], ['$100 to $300', 100, 300], ['$300 and above', 300, 1e12]];
  const out = [];
  out.push(h2(`${P}: where should you start?`));
  out.push(`<p>Start with your budget. This page lists ${n} ${unit}, from ${money(items[0].price_usd)} to ${money(items[n - 1].price_usd)}, so the price bands below narrow the choice quickly. Each example is the middle-priced pick of its band, with the flavour notes recorded for it.</p>`);
  for (const [name, a, b] of bands) {
    const set = items.filter((p) => p.price_usd >= a && p.price_usd < b); if (!set.length) continue;
    const m = set[set.length >> 1];
    out.push(h3(`What can you get ${name.startsWith('$') ? (name.includes('above') ? 'at ' + name : 'from ' + name) : name}?`));
    out.push(`<p>${set.length} ${set.length > 1 ? unit + ' fall' : unit.slice(0, -1) + ' falls'} in this band. One example is ${L(m)} at ${money(m.price_usd)}. ${esc(short(m))}</p>`);
  }
  const styles = count((p) => p.subcategory || p.category).slice(0, 4).map((x) => `${x[0]} (${x[1]})`);
  const houses = count((p) => p.distillery).slice(0, 6).map((x) => x[0]);
  const notes = count((p) => (p.tasting_notes || []).map((t) => t.toLowerCase())).slice(0, 6).map((x) => x[0]);
  out.push(h2(`Which styles and producers are in this ${label} range?`));
  out.push(`<p>The most common styles here are ${esc(list(styles))}. Producers with the most entries include ${esc(list(houses))}. If you already know a house you like, start there, then compare age and strength on each product page.</p>`);
  out.push(h2(`What flavours should you expect?`));
  out.push(`<p>The tasting notes recorded most often across this range are ${esc(list(notes))}. Treat them as a guide to the range as a whole: each product page lists the notes for that one ${unit.slice(0, -1)}, which is the better check before you buy.</p>`);
  out.push(h2(`How do you order from this page?`));
  out.push(`<p>Add a ${unit.slice(0, -1)} to your cart and pay by cryptocurrency, Apple Pay or Chime. Paying with cryptocurrency takes 10% off. Same-day delivery covers 33 U.S. states and 7 Canadian provinces on orders of $249.99 or more placed by 2PM; elsewhere a flat $24.35 delivery fee applies, free over $900. Every buyer must be 21 or over.</p>`);
  const anchor = '<div class="info-card reveal" style="text-align:center;">';
  const at = h.indexOf('>Shop Other Categories<') > 0 ? h.lastIndexOf('<div class="info-card', h.indexOf('>Shop Other Categories<')) : h.indexOf(anchor);
  if (at < 0) { report.push(slug + ': no anchor'); continue; }
  h = h.slice(0, at) + `<!--p4c-start-->${eol}<div style="max-width:860px;margin:0 auto 32px;">${eol}${out.join(eol)}${eol}</div>${eol}<!--p4c-end-->${eol}  ` + h.slice(at);
  const p = r.primary; const low = p.replace(/japanese|irish|indian|canadian|tennessee/g, (w) => w[0].toUpperCase() + w.slice(1)).replace(/^scotch/, 'Scotch');
  const q = /^buy /.test(p) ? `Can I ${low} at Caskworth?` : /prices$/.test(p) ? `What are ${low} at Caskworth?` : /price$/.test(p) ? `What is the ${low} at Caskworth?` : / for sale$/.test(p) ? `Do you have ${low} at Caskworth?` : `Where can I find ${/set$/.test(low) ? 'a ' : ''}${low} at Caskworth?`;
  const a = `The ${label} page lists ${n} ${unit} from ${money(items[0].price_usd)} to ${money(items[n - 1].price_usd)}, each with its price, so you can compare them and order online with delivery to the USA and Canada.`;
  h = h.replace(/<div class="faq-item" data-p4>[\s\S]*?<\/div><\/div>\s*<\/div>/g, '');
  const li = h.lastIndexOf('<div class="faq-item"'); const endA = h.indexOf('</div></div>', li) + 12; const close = h.indexOf('</div>', endA) + 6;
  h = h.slice(0, close) + `<div class="faq-item" data-p4>${eol}  <button class="faq-q" onclick="toggleFaq(this)"><span>${esc(q)}</span><span class="faq-icon">+</span></button>${eol}  <div class="faq-a"><div class="faq-a-inner">${esc(a)}</div></div>${eol}</div>` + h.slice(close);
  const qa = [...h.matchAll(/<button class="faq-q"[^>]*><span>([\s\S]*?)<\/span>[\s\S]*?<div class="faq-a-inner">([\s\S]*?)<\/div>/g)].map((m) => ({ '@type': 'Question', name: dec(m[1].replace(/<[^>]+>/g, '')), acceptedAnswer: { '@type': 'Answer', text: dec(m[2].replace(/<[^>]+>/g, '')) } }));
  h = h.replace(/(<script type="application\/ld\+json">)\s*(\{\s*"@context":\s*"https:\/\/schema\.org",\s*"@type":\s*"FAQPage"[\s\S]*?)(<\/script>)/, (m, x, j, z) => x + JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa }) + z);
  h = h.replace(/(Last updated: <time datetime=")[^"]+(">)[^<]*/, `$1${TODAY}$2${HUMAN}`).replace(/("dateModified":\s*")\d{4}-\d\d-\d\d/g, `$1${TODAY}`);
  if (h !== orig) { fs.writeFileSync(f, h); changed.push(f); }
  console.log(slug, n, out.join(' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length, q);
}
fs.writeFileSync(OUT, changed.join('\n') + '\n'); console.log('changed', changed.length, report);
