// Phase 6: propose brand-page keyword sets from Semrush candidate rows.
// input: a JSON file {slug: {seed, tok, rows: [[kw, intent, vol, kd], ...]}} (rows already KD 1-28, vol >= 10, N/T/C, junk-filtered)
// output: proposals printed for review, plus --write merges them into content/brand-keywords.json
// usage: node tools/pick-brand-keywords.mjs <raw.json> [--write] [slug ...]
import fs from 'fs';
const [rawFile, ...rest] = process.argv.slice(2);
const WRITE = rest.includes('--write'); const only = rest.filter(a => !a.startsWith('--'));
const raw = JSON.parse(fs.readFileSync(rawFile, 'utf8'));
const out = JSON.parse(fs.readFileSync('content/brand-keywords.json', 'utf8'));
const norm = s => s.toLowerCase().replace(/['’.\-]/g, '').replace(/\s+/g, ' ').trim();
// keywords already owned elsewhere: product pages, other brand pages, homepage, categories
const owned = new Set();
const addMeta = f => { const m = fs.readFileSync(f, 'utf8').match(/<meta name="keywords" content="([^"]*)"/); if (m) m[1].split(',').forEach(k => owned.add(norm(k.replace(/&#39;|&amp;/g, '')))); };
for (const f of fs.readdirSync('products')) if (f.endsWith('.html')) addMeta('products/' + f);
addMeta('index.html');
for (const d of fs.readdirSync('shop')) if (fs.existsSync(`shop/${d}/index.html`)) addMeta(`shop/${d}/index.html`);
for (const [k, v] of Object.entries(out)) if (!k.startsWith('_')) [v.primary, ...v.secondary].forEach(r => owned.add(norm(r[0])));
const BAD_PRIMARY = /distillery|louisville|street|ambassador|login|program|custom|label|shop|tour|address|tasting|week|cup|pga|batch [a-z]\d|\b[a-c]\d{3}\b|\bis\b|new /;
const TYPE = /whisk(e)?y|bourbon|scotch|cognac|brandy|armagnac|calvados|grappa|pisco|rye|liquor|single malt|bottle|spirits?/;
const words = s => s.split(' ').length;
const report = [];
for (const [slug, d] of Object.entries(raw)) {
  if (only.length && !only.includes(slug)) continue;
  const tok = d.tok; const rows = d.rows.filter(r => r[0].includes(tok) && !owned.has(norm(r[0])));
  const seen = new Set(); const uniq = rows.filter(r => { const n = norm(r[0]).replace(/s\b/g, ''); if (seen.has(n)) return false; seen.add(n); return true; });
  const byVol = (a, b) => b[2] - a[2] || a[3] - b[3];
  const nav = uniq.filter(r => /N/.test(r[1]) && !/\d/.test(r[0]) && words(r[0]) <= 6 && !BAD_PRIMARY.test(r[0]));
  let primary = nav.filter(r => TYPE.test(r[0])).sort(byVol)[0] || nav.sort(byVol)[0];
  let ptype = 'N';
  if (!primary) { primary = uniq.filter(r => /[TC]/.test(r[1]) && !/\d/.test(r[0]) && words(r[0]) <= 6 && !BAD_PRIMARY.test(r[0])).sort(byVol)[0]; ptype = 'TC'; }
  if (!primary) { report.push(`${slug}: NO PRIMARY (${uniq.length} rows)`); continue; }
  const pn = norm(primary[0]);
  const sec = uniq.filter(r => /[TC]/.test(r[1]) && norm(r[0]) !== pn && !BAD_PRIMARY.test(r[0].replace(/\b(is|new) /g, '')) && words(r[0]) <= 7).sort(byVol).slice(0, 8);
  report.push(`${slug}: P=${primary.join('/')} [${ptype}] | S(${sec.length})=${sec.map(r => r[0] + ' ' + r[1] + ' ' + r[2] + '/' + r[3]).join('; ')}`);
  if (sec.length >= 5 && WRITE) out[slug] = { primary, secondary: sec };
  else if (WRITE) report.push(`  (not written: only ${sec.length} secondaries)`);
}
console.log(report.join('\n'));
if (WRITE) fs.writeFileSync('content/brand-keywords.json', JSON.stringify(out, null, 1));
