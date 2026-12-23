/* API client, session storage and server-synced clock. Shared by every page. */
(function () {
  'use strict';
  var C = window.YAAD = Object.assign({ apiBase: '', nowruzAt: '2027-03-20T20:25:00Z', lockLettersUntilNowruz: true }, window.YAAD || {});
  var TK = 'yaad.token', UK = 'yaad.user', OK = 'yaad.clockOffset';
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var Y = window.Yaad = { config: C };

  /* ---- session ---- */
  Y.auth = {
    get token() { return store.get(TK); },
    get user() { try { return JSON.parse(store.get(UK) || 'null'); } catch (e) { return null; } },
    save: function (token, user) { store.set(TK, token); store.set(UK, JSON.stringify(user || null)); },
    clear: function () { store.del(TK); store.del(UK); document.dispatchEvent(new Event('yaad:signedout')); }
  };

  /* ---- requests ---- */
  var DEFAULTS = { 400: 'درخواست نامعتبر است.', 401: 'لطفاً دوباره وارد شو.', 403: 'اجازه‌ی این کار رو نداری.', 404: 'پیدا نشد.',
                   429: 'درخواست‌ها زیاد بود؛ کمی بعد دوباره تلاش کن.' };
  function ApiError(status, message, network) { this.status = status; this.message = message; this.network = !!network; }
  Y.ApiError = ApiError;

  /* opts: {method, body, auth}. Resolves {status, data, url, redirected}, rejects ApiError. */
  Y.api = async function (path, opts) {
    opts = opts || {};
    var headers = { Accept: 'application/json' }, init = { method: opts.method || 'GET', headers: headers };
    if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    if (opts.auth && Y.auth.token) headers.Authorization = 'Token ' + Y.auth.token;
    var res;
    try { res = await fetch(String(C.apiBase || '').replace(/\/$/, '') + path, init); }
    catch (e) { throw new ApiError(0, 'ارتباط با سرور برقرار نشد؛ اتصال اینترنتت رو بررسی کن.', true); }
    var data = null;
    if (res.status !== 204) { try { data = await res.json(); } catch (e) {} }
    if (res.ok) return { status: res.status, data: data, url: res.url, redirected: res.redirected };
    if (res.status === 401 && opts.auth) Y.auth.clear();
    var d = data && typeof data.detail === 'string' && data.detail;
    throw new ApiError(res.status, d || (res.status >= 500 ? 'مشکلی در سرور پیش اومد؛ بعداً دوباره تلاش کن.' : DEFAULTS[res.status] || 'خطایی رخ داد.'), false);
  };

  /* ---- clock: built ONLY from the server_time of API responses (nothing is stored, no device-clock fallback) ---- */
  store.del(OK);                       // drop any offset saved by an older version
  var offset = null, subs = [];
  Y.clock = {
    get synced() { return offset !== null; },
    now: function () { return offset === null ? null : Date.now() + offset; },   // null until the first server_time arrives
    sync: function (serverTime) {
      var t = Date.parse(serverTime); if (isNaN(t)) return;
      offset = t - Date.now();
      subs.forEach(function (f) { f(); });
    },
    onSync: function (f) { subs.push(f); }
  };
  Y.isNowruz = function () { var n = Y.clock.now(); return n !== null && n >= Date.parse(C.nowruzAt); };
})();
