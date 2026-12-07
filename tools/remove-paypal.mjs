// Remove PayPal as a payment option everywhere (checkout UI + copy, FAQs, schema, llms.txt, agent manifests). Idempotent.
// usage: node tools/remove-paypal.mjs [--dry]
import fs from 'fs';
import { execSync } from 'child_process';
const DRY = process.argv.includes('--dry');
const files = execSync('git ls-files', { maxBuffer: 1 << 27 }).toString().split('\n').filter(f => f && !/^(Reviews Folder|Products to Stock|New |new |backlink|node_modules|docs\/|assets\/images)/.test(f) && !/\.(webp|png|jpg|jpeg|avif|woff2|ico|svg|gif)$/.test(f));
const subs = [
  // checkout UI
  [/[ \t]*<div class="pay-opt" onclick="choosePay\('paypal',this\)" data-pay="paypal">[\s\S]*?<div class="pay-radio"><\/div>\s*<\/div>\r?\n/, ''],
  [/[ \t]*<div id="paypal-box"[\s\S]*?<\/div>\r?\n/, ''],
  [/'applepay-box','paypal-box','chime-box'/, "'applepay-box','chime-box'"],
  // lists in copy, schema, manifests
  [/"Cryptocurrency, PayPal, Apple Pay"/g, '"Cryptocurrency, Apple Pay"'],
  [/\["cryptocurrency", "PayPal", "Apple Pay"/g, '["cryptocurrency", "Apple Pay"'],
  [/\["Cryptocurrency","PayPal","Apple Pay"/g, '["Cryptocurrency","Apple Pay"'],
  [/\), PayPal, /g, '), '],
  [/<strong>PayPal<\/strong>, /g, ''],
  [/<strong>PayPal, Apple Pay, Chime<\/strong>/g, '<strong>Apple Pay, Chime</strong>'],
  [/crypto, PayPal, Apple Pay/g, 'crypto, Apple Pay'],
  [/Apple Pay, PayPal, Chime/g, 'Apple Pay, Chime'],
  [/PayPal, Apple Pay/g, 'Apple Pay'],
  [/CRYPTO \| PAYPAL \| APPLEPAY/g, 'CRYPTO | APPLEPAY'],
  [/recipient, PayPal link, etc\./g, 'recipient, etc.'],
];
let changed = 0; const residual = [];
for (const f of files) {
  let h; try { h = fs.readFileSync(f, 'utf8'); } catch { continue; }
  if (!/paypal/i.test(h)) continue;
  const o = h;
  for (const [rx, to] of subs) h = h.replace(rx, to);
  if (/\.json$|\/ucp$|acp\.json|server-card/.test(f)) { try { JSON.parse(h); } catch (e) { console.log('JSON BROKEN', f, e.message); continue; } }
  for (const b of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(b[1]); } catch (e) { console.log('LD BROKEN', f); } }
  if (h !== o) { changed++; if (!DRY) fs.writeFileSync(f, h); }
  if (/paypal/i.test(h)) residual.push(f + ' :: ' + (h.match(/.{0,80}paypal.{0,80}/i) || [''])[0].replace(/\s+/g, ' '));
}
console.log({ changed, residual: residual.length }); residual.slice(0, 25).forEach(r => console.log('  RESIDUAL', r));
