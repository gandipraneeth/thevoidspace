/* The Void Space — native bridge (plugin only, no UI/design change).
   Runs only inside the Capacitor iOS shell. On the web it does nothing.
   Privacy: no network, no analytics, typed words never leave the device. */
(function () {
  'use strict';
  var Cap = window.Capacitor;
  if (!Cap || typeof Cap.isNativePlatform !== 'function' || !Cap.isNativePlatform()) return;

  // v3: mark the document so styles.css can apply native-only header
  // guards (sticky header below the status bar). Web never gets this
  // class, so web layout is untouched.
  document.documentElement.classList.add('native-ios');

  // v6 opening (owner 2026-12-29): tap -> logo from dark center
  // -> home, 2-3s TOTAL. No double wait: the splash hides at
  // first paint and the ~1.9s logo clock starts at that same
  // moment (.opening-live unpauses CSS). Tap skips with a fast
  // fade; hard safety removal; reduced-motion ~0.6s.
  document.documentElement.classList.add('opening');
  var openingDone = !!window.__voidOpeningDone;
  function endOpening(tapSkip) {
    if (openingDone) return;
    openingDone = true; window.__voidOpeningDone = true;
    var ov = document.getElementById('openingOverlay');
    var remove = function () {
      document.documentElement.classList.remove('opening');
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    };
    // v6: only tap-skip crossfades (180ms, from current opacity
    // so no pop); natural end already faded via CSS openingOut.
    if (tapSkip === true && ov && !reducedMotionNative && typeof ov.animate === 'function') {
      ov.style.pointerEvents = 'none';
      var cur = parseFloat(window.getComputedStyle(ov).opacity);
      if (isNaN(cur)) cur = 1;
      var anim = ov.animate(
        [{ opacity: cur }, { opacity: 0 }],
        { duration: 260, easing: 'ease-out', fill: 'forwards' });
      if (anim && anim.finished && anim.finished.then) {
        anim.finished.then(remove).catch(remove);
      } else { setTimeout(remove, 270); }
      setTimeout(remove, 500); // hard safety
    } else { remove(); }
  }
  var reducedMotionNative = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('DOMContentLoaded', function () {
    var ov = document.getElementById('openingOverlay');
    if (ov) ov.addEventListener('pointerdown', function () { endOpening(true); });
  });
  // v6: start the logo clock + hide splash together at first
  // paint (double rAF after DOMContentLoaded). Safety: force
  // live after 1.2s even if rAF stalls, so splash never sticks.
  var openingLive = false;
  function goLive() {
    if (openingLive) return;
    openingLive = true;
    document.documentElement.classList.add('opening-live');
    hideSplash();
    setTimeout(endOpening, reducedMotionNative ? 500 : 4300);
  }
  function scheduleLive() {
    if (window.requestAnimationFrame) {
      requestAnimationFrame(function () { requestAnimationFrame(goLive); });
    } else { goLive(); }
    setTimeout(goLive, 900);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleLive);
  } else { scheduleLive(); }

  var Plugins = Cap.Plugins || {};

  // v3 root cause: opening the keyboard scrolls the page up (body is
  // overflow-y:auto since v1), sliding the header under the iOS
  // status bar during the ritual — Sound became unclickable under
  // the battery/signal icons, even though home/input screens (scroll
  // position 0) looked clear. Reset scroll at every phase change so
  // the header always returns below the status bar.
  function resetScroll() {
    try { window.scrollTo(0, 0); } catch (e) { /* cosmetic */ }
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  }

  // Hide web-install UI inside the native app (it can never work here).
  function hideInstallUI() {
    ['installBtn', 'iosInstallHint'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.hidden = true; el.style.display = 'none'; }
    });
  }

  // v6 splash: launchAutoHide false; hide exactly once at first
  // paint (goLive, above) with a short native fade into the black
  // opening overlay — no flash, no gap. 2.5s hard safety hide.
  var splashHidden = false;
  function hideSplash() {
    if (splashHidden) return;
    splashHidden = true;
    if (Plugins.SplashScreen) {
      try { Plugins.SplashScreen.hide({ fadeOutDuration: 150 }); } catch (e) { /* already hidden */ }
    }
  }
  setTimeout(hideSplash, 1000);

  function init() {
    hideInstallUI();
    if (Plugins.StatusBar) {
      try {
        // v2: keep the web view below the status bar (also set in
        // capacitor.config.ts; repeating here is idempotent and covers
        // a config that failed to apply). This shifts the web view
        // frame — it is not padding, so it cannot double with CSS.
        if (Plugins.StatusBar.setOverlaysWebView) {
          Plugins.StatusBar.setOverlaysWebView({ overlay: false });
        }
        Plugins.StatusBar.setStyle({ style: 'DARK' });
        Plugins.StatusBar.setBackgroundColor({ color: '#000000' });
      } catch (e) { /* status bar is cosmetic */ }
    }
    // v6: splash hide moved to goLive() (first paint).

    // v4 keyboard: official @capacitor/keyboard. resize:'none'
    // (also in capacitor.config.ts) + scroll disabled stops
    // WKWebView sliding the page up under the status bar;
    // accessory bar hidden removes the white Done toolbar.
    // Events toggle .keyboard-open so CSS shrinks the stage and
    // keeps input + submit above the keyboard, header pinned.
    if (Plugins.Keyboard) {
      try {
        if (Plugins.Keyboard.setResizeMode) {
          Plugins.Keyboard.setResizeMode({ mode: 'none' });
        }
        if (Plugins.Keyboard.setScroll) {
          Plugins.Keyboard.setScroll({ isDisabled: true });
        }
        if (Plugins.Keyboard.setAccessoryBarVisible) {
          Plugins.Keyboard.setAccessoryBarVisible({ isVisible: false });
        }
        if (Plugins.Keyboard.setStyle) {
          Plugins.Keyboard.setStyle({ style: 'DARK' });
        }
        Plugins.Keyboard.addListener('keyboardWillShow', function (info) {
          document.documentElement.classList.add('keyboard-open');
          if (info && info.keyboardHeight) {
            document.documentElement.style.setProperty(
              '--kb-height', info.keyboardHeight + 'px');
          }
          resetScroll();
        });
        Plugins.Keyboard.addListener('keyboardDidShow', function (info) {
          document.documentElement.classList.add('keyboard-open');
          if (info && info.keyboardHeight) {
            document.documentElement.style.setProperty(
              '--kb-height', info.keyboardHeight + 'px');
          }
          resetScroll();
        });
        Plugins.Keyboard.addListener('keyboardWillHide', function () {
          document.documentElement.classList.remove('keyboard-open');
          setTimeout(resetScroll, 60);
        });
      } catch (e) { /* keyboard plugin is an enhancement */ }
    } else if (worryInputFallback()) {
      // No plugin (should not happen in v4 shell): focus/blur
      // still drive the same CSS so layout never slides.
    }
    // v18: visualViewport tracks the real keyboard height even
    // if plugin events arrive late; CSS pins the typing bar
    // directly above it. No page scroll involved.
    if (window.visualViewport) {
      var vv = window.visualViewport;
      var syncKb = function () {
        var kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        if (kb > 80) {
          document.documentElement.style.setProperty('--kb-height', kb + 'px');
          document.documentElement.classList.add('keyboard-open');
        }
      };
      vv.addEventListener('resize', syncKb);
      vv.addEventListener('scroll', syncKb);
    }
    function worryInputFallback() {
      var el = document.getElementById('worryInput');
      if (!el) return false;
      el.addEventListener('focus', function () {
        document.documentElement.classList.add('keyboard-open');
      });
      el.addEventListener('blur', function () {
        document.documentElement.classList.remove('keyboard-open');
      });
      return true;
    }

    function pulse(style) {
      if (!Plugins.Haptics) return;
      try { Plugins.Haptics.impact({ style: style || 'LIGHT' }); } catch (e) { /* no haptics */ }
    }

    // Soft pulse on submit (only with real text) and on Ready.
    var releaseBtn = document.getElementById('releaseBtn');
    var worryInput = document.getElementById('worryInput');
    var worryForm = document.getElementById('worryForm');
    if (worryForm) {
      worryForm.addEventListener('submit', function () {
        // v15 haptic map: real submit = MEDIUM (the meaningful
        // moment), empty submit = one selection tick only.
        if (worryInput && worryInput.value.trim()) pulse('MEDIUM');
        else selection();
      });
    }
    var readyBtn = document.getElementById('readyBtn');
    if (readyBtn) readyBtn.addEventListener('click', function () { pulse('LIGHT'); resetScroll(); });

    // v5 haptic sync (press-state pattern): light impact on
    // choice/finale/skip, selection tick on sound/mode/back.
    // Existing submit/Ready/breath/finale pulses unchanged.
    function selection() {
      if (!Plugins.Haptics) return;
      try {
        if (Plugins.Haptics.selectionChanged) Plugins.Haptics.selectionChanged();
        else pulse('LIGHT');
      } catch (e) { /* no haptics */ }
    }
    // v15 map: choice/Again/other = LIGHT, Done/Skip = selection.
    ['chooseRelease', 'chooseManifest',
     'finaleAgain', 'finaleOther'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', function () { pulse('LIGHT'); });
    });
    ['finaleDone', 'skipBtn'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', selection);
    });
    // v8: sound haptic fires from app.js only on a real change
    // (VoidNative.soundSelection) — not on no-op active-side taps.
    ['modeToggle', 'choiceBack'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', selection);
    });

    var privacyLink = document.querySelector('.footer-link');
    if (privacyLink) privacyLink.addEventListener('click', selection);
    // v3: scroll reset on submit, finale choices, mode/choice changes.
    if (worryForm) worryForm.addEventListener('submit', resetScroll);
    ['finaleDone', 'finaleAgain', 'finaleOther', 'modeToggle',
     'chooseRelease', 'chooseManifest', 'skipBtn'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', function () {
        resetScroll();
        setTimeout(resetScroll, 350); // after keyboard-close/layout settle
      });
    });
    // Entering breathing/finale phases: pin to top (CSS also locks
    // scroll in those phases on native, so it cannot drift back up).
    if (window.MutationObserver) {
      var lastPhaseClass = '';
      new MutationObserver(function () {
        var phase = document.body.className;
        if (phase !== lastPhaseClass &&
            (phase.indexOf('breathing-focus') !== -1 || phase.indexOf('reveal-finale') !== -1)) {
          resetScroll();
        }
        lastPhaseClass = phase;
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    // Keyboard closing can leave a residual scroll offset; clear it
    // when the input loses focus.
    if (worryInput) worryInput.addEventListener('blur', function () {
      setTimeout(resetScroll, 50);
    });

    // Gentle pulse at each breath phase change (in / out).
    var breathLabel = document.getElementById('breathLabel');
    if (breathLabel && window.MutationObserver) {
      var lastPhase = '';
      new MutationObserver(function () {
        var phase = breathLabel.textContent.trim();
        if ((phase === 'Breathe in' || phase === 'Breathe out') && phase !== lastPhase) {
          pulse('LIGHT');
        }
        lastPhase = phase;
      }).observe(breathLabel, { childList: true, characterData: true, subtree: true });
    }

    // One gentle haptic pulse when a finale reveal starts (both modes).
    // Observes the existing finale element; app code untouched.
    var finale = document.getElementById('revealFinale');
    if (finale && Plugins.Haptics && window.MutationObserver) {
      var wasPlaying = false;
      new MutationObserver(function () {
        var playing = finale.classList.contains('playing') && !finale.hidden;
        if (playing && !wasPlaying) {
          // v18 success morph: ONE soft tick when the gold
          // check finishes drawing (~1.85s), not at reveal start.
          setTimeout(function () {
            if (!finale.classList.contains('playing') || finale.hidden) return;
            try {
              if (Plugins.Haptics.selectionChanged) Plugins.Haptics.selectionChanged();
              else Plugins.Haptics.impact({ style: 'LIGHT' });
            } catch (e) { /* no haptics */ }
          }, 1850);
        }
        wasPlaying = playing;
      }).observe(finale, { attributes: true, attributeFilter: ['class', 'hidden'] });
    }
  }

  // Native share, ready for a future share hook. No UI added in v1,
  // and the user's typed words are never part of the shared text.
  window.VoidNative = {
    // One selection tick per real sound change: start->changed->end.
    soundSelection: function () {
      if (!Plugins.Haptics) return;
      try {
        if (Plugins.Haptics.selectionStart) Plugins.Haptics.selectionStart();
        if (Plugins.Haptics.selectionChanged) Plugins.Haptics.selectionChanged();
        if (Plugins.Haptics.selectionEnd) Plugins.Haptics.selectionEnd();
        if (!Plugins.Haptics.selectionChanged && Plugins.Haptics.impact) {
          Plugins.Haptics.impact({ style: 'LIGHT' });
        }
      } catch (e) { /* no haptics */ }
    },
    starLanding: function () {
      if (!Plugins.Haptics) return;
      try { Plugins.Haptics.impact({ style: 'LIGHT' }); } catch (e) { /* no haptics */ }
    },
    share: function () {
      if (!Plugins.Share) return Promise.resolve(false);
      return Plugins.Share.share({
        title: 'The Void Space',
        text: 'A quiet place to set things down. Less stress. Less baggage. More comfort.',
        url: 'https://gandipraneeth.github.io/thevoidspace/',
        dialogTitle: 'Share The Void Space'
      }).then(function () { return true; }).catch(function () { return false; });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
