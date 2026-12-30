/* Static screen lock (CEO S26 Ultra, 2026-12-30).
   Page must never move up/down. Only explicitly scrollable panels
   may scroll internally; every other touch drag is swallowed. */
(function () {
  'use strict';
  var SCROLLABLE = '.legal-shell, .suggest-sheet, .suggest-list, .suggest-thread, textarea, [data-scrollable]';
  function allowed(target) {
    return !!(target && target.closest && target.closest(SCROLLABLE));
  }
  document.addEventListener('touchmove', function (e) {
    if (!allowed(e.target)) e.preventDefault();
  }, { passive: false });
  document.addEventListener('wheel', function (e) {
    if (!allowed(e.target)) e.preventDefault();
  }, { passive: false });
  /* Pinch zoom would also move the screen. */
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  /* Keyboard only: when the on-screen keyboard opens, shrink body
     to the visual viewport so typing input + button stay visible.
     URL-bar changes are small (<150px) and ignored — home never moves. */
  var vv = window.visualViewport;
  if (vv) {
    var baseH = vv.height;
    vv.addEventListener('resize', function () {
      if (baseH - vv.height > 150) {
        document.body.style.height = vv.height + 'px';
      } else {
        document.body.style.height = '';
        baseH = Math.max(baseH, vv.height);
      }
    });
  }
})();
