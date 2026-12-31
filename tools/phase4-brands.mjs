// Phase 4 of the 26-rule set: brand pages, written from the catalogue and the Phase 2 keyword map. Idempotent.
//   node tools/phase4-brands.mjs <changed-out-file> [brand-slug]
import fs from 'fs';
const [, , OUT, ONLY] = process.argv; const TODAY = '2026-12-31'; const HUMAN = 'December 31, 2026';
const MAP = JSON.parse(fs.readFileSync('docs/keyword-map-2026-12-31.json', 'utf8')).filter((r) => r.type === 'brand');
const CAT = new Map(JSON.parse(fs.readFileSync('api/products.json', 'utf8')).products.map((p) => [p.slug, p]));
// primaries naming a bottle we do not stock, or unnatural word order
const PRIMARY = { auchentoshan: 'auchentoshan scotch', benriach: 'benriach 10', capel: 'capel pisco', nardini: 'nardini grappa', suntory: 'suntory whisky' };
const DISPLAY = { brora: 'Brora Whisky', 'canadian-club': 'Canadian Club Whiskey', karuizawa: 'Japanese Whisky: Karuizawa', talisker: 'Talisker Single Malt Whisky', 'louis-royer': 'Louis Royer XO Cognac', nikka: 'Nikka Whisky: Single Malt Yoichi', 'chateau-du-breuil': 'Calvados Château du Breuil' };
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
const BUY = new Set('price for sale buy best online near me whiskey whisky bourbon scotch cognac brandy rye single malt straight kentucky islay highland blended japanese irish canadian distillery collection armagnac calvados pisco grappa liquor brand the'.split(' '));
const changed = []; const report = [];
for (const r of MAP) {
  const slug = r.url.split('/')[3]; if (ONLY && slug !== ONLY) continue;
  const f = `shop/brands/${slug}/index.html`; let h = fs.readFileSync(f, 'utf8'); const orig = h; const eol = h.includes('\r\n') ? '\r\n' : '\n';
  const brand = dec(h.match(/<h3[^>]*>([^<]*?) (?:&mdash;|—) Frequently Asked Questions<\/h3>/)[1]).trim();
  const items = [...new Set([...h.matchAll(/<div class="pc" data-pid="([^"]+)">/g)].map((m) => m[1]))].map((s) => CAT.get(s)).filter(Boolean).sort((a, b) => a.price_usd - b.price_usd);
  if (!items.length) { report.push(`${slug}: no bottles`); continue; }
  const kw = PRIMARY[slug] || r.primary; const P = DISPLAY[slug] || title(kw, brand);
  const n = items.length; const lo = items[0]; const hi = items[n - 1]; const mid = items[n >> 1];
  const pick = (a) => a[[...slug].reduce((x, c) => x + c.charCodeAt(0), 0) % a.length];
  const bottles = `${n} bottle${n > 1 ? 's' : ''}`;
  const L = (p, text) => `<a href="/products/${p.slug}">${esc(text || p.name)}</a>`;
  const uniq = (k) => [...new Set(items.map((p) => p[k]).filter(Boolean))];
  const regions = uniq('region').slice(0, 4); const makers = uniq('distillery').slice(0, 4);
  const notes = Object.entries(items.flatMap((p) => p.tasting_notes || []).reduce((a, x) => ((a[x.toLowerCase()] = (a[x.toLowerCase()] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, 5);
  const abv = items.map((p) => p.abv_percent).filter(Boolean); const abvText = abv.length ? (Math.min(...abv) === Math.max(...abv) ? `${abv[0]}% ABV` : `${Math.min(...abv)}% to ${Math.max(...abv)}% ABV`) : '';
  const styles = [...new Set(items.map((p) => p.subcategory || p.category))].slice(0, 3);
  // secondary keywords that name one stocked bottle become the link text to it
  const bt = norm(brand).split(' '); const links = new Map();
  for (const k of r.sec) {
    const t = norm(k).split(' ').filter((w) => !BUY.has(w) && !bt.includes(w)); if (!t.length) continue;
    const hit = items.find((p) => !links.has(p.slug) && t.every((w) => (' ' + norm(p.name) + ' ').includes(` ${w} `) || (' ' + norm(p.name) + ' ').includes(` ${w} year `)));
    if (hit && !/^buy |price|sale/.test(k)) links.set(hit.slug, title(k, brand));
  }
  const short = (p) => String(p.description || '').split(/(?<=\.)\s+/).slice(0, 2).join(' ');
  const h2 = (t) => `<h2 style="font-size:20px;margin:22px 0 8px;">${esc(t)}</h2>`;
  const out = [];
  out.push(h2(`${P}: which bottle should you buy?`));
  if (n === 1) out.push(`<p>Buy ${L(lo)} at ${money(lo.price_usd)}. It is the ${esc(brand)} bottle Caskworth lists today. ${esc(short(lo))}</p>`);
  else {
    out.push(`<p>${pick(['Start with', 'For a first bottle, take', 'Most buyers should begin with'])} ${L(lo, links.get(lo.slug))} at ${money(lo.price_usd)}, the lowest priced of the ${bottles} listed here. ${esc(short(lo))}</p>`);
    if (n > 2) out.push(`<p>A step up is ${L(mid, links.get(mid.slug))} at ${money(mid.price_usd)}. ${esc(short(mid))}</p>`);
    out.push(`<p>At the top of the range sits ${L(hi, links.get(hi.slug))} at ${money(hi.price_usd)}. ${esc(short(hi))}</p>`);
  }
  out.push(h2(`How much does ${brand} cost?`));
  out.push(`<p>${n > 1 ? `${esc(brand)} prices at Caskworth run from ${money(lo.price_usd)} to ${money(hi.price_usd)} across ${bottles}` : `${esc(brand)} costs ${money(lo.price_usd)} at Caskworth`}. Paying with cryptocurrency takes a further 10% off at checkout, with no coupon to enter. The figures below are list prices; any sale price shows on the bottle card.</p>`);
  const shown = n <= 12 ? items : [...new Set(Array.from({ length: 12 }, (_, i) => items[Math.round((i * (n - 1)) / 11)]))];
  out.push(`<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr><th style="text-align:left;padding:6px;">Bottle</th><th style="text-align:left;padding:6px;">Age</th><th style="text-align:left;padding:6px;">ABV</th><th style="text-align:right;padding:6px;">List price (USD)</th></tr></thead><tbody>${shown.map((p) => `<tr style="border-top:1px solid #ddd;"><td style="padding:6px;">${L(p)}</td><td style="padding:6px;">${esc(p.age === 'NAS' ? 'No age statement' : String(p.age || '—').replace(/yr$/, ' years'))}</td><td style="padding:6px;">${p.abv_percent ? p.abv_percent + '%' : '—'}</td><td style="padding:6px;text-align:right;">${money(p.price_usd)}</td></tr>`).join('')}</tbody></table></div>`);
  if (notes.length) {
    out.push(h2(`What does ${brand} taste like?`));
    out.push(`<p>Across the bottles listed here, the tasting notes that come up most are ${esc(list(notes))}. ${abvText ? `Strength runs ${n > 1 ? 'from' : 'at'} ${abvText.replace(' to ', ' up to ')}, so check the figure on each bottle before you choose.` : ''}</p>`);
  }
  out.push(h2(`Where is ${brand} made?`));
  out.push(`<p>${esc(brand)} bottles in this range come from ${esc(list(regions))}${makers.length ? `, with ${esc(list(makers))} named as the producer` : ''}. The styles on this page are ${esc(list(styles))}.</p>`);
  out.push(h2(`How do you order ${brand} online?`));
  out.push(`<p>Add a bottle to your cart and pay by cryptocurrency, Apple Pay or Chime. Same-day delivery covers 33 U.S. states and 7 Canadian provinces on orders of $249.99 or more placed by 2PM; elsewhere a flat $24.35 delivery fee applies, free over $900. Every buyer must be 21 or over. Ready to choose? Compare ${esc(P)} options above, or ask us before you order through the <a href="/contact/">contact page</a>.</p>`);
  const block = `<!--p4b-start-->${eol}<div style="max-width:860px;margin:0 auto 32px;">${eol}${out.join(eol)}${eol}</div>${eol}<!--p4b-end-->${eol}  `;
  h = h.replace(/<!--p6-start-->[\s\S]*?<!--p6-end-->\s*/, '').replace(/<!--p4b-start-->[\s\S]*?<!--p4b-end-->\s*/, '').replace(/\s*<p data-kw-brand>[\s\S]*?<\/p>/, '');
  const anchor = '<div class="info-card reveal" style="text-align:center;">';
  if (!h.includes(anchor)) { report.push(`${slug}: no anchor`); continue; }
  h = h.replace(anchor, () => block + anchor);
  // hero
  h = h.replace(/<h1>[\s\S]*?<\/h1>/, () => `<h1>${esc(P)} — Shop ${n > 1 ? `${n} Bottles` : 'the Bottle'}</h1>`);
  h = h.replace(/(<h1>[\s\S]*?<\/h1>\s*)<p>[\s\S]*?<\/p>/, (m, a) => `${a}<p>Shopping for ${esc(P)}? Caskworth lists ${bottles} of ${esc(brand)}${n > 1 ? `, from ${money(lo.price_usd)} to ${money(hi.price_usd)}` : ` at ${money(lo.price_usd)}`}, with same-day delivery to 33 U.S. states and 7 Canadian provinces on qualifying orders. Buy below, or browse the whole category from the links under the range.</p>`);
  // head
  const titles = [`${P} — Buy Online, Premium Range | Caskworth`, `${P} — Buy Online | Caskworth`, `${P} — Shop Online | Caskworth`, `${P} — Buy Online`, `${P} | Shop`, P];
  const T = titles.find((t) => t.length <= 62) || P;
  const descs = [`${P}: ${bottles} from ${money(lo.price_usd)} at Caskworth. Order online with same-day delivery in 33 US states and 7 Canadian provinces.`, `${P}: ${bottles} from ${money(lo.price_usd)}. Order online with same-day delivery in the USA and Canada.`, `${P} from ${money(lo.price_usd)}. Order online at Caskworth.`];
  const D = descs.find((d) => d.length <= 160) || descs.at(-1);
  h = h.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(T)}</title>`);
  for (const a of ['name="description"', 'property="og:description"', 'name="twitter:description"']) h = h.replace(new RegExp(`(<meta ${a} content=")[^"]*(">)`), (m, x, y) => x + esc(D) + y);
  for (const a of ['property="og:title"', 'name="twitter:title"']) h = h.replace(new RegExp(`(<meta ${a} content=")[^"]*(">)`), (m, x, y) => x + esc(T) + y);
  const kws = [...new Set([kw, ...r.sec])];
  h = h.replace(/(<meta name="keywords" content=")[^"]*(">)/, (m, x, y) => x + esc(kws.join(', ')) + y);
  h = h.replace(/(<script type="application\/ld\+json">)\s*(\{\s*"@context":\s*"https:\/\/schema\.org",\s*"@type":\s*"CollectionPage"[\s\S]*?)(<\/script>)/, (m, a, j, z) => { const o = JSON.parse(j); o.name = P; o.description = D; o.dateModified = TODAY; return a + JSON.stringify(o) + z; });
  // first card image alt carries the primary
  h = h.replace(/(<div class="pc" data-pid="([^"]+)">[\s\S]*?<img [^>]*?alt=")[^"]*(")/, (m, a, s, z) => `${a}${esc(`${CAT.get(s)?.name || brand} bottle — ${P}`)}${z}`);
  // FAQ item carrying the primary, in the page and in FAQPage
  const q = `Can I buy ${P} online at Caskworth?`;
  const a = `Yes. Caskworth lists ${bottles} of ${brand}${n > 1 ? ` from ${money(lo.price_usd)} to ${money(hi.price_usd)}` : ` at ${money(lo.price_usd)}`}. Add one to your cart and pay by cryptocurrency, Apple Pay or Chime.`;
  h = h.replace(/<div class="faq-item" data-p6>[\s\S]*?<\/div><\/div>\s*<\/div>/g, '');
  const li = h.lastIndexOf('<div class="faq-item"'); const endA = h.indexOf('</div></div>', li) + '</div></div>'.length; const close = h.indexOf('</div>', endA) + 6;
  h = h.slice(0, close) + `<div class="faq-item" data-p6>${eol}  <button class="faq-q" onclick="toggleFaq(this)"><span>${esc(q)}</span><span class="faq-icon">+</span></button>${eol}  <div class="faq-a"><div class="faq-a-inner">${esc(a)}</div></div>${eol}</div>` + h.slice(close);
  const qa = [...h.matchAll(/<button class="faq-q"[^>]*><span>([\s\S]*?)<\/span>[\s\S]*?<div class="faq-a-inner">([\s\S]*?)<\/div>/g)].map((m) => ({ '@type': 'Question', name: dec(m[1].replace(/<[^>]+>/g, '')), acceptedAnswer: { '@type': 'Answer', text: dec(m[2].replace(/<[^>]+>/g, '')) } }));
  h = h.replace(/(<script type="application\/ld\+json">)\s*(\{\s*"@context":\s*"https:\/\/schema\.org",\s*"@type":\s*"FAQPage"[\s\S]*?)(<\/script>)/, (m, x, j, z) => x + JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa }) + z);
  h = h.replace(/(Last updated: <time datetime=")[^"]+(">)[^<]*/, `$1${TODAY}$2${HUMAN}`).replace(/("dateModified":\s*")\d{4}-\d\d-\d\d/g, `$1${TODAY}`);
  if (h !== orig) { fs.writeFileSync(f, h); changed.push(f); }
  const text = h.slice(h.indexOf('<main'), h.indexOf('</main>')).replace(/<div class="products-grid"[\s\S]*?(?=<details|<!--p4b)/, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const words = text.split(' ').length; const uses = norm(dec(text)).split(norm(P)).length - 1;
  if (words < 300 || T.length > 62 || T.length < 30 || !uses) report.push(`${slug}: words ${words} title ${T.length} uses ${uses}`);
}
fs.writeFileSync(OUT, changed.join('\n') + '\n'); console.log('changed', changed.length, report);
