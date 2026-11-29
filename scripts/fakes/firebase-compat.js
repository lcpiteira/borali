// Firebase "compat" falso, em memória, só para pré-visualizações (claude-issue-kit).
// Substitui firebase-app-compat.js; os scripts auth/database compat são servidos vazios.
// Lê window.__FAKE_FIREBASE__ = { user: {uid, displayName, email, photoURL} | null, data: { ...árvore RTDB } }.
// Cobre: initializeApp, auth() (onAuthStateChanged, signIn*, signOut, setPersistence, ...),
// database() (ref, child, on/once/off 'value' e 'child_added', set, update multi-caminho, push, remove,
// transaction, orderByChild/equalTo/limitTo*), ServerValue.TIMESTAMP/increment.
(function () {
  'use strict';
  var cfg = window.__FAKE_FIREBASE__ || {};
  var root = clone(cfg.data || {});
  var listeners = [];
  var pushCounter = 0;

  function clone(v) { return v == null ? null : JSON.parse(JSON.stringify(v)); }
  function split(p) { return String(p || '').split('/').filter(Boolean); }
  function join(parts) { return parts.join('/'); }
  function resolveServer(v) {
    if (v && typeof v === 'object') {
      if (v['.sv'] === 'timestamp') return Date.now();
      if (v['.sv'] && v['.sv'].increment !== undefined) return v;
      var o = Array.isArray(v) ? [] : {};
      Object.keys(v).forEach(function (k) { var r = resolveServer(v[k]); if (r !== null && r !== undefined) o[k] = r; });
      return Object.keys(o).length ? o : null;
    }
    return v === undefined ? null : v;
  }
  function getAt(parts) {
    var n = root;
    for (var i = 0; i < parts.length; i++) {
      if (n == null || typeof n !== 'object') return null;
      n = n[parts[i]];
    }
    return n === undefined ? null : n;
  }
  function setAt(parts, value) {
    if (!parts.length) { root = value == null ? {} : value; return; }
    var prev = getAt(parts);
    if (value && typeof value === 'object' && value['.sv'] && value['.sv'].increment !== undefined) {
      value = (typeof prev === 'number' ? prev : 0) + value['.sv'].increment;
    }
    var n = root;
    for (var i = 0; i < parts.length - 1; i++) {
      if (n[parts[i]] == null || typeof n[parts[i]] !== 'object') n[parts[i]] = {};
      n = n[parts[i]];
    }
    if (value == null) delete n[parts[parts.length - 1]];
    else n[parts[parts.length - 1]] = value;
    prune(parts);
  }
  function prune(parts) {
    for (var len = parts.length - 1; len > 0; len--) {
      var p = parts.slice(0, len), v = getAt(p);
      if (v && typeof v === 'object' && !Object.keys(v).length) setAt(p, null); else break;
    }
  }
  function related(a, b) {
    var n = Math.min(a.length, b.length);
    for (var i = 0; i < n; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function notify(changed) {
    listeners.slice().forEach(function (l) {
      if (!related(l.ref._parts, changed)) return;
      var cur = JSON.stringify(l.ref._query(getAt(l.ref._parts)));
      if (l.event === 'value') {
        if (cur !== l.last) { l.last = cur; setTimeout(function () { l.fn(l.ref._snap()); }, 0); }
      } else if (l.event === 'child_added') {
        var val = l.ref._query(getAt(l.ref._parts)) || {};
        Object.keys(val).forEach(function (k) {
          if (!l.seen[k]) { l.seen[k] = true; setTimeout(function () { l.fn(new Snapshot(l.ref.child(k), val[k])); }, 0); }
        });
      }
    });
  }

  function Snapshot(ref, value) {
    this.ref = ref;
    this.key = ref.key;
    this._v = value === undefined ? null : clone(value);
  }
  Snapshot.prototype.val = function () { return clone(this._v); };
  Snapshot.prototype.exportVal = Snapshot.prototype.val;
  Snapshot.prototype.exists = function () { return this._v !== null; };
  Snapshot.prototype.child = function (p) {
    var v = this._v; split(p).forEach(function (k) { v = v && typeof v === 'object' ? v[k] : null; });
    return new Snapshot(this.ref.child(p), v === undefined ? null : v);
  };
  Snapshot.prototype.hasChild = function (p) { return this.child(p).exists(); };
  Snapshot.prototype.hasChildren = function () { return !!this._v && typeof this._v === 'object' && Object.keys(this._v).length > 0; };
  Snapshot.prototype.numChildren = function () { return this._v && typeof this._v === 'object' ? Object.keys(this._v).length : 0; };
  Snapshot.prototype.forEach = function (fn) {
    if (!this._v || typeof this._v !== 'object') return false;
    var keys = this._order || Object.keys(this._v).sort();
    for (var i = 0; i < keys.length; i++) if (fn(this.child(keys[i])) === true) return true;
    return false;
  };
  Snapshot.prototype.toJSON = Snapshot.prototype.val;

  function Ref(path, q) {
    this._parts = split(path);
    this._q = q || {};
    this.key = this._parts.length ? this._parts[this._parts.length - 1] : null;
  }
  Object.defineProperty(Ref.prototype, 'parent', { get: function () { return this._parts.length ? new Ref(join(this._parts.slice(0, -1))) : null; } });
  Object.defineProperty(Ref.prototype, 'root', { get: function () { return new Ref(''); } });
  Ref.prototype.toString = function () { return 'https://fake.firebaseio.local/' + join(this._parts); };
  Ref.prototype.child = function (p) { return new Ref(join(this._parts.concat(split(p)))); };
  Ref.prototype._with = function (k, v) { var q = Object.assign({}, this._q); q[k] = v; return new Ref(join(this._parts), q); };
  Ref.prototype.orderByChild = function (c) { return this._with('orderByChild', c); };
  Ref.prototype.orderByKey = function () { return this._with('orderByKey', true); };
  Ref.prototype.orderByValue = function () { return this._with('orderByValue', true); };
  Ref.prototype.equalTo = function (v) { return this._with('equalTo', v); };
  Ref.prototype.startAt = function (v) { return this._with('startAt', v); };
  Ref.prototype.endAt = function (v) { return this._with('endAt', v); };
  Ref.prototype.limitToLast = function (n) { return this._with('limitToLast', n); };
  Ref.prototype.limitToFirst = function (n) { return this._with('limitToFirst', n); };
  Ref.prototype._sortVal = function (val, k) {
    var q = this._q;
    if (q.orderByChild) return val[k] && typeof val[k] === 'object' ? val[k][q.orderByChild] : undefined;
    if (q.orderByValue) return val[k];
    return k;
  };
  Ref.prototype._keys = function (val) {
    var self = this, q = this._q;
    if (!val || typeof val !== 'object' || !Object.keys(q).length) return null;
    var keys = Object.keys(val).sort(function (a, b) {
      var x = self._sortVal(val, a), y = self._sortVal(val, b);
      return x === y ? (a < b ? -1 : 1) : x == null ? -1 : y == null ? 1 : x < y ? -1 : 1;
    });
    keys = keys.filter(function (k) {
      var s = self._sortVal(val, k);
      if (q.equalTo !== undefined && s !== q.equalTo) return false;
      if (q.startAt !== undefined && s < q.startAt) return false;
      if (q.endAt !== undefined && s > q.endAt) return false;
      return true;
    });
    if (q.limitToLast) keys = keys.slice(-q.limitToLast);
    if (q.limitToFirst) keys = keys.slice(0, q.limitToFirst);
    return keys;
  };
  Ref.prototype._query = function (val) {
    var keys = this._keys(val);
    if (!keys) return val;
    var o = {}; keys.forEach(function (k) { o[k] = val[k]; });
    return keys.length ? o : null;
  };
  Ref.prototype._snap = function () {
    var val = getAt(this._parts), s = new Snapshot(this, this._query(val));
    var keys = this._keys(val); if (keys) s._order = keys;
    return s;
  };
  Ref.prototype.on = function (event, fn, cancel, ctx) {
    if (typeof cancel === 'object') ctx = cancel;
    var bound = ctx ? fn.bind(ctx) : fn;
    var l = { ref: this, event: event, fn: bound, orig: fn, seen: {}, last: undefined };
    listeners.push(l);
    var self = this;
    if (event === 'value') {
      l.last = JSON.stringify(self._query(getAt(self._parts)));
      setTimeout(function () { if (listeners.indexOf(l) >= 0) bound(self._snap()); }, 0);
    } else if (event === 'child_added') {
      notify(this._parts);
    }
    return fn;
  };
  Ref.prototype.off = function (event, fn) {
    var self = this;
    listeners = listeners.filter(function (l) {
      return !(join(l.ref._parts) === join(self._parts) && (!event || l.event === event) && (!fn || l.orig === fn));
    });
  };
  Ref.prototype.once = function (event, fn) {
    var snap = this._snap();
    return new Promise(function (resolve) {
      setTimeout(function () { if (typeof fn === 'function') fn(snap); resolve(snap); }, 0);
    });
  };
  Ref.prototype.get = function () { return this.once('value'); };
  Ref.prototype.set = function (value, cb) {
    setAt(this._parts, resolveServer(clone(value)));
    notify(this._parts);
    return done(cb);
  };
  Ref.prototype.update = function (values, cb) {
    var self = this;
    Object.keys(values || {}).forEach(function (k) {
      var parts = self._parts.concat(split(k));
      setAt(parts, resolveServer(clone(values[k])));
      notify(parts);
    });
    return done(cb);
  };
  Ref.prototype.remove = function (cb) { return this.set(null, cb); };
  Ref.prototype.push = function (value, cb) {
    var key = '-Fake' + Date.now().toString(36) + (++pushCounter).toString(36).padStart(4, '0');
    var ref = this.child(key);
    var p = value === undefined ? Promise.resolve(ref) : ref.set(value, cb).then(function () { return ref; });
    ref.then = p.then.bind(p);
    ref.catch = p.catch.bind(p);
    return ref;
  };
  Ref.prototype.transaction = function (fn, cb) {
    var cur = clone(getAt(this._parts));
    var next = fn(cur);
    var committed = next !== undefined;
    if (committed) this.set(next);
    var snap = this._snap();
    if (typeof cb === 'function') setTimeout(function () { cb(null, committed, snap); }, 0);
    return Promise.resolve({ committed: committed, snapshot: snap });
  };
  Ref.prototype.onDisconnect = function () {
    var ok = function () { return Promise.resolve(); };
    return { set: ok, update: ok, remove: ok, cancel: ok };
  };
  function done(cb) {
    return new Promise(function (resolve) { setTimeout(function () { if (typeof cb === 'function') cb(null); resolve(); }, 0); });
  }

  // ---------- Auth ----------
  function makeUser(u) {
    if (!u) return null;
    var user = Object.assign({ uid: 'preview-user', displayName: 'Utilizador', email: 'preview@example.com', photoURL: '', emailVerified: true, providerData: [] }, u);
    user.updateProfile = function (p) { Object.assign(user, p); return Promise.resolve(); };
    user.getIdToken = function () { return Promise.resolve('fake-token'); };
    user.reload = function () { return Promise.resolve(); };
    user.delete = function () { return Promise.resolve(); };
    return user;
  }
  var authListeners = [];
  var authObj = {
    currentUser: makeUser(cfg.user),
    onAuthStateChanged: function (fn) {
      authListeners.push(fn);
      setTimeout(function () { fn(authObj.currentUser); }, 0);
      return function () { authListeners = authListeners.filter(function (f) { return f !== fn; }); };
    },
    setPersistence: function () { return Promise.resolve(); },
    useDeviceLanguage: function () {},
    signOut: function () { return setUser(null); },
    signInWithCredential: function () { return setUser(cfg.user || {}).then(cred); },
    signInWithPopup: function () { return setUser(cfg.user || {}).then(cred); },
    signInWithRedirect: function () { return setUser(cfg.user || {}).then(function () {}); },
    getRedirectResult: function () { return Promise.resolve({ user: null }); },
    signInWithEmailAndPassword: function (email) { return setUser(Object.assign({}, cfg.user, { email: email })).then(cred); },
    createUserWithEmailAndPassword: function (email) { return setUser(Object.assign({}, cfg.user, { email: email })).then(cred); },
    signInAnonymously: function () { return setUser({ uid: 'anon', isAnonymous: true }).then(cred); },
    sendPasswordResetEmail: function () { return Promise.resolve(); },
    sendSignInLinkToEmail: function () { return Promise.resolve(); },
  };
  function setUser(u) {
    authObj.currentUser = makeUser(u);
    authListeners.forEach(function (fn) { setTimeout(function () { fn(authObj.currentUser); }, 0); });
    return Promise.resolve();
  }
  function cred() { return { user: authObj.currentUser }; }

  var dbObj = {
    ref: function (p) { return new Ref(p); },
    refFromURL: function (u) { return new Ref(String(u).replace(/^https?:\/\/[^/]+\/?/, '')); },
    goOnline: function () {}, goOffline: function () {},
  };
  function database() { return dbObj; }
  database.ServerValue = { TIMESTAMP: { '.sv': 'timestamp' }, increment: function (n) { return { '.sv': { increment: n } }; } };
  function auth() { return authObj; }
  function GoogleAuthProvider() { this.addScope = function () { return this; }; this.setCustomParameters = function () { return this; }; }
  GoogleAuthProvider.credential = function () { return { providerId: 'google.com' }; };
  GoogleAuthProvider.PROVIDER_ID = 'google.com';
  auth.GoogleAuthProvider = GoogleAuthProvider;
  auth.EmailAuthProvider = { credential: function () { return {}; } };
  auth.Auth = { Persistence: { LOCAL: 'local', SESSION: 'session', NONE: 'none' } };

  var app = { name: '[DEFAULT]', options: {}, auth: auth, database: database };
  window.firebase = {
    apps: [],
    initializeApp: function (opts) { app.options = opts || {}; window.firebase.apps = [app]; return app; },
    app: function () { return app; },
    auth: auth,
    database: database,
    __fake: { tree: function () { return clone(root); } },
  };
})();
