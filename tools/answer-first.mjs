// Makes the paragraph under each blog H2 a 40-60 word answer by regrouping the section's own sentences (no new claims),
// then applies hand-written openers from tools/answer-first-manual.json. Idempotent.
//   node tools/answer-first.mjs <changed-out-file> [--list]
import fs from 'fs';
const [, , OUT, LIST] = process.argv;
const MAN = fs.existsSync('tools/answer-first-manual.json') ? JSON.parse(fs.readFileSync('tools/answer-first-manual.json', 'utf8')) : {};
const words = (s) => s.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const ok = (n) => n >= 40 && n <= 60;
// split inner HTML into sentences without cutting through a tag pair
function sentences(html) {
  const raw = html.trim().split(/(?<=[.!?]["”’)]?(?:<\/(?:a|strong|em|b|i)>)?)\s+(?=(?:<(?:a|strong|em|b|i)\b[^>]*>)?["“‘(]?[A-Z0-9$])/);
  const out = []; let buf = '';
  for (const p of raw) {
    buf = buf ? `${buf} ${p}` : p;
    const open = (buf.match(/<(a|strong|em|b|i)\b[^>]*>/g) || []).length; const close = (buf.match(/<\/(a|strong|em|b|i)>/g) || []).length;
    if (open === close && !/\b(St|Mr|Dr|vs|No|Co|approx|U\.S|e\.g|i\.e)\.$/.test(buf)) { out.push(buf); buf = ''; }
  }
  if (buf) out.push(buf); return out;
}
const stats = { sections: 0, already: 0, split: 0, pulled: 0, manual: 0, left: 0 }; const changed = []; const left = [];
for (const slug of fs.readdirSync('blog')) {
  const f = `blog/${slug}/index.html`; if (!fs.existsSync(f)) continue;
  let h = fs.readFileSync(f, 'utf8'); const o = h;
  h = h.replace(/(<h2 id="(?!faq)([^"]*)"[^>]*>(?:(?!<\/h2>)[\s\S])*<\/h2>\s*)(<p[^>]*>)([\s\S]*?)<\/p>((?:\s*<p>[\s\S]*?<\/p>)?)/g, (m, head, id, tag, inner, nextP) => {
    stats.sections++;
    const key = `${slug}#${id}`;
    const man = MAN[key];
    if (typeof man === 'string') { if (inner.includes(man)) { stats.already++; return m; } stats.manual++; return `${head}${tag}${inner.trim()} ${man}</p>${nextP}`; }
    if (man) { const [k, text] = man; if (inner.startsWith(text)) { stats.already++; return m; } stats.manual++; const rest = sentences(inner).slice(k).join(' '); return `${head}${tag}${text}</p>${rest ? `\n<p>${rest}</p>` : ''}${nextP}`; }
    const n = words(inner); if (ok(n)) { stats.already++; return m; }
    const s = sentences(inner);
    if (n > 60) {
      let k = 0; let t = 0; while (k < s.length && t < 40) t += words(s[k++]);
      if (ok(t) && k < s.length) { stats.split++; return `${head}${tag}${s.slice(0, k).join(' ')}</p>\n<p>${s.slice(k).join(' ')}</p>${nextP}`; }
    } else if (nextP) {
      const ns = sentences(nextP.replace(/^\s*<p>/, '').replace(/<\/p>$/, '')); let k = 0; let t = n; while (k < ns.length && t < 40) t += words(ns[k++]);
      if (ok(t)) { stats.pulled++; const rest = ns.slice(k).join(' '); return `${head}${tag}${[inner.trim(), ...ns.slice(0, k)].join(' ')}</p>${rest ? `\n<p>${rest}</p>` : ''}`; }
    }
    stats.left++; left.push({ key, n, h2: head.replace(/<[^>]+>/g, '').trim(), text: inner.replace(/<[^>]+>/g, '').trim(), next: nextP.replace(/<[^>]+>/g, '').trim() });
    return m;
  });
  if (h !== o) { fs.writeFileSync(f, h); changed.push(f); }
}
fs.writeFileSync(OUT, changed.join('\n') + '\n'); console.log(stats, 'files', changed.length);
if (LIST) fs.writeFileSync(LIST, JSON.stringify(left));
