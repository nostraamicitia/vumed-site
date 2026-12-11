/* vumed_track.js — gebruiksmeting (eigen beheer, geen externe partij).
   Geladen door ui_boot.js §10 (alle pagina's) of direct (anatomie.html).
   window.vumedTrack(naam, props) zet een event in een wachtrij in
   localStorage; die gaat in batches naar Supabase (rpc track_events →
   app_events). Elke pagina logt vanzelf een page_view. Per apparaat een
   willekeurig anon_id (geen naam, e-mail of IP); na inloggen koppelt de
   server het event aan het account. Uitzetten: Instellingen →
   Gebruiksmeting (localStorage vumed_no_track = '1'). Rapport: admin.html →
   Gebruik. Zie supabase/sql/app_events.sql. */
(function () {
  'use strict';
  var Q = 'vumed_evq', AID = 'vumed_aid', MAXQ = 200, BATCH = 50;
  // Openbare (publishable) sleutel — ook nodig op pagina's zonder supabase_config.js (landing.html)
  var URL0 = 'https://dxhawldqluihhvfeswlc.supabase.co', KEY0 = 'sb_publishable_RqpCSy7trf6IfmnRoABv0Q_cBRO8w1f';
  function off() { try { return localStorage.getItem('vumed_no_track') === '1'; } catch (_) { return true; } }
  function rid() {
    try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (_) {}
    return 'x' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
  function anonId() {
    try {
      var a = localStorage.getItem(AID);
      if (!a || !/^[a-z0-9-]{8,40}$/.test(a)) { a = rid(); localStorage.setItem(AID, a); }
      return a;
    } catch (_) { return null; }
  }
  function sessId() {
    try {
      var s = sessionStorage.getItem('vumed_sid');
      if (!s) { s = rid().slice(0, 18); sessionStorage.setItem('vumed_sid', s); }
      return s;
    } catch (_) { return null; }
  }
  function page() {
    var p = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
    return p || 'index';
  }
  function readQ() { try { return JSON.parse(localStorage.getItem(Q) || '[]') || []; } catch (_) { return []; } }
  function writeQ(q) { try { localStorage.setItem(Q, JSON.stringify(q.slice(-MAXQ))); } catch (_) {} }
  function token() {
    try {
      var ref = ((window.SUPABASE_URL || URL0).match(/^https:\/\/([a-z0-9]+)\.supabase\.co/) || [])[1];
      var a = JSON.parse(localStorage.getItem('sb-' + ref + '-auth-token') || 'null');
      if (a && a.access_token && a.expires_at && a.expires_at * 1000 > Date.now() + 10000) return a.access_token;
    } catch (_) {}
    return null;
  }

  if (window._vumedTrackReady) return;
  window._vumedTrackReady = true;
  var early = window._vtq || []; window._vtq = [];

  window.vumedTrack = function (name, props) {
    try {
      if (off() || !/^[a-z_]{2,40}$/.test(name)) return;
      var a = anonId(); if (!a) return;
      var q = readQ();
      q.push({ n: name, p: props || {}, t: new Date().toISOString(), pg: page(), a: a, s: sessId() });
      writeQ(q);
    } catch (_) {}
  };

  var busy = false;
  function flush(beacon) {
    if (busy || off()) return;
    var aid = anonId(), q = readQ(), n0 = q.length;
    // alle events in één batch delen hetzelfde anon_id (server leest het eerste)
    q = q.filter(function (e) { return e && e.a === aid; });
    if (q.length !== n0) writeQ(q);
    if (!q.length) return;
    var batch = q.slice(0, BATCH);
    var key = window.SUPABASE_ANON_KEY || KEY0, tk = token();
    busy = true;
    var sent = batch.length;
    fetch((window.SUPABASE_URL || URL0) + '/rest/v1/rpc/track_events', {
      method: 'POST', keepalive: !!beacon,
      headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + (tk || key) },
      body: JSON.stringify({ p_events: batch })
    }).then(function (r) {
      if (r.ok || r.status === 400) {               // 400 = ongeldige batch: niet blijven herhalen
        var cur = readQ(); writeQ(cur.slice(Math.min(sent, cur.length)));
      }
    }).catch(function () {}).then(function () { busy = false; });
  }

  if (off()) return;
  early.forEach(function (args) { window.vumedTrack(args[0], args[1]); });
  window.vumedTrack('page_view', document.referrer && document.referrer.indexOf(location.host) < 0
    ? { ref: (function () { try { return new URL(document.referrer).hostname.slice(0, 60); } catch (_) { return ''; } })() }
    : {});
  if (document.readyState === 'complete') setTimeout(flush, 2500);
  else window.addEventListener('load', function () { setTimeout(flush, 2500); });
  setInterval(function () { if (!document.hidden) flush(); }, 20000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(true); });
})();
