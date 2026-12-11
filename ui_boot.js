/* ui_boot.js — gedeelde UX-basis voor ÁLLE pagina's (hub + ~420 examenpagina's).
 *
 * Laadt SYNCHROON vlak voor </head>, dus vóór de eerste paint. Klein houden:
 * alles hier draait op elke pagina.
 *
 *  1. Thema    — expliciete keuze (vumed_theme = light|dark) wint; zonder keuze
 *                (of 'system') volgt de site het toestel. Geen witte flits meer
 *                op examenpagina's (die zetten hun thema pas onderaan de body).
 *  2. Tikken   — :active-feedback (scale), geen grijze iOS-tapflits, geen
 *                dubbeltik-zoom, kleine sluit-/verstuurknoppen ≥ 44px op touch.
 *  3. Dubbeltik — dezelfde knop binnen 350 ms nogmaals = genegeerd, zodat één
 *                trillende tik niet twee keer verstuurt/koopt/inlevert.
 *                Uitzondering: data-repeat op de knop.
 *  4. Toetsenbord — --vkb (hoogte schermtoetsenbord) + html.vkb; vaste panelen
 *                (AI-chat, uitleg) schuiven mee omhoog en een gefocust veld
 *                wordt in beeld gescrold.
 *  5. Tekst    — geen iOS-autozoom bij focus (invoer ≥ 16px op touch), geen
 *                tekst-opblazen in landscape.
 *  6. Foutteksten — window.vumedErrorText(err) vertaalt ruwe (Engelse)
 *                Supabase/netwerk-fouten naar nette Nederlandse zinnen.
 *  7. Husselen — meerkeuze-, dropdown- en sleepopties in willekeurige
 *                volgorde bij elke paginalaad (goede antwoord stond vaak boven).
 *  8. Laden   — tik je op een interne link en laat de volgende pagina op
 *                zich wachten: na 350 ms een blauw balkje bovenin, na 900 ms
 *                een laadscherm met lopende ECG-lijn (stijl van 404.html).
 *  9. Bron     — ?src=wa-jaar1 (of utm_source) in de link wordt onthouden
 *                (eerste bron wint, 30 dagen) en na inloggen één keer naar
 *                Supabase gestuurd (rpc set_signup_source → signup_sources).
 *                Alleen accounts van < 3 dagen oud worden toegeschreven.
 * 10. Meting   — laadt vumed_track.js: vumedTrack(naam, props) + page_view →
 *                rpc track_events → app_events (eigen Supabase, anoniem
 *                apparaat-id). Uit te zetten in Instellingen. Rapport in admin.
 */
(function () {
  'use strict';
  var d = document, html = d.documentElement;

  /* ── 1. Thema ─────────────────────────────────────────────────────────── */
  var mq = null;
  try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) {}
  function getMode() {
    var s = null;
    try { s = localStorage.getItem('vumed_theme'); } catch (e) {}
    return (s === 'dark' || s === 'light') ? s : 'system';
  }
  function resolve(mode) { return mode === 'dark' || (mode === 'system' && !!(mq && mq.matches)); }
  function paintMeta(dark) {
    var m = d.querySelector('meta[name="theme-color"]');
    if (!m) { m = d.createElement('meta'); m.name = 'theme-color'; (d.head || html).appendChild(m); }
    m.setAttribute('content', dark ? '#1C1C1E' : '#ffffff');
  }
  // Pagina's zonder dark-stijlen (landing, splash) zetten <html data-theme-fixed>.
  var fixed = html.hasAttribute('data-theme-fixed');
  function apply(dark) {
    if (fixed) return;
    html.classList.toggle('dark', dark);
    html.style.colorScheme = dark ? 'dark' : 'light';
    // Donkere <html>-achtergrond ALLEEN tot de body er is (tegen een witte flits).
    // Daarna moet hij weg: met een eigen achtergrond op <html> geeft de body zijn
    // achtergrond niet meer door aan het canvas, en dan dekt de body de
    // z-index:-1 laag van bg-decor.js (de medische icoontjes) helemaal af.
    if (!parsed) html.style.background = dark ? '#1C1C1E' : '';
    paintMeta(dark);
  }
  var parsed = false;
  apply(resolve(getMode()));
  // pwa.js zet later een witte theme-color; na het parsen nogmaals goed zetten.
  function afterParse() {
    if (!fixed) paintMeta(html.classList.contains('dark'));
    // Ook de eigen head-snippets van de pagina's (dashboard, profiel, …) zetten
    // style.background op <html>. Alleen opruimen op pagina's met bg-decor.js:
    // die laden dark-theme.css in de <head>, dus de body is al donker. Op de
    // examenpagina's komt die CSS pas later (progressdots.js) en houdt de
    // <html>-kleur een witte flits tegen.
    if (!d.querySelector('script[src^="bg-decor.js"]')) return;
    parsed = true;
    html.style.removeProperty('background');
    html.style.removeProperty('background-color');
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', afterParse); else afterParse();

  window.VumedTheme = {
    mode: getMode,                       // 'light' | 'dark' | 'system'
    isDark: function () { return html.classList.contains('dark'); },
    set: function (mode) {
      try {
        if (mode === 'system') localStorage.removeItem('vumed_theme');
        else localStorage.setItem('vumed_theme', mode);
      } catch (e) {}
      apply(resolve(mode === 'system' ? 'system' : mode));
      try { window.dispatchEvent(new CustomEvent('vumed-theme', { detail: { dark: html.classList.contains('dark') } })); } catch (e) {}
    }
  };
  if (mq) {
    var onSys = function () {
      if (getMode() !== 'system') return;
      apply(mq.matches);
      try { window.dispatchEvent(new CustomEvent('vumed-theme', { detail: { dark: mq.matches } })); } catch (e) {}
    };
    if (mq.addEventListener) mq.addEventListener('change', onSys); else if (mq.addListener) mq.addListener(onSys);
  }
  // Andere pagina/tab wisselde het thema → hier ook.
  window.addEventListener('storage', function (e) { if (e.key === 'vumed_theme') apply(resolve(getMode())); });

  /* ── 2 + 4 + 5. Gedeelde CSS ──────────────────────────────────────────── */
  var css =
    'html{-webkit-text-size-adjust:100%;text-size-adjust:100%;}' +
    'button,[role="button"],a,label,summary,input,select,textarea{touch-action:manipulation;}' +
    'button,[role="button"],a,label,summary{-webkit-tap-highlight-color:transparent;}' +
    /* Tik-feedback. `scale` (los van `transform`) stapelt op bestaande
       :active-transforms in plaats van ze te overschrijven. */
    'button:not(:disabled):active,[role="button"]:not([aria-disabled="true"]):active,' +
    'input[type="submit"]:not(:disabled):active,input[type="button"]:not(:disabled):active{scale:.96;}' +
    '@media (pointer:coarse){' +
      /* Geen autozoom van iOS bij focus op een veld < 16px. */
      'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]),' +
      'textarea,select{font-size:max(16px,1em) !important;}' +
      /* Kleine iconknoppen: minimaal 44×44 tikvlak (Apple HIG). */
      '.qp-close,.chat-close,.g-close,.g-img-btn,.vtut-x,.up-close,.pd-res-x,.congrats-btn,' +
      '.heat-nav-btn,.chat-send,.qrow-x,.friend-decline-btn{min-width:44px !important;min-height:44px !important;}' +
    '}' +
    /* Schermtoetsenbord open: vaste panelen boven het toetsenbord houden. */
    'html.vkb .chat-panel.open,html.vkb .g-panel.open{bottom:calc(var(--vkb,0px) + 8px) !important;}' +
    'html.vkb #auth-gate{padding-bottom:calc(var(--vkb,0px) + 20px) !important;}' +
    '@media (prefers-reduced-motion:reduce){button:active,[role="button"]:active{scale:none;}}';
  try {
    var st = d.createElement('style');
    st.id = 'vumed-ui-boot';
    st.textContent = css;
    (d.head || html).appendChild(st);
  } catch (e) {}

  /* ── 3. Dubbeltik-bescherming ─────────────────────────────────────────── */
  var lastTap = (typeof WeakMap === 'function') ? new WeakMap() : null;
  d.addEventListener('click', function (e) {
    if (!lastTap || !e.target || !e.target.closest) return;
    var b = e.target.closest('button,[role="button"],input[type="submit"],input[type="button"]');
    if (!b || b.hasAttribute('data-repeat')) return;
    var now = Date.now(), t = lastTap.get(b);
    if (t && now - t < 350) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    lastTap.set(b, now);
  }, true);

  /* ── 4. Toetsenbord ───────────────────────────────────────────────────── */
  var vv = window.visualViewport;
  function isField(el) {
    if (!el || !el.tagName) return false;
    var t = el.tagName;
    if (t === 'TEXTAREA' || el.isContentEditable) return true;
    if (t !== 'INPUT') return false;
    return !/^(checkbox|radio|range|button|submit|reset|file|color|image|hidden)$/i.test(el.type || '');
  }
  function ensureVisible(el) {
    if (!isField(el) || d.activeElement !== el) return;
    var r = el.getBoundingClientRect();
    var top = vv ? vv.offsetTop : 0;
    var bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    if (r.bottom > bottom - 12 || r.top < top + 8) {
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); }
    }
  }
  function onViewport() {
    if (!vv) return;
    var kb = Math.round(window.innerHeight - vv.height - vv.offsetTop);
    if (kb < 80) kb = 0;               // adresbalk/zoom, geen toetsenbord
    html.style.setProperty('--vkb', kb + 'px');
    html.classList.toggle('vkb', kb > 0);
    if (kb) setTimeout(function () { ensureVisible(d.activeElement); }, 60);
  }
  if (vv) { vv.addEventListener('resize', onViewport); vv.addEventListener('scroll', onViewport); }
  d.addEventListener('focusin', function (e) {
    if (!isField(e.target)) return;
    var el = e.target;
    setTimeout(function () { ensureVisible(el); }, 320);   // na de toetsenbord-animatie
  });

  /* ── 6. Nette foutteksten ─────────────────────────────────────────────── */
  var RULES = [
    [/invalid login credentials|invalid_grant|invalid email or password/i, 'E-mailadres of wachtwoord klopt niet.'],
    [/email not confirmed/i, 'Bevestig eerst je e-mailadres via de link in je mail (check ook je spam-map).'],
    [/already registered|already been registered|user already exists|email_exists/i, 'Er bestaat al een account met dit e-mailadres. Log in of herstel je wachtwoord.'],
    [/different from the old|same_password|same password/i, 'Je nieuwe wachtwoord moet anders zijn dan je huidige.'],
    [/password should be at least (\d+)/i, function (m) { return 'Kies een wachtwoord van minstens ' + m[1] + ' tekens.'; }],
    [/weak.?password|password is too (short|weak)|pwned|leaked/i, 'Dit wachtwoord is te zwak of komt voor in gelekte lijsten. Kies een ander wachtwoord.'],
    [/unable to validate email|invalid email|email address .* is invalid|email_address_invalid/i, 'Dat e-mailadres klopt niet. Controleer het op typfouten.'],
    [/rate limit|too many|over_request|60 seconds|for security purposes/i, 'Te veel pogingen achter elkaar. Wacht even en probeer het dan opnieuw.'],
    [/signups? not allowed|signup is disabled|signup_disabled/i, 'Aanmelden is op dit moment niet mogelijk.'],
    [/provider is not enabled|unsupported provider|validation_failed.*provider/i, 'Deze inlogmethode is nog niet beschikbaar. Gebruik je e-mail en wachtwoord.'],
    [/captcha/i, 'De beveiligingscheck is mislukt. Probeer het opnieuw.'],
    [/jwt expired|refresh token|session.*(missing|expired|not found)|auth session missing|not authenticated/i, 'Je sessie is verlopen. Log opnieuw in.'],
    [/failed to fetch|networkerror|network request failed|load failed|fetch failed|err_internet|timeout|timed out/i, 'Geen verbinding met de server. Check je internet en probeer het opnieuw.'],
    [/permission denied|row-level security|42501|not allowed/i, 'Dat mag je (nog) niet doen. Log opnieuw in als dit niet klopt.']
  ];
  window.vumedErrorText = function (err, fallback) {
    var msg = '';
    try {
      msg = typeof err === 'string' ? err
        : String((err && (err.message || err.error_description || err.msg || err.code)) || '');
    } catch (e) {}
    for (var i = 0; i < RULES.length; i++) {
      var m = msg.match(RULES[i][0]);
      if (m) return typeof RULES[i][1] === 'function' ? RULES[i][1](m) : RULES[i][1];
    }
    if (msg) { try { console.warn('[vumed] onvertaalde fout:', msg); } catch (e) {} }
    return fallback || 'Er ging iets mis. Probeer het opnieuw.';
  };

  /* ── 7. Antwoorden husselen ───────────────────────────────────────────── */
  /* De vraag-HTML heeft de opties in een vaste volgorde, en bij dropdowns
   * (55%) en sleepvragen (34%) stond het goede antwoord vaak bovenaan /
   * in volgorde (feedback David, okt 2026). Elke keer dat een pagina laadt
   * schudden we daarom:
   *   - meerkeuze (.opt-btn): knoppen verplaatst, zichtbare letter A/B/C
   *     opnieuw gezet. data-letter blijft → nakijken + opgeslagen voortgang
   *     werken ongewijzigd.
   *   - dropdowns (.dd-select / .ddt-sel): <option>s; nakijken gaat op tekst.
   *   - sleepvragen: de kaartjes-pool (dndInit wordt omwikkeld).
   * NIET geschud: opties die naar elkaar verwijzen ("A en B", "geen van
   * bovenstaande", stellingen), juist/onjuist-paren en oplopende getallen.
   * Draait als eerste DOMContentLoaded-listener (ui_boot laadt vóór de
   * vragen), dus vóór restoreProgress en vóór de dndInit-aanroepen. */
  function rnd(n) {
    try { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
    catch (e) { return Math.floor(Math.random() * n); }
  }
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  var REF = /bovenstaande|hierboven|hieronder|stelling|\b[A-H]\s*(,|en|of|\+|&)\s*[A-H]\b|zowel\s+(antwoord\s+)?[A-H]\s+als|\bantwoord\s+[A-H]\b|alle\s+(genoemde|antwoorden|opties|alternatieven|bovenstaande)|geen\s+van\s+(de|al|bovenstaande|deze|beide)|\b(I|II|III|IV)\s*(,|en|of)\s*(I|II|III|IV)\b|\b[1-4]\s*(,|en|of)\s*[1-4]\s+(zijn|is)\b/i;
  var FIXED = /^(juist|onjuist|waar|niet waar|onwaar|ja|nee|correct|incorrect|goed|fout)$/i;
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function numericAsc(texts) {
    var prev = -Infinity;
    for (var i = 0; i < texts.length; i++) {
      var m = texts[i].match(/^[<>≤≥~±+-]?\s*(\d+(?:[.,]\d+)?)/);
      if (!m) return false;
      var v = parseFloat(m[1].replace(',', '.'));
      if (v < prev) return false;
      prev = v;
    }
    return true;
  }
  function canShuffle(texts) {
    if (texts.length < 2) return false;
    for (var i = 0; i < texts.length; i++) {
      if (REF.test(texts[i]) || FIXED.test(texts[i])) return false;
    }
    return !numericAsc(texts);
  }
  // Wissel nodes van plek binnen hun ouder, ook als er andere nodes tussen staan.
  function reorder(nodes, order) {
    var ph = nodes.map(function (n) {
      var c = d.createComment(''); n.parentNode.replaceChild(c, n); return c;
    });
    ph.forEach(function (c, i) { c.parentNode.replaceChild(order[i], c); });
  }

  function shuffleMC(root) {
    var groups = [];
    root.querySelectorAll('.opt-btn').forEach(function (b) {
      if (b.dataset.vmShuf) return;
      var p = b.parentNode, g = null;
      for (var i = 0; i < groups.length; i++) if (groups[i].p === p) { g = groups[i]; break; }
      if (!g) groups.push(g = { p: p, btns: [] });
      g.btns.push(b);
    });
    groups.forEach(function (g) {
      var btns = g.btns;
      btns.forEach(function (b) { b.dataset.vmShuf = '1'; });
      var texts = btns.map(function (b) {
        var t = clean(b.textContent), l = b.querySelector('.opt-letter');
        return l ? clean(t.slice(clean(l.textContent).length)) : t;
      });
      if (!canShuffle(texts)) return;
      var order = shuffled(btns);
      reorder(btns, order);
      order.forEach(function (b, i) {
        var l = b.querySelector('.opt-letter');
        if (l && /^[A-Z]$/.test(clean(l.textContent))) l.textContent = String.fromCharCode(65 + i);
      });
    });
  }

  function shuffleSelects(root) {
    root.querySelectorAll('select.dd-select, select.ddt-sel').forEach(function (s) {
      if (s.dataset.vmShuf) return;
      s.dataset.vmShuf = '1';
      var opts = Array.prototype.filter.call(s.options, function (o) { return o.value !== ''; });
      if (!canShuffle(opts.map(function (o) { return clean(o.textContent); }))) return;
      var keep = s.value;
      reorder(opts, shuffled(opts));
      s.value = keep;
    });
  }

  function wrapDnd() {
    var orig = window.dndInit;
    if (typeof orig !== 'function' || orig._vmShuf) return;
    var w = function (qnum, opts) {
      return orig.call(this, qnum, Array.isArray(opts) ? shuffled(opts) : opts);
    };
    w._vmShuf = true;
    try { window.dndInit = w; } catch (e) {}
  }

  window.vumedShuffleAnswers = function (root) {
    root = root || d;
    try { shuffleMC(root); } catch (e) {}
    try { shuffleSelects(root); } catch (e) {}
    try { wrapDnd(); } catch (e) {}
  };
  function shuffleOnLoad() { window.vumedShuffleAnswers(d); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', shuffleOnLoad); else shuffleOnLoad();
})();

/* ── 8. Laadbalk + laadscherm bij trage navigatie ─────────────────────────
 * Tik je op een interne link en laat de volgende pagina op zich wachten:
 *   > 350 ms → blauw balkje bovenin
 *   > 900 ms → laadscherm (zelfde ECG-stijl als 404.html) met lopende hartslag
 * Ook aan te roepen vanuit code: window.vumedLoading() vlak vóór location.href = …
 */
(function () {
  'use strict';
  var d = document, timer = null, t2 = null, bar = null, ov = null;
  var ECG = 'M0 40 H30 L36 34 L42 40 H52 L58 8 L66 62 L72 40 H86 L94 32 L104 40 H120 L126 34 L132 40 H142 L148 8 L156 62 L162 40 H176 L184 32 L194 40 H210 L216 34 L222 40 H232 L238 8 L246 62 L252 40 H266 L274 32 L284 40 H300';
  function ensure() {
    if (bar) return;
    var st = d.createElement('style');
    st.textContent =
      '#vm-navbar{position:fixed;top:0;left:0;height:3px;width:0;z-index:2147483601;pointer-events:none;' +
      'background:linear-gradient(90deg,#1CB0F6,#2BBDFF);box-shadow:0 0 8px rgba(28,176,246,.7);' +
      'transition:width 8s cubic-bezier(.1,.7,.2,1),opacity .2s;opacity:0;padding-top:env(safe-area-inset-top);background-clip:content-box}' +
      '#vm-navbar.on{opacity:1;width:92%}' +
      '#vm-load{position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'background:rgba(255,255,255,.94);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);' +
      'opacity:0;visibility:hidden;transition:opacity .25s ease,visibility 0s linear .25s;font-family:Nunito,Arial,sans-serif;color:#6E6E73}' +
      'html.dark #vm-load{background:rgba(0,0,0,.92);color:#98989D}' +
      '#vm-load.on{opacity:1;visibility:visible;transition:opacity .25s ease}' +
      '#vm-load svg{display:block;width:320px;max-width:80vw;height:auto;aspect-ratio:300/70;flex:none;overflow:visible;' +
      '-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}' +
      '#vm-load .bg{fill:none;stroke:#1CB0F6;stroke-opacity:.14;stroke-width:3;stroke-linejoin:round;stroke-linecap:round}' +
      '#vm-load .fg{fill:none;stroke:#1CB0F6;stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round;' +
      'stroke-dasharray:.28 .72;stroke-dashoffset:1;filter:drop-shadow(0 2px 6px rgba(28,176,246,.45));animation:vmEcg 1.6s linear infinite}' +
      '#vm-load .txt{margin-top:18px;font-size:14px;font-weight:800;letter-spacing:.3px}' +
      '#vm-load .txt i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#1CB0F6;margin-right:8px;vertical-align:1px;animation:vmBeat 1.6s ease-in-out infinite}' +
      '@keyframes vmEcg{to{stroke-dashoffset:0}}' +
      '@keyframes vmBeat{0%,100%{transform:scale(1);opacity:.6}15%{transform:scale(1.5);opacity:1}}' +
      '@media (prefers-reduced-motion:reduce){#vm-load .fg{animation:none;stroke-dasharray:none}#vm-load .txt i{animation:none}}';
    (d.head || d.documentElement).appendChild(st);
    bar = d.createElement('div'); bar.id = 'vm-navbar';
    ov = d.createElement('div'); ov.id = 'vm-load';
    ov.setAttribute('role', 'status'); ov.setAttribute('aria-live', 'polite');
    ov.innerHTML = '<svg viewBox="0 0 300 70" aria-hidden="true"><path class="bg" d="' + ECG + '"/>' +
      '<path class="fg" pathLength="1" d="' + ECG + '"/></svg><div class="txt"><i></i>Even laden\u2026</div>';
    d.documentElement.appendChild(bar);
    d.documentElement.appendChild(ov);
  }
  function start() {
    clearTimeout(timer); clearTimeout(t2);
    timer = setTimeout(function () {
      ensure();
      bar.classList.remove('on'); void bar.offsetWidth; bar.classList.add('on');
      t2 = setTimeout(function () { ov.classList.add('on'); }, 550);
      timer = setTimeout(stop, 20000);   // vangnet als er toch niet genavigeerd wordt
    }, 350);
  }
  function stop() {
    clearTimeout(timer); clearTimeout(t2);
    if (bar) bar.classList.remove('on');
    if (ov) ov.classList.remove('on');
  }
  window.vumedLoading = start;
  d.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^(javascript|mailto|tel):/i.test(href)) return;
    var u; try { u = new URL(a.href, location.href); } catch (_) { return; }
    if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname && u.search === location.search && u.hash) return;
    // pas starten nadat andere click-handlers konden ingrijpen (preventDefault)
    setTimeout(function () { if (!e.defaultPrevented) start(); }, 0);
  }, false);
  // terug via bfcache / navigatie geannuleerd → balk en scherm weg
  window.addEventListener('pageshow', function (e) { if (e.persisted) stop(); });
  window.addEventListener('pagehide', function () { clearTimeout(timer); clearTimeout(t2); });
})();

/* 9. Bron van aanmelding (campagnemeting) ─────────────────────────────── */
(function () {
  'use strict';
  var KEY = 'vumed_src', MAX_AGE = 30 * 864e5, RE = /^[a-z0-9_-]{1,40}$/;
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } }
  function put(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} }

  // a) vastleggen: eerste bron wint; link daarna opschonen
  try {
    var u = new URL(location.href);
    var s = (u.searchParams.get('src') || u.searchParams.get('utm_source') || '').trim().toLowerCase();
    if (s && RE.test(s)) {
      var cur = get();
      if (!cur || (!cur.done && (Date.now() - cur.t) > MAX_AGE)) put({ s: s, t: Date.now() });
    }
    if (u.searchParams.has('src') || u.searchParams.has('utm_source')) {
      u.searchParams.delete('src'); u.searchParams.delete('utm_source');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    }
  } catch (_) {}

  // b) versturen zodra er een geldige sessie is (polling, want inloggen gebeurt vaak zonder herlaad)
  function token() {
    try {
      var url = window.SUPABASE_URL || '';
      var ref = (url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/) || [])[1];
      if (!ref) return null;
      var a = JSON.parse(localStorage.getItem('sb-' + ref + '-auth-token') || 'null');
      if (a && a.access_token && a.expires_at && a.expires_at * 1000 > Date.now() + 10000) return a.access_token;
    } catch (_) {}
    return null;
  }
  var busy = false, tries = 0, iv = null;
  function trySend() {
    var cur = get();
    if (!cur || cur.done || (Date.now() - cur.t) > MAX_AGE) { if (iv) clearInterval(iv); return; }
    if (++tries > 120 && iv) { clearInterval(iv); return; }   // max ~10 min per pagina
    var tk = token();
    if (!tk || busy || !window.SUPABASE_ANON_KEY) return;
    busy = true;
    fetch(window.SUPABASE_URL + '/rest/v1/rpc/set_signup_source', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: window.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + tk },
      body: JSON.stringify({ p_src: cur.s, p_seen_at: new Date(cur.t).toISOString() })
    }).then(function (r) {
      if (r.ok) { cur.done = true; put(cur); if (iv) clearInterval(iv); }
    }).catch(function () {}).then(function () { busy = false; });
  }
  var cur0 = get();
  if (cur0 && !cur0.done) {
    window.addEventListener('load', function () { setTimeout(trySend, 1500); iv = setInterval(trySend, 5000); });
  }
})();

/* 10. Gebruiksmeting — laadt vumed_track.js (eigen Supabase, geen externe
   partij). Tot dat binnen is, vangt deze stub vumedTrack()-aanroepen op. */
(function () {
  'use strict';
  try { if (localStorage.getItem('vumed_no_track') === '1') return; } catch (_) { return; }
  if (!window.vumedTrack) {
    window.vumedTrack = function () { (window._vtq = window._vtq || []).push([].slice.call(arguments)); };
  }
  if (document.querySelector('script[data-vumed-track]')) return;
  var sc = document.createElement('script');
  sc.src = 'vumed_track.js?v=1'; sc.async = true; sc.setAttribute('data-vumed-track', '1');
  (document.head || document.documentElement).appendChild(sc);
})();
