/* Register / sign-in modal + signed-in state of the "my table" buttons. Shared by index.html and sofre.html. */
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
    document.querySelectorAll('[data-signed-in]').forEach(function (el) { el.hidden = !signed; });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-account-trigger]');
    if (t && Y.auth.token) { e.preventDefault(); window.location.assign('sofre.html'); }
  });
  document.addEventListener('yaad:signedout', applyState);
  applyState();

  var out = $('signout-link');
  if (out) out.addEventListener('click', async function (e) {
    e.preventDefault();
    try { await Y.api('/v1/auth/signout/', { method: 'POST', auth: true }); } catch (x) {}
    Y.auth.clear(); window.location.assign('index.html');
  });

  /* ---- modal forms ---- */
  if (!$('register-form')) return;
  var say = function (id, text, bad) { var e = $(id); e.textContent = text || ''; e.className = 'form-msg small fw-bold mb-3 ' + (bad ? 'text-danger' : 'text-success'); };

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
      say(p + '-msg', (r.data && r.data.detail) || 'کد تایید برات ارسال شد.');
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
      Y.auth.save(r.data.token, r.data.user);
      say(p + '-msg', 'خوش اومدی! در حال رفتن به سفره‌ات…');
      window.location.assign('sofre.html');
    } catch (x) { say(p + '-msg', x.message, true); btn.disabled = false; }
  }

  $('reg-send').addEventListener('click', function () { sendCode('reg'); });
  $('in-send').addEventListener('click', function () { sendCode('in'); });
  $('register-form').addEventListener('submit', function (e) { verify('reg', e); });
  $('signin-form').addEventListener('submit', function (e) { verify('in', e); });
  $('accountmodal').addEventListener('hidden.bs.modal', function () { say('reg-msg', ''); say('in-msg', ''); });
})();
