var currentPayMethod = "crypto";
/* ═══════════════════════════════════════════════════════
   CASKWORTH — app.js
   Products, Cart, QR Codes, UI, Checkout
   ═══════════════════════════════════════════════════════ */
'use strict';

var ASSET_V = '20260811';

var CATALOG_V = '20261224a';
var _catalogCbs = null;
// loads the product catalogue on demand (cart add / quick view on pages that do not ship it up front)
function loadCatalog(cb){
  if(typeof PRODUCTS!=='undefined'){if(cb)cb();return;}
  if(cb)(_catalogCbs=_catalogCbs||[]).push(cb);
  if(document.getElementById('cw-catalog'))return;
  var s=document.createElement('script');s.id='cw-catalog';s.src='/assets/js/catalog.js?v='+CATALOG_V;
  s.onload=function(){var q=_catalogCbs||[];_catalogCbs=null;q.forEach(function(f){f();});};
  s.onerror=function(){var el=document.getElementById('cw-catalog');if(el)el.remove();_catalogCbs=null;showToast('Could not load product data. Please check your connection and try again.');};
  document.head.appendChild(s);
}

const FEATURED_IDS = ['p901','p906','p912','p1001','p924','p1019','p1028','p1029'];
const MIN_ORDER = 249.99;

const CRYPTO_DISCOUNT = 0.10;  // 10% off all crypto payments

function getDiscountedTotal(){
  var sub = getSubtotal();
  var discount = Math.round(sub * CRYPTO_DISCOUNT * 100) / 100;
  return { sub: sub, discount: discount, total: sub - discount };
}

function updateCryptoDiscount(){
  var isCrypto = (currentPayMethod === 'crypto');
  var discRow  = document.getElementById('ob-disc-row');
  var discAmt  = document.getElementById('ob-disc-amt');
  var totalEl  = document.getElementById('ob-total-val');
  var subEl    = document.getElementById('ob-sub');
  var dt = getDiscountedTotal();
  if(subEl)    subEl.textContent   = '$' + dt.sub.toFixed(2);
  if(discRow)  discRow.style.display = isCrypto ? 'flex' : 'none';
  if(discAmt)  discAmt.textContent   = '-$' + dt.discount.toFixed(2);
  if(totalEl)  totalEl.textContent = '$' + (isCrypto ? dt.total : dt.sub).toFixed(2);
  if(typeof updateMinOrderProgress==='function') updateMinOrderProgress();
}
function updateOrderSummaryDisplay(method){
  if(method) currentPayMethod = method;
  updateCryptoDiscount();
}

const WALLETS = [
  {id:'usdt-eth',label:'USDT (ETH)',icon:'₮',addr:'0x2629c24d3720E5A24adBe7Bde4677334B559C36D',network:'ERC-20'},
  {id:'usdt-trx',label:'USDT (TRX)',icon:'₮',addr:'TVQGzSJKcHXTwX6Fn8CPb6A5PmAkoCFZRh',network:'TRC-20'},
  {id:'btc',label:'Bitcoin',icon:'₿',addr:'bc1qdhgnlpctw37vg825eejkknurpm23a5lsthfdhg',network:'BTC'},
  {id:'eth',label:'Ethereum',icon:'Ξ',addr:'0x2629c24d3720E5A24adBe7Bde4677334B559C36D',network:'ERC-20'},
  {id:'sol',label:'Solana',icon:'◎',addr:'GdNUybxyu8cBY7snHAZsdopH6WKdHBVXo5d79mR9PhJ',network:'SOL'},
  {id:'xrp',label:'XRP',icon:'✕',addr:'rBiWxdA3a27BXYC9ZwQRTyFdXNWaEjLfBr',network:'XRP'},
  {id:'bnb',label:'BNB',icon:'⬡',addr:'0x2629c24d3720E5A24adBe7Bde4677334B559C36D',network:'BEP-20'},
];

var cart = [];
function loadCart(){try{cart=JSON.parse(localStorage.getItem('cw_cart'))||[];}catch(e){cart=[];}}
function saveCart(){try{localStorage.setItem('cw_cart',JSON.stringify(cart));}catch(e){}}
function getSubtotal(){return cart.reduce((s,i)=>s+i.price*i.qty,0);}
function _findProduct(id){
  var _all = [].concat(
    (typeof PRODUCTS!=='undefined'?PRODUCTS:[]),
    (typeof NEW_PRODUCTS!=='undefined'?NEW_PRODUCTS:[]),
    (typeof ULTRA_PRODUCTS!=='undefined'?ULTRA_PRODUCTS:[]),
    (typeof MORE_PRODUCTS!=='undefined'?MORE_PRODUCTS:[])
  );
  return _all.find(function(x){return x.id===id||x.id==id;});
}
function addToCart(id,qty){
  if(typeof PRODUCTS==='undefined'){loadCatalog(function(){addToCart(id,qty);});return;}
  qty=qty||1;
  const p=_findProduct(id);
  if(!p)return;
  const ex=cart.find(x=>x.id===id);
  if(ex){ex.qty+=qty;}else{cart.push({id:p.id,name:p.name,price:p.price,qty,img:p.img,cat:p.cat});}
  saveCart();updateCartUI();
  showToast('✓ '+p.name.substring(0,30)+' added to cart');
  openCart();
}
function openCart(){
  var ov=document.getElementById('cart-overlay');
  var dr=document.getElementById('cart-drawer');
  if(ov&&!ov.classList.contains('open'))ov.classList.add('open');
  if(dr&&!dr.classList.contains('open'))dr.classList.add('open');
  if(typeof renderCartItems==='function')renderCartItems();
}
function cartQty(id,d){
  const item=cart.find(x=>x.id===id||String(x.id)===String(id));
  if(!item)return;
  item.qty+=d;
  if(item.qty<=0)cart=cart.filter(x=>x.id!==id&&String(x.id)!==String(id));
  saveCart();updateCartUI();renderCartItems();
}
function cartRemove(id){cart=cart.filter(x=>x.id!==id&&String(x.id)!==String(id));saveCart();updateCartUI();renderCartItems();}
function updateCartUI(){
  const total=cart.reduce((s,i)=>s+i.qty,0);
  document.querySelectorAll('.cart-count').forEach(el=>{el.textContent=total;el.style.display=total>0?'flex':'none';});
}

/* Slugs that have a real static product page. Products not listed here
   open the quick-view modal instead of linking to a 404. */
const CW_VALID_PDP = new Set(["a-de-fussigny-xo-cognac","aberfeldy-12-year","aberfeldy-16-year","aberlour-12-year-double-cask","aberlour-16-year-double-cask","aberlour-18-year","aberlour-abunadh-cask-strength","alberta-premium-20-year","alberta-premium-dark-horse","alberta-premium-cask-strength-rye","ancnoc-12-year","ancnoc-18-year","angels-envy-cask-strength-port-finish","angels-envy-finished-in-tawny-port-barrels","angels-envy-kentucky-straight-bourbon","angels-envy-rye-whiskey","ardbeg-25-year-timeless","argonaut-fat-thumb-california-brandy","around-the-world-whisky-experience","auchentoshan-american-oak","auchentoshan-three-wood","balvenie-21-year-portwood","balvenie-30-year","balvenie-50-year","barsol-quebranta-pisco","basil-haydens-10-year","basil-haydens-dark-rye","basil-haydens-kentucky-straight-bourbon","basil-haydens-toast","benriach-50-year","benromach-10-year","benromach-15-year","bisquit-dubouche-caractere","bisquit-dubouche-extra","bisquit-dubouche-vs","bisquit-dubouche-vsop","bisquit-dubouche-xo","blantons-gold-edition","blantons-original-single-barrel","blantons-straight-from-the-barrel","bowmore-25-year","bowmore-50-year","brora-40-year-annual-release","buffalo-trace-bourbon","bulleit-bourbon","bulleit-rye","busnel-vsop-calvados","camus-cuvee-5150-grande-champagne","camus-extra-elegance","camus-vs-elegance","camus-vsop-elegance","camus-xo-borderies","camus-xo-elegance","canadian-club-100-rye-aged-8-year","canadian-club-30-year","canadian-club-40-year","canadian-club-chronicles-issue-no5","capel-premium-pisco","cardenal-mendoza-brandy","chateau-de-laubade-1988-vintage-armagnac","chateau-de-laubade-vsop-armagnac","chateau-de-laubade-xo-armagnac","chateau-du-breuil-xo-calvados","chivas-brothers-blend","chivas-regal-12-year","chivas-regal-18-year-gold-signature","chivas-regal-18-year-ultimate-cask-collection","chivas-regal-25-year","chivas-regal-extra-13-year-american-rye-cask","chivas-regal-extra-13-year-oloroso-cask","chivas-regal-extra-13-year-rum-cask","chivas-regal-extra-13-year-sherry-cask","chivas-regal-icon","chivas-regal-mizunara","chivas-regal-ultis","chivas-regal-xv-15-year","christian-brothers-vs-brandy","christian-drouin-calvados-vsop","clear-creek-apple-brandy","collingwood-21-year-rare-limited","compass-box-asyla-blended-scotch","compass-box-no-name-no3","compass-box-orchard-house","compass-box-the-peat-monster","courvoisier-12-year","courvoisier-21-year","courvoisier-lesprit","courvoisier-rose","courvoisier-succession-js","courvoisier-vs","courvoisier-vsop","courvoisier-xo","crown-royal-18-year-extra-rare","crown-royal-black","crown-royal-deluxe","crown-royal-extra-rare-xr-limited","crown-royal-noble-collection-winter-wheat","crown-royal-xo","d-usse-cabaret-edition","d-usse-limited-edition-750ml","dalmore-25-year","dalmore-trinitas-64-year","dalmore-17-year-luminary-no-3","delamain-pale-dry-xo","delord-15-year-armagnac","delord-25-year-armagnac","dewars-12-year","dewars-15-year","dewars-18-year","dewars-25-year","dewars-caribbean-smooth-8-year","dewars-double-double-21-year","dewars-double-double-27-year","dewars-double-double-32-year","dewars-ilegal-smooth-mezcal-cask","dewars-scratched-cask-8-year","dewars-white-label","ej-vs-brandy","ej-vsop-brandy","eh-taylor-small-batch-bib","eagle-rare-10-year","elijah-craig-18-year-single-barrel","elijah-craig-barrel-proof-bourbon","elijah-craig-small-batch-bourbon","elijah-craig-toasted-barrel","evan-williams-black-label","evan-williams-single-barrel-vintage","famous-grouse-smoky-black","forty-creek-confederation-oak-reserve","forty-creek-double-barrel-reserve","forty-creek-heart-of-gold","forty-creek-rye-whisky-masters-cut","four-roses-limited-edition-small-batch","four-roses-small-batch","frapin-1270","frapin-chateau-fontpinot-xo","george-dickel-17-year-reserve","george-t-stagg-2007-vintage-release","george-t-stagg-barrel-proof","glendronach-12-year-original","glendronach-15-year-revival","glendronach-18-year-allardice","glendronach-21-year-parliament","glenfarclas-10-year","glenfarclas-15-year","glenfarclas-21-year","glenfiddich-12-year","glenfiddich-18-year","glenfiddich-1937-rare-collection","glenfiddich-26-year-excellence","glenfiddich-30-year","glenfiddich-40-year","glenfiddich-50-year","glenlivet-21-year-archive","glenlivet-50-year","glenmorangie-18-year-extremely-rare","glenmorangie-a-tale-of-cake","glenmorangie-nectar-dor-12-year","glenmorangie-original-10-year","glenmorangie-quinta-ruban-14-year","glenmorangie-signet","glen-breton-rare-14-year","grants-triple-wood","green-spot-chateau-leoville-barton","green-spot-single-pot-still","hakushu-12-year","hakushu-18-year","hennessy-black","hennessy-classivm","hennessy-ellipse","hennessy-master-blenders-selection-no5","hennessy-paradis","hennessy-paradis-imperial","hennessy-pure-white","hennessy-richard-hennessy","hennessy-vs","hennessy-vsop-privilege","hennessy-vsop-privilege-limited-edition","hennessy-xo","hennessy-xo-limited-edition-by-marc-newson","hennessy-xo-limited-edition-by-ridley-scott","hibiki-21-year","hibiki-30-year","hibiki-35-year","hibiki-harmony","highland-park-25-year","highland-park-50-year","highwood-ninety-20-year","hine-antique-xo-premier-cru","hine-h-by-hine-vsop","hine-rare-vsop","hine-triomphe-grande-champagne","jp-wisers-18-year-dissertation","jp-wisers-35-year","jack-daniels-10-year","jack-daniels-gentleman-jack","jack-daniels-old-no-7","jack-daniels-sinatra-select","jack-daniels-single-barrel","jack-daniels-tennessee-apple","jack-daniels-tennessee-fire","jack-daniels-tennessee-honey","jacopo-poli-sarpa-di-poli","jameson-black-barrel","jameson-original","janneau-vsop-grand-armagnac","janneau-xo-grand-armagnac","japanese-whisky-trio","jim-beam-black-extra-aged","jim-beam-bonded-4-year","jim-beam-double-oak","jim-beam-original-white-label","johnnie-walker-aged-18-year","johnnie-walker-black-label-12-year","johnnie-walker-blenders-batch-red-rye-finish","johnnie-walker-blue-label","johnnie-walker-blue-label-elusive-ports","johnnie-walker-blue-label-ghost-rare-port-dundas","johnnie-walker-blue-label-xordinaire","johnnie-walker-blue-label-year-of-the-dragon-2024","johnnie-walker-double-black","johnnie-walker-gold-label-reserve","johnnie-walker-green-label-15-year","johnnie-walker-king-george-v","johnnie-walker-platinum-label-18-year","johnnie-walker-red-label","johnnie-walker-swing","johnnie-walker-the-john-walker","johnnie-walker-xr-21-year","kwv-10-year-brandy","kwv-15-year-brandy","karuizawa-1960-single-cask","karuizawa-1964-48-year-old-cask-3603","karuizawa-1967-single-cask","karuizawa-1984-single-cask","kelt-tour-du-monde-xo","kentucky-owl-the-wiseman","klipdrift-premium-brandy","knappogue-castle-1951-vintage","knappogue-castle-21-year-twin-wood","knob-creek-9-year","lagavulin-16-year","lairds-applejack-brandy","laphroaig-10-year","larceny-barrel-proof-bourbon","larceny-small-batch-bourbon","louis-royer-xo-cognac","macallan-12-double-cask","macallan-12-sherry-oak","macallan-18-double-cask","macallan-1926-fine-rare-60-year","macallan-25-year-sherry-oak","macallan-30-year-double-cask","macallan-40-year-red-collection","macallan-50-year-red-collection","macallan-discovery-set","macallan-the-reach-81-year","makers-mark-46","makers-mark-cask-strength","makers-mark-cellar-aged","makers-mark-original","makers-mark-rc6-limited-release","martell-assemblage-mathieu-gregoire","martell-chanteloup-perspective","martell-single-cru-petite-champagne","martell-cordon-bleu","martell-cordon-bleu-extra","martell-creation-grand-extra","martell-vs-single-distillery","martell-vsop-aged-in-red-barrels","martell-xo","michters-10-year-bourbon","michters-20-year-bourbon","michters-25-year-rye","michters-25-year-bourbon","michters-celebration-sour-mash","michters-us1-bourbon","michters-us1-rye","midleton-silent-distillery-chapter-one","midleton-very-rare-2014","midleton-very-rare-2024","midleton-very-rare-silent-distillery-chapter-four","miguel-torres-gran-reserva-brandy","monkey-shoulder-blended-malt","nardini-grappa-riserva","nikka-from-the-barrel","nikka-single-malt-yoichi-20-year","nikka-yoichi-1987-single-cask","nonino-grappa-monovitigno","oban-14-year","oban-18-year","oban-21-year","oban-little-bay","old-fitzgerald-19-year-bottled-in-bond","very-xtra-old-fitzgerald-10-year","old-forester-birthday-bourbon-2024","oude-meester-brandy","pappy-van-winkle-15-year","pappy-van-winkle-20-year-family-reserve","pappy-van-winkle-23-year-family-reserve","parkers-heritage-27-year","parkers-heritage-promise-of-hope","paul-masson-grande-amber-vs-brandy","pierre-ferrand-10-generations","pike-creek-21-year-double-barrel","pisco-porton-mosto-verde","port-ellen-32-year-12th-release","port-ellen-37-year-16th-release","powers-johns-lane-12-year","redbreast-12-year","redbreast-21-year","redbreast-27-year-cask-strength","redbreast-32-year-dream-cask","remy-martin-1738-accord-royal","remy-martin-300-years-anniversary","remy-martin-centaure-de-diamant","remy-martin-club","remy-martin-coeur-de-cognac","remy-martin-louis-xiii","remy-martin-louis-xiii-black-pearl","remy-martin-louis-xiii-rare-cask","remy-martin-tercet","remy-martin-vsop","remy-martin-xo-excellence","remy-martin-xo-limited-edition","rittenhouse-rye-bib","royal-salute-21-year","royal-salute-25-year","sazerac-18-year-rye","singleton-12-year","singleton-15-year","singleton-18-year","springbank-21-year","springbank-50-year","stock-84-vsop-brandy","suntory-toki","yamazaki-1984-25th-anniversary","talisker-10-year","talisker-18-year","talisker-25-year","talisker-30-year","talisker-storm","tariquet-vsop-armagnac","tariquet-xo-armagnac","the-allocated-rarities-trio","the-american-rye-masters-set","the-bourbon-collectors-vault","the-bourbon-foundations-set","the-buffalo-trace-antique-collection","the-collectors-ultimate-cellar","the-glenfiddich-century-vault","glenfiddich-janet-sheed-roberts-reserve","the-irish-whiskey-trio","the-islay-smoke-collection","the-japanese-century-collection","the-japanese-whisky-journey","the-legendary-islay-vault","the-macallan-pinnacle-collection","the-macallan-sherry-cask-journey","the-pappy-van-winkle-experience","the-rare-japanese-masters-set","the-scotch-explorer-set","the-speyside-masters-collection","the-worlds-finest-whisky-box","tomatin-12-year","tomatin-18-year","torres-10-year-brandy","torres-15-year-brandy","torres-20-year-brandy","weller-full-proof-bourbon","whistlepig-10-year","whistlepig-15-year-vermont-estate-oak","whistlepig-18-year-double-malt-rye","whistlepig-boss-hog-v-spirit-of-mauve","whistlepig-farmstock-rye-crop-no003","whistlepig-the-boss-hog-ix","whistlepig-the-boss-hog-magellans-atlantic","wild-turkey-101","wild-turkey-rare-breed","william-larue-weller-barrel-proof","woodford-reserve-distillers-select","woodford-reserve-double-oaked","woodford-reserve-gift-set-with-glasses","yamazaki-12-year","yamazaki-18-year","yamazaki-25-year","yamazaki-35-year","yamazaki-50-year","yamazaki-55-year-2021-release","canadian-club-classic-12-year-limited-edition","courvoisier-l-essence","crown-royal-noble-collection-cornerstone-blend","d-usse-vsop-cognac","d-usse-xo-cognac","crown-royal-cask-no-16","martell-l-or-de-jean-martell","shelter-point-single-malt-10-year-cask-strength","ballantines-scotch-whisky","cutty-sark-scotch-whisky","jb-rare-scotch-whisky","black-and-white-scotch-whisky","white-horse-scotch-whisky","teachers-highland-cream-scotch","whyte-and-mackay-scotch-whisky","glen-grant-single-malt-scotch","glenrothes-single-malt-scotch","cragganmore-single-malt-scotch","cardhu-single-malt-scotch","knockando-single-malt-scotch","bruichladdich-single-malt-scotch","bunnahabhain-single-malt-scotch","kilchoman-single-malt-scotch","deanston-single-malt-scotch","tobermory-single-malt-scotch","old-pulteney-single-malt-scotch","wolfburn-single-malt-scotch","arran-single-malt-scotch","jura-single-malt-scotch","tullibardine-single-malt-scotch","loch-lomond-single-malt-scotch","glengoyne-single-malt-scotch","tamdhu-single-malt-scotch","glenallachie-12-year","tomintoul-10-year","speyburn-10-year","craigellachie-13-year","balblair-12-year","clynelish-14-year","dalwhinnie-15-year","edradour-10-year","glen-scotia-double-cask","glenkinchie-12-year","mortlach-12-year-wee-witchie","royal-brackla-12-year","glen-moray-classic","the-famous-grouse","naked-malt","buchanans-deluxe-12-year","wemyss-spice-king-8-year","grants-ale-cask-finish","the-sassenach-blended-scotch","benriach-10-year","balvenie-25-year-old","glenfarclas-40-year-old","glendronach-grandeur-25-year-old-batch-8","rosebank-special-release-21-year-old","willett-bourbon","high-west-bourbon","bookers-bourbon","bakers-bourbon","wilderness-trail-bourbon","widow-jane-bourbon","belle-meade-bourbon","rebel-yell-bourbon","1792-bourbon","old-grand-dad-bourbon","ancient-age-bourbon","very-old-barton-bourbon","ezra-brooks-bourbon","redemption-bourbon","bardstown-bourbon-company","new-riff-bourbon","old-elk-bourbon","smooth-ambler-bourbon","garrison-brothers-bourbon","balcones-whiskey","henry-mckenna-bourbon","yellowstone-bourbon","starlight-distillery-bourbon","rabbit-hole-dareringer","wyoming-whiskey-small-batch","barrell-bourbon","stellum-bourbon","bardstown-bourbon-co-origin-series","nulu-bourbon","blade-and-bow-bourbon","calumet-farm-12-year","frey-ranch-bourbon","old-forester-1920-prohibition-style","heaven-hill-bottled-in-bond-7-year","penelope-bourbon-toasted-series","bib-and-tucker-6-year","wathens-single-barrel","green-river-bourbon","horse-soldier-bourbon","george-remus-bourbon","kentucky-owl-batch-8","black-maple-hill-16-year-old-premium-small-batch","rabbit-hole-founders-collection-nevallier-16-year","jeffersons-presidential-select-17-year","blue-run-single-barrel-cask-strength-135-year","ah-hirsch-reserve-bourbon","willett-family-estate-single-barrel","elmer-t-lee-bourbon","rock-hill-farms-bourbon","weller-12-year-bourbon","weller-antique-107","eh-taylor-single-barrel-bourbon","orphan-barrel-whiskey","old-carter-whiskey","four-roses-limited-edition-single-barrel","very-olde-st-nick-15-year-ancient-cask","bookers-annual-batch-2026-01","old-rip-van-winkle-10-year","jeffersons-ocean-aged-at-sea","michters-bombergers-declaration","rare-character-obliteration-14-year-bourbon","boone-county-1833-12-year-single-barrel-bourbon","rabbit-hole-founders-collection-mizunara-cask-strength","kentucky-owl-batch-7-straight-bourbon","black-maple-hill-premium-small-batch","old-overholt-rye-whiskey","high-west-double-rye","templeton-rye-whiskey","redemption-rye-whiskey","dads-hat-rye-whiskey","james-e-pepper-rye-whiskey","woodford-reserve-rye","pikesville-rye-whiskey","jack-daniels-rye-whiskey","wild-turkey-rye-101","russells-reserve-rye-whiskey","knob-creek-rye-whiskey","sagamore-spirit-straight-rye","rabbit-hole-boxergrail","catoctin-creek-roundstone-rye","old-forester-rye","peerless-straight-rye","few-rye-whiskey","journeyman-ravenswood-rye","old-carter-straight-rye","kentucky-owl-rye-batch-1","kentucky-owl-mardi-gras-xo-cask-rye","thomas-h-handy-sazerac-rye","chicken-cock-cotton-club-20-year-rye","tesseron-cognac","leopold-gourmel-cognac","ragnaud-sabourin-cognac","otard-cognac","godet-cognac","meukow-cognac","lheraud-cognac","dupuy-cognac","gautier-cognac","abk6-cognac","normandin-mercier-cognac","vallein-tercinier-cognac","larsen-vsop","prunier-vsop-grande-champagne","croizet-vsop","merlet-vsop","ae-dor-vsop-fine-champagne","renault-vsop-carte-noire","bache-gabrielsen-vsop-pure-and-rustic","grosperrin-18-year-old","hardy-noces-dor-sublime-50-year-old","jcb-xo-grande-champagne-cognac","scotch-malt-whisky-society-cognac-nectar-celeste","francois-voyer-hors-dage-grande-champagne-cognac","l-de-salignac-fine-champagne-extra-cognac-50-year-old","lot-no-40-canadian-whisky","gooderham-and-worts-canadian-whisky","caribou-crossing-canadian-whisky","pendleton-canadian-whisky","canadian-mist-whisky","black-velvet-canadian-whisky","seagrams-vo-canadian-whisky","gibsons-finest-canadian-whisky","two-brewers-whisky","jp-wisers-legacy-canadian-whisky","wayne-gretzky-no99-red-cask","mastersons-10-year-straight-rye","dillons-small-batch-rye","eau-claire-distillery-ruperts-whisky","jp-wisers-deluxe","okanagan-spirits-laird-of-fintry","rare-hare-lucky-bastard-30-year-canadian-whiskey","barrell-craft-spirits-seagrass-gold-label-20-year-old-canadian-rye","chicken-cock-cotton-club-20-year-old-canadian-rye-whiskey","found-north-peregrine-first-flight-21-year-old-cask-strength","orphan-barrel-entrapment-25-year-old-canadian-whisky","korbel-brandy","presidente-brandy","metaxa-brandy","asbach-brandy","boulard-calvados","marquis-de-montesquiou-armagnac","baron-de-sigognac-armagnac","larressingle-armagnac","germain-robin-brandy","coeur-de-lion-calvados","gran-duque-de-alba-brandy","lepanto-brandy","fundador-brandy","carlos-i-brandy-de-jerez","darroze-bas-armagnac","domaine-boingneres-armagnac","roger-groult-calvados","domfront-calvados","copper-and-kings-american-craft-brandy","st-george-spirits-pear-brandy","ararat-erebuni-30-year-old-armenian-brandy","bhakta-1962-single-vintage-armagnac","baron-de-lustrac-bas-armagnac-40-year-old","lencantada-1973-brut-de-fut-bas-armagnac","chateau-de-lacaze-1982-hallmark-collection-bas-armagnac","chichibu-whisky","mars-shinshu-whisky","miyagikyo-whisky","fuji-whisky","akashi-whisky","kurayoshi-whisky","togouchi-whisky","iwai-tradition-whisky","ohishi-whisky","nikka-coffey-whisky","kaiyo-mizunara-oak","nikka-taketsuru-pure-malt","tenjaku-pure-malt","kamiki-original","hatozaki-small-batch","sekk-sato-shiki-single-grain","yamato-takeda-shingen-edition","mars-the-lucky-cat-blended","mars-komagatake-27-year-old-single-malt","mars-komagatake-single-cask-vintage","ichiros-malt-hanyu-2000-final-vintage-15-year","kigai-japanese-whisky-7-year","nagahama-tokyo-2020-whisky","tullamore-dew-irish-whiskey","teeling-irish-whiskey","writers-tears-irish-whiskey","yellow-spot-irish-whiskey","method-and-madness-irish-whiskey","slane-irish-whiskey","connemara-peated-irish-whiskey","kilbeggan-irish-whiskey","the-sexton-irish-whiskey","roe-and-co-irish-whiskey","waterford-irish-whisky","egans-vintage-grain","west-cork-bourbon-cask","dingle-single-malt","glendalough-double-barrel","proper-no-twelve","kinahans-10-year","the-busker-single-malt","powers-gold-label","old-comber-30-year-old-pure-pot-still","coleraine-1959-34-year-old-very-rare","the-craft-irish-whiskey-co-the-taoscan-15-year","lockes-8-year-old-single-malt","glenlivet-12-year","four-roses-bourbon","penelope-four-grain","crown-royal-regal-apple","crown-royal-chocolate","weller-special-reserve","macallan-15-year-double-cask","crown-royal-marquis","old-fitzgerald-7-year-bottled-in-bond","seagrams-7-crown","four-roses-single-barrel","sazerac-rye","weller-single-barrel","weller-cypb","eagle-rare-12-year","traveller-whiskey","glenfiddich-15-year-solera","glenlivet-18-year","crown-royal-blackberry","brothers-bond-bourbon","jameson-triple-triple","glenfiddich-14-year-bourbon-barrel","crown-royal-peach","indri-trini","martell-blue-swift","glenlivet-15-year-french-oak","stagg-kentucky-straight-bourbon","dalmore-12-year","buchanans-18-year","old-grand-dad-114","tx-blended-whiskey","jack-daniels-blackberry","bird-dog-blackberry-whiskey","skrewball-peanut-butter-whiskey","alberta-premium-rye","knob-creek-12-year","buchanans-pineapple","old-forester-1910-old-fine-whisky","frank-august-small-batch","benchmark-small-batch","jack-daniels-single-barrel-barrel-proof","jack-daniels-winter-jack","glenlivet-14-year-cognac-cask","crown-royal-reserve-12-year","crown-royal-vanilla","bowmore-12-year","crown-royal-salted-caramel","woodinville-straight-bourbon","evan-williams-bottled-in-bond","branson-vsop","glenlivet-caribbean-reserve","glenlivet-founders-reserve","glenfiddich-21-year-gran-reserva","bearface-triple-oak-7-year","jameson-orange","st-remy-vsop","ardbeg-10-year","ardbeg-uigeadail","dimple-pinch-15-year","blood-oath-pact-no-12","smoke-wagon-uncut-unfiltered","uncle-nearest-1884-small-batch","redwood-empire-pipe-dream","chicken-cock-kentucky-straight-bourbon","tincup-american-whiskey","westward-american-single-malt","highland-park-12-year","macallan-rare-cask","balvenie-14-year-caribbean-cask","signal-hill-whisky","buchanans-master","four-roses-small-batch-select","jack-daniels-12-year","little-book-the-infinite-edition-iii","pinhook-bourbon-war-9-year","old-overholt-straight-rye","laphroaig-quarter-cask","macallan-18-year-sherry-oak","elijah-craig-15-year-single-barrel","angels-envy-triple-oak","joseph-magnus-cigar-blend","breckenridge-bourbon","jack-daniels-bonded","jim-beam-apple","jim-beam-honey","jim-beam-vanilla","mellow-corn","whistlepig-piggyback-6-year-rye","reifel-rye","balvenie-12-year-doublewood","octomore-171","redbreast-15-year","dalmore-15-year","dalmore-cigar-malt-reserve","springbank-10-year","amrut-fusion","bowmore-18-year","ardbeg-corryvreckan","red-spot-15-year","colonel-eh-taylor-straight-rye","knob-creek-18-year","knob-creek-smoked-maple","lagavulin-8-year","highland-park-18-year","caol-ila-12-year","blue-spot-7-year-cask-strength","springbank-15-year","glenfiddich-16-year-aston-martin","old-parr-12-year","old-parr-18-year","old-fitzgerald-10-year-bottled-in-bond","old-forester-statesman","legent","knob-creek-single-barrel-reserve","crown-royal-northern-harvest-rye","bowmore-15-year","port-charlotte-10-year","crown-royal-single-malt","canadian-club-1858-original","glenfarclas-25-year","peerless-double-oak-bourbon","dalmore-18-year","glenallachie-15-year","michters-10-year-rye","old-forester-1897-bottled-in-bond","old-forester-100-proof-signature","michters-us1-sour-mash","high-west-a-midwinter-nights-dram","jameson-18-year","glen-breton-rare-10-year","ardbeg-wee-beastie","glenfarclas-12-year","old-forester-1870-original-batch","bulleit-10-year","noahs-mill","jack-daniels-bonded-triple-mash","pierre-ferrand-1840","forty-creek-barrel-select","macallan-harmony-collection-vibrant-oak","pendleton-midnight","blantons-black-edition","redbreast-18-year","pendleton-1910-rye-12-year","dalmore-14-year","pendleton-directors-reserve-20-year","blantons-green-label-special-reserve","king-of-kentucky-12-year-small-batch","eagle-rare-17-year","double-eagle-very-rare-20-year","jack-daniels-14-year","jack-daniels-coy-hill-2021","old-forester-birthday-bourbon-2025","van-winkle-special-reserve-12-year-lot-b","blood-oath-pact-no-7","bushmills-black-bush","bushmills-10-year-single-malt","bushmills-21-year-single-malt","bushmills-irish-whiskey"]);

/* A handful of product names don't reduce to their real slug via the general rule below \u2014
   the site's actual slugs were never generated by one single consistent algorithm, so these
   are pinned explicitly rather than chasing a "perfect" pattern that doesn't exist. */
var SLUG_OVERRIDES = {
  "D'USS\u00c9 Cabaret Edition": 'd-usse-cabaret-edition',
  "D'USS\u00c9 Limited Edition 750ml": 'd-usse-limited-edition-750ml',
  "D'USS\u00c9 V.S.O.P Cognac": 'd-usse-vsop-cognac',
  "D'USS\u00c9 XO Cognac": 'd-usse-xo-cognac',
  "Courvoisier L'Essence": 'courvoisier-l-essence',
  "Martell L'Or de Jean Martell": 'martell-l-or-de-jean-martell'
};
function makeProductSlug(name){
  if (SLUG_OVERRIDES[name]) return SLUG_OVERRIDES[name];
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'') /* \u00e9->e, \u00e8->e, \u00f4->o, etc. */
    .replace(/[''`'\u2019\u2018]/g,'')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g,'')
    .trim().replace(/\s+/g,'-')
    .replace(/-+/g,'-').slice(0,80)
    .replace(/-$/,'');
}
function renderProducts(list,containerId){
  const el=document.getElementById(containerId);
  if(!el)return;
  el.innerHTML=list.map(p=>{
    const badge=p.badge?'<span class="pc-badge badge-'+p.badge+'">'+(p.badge==='hot'?'Hot':p.badge==='new'?'New':p.badge==='rare'?'Rare':'')+('</span>'):'';
    const slug=String(p.id);
    const hasPdp=(typeof CW_VALID_PDP!=='undefined')&&CW_VALID_PDP.has(slug);
    const pdpUrl='/products/'+slug;
    const priceStr=p.price>=1000?'$'+Math.round(p.price).toLocaleString('en-US'):'$'+Number(p.price).toFixed(2);
    const cryptoPrice=Math.round(p.price*0.90*100)/100;
    const cryptoStr=cryptoPrice>=1000?'$'+Math.round(cryptoPrice).toLocaleString('en-US'):'$'+cryptoPrice.toFixed(2);
    const pid=String(p.id);
    return '<div class="pc" data-pid="'+pid+'">'
      +(hasPdp?'<a href="'+pdpUrl+'" class="pc-img-link">':'<div class="pc-img-link" role="button" tabindex="0" style="cursor:pointer" onclick="openQV(\''+pid+'\')">')
        +'<div class="pc-img-wrap">'+badge+'<img src="'+p.img+'?v='+ASSET_V+'" alt="'+p.name+' — Premium Whisky at Caskworth" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/images/placeholder.svg\'" width="220" height="280"></div>'
      +(hasPdp?'</a>':'</div>')
      +'<div class="pc-info">'
        +'<div class="pc-cat">'+p.cat+'</div>'
        +(hasPdp?'<a href="'+pdpUrl+'" class="pc-name-link"><div class="pc-name">'+p.name+'</div></a>':'<div class="pc-name-link" role="button" tabindex="0" style="cursor:pointer" onclick="openQV(\''+pid+'\')"><div class="pc-name">'+p.name+'</div></div>')
        +'<div class="pc-dist">'+p.dist+'</div>'
        +'<div class="pc-price">'+priceStr+'</div>'
        +'<div class="pc-crypto">&#127881; '+cryptoStr+' with crypto</div>'
        +'<div class="pc-btns">'
          +'<button class="pc-atc" type="button">Add to Cart</button>'
          +'<a href="'+pdpUrl+'" class="pc-view-btn" aria-label="Details — '+p.name+'">Details ↗</a>'
        +'</div>'
      +'</div></div>';
  }).join('');
  el.querySelectorAll('.pc-atc').forEach(function(btn){
    btn.addEventListener('click',function(e){
      e.preventDefault();
      e.stopPropagation();
      var card=btn.closest('[data-pid]');
      if(!card)return;
      var rawId=card.getAttribute('data-pid');
      var id=(/^\d+$/.test(rawId))?Number(rawId):rawId;
      addToCart(id,1);
    });
  });
}
function filterTab(tag,btn,cid,pool){
  document.querySelectorAll('.ftab').forEach(t=>t.classList.remove('active'));
  if(btn)btn.classList.add('active');
  renderProducts(tag==='all'?pool:pool.filter(p=>p.tag===tag),cid);
}

let modalQty=1,currentModal=null;
function openQV(id){
  if(typeof PRODUCTS==='undefined'){loadCatalog(function(){openQV(id);});return;}
  const p=_findProduct(id);
  if(!p)return;
  currentModal=p;modalQty=1;
  const ov=document.getElementById('qv-overlay');
  if(!ov)return;
  const img=document.getElementById('qv-img');
  if(img){img.src=p.img+'?v='+ASSET_V;img.alt=p.name;img.onerror=()=>img.src='/assets/images/products/p'+p.id+'.png';}
  const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
  const setI=(id,v)=>{const e=document.getElementById(id);if(e)e.innerHTML=v;};
  set('qv-cat',p.cat+(p.sub?' — '+p.sub:''));
  set('qv-name',p.name);
  set('qv-dist',p.dist+' · '+p.region);
  set('qv-abv',(p.abv?p.abv+'% ABV':'Strength varies by batch')+(p.age&&p.age!=='NAS'?' · '+p.age:''));
  set('qv-price','$'+p.price.toFixed(2));
  set('qv-desc',p.desc);
  setI('qv-notes',p.tasting.map(n=>`<span class="qv-chip">${n}</span>`).join(''));
  set('qv-qty-val',1);
  ov.classList.add('open');
  document.body.style.overflow='hidden';
}
function closeQV(){const ov=document.getElementById('qv-overlay');if(ov){ov.classList.remove('open');document.body.style.overflow='';}}
function qvQtyChange(d){modalQty=Math.max(1,modalQty+d);const e=document.getElementById('qv-qty-val');if(e)e.textContent=modalQty;}
function qvAddToCart(){if(currentModal){addToCart(currentModal.id,modalQty);closeQV();}}

/* ── Site search ─────────────────────────────────────────
   The panel markup is injected once at first use rather than duplicated into
   every page's HTML — this file is already loaded everywhere. */
function ensureSearchPanel(){
  if(document.getElementById('search-panel'))return;
  var ov=document.createElement('div');
  ov.id='search-overlay';
  ov.addEventListener('click',closeSearch);
  var panel=document.createElement('div');
  panel.id='search-panel';
  panel.innerHTML='<div class="search-panel-inner">'
    +'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>'
    +'<input type="search" id="search-input" placeholder="Search bourbon, Scotch, cognac, a distillery…" aria-label="Search products" autocomplete="off">'
    +'<button type="button" class="search-close" onclick="closeSearch()" aria-label="Close search">&times;</button>'
    +'</div><div class="search-hint">Press Enter to search the full catalogue</div>';
  document.body.appendChild(ov);
  document.body.appendChild(panel);
  var input=document.getElementById('search-input');
  input.addEventListener('keydown',function(e){
    if(e.key==='Enter')submitSearch();
    if(e.key==='Escape')closeSearch();
  });
}
function toggleSearch(){
  ensureSearchPanel();
  var ov=document.getElementById('search-overlay');
  var panel=document.getElementById('search-panel');
  var opening=!panel.classList.contains('open');
  ov.classList.toggle('open',opening);
  panel.classList.toggle('open',opening);
  if(opening){
    document.body.style.overflow='hidden';
    setTimeout(function(){document.getElementById('search-input').focus();},320);
  }else{
    document.body.style.overflow='';
  }
}
function closeSearch(){
  var ov=document.getElementById('search-overlay');
  var panel=document.getElementById('search-panel');
  if(ov)ov.classList.remove('open');
  if(panel)panel.classList.remove('open');
  document.body.style.overflow='';
}
function submitSearch(){
  var input=document.getElementById('search-input');
  var q=input?input.value.trim():'';
  if(!q){showToast('Type something to search for.');return;}
  window.location.href='/shop/?q='+encodeURIComponent(q);
}

function toggleCart(){
  document.getElementById('cart-overlay').classList.toggle('open');
  document.getElementById('cart-drawer').classList.toggle('open');
  renderCartItems();
}
function renderCartItems(){
  const body=document.getElementById('cart-body');
  const foot=document.getElementById('cart-foot');
  if(!body)return;
  if(cart.length===0){
    body.innerHTML=`<div class="cart-empty"><div class="icon">🛒</div><p>Your cart is empty.</p><a href="/shop/" class="btn btn-outline btn-sm" style="margin-top:8px;">Browse Whisky</a></div>`;
    if(foot)foot.style.display='none';return;
  }
  if(foot)foot.style.display='block';
  body.innerHTML=cart.map(item=>{
    const pid=String(item.id);
    return `<div class="cart-item" data-cid="${pid}">
    <img class="ci-img" src="${item.img}?v=${ASSET_V}" alt="${item.name} — Caskworth" loading="lazy" onerror="this.onerror=null;this.src='/assets/images/placeholder.svg'" width="64" height="80">
    <div class="ci-info">
      <div class="ci-name">${item.name.substring(0,36)}</div>
      <div class="ci-price">$${(item.price*item.qty).toFixed(2)}</div>
      <div class="ci-qty">
        <button class="ci-minus" type="button">−</button>
        <span>${item.qty}</span>
        <button class="ci-plus" type="button">+</button>
        <button class="ci-rm" type="button" style="background:none;border:none;color:var(--muted);cursor:pointer;margin-left:4px;font-size:11px;padding:0;">✕ Remove</button>
      </div>
    </div>
  </div>`;
  }).join('');
  // Attach cart item handlers safely — no inline onclick quoting issues
  body.querySelectorAll('.ci-minus').forEach(function(btn){
    btn.addEventListener('click',function(){
      var id=_rawIdFromCartEl(btn);
      if(id!==null)cartQty(id,-1);
    });
  });
  body.querySelectorAll('.ci-plus').forEach(function(btn){
    btn.addEventListener('click',function(){
      var id=_rawIdFromCartEl(btn);
      if(id!==null)cartQty(id,1);
    });
  });
  body.querySelectorAll('.ci-rm').forEach(function(btn){
    btn.addEventListener('click',function(){
      var id=_rawIdFromCartEl(btn);
      if(id!==null)cartRemove(id);
    });
  });
  const sub=getSubtotal();
  const warn=sub<MIN_ORDER?`<div class="min-warn">Minimum order $${MIN_ORDER}. Add $${(MIN_ORDER-sub).toFixed(2)} more.</div>`:'';
  const subtotalEl=document.getElementById('cart-subtotal');
  if(subtotalEl)subtotalEl.textContent='$'+sub.toFixed(2);
  const warnEl=document.getElementById('cart-warn');
  if(warnEl)warnEl.innerHTML=warn;
  const cbtn=document.getElementById('cart-co-btn');
  if(cbtn){cbtn.disabled=false;cbtn.style.opacity='1';}
}
function _rawIdFromCartEl(el){
  var item=el.closest('[data-cid]');
  if(!item)return null;
  var raw=item.getAttribute('data-cid');
  return (/^\d+$/.test(raw))?Number(raw):raw;
}
function goCheckout(){if(getSubtotal()<MIN_ORDER){showToast('Minimum order $'+MIN_ORDER+' USD');return;}window.location.href='/checkout/';}

// Product and checkout pages have the menu button but no panel in their HTML, so build it on first tap.
function buildMobNav(){
  const cats=[['bourbon','Bourbon'],['scotch','Scotch Whisky'],['japanese','Japanese Whisky'],['irish','Irish Whiskey'],['rye','Rye Whiskey'],['canadian','Canadian Whisky'],['world','World Whisky'],['allocated','Rare &amp; Allocated'],['cognac','Cognac'],['brandy','Brandy &amp; Armagnac'],['gifts','Gift Sets'],['brands','Shop by Brand']];
  const link=(h,t)=>`<a class="mob-link" href="${h}" onclick="toggleNav()">${t}</a>`;
  const n=document.createElement('div');n.id='mob-nav';
  n.innerHTML=`<div class="mob-inner"><button class="mob-close" onclick="toggleNav()" aria-label="Close navigation menu">×</button>${link('/','Home')}<button class="mob-shop-toggle" onclick="this.classList.toggle('open');this.setAttribute('aria-expanded',document.getElementById('msc').classList.toggle('open'))" aria-expanded="false">Shop <span class="mob-arrow">&#9660;</span></button><div class="mob-shop-cats" id="msc">${cats.map(([u,t])=>`<a class="mob-cat-link" href="/shop/${u}/" onclick="toggleNav()">${t}</a>`).join('')}<a class="mob-cat-link" href="/shop/" onclick="toggleNav()" style="color:var(--gold-a11y);font-weight:700;">Browse All Products</a></div>${link('/blog/','Blog')}${link('/how-to-order/','How to Order')}${link('/about/','About')}${link('/contact/','Contact')}${link('/wholesale/','Wholesale')}</div>`;
  document.body.appendChild(n);n.offsetWidth;return n;
}
function toggleNav(){
  const n=document.getElementById('mob-nav')||buildMobNav();
  const open=n.classList.toggle('open');
  document.body.style.overflow=open?'hidden':'';
  document.querySelectorAll('.hamburger').forEach(b=>b.setAttribute('aria-expanded',open));
}

function checkAge(){if(sessionStorage.getItem('cw_age')){const ag=document.getElementById('age-gate');if(ag)ag.style.display='none';}}
function confirmAge(){sessionStorage.setItem('cw_age','1');const ag=document.getElementById('age-gate');if(ag){ag.style.opacity='0';ag.style.transition='opacity .3s';setTimeout(()=>ag.style.display='none',300);}}
function denyAge(){window.location.href='https://www.responsibility.org/';}

let toastTimer;
function showToast(msg){const t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2800);}

function toggleFaq(el){
  const item=el.closest('.faq-item');
  const isOpen=item.classList.contains('open');
  document.querySelectorAll('.faq-item.open').forEach(i=>i.classList.remove('open'));
  if(!isOpen)item.classList.add('open');
}

function initHeaderScroll(){
  const h=document.getElementById('site-header');
  if(!h)return;
  window.addEventListener('scroll',()=>{h.classList.toggle('scrolled',window.scrollY>10);},{passive:true});
}

function initVerifyBadge(){
  var badge=document.createElement('a');
  badge.href='https://bizfileonline.sos.ca.gov/search/business';
  badge.target='_blank';
  badge.rel='noopener noreferrer';
  badge.className='verify-badge';
  badge.title='Caskworth is operated by 49er Liquors Inc, a licensed California corporation (Entity No. 5373948). Click to verify with the California Secretary of State.';
  badge.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/></svg><span class="vb-text"><span class="vb-line1"><span class="vb-full">CA Licensed Corp</span><span class="vb-short">Verified</span></span><span class="vb-line2"><span class="vb-full">49er Liquors Inc &middot; Entity #5373948</span><span class="vb-short">Entity #5373948</span></span></span>';
  var bar=document.getElementById('announce-bar');
  if(bar){
    bar.insertBefore(badge,bar.firstChild);
  }else{
    var header=document.getElementById('site-header');
    if(header&&header.parentNode){
      var slim=document.createElement('div');
      slim.id='verify-bar';
      slim.appendChild(badge);
      header.parentNode.insertBefore(slim,header);
    }
  }
}

function initReveal(){
  const obs=new IntersectionObserver((entries)=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');obs.unobserve(e.target);}});},{threshold:.1,rootMargin:'0px 0px -40px 0px'});
  document.querySelectorAll('.reveal').forEach(el=>obs.observe(el));
}

function initHeroSlider(){
  const slider=document.getElementById('hero-slider');
  if(!slider)return;
  const slides=[...slider.querySelectorAll('.hero-slide')];
  const dots=[...slider.querySelectorAll('.hero-dot')];
  if(slides.length<2)return;
  let idx=0,timer=null;
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function show(i){
    idx=(i+slides.length)%slides.length;
    slides.forEach((s,n)=>s.classList.toggle('active',n===idx));
    dots.forEach((d,n)=>{
      d.classList.toggle('active',n===idx);
      d.setAttribute('aria-selected',n===idx?'true':'false');
    });
  }
  function next(){show(idx+1);}
  function stop(){if(timer){clearInterval(timer);timer=null;}}
  function start(){if(reduceMotion)return;stop();timer=setInterval(next,5500);}

  window.heroGoTo=function(i){show(i);start();};

  slider.addEventListener('mouseenter',stop);
  slider.addEventListener('mouseleave',start);
  slider.addEventListener('focusin',stop);
  slider.addEventListener('focusout',start);

  start();
}

function subscribeNl(e){
  e.preventDefault();
  const inp=document.getElementById('nl-email');
  if(!inp||!inp.value.includes('@')){showToast('Please enter a valid email.');return;}
  showToast('✓ Subscribed! Welcome to Caskworth.');
  inp.value='';
}

function initCryptoTabs(){
  const tabs=document.querySelectorAll('.ctab');
  tabs.forEach(tab=>{
    tab.addEventListener('click',()=>{
      tabs.forEach(t=>t.classList.remove('active'));
      tab.classList.add('active');
      const walletId=tab.dataset.wallet;
      showWallet(walletId);
    });
  });
  if(tabs.length>0){tabs[0].classList.add('active');showWallet(tabs[0].dataset.wallet);}
}
function showWallet(walletId){
  const wallet=WALLETS.find(w=>w.id===walletId);
  if(!wallet)return;
  const addrEl=document.getElementById('crypto-address');
  const networkEl=document.getElementById('crypto-network');
  const qrEl=document.getElementById('qr-container');
  if(addrEl)addrEl.textContent=wallet.addr;
  if(networkEl)networkEl.textContent='Network: '+wallet.network;
  if(qrEl&&window.QRCode){
    qrEl.innerHTML='';
    new QRCode(qrEl,{text:wallet.addr,width:140,height:140,colorDark:'#1c1c1e',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});
  }
}
function selectPayMethod(method,el){
  currentPayMethod = method;
  updateOrderSummaryDisplay(method);
  document.querySelectorAll('.pay-method').forEach(m=>m.classList.remove('selected'));
  if(el)el.classList.add('selected');
  document.querySelectorAll('.crypto-panel,.other-panel').forEach(p=>p.classList.remove('active'));
  const panel=document.getElementById('panel-'+method);
  if(panel)panel.classList.add('active');
}
function renderCheckoutSummary(){
  const itemsEl=document.getElementById('ob-items');
  if(!itemsEl)return;
  if(!cart||cart.length===0){
    itemsEl.innerHTML='<div style="font-size:12px;color:var(--muted)">Cart is empty. <a href="/shop/" style="color:var(--gold)">Shop</a></div>';
  } else {
    itemsEl.innerHTML=cart.map(i=>`<div class="ob-item"><span>${i.name.substring(0,28)} ×${i.qty}</span><span>$${(i.price*i.qty).toFixed(2)}</span></div>`).join('');
  }
  updateCryptoDiscount();
}

document.addEventListener('DOMContentLoaded',()=>{
  loadCart();if(typeof checkAge==="function")checkAge();updateCartUI();initReveal();initHeaderScroll();initHeroSlider();initVerifyBadge();
  const qvOv=document.getElementById('qv-overlay');
  if(qvOv)qvOv.addEventListener('click',e=>{if(e.target===qvOv)closeQV();});
  const cOv=document.getElementById('cart-overlay');
  if(cOv)cOv.addEventListener('click',toggleCart);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeQV();closeSearch();const n=document.getElementById('mob-nav');if(n&&n.classList.contains('open'))toggleNav();}});
  if(typeof initCryptoTabs==='function'&&document.querySelector('.ctab'))initCryptoTabs();
  if(typeof renderCheckoutSummary==='function')renderCheckoutSummary();
});

// passive-event-patch — improves mobile scroll performance (Lighthouse)
(function(){
  var _sup = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(type, fn, opts){
    if(type === 'touchstart' || type === 'touchmove' ||
       type === 'wheel'      || type === 'mousewheel'){
      if(typeof opts === 'boolean' || opts === undefined || opts === null){
        opts = {passive: true, capture: !!opts};
      } else if(typeof opts === 'object' && opts.passive === undefined){
        opts = Object.assign({}, opts, {passive: true});
      }
    }
    return _sup.call(this, type, fn, opts);
  };
})();
