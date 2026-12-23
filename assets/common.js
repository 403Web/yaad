/* Shared by index.html and sofre.html */
(function () {
  'use strict';
  var fa = function (n) { return Number(n).toLocaleString('fa-IR'); };

  /* ---- countdown to Nowruz, driven by server time ---- */
  var tm = document.getElementById('timer');
  if (tm && window.Yaad) {
    var main = document.getElementById('timer-main'), sec = document.getElementById('timer-sec');
    var target = Date.parse(Yaad.config.nowruzAt), fired = false, pad = function (n) { return String(n).padStart(2, '0'); };
    var tickTimer = function () {
      var now = Yaad.clock.now();
      if (now === null) {                       // no server_time yet: show nothing misleading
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
  }

  /* ---- donate modal: redirect after N seconds, cancel button stops it ---- */
  var donate = document.getElementById('staticBackdrop');
  if (donate) {
    var secs = parseInt(donate.getAttribute('data-redirect-seconds'), 10) || 4;
    var url = donate.getAttribute('data-redirect-url') || '/';   // change the target in the HTML attribute
    var status = document.getElementById('donateStatus');
    var tick = null, go = null, left = secs;
    var paint = function () { status.textContent = 'تا ' + fa(left) + ' ثانیه‌ی دیگر منتقل می‌شی…'; };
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
      if (!re.test(input.value)) { err.textContent = 'کد باید دقیقاً ۶ حرف بزرگ انگلیسی باشد.'; input.classList.add('is-invalid'); input.focus(); return; }
      busy = true; btn.disabled = true; var label = btn.textContent; btn.textContent = 'در حال جستجو…';
      try {
        var r = await Yaad.api('/v1/sofre/' + encodeURIComponent(input.value) + '/');
        if (r.data && r.data.server_time) Yaad.clock.sync(r.data.server_time);
        window.location.assign('sofre.html?code=' + encodeURIComponent(input.value));
        return;
      } catch (x) {
        err.textContent = x.status === 404 ? 'سفره‌ای با این کد پیدا نشد.' : x.message;
        input.classList.add('is-invalid'); input.focus();
      }
      busy = false; btn.disabled = false; btn.textContent = label;
    });
    var modal = document.getElementById('findmodal');
    modal.addEventListener('shown.bs.modal', function () { input.focus(); });
    modal.addEventListener('hidden.bs.modal', function () { form.reset(); input.classList.remove('is-invalid'); });
  }
})();
