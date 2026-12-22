/* Shared by index.html and sofre.html */
(function () {
  'use strict';
  var fa = function (n) { return Number(n).toLocaleString('fa-IR'); };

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
    form.addEventListener('submit', function (e) {
      if (!re.test(input.value)) { e.preventDefault(); input.classList.add('is-invalid'); input.focus(); }
    });
    var modal = document.getElementById('findmodal');
    modal.addEventListener('shown.bs.modal', function () { input.focus(); });
    modal.addEventListener('hidden.bs.modal', function () { form.reset(); input.classList.remove('is-invalid'); });
  }
})();
