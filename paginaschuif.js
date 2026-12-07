/* paginaschuif.js — tentamenpagina (vumed.html) en anatomiepagina (anatomie.html) als één doorlopend canvas.
   Klik je op "Anatomie", dan schuift de inhoud naar links en komt de anatomiepagina van rechts binnen;
   terug gaat het andersom. De zijbalk (en op mobiel de tabbalk) blijft stil staan.
   Werkt met cross-document View Transitions (Chrome/Edge 126+, Safari 18.2+); andere browsers navigeren gewoon.
   Gebruik in <head>:  <script src="paginaschuif.js?v=1" data-kant="links"></script>   (vumed.html)
                       <script src="paginaschuif.js?v=1" data-kant="rechts"></script>  (anatomie.html) */
(function () {
  var s = document.currentScript, kant = (s && s.getAttribute('data-kant')) || 'links';
  var KEY = 'vumed_schuif';
  var css =
    '@view-transition{navigation:auto}' +
    '.main-sidebar{view-transition-name:vm-zijbalk}' +
    '.sb-toggle{view-transition-name:vm-zijknop}' +
    '.ms-tabbar{view-transition-name:vm-tabbalk}' +
    /* vaste delen: geen beweging, geen vervaging — gewoon de nieuwe versie laten staan */
    '::view-transition-group(vm-zijbalk),::view-transition-group(vm-zijknop),::view-transition-group(vm-tabbalk){animation:none}' +
    '::view-transition-old(vm-zijbalk),::view-transition-old(vm-zijknop),::view-transition-old(vm-tabbalk){display:none}' +
    '::view-transition-new(vm-zijbalk),::view-transition-new(vm-zijknop),::view-transition-new(vm-tabbalk){animation:none}' +
    /* de inhoud: oude en nieuwe pagina liggen naast elkaar en schuiven samen op */
    'html[data-schuif]::view-transition-old(root),html[data-schuif]::view-transition-new(root){' +
      'animation-duration:.62s;animation-timing-function:cubic-bezier(.77,0,.18,1);animation-fill-mode:both;mix-blend-mode:normal}' +
    'html[data-schuif=naar-rechts]::view-transition-old(root){animation-name:vmUitLinks}' +
    'html[data-schuif=naar-rechts]::view-transition-new(root){animation-name:vmInRechts}' +
    'html[data-schuif=naar-links]::view-transition-old(root){animation-name:vmUitRechts}' +
    'html[data-schuif=naar-links]::view-transition-new(root){animation-name:vmInLinks}' +
    '@keyframes vmUitLinks{from{transform:translateX(0)}to{transform:translateX(-100%)}}' +
    '@keyframes vmInRechts{from{transform:translateX(100%)}to{transform:translateX(0)}}' +
    '@keyframes vmUitRechts{from{transform:translateX(0)}to{transform:translateX(100%)}}' +
    '@keyframes vmInLinks{from{transform:translateX(-100%)}to{transform:translateX(0)}}' +
    '@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}';
  var st = document.createElement('style'); st.id = 'paginaschuif-css'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  // Weggaan: onthoud welke kant we op schuiven (de nieuwe pagina leest dit). Vanaf de linkerpagina
  // (tentamens) ga je naar rechts, vanaf de rechterpagina (anatomie) terug naar links.
  window.addEventListener('pageswap', function () {
    try { sessionStorage.setItem(KEY, kant === 'links' ? 'naar-rechts' : 'naar-links'); } catch (e) {}
  });
  // Binnenkomen: alleen schuiven als we van de andere kant van het canvas komen; anders geen overgang.
  window.addEventListener('pagereveal', function (e) {
    var r = null; try { r = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (x) {}
    var vt = e.viewTransition; if (!vt) return;
    var verwacht = kant === 'rechts' ? 'naar-rechts' : 'naar-links';
    if (r !== verwacht) { vt.skipTransition(); return; }
    var h = document.documentElement; h.setAttribute('data-schuif', r);
    vt.finished.finally(function () { h.removeAttribute('data-schuif'); });
  });

  /* ── Vegen: twee vingers op het touchpad (of een vinger op een touchscreen) horizontaal ──
     De inhoud beweegt met je vingers mee (met wat weerstand). Veeg je ver genoeg, dan schuif je door naar
     de andere pagina met dezelfde overgang als bij een klik; laat je eerder los, dan veert hij terug.
     Tentamens: naar links vegen → anatomie van het vak onder je muis (of het vak midden in beeld).
     Anatomie (Bekijken): naar rechts vegen → terug naar de tentamens. */
  var DREMPEL = 150, MAX = 110;   // px vingerbeweging om door te gaan / maximale meebeweging van de inhoud
  var richting = kant === 'links' ? 1 : -1;   // +1: inhoud naar links (vooruit), -1: inhoud naar rechts (terug)
  var acc = 0, actief = false, klaar = false, eindT = null, mx = innerWidth / 2, my = innerHeight / 2, doelEl = null, hint = null;
  if (kant === 'links') {
    // geen browser-"vorige pagina"-veeg op de tentamenpagina; wij gebruiken de horizontale veeg zelf
    var o = document.createElement('style');
    o.textContent = 'html,body,#root{overscroll-behavior-x:none}';
    (document.head || document.documentElement).appendChild(o);
  } else {
    var o2 = document.createElement('style');
    o2.textContent = 'body.mode-verken,html:has(body.mode-verken){overscroll-behavior-x:none}';
    (document.head || document.documentElement).appendChild(o2);
  }
  addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });

  function doel() {
    if (kant === 'links') return document.getElementById('root');
    return document.body.classList.contains('mode-verken') ? document.querySelector('.exam-main') : null;
  }
  // de Anatomie-knop van het vak onder de muis, anders van het vak dat het dichtst bij het midden van het scherm staat
  function anatKnop() {
    var el = document.elementFromPoint(mx, my), kaart = el && el.closest && el.closest('.subject-card');
    var k = kaart && kaart.querySelector('.anat-toggle'); if (k) return k;
    var best = null, bd = 1e9, mid = innerHeight / 2;
    document.querySelectorAll('.subject-card .anat-toggle').forEach(function (b) {
      var r = b.closest('.subject-card').getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bd) { bd = d; best = b; }
    });
    return best;
  }
  function actie() {
    if (kant === 'links') { var b = anatKnop(); return b ? function () { b.click(); } : null; }
    var t = document.getElementById('at-back');
    return t ? function () { t.click(); } : null;
  }
  function magVegen(t) {
    if (document.querySelector('.modal-backdrop.show, .modal-overlay, #results-overlay.show')) return false;
    if (document.body.classList.contains('chat-open')) return false;
    // niet als je in iets vegt dat zelf horizontaal scrolt (bv. een rij icoontjes of een invoerveld)
    for (var n = t; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName)) return false;
      if (n.scrollWidth > n.clientWidth + 2) { var ox = getComputedStyle(n).overflowX; if (ox === 'auto' || ox === 'scroll') return false; }
    }
    return true;
  }
  function maakHint() {
    if (hint) return hint;
    hint = document.createElement('div');
    hint.textContent = kant === 'links' ? 'Anatomie →' : '← Tentamens';
    hint.style.cssText = 'position:fixed;top:50%;z-index:400;pointer-events:none;font:800 13px Nunito,sans-serif;letter-spacing:.02em;' +
      'padding:9px 14px;border-radius:999px;background:#1CB0F6;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.18);opacity:0;' +
      'transform:translateY(-50%);' + (kant === 'links' ? 'right:18px;' : 'left:' + (document.querySelector('.main-sidebar') && innerWidth > 768 ? 276 : 18) + 'px;');
    document.body.appendChild(hint); return hint;
  }
  function zet(trans) {
    var p = Math.max(0, acc * richting), d = MAX * (1 - Math.exp(-p / (DREMPEL * 0.9)));   // weerstand: hoe verder, hoe zwaarder
    if (!doelEl) return;
    doelEl.style.transition = trans ? 'transform .32s cubic-bezier(.2,.9,.3,1.2)' : 'none';
    doelEl.style.transform = d > 0.5 ? 'translateX(' + (-richting * d).toFixed(1) + 'px)' : '';
    var h = maakHint(), f = Math.min(1, p / DREMPEL);
    h.style.transition = trans ? 'opacity .25s' : 'none';
    h.style.opacity = (f * 0.95).toFixed(2);
    h.style.background = f >= 1 ? '#58CC02' : '#1CB0F6';
  }
  function begin(t) {
    if (klaar || !magVegen(t)) return false;
    doelEl = doel(); if (!doelEl || !actie()) return false;
    actief = true; acc = 0;
    // op de tentamenpagina schuift de inhoud richting de zijbalk: zijbalk erboven houden
    var sb = document.querySelector('.main-sidebar');
    if (sb && kant === 'links') { if (getComputedStyle(sb).position === 'static') sb.style.position = 'relative'; sb.style.zIndex = '200'; }
    return true;
  }
  function eind() {
    clearTimeout(eindT); eindT = null;
    if (!actief) return;
    actief = false;
    if (acc * richting >= DREMPEL) { doorgaan(); return; }
    acc = 0; zet(true);
    setTimeout(function () { if (!actief && doelEl) { doelEl.style.transition = ''; doelEl.style.transform = ''; } }, 340);
  }
  function doorgaan() {
    var a = actie(); if (!a) { acc = 0; zet(true); return; }
    klaar = true; if (hint) hint.style.opacity = '0';
    a();
    // bfcache/annuleren: na terugkomen weer vrij
    setTimeout(function () { klaar = false; acc = 0; if (doelEl) { doelEl.style.transition = ''; doelEl.style.transform = ''; } }, 1500);
  }

  // touchpad: horizontale wheel-events (met naloop van de traagheid); einde = even geen events meer
  addEventListener('wheel', function (e) {
    if (e.ctrlKey || klaar) return;   // ctrl = knijpen/zoomen
    var dx = e.deltaX * (e.deltaMode === 1 ? 16 : 1), dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    if (!actief) {
      if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(dy) * 1.4) return;   // alleen duidelijk horizontaal
      if (!begin(e.target)) return;
    }
    e.preventDefault();
    acc += dx;
    if (acc * richting >= DREMPEL * 1.15) { actief = false; clearTimeout(eindT); zet(false); doorgaan(); return; }
    zet(false);
    clearTimeout(eindT); eindT = setTimeout(eind, 140);
  }, { passive: false });

  // touchscreen: horizontaal vegen (niet vanaf de uiterste rand: daar zit de eigen terug-veeg van iOS)
  var tx = 0, ty = 0, tvast = null;
  addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || klaar) { tvast = false; return; }
    var t = e.touches[0]; tx = t.clientX; ty = t.clientY; mx = tx; my = ty;
    tvast = (tx < 24 || tx > innerWidth - 24) ? false : null;
  }, { passive: true });
  addEventListener('touchmove', function (e) {
    if (tvast === false || e.touches.length !== 1) return;
    var t = e.touches[0], dx = tx - t.clientX, dy = ty - t.clientY;
    if (tvast === null) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.4 || !begin(e.target)) { tvast = false; return; }
      tvast = true;
    }
    e.preventDefault(); acc = dx; zet(false);
  }, { passive: false });
  addEventListener('touchend', function () { if (tvast) eind(); tvast = null; }, { passive: true });
  addEventListener('touchcancel', function () { if (tvast) { acc = 0; eind(); } tvast = null; }, { passive: true });
  addEventListener('pageshow', function () { klaar = false; actief = false; acc = 0; if (doelEl) { doelEl.style.transform = ''; doelEl.style.transition = ''; } if (hint) hint.style.opacity = '0'; });
})();
