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

  /* ---- modal forms ---- */
  if (!$('register-form')) return;
  var say = function (id, text, bad) { var e = $(id); e.textContent = text || ''; e.className = 'form-msg small fw-bold mb-3 ' + (bad ? 'text-danger' : 'text-success'); };
  var VERIFY_ERRORS = {
    'Invalid or expired code.': 'کد نامعتبر یا منقضی شده.',
    'Code has expired.': 'کد منقضی شده',
    'Too many attempts.': 'تلاش های زیاد.',
    'Invalid code.': 'کد نامعتبر است.'
  };
  var verifyErrorText = function (error) { return VERIFY_ERRORS[error.message] || error.message; };

  function cooldown(btn, secs) {
    var label = btn.getAttribute('data-label') || btn.textContent; btn.setAttribute('data-label', label);
    var left = secs; btn.disabled = true; btn.textContent = fa(left) + ' ثانیه';
    var iv = setInterval(function () {
      left--; if (left <= 0) { clearInterval(iv); btn.disabled = false; btn.textContent = label; } else btn.textContent = fa(left) + ' ثانیه';
    }, 1000);
  }

  async function sendCode(p) {   // p = 'reg' | 'in'
    var email = $(p + '-email').value.trim(), body = { email: email }, btn = $(p + '-send');
    if (p === 'reg') {
      var name = $('reg-name').value.trim();
      if (!name) { say('reg-msg', 'اول اسمت رو بنویس.', true); $('reg-name').focus(); return; }
      body.name = name;
    }
    if (!EMAIL.test(email)) { say(p + '-msg', 'ایمیلت درست نیست.', true); $(p + '-email').focus(); return; }
    btn.disabled = true;
    try {
      var r = await Y.api(p === 'reg' ? '/v1/auth/register/' : '/v1/auth/signin/', { method: 'POST', body: body });
      /* Some API deployments issue the token directly from register/signin.
         Save it immediately when present; otherwise continue with the OTP flow. */
      if (Y.auth.saveResponse(r.data, { email: email, name: p === 'reg' ? body.name : null })) {
        say(p + '-msg', 'ورود موفقیت آمیز بود.');
        window.location.assign('my-sofre.html');
        return;
      }
      say(p + '-msg', p === 'reg'
        ? 'اگه ایمیل بتونه کدهای احراز هویت رو دریافت کنه، یکی بهش ارسال شده.'
        : 'اگه اکانتی با این ایمیل وجود داشته باشه، یه کد براش ارسال شده.');
      $(p + '-code').focus(); cooldown(btn, 60);
    } catch (x) { say(p + '-msg', x.message, true); btn.disabled = false; }
  }

  async function verify(p, ev) {
    ev.preventDefault();
    var email = $(p + '-email').value.trim(), code = $(p + '-code').value.trim(), btn = ev.target.querySelector('[type=submit]');
    if (!EMAIL.test(email)) { say(p + '-msg', 'ایمیلت درست نیست.', true); return; }
    if (code.length !== 6) { say(p + '-msg', 'کد تایید باید ۶ کاراکتر باشه.', true); $(p + '-code').focus(); return; }
    btn.disabled = true;
    try {
      var r = await Y.api('/v1/auth/verify-code/', { method: 'POST', body: { email: email, code: code } });
      if (!Y.auth.saveResponse(r.data, {
        email: email,
        name: p === 'reg' ? $('reg-name').value.trim() : null
      })) throw new Error('سرور توکن ورود را برنگرداند.');
      say(p + '-msg', 'ورود موفقیت آمیز بود.');
      window.location.assign('my-sofre.html');
    } catch (x) { say(p + '-msg', verifyErrorText(x), true); btn.disabled = false; }
  }

  $('reg-send').addEventListener('click', function () { sendCode('reg'); });
  $('in-send').addEventListener('click', function () { sendCode('in'); });
  $('register-form').addEventListener('submit', function (e) { verify('reg', e); });
  $('signin-form').addEventListener('submit', function (e) { verify('in', e); });
  $('accountmodal').addEventListener('hidden.bs.modal', function () { say('reg-msg', ''); say('in-msg', ''); });
})();
