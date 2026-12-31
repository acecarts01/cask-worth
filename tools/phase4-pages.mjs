// Phase 4 of the 26-rule set: main pages. Facts come from the site's own policy pages. Idempotent.
//   node tools/phase4-pages.mjs <changed-out-file>
import fs from 'fs';
const [, , OUT] = process.argv; const TODAY = '2026-12-31'; const HUMAN = 'December 31, 2026';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const dec = (s) => String(s).replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&amp;/g, '&');
const h2 = (t) => `<h2 style="font-size:20px;margin:24px 0 8px;">${t}</h2>`;
const sec = (parts) => parts.map(([h, ...p]) => h2(h) + p.map((x) => `<p>${x}</p>`).join('')).join('\n');
const DELIVERY = 'Same-day delivery covers 33 U.S. states and 7 Canadian provinces for orders placed by 2PM. Everywhere else, delivery takes 1 to 3 business days from our California headquarters. The minimum order is $249.99, delivery is a flat $24.35, and orders over $900 ship free.';
const PAY = 'You can pay with cryptocurrency (Bitcoin, Ethereum, USDT, Solana, XRP or BNB), Apple Pay or Chime. Paying with cryptocurrency takes 10% off.';
const PAGES = {
  'about': {
    h1: 'About Caskworth Premium Whisky', title: 'About Caskworth Premium Whisky | Shop With Confidence',
    desc: 'About Caskworth Premium Whisky: a California online bottle shop run by licensed retailer 49er Liquors Inc, delivering to the USA and Canada.',
    body: [
      ['About Caskworth Premium Whisky: who are we?', 'Caskworth is an online bottle shop founded in 2023 in California and operated by 49er Liquors Inc, a licensed California Stock Corporation, Entity No. 5373948. We sell whisky, bourbon, cognac, brandy and gift sets, and deliver across the United States and Canada.'],
      ['What do we sell?', 'The catalogue holds 809 bottles. You will find <a href="/shop/bourbon/">bourbon</a>, <a href="/shop/scotch/">Scotch</a>, <a href="/shop/japanese/">Japanese whisky</a>, <a href="/shop/irish/">Irish whiskey</a>, <a href="/shop/rye/">rye</a>, <a href="/shop/canadian/">Canadian whisky</a>, <a href="/shop/cognac/">cognac</a> and <a href="/shop/brandy/">brandy and armagnac</a>, alongside <a href="/shop/allocated/">rare and allocated releases</a> and <a href="/shop/gifts/">gift sets</a>.', 'Prices run from everyday pours to collector bottles, and every product page shows the price, strength, age and tasting notes we hold for that bottle. If you would rather start from a maker, the <a href="/shop/brands/">brand directory</a> groups the range by house.'],
      ['How can you check who you are buying from?', 'Our company registration is public. Search Entity No. 5373948 with the California Secretary of State and you will see 49er Liquors Inc listed as a Stock Corporation formed in California. The card above links straight to that search, so you can confirm it yourself before you place an order.'],
      ['How does delivery work?', DELIVERY, 'We are a delivery-only business, so there is no in-store pickup. You must be 21 or older to buy, and age is checked at the time of order and on delivery where the law requires it.'],
      ['What happens if something goes wrong?', 'If a bottle arrives damaged, leaking or incorrect, contact us within 24 hours of delivery with a photo and your order number and we will replace it at no extra cost. Unopened bottles in original condition can be returned within 7 days. The full terms are on the <a href="/refund-and-returns/">refund and returns page</a>.'],
      ['How do you pay and get help?', PAY, 'Questions about a bottle or an order go through the <a href="/contact/">contact page</a> or WhatsApp, Monday to Saturday, 9AM to 7PM Pacific time.'],
    ],
    faq: [['Is Caskworth a licensed business?', 'Yes. Caskworth is operated by 49er Liquors Inc, a California Stock Corporation licensed to operate as a retail liquor business, Entity No. 5373948.'], ['Where is Caskworth based?', 'Caskworth is based in Placerville, California, and delivers to customers in the USA and Canada.'], ['Does Caskworth have a shop I can visit?', 'No. Caskworth is delivery only and does not offer in-store pickup.']],
  },
  'contact': {
    h1: 'Contact Caskworth', title: 'Contact Caskworth | Order Help and Trade Enquiries',
    desc: 'Contact Caskworth about an order, delivery, payment or wholesale account. WhatsApp or email us, Monday to Saturday, 9AM to 7PM Pacific.',
    body: [
      ['Contact Caskworth: what is the fastest way to reach us?', 'To contact Caskworth quickly, message us on WhatsApp at +1 (448) 234-8667. You can also send the form above or email us, and we reply to email within 1 to 4 hours during business hours, Monday to Saturday, 9AM to 7PM Pacific time.'],
      ['What should you include in your message?', 'Tell us your order number if you have one, the name of the bottle you are asking about, and the city and state or province you want it delivered to. With those three details we can usually answer in one reply.', 'If you are choosing a gift or comparing two bottles, say what the person already drinks and what you want to spend. Product pages list the age, strength and tasting notes we hold, which is a good starting point before you write.'],
      ['How do you report a damaged or wrong item?', 'Contact us within 24 hours of delivery with a photo of the item and your order number. We replace damaged, leaking or incorrect items at no extra cost. Unopened bottles in original condition can be returned within 7 days; opened bottles cannot be returned. See <a href="/refund-and-returns/">refund and returns</a> for the full terms.'],
      ['Can we answer delivery and payment questions here?', DELIVERY, PAY],
      ['Are you buying for a business?', 'Bars, restaurants, hotels and licensed retailers can ask about trade pricing. Choose "Wholesale Account" in the subject list on the form, or read the <a href="/wholesale/">wholesale page</a> first to see the three plans. Our wholesale team responds within 24 hours with pricing and availability.'],
      ['Where are we based?', 'Caskworth is operated by 49er Liquors Inc and based in Placerville, California. We are a delivery-only business, so please do not travel to collect an order: there is no counter or pickup point. You can check the company registration from the <a href="/about/">about page</a>.'],
      ['Where else can you look first?', 'Many answers are already on the <a href="/faq/">FAQ page</a>, including the same-day states and provinces, and the <a href="/how-to-order/">how to order page</a> walks through checkout step by step.'],
    ],
    faq: [['What are Caskworth support hours?', 'Monday to Saturday, 9AM to 7PM Pacific time.'], ['Can I order through WhatsApp?', 'Yes. Message +1 (448) 234-8667 with the bottles you want and your delivery location.'], ['How quickly will I get a reply by email?', 'We reply to email within 1 to 4 hours during business hours.']],
  },
  'wholesale': {
    h1: 'Whisky Wholesale USA: Trade Accounts', title: 'Whisky Wholesale USA | Get Trade Pricing | Caskworth',
    desc: 'Whisky wholesale USA accounts for bars, restaurants, hotels and licensed retailers. Orders from $249.99, with trade plans and a reply within 24 hours.',
    body: [
      ['Whisky wholesale USA: who is it for?', 'Our whisky wholesale USA accounts are for bars, restaurants, hotels and licensed retailers that buy bourbon, Scotch and allocated spirits for resale or service. Orders start at $249.99, and our wholesale team answers enquiries within 24 hours with pricing and availability.'],
      ['Which wholesale plan fits your business?', 'Retail Partner starts at $249.99 per order and gives full catalogue access, standard wholesale pricing, a same-day delivery option and email and phone support. It suits a shop or bar that wants to order as it needs stock.', 'Trade Account starts at $500 per order and adds volume discount pricing, priority order processing, a dedicated account manager, monthly standing orders and a custom brand mix. Enterprise starts at $2,000 per order and adds maximum volume discounts, a custom label programme, direct distillery sourcing and custom delivery schedules.'],
      ['What can you stock from the catalogue?', 'The catalogue holds 809 bottles. Back bars usually start with <a href="/shop/bourbon/">bourbon</a>, <a href="/shop/rye/">rye</a> and <a href="/shop/scotch/">Scotch</a>, then add <a href="/shop/japanese/">Japanese whisky</a>, <a href="/shop/irish/">Irish whiskey</a>, <a href="/shop/canadian/">Canadian whisky</a> and <a href="/shop/cognac/">cognac</a>. <a href="/shop/allocated/">Allocated releases</a> depend on availability, so ask before you plan a menu around one.', 'Use the <a href="/shop/brands/">brand directory</a> to build a list house by house, and send us the list with quantities so we can quote it.'],
      ['How do you open a wholesale account?', 'Send your business details through the <a href="/contact/">contact page</a> with "Wholesale Account" as the subject, or message us on WhatsApp. Include your business name, delivery address, the bottles you expect to order and how often you expect to order them.', 'We reply within 24 hours with pricing and availability. Support runs Monday to Saturday, 9AM to 7PM Pacific time.'],
      ['How are trade orders delivered and paid?', DELIVERY, PAY],
      ['What should you check before ordering?', 'Alcohol rules differ by state and province, so confirm that your licence allows you to buy and resell from a retailer where you operate before you order. You must be 21 or older to buy. Damaged or incorrect items should be reported within 24 hours of delivery; see <a href="/refund-and-returns/">refund and returns</a>.'],
    ],
    faq: [['What is the minimum wholesale order?', 'The minimum order is $249.99. The Trade Account plan starts at $500 per order and Enterprise at $2,000 per order.'], ['How fast do you reply to whisky wholesale USA enquiries?', 'Our wholesale team responds within 24 hours with pricing and availability.'], ['Can I set up a monthly order?', 'Yes. Monthly standing orders are part of the Trade Account plan.']],
  },
  'how-to-order': {
    h1: 'Buying Whiskey Online: How to Order', title: 'Buying Whiskey Online | How to Order at Caskworth',
    desc: 'Buying whiskey online at Caskworth takes four steps: pick bottles, reach $249.99, pay by crypto, Apple Pay or Chime, then get it delivered.',
    body: [
      ['Buying whiskey online: what do you need first?', 'Buying whiskey online here needs three things: you must be 21 or older, your cart must reach the $249.99 minimum, and you need a delivery address in the United States or Canada. Then choose a payment method and confirm; we email your order confirmation within 1 to 4 business hours.'],
      ['How do you choose your bottles?', 'Browse by category, such as <a href="/shop/bourbon/">bourbon</a>, <a href="/shop/scotch/">Scotch</a> or <a href="/shop/japanese/">Japanese whisky</a>, or by maker in the <a href="/shop/brands/">brand directory</a>. Each product page shows the price, strength, age and tasting notes we hold for the bottle.', 'You can mix any categories to reach the minimum. Two or three mid-priced bottles usually do it, and a <a href="/shop/gifts/">gift set</a> can do it on its own.'],
      ['How much will your order cost?', 'You pay the bottle prices plus a flat $24.35 delivery fee, which is removed on orders over $900. Paying with cryptocurrency takes 10% off. The delivery fee is shown in your order summary at checkout, before you pay.'],
      ['How does payment work?', PAY, 'For cryptocurrency, QR codes for the wallets are shown at checkout. Check the network carefully before you send, especially for USDT, which is offered on two networks.'],
      ['When will your order arrive?', DELIVERY],
      ['What if there is a problem with the delivery?', 'Report damaged, leaking or incorrect items within 24 hours with a photo and your order number and we replace them. Unopened bottles can be returned within 7 days of delivery, with return shipping at your cost unless the item was wrong or damaged. Approved refunds are processed within 3 to 5 business days.'],
    ],
    faq: [['Is buying whiskey online at Caskworth age restricted?', 'Yes. You must be 21 or older, and age is verified at the time of order and on delivery where the law requires it.'], ['Can I collect my order?', 'No. Caskworth is delivery only.'], ['Can I change payment method after ordering?', 'Contact us on WhatsApp or email with your order number and we will tell you what can be changed.']],
  },
  'faq': {
    h1: 'Whiskey Buying FAQ', title: 'Whiskey Buying FAQ | Order Online | Caskworth',
    desc: 'Whiskey buying FAQ: minimum order, delivery fees, same-day states and provinces, payment methods, age checks and returns at Caskworth.',
    body: [
      ['Whiskey buying FAQ: what should you know before ordering?', 'This whiskey buying FAQ covers the points that matter before checkout: the minimum order is $249.99, delivery costs a flat $24.35 and is free over $900, you must be 21 or older, and same-day delivery reaches 33 U.S. states and 7 Canadian provinces.'],
      ['How do you choose a bottle?', 'Start with the style you already enjoy. <a href="/shop/bourbon/">Bourbon</a> is a good place to begin if you like vanilla and caramel flavours, <a href="/shop/scotch/">Scotch</a> ranges from light to heavily peated, and <a href="/shop/rye/">rye</a> is usually spicier. Each product page lists the tasting notes we hold for that bottle.', 'If you are buying a gift, a <a href="/shop/gifts/">gift set</a> avoids having to pick a single bottle.'],
      ['What about returns and damaged bottles?', 'Contact us within 24 hours of delivery about a damaged or wrong item. Unopened bottles can be returned within 7 days; opened bottles cannot. The details are on the <a href="/refund-and-returns/">refund and returns page</a>, and delivery terms are in the <a href="/shipping-policy/">shipping policy</a>.'],
      ['How do you place an order?', 'Add bottles to your cart until the total reaches $249.99, go to checkout, enter your delivery details, confirm your age and pick a payment method. We email your confirmation within 1 to 4 business hours. The <a href="/how-to-order/">how to order page</a> shows each step.', PAY],
      ['When will your bottles arrive?', DELIVERY],
    ],
    faq: [['Can I get a discount?', 'Paying with cryptocurrency takes 10% off your order automatically.']],
  },
};
const changed = [];
for (const [slug, c] of Object.entries(PAGES)) {
  const f = `${slug}/index.html`; let h = fs.readFileSync(f, 'utf8'); const orig = h; const eol = h.includes('\r\n') ? '\r\n' : '\n';
  h = h.replace(/<!--p4m-start-->[\s\S]*?<!--p4m-end-->\s*/, '');
  const item = ([q, a]) => `<div class="faq-item">\n  <button class="faq-q" onclick="toggleFaq(this)"><span>${esc(q)}</span><span class="faq-icon">+</span></button>\n  <div class="faq-a"><div class="faq-a-inner">${esc(a)}</div></div>\n</div>`;
  const block = `<!--p4m-start-->\n<section class="section"><div class="container" style="max-width:860px;">\n${sec(c.body)}\n<div class="info-card" style="margin-top:28px;"><h2 style="font-size:18px;margin-bottom:14px;">${esc(c.h1.split(':')[0])}: common questions</h2>\n${c.faq.map(item).join('')}\n</div>\n</div></section>\n<!--p4m-end-->\n`.replace(/\n/g, eol);
  const end = h.indexOf('</main>'); h = h.slice(0, end) + block + h.slice(end);
  h = h.replace(/<h1>[\s\S]*?<\/h1>/, () => `<h1>${esc(c.h1)}</h1>`).replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(c.title)}</title>`);
  for (const a of ['name="description"', 'property="og:description"', 'name="twitter:description"']) h = h.replace(new RegExp(`(<meta ${a} content=")[^"]*(")`), (m, x, y) => x + esc(c.desc) + y);
  for (const a of ['property="og:title"', 'name="twitter:title"']) h = h.replace(new RegExp(`(<meta ${a} content=")[^"]*(")`), (m, x, y) => x + esc(c.title) + y);
  h = h.replace('Browse 50+ premium bottles across 8 categories.', 'Browse more than 800 bottles.');
  const qa = [...h.matchAll(/<button class="faq-q"[^>]*>\s*(?:<span>)?([\s\S]*?)(?:<\/span>\s*<span class="faq-icon">|<span class="faq-icon">|<\/button>)[\s\S]*?<div class="faq-a-inner">([\s\S]*?)<\/div>/g)].map((m) => ({ '@type': 'Question', name: dec(m[1].replace(/<[^>]+>/g, '')).trim(), acceptedAnswer: { '@type': 'Answer', text: dec(m[2].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim() } }));
  const ld = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa })}</script>`;
  const re = /<script type="application\/ld\+json">(?:(?!<\/script>)[\s\S])*?"@type":\s*"FAQPage"(?:(?!<\/script>)[\s\S])*<\/script>/;
  h = re.test(h) ? h.replace(re, () => ld) : h.replace('</head>', () => ld + eol + '</head>');
  h = h.replace(/(Last updated:? <time datetime=")[^"]+(">)[^<]*/, `$1${TODAY}$2${HUMAN}`).replace(/("dateModified":\s*")\d{4}-\d\d-\d\d/g, `$1${TODAY}`);
  if (h !== orig) { fs.writeFileSync(f, h); changed.push(f); }
  console.log(slug, 'words', h.slice(h.indexOf('<main'), h.indexOf('</main>')).replace(/<[^>]+>/g, ' ').split(/\s+/).length, 'faq', qa.length, 'title', c.title.length, 'desc', c.desc.length);
}
// H1s of the two index pages
for (const [f, h1] of [['reviews/index.html', 'Caskworth Reviews'], ['blog/index.html', 'Whisky Blog and Buying Guides']]) {
  const raw = fs.readFileSync(f, 'utf8'); const h = raw.replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${h1}</h1>`);
  if (h !== raw) { fs.writeFileSync(f, h); changed.push(f); }
}
fs.writeFileSync(OUT, changed.join('\n') + '\n'); console.log('changed', changed.length);
