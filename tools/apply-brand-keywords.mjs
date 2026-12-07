// Phase 6: apply Semrush-verified brand keywords (content/brand-keywords.json) to brand pages:
// meta keywords, title, meta description, OG, H1, hero copy (primary in the first paragraph, a few secondaries in the second),
// and clears the old keyword FAQ item so tools/phase6-brands.mjs can add one for the new primary. Idempotent.
// usage: node tools/apply-brand-keywords.mjs [slug ...]   then: node tools/phase6-brands.mjs && node tools/sync-webpage-schema.mjs
import fs from 'fs';
const data = JSON.parse(fs.readFileSync('content/brand-keywords.json', 'utf8'));
const meta = JSON.parse(fs.readFileSync('docs/brand-pages.json', 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dec = s => String(s).replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&rsquo;/g, '’').replace(/&mdash;/g, '—');
const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const FIX = { dewars: "Dewar's", glendronach: 'GlenDronach', makers: "Maker's", angels: "Angel's", daniels: "Daniel's", blantons: "Blanton's", michters: "Michter's", grants: "Grant's", parkers: "Parker's", whistlepig: 'WhistlePig', vs: 'VS', vsop: 'VSOP', xo: 'XO', xr: 'XR', xiii: 'XIII', '750ml': '750ml', of: 'of', and: 'and', the: 'the', for: 'for', de: 'de', des: 'des', by: 'by' };
const disp = kw => kw.replace(/\b([a-z])([a-z']*)/g, (m, a, b) => a.toUpperCase() + b).replace(/\b(\w+)\b/g, w => FIX[w.toLowerCase()] || w).replace(/^([a-z])/, c => c.toUpperCase());
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(data).filter(k => !k.startsWith('_'));
for (const slug of slugs) {
  const d = data[slug]; const f = `shop/brands/${slug}/index.html`;
  if (!d || !fs.existsSync(f)) { console.log('SKIP', slug); continue; }
  let h = fs.readFileSync(f, 'utf8'); const eol = h.includes('\r\n') ? '\r\n' : '\n';
  const brand = dec((meta.find(b => b.slug === slug) || {}).name || slug);
  const P = d.primary[0], PD = disp(P), SEC = d.secondary.map(s => s[0]);
  const prices = [...h.matchAll(/class="pc-price">\$([\d,.]+)</g)].map(x => Number(x[1].replace(/,/g, ''))); const n = prices.length;
  const lo = money(Math.min(...prices)), hi = money(Math.max(...prices));
  const rep = (rx, fn, label) => { if (!rx.test(h)) { console.log('  missing', label, slug); return; } h = h.replace(rx, fn); };
  // keywords
  rep(/<meta name="keywords" content="[^"]*">/, () => `<meta name="keywords" content="${esc([P, ...SEC].join(', '))}">`, 'keywords');
  // title + description (+ OG/Twitter)
  const title = [`${PD} | Shop ${brand} | Caskworth`, `${PD} | Caskworth`, PD].find(t => t.length <= 60) || PD;
  let desc = `${PD}: shop ${n} ${brand} bottle${n > 1 ? 's' : ''} from ${lo} to ${hi} at Caskworth, with same-day delivery to 33 US states and 7 Canadian provinces.`;
  if (desc.length > 160) desc = `${PD}: shop ${n} ${brand} bottle${n > 1 ? 's' : ''} from ${lo} at Caskworth. Same-day delivery across the US and Canada.`;
  rep(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`, 'title');
  rep(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(desc)}">`, 'description');
  for (const p of ['og:title', 'twitter:title']) h = h.replace(new RegExp(`(<meta (?:property|name)="${p}" content=")[^"]*(")`), (m, a, b) => a + esc(title) + b);
  for (const p of ['og:description', 'twitter:description']) h = h.replace(new RegExp(`(<meta (?:property|name)="${p}" content=")[^"]*(")`), (m, a, b) => a + esc(desc) + b);
  // H1
  rep(/(<div class="page-hero">[\s\S]*?)<h1>[^<]*<\/h1>/, (m, a) => `${a}<h1>${esc(PD)} — Shop the Full ${esc(brand)} Range</h1>`, 'h1');
  // hero paragraphs: rebuild the intro, replace/insert the keyword paragraph
  const heroRx = /(<h1>[^<]*<\/h1>\s*)<p>([\s\S]*?)<\/p>(\s*<p data-kw[^>]*>[\s\S]*?<\/p>)*/;
  rep(heroRx, (m, a, intro) => {
    const inc = (dec(intro).match(/including (.*?) and more/) || [])[1];
    const cat = (dec(intro).match(/shop the wider (.*?) category/) || [])[1];
    const p1 = `${PD} at Caskworth: we carry ${n} ${brand} bottle${n > 1 ? 's' : ''}${inc ? ` — including ${inc} and more —` : ''} with same-day delivery to 33 U.S. states and 7 Canadian provinces. Browse the full ${brand} range below${cat ? `, or shop the wider ${cat} category` : ''}.`;
    // 'mention' (newer entries) = how many leading secondaries are stocked expressions safe to name; older entries: top 3 by volume
    const top = (d.mention === undefined ? d.secondary.slice().sort((x, y) => y[2] - x[2]).slice(0, 3) : d.secondary.slice(0, d.mention)).map(s => disp(s[0]));
    const p2 = top.length
      ? `Prices run from ${lo} to ${hi}. If you are comparing ${top.slice(0, -1).join(', ')}${top.length > 1 ? ' or ' : ''}${top.at(-1)}, each bottle’s price and cryptocurrency price is on its card below.`
      : `Prices run from ${lo} to ${hi}, and each bottle’s price and cryptocurrency price is on its card below.`;
    return `${a}<p>${esc(p1)}</p>${eol}  <p data-kw-brand>${esc(p2)}</p>`;
  }, 'hero paragraphs');
  // drop the previous keyword FAQ item (HTML + schema) so the new primary gets one
  h = h.replace(/<div class="faq-item" data-p6>[\s\S]*?<\/div><\/div>\s*<\/div>/g, '');
  h = h.replace(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"FAQPage"[\s\S]*?)<\/script>/, (m, j) => {
    const o = JSON.parse(j); o.mainEntity = o.mainEntity.filter(x => !/^Caskworth lists \d+ /.test(x.acceptedAnswer.text)); return `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
  });
  h = h.replace(/"dateModified": "[\d-]+"/g, '"dateModified": "2026-12-07"').replace(/(Last updated: <time datetime=")[\d-]+(">)[^<]*(<\/time>)/, (m, a, b, c) => a + '2026-12-07' + b + 'December 7, 2026' + c);
  fs.writeFileSync(f, h);
  console.log(`${slug}: ${PD} | title ${title.length} | desc ${desc.length} | ${SEC.length} secondaries`);
}
