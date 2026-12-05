/* Epicure admin: the live reads and the one write (hub.config.js `after`). Public page code: it holds no data.
 *
 *   window.EpiStore
 *     online                 true on the published hub, signed in as an admin; a local preview reads nothing
 *     state                  'local' | 'loading' | 'ready' | 'error' (sign-in or the switches could not be read); error
 *                            holds the reason. A list read that fails returns {error} in place of its list.
 *     features()             config/features as {meals, wine, updated_at (ms), updated_by}, or null (no document: both on)
 *     setFeatures(patch)     write the switches; the rules check the keys, the types, the time and the email
 *     usage()                usage/{day} for the last 30 days, newest first: [{day, recipes, cap, meals, meal_cap}]
 *     nodes(type)            kg_nodes of one type, newest first (at most 100), or null while loading
 *     events()               kg_events, newest first (at most 200), or null while loading
 *     node(id)               one node, null while loading, false if there is none
 *     links(id)              {out: [edge], in: [edge]} of a node, or null while loading
 *     refresh()              forget what was read and read it again
 *
 * Reads go through the chassis sign-in store (HubAuth.firebase(): same app, same account), under
 * firebase/firestore.rules: an account whose `role` claim is admin reads kg_*, usage and config/features, and may write
 * config/features. Each read happens once and redraws the screen when it lands (Hub.render()); the switches are live. */
(function () {
  var H = window.Hub, A = window.HubAuth;
  var online = !!(window.HUB_GATED && A && A.user && A.canRead && A.canRead());
  var FS = null, cache = {}, feats = { doc: undefined }, ready = null;
  var api = window.EpiStore = { online: online, state: online ? 'loading' : 'local', error: '' };
  var ms = function (v) { return v && typeof v.toMillis === 'function' ? v.toMillis() : (typeof v === 'number' ? v : null); };
  var plain = function (d) {
    var x = Object.assign({ id: d.id }, d.data());
    ['created', 'at', 'updated', 'updated_at'].forEach(function (k) { if (x[k] != null) x[k] = ms(x[k]); });
    return x;
  };
  var fail = function (e) { api.state = 'error'; api.error = (e && (e.code || e.message)) || String(e); console.error('[store]', e); H.render(); };

  /* one read per key: null until it lands, then the value, or {error} if it failed (that page says why) */
  function once(key, read) {
    if (key in cache) return cache[key];
    cache[key] = null;
    if (!online) return null;
    ready.then(read).then(function (v) { cache[key] = v; H.render(); }, function (e) {
      console.error('[store]', key, e); cache[key] = { error: (e && (e.code || e.message)) || String(e) }; H.render();
    });
    return null;
  }

  api.features = function () { return feats.doc === undefined ? null : feats.doc; };
  api.featuresLoaded = function () { return feats.doc !== undefined; };
  api.setFeatures = function (patch) {
    if (!FS) return Promise.reject(new Error('not signed in'));
    var cur = feats.doc || {}, Fs = FS.Fs;
    var next = { meals: cur.meals !== false, wine: cur.wine !== false };
    Object.keys(patch).forEach(function (k) { if (k in next) next[k] = !!patch[k]; });
    return Fs.setDoc(Fs.doc(FS.db, 'config', 'features'),
      { meals: next.meals, wine: next.wine, updated_at: Fs.serverTimestamp(), updated_by: A.user.email });
  };
  api.usage = function () {
    return once('usage', function () {
      /* the last 30 days by id (yyyy-mm-dd), an ascending range Firestore indexes by itself; newest first here */
      var Fs = FS.Fs, from = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);
      return Fs.getDocs(Fs.query(Fs.collection(FS.db, 'usage'), Fs.where(Fs.documentId(), '>=', from)))
        .then(function (s) { var o = []; s.forEach(function (d) { o.push(Object.assign({ day: d.id }, plain(d))); }); return o.reverse(); });
    });
  };
  api.nodes = function (type) {
    return once('nodes:' + type, function () {
      var Fs = FS.Fs;
      return Fs.getDocs(Fs.query(Fs.collection(FS.db, 'kg_nodes'), Fs.where('type', '==', type), Fs.orderBy('created', 'desc'), Fs.limit(100)))
        .then(function (s) { var o = []; s.forEach(function (d) { o.push(plain(d)); }); return o; });
    });
  };
  api.events = function () {
    return once('events', function () {
      var Fs = FS.Fs;
      return Fs.getDocs(Fs.query(Fs.collection(FS.db, 'kg_events'), Fs.orderBy('at', 'desc'), Fs.limit(200)))
        .then(function (s) { var o = []; s.forEach(function (d) { o.push(plain(d)); }); return o; });
    });
  };
  api.node = function (id) {
    return once('node:' + id, function () {
      return FS.Fs.getDoc(FS.Fs.doc(FS.db, 'kg_nodes', id)).then(function (d) { return d.exists() ? plain(d) : false; });
    });
  };
  api.links = function (id) {
    return once('links:' + id, function () {
      var Fs = FS.Fs, col = Fs.collection(FS.db, 'kg_edges'), all = function (s) { var o = []; s.forEach(function (d) { o.push(plain(d)); }); return o; };
      return Promise.all([Fs.getDocs(Fs.query(col, Fs.where('from', '==', id), Fs.limit(300))),
                          Fs.getDocs(Fs.query(col, Fs.where('to', '==', id), Fs.limit(300)))])
        .then(function (r) { return { out: all(r[0]), in: all(r[1]) }; });
    });
  };
  api.refresh = function () { cache = {}; api.state = online ? 'ready' : 'local'; api.error = ''; H.render(); };

  if (!online) return;
  ready = A.firebase().then(function (fb) { return fb.sdk('firestore').then(function (Fs) {
    var db = Fs.getFirestore(fb.app), cfg = window.FIREBASE_CONFIG || {}, emu = cfg.emulator === true ? {} : cfg.emulator;
    if (emu) Fs.connectFirestoreEmulator(db, '127.0.0.1', emu.firestore || 8080);   /* local checks only; publish refuses such a config */
    FS = { Fs: Fs, db: db };
  }); });
  ready.then(function () {
    api.state = 'ready';
    FS.Fs.onSnapshot(FS.Fs.doc(FS.db, 'config', 'features'), function (d) {
      feats.doc = d.exists() ? plain(d) : null; H.render();
    }, fail);
  }, fail);
})();
