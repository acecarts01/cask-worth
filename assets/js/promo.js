/* Caskworth Christmas & New Year sale: 15% off every bottle until 20 Feb 2027 (end of day, Pacific time).
   Classic script, loaded with `defer` AFTER app.js. After the end date every decoration removes itself
   and prices revert to the list price. Prices in the cart stay at LIST price; the 15% is applied as a
   separate discount line (cart drawer + checkout), so the $249.99 minimum and the $900 free-delivery
   threshold keep using the list subtotal. */
(function () {
  'use strict';
  var RATE = 0.15;
  var END = Date.parse('2027-02-21T08:00:00Z'); /* 23:59:59 Pacific on 20 Feb 2027 */
  function active() { return Date.now() < END; }
  var money = function (n) { return '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var sale = function (p) { return Math.round(p * (1 - RATE) * 100) / 100; };
  window.CW_PROMO = { rate: RATE, end: END, active: active, sale: sale, amount: function (sub) { return active() ? Math.round(sub * RATE * 100) / 100 : 0; } };

  /* The seal is two small image files: the ring turns as one picture, the face stays still. */
  function seal() {
    return '<img class="ps-ring" src="/assets/images/promo/seal-ring.svg?v=20261225a" width="200" height="200" alt="" decoding="async">' +
      '<img class="ps-face" src="/assets/images/promo/seal-face.svg?v=20261225a" width="200" height="200" alt="Christmas and New Year sale: 15% off everything until 20 February" decoding="async">';
  }
  window.CW_PROMO.sealSVG = seal;

  function teardown() {
    [].forEach.call(document.querySelectorAll('#promo-strip,#promo-float,#promo-snow,.promo-seal,.promo-ribbon,.promo-chip,.pdp-promo-note,.promo-row'), function (e) { e.remove(); });
    [].forEach.call(document.querySelectorAll('.promo-was'), function (w) { var p = w.parentNode; if (p) { p.textContent = w.getAttribute('data-was') || w.textContent; } });
  }

  function parsePrice(t) { var m = /\$\s*([\d,]+(?:\.\d+)?)/.exec(t || ''); return m ? parseFloat(m[1].replace(/,/g, '')) : NaN; }
  function fmtLike(orig, v) { return /\./.test(orig) ? money(v) : '$' + Math.round(v).toLocaleString('en-US'); }

  function decorate(root) {
    root = root || document;
    [].forEach.call(root.querySelectorAll('.pc-price'), function (el) {
      if (el.querySelector('.promo-was')) return;
      var t = el.textContent.trim(), p = parsePrice(t); if (isNaN(p)) return;
      el.innerHTML = '<s class="promo-was" data-was="' + t + '">' + t + '</s><span class="promo-now">' + fmtLike(t, sale(p)) + '</span>';
      var wrap = el.closest ? el.closest('.pc') : null; wrap = wrap && wrap.querySelector('.pc-img-wrap');
      if (wrap && !wrap.querySelector('.promo-ribbon')) { var r = document.createElement('span'); r.className = 'promo-ribbon'; r.innerHTML = '<i>✳</i>−15%'; wrap.appendChild(r); }
    });
    [].forEach.call(root.querySelectorAll('.pc-crypto'), function (el) {
      if (el.getAttribute('data-px')) return; var m = /\$([\d,]+(?:\.\d+)?)\s*with crypto/.exec(el.textContent); if (!m) return;
      var v = parseFloat(m[1].replace(/,/g, '')) * (1 - RATE); el.setAttribute('data-px', '1');
      el.innerHTML = '&#127881; <span class="promo-x">' + fmtLike(m[1], v) + '</span> with crypto';
    });
    [].forEach.call(root.querySelectorAll('.pdp-price'), function (el) {
      if (el.querySelector('.promo-was')) return;
      var t = el.textContent.trim(), p = parsePrice(t); if (isNaN(p)) return;
      el.innerHTML = '<s class="promo-was" data-was="' + t + '">' + t + '</s><span class="promo-now">' + money(sale(p)) + '</span><span class="promo-chip">−15%</span>';
      if (!el.nextElementSibling || !el.nextElementSibling.classList.contains('pdp-promo-note')) { var n2 = document.createElement('div'); n2.className = 'pdp-promo-note'; n2.innerHTML = '🎄 <b>Christmas &amp; New Year offer:</b> you save ' + money(p - sale(p)) + ' &middot; ends 20 Feb 2027'; el.parentNode.insertBefore(n2, el.nextSibling); }
    });
    var qv = root.querySelector && root.querySelector('#qv-price');
    if (qv && !qv.querySelector('.promo-was')) { var qt = qv.textContent.trim(), qp = parsePrice(qt); if (!isNaN(qp)) qv.innerHTML = '<s class="promo-was" data-was="' + qt + '">' + qt + '</s><span class="promo-now">' + fmtLike(qt, sale(qp)) + '</span>'; }
  }

  /* Edit the existing text node, so the once-a-second tick never counts as "new content" for the price observer below. */
  function put(e, t) { var c = e.firstChild; if (c && c.nodeType === 3 && !c.nextSibling) { if (c.nodeValue !== t) c.nodeValue = t; } else e.textContent = t; }

  function countdown() {
    var ms = END - Date.now(); if (ms <= 0) { teardown(); return; }
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    var txt = d + 'd ' + String(h).padStart(2, '0') + 'h ' + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's';
    [].forEach.call(document.querySelectorAll('.ps-count'), function (e) { put(e, txt); });
    [].forEach.call(document.querySelectorAll('[data-cd]'), function (e) { var k = e.getAttribute('data-cd'); put(e, k === 'd' ? String(d) : k === 'h' ? String(h).padStart(2, '0') : k === 'm' ? String(m).padStart(2, '0') : String(s).padStart(2, '0')); });
  }

  function snow() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var box = document.createElement('div'); box.id = 'promo-snow'; box.setAttribute('aria-hidden', 'true');
    var count = window.innerWidth < 600 ? 8 : 18, i, f;
    for (i = 0; i < count; i++) {
      f = document.createElement('i');
      f.style.left = (Math.random() * 100).toFixed(1) + '%'; f.style.width = f.style.height = (9 + Math.random() * 12).toFixed(0) + 'px';
      f.style.animationDuration = (9 + Math.random() * 12).toFixed(1) + 's'; f.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's';
      f.style.setProperty('--dx', (Math.random() * 80 - 40).toFixed(0) + 'px'); f.style.opacity = (0.35 + Math.random() * 0.55).toFixed(2);
      box.appendChild(f);
    }
    document.body.appendChild(box);
  }

  function floatSeal() {
    if (document.getElementById('promo-float') || /^\/(checkout|admin|whiskey-sale)\//.test(location.pathname)) return;
    try { if (sessionStorage.getItem('px_float_x') === '1') return; } catch (e) {}
    var w = document.createElement('div'); w.id = 'promo-float';
    w.innerHTML = '<a class="promo-seal" href="/whiskey-sale/">' + seal() + '</a><button class="pf-x" type="button" aria-label="Hide sale badge">×</button>';
    w.querySelector('.pf-x').addEventListener('click', function () { w.remove(); try { sessionStorage.setItem('px_float_x', '1'); } catch (e) {} });
    document.body.appendChild(w);
  }

  function heroSeal() {
    var hero = document.querySelector('.hero-slider, .hero, #hero, .hero-section'); if (!hero || hero.querySelector('.promo-seal-hero')) return;
    var a = document.createElement('a'); a.className = 'promo-seal promo-seal-hero'; a.href = '/whiskey-sale/'; a.innerHTML = seal();
    hero.appendChild(a);
  }

  function stripSparkle() {
    var s = document.getElementById('promo-strip'); if (!s || s.querySelector('.ps-tw')) return;
    ['a', 'b', 'c', 'd'].forEach(function (k) { var t = document.createElement('span'); t.className = 'ps-tw ' + k; t.textContent = '✦'; t.setAttribute('aria-hidden', 'true'); s.appendChild(t); });
  }

  /* ---- cart drawer: add the offer as a separate discount line ---- */
  function wrapCart() {
    var orig = window.updateCartUI; if (typeof orig !== 'function' || orig.__px) return;
    var w = function () {
      var r = orig.apply(this, arguments);
      try {
        if (!active() || typeof getSubtotal !== 'function') return r;
        var sub = getSubtotal(), ft = document.querySelector('#cart-foot .cart-ft'); if (!ft) return r;
        var promo = CW_PROMO.amount(sub), row = ft.querySelector('.promo-row');
        if (promo <= 0) { if (row) row.remove(); return r; }
        if (!row) { row = document.createElement('div'); row.className = 'cart-row promo-row'; var base = ft.querySelector('.cart-row'); if (base && base.parentNode) base.parentNode.insertBefore(row, base.nextSibling); else ft.insertBefore(row, ft.firstChild); }
        row.innerHTML = '<span>🎄 Christmas &amp; New Year offer (15% off)</span><span>−' + money(promo) + '</span>';
        var tot = document.getElementById('cart-total-disp'); if (tot) tot.textContent = money(sub - promo);
      } catch (e) {}
      return r;
    };
    w.__px = true; window.updateCartUI = w;
  }

  function hasElement(r) { for (var i = 0; i < r.addedNodes.length; i++) if (r.addedNodes[i].nodeType === 1) return true; return false; }
  /* Decorations wait until the page itself has finished loading, so they never delay the bottles or the prices. */
  function afterLoad(fn) {
    var go = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(fn, { timeout: 2500 }); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }

  function init() {
    if (!active()) { teardown(); return; }
    [].forEach.call(document.querySelectorAll('.promo-seal-static'), function (el) { el.innerHTML = seal(); }); decorate(document); countdown(); wrapCart(); afterLoad(function () { if (!active()) return; document.documentElement.classList.add('px-on'); stripSparkle(); heroSeal(); floatSeal(); snow(); });
    try { if (typeof updateCartUI === 'function') updateCartUI(); } catch (e) {}
    var pending = false, mo = new MutationObserver(function (recs) { if (pending || !recs.some(hasElement)) return; pending = true; requestAnimationFrame(function () { pending = false; decorate(document); }); });
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(countdown, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
