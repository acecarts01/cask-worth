// Shared product-page builder used by add-products.mjs and correct-products.mjs.
import fs from 'fs';
import vm from 'vm';
export const DATE = '2026-12-24', DATE_L = 'December 24, 2026', IMGV = '20261224a';
export const rd = (f) => fs.readFileSync(f, 'utf8');
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const money = (n) => '$' + Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const r2 = (n) => Math.round(n * 100) / 100;
export const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/['’.*"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const CAT = { scotch: 'Scotch', bourbon: 'Bourbon', canadian: 'Canadian', irish: 'Irish', japanese: 'Japanese', gifts: 'Gifts', rye: 'Rye', cognac: 'Cognac', brandy: 'Brandy', allocated: 'Allocated', world: 'World' };
export const cap = (s) => s && s[0].toUpperCase() + s.slice(1);

const T = rd('tools/product-template.html').replace(/\r\n/g, '\n');
const between = (h, a, b, x) => { const i = h.indexOf(a); const j = h.indexOf(b, i); if (i < 0 || j < 0) throw new Error('template part missing: ' + a.slice(0, 40)); return h.slice(0, i) + x + h.slice(j); };

export const entry = (p) => {
  const first = p.about.match(/^.*?[a-z0-9)%]\.(?= [A-Z]|$)/)?.[0] || p.about;
  const words = first.split(' '); const s = words.length > 22 ? words.slice(0, 22).join(' ').replace(/[,;:]$/, '') + '.' : first;
  return { id: p.id, cat: CAT[p.tag], sub: p.sub, name: p.name, dist: p.dist, region: p.region, abv: p.abv, age: p.age, price: p.price, badge: p.tag === 'allocated' ? 'rare' : '', tag: p.tag, img: `/assets/images/products/${p.id}.webp`, imgv: IMGV, tasting: p.tasting, desc: p.about, metaDesc: `Buy ${p.name} online — ${s} Same-day delivery to USA & Canada. ${money(p.price)}.` };
};

export function buildPage(p, opt) {
  const u = `https://caskworth.com/products/${p.id}`, img = `/assets/images/products/${p.id}.webp?v=${opt.imgv || IMGV}`; const e = entry(p);
  if (!fs.existsSync(`assets/images/products/${p.id}.webp`)) throw new Error('no photo ' + p.id);
  const now = r2(p.price * 0.85), cr = r2(p.price * 0.9); const n = esc(p.name), cl = CAT[p.tag], catName = p.tag === 'world' ? 'World Whisky' : cl;
  const num = opt.sku; const strength = p.abv ? `${p.abv}% ABV` : 'a strength that varies by batch';
  let h = T.replaceAll('kilchoman-single-malt-scotch.webp?v=20260915b', `${p.id}.webp?v=${opt.imgv || IMGV}`).replaceAll('products/kilchoman-single-malt-scotch', 'products/' + p.id);
  h = h.replace(/<title>[^<]*/, () => `<title>${n} | Caskworth`).replace(/<meta property="product:price:amount" content="[^"]*">/, `<meta property="product:price:amount" content="${p.price.toFixed(2)}">`)
    .replace(/<meta property="og:updated_time" content="[^"]*">/, `<meta property="og:updated_time" content="${DATE}T00:00:00+00:00">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, () => `<meta name="twitter:title" content="${n} | Caskworth">`).replace(/<meta name="twitter:description" content="[^"]*">/, () => `<meta name="twitter:description" content="${esc(e.metaDesc)}">`)
    .replace(/<meta name="keywords" content="[^"]*">/, () => `<meta name="keywords" content="${esc(opt.keywords.join(', '))}">`);
  h = h.replace(/<meta (name="description"|property="og:description") content="[^"]*">/g, (m, a) => `<meta ${a} content="${esc(e.metaDesc)}">`).replace(/<meta property="og:title" content="[^"]*">/, () => `<meta property="og:title" content="${n} | Caskworth">`);
  const faq = [
    [`What does ${p.name} taste like?`, `Expect ${p.tasting.join(', ').toLowerCase()}.${p.palate ? ` Palate: ${p.palate}. Finish: ${p.finish}.` : ''}`],
    [`What is the ABV of ${p.name}?`, p.abv ? `${p.name} is bottled at ${p.abv}% ABV.` : `The strength of ${p.name} varies by batch or barrel. The exact ABV is printed on the label of each bottle.`],
    [`How much does ${p.name} cost, and is there a discount?`, `${p.name} is priced at ${money(p.price)} at Caskworth. Paying with cryptocurrency (Bitcoin, Ethereum, USDT, Solana, XRP or BNB) saves 10% automatically, bringing the price to ${money(cr)}.`],
    [`Where is ${p.name} produced?`, `It is a ${p.dist} bottling from ${p.region}.`],
    [`Does Caskworth deliver ${p.name} same-day?`, `Yes — Caskworth offers same-day delivery to 33 U.S. states and 7 Canadian provinces for in-stock bottles like this one, provided your order (minimum $249.99) is placed by 2PM. Other states and provinces receive 1–3 business day delivery.`],
  ];
  h = h.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, j) => {
    const o = JSON.parse(j);
    if (o['@type'] === 'Product') {
      o.name = p.name; o.description = p.about; o.sku = 'CW-' + num; o.brand.name = p.dist; o.offers.price = now.toFixed(2); o.offers.priceSpecification.price = p.price.toFixed(2);
      o.offers.shippingDetails.shippingRate.value = p.price > 900 ? 0 : 24.35; delete o.gtin12; delete o.gtin13;
      return `<script type="application/ld+json">${JSON.stringify(o, null, 2)}</script>`;
    }
    if (o['@type'] === 'BreadcrumbList') { o.itemListElement[2].name = p.name; return `<script type="application/ld+json">${JSON.stringify(o)}</script>`; }
    if (o['@type'] === 'FAQPage') { o.mainEntity = faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })); return `<script type="application/ld+json">${JSON.stringify(o)}</script>`; }
    if (o['@type'] === 'WebPage') { o.dateModified = DATE; o.name = `${p.name} | Caskworth`; return `<script type="application/ld+json">${JSON.stringify(o, null, 2)}</script>`; }
    throw new Error('unexpected schema ' + o['@type']);
  });
  const tile = (v, k) => `<div class="spec-tile"><span class="spec-val">${esc(v)}</span><span class="spec-key">${k}</span></div>`;
  const dd = (k, v) => (v ? `<dt style="font-weight:700;color:var(--dark);">${k}</dt><dd style="margin:0 0 10px;">${esc(cap(v))}</dd>` : '');
  const bp = opt.bp ? opt.bp + '\n' : p.nose ? `<!--bp-start-->\n<section class="pdp-profile" data-src="listing" style="margin-top:32px;padding-top:24px;border-top:1px solid var(--border);font-size:14px;line-height:1.7;">\n<div class="pdp-section-label">${n} Tasting Profile</div>\n<dl style="margin:12px 0;">${dd('Nose', p.nose)}${dd('Palate', p.palate)}${dd('Finish', p.finish)}</dl>\n<p style="font-size:12px;color:var(--muted2);">Based on producer, retailer and reviewer tasting notes checked December 2026. Your own impressions may differ.</p>\n</section>\n<!--bp-end-->\n\n` : '';
  const main = `<main id="main-content" style="min-height:60vh;">
<div class="pdp-wrap">

  <!-- Breadcrumb -->
  <nav class="pdp-bc" aria-label="Breadcrumb">
    <a href="/">Home</a> &rsaquo;
    <a href="/shop/">Shop</a> &rsaquo;
    <a href="/shop/${p.tag}/">${catName}</a> &rsaquo;
    <span style="color:#555;">${n}</span>
  </nav>

  <!-- Two-column layout -->
  <div class="pdp-layout">

    <!-- LEFT: Product image -->
    <div class="pdp-img-side">
      <img fetchpriority="high" src="${img}" alt="${n} — Buy Online | Caskworth Premium Whisky" width="480" height="640" loading="eager" onerror="this.onerror=null;this.src='/assets/images/placeholder.svg'">
    </div>

    <!-- RIGHT: Product details -->
    <div class="pdp-info-side">

      <span class="pdp-cat-label">${esc(cl)} &mdash; ${esc(p.sub)}</span>
${p.tag === 'allocated' ? '      <span class="pdp-badge-tag rare">💎 Rare</span>\n' : ''}
      <h1 class="pdp-name">${n}</h1>

      <p class="pdp-distillery">${esc(p.dist)}</p>
      <p class="pdp-region">&#128205; ${esc(p.region)}</p>

      <!-- Spec tiles -->
      <div class="pdp-specs-row">
        ${tile(p.abv ? (Number.isInteger(p.abv * 10) ? p.abv.toFixed(1) : p.abv) + '%' : 'Varies', p.abv ? 'ABV' : 'Strength')}${tile(p.age, 'Age')}${tile(cl, 'Type')}${tile(p.region, 'Region')}${tile('Same Day', 'Delivery')}
      </div>

      <!-- Price -->
      <div class="pdp-price"><s class="promo-was" data-was="${money(p.price)}">${money(p.price)}</s><span class="promo-now">${money(now)}</span><span class="promo-chip">−15%</span></div>
<div class="pdp-promo-note">🎄 <b>Christmas &amp; New Year offer:</b> you save ${money(p.price - now)} &middot; ends 20 Feb 2027</div>

      <div class="pdp-divider"></div>

      <!-- Tasting Notes -->
      <div class="pdp-section-label">Tasting Notes</div><div class="pdp-tasting-notes">${p.tasting.map((t) => `<span class="tn-tag">${esc(t)}</span>`).join('')}</div>

      <!-- Description -->
      <div class="pdp-section-label">About This Bottle</div>
      <p class="pdp-description">${esc(p.about)}</p>

      <div class="pdp-divider"></div>

      <!-- Action buttons -->
      <div class="pdp-action-row">
        <button class="btn btn-gold" onclick="addToCart('${p.id}',1)">
          Add to Cart
        </button>
        <a href="/checkout/" class="btn btn-outline">Buy Now</a>
      </div>

      <!-- Crypto note -->
      <div class="pdp-crypto-note">
        &#127881; Pay with cryptocurrency and <strong>save 10% automatically</strong> &mdash; pay <strong>${money(cr)}</strong> instead of ${money(p.price)}.
        Bitcoin, Ethereum, USDT, Solana &amp; XRP accepted. No coupon needed.
      </div>
    </div><!-- /pdp-info-side -->
  </div><!-- /pdp-layout -->

${bp}${opt.guide ? opt.guide + '\n' : ''}<div class="pdp-tags">
<span class="pdp-tags-lbl">Keywords &amp; Tags</span>
<p class="pdp-tags-text">${esc(opt.keywords.join(', '))}</p>
</div>

<div class="pdp-faq" style="margin-top:32px;padding-top:24px;border-top:1px solid var(--border);">
<div class="pdp-section-label">Frequently Asked Questions</div>
${faq.map(([q, a]) => `<div class="faq-item">\n  <button class="faq-q" onclick="toggleFaq(this)"><span>${esc(q)}</span><span class="faq-icon">+</span></button>\n  <div class="faq-a"><div class="faq-a-inner">${esc(a)}</div></div>\n</div>`).join('')}
</div>
</div><!-- /pdp-wrap -->
`;
  h = between(h, '<main id="main-content"', '</main>', main);
  h = h.replace(/(Last updated: <time datetime=")[\d-]+(">)[^<]*/, (m, a, b) => a + DATE + b + DATE_L);
  if (!/kilchoman/i.test(p.name) && /kilchoman/i.test(h)) throw new Error('template text left in ' + p.id + ': ' + h.match(/.{0,60}kilchoman.{0,60}/i)?.[0]);
  return h;
}
export function loadCatalog() { const src = rd('assets/js/catalog.source.js'), ctx = {}; vm.runInNewContext(src.replace('const PRODUCTS', 'var PRODUCTS'), ctx); return { src, list: JSON.parse(JSON.stringify(ctx.PRODUCTS)) }; }
