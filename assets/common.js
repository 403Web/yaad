/* Shared by index.html, sofre.html and my-sofre.html */
(function () {
  'use strict';
  var fa = function (n) { return Number(n).toLocaleString(window.YaadLang.locale); };

  /* ---- countdown to Nowruz, driven by server time ---- */
  var tm = document.getElementById('timer');
  if (tm && window.Yaad) {
    var main = document.getElementById('timer-main'), sec = document.getElementById('timer-sec');
    var fired = false, pad = function (n) { return String(n).padStart(2, '0'); };
    var tickTimer = function () {
      var now = Yaad.clock.now();
      var target = Yaad.clock.targetTime;
      if (now === null || target === null) {     // no server timestamp/target yet: show no guessed time
        if (main.textContent !== '--:--:--') { main.textContent = '--:--:--'; sec.textContent = ':--'; }
        return;
      }
      var s = Math.floor(Math.max(0, target - now) / 1000);
      var m = pad(Math.floor(s / 86400)) + ':' + pad(Math.floor(s % 86400 / 3600)) + ':' + pad(Math.floor(s % 3600 / 60));
      if (main.textContent !== m) main.textContent = m;
      var c = ':' + pad(s % 60); if (sec.textContent !== c) sec.textContent = c;
      if (s === 0 && !fired) { fired = true; document.dispatchEvent(new Event('yaad:nowruz')); }
      if (s > 0) fired = false;
    };
    setInterval(tickTimer, 250); Yaad.clock.onSync(tickTimer); tickTimer();
    // One sync per page load, a resync when a suspended tab / the network comes back,
    // and automatic retries (2s, 4s, 8s ... max 30s) for as long as the timer has no server time.
    var retryMs = 2000, retryTimer = null;
    var missing = function () { return Yaad.clock.now() === null || Yaad.clock.targetTime === null; };
    function ensureTimes() {
      clearTimeout(retryTimer);
      if (!missing()) { retryMs = 2000; return; }
      Yaad.api('/v1/server-time/').catch(function () {}).then(function () {
        if (missing()) { retryTimer = setTimeout(ensureTimes, retryMs); retryMs = Math.min(retryMs * 2, 30000); }
        else retryMs = 2000;
      });
    }
    function syncServerTimes() {
      Promise.all([
        Yaad.api('/v1/server-time/').catch(function () {}),
        Yaad.api('/v1/server-time/local-now/').catch(function () {})
      ]).then(ensureTimes);
    }
    syncServerTimes();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) syncServerTimes(); });
    window.addEventListener('online', ensureTimes);
  }

  /* ---- hero images: reveal only after the browser has decoded the image ---- */
  document.querySelectorAll('[data-hero-image]').forEach(function (img) {
    var shell = img.parentElement, settled = false;
    if (shell) shell.classList.add('is-loading');
    var reveal = function () {
      if (settled) return; settled = true;
      if (shell) { shell.classList.remove('is-loading'); shell.classList.add('is-loaded'); }
      img.classList.add('is-loaded');
    };
    var decodeAndReveal = function () {
      if (typeof img.decode === 'function') img.decode().catch(function () {}).then(reveal);
      else reveal();
    };
    img.addEventListener('load', decodeAndReveal, { once: true });
    img.addEventListener('error', reveal, { once: true });
    if (img.complete) { if (img.naturalWidth) decodeAndReveal(); else reveal(); }
  });

  /* ---- donate modal: redirect after N seconds, cancel button stops it ---- */
  var donate = document.getElementById('staticBackdrop');
  if (donate) {
    var secs = parseInt(donate.getAttribute('data-redirect-seconds'), 10) || 4;
    var url = donate.getAttribute('data-redirect-url') || '/';   // change the target in the HTML attribute
    var status = document.getElementById('donateStatus');
    var tick = null, go = null, left = secs;
    var paint = function () { status.textContent = tr('تا {n} ثانیه‌ی دیگر منتقل می‌شی…').replace('{n}', fa(left)); };
    var stop = function () { clearInterval(tick); clearTimeout(go); tick = go = null; };
    donate.addEventListener('show.bs.modal', function () {
      stop(); left = secs; paint();
      tick = setInterval(function () { left = Math.max(left - 1, 1); paint(); }, 1000);
      go = setTimeout(function () { stop(); window.location.assign(url); }, secs * 1000);
    });
    donate.addEventListener('hidden.bs.modal', stop);          // cancel / close
    window.addEventListener('pageshow', function (e) {          // back button after redirect
      if (e.persisted && window.bootstrap) { var m = bootstrap.Modal.getInstance(donate); if (m) m.hide(); }
    });
  }

  /* ---- find-a-table modal: code = 6 uppercase English letters ---- */
  var form = document.getElementById('find-form');
  if (form) {
    var input = document.getElementById('sofre-code');
    var re = /^[A-Z]{6}$/;
    input.addEventListener('input', function () {
      input.value = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);
      input.classList.remove('is-invalid');
    });
    var err = document.getElementById('code-error'), btn = form.querySelector('[type=submit]'), busy = false;
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); if (busy) return;
      if (!re.test(input.value)) { err.textContent = tr('کد باید دقیقاً ۶ حرف بزرگ انگلیسی باشد.'); input.classList.add('is-invalid'); input.focus(); return; }
      var ownRef = Yaad.auth && Yaad.auth.publicRef;
      if (ownRef && String(ownRef).toUpperCase() === input.value && await Yaad.checkSession()) {
        window.location.assign('my-sofre.html');
        return;
      }
      busy = true; btn.disabled = true; var label = btn.textContent; btn.textContent = tr('در حال جستجو…');
      try {
        await Yaad.api('/v1/sofre/' + encodeURIComponent(input.value) + '/');
        window.location.assign('sofre.html?public_ref=' + encodeURIComponent(input.value));
        return;
      } catch (x) {
        err.textContent = tr(x.status === 404 ? 'این سفره رو پیدا نکردیم :(' : x.message);
        input.classList.add('is-invalid'); input.focus();
      }
      busy = false; btn.disabled = false; btn.textContent = label;
    });
    var modal = document.getElementById('findmodal');
    modal.addEventListener('shown.bs.modal', function () { input.focus(); });
    modal.addEventListener('hidden.bs.modal', function () { form.reset(); input.classList.remove('is-invalid'); });
  }
})();
