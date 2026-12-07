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
})();
