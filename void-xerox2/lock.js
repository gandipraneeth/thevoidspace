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

  /* Keyboard open (CEO screenshots 2026-12-30): input overlapped
     the footer and sat half-hidden behind the keyboard. Two
     signals, coarse pointers only (desktop focus changes nothing):
     1. the typing input gains focus -> body.keyboard-open hides
        footer/counters/journey and compresses the stage (CSS);
     2. visual viewport shrinks >150px -> body height follows the
        visual viewport so input + button stay above the keyboard
        even when the keyboard overlays instead of resizing layout
        (Samsung keyboard + autofill bar). URL-bar changes are
        small (<150px) and ignored — home never moves. */
  var coarse = window.matchMedia
    && window.matchMedia('(pointer: coarse)').matches;
  var vv = window.visualViewport;
  var baseH = vv ? vv.height : 0;
  var kbShrunk = false;
  function applyKeyboard() {
    var focused = document.activeElement
      && document.activeElement.id === 'worryInput';
    /* Focus alone is not enough: closing the keyboard with the
       back button keeps focus, and the footer must come back.
       With visualViewport, only a real shrink counts; focus is
       the fallback where visualViewport does not exist. */
    document.body.classList.toggle('keyboard-open',
      !!(coarse && (kbShrunk || (!vv && focused))));
  }
  if (coarse) {
    document.addEventListener('focusin', applyKeyboard);
    document.addEventListener('focusout', function () {
      setTimeout(applyKeyboard, 60);
    });
  }
  if (vv) {
    vv.addEventListener('resize', function () {
      if (baseH - vv.height > 150) {
        kbShrunk = true;
        document.body.style.height = vv.height + 'px';
      } else {
        kbShrunk = false;
        document.body.style.height = '';
        baseH = Math.max(baseH, vv.height);
      }
      applyKeyboard();
    });
  }
})();
