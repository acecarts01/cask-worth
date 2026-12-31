// Phase 4: one FAQ answer carrying the page's primary keyword on main pages that lacked it; heading for /shop/world/. Idempotent.
//   node tools/phase4-faq.mjs <changed-out-file>
import fs from 'fs';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const Q = {
  'about': ['Who runs the business behind About Caskworth Premium Whisky?', '49er Liquors Inc, a licensed California Stock Corporation, Entity No. 5373948.'],
  'contact': ['How do I contact Caskworth?', 'Message +1 (448) 234-8667 on WhatsApp, or use the email form on this page. Support runs Monday to Saturday, 9AM to 7PM Pacific time.'],
  'faq': ['What if this whiskey buying FAQ does not answer my question?', 'Contact us on WhatsApp or through the contact page and we will answer directly.'],
  'shop': ['What makes the best place to buy whiskey online for you?', 'Check for a clear price on every bottle, a registered business behind the site, stated delivery areas and a returns policy. Caskworth shows all four, with 800+ bottles listed.'],
  'shop/brands': ['Can I shop whisky by brand at Caskworth?', 'Yes. Pick a house on this page to see every bottle we list from it, with prices, then add your choice to the cart.'],
  'whiskey-sale': ['Which bourbon whiskey for sale is included in the 15% offer?', 'Every bourbon listed on Caskworth is included until 20 February 2027, as are Scotch, cognac and the rest of the range.'],
  'blog': ['What is on the whisky blog and buying guides page?', 'Articles comparing bottles, explaining styles and helping you choose before you buy, with links to the bottles they discuss.'],
  'reviews': ['Where can I read Caskworth reviews?', 'They are listed on this page, and you can add your own with the review form.'],
};
const changed = [];
const done = (f, h, o) => { if (h === o) return; h = h.replace(/(Last updated:? <time datetime=")[^"]+(">)[^<]*/, '$12026-12-31$2December 31, 2026').replace(/("dateModified":\s*")\d{4}-\d\d-\d\d/g, '$12026-12-31'); fs.writeFileSync(f, h); changed.push(f); };
for (const [slug, [q, a]] of Object.entries(Q)) {
  const f = `${slug}/index.html`; const o = fs.readFileSync(f, 'utf8'); if (o.includes('<!--p4f-->')) continue; let h = o;
  const block = `<!--p4f--><div style="max-width:860px;margin:0 auto;padding:8px 20px 28px;"><div class="faq-item">\n  <button class="faq-q" onclick="toggleFaq(this)"><span>${esc(q)}</span><span class="faq-icon">+</span></button>\n  <div class="faq-a"><div class="faq-a-inner">${esc(a)}</div></div>\n</div></div>\n`;
  h = h.replace('</main>', () => block + '</main>');
  const entry = { '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } };
  let found = false;
  h = h.replace(/(<script type="application\/ld\+json">)((?:(?!<\/script>)[\s\S])*?)(<\/script>)/g, (m, x, j, z) => { const d = JSON.parse(j); if (found || d['@type'] !== 'FAQPage') return m; found = true; d.mainEntity.push(entry); return x + JSON.stringify(d) + z; });
  if (!found) h = h.replace('</head>', () => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [entry] })}</script>\n</head>`);
  done(f, h, o);
}
{
  const f = 'shop/world/index.html'; const o = fs.readFileSync(f, 'utf8');
  let h = o.replace(/<h1>[^<]*<\/h1>/, '<h1>Best Indian Single Malt and World Whisky: Buy Online</h1>').replace(/<title>[^<]*<\/title>/, '<title>Best Indian Single Malt | Buy World Whisky | Caskworth</title>');
  const d = 'Best Indian single malt picks in our world whisky range: Indri Trini and Amrut Fusion from $51.99, with delivery across the U.S. and Canada.';
  for (const a of ['name="description"', 'property="og:description"', 'name="twitter:description"']) h = h.replace(new RegExp(`(<meta ${a} content=")[^"]*(")`), (m, x, y) => x + d + y);
  done(f, h, o);
}
fs.writeFileSync(process.argv[2], changed.join('\n') + '\n'); console.log('changed', changed.length);
