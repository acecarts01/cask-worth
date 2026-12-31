// Phase 6 of the 26-rule set: blog posts. Puts the approved primary in heading, title, description, opening,
// one H2, hero alt and a FAQ answer (only where missing), sets secondaries, and links four bottles by their keywords. Idempotent.
//   node tools/phase6-blog.mjs <changed-out-file>
import fs from 'fs';
const [, , OUT] = process.argv; const TODAY = '2026-12-31'; const HUMAN = 'December 31, 2026';
const mf = 'docs/keyword-map-2026-12-31.json'; const ALL = JSON.parse(fs.readFileSync(mf, 'utf8'));
const HEAD = JSON.parse(fs.readFileSync('tools/phase6-blog-headings.json', 'utf8'));
const seo = JSON.parse(fs.readFileSync('content/product-seo.json', 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const dec = (s) => String(s).replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&amp;/g, '&');
const N = (s) => dec(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const tc = (s) => s.split(' ').map((w, i) => (i && /^(for|of|and|the|in|vs)$/.test(w) ? w : /^(xo|vsop|vs|usa|msrp)$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const cased = (h1, p) => { const rx = new RegExp(N(p).split(' ').map((w) => w.split('').join("['’.]?")).join("[^a-z0-9]+"), 'i'); return (dec(h1).match(rx) || [])[0] || tc(p); };
const changed = []; const stats = { h1: 0, desc: 0, first: 0, h2: 0, alt: 0, faq: 0, links: 0 };
for (const r of ALL.filter((x) => x.type === 'blog')) {
  const slug = r.url.split('/')[2]; const f = `blog/${slug}/index.html`; let h = fs.readFileSync(f, 'utf8'); const o = h; const eol = h.includes('\r\n') ? '\r\n' : '\n';
  const [newP, H1, T] = HEAD[slug] || []; if (newP) r.primary = newP; const k = N(r.primary);
  const has = (s) => N(s || '').includes(k);
  const curH1 = (h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  if (H1 && (!has(curH1) || !has((h.match(/<title>([^<]*)/) || [])[1]))) {
    h = h.replace(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, (m, a, b) => a + esc(H1) + b).replace(/<title>[^<]*<\/title>/, () => `<title>${esc(T)}</title>`);
    for (const a of ['property="og:title"', 'name="twitter:title"']) h = h.replace(new RegExp(`(<meta ${a} content=")[^"]*(")`), (m, x, y) => x + esc(T) + y);
    h = h.replace(/("headline":\s*)"(?:[^"\\]|\\.)*"/, (m, a) => a + JSON.stringify(H1)); stats.h1++;
  }
  const P = cased((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1], r.primary);
  const d = dec((h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  if (!has(d)) {
    const first = d.split(/(?<=\.)\s+/)[0]; const nd = [`${P}: ${d}`, `${P}: ${first}`, `${P}: compare bottles, prices and what to check before you buy.`].find((x) => x.length <= 160) || `${P}: what to check before you buy.`;
    for (const a of ['name="description"', 'property="og:description"', 'name="twitter:description"']) h = h.replace(new RegExp(`(<meta ${a} content=")[^"]*(")`), (m, x, y) => x + esc(nd) + y); stats.desc++;
  }
  const i0 = h.indexOf('<h1'); const body = () => h.slice(h.indexOf('<h1'), h.indexOf('id="site-footer"'));
  const text = () => N(body().replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' '));
  if (!text().slice(0, Math.max(600, text().length / 10)).includes(k)) {
    const lead = [`Weighing up ${P}? Here is what matters before you buy.`, `This guide to ${P} starts with the answer you need to buy well.`, `Looking into ${P}? Start with these points, then compare bottles.`][slug.length % 3];
    const at = h.indexOf('<p', h.indexOf('</figure>', i0) > 0 ? h.indexOf('</figure>', i0) : i0 + 10);
    h = h.slice(0, at) + h.slice(at).replace(/<p[^>]*>/, (m) => `${m}${esc(lead)} `); stats.first++;
  }
  if (![...body().matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/g)].some((x) => has(x[1].replace(/<[^>]+>/g, '')))) {
    const re = /(<h2[^>]*id="faq"[^>]*>)[\s\S]*?(<\/h2>)/;
    const re2 = /(<h2[^>]*>)([^<]*FAQ[^<]*|Frequently Asked Questions)(<\/h2>)/; const use = re.test(h) ? re : re2;
    if (use.test(h)) { h = h.replace(use, (...m) => `${m[1]}${esc(P)}: Frequently Asked Questions${m[use === re ? 2 : 3]}`); stats.h2++; }
  }
  if (![...body().matchAll(/<img[^>]*alt="([^"]*)"/g)].some((x) => has(x[1]))) { h = h.slice(0, i0) + h.slice(i0).replace(/(<img [^>]*?alt=")([^"]*)(")/, (m, a, b, c) => `${a}${b}, ${esc(P)}${c}`); stats.alt++; }
  const faqText = () => N([...h.matchAll(/<button class="faq-q"[^>]*>([\s\S]*?)<\/button>\s*<div class="faq-a"><div class="faq-a-inner">([\s\S]*?)<\/div>/g)].map((m) => `${m[1]} ${m[2]}`).join(' ').replace(/<[^>]+>/g, ' '));
  if (!faqText().includes(k)) {
    const q = `${P}: what should you check before you buy?`; const a = 'Check the price, strength, age statement and bottle size. Each bottle linked in this guide has a product page that lists what we hold for it, so you can compare before you order.';
    const li = h.lastIndexOf('<div class="faq-item"');
    if (li > 0) {
      const endA = h.indexOf('</div></div>', li); const close = h.indexOf('</div>', endA + 12) + 6;
      h = h.slice(0, close) + `${eol}<div class="faq-item" data-p6b>${eol}  <button class="faq-q" onclick="toggleFaq(this)"><span>${esc(q)}</span><span class="faq-icon">+</span></button>${eol}  <div class="faq-a"><div class="faq-a-inner">${esc(a)}</div></div>${eol}</div>` + h.slice(close);
    } else {
      const at = h.indexOf('<h2', h.indexOf('id="faq"') + 10); const end = h.indexOf('id="faq"') > 0 ? h.indexOf('</h2>', h.indexOf('id="faq"')) + 5 : -1;
      if (end > 4) h = h.slice(0, end) + `${eol}<h3>${esc(q)}</h3>${eol}<p>${esc(a)}</p>` + h.slice(end); else { stats.noFaq = (stats.noFaq || 0) + 1; continue; }
    }
    h = h.replace(/(<script type="application\/ld\+json">)((?:(?!<\/script>)[\s\S])*?)(<\/script>)/g, (m, x, j, z) => { let o2; try { o2 = JSON.parse(j); } catch { return m; } const node = o2['@graph'] ? o2['@graph'].find((n) => n['@type'] === 'FAQPage') : o2['@type'] === 'FAQPage' ? o2 : null; if (!node) return m; node.mainEntity.push({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }); return x + JSON.stringify(o2) + z; });
    stats.faq++;
  }
  h = h.replace(/(<meta name="keywords" content=")[^"]*(")/, (m, x, y) => x + esc([r.primary, ...r.sec].join(', ')) + y);
  if (!h.includes('<!--p6-links-->')) {
    const picks = [...new Set([...body().matchAll(/href="\/products\/([a-z0-9-]+)"/g)].map((x) => x[1]))].filter((s) => seo[s]?.primary).slice(0, 4);
    const at = h.indexOf('<h2', h.indexOf('id="faq"') > 0 ? h.lastIndexOf('<h2', h.indexOf('id="faq"')) : h.indexOf('id="site-footer"'));
    if (picks.length && at > 0) {
      const links = picks.map((s) => `<a href="/products/${s}">${esc(tc(seo[s].primary))}</a>`);
      h = h.slice(0, at) + `<!--p6-links--><p>Shop the picks: ${links.join(' &middot; ')}.</p>${eol}` + h.slice(at); stats.links++;
    }
  }
  if (h !== o) {
    h = h.replace(/(Last updated:? <time datetime=")[^"]+(">)[^<]*/, `$1${TODAY}$2${HUMAN}`).replace(/("dateModified":\s*")\d{4}-\d\d-\d\d/g, `$1${TODAY}`);
    fs.writeFileSync(f, h); changed.push(f);
  }
}
fs.writeFileSync(mf, JSON.stringify(ALL));
const cf = mf.replace('json', 'csv'); const by = new Map(ALL.map((r) => [r.url, r.primary]));
fs.writeFileSync(cf, fs.readFileSync(cf, 'utf8').split('\n').map((l) => { const c = l.slice(1, -1).split('","'); const p = by.get(c[0]); if (!p || c[1] !== 'blog' || c[2] === p) return l; c[2] = p; c[3] = ''; c[4] = ''; c[5] = ''; c[6] = 'see pool'; c[9] = 'changed in Phase 6: earlier term did not match the article'; return '"' + c.join('","') + '"'; }).join('\n'));
fs.writeFileSync(OUT, changed.join('\n') + '\n'); console.log('changed', changed.length, stats);
