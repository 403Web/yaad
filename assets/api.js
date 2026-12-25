/* API client, session data and server-synced time. Shared by every page. */
(function () {
  'use strict';
  var C = window.YAAD = Object.assign({ apiBase: '', baseUrl: '', lockLettersUntilNowruz: true }, window.YAAD || {});
  /* Dev: the backend allows the origin written in baseUrl. 127.0.0.1 and localhost are DIFFERENT origins
     (CORS fails and localStorage is separate), so move to the one from baseUrl before doing anything. */
  try {
    var bu = new URL(C.baseUrl), loop = /^(localhost|127\.0\.0\.1)$/;
    if (loop.test(bu.hostname) && loop.test(location.hostname) && bu.hostname !== location.hostname) {
      location.replace(bu.protocol + '//' + bu.hostname + (location.port ? ':' + location.port : '') + location.pathname + location.search + location.hash);
      return;
    }
    /* Production: www / non-www and http / https are different origins too, each with its own saved login. */
    var bare = function (h) { return h.replace(/^www\./, ''); };
    if (!loop.test(bu.hostname) && /^https?:$/.test(location.protocol) && bare(bu.hostname) === bare(location.hostname) && bu.origin !== location.origin) {
      location.replace(bu.origin + location.pathname + location.search + location.hash);
      return;
    }
  } catch (e) {}
  var TK = 'yaad.token', UK = 'yaad.user';
  var store = {
    get: function (k) {
      try { return localStorage.getItem(k) || sessionStorage.getItem(k); } catch (e) { return null; }
    },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { try { sessionStorage.setItem(k, v); } catch (x) {} } },
    del: function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
      try { sessionStorage.removeItem(k); } catch (e) {}
    }
  };
  var Y = window.Yaad = { config: C };
  /* Login trail kept across pages (never the token). Read it with: localStorage.getItem('yaad.log') */
  Y.log = function (event) {
    try {
      var list = JSON.parse(localStorage.getItem('yaad.log') || '[]');
      list.push(new Date().toISOString().slice(11, 19) + ' ' + location.origin + location.pathname + ' ' + event + ' | token saved: ' + !!store.get(TK));
      localStorage.setItem('yaad.log', JSON.stringify(list.slice(-40)));
    } catch (e) {}
  };
  Y.log('page opened');

  /* ---- mapped account data ---- */
  function normalizeUser(user, fallback) {
    user = user && typeof user === 'object' ? user : {};
    fallback = fallback && typeof fallback === 'object' ? fallback : {};
    var nestedSofre = user.sofre && typeof user.sofre === 'object' ? user.sofre : {};
    return {
      id: user.id != null ? user.id : (user.user_id != null ? user.user_id : null),
      public_ref: user.public_ref || user.sofre_public_ref || nestedSofre.public_ref || fallback.public_ref || null,
      email: user.email || fallback.email || null,
      name: user.name || fallback.name || null
    };
  }
  Y.auth = {
    get token() { return store.get(TK); },
    get user() {
      try { return normalizeUser(JSON.parse(store.get(UK) || 'null')); }
      catch (e) { return normalizeUser(null); }
    },
    get userId() { return this.user.id; },
    get publicRef() { return this.user.public_ref; },
    get email() { return this.user.email; },
    get name() { return this.user.name; },
    save: function (token, user, fallback) {
      if (!token) return false;
      var isNew = store.get(TK) !== token;
      store.set(TK, token);
      if (isNew) Y.log('login saved');
      store.set(UK, JSON.stringify(normalizeUser(user, fallback)));
      document.dispatchEvent(new Event('yaad:signedin'));
      return true;
    },
    saveResponse: function (data, fallback) {
      data = data && typeof data === 'object' ? data : {};
      var user = (data.auth && data.auth.user) || data.user || data;   // the API returns the account in auth.user
      return this.save(data.token, user, fallback);
    },
    /* Every API response says who the server thinks we are: keep the saved account equal to it. */
    sync: function (user) {
      if (!user || !store.get(TK)) return;
      var current = this.user, next = JSON.stringify(normalizeUser(user, current));
      if (next === JSON.stringify(current)) return;   // announce real changes only
      store.set(UK, next);
      document.dispatchEvent(new Event('yaad:signedin'));
    },
    /* Sign out / delete account / invalid token: forget everything about the user (both storages). */
    clear: function (reason) {
      Y.log('login removed: ' + (reason || 'unknown'));
      store.del(TK); store.del(UK);
      try { Object.keys(localStorage).concat(Object.keys(sessionStorage)).forEach(function (k) {
        if (/^yaad\.(token|user|checked|letters|l\.)/.test(k)) { localStorage.removeItem(k); sessionStorage.removeItem(k); }
      }); } catch (e) {}
      document.dispatchEvent(new Event('yaad:signedout'));
    }
  };

  /* ---- requests ---- */
  var DEFAULTS = { 400: 'درخواست نامعتبر است.', 401: 'لطفاً دوباره وارد شو.', 403: 'اجازه‌ی این کار رو نداری.', 404: 'پیدا نشد.',
                   429: 'یه چند دیقه وایسا زیاد تلاش کردی' };
  function ApiError(status, message, network) { this.status = status; this.message = message; this.network = !!network; }
  Y.ApiError = ApiError;

  function altBase(b) {
    var m = /^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?$/.exec(b);
    return m ? m[1] + (m[2] === 'localhost' ? '127.0.0.1' : 'localhost') + (m[3] || '') : null;
  }

  /* ---- load balancing ----
     A tab stays on one server (kept across pages) until that server fails.
     GET/HEAD move on to the next server; writes are sent once, so nothing is saved twice. */
  var SK = 'yaad.server', healthy = {};
  function servers() {
    var list = (C.apiServers || []).length ? C.apiServers : [C.apiBase || ''];
    list = list.map(function (s) { return String(s).replace(/\/$/, ''); });
    if (list.length === 1 && altBase(list[0])) list.push(altBase(list[0]));
    return list;
  }
  function candidates() {
    var list = servers(), current = null;
    try { current = sessionStorage.getItem(SK); } catch (e) {}
    var rest = list.filter(function (s) { return s !== current; }).sort(function () { return Math.random() - 0.5; });
    return list.indexOf(current) === -1 ? rest : [current].concat(rest);
  }
  function remember(server) { try { sessionStorage.setItem(SK, server); } catch (e) {} }
  async function timedFetch(url, init, ms) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, ms);
    try { return await fetch(url, Object.assign({}, init, { signal: controller.signal })); }
    finally { clearTimeout(timer); }
  }
  async function findHealthy(list) {
    for (var i = 0; i < Math.min(list.length, 3); i++) {
      if (healthy[list[i]] > Date.now()) return list[i];
      try {
        var res = await timedFetch(list[i] + '/v1/healthz/', { cache: 'no-store' }, 4000);
        if (res.ok && (await res.json()).status === 'ok') { healthy[list[i]] = Date.now() + 30000; return list[i]; }
      } catch (e) {}
    }
    return list[0];
  }
  async function balancedFetch(path, init) {
    var list = candidates(), method = init.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') list = [list.length > 1 ? await findHealthy(list) : list[0]];
    for (var i = 0; i < list.length; i++) {
      var last = i === list.length - 1;
      var started = performance.now();
      try {
        var res = await timedFetch(list[i] + path, init, last ? 70000 : 10000);
        if ([502, 503, 504].indexOf(res.status) !== -1) {
          delete healthy[list[i]];
          if (!last) continue;
        } else remember(list[i]);
        res.startedAt = started;   // for the server clock: time of the attempt that answered
        return res;
      } catch (e) {
        delete healthy[list[i]];
        if (last) throw e;
      }
    }
  }

  /* opts: {method, body, auth}. Resolves {status, data, url, redirected}, rejects ApiError. */
  Y.api = async function (path, opts) {
    opts = opts || {};
    var headers = { Accept: 'application/json' }, init = { method: opts.method || 'GET', headers: headers };
    if (opts.cache) init.cache = opts.cache;
    if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    /* The token goes with every request, so all pages ask as the same user. The login steps are the exception:
       a dead token there would make the server refuse the sign-in itself. */
    var useAuth = opts.auth !== false && !opts.token && !/^\/v1\/auth\/(register|signin|verify-code)\//.test(path);
    var needsAuth = /^\/v1\/(my-sofre|auth\/(change-name|signout|delete-account))\//.test(path);
    if (useAuth && Y.auth.token) headers.Authorization = 'Token ' + Y.auth.token;
    if (opts.token) headers.Authorization = 'Token ' + opts.token;   // checking a new token before saving it
    var sentToken = useAuth ? Y.auth.token : null;
    var res, requestStartedAt, responseReceivedAt, lastErr = null;
    try {
      res = await balancedFetch(path, init);
      responseReceivedAt = performance.now();
      requestStartedAt = res.startedAt;
    } catch (e) { lastErr = e; }
    if (!res) {
      console.warn('[Yaad] cannot reach ' + servers().join(' or ') + path + ' from ' + location.origin +
        ' - is the backend running, and does its CORS setting allow this origin and the Authorization header?', lastErr);
      throw new ApiError(0, 'نمیتونیم به سرور وصل بشیم :( نتتو یه چک بکن', true);
    }
    var data = null;
    if (res.status !== 204) { try { data = await res.json(); } catch (e) {} }
    /* data.auth = {status, user}. It only describes us if this request carried the token we still hold. */
    var info = data && data.auth;
    if (info && sentToken && Y.auth.token === sentToken) {
      if (info.status) Y.auth.sync(info.user);   // "false" never signs out: only a 401 from change-name does
    }
    if (res.ok) {
      if (data && typeof data === 'object' && (data.server_time || data.local_time || data.local_now || data.sal_tahvil_time)) {
        Y.clock.sync(data, requestStartedAt, responseReceivedAt, path);
      }
      return { status: res.status, data: data, url: res.url, redirected: res.redirected };
    }
    /* A 401 from one endpoint is not proof that the token is dead: confirm it before signing out. */
    var sessionValid = false;
    /* Another request already dropped or replaced this token while we were waiting: just ask again. */
    if (res.status === 401 && sentToken && Y.auth.token !== sentToken && !needsAuth) return Y.api(path, opts);
    if (res.status === 401 && sentToken && Y.auth.token === sentToken) {
      var dead = path === '/v1/auth/change-name/' && init.method === 'GET';
      if (!dead) {
        try {
          var probe = await balancedFetch('/v1/auth/change-name/',
            { headers: { Accept: 'application/json', Authorization: 'Token ' + sentToken }, cache: 'no-store' });
          dead = probe.status === 401;
          sessionValid = probe.ok;
        } catch (e) { /* cannot check: keep the session */ }
      }
      if (dead && Y.auth.token === sentToken) Y.auth.clear('server answered 401 on ' + path);
      if (dead && !needsAuth) return Y.api(path, Object.assign({}, opts, { auth: false }));   // public data: ask again as a visitor
      console.warn('[Yaad] 401 from ' + path + (dead ? ': the server rejects this token' : ': session kept, check this endpoint on the backend'));
    }
    var d = data && typeof data.detail === 'string' && data.detail;
    var err = new ApiError(res.status, d || (res.status >= 500 ? 'یه مشکل داریم تقصیر ماست :( یکم صبر کن' : DEFAULTS[res.status] || 'خطایی رخ داد.'), false);
    err.sessionValid = sessionValid;
    throw err;
  };

  /* ---- session check: ask the server whenever needed, retry while it can't answer (like the timer) ---- */
  var checking = null, checkingToken = null, retryTimer = null, retryMs = 2000;
  Y.checkSession = function () {   // -> true (signed in) | false (signed out) | null (server could not say)
    var token = Y.auth.token;
    clearTimeout(retryTimer);
    if (!token) return Promise.resolve(false);
    if (checking && checkingToken === token) return checking;   // one request at a time, never a stale one
    checkingToken = token;
    var p = checking = Y.api('/v1/auth/change-name/', { auth: true, cache: 'no-store' }).then(function (r) {
      if (Y.auth.token !== token) return null;
      if (!r.data || typeof r.data.name !== 'string') throw new Error('no name in response');
      retryMs = 2000;
      var u = Y.auth.user;
      Y.auth.save(token, { id: u.id, email: u.email, public_ref: u.public_ref, name: r.data.name });   // fires yaad:signedin
      return true;
    }).catch(function (x) {
      if (x.status === 401) return false;   // Y.api has already signed us out
      if (Y.auth.token === token) {
        retryTimer = setTimeout(Y.checkSession, retryMs); retryMs = Math.min(retryMs * 2, 30000);
      }
      return null;
    }).then(function (result) { if (checking === p) checking = null; return result; });
    return p;
  };

  /* ---- server time map ----
     Absolute values come only from API payloads. performance.now() is used only
     to advance a returned server timestamp between synchronizations. */
  var serverEpoch = null, localEpoch = null, targetEpoch = null;
  var serverAnchor = null, localAnchor = null;
  var lastServerSyncAt = -Infinity, lastLocalSyncAt = -Infinity, subscribers = [];
  function monoNow() { return performance.now(); }
  function estimate(epoch, anchor, mono) {
    return epoch === null || anchor === null ? null : epoch + Math.max(0, (mono == null ? monoNow() : mono) - anchor);
  }
  function parseTime(value) {
    if (typeof value !== 'string') return null;
    var parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  Y.clock = {
    get synced() { return serverEpoch !== null && targetEpoch !== null; },
    get targetTime() { return targetEpoch; },
    now: function () { return estimate(serverEpoch, serverAnchor); },
    localNow: function () { return estimate(localEpoch, localAnchor); },
    get serverTime() { return estimate(serverEpoch, serverAnchor); },
    get localTime() { return estimate(localEpoch, localAnchor); },
    get salTahvilTime() { return targetEpoch; },
    get snapshot() {
      return {
        server_time: estimate(serverEpoch, serverAnchor),
        local_time: estimate(localEpoch, localAnchor),
        sal_tahvil_time: targetEpoch
      };
    },
    sync: function (payload, requestStartedAt, responseReceivedAt, path) {
      if (!payload || typeof payload !== 'object') return;
      var started = Number.isFinite(requestStartedAt) ? requestStartedAt : monoNow();
      var received = Number.isFinite(responseReceivedAt) ? responseReceivedAt : monoNow();
      var midpoint = started + Math.max(0, received - started) / 2;
      var isLocalEndpoint = typeof path === 'string' && path.indexOf('/v1/server-time/local-now/') === 0;
      var serverValue = parseTime(payload.server_time);
      var localValue = parseTime(payload.local_time || payload.local_now);
      var targetValue = parseTime(payload.sal_tahvil_time);

      if (serverValue !== null && started >= lastServerSyncAt) {
        serverEpoch = serverValue; serverAnchor = midpoint; lastServerSyncAt = started;
      }
      if (localValue === null && isLocalEndpoint) localValue = serverValue;
      if (localValue !== null && started >= lastLocalSyncAt) {
        localEpoch = localValue; localAnchor = midpoint; lastLocalSyncAt = started;
      }
      if (targetValue !== null) targetEpoch = targetValue;
      subscribers.forEach(function (fn) { try { fn(); } catch (e) {} });
    },
    onSync: function (fn) { if (typeof fn === 'function') subscribers.push(fn); }
  };
  Y.isNowruz = function () {
    var now = Y.clock.now(), target = Y.clock.targetTime;
    return now !== null && target !== null && now >= target;
  };
})();
