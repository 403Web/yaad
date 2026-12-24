/* Register / sign-in modal + signed-in state of the "my table" buttons. Shared by index.html, sofre.html and my-sofre.html. */
(function () {
  'use strict';
  var Y = window.Yaad; if (!Y) return;
  var $ = function (id) { return document.getElementById(id); };
  var fa = function (n) { return Number(n).toLocaleString('fa-IR'); };
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---- buttons that mean "my table": open the modal when signed out, go to the table when signed in ---- */
  function applyState() {
    var signed = !!Y.auth.token;
    var link = $('create-link'); if (link) link.textContent = signed ? 'سفره من' : 'سفره خودت رو بچین!';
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
  window.addEventListener('pageshow', applyState);

  /* ---- modal forms (register + sign in) ---- */
  if (!$('register-form')) return;
  var say = function (id, text, bad) { var e = $(id); e.textContent = text || ''; e.className = 'form-msg small fw-bold mb-3 ' + (bad ? 'text-danger' : 'text-success'); };

  /* Persian keyboards: Persian/Arabic digits and invisible characters must not break the email or the code */
  var DIGITS = { '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9, '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };
  var invisible = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u00a0]/g;
  var clean = function (v) { return String(v || '').replace(invisible, '').trim(); };
  var asciiDigits = function (v) { return String(v || '').replace(/[۰-۹٠-٩]/g, function (d) { return DIGITS[d]; }); };

  /* Server messages are English: translate the known ones, never show raw English to the user */
  var KNOWN = {
    'Invalid or expired code.': 'کد نامعتبر یا منقضی شده.',
    'Code has expired.': 'کد منقضی شده.',
    'Too many attempts.': 'تلاش‌های زیاد؛ کمی بعد دوباره امتحان کن.',
    'Invalid code.': 'کد نامعتبر است.'
  };
  var errText = function (x) {
    if (x.status === 429) return 'درخواست‌ها زیاد بود؛ کمی بعد دوباره تلاش کن.';
    var m = x.message || '';
    if (KNOWN[m]) return KNOWN[m];
    return /[A-Za-z]/.test(m) && !/[\u0600-\u06FF]/.test(m) ? 'مشکلی پیش اومد؛ دوباره تلاش کن.' : m;
  };

  var P = { reg: { sentTo: null, iv: null }, in: { sentTo: null, iv: null } };
  function cooldown(p, secs) {
    var btn = $(p + '-send'), st = P[p];
    var label = btn.getAttribute('data-label') || btn.textContent; btn.setAttribute('data-label', label);
    clearInterval(st.iv);
    var left = secs; btn.disabled = true; btn.textContent = fa(left) + ' ثانیه';
    st.iv = setInterval(function () {
      left--; if (left <= 0) { clearInterval(st.iv); btn.disabled = false; btn.textContent = label; } else btn.textContent = fa(left) + ' ثانیه';
    }, 1000);
  }
  function resetCooldown(p) {   // a different email needs its own code: unlock "send code" right away
    var btn = $(p + '-send'), st = P[p];
    clearInterval(st.iv); st.sentTo = null; btn.disabled = false;
    if (btn.getAttribute('data-label')) btn.textContent = btn.getAttribute('data-label');
  }

  function check(p, needCode) {   // -> first problem as {id, text}, or null
    if (p === 'reg' && !clean($('reg-name').value)) return { id: 'reg-name', text: 'اول اسمت رو بنویس.' };
    if (!EMAIL.test(clean($(p + '-email').value))) return { id: p + '-email', text: clean($(p + '-email').value) ? 'ایمیلت درست نیست.' : 'ایمیلت رو بنویس.' };
    if (needCode && asciiDigits(clean($(p + '-code').value)).length !== 6) return { id: p + '-code', text: 'کد تایید باید ۶ کاراکتر باشه.' };
    return null;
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
      if (Y.auth.saveResponse(r.data, { email: email, name: p === 'reg' ? body.name : null })) {
        say(p + '-msg', 'ورود موفقیت آمیز بود.');
        window.location.assign('my-sofre.html');
        return;
      }
      P[p].sentTo = email;
      say(p + '-msg', p === 'reg'
        ? 'اگه ایمیل بتونه کدهای احراز هویت رو دریافت کنه، یکی بهش ارسال شده.'
        : 'اگه اکانتی با این ایمیل وجود داشته باشه، یه کد براش ارسال شده.');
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
      if (!Y.auth.saveResponse(r.data, { email: email, name: p === 'reg' ? clean($('reg-name').value) : null }))
        throw new Y.ApiError(0, 'سرور توکن ورود را برنگرداند.', false);
      say(p + '-msg', 'ورود موفقیت آمیز بود.');
      window.location.assign('my-sofre.html');
    } catch (x) { say(p + '-msg', errText(x), true); btn.disabled = false; }
  }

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
