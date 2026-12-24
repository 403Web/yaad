/* Menu button (offcanvas) + account and support modals. Shared by index.html, sofre.html and my-sofre.html. */
(function () {
  'use strict';
  var Y = window.Yaad; if (!Y) return;
  var $ = function (id) { return document.getElementById(id); };
  var oc = $('navcanvas'); if (!oc) return;
  var signed = function () { return !!Y.auth.token; };

  /* ---- signed-in only items ---- */
  function refresh() { document.querySelectorAll('[data-signed-in]').forEach(function (el) { el.hidden = !signed(); }); }
  document.addEventListener('yaad:signedin', refresh);
  document.addEventListener('yaad:signedout', refresh);
  refresh();

  /* ---- close whatever is open (offcanvas / modal), then open a modal: no stacked backdrops ---- */
  function showModal(sel) {
    var el = document.querySelector(sel); if (!el || !window.bootstrap) return;
    var open = [oc].concat([].slice.call(document.querySelectorAll('.modal'))).filter(function (e) { return e.classList.contains('show') && e !== el; });
    if (!open.length) { bootstrap.Modal.getOrCreateInstance(el).show(); return; }
    var left = open.length;
    open.forEach(function (e) {
      var isOc = e === oc, inst = isOc ? bootstrap.Offcanvas.getInstance(e) : bootstrap.Modal.getInstance(e);
      e.addEventListener(isOc ? 'hidden.bs.offcanvas' : 'hidden.bs.modal', function () {
        if (--left === 0) bootstrap.Modal.getOrCreateInstance(el).show();
      }, { once: true });
      inst.hide();
    });
  }
  function toLogin() { if ($('accountmodal')) showModal('#accountmodal'); else window.location.assign('index.html'); }

  /* ---- errors: never show raw English from the server ---- */
  function errText(x) {
    if (x.status === 429) return 'درخواست‌ها زیاد بود؛ کمی بعد دوباره تلاش کن.';
    var m = x.message || '';
    return /[A-Za-z]/.test(m) && !/[\u0600-\u06FF]/.test(m) ? 'مشکلی پیش اومد؛ دوباره تلاش کن.' : m;
  }

  /* ---- sign out (POST /v1/auth/signout/) ---- */
  var signingOut = false;
  async function signOut() {
    if (signingOut) return; signingOut = true; Y.leaving = true;
    try { await Y.api('/v1/auth/signout/', { method: 'POST', auth: true }); } catch (e) { /* 401 = already signed out: same result */ }
    Y.auth.clear('logout button');
    window.location.assign('index.html');
  }

  /* ---- menu items ---- */
  $('nav-account').addEventListener('click', function () { if (signed()) showModal('#profilemodal'); else toLogin(); });
  $('nav-mine').addEventListener('click', function (e) { if (!signed() && $('accountmodal')) { e.preventDefault(); toLogin(); } });
  $('nav-support').addEventListener('click', function () { showModal('#supportmodal'); });
  $('nav-find').addEventListener('click', function () { showModal('#findmodal'); });
  $('nav-logout').addEventListener('click', signOut);

  /* ---- keep the UI truthful about the session ---- */
  var doc = document;
  function wipeUi() {   // nothing of the old account may stay on screen or in form fields
    ['pf-name', 'pf-email'].forEach(function (id) { $(id).textContent = '—'; });
    $('pf-ref').textContent = '——————';
    closeBoxes(); say('');
    doc.querySelectorAll('#register-form, #signin-form, #pf-name-form, #find-form').forEach(function (f) { f.reset(); });
    ['reg-msg', 'in-msg'].forEach(function (id) { var e = $(id); if (e) e.textContent = ''; });
    var open = doc.querySelector('#profilemodal.show');
    if (open && window.bootstrap) bootstrap.Modal.getOrCreateInstance(open).hide();
  }
  doc.addEventListener('yaad:signedout', function () { wipeUi(); refresh(); });
  window.addEventListener('storage', function (e) {   // another tab signed in / out
    if (e.key !== null && e.key !== 'yaad.token' && e.key !== 'yaad.user') return;
    if (signed()) doc.dispatchEvent(new Event('yaad:signedin'));
    else doc.dispatchEvent(new Event('yaad:signedout'));
  });
  window.addEventListener('pageshow', function (e) {   // back/forward cache restores an old page
    refresh(); if (e.persisted && !signed()) wipeUi();
  });
  /* Confirm the session on page load and every time it matters again */
  oc.addEventListener('show.bs.offcanvas', function () { refresh(); Y.checkSession(); });   // paint from what is saved right now
  ['focus', 'visibilitychange'].forEach(function (name) { window.addEventListener(name, refresh); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) Y.checkSession(); });
  window.addEventListener('online', function () { Y.checkSession(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) Y.checkSession(); });
  window.addEventListener('storage', function (e) { if (e.key === null || e.key === 'yaad.token') Y.checkSession(); });
  Y.checkSession();

  /* ---- support modal ---- */
  $('sp-telegram').href = Y.config.telegramUrl || 'https://t.me/';
  $('sp-email').href = 'mailto:' + (Y.config.supportEmail || '');
  $('sp-donate').addEventListener('click', function (e) { e.preventDefault(); showModal('#staticBackdrop'); });

  /* ---- account modal ---- */
  var say = function (text, bad) { var e = $('pf-msg'); e.textContent = text || ''; e.className = 'form-msg small fw-bold mb-2 ' + (bad ? 'text-danger' : 'text-success'); };
  function paint(u) {
    $('pf-name').textContent = u.name || '—';
    $('pf-email').textContent = u.email || '—';
    $('pf-ref').textContent = (u.public_ref || '').toUpperCase() || '——————';
  }
  function closeBoxes() { $('pf-name-form').hidden = true; $('pf-delete-box').hidden = true; }
  async function fillProfile() {
    var u = Y.auth.user; paint(u); closeBoxes(); say('');
    if (signed() && (!u.public_ref || !u.name || !u.email)) {   // older sessions: complete the cached data once
      try {
        var r = await Y.api('/v1/my-sofre/', { auth: true }), s = (r.data && r.data.sofre) || {};
        Y.auth.save(Y.auth.token, { id: u.id, email: u.email, name: s.name || u.name, public_ref: s.public_ref || u.public_ref });
        paint(Y.auth.user);
      } catch (e) {}
    }
  }
  $('profilemodal').addEventListener('show.bs.modal', fillProfile);

  $('pf-rename').addEventListener('click', function () {
    $('pf-delete-box').hidden = true; say('');
    $('pf-name-form').hidden = false; $('pf-name-input').value = Y.auth.user.name || ''; $('pf-name-input').focus();
  });
  $('pf-name-cancel').addEventListener('click', function () { $('pf-name-form').hidden = true; say(''); });
  $('pf-name-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var name = $('pf-name-input').value.replace(/[\u200b\u200e\u200f\ufeff]/g, '').trim(), btn = $('pf-name-save');
    if (!name) { say('اسمت رو بنویس.', true); $('pf-name-input').focus(); return; }
    btn.disabled = true;
    try {
      var r = await Y.api('/v1/auth/change-name/', { method: 'POST', body: { name: name }, auth: true });
      var u = Y.auth.user;   // the cached name changes only here, after the server accepted it
      Y.auth.save(Y.auth.token, { id: u.id, email: u.email, public_ref: u.public_ref, name: (r.data && r.data.name) || name });
      paint(Y.auth.user); $('pf-name-form').hidden = true; say('نامت با موفقیت عوض شد.');
    } catch (x) { say(errText(x), true); }
    btn.disabled = false;
  });

  $('pf-logout').addEventListener('click', signOut);
  $('pf-delete').addEventListener('click', function () { $('pf-name-form').hidden = true; say(''); $('pf-delete-box').hidden = false; });
  $('pf-delete-no').addEventListener('click', function () { $('pf-delete-box').hidden = true; });
  $('pf-delete-yes').addEventListener('click', async function () {
    var btn = this; btn.disabled = true; Y.leaving = true;
    try {
      await Y.api('/v1/auth/delete-account/', { method: 'POST', auth: true });
      Y.auth.clear('account deleted'); window.location.assign('index.html');
    } catch (x) { Y.leaving = false; say(errText(x), true); btn.disabled = false; }
  });
})();
