/* Android shell lock for exact iOS v26 www core.
   No design/words/timings changed. v26 already contains the
   native fixed-screen, opening, Skip and keyboard CSS/JS, but
   gates it behind html.native-ios (Capacitor iOS). Android web
   test shell activates that same exact native layout, blocks
   page bounce/pull-to-refresh, tracks the real keyboard via
   visualViewport, and stops stale service-worker caches. */
(function () {
  'use strict';
  var root = document.documentElement;
  var isPrivacy = /privacy\.html$/.test(location.pathname);
  root.classList.add('native-ios');
  if (isPrivacy) root.classList.add('legal-native');
  /* Android resized-layout keyboard only: v26 stage formula
     assumes overlay keyboard/full dvh and clips headline
     under fixed header when Chrome shrinks layout instead.
     Same look, stage bounded to visual height. */
  var lockStyle = document.createElement('style');
  lockStyle.textContent =
    'html.native-ios.kb-resized.keyboard-open body{' +
    'padding-top:calc(92px + env(safe-area-inset-top,0px))}' +
    'html.native-ios.kb-resized.keyboard-open .stage-area{' +
    'height:clamp(150px,calc(100dvh - 300px),340px);' +
    'min-height:clamp(150px,calc(100dvh - 300px),340px)}' +
    /* Privacy scroll (CEO last step, iOS v28 behavior):
       v26 core is one-screen legal-static — body fixed,
       shell overflow hidden, matter grid centered with
       overflow hidden, so tall matter clips and cannot
       scroll. Android shell only: shell is a 100svh flex
       column, header + Suggestion buttons + Built by +
       Back stay fixed, ONLY the matter grid scrolls
       (pan-y, contained, no bounce chain to the page).
       Same look, words, buttons; no core file touched. */
    'html.native-ios.legal-native body.legal-static{' +
    'height:100svh;overflow:hidden;overscroll-behavior:none}' +
    'html.native-ios.legal-native body.legal-static ' +
    '.legal-static-shell{height:100svh;display:flex;' +
    'flex-direction:column;overflow:hidden}' +
    'html.native-ios.legal-native body.legal-static ' +
    '.legal-static-head,' +
    'html.native-ios.legal-native body.legal-static ' +
    '.legal-contact,' +
    'html.native-ios.legal-native body.legal-static ' +
    '.legal-builtby,' +
    'html.native-ios.legal-native body.legal-static ' +
    '.legal-back-button{flex:none}' +
    'html.native-ios.legal-native body.legal-static ' +
    '.legal-static-grid{flex:1 1 auto;min-height:0;' +
    'align-content:start;overflow-y:auto;overflow-x:hidden;' +
    'touch-action:pan-y;overscroll-behavior:contain;' +
    '-webkit-overflow-scrolling:touch;scrollbar-width:none}' +
    'html.native-ios.legal-native body.legal-static ' +
    '.legal-static-grid::-webkit-scrollbar{display:none}' +
    'html.native-ios.legal-native body.legal-static ' +
    '.legal-block{touch-action:pan-y}';
  (document.head || root).appendChild(lockStyle);

  /* Opening (index only): exact v26 overlay/CSS, 4.4s total,
     tap-skip. Web core normally never shows it; Android shell
     mirrors native launch. */
  if (!isPrivacy) {
    root.classList.add('opening', 'opening-live');
    var openingDone = false;
    var endOpening = function () {
      if (openingDone) return;
      openingDone = true;
      root.classList.remove('opening', 'opening-live', 'opening-skip');
      var ov = document.getElementById('openingOverlay');
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    };
    window.__voidEndOpening = endOpening;
    document.addEventListener('pointerdown', function () {
      if (openingDone) return;
      root.classList.add('opening-skip');
      setTimeout(endOpening, 280);
    }, true);
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(endOpening, reduced ? 600 : 4400);
  }

  /* No stale cache on the test link: unregister old workers,
     delete Void caches, and make the core's sw.js registration
     a no-op (core app.js itself is untouched). sw.js shipped
     alongside is self-destroying for any older registration. */
  try {
    if ('serviceWorker' in navigator) {
      var sw = navigator.serviceWorker;
      if (sw.getRegistrations) {
        sw.getRegistrations().then(function (regs) {
          regs.forEach(function (r) { r.unregister(); });
        }).catch(function () {});
      }
      var noopRegister = function () {
        return Promise.resolve({ update: function () {
          return Promise.resolve();
        } });
      };
      try { sw.register = noopRegister; } catch (e) { /* read-only */ }
      if (sw.register !== noopRegister) {
        try {
          Object.defineProperty(navigator, 'serviceWorker', {
            value: { register: noopRegister,
              getRegistrations: function () {
                return Promise.resolve([]);
              } },
            configurable: true
          });
        } catch (e) { /* self-destroying sw.js still guards */ }
      }
    }
    if (window.caches && caches.keys) {
      caches.keys().then(function (keys) {
        keys.forEach(function (k) {
          if (k.indexOf('voidspace') === 0) caches.delete(k);
        });
      }).catch(function () {});
    }
  } catch (e) { /* cache guard is an enhancement */ }

  /* Static screen: only explicitly scrollable panels may move. */
  var SCROLLABLE = '.legal-static-grid, .suggestion-card, ' +
    '.suggestion-list, .suggestion-thread, textarea, ' +
    '[data-scrollable]';
  function allowed(target) {
    return !!(target && target.closest &&
      target.closest(SCROLLABLE));
  }
  document.addEventListener('touchmove', function (e) {
    if (!allowed(e.target)) e.preventDefault();
  }, { passive: false });
  document.addEventListener('wheel', function (e) {
    if (!allowed(e.target)) e.preventDefault();
  }, { passive: false });
  document.addEventListener('gesturestart', function (e) {
    e.preventDefault();
  });

  /* Keyboard: v26 CSS expects html.keyboard-open + --kb-height.
     --kb-height is the overlay part only (layout viewport minus
     visual viewport): with interactive-widget=resizes-content
     Android shrinks layout too, so kb~0 and the bar sits 10px
     above the keyboard; with an overlay keyboard kb is the
     full keyboard height. URL-bar changes (<150px) ignored. */
  var vv = window.visualViewport;
  var baseH = vv ? vv.height : 0;
  function syncKeyboard() {
    if (!vv) return;
    var shrink = baseH - vv.height;
    if (shrink > 150) {
      /* v26 keyboard CSS assumes an overlay keyboard over a
         full-height layout (iOS). Android Chrome may instead
         resize layout (resizes-content): then innerHeight ==
         visual height and the v26 stage formula clips the
         headline under the fixed header. Keep body at the
         pre-keyboard height and report the full shrink as
         --kb-height, so both Android modes lay out exactly
         like iOS: form pinned above the keyboard, hole and
         headline visible in the visual viewport. */
      var kb = Math.max(0,
        window.innerHeight - vv.height - vv.offsetTop);
      root.style.setProperty('--kb-height', kb + 'px');
      root.classList.toggle('kb-resized', kb < shrink / 2);
      root.classList.add('keyboard-open');
    } else {
      root.classList.remove('keyboard-open', 'kb-resized');
      baseH = Math.max(baseH, vv.height);
    }
  }
  if (vv) {
    vv.addEventListener('resize', syncKeyboard);
    vv.addEventListener('scroll', syncKeyboard);
  } else {
    document.addEventListener('focusin', function (e) {
      if (e.target && e.target.id === 'worryInput') {
        root.classList.add('keyboard-open');
      }
    });
    document.addEventListener('focusout', function (e) {
      if (e.target && e.target.id === 'worryInput') {
        root.classList.remove('keyboard-open');
      }
    });
  }
})();
