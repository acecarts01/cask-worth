// Regenerates everything AI assistants and agents read, from the catalogue and the pages themselves:
//   api/categories.json, api/health.json, the category counts and guide list in llms.txt, and the skill checksum.
// Run after tools/rebuild-catalog-pages.mjs and tools/update-sitemap.mjs:  node tools/sync-ai-files.mjs [YYYY-MM-DD]
import fs from 'fs';
import crypto from 'crypto';
import { loadCatalog } from './lib-product-page.mjs';
const rd = (f) => fs.readFileSync(f, 'utf8'); const DAY = process.argv[2] || new Date().toISOString().slice(0, 10);
const { list } = loadCatalog();
const SLUG = { Scotch: 'scotch', Bourbon: 'bourbon', Cognac: 'cognac', Brandy: 'brandy', Canadian: 'canadian', Gifts: 'gifts', Japanese: 'japanese', Irish: 'irish', Rye: 'rye', World: 'world', Allocated: 'allocated', Whiskey: 'whiskey' };
const dec = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&(?:#39|#x27|rsquo|lsquo);/g, "'").replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/&nbsp;/g, ' ')
  .replace(/&([a-zA-Z])(acute|grave|circ|uml|cedil|tilde);/g, (m, a, t) => (a + { acute: '\u0301', grave: '\u0300', circ: '\u0302', uml: '\u0308', cedil: '\u0327', tilde: '\u0303' }[t]).normalize('NFC')).replace(/\s+/g, ' ').trim();
const n = {}; for (const p of list) n[p.cat] = (n[p.cat] || 0) + 1;
for (const c of Object.keys(n)) if (!SLUG[c] || !fs.existsSync(`shop/${SLUG[c]}/index.html`)) throw new Error('no category page for ' + c);
const cats = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([name, product_count]) => ({ name, product_count, url: `https://caskworth.com/shop/${SLUG[name]}/` }));
fs.writeFileSync('api/categories.json', JSON.stringify({ generated: DAY, count: cats.length, categories: cats }, null, 1) + '\n');
const health = JSON.parse(rd('api/health.json')); health.generated = DAY; health.products = list.length; fs.writeFileSync('api/health.json', JSON.stringify(health, null, 1) + '\n');
let L = rd('llms.txt').replace(/\r\n/g, '\n');
for (const c of cats) L = L.replace(new RegExp(`(\\(${c.url.replace(/[/.]/g, '\\$&')}\\): )\\d+( bottles)`), `$1${c.product_count}$2`);
const have = [...L.matchAll(/\(https:\/\/caskworth\.com\/blog\/([a-z0-9-]+)\/\)/g)].map((m) => m[1]);
const posts = fs.readdirSync('blog').filter((d) => fs.existsSync(`blog/${d}/index.html`) && !/<meta name="robots" content="[^"]*noindex/.test(rd(`blog/${d}/index.html`)));
const order = [...have.filter((d) => posts.includes(d)), ...posts.filter((d) => !have.includes(d))];
const lines = order.map((d) => { const h = rd(`blog/${d}/index.html`); return `- [${dec(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1])}](https://caskworth.com/blog/${d}/): ${dec(h.match(/<meta name="description" content="([^"]*)"/)[1])}`; });
const a = L.indexOf('## Guides & editorial'), b = L.indexOf('\n## ', a + 5); L = L.slice(0, a) + '## Guides & editorial\n\n' + lines.join('\n') + '\n' + L.slice(b);
L = L.replace(/\d[\d,]* indexable URLs/, `${(rd('sitemap.xml').match(/<loc>/g) || []).length} indexable URLs`);
fs.writeFileSync('llms.txt', L);
const sk = '.well-known/agent-skills/caskworth-catalog/SKILL.md', ix = '.well-known/agent-skills/index.json';
fs.writeFileSync(sk, rd(sk).replace(/\r\n/g, '\n')); const sum = crypto.createHash('sha256').update(fs.readFileSync(sk)).digest('hex');
fs.writeFileSync(ix, rd(ix).replace(/("sha256": ")[0-9a-f]{64}/, `$1${sum}`));
console.log({ products: list.length, categories: cats.length, guides: lines.length, cutOff: lines.filter((l) => /…$/.test(l)).length, sha: sum.slice(0, 12) });
