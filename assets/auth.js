/* Register / sign-in modal + signed-in state of the "my table" buttons. Shared by index.html, sofre.html and my-sofre.html. */
(function () {
  'use strict';
  var Y = window.Yaad; if (!Y) return;
  var $ = function (id) { return document.getElementById(id); };
  var fa = function (n) { return Number(n).toLocaleString(window.YaadLang.locale); };
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---- buttons that mean "my table": open the modal when signed out, go to the table when signed in ---- */
  function applyState() {
    var signed = !!Y.auth.token;
    var link = $('create-link'); if (link) link.textContent = tr(signed ? 'سفره من' : 'سفره خودت رو بچین!');
    var cta = $('cta'); if (cta && cta.hasAttribute('data-account-trigger')) cta.textContent = tr(signed ? 'سفره من' : 'سفره تو');
    document.querySelectorAll('[data-account-trigger]').forEach(function (el) {
      if (signed && el.hasAttribute('data-bs-toggle')) {
        el.setAttribute('data-modal-target', el.getAttribute('data-bs-target'));
        el.removeAttribute('data-bs-toggle'); el.removeAttribute('data-bs-target');
      } else if (!signed && el.hasAttribute('data-modal-target')) {
        el.setAttribute('data-bs-toggle', 'modal'); el.setAttribute('data-bs-target', el.getAttribute('data-modal-target'));
        el.removeAttribute('data-modal-target');
      }
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-account-trigger]');
    if (t && Y.auth.token) { e.preventDefault(); window.location.assign('my-sofre.html'); }
  });
  document.addEventListener('yaad:signedout', applyState);
  document.addEventListener('yaad:signedin', applyState);
  applyState();
  /* Back/forward restores a frozen page, and other tabs can change the session: re-check. */
  ['pageshow', 'focus', 'visibilitychange', 'storage'].forEach(function (name) { window.addEventListener(name, applyState); });

  /* ---- modal forms (register + sign in) ---- */
  if (!$('register-form')) return;
  var say = function (id, text, bad) { var e = $(id); e.textContent = tr(text || ''); e.className = 'form-msg small fw-bold mb-3 ' + (bad ? 'text-danger' : 'text-success'); };

  /* Persian keyboards: Persian/Arabic digits and invisible characters must not break the email or the code */
  var DIGITS = { '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9, '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };
  var invisible = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u00a0]/g;
  var clean = function (v) { return String(v || '').replace(invisible, '').trim(); };
  var asciiDigits = function (v) { return String(v || '').replace(/[۰-۹٠-٩]/g, function (d) { return DIGITS[d]; }); };

  /* Server messages are English: translate the known ones, never show raw English to the user */
  var KNOWN = {
    'Invalid or expired code.': 'این کد یا اشتباهه یا باطل شده :(',
    'Code has expired.': 'کدت باطل شده :( یدونه جدیدشو بگیر',
    'Too many attempts.': 'یه چند دیقه وایسا زیاد تلاش کردی',
    'Invalid code.': 'کد نامعتبر است.'
  };
  var errText = function (x) {
    if (x.status === 429) return 'یه چند دیقه وایسا زیاد تلاش کردی';
    var m = x.message || '';
    if (KNOWN[m]) return KNOWN[m];
    return /[A-Za-z]/.test(m) && !/[\u0600-\u06FF]/.test(m) ? 'مشکلی داریم :( بعدا دوباره تلاش کن' : m;
  };

  var P = { reg: { sentTo: null, iv: null }, in: { sentTo: null, iv: null } };
  function cooldown(p, secs) {
    var btn = $(p + '-send'), st = P[p];
    var label = btn.getAttribute('data-label') || btn.textContent; btn.setAttribute('data-label', label);
    clearInterval(st.iv);
    var left = secs; btn.disabled = true; btn.textContent = tr('{n} ثانیه').replace('{n}', fa(left));
    st.iv = setInterval(function () {
      left--; if (left <= 0) { clearInterval(st.iv); btn.disabled = false; btn.textContent = label; } else btn.textContent = tr('{n} ثانیه').replace('{n}', fa(left));
    }, 1000);
  }
  function resetCooldown(p) {   // a different email needs its own code: unlock "send code" right away
    var btn = $(p + '-send'), st = P[p];
    clearInterval(st.iv); st.sentTo = null; btn.disabled = false;
    if (btn.getAttribute('data-label')) btn.textContent = btn.getAttribute('data-label');
  }

  function check(p, needCode) {   // -> first problem as {id, text}, or null
    if (p === 'reg' && !clean($('reg-name').value)) return { id: 'reg-name', text: 'اسمتو نگفتی که!' };
    if (!EMAIL.test(clean($(p + '-email').value))) return { id: p + '-email', text: clean($(p + '-email').value) ? 'ایمیلت درست نیست.' : 'ایمیلت رو بنویس.' };
    if (needCode && asciiDigits(clean($(p + '-code').value)).length !== 6) return { id: p + '-code', text: 'کد تایید باید ۶ کاراکتر باشه.' };
    return null;
  }

  /* A token is saved only if the server accepts it, so we never open "my table" half signed in. */
  async function signIn(data, fallback) {
    if (!data || !data.token) return false;
    data = Object.assign({}, data, { token: String(data.token).replace(/^Token\s+/i, '') });   // never send "Token Token x"
    try {
      var info = ((await Y.api('/v1/auth/change-name/', { token: data.token, cache: 'no-store' })).data || {}).auth;
      /* 200 here means the token is valid, whatever auth.status says. */
      if (info && info.status && info.user) data = { token: data.token, auth: info };
    }
    catch (x) {
      Y.log('new token check failed with ' + x.status);
      console.warn('[Yaad] checking the new token with change-name failed, status ' + x.status);
      if (x.status === 401) throw new Y.ApiError(0, 'سرور توکن ورود رو قبول نکرد :( دوباره تلاش کن.', false);
      /* server could not answer: keep the token, the pages check it again */
    }
    return Y.auth.saveResponse(data, fallback);
  }

  /* The account was verified but no token came back: continue on the sign-in tab with a fresh code. */
  function continueToSignIn(email) {
    $('in-email').value = email;
    bootstrap.Tab.getOrCreateInstance($('tab-signin')).show();
    sendCode('in').then(function () {
      if (P['in'].sentTo === email) say('in-msg', 'اکانتت درست شد! برای ورود کد جدیدی ک فرستادیم رو وارد کن');
    });
  }

  async function sendCode(p) {   // p = 'reg' | 'in'
    var bad = check(p, false), btn = $(p + '-send');
    if (bad) { say(p + '-msg', bad.text, true); $(bad.id).focus(); return; }
    var email = clean($(p + '-email').value), body = { email: email };
    if (p === 'reg') body.name = clean($('reg-name').value);
    btn.disabled = true;
    try {
      var r = await Y.api(p === 'reg' ? '/v1/auth/register/' : '/v1/auth/signin/', { method: 'POST', body: body });
      /* Some API deployments issue the token directly from register/signin: save it when present. */
      if (await signIn(r.data, { email: email, name: p === 'reg' ? body.name : null })) {
        say(p + '-msg', 'اومدی تو!');
        window.location.assign('my-sofre.html');
        return;
      }
      P[p].sentTo = email;
      say(p + '-msg', p === 'reg'
        ? 'یه ایمیل برات فرستادیم! اگه پیداش نکردی پوشه اسپم رو چک کن'
        : 'یه ایمیل برات فرستادیم! اگه پیداش نکردی پوشه اسپم رو چک کن');
      $(p + '-code').focus(); cooldown(p, 60);
    } catch (x) { say(p + '-msg', errText(x), true); btn.disabled = false; }
  }

  async function verify(p, ev) {
    ev.preventDefault();
    var btn = ev.target.querySelector('[type=submit]');
    /* Enter in the name/email field (or "ثبت‌نام" with no code yet) means "send me the code" */
    if (!clean($(p + '-code').value)) {
      var bad0 = check(p, false);
      if (bad0) { say(p + '-msg', bad0.text, true); $(bad0.id).focus(); return; }
      if (!$(p + '-send').disabled) sendCode(p);
      else { say(p + '-msg', 'کد رو فرستادیم؛ کدی که برات اومده رو وارد کن.', true); $(p + '-code').focus(); }
      return;
    }
    var bad = check(p, true);
    if (bad) { say(p + '-msg', bad.text, true); $(bad.id).focus(); return; }
    var email = clean($(p + '-email').value), code = asciiDigits(clean($(p + '-code').value));
    btn.disabled = true;
    try {
      var r = await Y.api('/v1/auth/verify-code/', { method: 'POST', body: { email: email, code: code } });
      /* Diagnostic for sign-in problems: field names and status only, never the token itself. */
      Y.log('verify-code ' + r.status + ', fields ' + Object.keys(r.data || {}).join(',') + ', auth.status ' + (r.data && r.data.auth && r.data.auth.status));
      console.info('[Yaad] verify-code (' + p + '): status ' + r.status + ', fields ' + Object.keys(r.data || {}).join(',') + ', token ' + (r.data && r.data.token ? 'received' : 'MISSING'));
      if (!await signIn(r.data, { email: email, name: p === 'reg' ? clean($('reg-name').value) : null })) {
        if (p === 'reg') { btn.disabled = false; continueToSignIn(email); return; }
        throw new Y.ApiError(0, 'سرور توکن ورود رو برنگردوند :((((', false);
      }
      say(p + '-msg', 'اومدی تو!');
      window.location.assign('my-sofre.html');
    } catch (x) { say(p + '-msg', errText(x), true); btn.disabled = false; }
  }

  /* Back button after signing in restores a frozen page: unlock it and close the form. */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    document.querySelectorAll('#register-form [type=submit], #signin-form [type=submit]').forEach(function (b) { b.disabled = false; });
    if (!Y.auth.token) return;
    ['reg', 'in'].forEach(function (p) { resetCooldown(p); say(p + '-msg', ''); });
    $('register-form').reset(); $('signin-form').reset();
    var m = window.bootstrap && bootstrap.Modal.getInstance($('accountmodal')); if (m) m.hide();
  });

  ['reg', 'in'].forEach(function (p) {
    $(p + '-code').addEventListener('input', function (e) {   // ۱۲۳۴۵۶ -> 123456
      var v = asciiDigits(e.target.value).replace(invisible, '');
      if (v !== e.target.value) e.target.value = v;
    });
    $(p + '-email').addEventListener('input', function () {
      if (P[p].sentTo && clean($(p + '-email').value) !== P[p].sentTo) { resetCooldown(p); say(p + '-msg', ''); }
    });
    $(p + '-send').addEventListener('click', function () { sendCode(p); });
  });
  $('register-form').addEventListener('submit', function (e) { verify('reg', e); });
  $('signin-form').addEventListener('submit', function (e) { verify('in', e); });
  $('accountmodal').addEventListener('hidden.bs.modal', function () { say('reg-msg', ''); say('in-msg', ''); });
})();
