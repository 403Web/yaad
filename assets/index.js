/* Landing page: sync the clock from the server when the visitor is signed in. */
(function () {
  'use strict';
  var Y = window.Yaad; if (!Y || !Y.auth.token) return;
  Y.api('/v1/my-sofre/', { auth: true }).then(function (r) {
    if (r.data && r.data.server_time) Y.clock.sync(r.data.server_time);
  }).catch(function () {});   // a 401 clears the stale token automatically
})();
