// Phase 6: turn a hand-curated pick list into content/brand-keywords.json entries, checking every keyword
// against the Semrush rows (KD 1-28, vol >= 10, secondaries T/C), product-page ownership and reuse across brands.
// curate file: {slug: {p: primary, s: [secondaries, stocked/mentionable first], m: how many of s to name in the hero copy}}
// usage: node tools/curate-brand-keywords.mjs <raw.json> <curate.json> [--write]
import fs from 'fs';
const [rawFile, curFile] = process.argv.slice(2); const WRITE = process.argv.includes('--write');
const raw = JSON.parse(fs.readFileSync(rawFile, 'utf8')); const cur = JSON.parse(fs.readFileSync(curFile, 'utf8'));
const out = JSON.parse(fs.readFileSync('content/brand-keywords.json', 'utf8'));
const norm = s => s.toLowerCase().replace(/['’.\-]/g, '').replace(/\s+/g, ' ').trim();
const productOwned = new Map();
for (const f of fs.readdirSync('products')) if (f.endsWith('.html')) { const m = fs.readFileSync('products/' + f, 'utf8').match(/<meta name="keywords" content="([^"]*)"/); if (m) m[1].split(',').forEach(k => productOwned.set(norm(k.replace(/&#39;|&amp;/g, '')), f)); }
const used = new Map();
for (const [k, v] of Object.entries(out)) if (!k.startsWith('_') && !cur[k]) [v.primary, ...v.secondary].forEach(r => used.set(norm(r[0]), k));
let bad = 0;
for (const [slug, c] of Object.entries(cur)) {
  const rows = new Map((raw[slug]?.rows || []).map(r => [r[0], r])); const errs = [];
  const get = (kw, sec) => { const r = rows.get(kw); if (!r) { errs.push('not in data: ' + kw); return null; }
    if (!(r[3] >= 1 && r[3] <= 28 && r[2] >= 10)) errs.push('fails KD/vol: ' + kw);
    if (sec && !/[TC]/.test(r[1])) errs.push('secondary not T/C: ' + kw);
    const n = norm(kw); if (productOwned.has(n)) errs.push(`owned by ${productOwned.get(n)}: ${kw}`); if (used.has(n)) errs.push(`used on ${used.get(n)}: ${kw}`); used.set(n, slug); return r; };
  const primary = get(c.p, false); const secondary = c.s.map(k => get(k, true)).filter(Boolean);
  if (secondary.length < 5) errs.push('only ' + secondary.length + ' secondaries');
  const pn = norm(c.p); secondary.forEach(r => { if (norm(r[0]).includes(pn)) errs.push('secondary contains primary: ' + r[0]); });
  if (errs.length) { bad++; console.log('✗', slug, '\n   ' + errs.join('\n   ')); continue; }
  console.log('✓', slug, '|', primary.join('/'), '|', secondary.length, 'sec');
  if (WRITE) out[slug] = { primary, secondary, mention: c.m ?? 3 };
}
console.log(bad ? `${bad} with problems` : 'all clean');
if (WRITE) fs.writeFileSync('content/brand-keywords.json', JSON.stringify(out, null, 1));
