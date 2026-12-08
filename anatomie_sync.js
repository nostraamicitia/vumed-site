/* ── Anatomie-voortgang aan je account koppelen ──
   De anatomiepagina bewaart alles in localStorage onder 'vumed_anat_*' (flashcard-bakjes, beste score per plaat,
   snelronde-record, platenkeuze, lopende tentamenvragen). Dit script spiegelt die sleutels naar Supabase,
   in één pseudo-rij van exam_progress (exam_key 'anatomie', net als 'achievement_claims'), zodat je voortgang
   op elk apparaat waar je inlogt terugkomt. Niet ingelogd = alleen lokaal, zoals voorheen.
   Samenvoegen per sleutel:
     flashcards  → per structuur de nieuwste beoordeling (veld t); tentamenvragen per vraag idem
     tv-record   → hoogste percentage van een volledige ronde
     beste score → per plaat het hoogste percentage
     snelronde   → hoogste record
     de rest     → de laatst gewijzigde versie (tijdstempel per sleutel in 'vumed_anat_sync_ts') */
(function () {
  var ROW = 'anatomie', PFX = 'vumed_anat_', META = 'vumed_anat_sync_ts', UIDK = 'vumed_anat_sync_uid';
  var SKIP = { 'vumed_anat_van_tent': 1 };
  var LS = window.localStorage; if (!LS) return;
  var proto = Storage.prototype, oSet = proto.setItem, oRem = proto.removeItem;
  var sb = null, uid = null, ready = false, timer = null;

  var own = function (k) { return typeof k === 'string' && k.indexOf(PFX) === 0 && k !== META && k !== UIDK && !SKIP[k]; };
  var parse = function (s) { try { return s == null ? null : JSON.parse(s); } catch (e) { return null; } };
  var meta = function () { return parse(LS.getItem(META)) || {}; };
  var setMeta = function (m) { try { oSet.call(LS, META, JSON.stringify(m)); } catch (e) {} };
  var keys = function () { var a = []; for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (own(k)) a.push(k); } return a; };
  var isObj = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };

  // elke wijziging aan een anatomiesleutel krijgt een tijdstempel en gaat (vertraagd) naar je account
  proto.setItem = function (k, v) {
    oSet.call(this, k, v);
    if (this === LS && own(k)) { var m = meta(); m[k] = Date.now(); setMeta(m); schedule(); }
  };
  proto.removeItem = function (k) {
    oRem.call(this, k);
    if (this === LS && own(k)) { var m = meta(); m[k] = Date.now(); setMeta(m); schedule(); }
  };

  function merge(k, a, b) {   // a = lokaal {v, ts}, b = account {v, ts}
    if (!a) return b; if (!b) return a;
    var newer = (b.ts || 0) > (a.ts || 0) ? b : a, ts = Math.max(a.ts || 0, b.ts || 0);
    if ((k === 'vumed_anat_flash_v1' || k.indexOf('vumed_anat_tvq_') === 0) && (isObj(a.v) || isObj(b.v))) {
      var r = {}, x = isObj(a.v) ? a.v : {}, y = isObj(b.v) ? b.v : {};
      Object.keys(x).concat(Object.keys(y)).forEach(function (s) {
        var p = x[s], q = y[s]; r[s] = !p ? q : !q ? p : ((q.t || 0) > (p.t || 0) ? q : p);
      });
      return { v: r, ts: ts };
    }
    if (k === 'vumed_anat_best_v1' && (isObj(a.v) || isObj(b.v))) {
      var o = {}, u = isObj(a.v) ? a.v : {}, w = isObj(b.v) ? b.v : {};
      Object.keys(u).concat(Object.keys(w)).forEach(function (s) { o[s] = Math.max(+u[s] || 0, +w[s] || 0); });
      return { v: o, ts: ts };
    }
    if (k.indexOf('vumed_anat_tvbest_') === 0) return { v: ((b.v && b.v.pct) || 0) > ((a.v && a.v.pct) || 0) ? b.v : a.v, ts: ts };
    if (k.indexOf('vumed_anat_snel_') === 0) return { v: Math.max(+a.v || 0, +b.v || 0), ts: ts };
    return newer;
  }
  var same = function (a, b) { return JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b); };

  function localBundle() {
    var m = meta(), out = {};
    keys().forEach(function (k) { out[k] = { v: parse(LS.getItem(k)), ts: m[k] || 0 }; });
    Object.keys(m).forEach(function (k) { if (own(k) && !out[k]) out[k] = { v: null, ts: m[k] }; });   // verwijderd = null
    return out;
  }

  function schedule() { if (!ready) return; clearTimeout(timer); timer = setTimeout(push, 1200); }
  function push() {
    clearTimeout(timer); timer = null;
    if (!ready || !sb || !uid) return;
    try {
      sb.from('exam_progress').upsert({ user_id: uid, exam_key: ROW, progress: { v: 1, k: localBundle() }, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,exam_key' }).then(function () {}, function () {});
    } catch (e) {}
  }
  // tabblad dicht of naar de achtergrond: wat nog wacht meteen versturen
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && timer) push(); });
  window.addEventListener('pagehide', function () { if (timer) push(); });

  function client() {
    if (window._sbInstance) return window._sbInstance;
    if (!window.supabase || !window.SUPABASE_URL) return null;
    try { window._sbInstance = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY); } catch (e) { return null; }
    return window._sbInstance;
  }

  function pull(attempt) {
    sb = client();
    if (!sb) { if ((attempt || 0) < 6) setTimeout(function () { pull((attempt || 0) + 1); }, 500); return; }
    sb.auth.getSession().then(function (res) {
      var s = res && res.data && res.data.session; if (!s || !s.user) return;
      uid = s.user.id;
      // ander account op dit apparaat? Dan niet de voortgang van de vorige gebruiker meenemen
      var prev = LS.getItem(UIDK);
      if (prev && prev !== uid) { keys().forEach(function (k) { oRem.call(LS, k); }); setMeta({}); }
      return sb.from('exam_progress').select('progress').eq('user_id', uid).eq('exam_key', ROW).maybeSingle().then(function (r) {
        if (r && r.error) return;   // bij een fout niets overschrijven; lokaal blijft gewoon werken
        var remote = (r && r.data && r.data.progress && r.data.progress.k) || {}, local = localBundle(), m = meta(), changed = [], diffRemote = false;
        var seen = {};
        Object.keys(local).concat(Object.keys(remote)).forEach(function (k) {
          if (!own(k) || seen[k]) return; seen[k] = 1;
          var mg = merge(k, local[k], remote[k]); if (!mg) return;
          if (!local[k] || !same(local[k].v, mg.v)) {
            if (mg.v == null) oRem.call(LS, k); else oSet.call(LS, k, JSON.stringify(mg.v));
            changed.push(k);
          }
          if (!remote[k] || !same(remote[k].v, mg.v)) diffRemote = true;
          m[k] = mg.ts;
        });
        setMeta(m); try { oSet.call(LS, UIDK, uid); } catch (e) {}
        ready = true;
        if (diffRemote) push();
        if (changed.length && typeof window.anatSyncApply === 'function') { try { window.anatSyncApply(changed); } catch (e) {} }
      });
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { pull(0); }); else pull(0);
})();
