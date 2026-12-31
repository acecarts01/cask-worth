// Phase 3 of the 26-rule set: payment wording, Organization schema, visible "Last updated". Idempotent.
//   node tools/phase3-technical.mjs <list-of-html-files> <changed-out-file>
import fs from 'fs';
const [, , LIST, OUT] = process.argv; const TODAY = '2026-12-31';
const long = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const mod = new Map([...fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/caskworth\.com([^<]*)<\/loc>\s*<lastmod>([^<]+)/g)].map((m) => [m[1], m[2]]));
const home = [...fs.readFileSync('index.html', 'utf8').matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => { const j = JSON.parse(m[1]); return j['@graph'] || [j]; }).find((o) => o['@type'] === 'Organization');
const { numberOfItems, ...org } = home;
const ORG = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...org })}</script>`;
const url = (f) => '/' + f.replace(/index\.html$/, '').replace(/\.html$/, '');
const stats = { card: 0, org: 0, updated: 0 }; const changed = [];
for (const f of fs.readFileSync(LIST, 'utf8').split(/\r?\n/).filter(Boolean)) {
  const raw = fs.readFileSync(f, 'utf8'); let h = raw; const u = url(f); const listed = mod.has(u);
  // 1. checkout takes crypto, Apple Pay and Chime only
  h = h.replace(/pay by card or cryptocurrency/g, 'pay by cryptocurrency, Apple Pay or Chime').replace(/pay by card or crypto\b/g, 'pay by crypto, Apple Pay or Chime');
  if (h !== raw) stats.card++;
  const fixed = h !== raw;
  if (fixed && listed) {
    h = h.replace(/(Last updated:? <time datetime=")[^"]+(">)[^<]*/g, `$1${TODAY}$2${long(TODAY)}`).replace(/("dateModified":\s*")\d{4}-\d\d-\d\d/g, `$1${TODAY}`);
    changed.push(f);
  }
  if (listed) {
    // 2. Organization schema on every indexed page that has none
    if (![...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => { const j = JSON.parse(m[1]); return j['@graph'] || [j]; }).some((o) => [].concat(o['@type']).some((t) => t === 'Organization' || t === 'Store'))) { h = h.replace('</head>', () => ORG + '\n</head>'); stats.org++; }
    // 3. visible date, taken from the sitemap's last content change
    if (!/last updated/i.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) {
      const d = fixed ? TODAY : mod.get(u); const i = h.indexOf('<footer id="site-footer"');
      if (i < 0) { console.log('no footer', f); } else {
        h = h.slice(0, i) + `<p class="page-updated" style="margin:0;padding:18px 20px;font-size:12px;color:#666;text-align:center;background:#fff">Last updated: <time datetime="${d}">${long(d)}</time></p>\n` + h.slice(i); stats.updated++;
      }
    }
  }
  if (h !== raw) fs.writeFileSync(f, h);
}
fs.writeFileSync(OUT, changed.join('\n') + '\n'); console.log(stats, 'content changed', changed.length);
