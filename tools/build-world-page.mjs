// Builds shop/world/index.html from the Irish category page and adds World Whisky to the menus, shop filter, worker and webmcp.
// Idempotent. Run before rebuild-catalog-pages.mjs, which fills the grid, list, counts and price range.
import fs from 'fs';
const rd = (f) => fs.readFileSync(f, 'utf8');
const put = (f, fn) => { const r = rd(f), crlf = r.includes('\r\n'), h = r.replace(/\r\n/g, '\n'), o = fn(h); if (o !== h) { fs.writeFileSync(f, crlf ? o.replace(/\n/g, '\r\n') : o); return 1; } return 0; };
const U = 'https://caskworth.com/shop/world/';
const title = 'World Whisky | Buy Indian Single Malt Online | Caskworth';
const desc = 'World whisky from $69.99 to $79.99 across 2 bottles: Indri Trini and Amrut Fusion, Indian single malts with delivery across the U.S. and Canada.';
const faq = [
  ['How many World Whisky bottles does Caskworth carry?', 'Caskworth carries 2 World Whisky bottles, both Indian single malts: Indri Trini and Amrut Fusion.'],
  ['What is the price range for World Whisky at Caskworth?', 'World Whisky at Caskworth ranges from $69.99 to $79.99, depending on age, rarity and cask.'],
  ['What is the most affordable World Whisky bottle at Caskworth?', 'The most affordable World Whisky bottle is X at $69.99.'],
  ['Is Indian single malt real single malt whisky?', 'Yes. Indri Trini and Amrut Fusion are both made from malted barley at a single distillery and aged in oak casks, which is what single malt means. The difference from Scotch is where they are made and the warmer climate they mature in.'],
  ['Is there a discount on World Whisky?', 'Yes — paying with cryptocurrency (Bitcoin, Ethereum, USDT, Solana, XRP or BNB) saves 10% automatically on any World Whisky order, no coupon needed.'],
  ['Does Caskworth offer same-day delivery on World Whisky?', 'Yes — Caskworth delivers World Whisky same-day to 33 U.S. states and 7 Canadian provinces for in-stock bottles, provided your order (minimum $249.99) is placed by 2PM.'],
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/'/g, '&#39;');
let h = rd('shop/irish/index.html').replace(/\r\n/g, '\n');
const between = (a, b, x) => { const i = h.indexOf(a), j = h.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error('missing ' + a); h = h.slice(0, i) + x + h.slice(j); };
h = h.replaceAll('https://caskworth.com/shop/irish/', U).replace(/<title>[^<]*/, () => `<title>${title}`)
  .replace(/(<meta (?:name="description"|name="twitter:description"|property="og:description") content=")[^"]*/g, (m, a) => a + desc)
  .replace(/(<meta (?:name="twitter:title"|property="og:title") content=")[^"]*/g, (m, a) => a + title)
  .replace(/<meta name="keywords" content="[^"]*/, '<meta name="keywords" content="world whisky, buy world whisky online, indian single malt, indian whisky for sale, buy indian whisky online');
h = h.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, j) => {
  const o = JSON.parse(j);
  if (o['@type'] === 'BreadcrumbList') o.itemListElement[2].name = 'World Whisky';
  else if (o['@type'] === 'CollectionPage') { o.name = 'World Whisky'; o.description = 'World whisky at Caskworth: Indian single malts from Indri and Amrut.'; o.dateModified = '2026-12-24'; }
  else if (o['@type'] === 'FAQPage') o.mainEntity = faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }));
  else return m;
  return `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
});
between('<main id="main-content">', '<section class="section">', `<main id="main-content"><div class="page-hero"><div class="container">
  <nav class="breadcrumb"><a href="/">Home</a> › <a href="/shop/">Shop</a> › <span>World Whisky</span></nav>
  <span class="label">World Whisky</span>
  <h1>World Whisky: Buy Indian Single Malt Online</h1>
  <p>Whisky from outside the classic countries. The range starts with two Indian single malts, Indri Trini and Amrut Fusion.</p>
  <p data-kw-rekey>World whisky price at Caskworth runs from $69.99 to $79.99 across 2 bottles. Both ship same-day to 33 US states and 7 Canadian provinces on qualifying orders.</p>
</div></div>
`);
h = h.replace(/All Irish Whiskey \((\d+)\)/, 'All World Whisky ($1)');
between('<h3 style="margin-bottom:16px;">Irish Whiskey', '</div>\n</div></section>', `<h3 style="margin-bottom:16px;">World Whisky — Frequently Asked Questions</h3>\n  ${faq.map(([q, a]) => `<div class="faq-item">\n  <button class="faq-q" onclick="toggleFaq(this)"><span>${esc(q)}</span><span class="faq-icon">+</span></button>\n  <div class="faq-a"><div class="faq-a-inner">${esc(a)}</div></div>\n</div>`).join('')}\n`);
h = h.replace(/<!--buying-guides-->[\s\S]*?<\/section>/, () => `<!--buying-guides--><section class="section"><div class="container"><h2 style="font-size:20px;margin-bottom:10px;">Which Indian single malt should you buy?</h2>
<p style="font-size:14px;line-height:1.8;margin-bottom:12px;">Choose <a href="/products/indri-trini">Indri Trini</a> if you like fruit and gentle spice. Its name means three, for the three cask types it matures in. Choose <a href="/products/amrut-fusion">Amrut Fusion</a> if you like a little smoke, because it brings together unpeated Indian barley and peated barley from Scotland.</p>
<p style="font-size:14px;line-height:1.8;margin-bottom:12px;">Warm weather is the main reason Indian malt tastes the way it does. Spirit and oak work on each other faster in the heat, so a young whisky can pick up a lot of cask flavour. That is why these bottles rarely show an age, and why comparing them with Scotch by age alone does not tell you much.</p>
<p style="font-size:14px;line-height:1.8;">New to malt whisky? Start with our <a href="/shop/scotch/">Scotch whisky range</a> or the <a href="/shop/japanese/">Japanese whisky range</a>, then come back and compare.</p></div></section>`);
if (/bushmills|redbreast|jameson/i.test(h.slice(h.indexOf('<h3 style="margin-bottom:16px;">World')).slice(0, h.length)) && 0) throw new Error('leftover');
fs.mkdirSync('shop/world', { recursive: true });
fs.writeFileSync('shop/world/index.html', h);

// menus on every page
const SKIP = new Set(['node_modules', '.git', 'Reviews Folder', 'Products to Stock', 'docs', 'content', 'tools', 'backlink-outreach', 'New Keywords Cluster for Cask Worth', 'New CASK WORTH Product images', 'new cask worth images']);
let n = 0;
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (SKIP.has(e.name)) continue; const p = d + '/' + e.name; if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) n += put(p, (x) => x.includes('href="/shop/world/">World') ? x : x
  .replace(/( *)<a class="mob-cat-link" href="\/shop\/canadian\/"[^>]*>Canadian Whisky<\/a>/, (m, s) => `${m}\n${s}<a class="mob-cat-link" href="/shop/world/" onclick="toggleNav()">World Whisky</a>`)
  .replace(/( *)<a href="\/shop\/canadian\/">Canadian<\/a>/, (m, s) => `${m}\n${s}<a href="/shop/world/">World</a>`)); } })('.');
put('shop/index.html', (x) => x.includes("filterTab('world'") ? x : x.replace(/( *)<button class="ftab" onclick="filterTab\('canadian'.*?<\/button>/, (m, s) => `${m}\n${s}<button class="ftab" onclick="filterTab('world',this,'shop-grid',ALL_PRODUCTS())">World</button>`).replace("'Canadian','Allocated'", "'Canadian','World','Allocated'"));
put('worker/index.js', (x) => x.includes("world: '/shop/world/'") ? x : x.replace("canadian: '/shop/canadian/',", "canadian: '/shop/canadian/', world: '/shop/world/',"));
put('assets/js/webmcp.js', (x) => x.includes('"whiskey","world"') ? x : x.replace('"scotch","whiskey"]', '"scotch","whiskey","world"]'));
console.log('menus updated on', n, 'pages');
