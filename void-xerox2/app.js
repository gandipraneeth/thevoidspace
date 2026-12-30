/* The Void Space — UI wiring. All data stays in this browser. */
(function () {
  'use strict';
  const core = window.VoidCore;

  const canvas = document.getElementById('voidCanvas');
  const ctx = canvas.getContext('2d');
  const form = document.getElementById('worryForm');
  const input = document.getElementById('worryInput');
  const releaseBtn = document.getElementById('releaseBtn');
  const promptText = document.getElementById('promptText');
  const stageArea = document.getElementById('stageArea');
  const stageText = document.getElementById('stageText');
  const breathWrap = document.getElementById('breathWrap');
  const breathLungs = document.getElementById('breathLungs');
  const lungExpand = document.getElementById('lungExpand');
  const breathLabel = document.getElementById('breathLabel');
  const breathCycle = document.getElementById('breathCycle');
  const releaseReveal = document.getElementById('releaseReveal');
  const releaseRevealWords = releaseReveal
    ? releaseReveal.querySelectorAll('.reveal-word') : [];
  const breathePause = document.getElementById('breathePause');
  const readyBtn = document.getElementById('readyBtn');
  const skipBtn = document.getElementById('skipBtn');
  const choiceFrame = document.getElementById('choiceFrame');
  const choiceWord = document.getElementById('choiceWord');
  const revealFinale = document.getElementById('revealFinale');
  const revealFinaleLine = document.getElementById('revealFinaleLine');
  const starWriting = document.getElementById('starWriting');
  const starWriteLetters = document.getElementById('starWriteLetters');
  const starSparkles = document.getElementById('starSparkles');
  const starPen = document.getElementById('starPen');
  let starWriteRaf = 0;
  let starWriteBuilt = null; // [{glow, core, length, x}] per letter
  let starSparkleList = [];
  let scatterRaf = 0;
  let scatterParticles = [];
  const BREATHE_PAUSE_MS = 2800; // legacy hold constant; Ready gate now controls breathing
  const REVEAL_FINALE_MS = 6500; // growing line held 6-7s, both modes
  let readyMode = null; // true=Manifest, false=Release, null=no gate
  let ritualMode = null; // true=Manifest, false=Release, null=no ritual running
  let currentLinePick = null; // reveal-lines plugin pick {line, style}
  let readyGeneration = 0;
  const closingLine = document.getElementById('closingLine');
  const status = document.getElementById('status');
  const releaseCount = document.getElementById('releaseCount');
  const todayCount = document.getElementById('todayCount');
  const releaseMessage = document.getElementById('releaseMessage');
  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  const soundLabel = document.getElementById('soundLabel');

  const STATS_KEY = 'voidspace.stats.v1';
  const SOUND_KEY = 'voidspace.sound.v1';

  // matchMedia is universal in modern browsers, but never assume it.
  const motionQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reducedMotion = !!(motionQuery && motionQuery.matches);
  if (motionQuery) {
    const onMotionChange = function (e) {
      reducedMotion = !!e.matches;
      if (busy) return;
      if (reducedMotion && orbitText) {
        // Static text instead of the revolving orbit.
        stageTextValue = orbitText;
        orbitLetters = [];
        orbitText = '';
        stageText.style.visibility = '';
        activeFit = computeStageFit(stageTextValue);
        renderStageText(activeFit);
      } else if (!reducedMotion && stageTextValue) {
        orbitText = stageTextValue;
        stageTextValue = '';
        buildOrbitLetters(orbitText);
        orbitEpoch = performance.now();
        stageText.textContent = '';
        stageText.style.visibility = 'hidden';
      }
    };
    if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotionChange);
    else if (typeof motionQuery.addListener === 'function') motionQuery.addListener(onMotionChange);
  }

  const finePointer = typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: fine)').matches;

  // localStorage can throw on access (private mode, sandboxed frames).
  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  let promptIndex = 0;
  let closingIndex = 0;
  let busy = false;
  let soundOn = false;
  let audioCtx = null;
  let masterOut = null;
  // Every live oscillator is tracked so minimizing the app can
  // stop sound immediately — scheduled hum/tones must never keep
  // playing from the background. Generation counters invalidate
  // anything scheduled before an interruption, so nothing sounds
  // late or twice when the app comes back.
  const activeOscillators = new Set();
  let audioGeneration = 0;
  let sequenceGeneration = 0;
  let interruptedWhileHidden = false;
  // Praneeth asked for unmistakably louder sound ("if they want
  // they will reduce the volume"): the mix is driven hard into a
  // limiter-style compressor, so it is clearly audible on a phone
  // at half volume without harsh clipping.
  const MASTER_GAIN = 1.35;
  let stars = [];
  // Globe orbit state: the typed letters revolve around the black
  // hole while typing, then the same orbit accelerates into it.
  let orbitLetters = [];
  let orbitText = '';
  let orbitEpoch = 0; // performance.now() when the phrase was front-center
  let spinning = false;
  let spinStart = 0;
  let spinPhase0 = 0; // orbit phase captured at release
  let crushStart = 0; // swallowed words crushed into the core
  let crushGlyphs = [];
  let darkStart = 0; // all light dies before the blast
  let blastStart = 0;
  let blastActive = false;
  let blastParticles = [];
  let releaseText = '';
  // Breathing focus blur is baked into canvas pixels (manual
  // downscale/upscale snapshot), never CSS filter: blur() — that
  // silently failed on Praneeth's phone, leaving the background
  // sharp. The snapshot is pre-rendered once per breathing phase.
  let breathingActive = false;
  let breathingStart = 0;
  let blurSnapshot = null;
  // Opening choice: the whole Void sits behind a baked-pixel
  // blur (same reliable technique as breathing focus); picking
  // a mode fades that blur out as the typing frame rises.
  let choiceBlurSnapshot = null;
  let choiceBlurFadeStart = 0;
  const CHOICE_BLUR_FADE_MS = 850;
  // The gold accretion-disc line stays visible always. Typed
  // letters sit exactly on its path and replace only their own
  // small segment of it; the remaining arc keeps the gold line
  // (see computeDiscGaps / core.orbitLineSegments).
  // The one fit driving both the stage text and the particle sampling
  // for the current release; recomputed (from the stage area, never the
  // text node) when a resize lands mid-sequence.
  let activeFit = null;
  // The worry currently shown as DOM stage text (reduced-motion path),
  // kept so a resize can refit the exact original text.
  let stageTextValue = '';
  let rafId = null;
  let viewW = 0;
  let viewH = 0;
  let resizeTimer = null;
  // Hidden-tab spans, so backgrounding pauses the sequence instead of
  // skipping phases when the tab becomes visible again.
  let pauses = [];
  let hiddenSince = null;

  function elapsedSince(start, now) {
    const spans = hiddenSince == null ? pauses : pauses.concat([{ start: hiddenSince, end: now }]);
    return core.activeElapsedMs(start, now, spans);
  }

  // Minimize / app-switch behavior (owner requirement): the
  // moment the app is hidden, all sound stops and any running
  // Release/Manifest sequence is interrupted. On return the app
  // restarts cleanly from the ready state — input enabled, no
  // half-finished sequence, sound restored for the next release.
  // The typed words are never retained for a replay (privacy),
  // and the release was already counted once, so nothing is
  // double-counted. Idle typing is left exactly as it was.
  function handleHidden() {
    if (hiddenSince == null) hiddenSince = performance.now();
    stopAllSound();
    if (typeof cancelChoiceTransition === 'function') cancelChoiceTransition();
    if (busy) {
      interruptedWhileHidden = true;
      resetSequenceToReady();
    }
  }

  function handleVisible() {
    if (hiddenSince != null) {
      pauses.push({ start: hiddenSince, end: performance.now() });
      hiddenSince = null;
      if (pauses.length > 40) pauses = pauses.slice(-20);
    }
    restoreSound();
    if (interruptedWhileHidden) {
      interruptedWhileHidden = false;
      // A stale timer may have restarted breathing while hidden;
      // reset again so the return is always a clean ready state.
      if (busy || breathingActive) resetSequenceToReady();
      announce('Welcome back. Type again when you are ready.');
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) handleHidden();
    else handleVisible();
  });
  // pagehide covers minimize/close paths visibilitychange can
  // miss (installed PWA, bfcache); pageshow restores from bfcache.
  window.addEventListener('pagehide', handleHidden);
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) handleVisible();
  });

  function resetSequenceToReady() {
    sequenceGeneration += 1; // stale rAF steps/timers become no-ops
    busy = false;
    spinning = false;
    blastActive = false;
    blastParticles = [];
    crushGlyphs = [];
    breathingActive = false;
    blurSnapshot = null;
    releaseText = '';
    if (typeof manifestSending !== 'undefined') manifestSending = false;
    if (typeof manifestText !== 'undefined') manifestText = '';
    if (typeof manifestParticles !== 'undefined') manifestParticles = [];
    if (typeof manifestSettleStars !== 'undefined') manifestSettleStars = [];
    clearOrbit();
    clearStageText();
    stageText.style.visibility = '';
    breathWrap.hidden = true;
    if (releaseReveal) releaseReveal.hidden = true;
    if (typeof manifestReveal !== 'undefined' && manifestReveal) {
      manifestReveal.hidden = true;
    }
    if (breathePause) breathePause.hidden = true;
    readyMode = null;
    hideSkip();
    stopStarWriting();
    if (revealFinale) { revealFinale.hidden = true; revealFinale.classList.remove('playing'); }
    if (choiceFrame) choiceFrame.hidden = true;
    if (choiceWord) choiceWord.hidden = true;
    document.body.classList.remove('breathing-focus', 'reveal-finale');
    lungExpand.style.transform = '';
    breathLungs.style.removeProperty('--lung-glow');
    breathLungs.style.removeProperty('--lung-line');
    breathLungs.style.removeProperty('--lung-tree-glow');
    closingLine.textContent = '';
    input.disabled = false;
    releaseBtn.disabled = false;
  }

  function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function loadStats() {
    try {
      const raw = storageGet(STATS_KEY);
      return core.statsForDate(raw ? JSON.parse(raw) : null, todayKey());
    } catch (e) {
      return core.emptyStats();
    }
  }

  function saveStats(stats) {
    storageSet(STATS_KEY, JSON.stringify(stats));
  }

  function renderStats() {
    const s = loadStats();
    releaseCount.textContent = core.formatCount(s.total);
    todayCount.textContent = core.formatCount(s.today);
    releaseMessage.textContent = s.total > 0 ? core.releaseMessage(s.total) : 'Nothing released yet. The void is patient.';
  }

  function announce(msg) { status.textContent = msg; }

  /* ---------- sound (generated tones, no audio files) ---------- */
  // Everything routes through a limiter-style compressor so the
  // loud mix (weighted toward 150-500Hz harmonics phone speakers
  // can actually reproduce) stays clear instead of clipping.
  function outputNode() {
    if (!masterOut && audioCtx) {
      masterOut = audioCtx.createGain();
      masterOut.gain.value = soundOn ? MASTER_GAIN : 0;
      if (typeof audioCtx.createDynamicsCompressor === 'function') {
        const comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.knee.value = 12;
        comp.ratio.value = 10;
        comp.attack.value = 0.003;
        comp.release.value = 0.22;
        masterOut.connect(comp);
        comp.connect(audioCtx.destination);
      } else {
        masterOut.connect(audioCtx.destination);
      }
    }
    return masterOut;
  }

  function registerOscillator(osc, gainNode) {
    activeOscillators.add(osc);
    osc.onended = function () {
      activeOscillators.delete(osc);
      try { osc.disconnect(); } catch (e) { /* already gone */ }
      if (gainNode) {
        try { gainNode.disconnect(); } catch (e) { /* already gone */ }
      }
    };
  }

  // Immediate silence: stop every scheduled oscillator, mute the
  // master, and suspend the context so nothing can sound while
  // the app is minimized. Safe to call repeatedly.
  function stopAllSound() {
    audioGeneration += 1;
    activeOscillators.forEach(function (osc) {
      try { osc.stop(0); } catch (e) { /* already stopped */ }
      try { osc.disconnect(); } catch (e) { /* already gone */ }
    });
    activeOscillators.clear();
    if (masterOut && audioCtx) {
      const now = audioCtx.currentTime;
      try {
        masterOut.gain.cancelScheduledValues(now);
        masterOut.gain.setValueAtTime(0, now);
      } catch (e) { /* context closing */ }
    }
    if (audioCtx && audioCtx.state === 'running') {
      const p = audioCtx.suspend();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
  }

  // Back in the foreground: sound is able to play again. Resume
  // may still need a tap on some browsers; the next release
  // gesture calls ensureAudio() either way.
  function restoreSound() {
    if (!soundOn || !audioCtx || document.hidden) return;
    if (masterOut) {
      const now = audioCtx.currentTime;
      try {
        masterOut.gain.cancelScheduledValues(now);
        masterOut.gain.setValueAtTime(masterOut.gain.value, now);
        masterOut.gain.linearRampToValueAtTime(MASTER_GAIN, now + 0.08);
      } catch (e) { /* context closing */ }
    }
    if (audioCtx.state === 'suspended') {
      const p = audioCtx.resume();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
  }

  function ensureAudio() {
    if (document.hidden) return;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try { audioCtx = new AC(); } catch (e) { audioCtx = null; }
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      const p = audioCtx.resume();
      if (p && typeof p.catch === 'function') p.catch(function () { /* needs a user gesture */ });
    }
  }

  function tone(freq, durationSec, gainValue, delaySec) {
    if (!soundOn || !audioCtx || document.hidden) return;
    const generation = audioGeneration;
    // Never schedule on a suspended context: the tone would sound later,
    // uninvited, on the first user gesture. Resume first, then schedule
    // only if the context is actually running.
    if (audioCtx.state !== 'running') {
      const p = audioCtx.resume();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          // Only if nothing interrupted us meanwhile (minimize
          // bumps the generation) — never sound late or twice.
          if (generation === audioGeneration && !document.hidden
            && soundOn && audioCtx && audioCtx.state === 'running') {
            scheduleTone(freq, durationSec, gainValue, delaySec);
          }
        }).catch(function () { /* still needs a gesture */ });
      }
      return;
    }
    scheduleTone(freq, durationSec, gainValue, delaySec);
  }

  function scheduleTone(freq, durationSec, gainValue, delaySec) {
    const t0 = audioCtx.currentTime + (delaySec || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(gainValue, t0 + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
    // connect() chaining returns undefined in older WebKit — connect stepwise.
    osc.connect(gain);
    gain.connect(outputNode());
    registerOscillator(osc, gain);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.05);
  }

  function setSound(on, fromInit) {
    soundOn = on;
    soundToggle.setAttribute('aria-pressed', String(on));
    /* Sound [On|Off] xerox: aria-pressed drives gold state in CSS */
    soundToggle.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
    storageSet(SOUND_KEY, on ? '1' : '0');
    // At init there has been no user gesture yet: don't create an
    // AudioContext or schedule a preview tone that could sound later.
    // The context is created lazily on the first toggle/release gesture.
    if (on && !fromInit) {
      ensureAudio();
      const out = outputNode();
      if (out && audioCtx) {
        const now = audioCtx.currentTime;
        if (typeof out.gain.cancelAndHoldAtTime === 'function') out.gain.cancelAndHoldAtTime(now);
        else { out.gain.cancelScheduledValues(now); out.gain.setValueAtTime(out.gain.value, now); }
        out.gain.linearRampToValueAtTime(MASTER_GAIN, now + 0.06);
      }
      // Loud preview so turning sound on is unmistakable.
      tone(392, 0.7, 0.24, 0); tone(784, 0.5, 0.09, 0); tone(1176, 0.35, 0.03, 0);
    }
    if (!on && masterOut && audioCtx) {
      // Silence already-scheduled hum/tones too, with a short fade
      // so the toggle never clicks.
      const now = audioCtx.currentTime;
      if (typeof masterOut.gain.cancelAndHoldAtTime === 'function') masterOut.gain.cancelAndHoldAtTime(now);
      else { masterOut.gain.cancelScheduledValues(now); masterOut.gain.setValueAtTime(masterOut.gain.value, now); }
      masterOut.gain.linearRampToValueAtTime(0, now + 0.06);
    }
  }

  soundToggle.addEventListener('click', function () { setSound(!soundOn); });

  /* ---------- canvas: stars + dissolve particles ---------- */
  function resize() {
    // Use the canvas CSS box (not innerWidth, which includes the desktop
    // scrollbar) so drawing coordinates match what is on screen.
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (!w || !h) return;
    if (w === viewW && h === viewH && canvas.width) return;
    viewW = w;
    viewH = h;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    blurSnapshot = null; // geometry changed; recapture next frame
    choiceBlurSnapshot = null;
    choiceBlurFadeStart = 0;
    seedStars();
    // A resize/rotation changes the orbit geometry; replan the
    // revolving letters for the new stage size (phase is preserved,
    // so the phrase does not jump).
    if (orbitText && !reducedMotion) buildOrbitLetters(orbitText);
    // Reduced-motion DOM text refits in place.
    if (stageTextValue && reducedMotion) {
      activeFit = computeStageFit(stageTextValue);
      renderStageText(activeFit);
    }
  }

  // Debounce: mobile browsers fire resize repeatedly as the URL bar
  // shows/hides and during rotation.
  function scheduleResize() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { resizeTimer = null; resize(); }, 120);
  }

  function seedStars() {
    const rand = core.mulberry32(20261218);
    const count = Math.round(Math.min(190, Math.max(70, (viewW * viewH) / 14000)));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand() * viewW,
        y: rand() * viewH,
        r: 0.5 + rand() * 1.5,
        phase: rand() * Math.PI * 2,
        speed: 0.3 + rand() * 0.9,
      });
    }
  }

  function drawStars(now) {
    for (const s of stars) {
      const twinkle = reducedMotion ? 0.75 : 0.55 + 0.45 * Math.sin(s.phase + now * 0.001 * s.speed);
      ctx.globalAlpha = 0.12 + 0.4 * twinkle;
      ctx.fillStyle = '#e5e5e5';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Measure text exactly as the stage text renders it: same computed
  // font family and weight, so canvas fitting/sampling and DOM layout
  // agree on every line width.
  let measureCtx = null;
  let stageFont = null;
  function measureStageText(s, size) {
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    if (!stageFont) {
      const cs = window.getComputedStyle(stageText);
      stageFont = { weight: cs.fontWeight || '600', family: cs.fontFamily || 'sans-serif' };
    }
    measureCtx.font = stageFont.weight + ' ' + size + 'px ' + stageFont.family;
    return measureCtx.measureText(s).width;
  }

  // The revolving words are set in Calibri where available, with
  // Carlito (metric-compatible) and system fallbacks — no font files
  // are embedded or downloaded. Measurement and drawing share this
  // stack so letter spacing and gold-line gaps stay exact.
  const ORBIT_FONT_FAMILY = "Calibri, Carlito, 'Segoe UI', system-ui, sans-serif";
  const ORBIT_FONT_WEIGHT = '600';
  function measureOrbitText(s, size) {
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    measureCtx.font = ORBIT_FONT_WEIGHT + ' ' + size + 'px ' + ORBIT_FONT_FAMILY;
    return measureCtx.measureText(s).width;
  }

  // Fit a worry into the stage AREA (the parent container, whose size
  // does not depend on whether the text node is empty). This single
  // fit — font size, line breaks, line height, block height — drives
  // both the DOM stage text and the particle sampling, so the worry
  // keeps its size and position when it converts to particles, and a
  // resize mid-dissolve refits to the same answer release would give.
  function computeStageFit(text) {
    // Measure with the stage text box unreserved: its fitted width
    // would otherwise inflate the card's min-content size and feed
    // back into the measurement after a resize to a narrower screen.
    // Callers re-apply the reservation (renderStageText /
    // reserveStageBlock) in the same task, so nothing flickers.
    stageText.style.width = '';
    stageText.style.height = '';
    const rect = stageArea.getBoundingClientRect();
    const fitWidth = core.stageFitWidth(rect.width, viewW || window.innerWidth);
    // The stage area's resting height comes from its CSS min-height
    // (210px, 180px on phones, 118px on short screens) — unaffected by
    // the block currently reserved inside it.
    const baseHeight = parseFloat(window.getComputedStyle(stageArea).minHeight) || rect.height;
    const budget = core.stageHeightBudget(baseHeight, viewH || window.innerHeight);
    return core.fitStageBlock(text, measureStageText, fitWidth, {
      maxSize: 40, minSize: 10, maxLines: 8, maxBlockHeight: budget,
    });
  }

  // Size the stage text box to the fitted block and keep that space
  // reserved while the text dissolves, so the stage does not collapse
  // (and the form does not jump) when the text node empties.
  function reserveStageBlock(fit) {
    stageText.style.width = fit.width + 'px';
    stageText.style.height = Math.ceil(fit.blockHeight) + 'px';
  }

  // Render the fitted lines as DOM text: same font size, same explicit
  // line breaks, same line height the particle sampling will use.
  function renderStageText(fit) {
    stageText.style.fontSize = fit.size + 'px';
    stageText.style.lineHeight = fit.lineHeight + 'px';
    reserveStageBlock(fit);
    stageText.textContent = fit.lines.join('\n');
  }

  function clearStageText() {
    stageText.textContent = '';
    stageText.style.fontSize = '';
    stageText.style.lineHeight = '';
    stageText.style.width = '';
    stageText.style.height = '';
    stageText.classList.remove('fading');
    stageTextValue = '';
    activeFit = null;
  }

  /* ---------- the black hole (Gargantua-style, warm centerpiece) ---------- */
  // The hole itself carries the reference palette: cream photon ring,
  // amber-brown accretion disc, warm glow. Everything else — letters,
  // stars, UI — stays black, white and grey.
  const HOLE_TILT = -0.045; // disc plane tilt, radians
  // Cinematic disc proportions from the Gargantua reference: the
  // gold orbit line stretches far beyond the sphere, nearly the
  // full stage width, while the sphere stays comparatively small.
  // The bright line is the s=0.88 disc layer (rx 2.72r*0.88,
  // ry 0.125r*0.88, center offset 0.10r). Typed words travel this
  // exact path, replacing only their own segment of the gold line
  // while the remaining arc stays gold.
  const DISC_RX = 2.72;
  const DISC_RY = 0.125;
  const DISC_ORBIT_RX = 2.394;
  const DISC_ORBIT_RY = 0.11;
  const DISC_ORBIT_Y = 0.10;

  function holeCenter() {
    const rect = stageArea.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      w: rect.width,
      h: rect.height,
      r: Math.max(44, Math.min(108, Math.min(rect.width, rect.height) * 0.24)),
    };
  }

  // Arc length along an ellipse from angle 0 to `theta`, so dash
  // streaks stay continuous when the line is drawn in segments
  // around the letters replacing pieces of it.
  function ellipseArcLength(rx, ry, theta) {
    const steps = 24;
    const h = theta / steps;
    const speed = function (t) {
      const dx = rx * Math.sin(t);
      const dy = ry * Math.cos(t);
      return Math.sqrt(dx * dx + dy * dy);
    };
    let sum = speed(0) + speed(theta);
    for (let i = 1; i < steps; i++) sum += speed(i * h) * (i % 2 ? 4 : 2);
    return (sum * h) / 3;
  }

  // One half of the accretion disc: layered warm streaks on a thin
  // ellipse crossing the sphere. front=false draws the far half
  // (behind the sphere, dimmer); front=true the near half crossing
  // in front of the sphere, brighter. `gaps` are ellipse-angle
  // intervals where typed letters replace the gold line: only those
  // wording spaces are interrupted, the remaining arc stays gold.
  function drawDiscHalf(c, front, now, spinP, gaps) {
    const flow = reducedMotion ? 0 : now * (0.012 + (spinP ? spinP * spinP * 0.11 : 0));
    const layers = front
      ? [
          { s: 1.00, w: 0.085, color: 'rgba(146,92,48,0.50)', dash: null },
          { s: 0.94, w: 0.058, color: 'rgba(201,141,78,0.68)', dash: [110, 44] },
          { s: 0.88, w: 0.034, color: 'rgba(232,184,119,0.85)', dash: [76, 34] },
          { s: 0.83, w: 0.016, color: 'rgba(255,241,214,0.95)', dash: [52, 26] },
        ]
      : [
          { s: 1.00, w: 0.075, color: 'rgba(122,76,40,0.32)', dash: null },
          { s: 0.92, w: 0.048, color: 'rgba(168,112,62,0.40)', dash: [96, 48] },
          { s: 0.85, w: 0.026, color: 'rgba(214,164,104,0.48)', dash: [64, 36] },
        ];
    const segments = core.orbitLineSegments(
      gaps, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(HOLE_TILT);
    for (const layer of layers) {
      const rx = c.r * DISC_RX * layer.s;
      const ry = c.r * DISC_RY * layer.s;
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = Math.max(1, c.r * layer.w);
      for (const segment of segments) {
        if (layer.dash) {
          ctx.setLineDash(layer.dash);
          ctx.lineDashOffset = -flow - ellipseArcLength(rx, ry, segment[0]);
        } else {
          ctx.setLineDash([]);
        }
        ctx.beginPath();
        ctx.ellipse(0, c.r * 0.10, rx, ry, 0, segment[0], segment[1]);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.setLineDash([]);
  }

  // Back layers: warm glow, far disc half, and the lensed halo arching
  // over the top of the sphere. Drawn before the back-orbit letters
  // are occluded by the sphere in drawHoleFront.
  function drawHoleBack(c, now, spinP, gaps) {
    const glow = ctx.createRadialGradient(c.x, c.y, c.r * 0.5, c.x, c.y, c.r * 3.4);
    glow.addColorStop(0, 'rgba(255,214,160,0.16)');
    glow.addColorStop(0.5, 'rgba(232,184,119,0.055)');
    glow.addColorStop(1, 'rgba(232,184,119,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * 3.4, 0, Math.PI * 2);
    ctx.fill();

    drawDiscHalf(c, false, now, spinP, gaps);

    // Lensed halo arch: light from the far disc bending over the
    // top of the sphere, end to end, feet flaring out into the
    // disc streams — with a fainter matching arc under the
    // bottom. Deliberately translucent: a soft golden veil, only
    // slightly visible, never a bright solid ring. Drawn behind
    // the sphere and the far-orbit letters, so the revolving
    // words stay readable in front of it.
    drawLensedArch(c, now, spinP, true);
    drawLensedArch(c, now, spinP, false);
  }

  // One lensed arch (top=true arches over the sphere, top=false is
  // the fainter arc beneath it). Layered translucent streaks whose
  // radius flares outward at the feet, so the arch flows into the
  // disc streams at each end instead of stopping at the sphere.
  function drawLensedArch(c, now, spinP, top) {
    const flow = reducedMotion ? 0 : now * (0.010 + (spinP ? spinP * spinP * 0.09 : 0));
    const layers = 15;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(HOLE_TILT);
    ctx.lineCap = 'round';
    for (let i = 0; i < layers; i++) {
      const f = i / (layers - 1); // 0 inner edge → 1 outer edge
      // Alpha peaks mid-band and fades at both edges: a veil.
      const veil = Math.sin(Math.PI * (0.12 + 0.76 * f));
      const alpha = (top ? 0.16 : 0.095) * veil;
      const baseR = 1.04 + f * 0.36; // band from 1.04r to 1.40r
      const flare = top ? 0.42 : 0.28; // feet sweep far out into the wide disc streams
      const tone = i % 3 === 0
        ? 'rgba(255,240,218,' : i % 3 === 1
          ? 'rgba(246,214,168,' : 'rgba(228,182,124,';
      ctx.strokeStyle = tone + alpha.toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, c.r * 0.04);
      ctx.shadowColor = 'rgba(255,214,160,0.30)';
      ctx.shadowBlur = 20;
      // Fine flowing streaks along the arch, like light streaming
      // around the hole; dash phase shifts per layer so the band
      // reads as one translucent flow, not separate dashes.
      ctx.setLineDash([c.r * 2.6, c.r * 0.05]);
      ctx.lineDashOffset = -flow * (top ? 1 : -0.7) - i * c.r * 0.31;
      ctx.beginPath();
      const steps = 56;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps; // 0 at one foot → 1 at the other
        const ang = top ? Math.PI + t * Math.PI : t * Math.PI;
        const spread = Math.pow(Math.abs(2 * t - 1), 3);
        const rad = c.r * (baseR + flare * spread * (0.55 + 0.45 * f));
        const px = Math.cos(ang) * rad;
        // Feet settle onto the disc line (offset 0.10r) so the
        // arch merges into the streams end to end.
        const py = Math.sin(ang) * rad * (top ? 1 : 0.94)
          + c.r * DISC_ORBIT_Y * spread;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.setLineDash([]);
  }

  // Front layers: the pure black sphere (occluding back-orbit
  // letters), thin photon ring, the lensed crescent under the bottom,
  // and the near disc half crossing in front.
  function drawHoleFront(c, now, spinP, gaps) {
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(HOLE_TILT);
    // Photon ring at the sphere's edge.
    ctx.strokeStyle = 'rgba(255,248,236,0.95)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(255,226,180,0.9)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, c.r * 1.005, 0, Math.PI * 2);
    ctx.stroke();
    // Lensed crescent below: the far disc seen under the sphere,
    // kept translucent to match the arch veil above.
    ctx.strokeStyle = 'rgba(255,240,218,0.26)';
    ctx.lineWidth = c.r * 0.045;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, c.r * 1.11, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
    ctx.restore();

    drawDiscHalf(c, true, now, spinP, gaps);
  }

  /* ---------- globe orbit: words revolve around the hole ---------- */
  // The words travel the gold disc line itself — the same ellipse,
  // tilt and center offset — each letter replacing only its own
  // wording space in the line. The rest of the line remains gold,
  // and letters + remaining line revolve together around the hole.
  function orbitBaseRx(c) { return c.r * DISC_ORBIT_RX; }

  // Lay the typed words out on orbit rings around the globe. Each
  // letter keeps its arc offset from the phrase center; the whole
  // phrase then revolves as one, reading left-to-right across the
  // front of the globe and disappearing behind it.
  function buildOrbitLetters(text) {
    const c = holeCenter();
    // One ring on the gold disc line, using its full ellipse arc:
    // long worries shrink to fit instead of stacking below the line.
    const plan = core.orbitPlan(
      text, measureOrbitText, orbitBaseRx(c), c.r * DISC_ORBIT_RY);
    const out = [];
    plan.rings.forEach(function (ring, ringIndex) {
      let cursor = -ring.width / 2;
      const ringRy = c.r * DISC_ORBIT_RY;
      const ringRx = orbitBaseRx(c);
      for (const ch of ring.text) {
        const w = measureOrbitText(ch, plan.size);
        if (ch !== ' ') {
          out.push({
            ch: ch,
            ringIndex: ringIndex,
            ringScale: ring.scale,
            ringOffset: 0,
            // Even arc-length spacing on the disc-line ellipse,
            // so letters never bunch at the limbs.
            delta: core.orbitPhiForArc(cursor + w / 2, ringRx, ringRy),
            // This letter's own wording space on the line: the
            // gold line is interrupted only across this span.
            deltaStart: core.orbitPhiForArc(cursor - 1, ringRx, ringRy),
            deltaEnd: core.orbitPhiForArc(cursor + w + 1, ringRx, ringRy),
            size: plan.size,
          });
        }
        cursor += w;
      }
    });
    orbitLetters = out;
  }

  function clearOrbit() {
    orbitLetters = [];
    orbitText = '';
    spinning = false;
    crushStart = 0;
    crushGlyphs = [];
    darkStart = 0;
  }

  function currentOrbitPhase(now) {
    if (spinning) {
      const p = Math.min(1, elapsedSince(spinStart, now) / core.SPIN_MS);
      return spinPhase0 + core.releaseOrbitStateAt(p).rotation;
    }
    return core.idleOrbitPhase(elapsedSince(orbitEpoch, now));
  }

  // Shared orbit state for one frame: idle revolution while typing,
  // accelerating spin after Enter.
  function orbitFrameState(now) {
    if (spinning) {
      const spinP = Math.min(1, elapsedSince(spinStart, now) / core.SPIN_MS);
      const state = core.releaseOrbitStateAt(spinP);
      return {
        phase: spinPhase0,
        spinP: spinP,
        spinRotation: state.rotation,
        radiusFactor: state.radiusFactor,
        stateAlpha: state.alpha,
        stretch: state.stretch,
        sizeFactor: state.sizeFactor,
      };
    }
    return {
      phase: core.idleOrbitPhase(elapsedSince(orbitEpoch, now)),
      spinP: 0,
      spinRotation: 0,
      radiusFactor: 1,
      stateAlpha: 1,
      stretch: 1,
      sizeFactor: 1,
    };
  }

  // One letter's orbit position this frame. Gravity grabs letters
  // one by one, in random order: each resists, stretches toward the
  // center, then is dragged in while the rest keep orbiting.
  function letterOrbit(l, state) {
    const cap = spinning ? core.captureStateAt(state.spinP, l.capture) : null;
    const pull = cap ? cap.pull : 0;
    // One orbit line, one speed — seamless from idle revolution
    // into the spin; a captured letter whips harder as it falls.
    const ringSpeed = 1;
    const phi = state.phase + l.delta + state.spinRotation * ringSpeed
      + pull * pull * 2.4;
    return { cap: cap, pull: pull, ringSpeed: ringSpeed, phi: phi };
  }

  // Ellipse-angle intervals where first-ring letters replace the
  // gold line. Each letter gaps only its own wording space; the
  // remaining arc keeps the gold line, and the gaps revolve with
  // the letters. As gravity pulls a letter off the line, its gap
  // closes and the gold line restores behind it.
  function computeDiscGaps(now) {
    if (!orbitLetters.length || reducedMotion) return [];
    const state = orbitFrameState(now);
    const gaps = [];
    for (const l of orbitLetters) {
      if (l.ringIndex !== 0) continue; // extra rings sit off the line
      const lo = letterOrbit(l, state);
      if (lo.cap && lo.cap.swallowed) continue;
      const occupancy = (1 - lo.pull) * (1 - 0.55 * state.spinP * state.spinP);
      if (occupancy <= 0.02) continue;
      const centerOffset = (l.deltaStart + l.deltaEnd) / 2;
      const halfWidth = ((l.deltaEnd - l.deltaStart) / 2) * occupancy;
      const centerPhi = state.phase + centerOffset
        + state.spinRotation * lo.ringSpeed + lo.pull * lo.pull * 2.4;
      // Orbit phi -> canvas ellipse angle: theta = PI/2 - phi.
      gaps.push([
        Math.PI / 2 - (centerPhi + halfWidth),
        Math.PI / 2 - (centerPhi - halfWidth),
      ]);
    }
    return gaps;
  }

  // Draw one depth pass of the orbiting letters. behindPass=true
  // draws letters on the far side (before the sphere, so it occludes
  // them); false draws the near side over the disc.
  function drawOrbitLetters(now, c, behindPass) {
    if (!orbitLetters.length || reducedMotion) return;
    const state = orbitFrameState(now);
    const radiusFactor = state.radiusFactor;
    const stateAlpha = state.stateAlpha;
    const stretch = state.stretch;
    const sizeFactor = state.sizeFactor;
    const baseRx = orbitBaseRx(c);
    const baseRy = c.r * DISC_ORBIT_RY; // exactly the disc line
    const cosTilt = Math.cos(HOLE_TILT);
    const sinTilt = Math.sin(HOLE_TILT);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of orbitLetters) {
      const lo = letterOrbit(l, state);
      const cap = lo.cap;
      if (cap && cap.swallowed) continue;
      const pull = lo.pull;
      const phi = lo.phi;
      const letterRadius = radiusFactor * (1 - pull * 0.97);
      const rx = baseRx * letterRadius;
      const ry = baseRy * letterRadius;
      const pt = core.globeOrbitPoint(phi, rx, ry);
      if (pt.behind !== behindPass) continue;
      // Letters swallowed by the sphere on the far side vanish;
      // near-side letters fall across its face into the center.
      // Same center offset as the gold line the letter sits on;
      // the offset shrinks with the letter as gravity pulls it in.
      const ptY = pt.y + (c.r * DISC_ORBIT_Y + (l.ringOffset || 0)) * letterRadius;
      const x = c.x + pt.x * cosTilt - ptY * sinTilt;
      const y = c.y + pt.x * sinTilt + ptY * cosTilt;
      ctx.save();
      ctx.translate(x, y);
      // Mostly upright so the phrase reads as a line of words;
      // a hint of the globe tilt remains at the limbs.
      ctx.rotate(pt.rotation * 0.10 + HOLE_TILT);
      // Captured letters elongate radially, dragged toward the
      // center of gravity; orbiting letters only smear slightly
      // with the spin speed.
      if (pull > 0) ctx.scale(1, cap.stretch);
      else ctx.scale(stretch, 1);
      ctx.globalAlpha = pt.alpha * stateAlpha * (cap ? cap.alpha : 1);
      ctx.fillStyle = '#ffffff';
      if (!pt.behind && orbitLetters.length < 140) {
        ctx.shadowColor = 'rgba(255,255,255,0.35)';
        ctx.shadowBlur = 6;
      }
      ctx.font = ORBIT_FONT_WEIGHT + ' ' +
        Math.max(4, l.size * pt.scale * sizeFactor * (1 - pull * 0.45)) + 'px ' +
        ORBIT_FONT_FAMILY;
      ctx.fillText(l.ch, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // Every word is inside. Now they are crushed together at the
  // center: the letters themselves compress into a dense glowing
  // core that implodes, then fissions — streaks splitting outward —
  // before darkness falls and the flash blast follows.
  function startCrush(now) {
    crushStart = now;
    const chars = (releaseText || 'void').replace(/\s+/g, '').split('');
    const rand = core.mulberry32(core.seedFromText(releaseText || 'void') ^ 0x9e3779b9);
    crushGlyphs = [];
    const count = Math.max(40, Math.min(96, chars.length * 3));
    for (let i = 0; i < count; i++) {
      crushGlyphs.push({
        ch: chars[i % chars.length],
        angle: rand() * Math.PI * 2,
        radius: 0.15 + rand() * 0.85,
        spin: (0.6 + rand() * 1.6) * (rand() < 0.5 ? -1 : 1),
        size: 9 + rand() * 10,
        warm: rand() < 0.35,
      });
    }
    // Crushing rumble: deep pressure building under the core,
    // weighted into harmonics a phone speaker can reproduce.
    tone(52, 1.3, 0.34, 0);
    tone(104, 1.25, 0.46, 0.05);
    tone(156, 1.15, 0.40, 0.12);
    tone(234, 0.9, 0.30, 0.45);
    tone(312, 0.7, 0.20, 0.65);
    tone(468, 0.55, 0.10, 0.75);
    announce('The black hole has taken it all in.');
  }

  function drawCrush(now, c) {
    const q = Math.min(1, elapsedSince(crushStart, now) / core.CRUSH_MS);
    const state = core.crushStateAt(q);
    // The void dims around the core as pressure builds.
    ctx.fillStyle = 'rgba(0,0,0,' + (0.45 * state.implode).toFixed(3) + ')';
    ctx.fillRect(0, 0, viewW, viewH);
    // Dense glowing core: warm heart, white-hot center.
    const coreR = Math.max(4, c.r * 0.52 * state.coreRadius);
    const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, coreR * 3.2);
    glow.addColorStop(0, 'rgba(255,255,255,' + (0.95 * state.brightness).toFixed(3) + ')');
    glow.addColorStop(0.25, 'rgba(255,236,200,' + (0.75 * state.brightness).toFixed(3) + ')');
    glow.addColorStop(0.6, 'rgba(232,184,119,' + (0.34 * state.brightness).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(232,184,119,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y, coreR * 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Contracting pressure ring.
    ctx.strokeStyle = 'rgba(255,241,214,' + (0.55 * state.brightness).toFixed(3) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + c.r * DISC_ORBIT_Y, c.r * 1.5 * state.coreRadius + 8,
      c.r * 0.32 * state.coreRadius + 3, HOLE_TILT, 0, Math.PI * 2);
    ctx.stroke();
    // The words themselves, crushed into the core: glyphs spiral
    // inward, compress and brighten; as fission begins they are
    // flung back out along radiating streaks.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const g of crushGlyphs) {
      const ang = g.angle + q * g.spin * 3.2;
      const implodeR = g.radius * state.coreRadius;
      const fissionR = state.fission * state.fission * (0.9 + g.radius * 1.7);
      const dist = c.r * (implodeR + fissionR);
      const x = c.x + Math.cos(ang) * dist;
      const y = c.y + Math.sin(ang) * dist * 0.82;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang + Math.PI / 2);
      ctx.globalAlpha = Math.min(1, 0.35 + 0.65 * state.brightness)
        * (1 - 0.55 * state.fission);
      ctx.fillStyle = g.warm ? '#ffe9c4' : '#ffffff';
      ctx.shadowColor = 'rgba(255,226,180,0.8)';
      ctx.shadowBlur = 8 * state.brightness;
      ctx.font = ORBIT_FONT_WEIGHT + ' '
        + Math.max(4, g.size * state.glyphScale) + 'px ' + ORBIT_FONT_FAMILY;
      ctx.fillText(g.ch, 0, 0);
      ctx.restore();
    }
    // Fission streaks splitting outward from the core.
    if (state.fission > 0) {
      const rand = core.mulberry32(777);
      ctx.lineCap = 'round';
      for (let i = 0; i < 42; i++) {
        const a = rand() * Math.PI * 2;
        const inner = coreR * (0.5 + rand() * 0.7);
        const outer = inner + state.streakLength * c.r * (0.8 + rand() * 1.9);
        ctx.strokeStyle = 'rgba(255,241,214,'
          + (0.75 * (1 - state.fission * 0.55)).toFixed(3) + ')';
        ctx.lineWidth = 1 + rand() * 1.8;
        ctx.beginPath();
        ctx.moveTo(c.x + Math.cos(a) * inner, c.y + Math.sin(a) * inner * 0.82);
        ctx.lineTo(c.x + Math.cos(a) * outer, c.y + Math.sin(a) * outer * 0.82);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    return q;
  }

  function startBlast(now) {
    clearOrbit();
    blastStart = now;
    blastActive = true;
    const rand = core.mulberry32(core.seedFromText(releaseText || 'void'));
    blastParticles = [];
    for (let i = 0; i < 280; i++) {
      const a = rand() * Math.PI * 2;
      const v = 60 + rand() * 340;
      blastParticles.push({
        a: a, v: v,
        size: 0.7 + rand() * 2.1,
        grey: 150 + Math.floor(rand() * 105),
        delay: rand() * 0.12,
      });
    }
    // Low thump under the flash of light, with clear harmonics so
    // it lands on a phone speaker, not just in headphones.
    tone(46, 1.2, 0.52, 0);
    tone(92, 1.0, 0.46, 0.01);
    tone(138, 0.85, 0.38, 0.02);
    tone(276, 0.6, 0.24, 0.03);
    tone(523, 0.5, 0.16, 0);
    tone(1046, 0.35, 0.07, 0);
    announce('Released. Now breathe with the lungs.');
  }

  function drawBlast(now, c) {
    const q = Math.min(1, elapsedSince(blastStart, now) / core.BLAST_MS);
    const eased = core.easeOutCubic(q);
    // Flash of light: blooms slowly after the darkness, peaks,
    // then fades slowly — never an instant pop-and-gone.
    const bloom = Math.min(1, q / 0.18);
    const envelope = bloom * Math.pow(1 - q, 1.35);
    const flash = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * 3.4);
    flash.addColorStop(0, 'rgba(255,255,255,' + (0.92 * envelope).toFixed(3) + ')');
    flash.addColorStop(0.35, 'rgba(255,255,255,' + (0.45 * envelope).toFixed(3) + ')');
    flash.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Expanding ring.
    ctx.strokeStyle = 'rgba(245,245,245,' + (0.7 * (1 - q)).toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 10 + eased * c.w * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    // Burst particles.
    const secs = (core.BLAST_MS / 1000) * q;
    for (const p of blastParticles) {
      const local = Math.max(0, secs - p.delay * (core.BLAST_MS / 1000));
      const dist = p.v * local * (1 - 0.35 * q);
      ctx.globalAlpha = Math.max(0, 1 - q) * 0.95;
      ctx.fillStyle = 'rgb(' + p.grey + ',' + p.grey + ',' + p.grey + ')';
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(p.a) * dist, c.y + Math.sin(p.a) * dist, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return q;
  }

  // Bake a real blur of the current canvas into an offscreen
  // snapshot: draw the scene down to a tiny canvas and back up
  // with smoothing, twice. The blur lives in the pixels, so it
  // shows in every browser/WebView — no CSS filter involved.
  function makeBlurSnapshot(dimAlpha, divisor) {
    try {
      const small = document.createElement('canvas');
      small.width = Math.max(24, Math.round(canvas.width / divisor));
      small.height = Math.max(24, Math.round(canvas.height / divisor));
      const sctx = small.getContext('2d');
      const snap = document.createElement('canvas');
      snap.width = canvas.width;
      snap.height = canvas.height;
      const bctx = snap.getContext('2d');
      if (!sctx || !bctx) return null;
      sctx.imageSmoothingEnabled = true;
      bctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in sctx) sctx.imageSmoothingQuality = 'high';
      if ('imageSmoothingQuality' in bctx) bctx.imageSmoothingQuality = 'high';
      for (let pass = 0; pass < 3; pass++) {
        sctx.clearRect(0, 0, small.width, small.height);
        sctx.drawImage(pass === 0 ? canvas : snap, 0, 0, small.width, small.height);
        bctx.clearRect(0, 0, snap.width, snap.height);
        // Slight overscan so edges don't darken from outside pixels.
        const mx = snap.width * 0.02;
        const my = snap.height * 0.02;
        bctx.drawImage(small, -mx, -my, snap.width + mx * 2, snap.height + my * 2);
      }
      // Dim it: the void recedes behind whatever owns focus.
      bctx.fillStyle = 'rgba(0,0,0,' + dimAlpha + ')';
      bctx.fillRect(0, 0, snap.width, snap.height);
      return snap;
    } catch (e) {
      return null; // sharp scene still shows; focus stays visible
    }
  }

  function captureBlurSnapshot() {
    blurSnapshot = makeBlurSnapshot(0.30, 14);
  }

  function frame(now) {
    // Manifest plugin: its own send frame; Release frames below
    // are exactly as before.
    if (manifestSending) {
      drawManifestFrame(now);
      rafId = requestAnimationFrame(frame);
      return;
    }
    // Opening choice: full-screen baked blur, one blit per frame.
    if (document.body.classList.contains('choosing') && choiceBlurSnapshot) {
      ctx.clearRect(0, 0, viewW, viewH);
      ctx.drawImage(choiceBlurSnapshot, 0, 0, viewW, viewH);
      rafId = requestAnimationFrame(frame);
      return;
    }
    // Breathing: once the blurred snapshot exists and the fade-in
    // is done, one blit per frame — no scene redraw, no CSS blur.
    if (breathingActive && blurSnapshot) {
      const fade = reducedMotion ? 1
        : Math.min(1, elapsedSince(breathingStart, now) / 1200);
      if (fade >= 1) {
        ctx.clearRect(0, 0, viewW, viewH);
        ctx.drawImage(blurSnapshot, 0, 0, viewW, viewH);
        rafId = requestAnimationFrame(frame);
        return;
      }
    }
    ctx.clearRect(0, 0, viewW, viewH);
    drawStars(now);
    // The gold line never disappears: letters replace only their
    // own segment of it, the remaining arc stays gold, and the
    // gaps revolve around the hole together with the words.
    const discGaps = computeDiscGaps(now);
    const spinP = spinning
      ? Math.min(1, elapsedSince(spinStart, now) / core.SPIN_MS) : 0;
    const c = holeCenter();
    drawHoleBack(c, now, spinP, discGaps);
    drawOrbitLetters(now, c, true); // far side, occluded by the sphere
    drawHoleFront(c, now, spinP, discGaps);
    drawOrbitLetters(now, c, false); // near side, over the disc
    if (spinning && spinP >= 1) {
      // Every letter is inside. The words are crushed into the
      // core, imploding like nuclear fission in reverse…
      spinning = false;
      orbitLetters = [];
      startCrush(now);
    } else if (crushStart) {
      const q = drawCrush(now, c);
      if (q >= 1) {
        crushStart = 0;
        crushGlyphs = [];
        // …then all light dies for a beat before the flash.
        darkStart = now;
      }
    } else if (darkStart) {
      const darkP = elapsedSince(darkStart, now) / core.DARK_MS;
      if (darkP >= 1) {
        darkStart = 0;
        // …then suddenly, a blast of light.
        startBlast(now);
      } else {
        // Darkness falls slowly and holds: stars, disc and glow
        // die over ~0.9s, then total dark before the flash.
        const alpha = Math.min(0.97, darkP * 1.8);
        ctx.fillStyle = 'rgba(0,0,0,' + alpha.toFixed(3) + ')';
        ctx.fillRect(0, 0, viewW, viewH);
      }
    } else if (blastActive) {
      const q = drawBlast(now, c);
      if (q >= 1) {
        blastActive = false;
        blastParticles = [];
        startBreathing();
      }
    }
    if (breathingActive) {
      if (!blurSnapshot) captureBlurSnapshot();
      if (blurSnapshot) {
        // Fade the baked blur in over the sharp scene.
        const fade = reducedMotion ? 1
          : Math.min(1, elapsedSince(breathingStart, now) / 1200);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.drawImage(blurSnapshot, 0, 0, viewW, viewH);
        ctx.restore();
      }
    }
    // Opening choice blur: capture the sharp Void once, then
    // hold it blurred; on entering a mode, fade the blur out
    // over the sharpening scene (blur-out transition).
    if (document.body.classList.contains('choosing')) {
      if (!choiceBlurSnapshot) {
        choiceBlurSnapshot = makeBlurSnapshot(0.42, 16);
      }
      if (choiceBlurSnapshot) {
        ctx.drawImage(choiceBlurSnapshot, 0, 0, viewW, viewH);
      }
    } else if (choiceBlurFadeStart && choiceBlurSnapshot) {
      const p = Math.min(1,
        elapsedSince(choiceBlurFadeStart, now) / CHOICE_BLUR_FADE_MS);
      const alpha = (1 - p) * (1 - p);
      if (alpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(choiceBlurSnapshot, 0, 0, viewW, viewH);
        ctx.restore();
      }
      if (p >= 1) {
        choiceBlurFadeStart = 0;
        choiceBlurSnapshot = null;
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  /* ---------- Skip (CEO 2026-12-30, both modes) ----------
     Skip sits at the bottom for the whole ritual — spin/send,
     crush, darkness, blast, Ready gate and breathing — and
     jumps straight to the reveal finale. It hides at the
     finale itself. Footer/counters step aside while it shows
     (body.ritual-active) so nothing overlaps it. */
  function showSkip(manifest) {
    ritualMode = manifest;
    document.body.classList.add('ritual-active');
    if (skipBtn) skipBtn.hidden = false;
  }
  function hideSkip() {
    ritualMode = null;
    document.body.classList.remove('ritual-active');
    if (skipBtn) skipBtn.hidden = true;
  }
  if (skipBtn) {
    skipBtn.addEventListener('click', function () {
      if (ritualMode === null || document.hidden) return;
      const manifest = ritualMode;
      // Invalidate every pending ritual timer/rAF step, stop the
      // canvas phases and sound, then land on the finale with a
      // line pick (kept if breathing already picked one).
      sequenceGeneration += 1;
      spinning = false;
      crushStart = 0;
      crushGlyphs = [];
      darkStart = 0;
      blastActive = false;
      blastParticles = [];
      if (typeof manifestSending !== 'undefined') manifestSending = false;
      if (typeof manifestParticles !== 'undefined') manifestParticles = [];
      if (typeof manifestSettleStars !== 'undefined') manifestSettleStars = [];
      breathingActive = false;
      blurSnapshot = null;
      breathWrap.hidden = true;
      if (breathePause) breathePause.hidden = true;
      readyMode = null;
      document.body.classList.remove('breathing-focus');
      lungExpand.style.transform = '';
      clearOrbit();
      clearStageText();
      stageText.style.visibility = '';
      releaseText = '';
      if (typeof manifestText !== 'undefined') manifestText = '';
      stopAllSound();
      if (!currentLinePick && window.VoidLines) {
        currentLinePick = window.VoidLines.next(manifest ? 'manifest' : 'release');
      }
      announce('Skipped. ' + (currentLinePick ? currentLinePick.line : '') + '.');
      startRevealFinale(manifest);
    });
  }

  /* ---------- Ready gate + reveal finale (both modes) ---------- */
  // After the blast/send: held line + Ready. Breathing starts
  // only when the person taps Ready — never automatically.
  function showBreatheReady(manifest) {
    readyMode = manifest;
    readyGeneration = sequenceGeneration;
    if (breathePause) breathePause.hidden = false;
    announce('Now, it is time to breathe. Tap Ready when you are ready.');
    if (finePointer && readyBtn) readyBtn.focus();
  }
  if (readyBtn) {
    readyBtn.addEventListener('click', function () {
      if (readyMode === null) return;
      if (readyGeneration !== sequenceGeneration || document.hidden) return;
      const manifest = readyMode;
      readyMode = null;
      if (breathePause) breathePause.hidden = true;
      ensureAudio(); // Ready tap is the gesture that unlocks sound
      if (manifest) beginManifestBreathing();
      else beginReleaseBreathing();
    });
  }


  /* ---------- Manifest finale: written by starlight ---------- */
  // "Universe heard you" is not displayed as a full line: a star
  // point flies in from the top corner and writes each letter as
  // a glowing stroke, sparkles trailing along the strokes, while
  // the screen darkens. Hand-drawn letter paths (no script font
  // dependency, identical on every phone). Release finale keeps
  // its popup word-by-word reveal, unchanged.
  const STAR_LETTERS = [
    // [advance width, path] baseline y=118, x-height top y=76
    [50, 'M4,44 C4,84 10,116 24,118 C38,116 44,84 44,44 C44,76 46,104 52,116'], // U
    [38, 'M2,98 C4,88 6,82 6,76 L6,118 M6,92 C12,76 28,74 32,88 L32,118'], // n
    [28, 'M12,76 C10,92 10,108 15,118 C19,110 23,106 27,104 M12,54 L12.1,54'], // i
    [50, 'M2,76 C7,96 13,112 20,118 C27,106 35,88 39,74 C41,86 45,98 51,103'], // v
    [32, 'M8,93 C14,76 26,72 27,82 C28,92 16,97 8,95 C6,108 12,118 22,117 C27,116 30,112 31,107'], // e
    [34, 'M5,118 L5,76 C13,68 27,68 31,79'], // r
    [32, 'M29,80 C23,69 7,71 7,84 C7,97 27,96 27,107 C27,120 9,122 3,111'], // s
    [32, 'M8,93 C14,76 26,72 27,82 C28,92 16,97 8,95 C6,108 12,118 22,117 C27,116 30,112 31,107'], // e
    [0, '\n'], // line break: Universe / heard you
    [38, 'M6,40 L6,118 M6,92 C12,74 30,72 34,87 L34,118'], // h
    [32, 'M8,93 C14,76 26,72 27,82 C28,92 16,97 8,95 C6,108 12,118 22,117 C27,116 30,112 31,107'], // e
    [40, 'M29,80 C19,68 5,76 5,97 C5,114 19,120 29,109 L29,76 C29,94 30,111 38,117'], // a
    [34, 'M5,118 L5,76 C13,68 27,68 31,79'], // r
    [40, 'M29,80 C19,68 5,76 5,97 C5,114 19,120 29,109 L29,40 C29,70 30,104 38,117'], // d
    [24, ''], // space
    [38, 'M3,76 C7,96 13,112 20,116 C27,103 33,88 35,76 C33,102 26,132 13,146 C6,152 0,147 3,138'], // y
    [40, 'M19,74 C8,74 3,88 3,98 C3,113 12,120 21,118 C32,116 36,102 33,87 C31,76 25,72 19,74 C27,78 33,85 39,90'], // o
    [44, 'M5,76 C5,98 8,116 18,118 C27,120 33,111 33,97 L33,76 C33,96 35,111 42,117'] // u
  ];
  const STAR_FLY_MS = 700;    // star flies in from the corner
  const STAR_WRITE_MS = 3400; // then writes the line
  function buildStarWriting() {
    if (starWriteBuilt || !starWriteLetters) return starWriteBuilt;
    const NS = 'http://www.w3.org/2000/svg';
    // Split into lines, center each line in the 560-wide viewBox.
    const lines = [[]];
    STAR_LETTERS.forEach(function (entry) {
      if (entry[1] === '\n') lines.push([]);
      else lines[lines.length - 1].push(entry);
    });
    starWriteBuilt = [];
    lines.forEach(function (line, lineIndex) {
      const lineWidth = line.reduce(function (a, e) { return a + e[0]; }, 0);
      let x = (560 - lineWidth) / 2;
      const y = lineIndex * 92;
      line.forEach(function (entry) {
        const width = entry[0];
        const d = entry[1];
        const at = x;
        x += width;
        if (!d) return;
        const glow = document.createElementNS(NS, 'path');
        glow.setAttribute('d', d);
        glow.setAttribute('class', 'star-write-glow');
        glow.setAttribute('transform', 'translate(' + at + ' ' + y + ')');
        const corePath = document.createElementNS(NS, 'path');
        corePath.setAttribute('d', d);
        corePath.setAttribute('class', 'star-write-core');
        corePath.setAttribute('transform', 'translate(' + at + ' ' + y + ')');
        starWriteLetters.appendChild(glow);
        starWriteLetters.appendChild(corePath);
        starWriteBuilt.push({
          glow: glow, core: corePath,
          length: corePath.getTotalLength(), x: at, y: y
        });
      });
    });
    return starWriteBuilt;
  }
  function stopStarWriting() {
    if (window.VoidLines) window.VoidLines.stop();
    stopReleaseScatter();
    if (starWriteRaf) cancelAnimationFrame(starWriteRaf);
    starWriteRaf = 0;
    starSparkleList = [];
    if (starSparkles) starSparkles.textContent = '';
    if (starWriting) starWriting.setAttribute('hidden', ''); // SVG: .hidden does not reflect
    if (revealFinaleLine) revealFinaleLine.classList.remove('sr-only-line');
  }
  function spawnSparkle(x, y, spread) {
    if (!starSparkles || starSparkleList.length > 90) return;
    const NS = 'http://www.w3.org/2000/svg';
    const el = document.createElementNS(NS, 'circle');
    const r = 0.9 + Math.random() * 1.9;
    el.setAttribute('class', 'star-sparkle');
    el.setAttribute('r', r.toFixed(2));
    starSparkles.appendChild(el);
    starSparkleList.push({
      el: el, x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread,
      vx: (Math.random() - 0.5) * 0.012, vy: -0.008 - Math.random() * 0.02,
      born: performance.now(), life: 700 + Math.random() * 900
    });
  }
  function startStarWriting(generation) {
    const letters = buildStarWriting();
    if (!letters || !starWriting || !starPen) return false;
    starWriting.removeAttribute('hidden'); // SVG: .hidden does not reflect
    if (revealFinaleLine) revealFinaleLine.classList.add('sr-only-line');
    letters.forEach(function (l) {
      [l.glow, l.core].forEach(function (path) {
        path.style.strokeDasharray = String(l.length);
        path.style.strokeDashoffset = String(l.length);
      });
    });
    const totalLength = letters.reduce(function (a, l) { return a + l.length; }, 0);
    const first = letters[0].core.getPointAtLength(0);
    const startX = 528, startY = 24; // the corner star
    const start = performance.now();
    let lastSpawn = 0;
    function penAt(x, y, scale, opacity) {
      starPen.setAttribute('transform',
        'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + scale.toFixed(3) + ')');
      starPen.style.opacity = String(opacity);
    }
    function step(now) {
      if (generation !== sequenceGeneration || document.hidden) {
        stopStarWriting();
        return;
      }
      const elapsed = elapsedSince(start, now);
      let penX = startX, penY = startY;
      if (elapsed < STAR_FLY_MS) {
        // Light travels in from the corner star to the first stroke.
        const q = elapsed / STAR_FLY_MS;
        const e = q * q * (3 - 2 * q);
        penX = startX + (letters[0].x + first.x - startX) * e;
        penY = startY + (letters[0].y + first.y - startY) * e - Math.sin(q * Math.PI) * 26;
        penAt(penX, penY, 0.7 + q * 0.45, 1);
      } else if (elapsed < STAR_FLY_MS + STAR_WRITE_MS) {
        // Writing: reveal strokes in order, pen on the stroke tip.
        const q = (elapsed - STAR_FLY_MS) / STAR_WRITE_MS;
        const eased = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        let target = eased * totalLength;
        for (let i = 0; i < letters.length; i++) {
          const l = letters[i];
          const drawn = Math.max(0, Math.min(l.length, target));
          const offset = String(l.length - drawn);
          l.glow.style.strokeDashoffset = offset;
          l.core.style.strokeDashoffset = offset;
          if (target > 0 && target <= l.length) {
            const pt = l.core.getPointAtLength(drawn);
            penX = l.x + pt.x;
            penY = l.y + pt.y;
          }
          target -= l.length;
        }
        if (q >= 0.999) {
          const last = letters[letters.length - 1];
          const pt = last.core.getPointAtLength(last.length);
          penX = last.x + pt.x; penY = last.y + pt.y;
        }
        penAt(penX, penY, 1.15, 1);
      } else {
        // Written: pen lifts away and fades, line glows and grows
        // (CSS) while the screen finishes darkening.
        letters.forEach(function (l) {
          l.glow.style.strokeDashoffset = '0';
          l.core.style.strokeDashoffset = '0';
        });
        const q = Math.min(1, (elapsed - STAR_FLY_MS - STAR_WRITE_MS) / 900);
        const last = letters[letters.length - 1];
        const pt = last.core.getPointAtLength(last.length);
        penX = last.x + pt.x + q * 34;
        penY = last.y + pt.y - q * 52;
        penAt(penX, penY, 1.15 - q * 0.5, 1 - q);
        // Occasional twinkle sparkle along the finished strokes.
        if (now - lastSpawn > 260) {
          const l = letters[Math.floor(Math.random() * letters.length)];
          const p = l.core.getPointAtLength(Math.random() * l.length);
          spawnSparkle(l.x + p.x, l.y + p.y, 6);
          lastSpawn = now;
        }
      }
      if (elapsed < STAR_FLY_MS + STAR_WRITE_MS && now - lastSpawn > 42) {
        spawnSparkle(penX, penY, 13);
        spawnSparkle(penX, penY, 7);
        lastSpawn = now;
      }
      // Sparkles drift up and fade.
      starSparkleList = starSparkleList.filter(function (sp) {
        const age = now - sp.born;
        if (age > sp.life) { sp.el.remove(); return false; }
        const dt = 16;
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        sp.el.setAttribute('cx', sp.x.toFixed(1));
        sp.el.setAttribute('cy', sp.y.toFixed(1));
        sp.el.style.opacity = String(Math.sin(Math.PI * age / sp.life) * 0.95);
        return true;
      });
      if (elapsed < REVEAL_FINALE_MS) {
        starWriteRaf = requestAnimationFrame(step);
      } else {
        starWriteRaf = 0;
      }
    }
    starWriteRaf = requestAnimationFrame(step);
    return true;
  }


  /* ---------- Release finale: grow, then scatter ---------- */
  // "Let it go" starts smaller, grows bigger and readable, then
  // breaks into small particles scattering around the screen
  // word by word, letter by letter: L, e, t, then i, t, then
  // g, o. Reduced motion keeps the plain growing line.
  const SCATTER_GROW_MS = 2400;
  const SCATTER_LETTER_STAGGER_MS = 320;
  const SCATTER_PARTICLE_MS = 1600;
  function stopReleaseScatter() {
    if (scatterRaf) cancelAnimationFrame(scatterRaf);
    scatterRaf = 0;
    scatterParticles.forEach(function (p) { p.el.remove(); });
    scatterParticles = [];
  }
  function startReleaseScatter(generation) {
    if (!revealFinale || !revealFinaleLine) return false;
    const words = ['Let', 'it', 'go'];
    revealFinaleLine.textContent = '';
    revealFinaleLine.setAttribute('aria-label', 'Let it go');
    const letters = [];
    words.forEach(function (word, wi) {
      if (wi) revealFinaleLine.appendChild(document.createTextNode(' '));
      word.split('').forEach(function (ch) {
        const span = document.createElement('span');
        span.className = 'finale-letter';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = ch;
        revealFinaleLine.appendChild(span);
        letters.push(span);
      });
    });
    const spawned = letters.map(function () { return false; });
    const start = performance.now();
    function spawnLetterParticles(span) {
      const rect = span.getBoundingClientRect();
      for (let i = 0; i < 16; i++) {
        const el = document.createElement('span');
        el.className = 'finale-particle';
        const size = 2 + Math.random() * 3.5;
        el.style.width = size.toFixed(1) + 'px';
        el.style.height = size.toFixed(1) + 'px';
        revealFinale.appendChild(el);
        const angle = Math.random() * Math.PI * 2;
        const dist = 60 + Math.random() * 190;
        scatterParticles.push({
          el: el,
          x: rect.left + Math.random() * rect.width,
          y: rect.top + Math.random() * rect.height,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 34,
          born: performance.now(),
          life: SCATTER_PARTICLE_MS * (0.75 + Math.random() * 0.45)
        });
      }
    }
    function step(now) {
      if (generation !== sequenceGeneration || document.hidden) {
        stopReleaseScatter();
        return;
      }
      const elapsed = elapsedSince(start, now);
      letters.forEach(function (span, i) {
        const at = SCATTER_GROW_MS + i * SCATTER_LETTER_STAGGER_MS;
        if (elapsed < at) return;
        if (!spawned[i]) { spawned[i] = true; spawnLetterParticles(span); }
        const q = Math.min(1, (elapsed - at) / 620);
        span.style.opacity = String(1 - q);
        span.style.transform = 'translateY(' + (-q * 12).toFixed(1)
          + 'px) scale(' + (1 - q * 0.35).toFixed(3) + ')';
        span.style.filter = 'blur(' + (q * 5).toFixed(1) + 'px)';
      });
      scatterParticles = scatterParticles.filter(function (p) {
        const age = now - p.born;
        if (age > p.life) { p.el.remove(); return false; }
        const q = age / p.life;
        const e = 1 - Math.pow(1 - q, 3);
        p.el.style.left = (p.x + p.dx * e).toFixed(1) + 'px';
        p.el.style.top = (p.y + p.dy * e + q * q * 26).toFixed(1) + 'px';
        p.el.style.opacity = String(Math.sin(Math.PI * Math.min(1, q * 1.12)) * 0.95);
        p.el.style.transform = 'scale(' + (1 - q * 0.55).toFixed(3) + ')';
        return true;
      });
      if (elapsed < REVEAL_FINALE_MS) {
        scatterRaf = requestAnimationFrame(step);
      } else {
        scatterRaf = 0;
      }
    }
    scatterRaf = requestAnimationFrame(step);
    return true;
  }

  // After breathing: the line grows bigger over 6.5s while the
  // background blurs/darkens until only the line is visible,
  // then the app returns to the Release/Manifest choice screen.
  function startRevealFinale(manifest) {
    hideSkip();
    breathWrap.hidden = true;
    if (releaseReveal) releaseReveal.hidden = true;
    if (typeof manifestReveal !== 'undefined' && manifestReveal) {
      manifestReveal.hidden = true;
    }
    if (breathePause) breathePause.hidden = true;
    readyMode = null;
    const pick = currentLinePick || { line: manifest ? 'Universe heard you' : 'Let it go', style: manifest ? 'M1' : 'R4' };
    const line = pick.line;
    stopStarWriting();
    if (revealFinale && revealFinaleLine) {
      revealFinaleLine.textContent = line;
      revealFinale.hidden = false;
      revealFinale.classList.remove('playing');
      void revealFinale.offsetWidth; // restart the grow/darken animation
      revealFinale.classList.add('playing');
    }
    // Reveal-lines plugin: rotating line + style (M1/M4/M5,
    // R1/R2/R4). Reduced motion keeps the plain readable line.
    window.VoidLines.applyFinale(revealFinale, revealFinaleLine, pick, reducedMotion);
    document.body.classList.add('reveal-finale');
    announce(line + '.');
    tone(523, 1.1, 0.22, 0);
    tone(659, 1.4, 0.15, 0.18);
    tone(1046, 0.9, 0.07, 0.18);
    const generation = sequenceGeneration;
    setTimeout(function () {
      if (generation !== sequenceGeneration || document.hidden) return;
      if (manifest) finishManifest();
      else finishRelease();
    }, REVEAL_FINALE_MS);
  }

  /* ---------- breathing sequence ---------- */
  // After the release sequence, breathing does not start at
  // once: a held pause line over the blurred void — "Now,
  // it's time to breathe." (same line as Manifest) — then
  // the lungs arrive and "Let it go" reveals one word per
  // completed breath, same position/style/timing as
  // Manifest's "Universe heard you", holding the full line
  // briefly before the rotating closing line appears.
  function startBreathing() {
    clearOrbit();
    clearStageText();
    // The worry has dissolved; drop every reference to its text.
    releaseText = '';
    stageText.style.visibility = 'hidden';
    breathWrap.hidden = true;
    if (releaseReveal) releaseReveal.hidden = true;
    breathingActive = true; // baked blur fades in behind the line
    breathingStart = performance.now();
    blurSnapshot = null;
    document.body.classList.add('breathing-focus');
    showBreatheReady(false);
  }

  function beginReleaseBreathing() {
    breathWrap.hidden = false;
    currentLinePick = window.VoidLines.next('release');
    if (releaseReveal) {
      releaseReveal.hidden = false;
      window.VoidLines.applyBreathing(releaseReveal, releaseRevealWords, currentLinePick);
      releaseRevealWords.forEach(function (w) { w.style.opacity = '0'; });
    }
    // Focus: space, stars and black hole blur away (still visible);
    // only the hologram lungs and breathing text stay sharp. The
    // blur is baked into canvas pixels in frame() — CSS filter
    // blur on the canvas silently failed on a real phone.
    // Blur snapshot/start carry over from the pause, so the
    // lungs arrive over the same blurred void — no sharp flash.
    breathingActive = true;
    document.body.classList.add('breathing-focus');
    announce('Breathe in.');
    const breathTotal = core.totalBreathMs();
    const total = breathTotal; // then the growing reveal finale holds the line
    const start = performance.now();
    const generation = sequenceGeneration;
    let lastPhase = '';
    let announcedWords = 0;
    function step(now) {
      if (generation !== sequenceGeneration) return; // interrupted
      const elapsed = elapsedSince(start, now);
      const state = core.breathPhaseAt(Math.min(elapsed, breathTotal));
      // Lungs enlarge smoothly as you breathe in — easing with the
      // inhale, glow brightening — then settle gently back to
      // normal size and glow as you breathe out. Relief, visible.
      // breathPhaseAt already eases with a sine, so motion is soft
      // at both ends of every breath.
      const fullness = Math.min(1, Math.max(0, (state.scale - 1) / 0.35));
      // No per-frame CSS filter on the SVG (unreliable/expensive
      // on phones): scale via transform, glow via a CSS variable
      // driving the halo stroke opacity.
      if (reducedMotion) {
        lungExpand.style.transform = 'scale(1)';
        breathLungs.style.setProperty('--lung-glow', '0.75');
        breathLungs.style.setProperty('--lung-tree-glow', '0.30');
      } else {
        const lungsScale = 1 + fullness * 0.22;
        lungExpand.style.transform = 'scale(' + lungsScale.toFixed(3) + ')';
        breathLungs.style.setProperty('--lung-glow',
          (0.65 + fullness * 0.35).toFixed(3));
        // Inner tree halo glows with the inhale (shared lungs
        // component; tasteful range in Release).
        breathLungs.style.setProperty('--lung-tree-glow',
          (0.16 + fullness * 0.42).toFixed(3));
      }
      if (state.phase !== lastPhase && elapsed < breathTotal) {
        lastPhase = state.phase;
        breathLabel.textContent = state.phase;
        if (state.phase === 'Breathe in') { tone(330, 2.6, 0.30, 0); tone(660, 2.2, 0.13, 0); tone(990, 1.8, 0.045, 0); }
        if (state.phase === 'Breathe out') { tone(262, 2.6, 0.28, 0); tone(524, 2.2, 0.12, 0); tone(786, 1.8, 0.04, 0); }
      }
      if (elapsed >= breathTotal) breathLabel.textContent = 'Rest';
      breathCycle.textContent = elapsed < breathTotal
        ? 'Breath ' + state.cycle + ' of ' + core.BREATH_CYCLES : '';
      const reveal = core.releaseRevealAt(elapsed);
      reveal.words.forEach(function (w, i) {
        if (releaseRevealWords[i]) {
          releaseRevealWords[i].style.opacity = reducedMotion
            ? String(w.opacity > 0 ? 1 : 0) : w.opacity.toFixed(3);
        }
      });
      if (reveal.revealedCount > announcedWords) {
        announcedWords = reveal.revealedCount;
        if (announcedWords === 3) announce((currentLinePick ? currentLinePick.line : 'Let it go') + '.');
      }
      if (elapsed < total) requestAnimationFrame(step);
      else startRevealFinale(false);
    }
    requestAnimationFrame(step);
  }

  function finishRelease() {
    hideSkip();
    releaseText = '';
    if (breathePause) breathePause.hidden = true;
    readyMode = null;
    stopStarWriting();
    if (revealFinale) { revealFinale.hidden = true; revealFinale.classList.remove('playing'); }
    breathWrap.hidden = true;
    if (releaseReveal) releaseReveal.hidden = true;
    breathingActive = false;
    blurSnapshot = null;
    document.body.classList.remove('breathing-focus', 'reveal-finale');
    lungExpand.style.transform = '';
    breathLungs.style.removeProperty('--lung-glow');
    breathLungs.style.removeProperty('--lung-tree-glow');
    stageText.style.visibility = '';
    closingLine.textContent = core.closingAt(closingIndex);
    closingIndex = core.nextIndex(closingIndex, core.CLOSING_LINES.length);
    promptIndex = core.nextIndex(promptIndex, core.PROMPTS.length);
    promptText.textContent = core.promptAt(promptIndex);
    busy = false;
    input.disabled = false;
    releaseBtn.disabled = false;
    // Back to the main choice screen — not the typing screen.
    backToChoices();
  }

  /* ---------- release flow ---------- */
  function release(text) {
    busy = true;
    currentLinePick = null;
    showSkip(false);
    input.disabled = true;
    releaseBtn.disabled = true;
    closingLine.textContent = '';
    ensureAudio();

    const stats = core.recordRelease(loadStats(), todayKey());
    saveStats(stats);
    renderStats();
    // Screen readers get a generic announcement — never the worry itself.
    announce('Releasing your worry…');

    if (reducedMotion) {
      // No orbit, no blast: static words, a gentle fade, then breathing.
      activeFit = computeStageFit(text);
      stageTextValue = text;
      stageText.style.visibility = '';
      renderStageText(activeFit);
      requestAnimationFrame(function () { stageText.classList.add('fading'); });
      const generation = sequenceGeneration;
      setTimeout(function () {
        if (generation === sequenceGeneration && !document.hidden) startBreathing();
      }, 1100);
      return;
    }
    releaseText = text;
    // The words are already revolving around the globe; Enter lets
    // gravity win. The orbit spins faster and faster for 13
    // seconds while letters are grabbed one by one — random letters
    // here and there, resisting, stretching, dragged into the
    // center — then the words are crushed into the core, darkness,
    // and a fission blast of light.
    spinPhase0 = orbitText ? currentOrbitPhase(performance.now()) : 0;
    orbitText = text;
    buildOrbitLetters(text);
    const plan = core.capturePlan(orbitLetters.length, core.seedFromText(text));
    orbitLetters.forEach(function (l, i) { l.capture = plan[i]; });
    stageText.textContent = '';
    stageText.style.visibility = 'hidden';
    stageTextValue = '';
    spinning = true;
    spinStart = performance.now();
    gravityHum();
    if (!orbitLetters.length) startBreathing();
  }

  // Low gravity hum under the long pull, if sound is on: deep,
  // loud and unmistakable, rising in pitch and weight as the
  // orbit accelerates across the full 13 seconds, ending as the
  // crush takes over; silence in the darkness, thump at blast.
  function gravityHum() {
    if (!soundOn || !audioCtx || document.hidden
      || audioCtx.state !== 'running') return;
    const t0 = audioCtx.currentTime;
    const spinSec = core.SPIN_MS / 1000;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.34, t0 + 0.8);
    gain.gain.linearRampToValueAtTime(0.72, t0 + spinSec - 0.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + spinSec + 0.05);
    gain.connect(outputNode());
    // Phone speakers cannot reproduce a 40Hz fundamental, so the
    // hum's weight sits in its 150-500Hz harmonics: still deep and
    // premium, but clearly audible in the hand at half volume.
    const partials = [
      { from: 55, to: 110, level: 0.28, type: 'sine' },
      { from: 110, to: 220, level: 0.68, type: 'sine' },
      { from: 165, to: 330, level: 0.72, type: 'triangle' },
      { from: 220, to: 440, level: 0.55, type: 'sine' },
      { from: 330, to: 660, level: 0.30, type: 'sine' },
      { from: 440, to: 880, level: 0.13, type: 'sine' },
    ];
    for (const part of partials) {
      const osc = audioCtx.createOscillator();
      const partGain = audioCtx.createGain();
      osc.type = part.type;
      osc.frequency.setValueAtTime(part.from, t0);
      osc.frequency.exponentialRampToValueAtTime(part.to, t0 + spinSec);
      partGain.gain.value = part.level;
      osc.connect(partGain);
      partGain.connect(gain);
      registerOscillator(osc, partGain);
      osc.start(t0);
      osc.stop(t0 + spinSec + 0.1);
    }
  }

  // Live orbit: every character typed joins the words revolving
  // around the black hole like around a globe — across the front,
  // around the sides, behind the sphere, and back. The revolution
  // never stops and never resets while typing: new words join the
  // orbit already in motion, seamlessly.
  input.addEventListener('input', function () {
    if (busy) return;
    const text = input.value.replace(/\s+/g, ' ').trimStart();
    if (!text.trim()) {
      clearOrbit();
      clearStageText();
      stageText.style.visibility = '';
      return;
    }
    if (reducedMotion) {
      // Static text, no orbit.
      stageTextValue = text;
      activeFit = computeStageFit(text);
      renderStageText(activeFit);
      return;
    }
    const wasRevolving = orbitText.length > 0;
    orbitText = text;
    buildOrbitLetters(text);
    // Only the very first letters start the clock (front-center);
    // after that the phase is untouched, so typing more words does
    // not freeze, reset, or jump the revolution.
    if (!wasRevolving) orbitEpoch = performance.now();
    stageText.textContent = '';
    stageText.style.visibility = 'hidden';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    const text = core.sanitizeWorry(input.value);
    if (!core.isReleasable(text)) {
      announce(manifestMode
        ? 'Type a wish first, then send it.'
        : 'Type a worry first, then release it.');
      input.focus();
      return;
    }
    input.value = '';
    input.blur(); // close keyboard: ritual + Skip own the screen
    if (manifestMode) manifestSend(text);
    else release(text);
  });

  window.addEventListener('resize', scheduleResize);
  window.addEventListener('orientationchange', scheduleResize);


  /* ---------- Manifest plugin (additive; Release untouched) ---------- */
  // A quiet header toggle switches direction: Release (default,
  // exactly as before) or Manifest — type a wish, it revolves on
  // the same gold line, then lifts outward into stars while the
  // arch dawns, and "Universe heard you" reveals one word per
  // completed breath over the hologram lungs.
  const modeToggle = document.getElementById('modeToggle');
  const modeLabel = document.getElementById('modeLabel');
  const eyebrowText = document.getElementById('eyebrowText');
  const inputLabel = document.getElementById('inputLabel');
  const inputHint = document.getElementById('inputHint');
  const statLabel = document.getElementById('statLabel');
  const manifestReveal = document.getElementById('manifestReveal');
  const revealWords = manifestReveal
    ? manifestReveal.querySelectorAll('.reveal-word') : [];
  const MANIFEST_STATS_KEY = 'voidspace.manifest.stats.v1';
  let manifestMode = false;
  let manifestPromptIndex = 0;
  let manifestSending = false;
  let manifestSendStart = 0;
  let manifestText = '';
  let manifestParticles = []; // burst particles, seeded per wish
  let manifestSettleStars = []; // stars the burst leaves behind
  let manifestBurstAnnounced = false;

  function loadManifestStats() {
    try {
      const raw = storageGet(MANIFEST_STATS_KEY);
      return core.statsForDate(raw ? JSON.parse(raw) : null, todayKey());
    } catch (e) {
      return core.emptyStats();
    }
  }

  function renderManifestStats() {
    const s = loadManifestStats();
    releaseCount.textContent = core.formatCount(s.total);
    todayCount.textContent = core.formatCount(s.today);
    statLabel.textContent = 'wishes sent';
    releaseMessage.textContent = s.total > 0
      ? core.manifestMessage(s.total)
      : 'No wishes sent yet. The universe is patient.';
  }

  function setMode(manifest) {
    if (busy) return;
    manifestMode = manifest;
    modeToggle.setAttribute('aria-pressed', String(manifest));
    modeLabel.textContent = manifest ? 'Back to Release' : 'Manifest a wish instead';
    modeToggle.title = manifest
      ? 'Switch back to Release' : 'Switch between Release and Manifest';
    clearOrbit();
    clearStageText();
    stageText.style.visibility = '';
    input.value = '';
    closingLine.textContent = '';
    if (releaseReveal) releaseReveal.hidden = true;
    if (manifestReveal) manifestReveal.hidden = true;
    if (breathePause) breathePause.hidden = true;
    readyMode = null;
    stopStarWriting();
    if (revealFinale) revealFinale.hidden = true;
    if (manifest) {
      eyebrowText.textContent = 'A quiet place to send a wish';
      promptText.textContent = core.manifestPromptAt(manifestPromptIndex);
      inputLabel.textContent = 'Type a wish to send to the universe';
      input.placeholder = 'Type your wish, just for you…';
      releaseBtn.textContent = 'Send it';
      inputHint.innerHTML = finePointer
        ? 'Press <kbd>Enter</kbd> and watch your wish rise '
          + 'into the stars. It is never sent anywhere.'
        : 'Tap <strong>Send it</strong> and watch your wish rise '
          + 'into the stars. It is never sent anywhere.';
      renderManifestStats();
      announce('Manifest mode. Type a wish to send to the universe.');
    } else {
      eyebrowText.textContent = 'A quiet place to set things down';
      promptText.textContent = core.promptAt(promptIndex);
      inputLabel.textContent = 'Type a worry to release';
      input.placeholder = 'Type it here, just for you…';
      releaseBtn.textContent = 'Release it';
      inputHint.innerHTML = finePointer
        ? 'Press <kbd>Enter</kbd> and watch the black hole '
          + 'take it. It is never sent anywhere.'
        : 'Tap <strong>Release it</strong> and watch the black hole '
          + 'take it. It is never sent anywhere.';
      statLabel.textContent = 'worries released';
      renderStats();
      announce('Release mode. Type a worry to let go.');
    }
    if (finePointer) input.focus();
  }

  if (modeToggle) {
    modeToggle.addEventListener('click', function () { setMode(!manifestMode); });
  }

  /* ---------- Opening choice (additive plugin) ---------- */
  // On open: black hole, two quiet options. Tapping one enters
  // that existing mode unchanged (setMode above); the quiet
  // links under the form switch modes or return here. Nothing
  // about either flow itself changes.
  const chooseRelease = document.getElementById('chooseRelease');
  const chooseManifest = document.getElementById('chooseManifest');
  const choiceBack = document.getElementById('choiceBack');

  let choiceTransitioning = false;
  let choiceEntered = false;
  let choiceTimers = [];
  let choiceAnimations = [];
  function choiceLater(fn, ms) {
    choiceTimers.push(setTimeout(fn, ms));
  }
  function cancelChoiceTransition() {
    if (!choiceTransitioning) return;
    choiceTimers.forEach(clearTimeout);
    choiceTimers = [];
    choiceAnimations.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    choiceAnimations = [];
    choiceTransitioning = false;
    document.body.classList.remove('choice-leaving', 'entering-mode');
    if (!choiceEntered) document.body.classList.add('choosing');
    choiceEntered = false;
    if (chooseRelease) chooseRelease.classList.remove('choice-selected');
    if (chooseManifest) chooseManifest.classList.remove('choice-selected');
    if (choiceFrame) choiceFrame.hidden = true;
    if (choiceWord) choiceWord.hidden = true;
    choiceBlurSnapshot = null;
    choiceBlurFadeStart = 0;
  }
  function enterMode(manifest) {
    if (choiceTransitioning) return;
    // The choice screen is an idle state: never let a stale busy
    // flag (e.g. after an interrupted sequence on a phone) make
    // Manifest/Release taps do nothing.
    busy = false;
    if (reducedMotion) {
      choiceBlurSnapshot = null;
      choiceBlurFadeStart = 0;
      if (choiceFrame) choiceFrame.hidden = true;
      if (choiceWord) choiceWord.hidden = true;
      document.body.classList.remove('choosing');
      setMode(manifest);
      return;
    }
    // Frame transition: the tapped option's outer border grows
    // bigger and bigger until it becomes the outline of the
    // phone frame, while its word travels to the gold orbit
    // line (aligned on the disc, not drifting upward) and
    // merges into it; then the typing frame appears.
    choiceTransitioning = true;
    choiceEntered = false;
    choiceTimers = [];
    choiceAnimations = [];
    const selected = manifest ? chooseManifest : chooseRelease;
    const title = selected ? selected.querySelector('.choice-title') : null;
    if (selected) selected.classList.add('choice-selected');
    document.body.classList.add('choice-leaving');
    const rect = selected ? selected.getBoundingClientRect() : null;
    const titleRect = title ? title.getBoundingClientRect() : rect;
    const c = holeCenter();
    const orbitX = c.x;
    const orbitY = c.y + c.r * DISC_ORBIT_Y; // front gold orbit line
    if (choiceFrame && rect) {
      choiceFrame.hidden = false;
      choiceFrame.style.left = rect.left + 'px';
      choiceFrame.style.top = rect.top + 'px';
      choiceFrame.style.width = rect.width + 'px';
      choiceFrame.style.height = rect.height + 'px';
      choiceFrame.style.borderWidth = '1px';
      choiceFrame.style.borderRadius = '22px';
      choiceFrame.style.opacity = '1';
      if (typeof choiceFrame.animate === 'function') {
        choiceAnimations.push(choiceFrame.animate([
          { left: rect.left + 'px', top: rect.top + 'px',
            width: rect.width + 'px', height: rect.height + 'px',
            borderWidth: '1px', borderRadius: '22px', opacity: 1 },
          { offset: 0.45, borderWidth: '3px', opacity: 1 },
          { offset: 0.82, left: '10px', top: '10px',
            width: (window.innerWidth - 20) + 'px',
            height: (window.innerHeight - 20) + 'px',
            borderWidth: '3px', borderRadius: '30px', opacity: 1 },
          { left: '10px', top: '10px',
            width: (window.innerWidth - 20) + 'px',
            height: (window.innerHeight - 20) + 'px',
            borderWidth: '2px', borderRadius: '30px', opacity: 0 },
        ], { duration: 1350, easing: 'cubic-bezier(0.65,0,0.35,1)', fill: 'forwards' }));
      }
    }
    if (choiceWord && title && titleRect) {
      const startX = titleRect.left + titleRect.width / 2;
      const startY = titleRect.top + titleRect.height / 2;
      choiceWord.textContent = title.textContent;
      choiceWord.hidden = false;
      choiceWord.style.left = startX + 'px';
      choiceWord.style.top = startY + 'px';
      choiceWord.style.opacity = '1';
      if (typeof choiceWord.animate === 'function') {
        const dx = orbitX - startX;
        const dy = orbitY - startY;
        choiceAnimations.push(choiceWord.animate([
          { transform: 'translate(-50%,-50%) translate(0px,0px) scale(1)',
            letterSpacing: '0.02em', color: '#ffffff', opacity: 1 },
          { offset: 0.55,
            transform: 'translate(-50%,-50%) translate(' + (dx * 0.7) + 'px,' + (dy * 0.7) + 'px) scale(0.94)',
            letterSpacing: '0.22em', color: '#f3d9a4', opacity: 1 },
          { transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px) scale(0.82)',
            letterSpacing: '0.42em', color: '#f3d9a4', opacity: 0 },
        ], { duration: 1350, easing: 'cubic-bezier(0.65,0,0.35,1)', fill: 'forwards' }));
      }
    }
    choiceLater(function () {
      choiceBlurFadeStart = performance.now();
    }, 450);
    // Typing frame becomes usable early (~220ms, Rule Book
    // <400ms response); the frame-grow / word-merge overlay
    // keeps playing above it until 1350ms, feel unchanged.
    choiceLater(function () {
      choiceEntered = true;
      document.body.classList.remove('choosing');
      document.body.classList.add('entering-mode');
      setMode(manifest);
    }, 220);
    choiceLater(function () {
      document.body.classList.remove('choice-leaving');
      if (selected) selected.classList.remove('choice-selected');
      if (choiceFrame) choiceFrame.hidden = true;
      if (choiceWord) choiceWord.hidden = true;
      choiceAnimations = [];
    }, 1350);
    choiceLater(function () {
      document.body.classList.remove('entering-mode');
      choiceTransitioning = false;
      choiceEntered = false;
      choiceTimers = [];
    }, 1500);
  }

  function backToChoices() {
    if (busy || choiceTransitioning) return;
    clearOrbit();
    clearStageText();
    stageText.style.visibility = '';
    input.value = '';
    closingLine.textContent = '';
    eyebrowText.textContent = 'A quiet place to set things down';
    promptText.textContent = 'What do you need?';
    choiceBlurSnapshot = null; // recapture the blurred Void
    choiceBlurFadeStart = 0;
    document.body.classList.remove('entering-mode', 'choice-leaving');
    if (chooseRelease) chooseRelease.classList.remove('choice-selected');
    if (chooseManifest) chooseManifest.classList.remove('choice-selected');
    if (choiceFrame) choiceFrame.hidden = true;
    if (choiceWord) choiceWord.hidden = true;
    stopStarWriting();
    if (revealFinale) revealFinale.hidden = true;
    if (breathePause) breathePause.hidden = true;
    readyMode = null;
    document.body.classList.remove('breathing-focus', 'reveal-finale');
    document.body.classList.add('choosing');
    announce('Choose Release a worry, or Manifest.');
    if (finePointer) {
      const target = manifestMode ? chooseManifest : chooseRelease;
      if (target) target.focus();
    }
  }

  if (chooseRelease) {
    chooseRelease.addEventListener('click', function () { enterMode(false); });
  }
  if (chooseManifest) {
    chooseManifest.addEventListener('click', function () { enterMode(true); });
  }
  if (choiceBack) {
    choiceBack.addEventListener('click', backToChoices);
  }

  // Rising tones under the send: an ascending shimmer as letters
  // lift, tightening as they converge, then a warm climax chord
  // at the burst (0.82 of the 16.5s send = ~13.5s) that decays into
  // the settle. Same loud, phone-audible mix as Release.
  function manifestTones() {
    if (!soundOn || !audioCtx || document.hidden) return;
    const notes = [262, 330, 392, 494, 587, 784];
    notes.forEach(function (freq, i) {
      tone(freq, 3.4, 0.20, i * 1.85);
      tone(freq * 2, 2.4, 0.07, i * 1.85);
    });
    // Converge: the shimmer gathers upward, faster and brighter.
    tone(880, 1.6, 0.13, 10.8);
    tone(1046, 1.5, 0.13, 11.8);
    tone(1318, 1.3, 0.11, 12.7);
    // Burst climax: warm low swell under a bright chord, then a
    // long shimmer decay while the stars settle.
    const burstAt = core.MANIFEST_SEND_MS * core.MANIFEST_BURST_AT / 1000;
    tone(196, 2.4, 0.30, burstAt);
    tone(262, 2.6, 0.30, burstAt);
    tone(392, 2.6, 0.26, burstAt);
    tone(784, 2.4, 0.20, burstAt);
    tone(1046, 2.6, 0.16, burstAt);
    tone(1568, 2.2, 0.08, burstAt);
    tone(2093, 1.8, 0.04, burstAt + 0.15);
    tone(1318, 2.0, 0.06, burstAt + 1.2);
  }

  function manifestSend(text) {
    busy = true;
    currentLinePick = null;
    showSkip(true);
    input.disabled = true;
    releaseBtn.disabled = true;
    closingLine.textContent = '';
    ensureAudio();
    const stats = core.recordRelease(loadManifestStats(), todayKey());
    storageSet(MANIFEST_STATS_KEY, JSON.stringify(stats));
    renderManifestStats();
    // Generic announcement — never the wish itself.
    announce('Sending your wish to the universe…');
    manifestText = text;
    if (reducedMotion) {
      activeFit = computeStageFit(text);
      stageTextValue = text;
      stageText.style.visibility = '';
      renderStageText(activeFit);
      requestAnimationFrame(function () { stageText.classList.add('fading'); });
      const generation = sequenceGeneration;
      setTimeout(function () {
        if (generation === sequenceGeneration && !document.hidden) startManifestBreathing();
      }, 1100);
      return;
    }
    // Keep the calm revolution seamless: rebase the orbit clock so
    // the idle phase continues exactly where typing left it.
    const phase0 = orbitText ? currentOrbitPhase(performance.now()) : 0;
    orbitText = text;
    buildOrbitLetters(text);
    const plan = core.liftPlan(
      orbitLetters.length, core.seedFromText(text) ^ 0x51ab);
    orbitLetters.forEach(function (l, i) { l.lift = plan[i]; });
    orbitEpoch = performance.now()
      - (phase0 / (Math.PI * 2)) * core.ORBIT_PERIOD_MS;
    stageText.textContent = '';
    stageText.style.visibility = 'hidden';
    stageTextValue = '';
    // Seed the burst + the stars it leaves behind from the wish
    // itself, so every wish bursts into its own sky.
    const burstRand = core.mulberry32(core.seedFromText(text) ^ 0x51ab51);
    manifestParticles = [];
    for (let i = 0; i < 260; i++) {
      const a = burstRand() * Math.PI * 2;
      manifestParticles.push({
        a: a,
        v: 55 + burstRand() * 330,
        size: 0.7 + burstRand() * 2.1,
        warm: burstRand() < 0.5,
        grey: 165 + Math.floor(burstRand() * 90),
        delay: burstRand() * 0.10,
      });
    }
    manifestSettleStars = core.manifestStarPlan(
      90, core.seedFromText(text) ^ 0x57a25);
    manifestBurstAnnounced = false;
    manifestSending = true;
    manifestSendStart = performance.now();
    manifestTones();
    if (!orbitLetters.length) startManifestBreathing();
  }

  // Gold-line gaps for Manifest: a letter's wording space closes
  // as it lifts off the line, restoring the gold behind it.
  function computeManifestGaps(now, sendP) {
    if (!orbitLetters.length || reducedMotion) return [];
    const phase = core.idleOrbitPhase(elapsedSince(orbitEpoch, now));
    const gaps = [];
    for (const l of orbitLetters) {
      if (l.ringIndex !== 0) continue;
      const lift = core.liftStateAt(sendP, l.lift).lift;
      const occupancy = 1 - lift;
      if (occupancy <= 0.02) continue;
      const centerOffset = (l.deltaStart + l.deltaEnd) / 2;
      const halfWidth = ((l.deltaEnd - l.deltaStart) / 2) * occupancy;
      const centerPhi = phase + centerOffset;
      gaps.push([
        Math.PI / 2 - (centerPhi + halfWidth),
        Math.PI / 2 - (centerPhi - halfWidth),
      ]);
    }
    return gaps;
  }

  // The bright star point above the hole where the wish gathers
  // before it bursts — Release implodes into the center; Manifest
  // converges upward, opposite direction, equal weight.
  function manifestStarPoint(c) {
    return { x: c.x, y: c.y - c.r * 1.55 };
  }

  // Letters lift one by one, become star points, then accelerate
  // upward and converge into the star point (staggered, ease-in,
  // with light trails), merging into its glow at the burst.
  function drawManifestLetters(now, c, behindPass, sendP, state) {
    if (!orbitLetters.length || reducedMotion) return;
    const phase = core.idleOrbitPhase(elapsedSince(orbitEpoch, now));
    const baseRx = orbitBaseRx(c);
    const baseRy = c.r * DISC_ORBIT_RY;
    const cosTilt = Math.cos(HOLE_TILT);
    const sinTilt = Math.sin(HOLE_TILT);
    const sp = manifestStarPoint(c);
    // At the burst the gathered letters become the burst itself.
    const burstFade = state.burstQ > 0
      ? Math.max(0, 1 - state.burstQ * 7) : 1;
    if (burstFade <= 0) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of orbitLetters) {
      const ls = core.liftStateAt(sendP, l.lift);
      const phi = phase + l.delta;
      const pt = core.globeOrbitPoint(phi, baseRx, baseRy);
      // Lifted letters draw once, in the front pass.
      if (pt.behind !== behindPass && (ls.lift < 0.35 || behindPass)) continue;
      const ptY = pt.y + c.r * DISC_ORBIT_Y;
      let x = c.x + pt.x * cosTilt - ptY * sinTilt;
      let y = c.y + pt.x * sinTilt + ptY * cosTilt;
      // Star birth: each letter travels to its own star place in
      // every direction — above AND below the orbit, all around
      // the hole — becoming a star there, one by one.
      if (l.lift && typeof l.lift.starDx === 'number') {
        const tx = c.x + l.lift.starDx * c.r;
        const ty = c.y + l.lift.starDy * c.r;
        x += (tx - x) * ls.lift;
        y += (ty - y) * ls.lift;
      }
      // Converge: staggered by lift order, accelerating (ease-in)
      // into the star point above the hole.
      const stagger = l.lift ? Math.min(1, l.lift.start / 0.54) : 0;
      const convRaw = Math.min(1, Math.max(0,
        (state.convergeRaw - stagger * 0.15) / 0.85));
      const conv = convRaw * convRaw * convRaw;
      if (conv > 0) {
        // Light trail behind the accelerating letter.
        const dx = sp.x - x;
        const dy = sp.y - y;
        const dist = Math.hypot(dx, dy) || 1;
        const trail = c.r * 1.1 * convRaw * convRaw * (1 - convRaw * 0.55);
        if (trail > 2) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,236,200,'
            + (0.55 * convRaw * burstFade).toFixed(3) + ')';
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x + dx * conv, y + dy * conv);
          ctx.lineTo(x + dx * conv - (dx / dist) * trail,
            y + dy * conv - (dy / dist) * trail);
          ctx.stroke();
          ctx.restore();
        }
        x += dx * conv;
        y += dy * conv;
      }
      const glyphAlpha = ls.glyphAlpha * (1 - conv * 0.9) * burstFade;
      if (glyphAlpha > 0.01) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(pt.rotation * 0.10 + HOLE_TILT);
        ctx.globalAlpha = pt.alpha * glyphAlpha;
        ctx.fillStyle = '#ffffff';
        if (!pt.behind && orbitLetters.length < 140) {
          ctx.shadowColor = 'rgba(255,255,255,0.35)';
          ctx.shadowBlur = 6;
        }
        ctx.font = ORBIT_FONT_WEIGHT + ' '
          + Math.max(4, l.size * pt.scale * (1 - ls.lift * 0.35)
            * (1 - conv * 0.45)) + 'px '
          + ORBIT_FONT_FAMILY;
        ctx.fillText(l.ch, 0, 0);
        ctx.restore();
      }
      const starAlpha = Math.max(ls.starAlpha, conv) * burstFade;
      if (starAlpha > 0.01) {
        const twinkle = 0.75 + 0.25
          * Math.sin((l.lift ? l.lift.twinkle : 0) + now * 0.002);
        ctx.save();
        ctx.globalAlpha = Math.min(1, starAlpha * twinkle
          * (1 + conv * 0.6));
        ctx.fillStyle = '#fff3da';
        ctx.shadowColor = 'rgba(255,236,200,0.9)';
        ctx.shadowBlur = 9 + conv * 10;
        ctx.beginPath();
        ctx.arc(x, y, 1.1 + ls.lift * 0.9 + conv * 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Dawn overlay: warm light blooms over the arch as the wish
  // rises — the same Gargantua palette, brightening like sunrise.
  function drawManifestDawn(c, dawn) {
    if (dawn <= 0.01) return;
    const glow = ctx.createRadialGradient(
      c.x, c.y - c.r * 0.4, 0, c.x, c.y - c.r * 0.4, c.r * 3.6);
    glow.addColorStop(0, 'rgba(255,240,214,' + (0.34 * dawn).toFixed(3) + ')');
    glow.addColorStop(0.45, 'rgba(232,184,119,' + (0.16 * dawn).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(232,184,119,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y - c.r * 0.4, c.r * 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(HOLE_TILT);
    ctx.strokeStyle = 'rgba(255,241,214,' + (0.55 * dawn).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1.5, c.r * 0.035);
    ctx.shadowColor = 'rgba(255,226,180,0.85)';
    ctx.shadowBlur = 16 * dawn;
    ctx.beginPath();
    ctx.arc(0, 0, c.r * 1.22, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.restore();
  }

  // The climax Release earns with crush + blast, Manifest earns
  // upward: the gathered star brightens with a four-point flare,
  // bursts (flash, expanding rings, radial streaks, particles),
  // and leaves scattered stars twinkling as it settles to Ready.
  function drawManifestClimax(now, c, state) {
    const sp = manifestStarPoint(c);
    // Gathering core: grows and brightens as letters converge.
    if (state.converge > 0 && state.burstQ <= 0) {
      const pulse = 1 + 0.08 * Math.sin(now * 0.012);
      const coreR = Math.max(2, c.r * (0.05 + 0.30 * state.converge
        * state.converge) * pulse);
      const glow = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y,
        coreR * 4.2);
      glow.addColorStop(0, 'rgba(255,255,255,'
        + (0.95 * state.converge).toFixed(3) + ')');
      glow.addColorStop(0.3, 'rgba(255,236,200,'
        + (0.70 * state.converge).toFixed(3) + ')');
      glow.addColorStop(0.65, 'rgba(232,184,119,'
        + (0.30 * state.converge).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(232,184,119,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, coreR * 4.2, 0, Math.PI * 2);
      ctx.fill();
      // Four-point star flare, lengthening as the star gathers.
      const flare = c.r * (0.35 + 1.9 * state.converge * state.converge);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,241,214,'
        + (0.75 * state.converge).toFixed(3) + ')';
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255,226,180,0.9)';
      ctx.shadowBlur = 12 * state.converge;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sp.x - flare, sp.y); ctx.lineTo(sp.x + flare, sp.y);
      ctx.moveTo(sp.x, sp.y - flare * 1.25);
      ctx.lineTo(sp.x, sp.y + flare * 0.8);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sp.x - flare * 0.55, sp.y - flare * 0.55);
      ctx.lineTo(sp.x + flare * 0.55, sp.y + flare * 0.55);
      ctx.moveTo(sp.x + flare * 0.55, sp.y - flare * 0.55);
      ctx.lineTo(sp.x - flare * 0.55, sp.y + flare * 0.55);
      ctx.stroke();
      ctx.restore();
    }
    // Supernova burst: flash, rings, streaks, particles.
    if (state.burstQ > 0) {
      const env = state.burstEnvelope;
      if (env > 0.01) {
        const flash = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y,
          c.r * 4.6);
        flash.addColorStop(0, 'rgba(255,255,255,' + (0.92 * env).toFixed(3) + ')');
        flash.addColorStop(0.35, 'rgba(255,240,214,' + (0.48 * env).toFixed(3) + ')');
        flash.addColorStop(0.7, 'rgba(232,184,119,' + (0.18 * env).toFixed(3) + ')');
        flash.addColorStop(1, 'rgba(232,184,119,0)');
        ctx.fillStyle = flash;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, c.r * 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Expanding shockwave rings (second ring trails the first).
      for (let ringI = 0; ringI < 2; ringI++) {
        const rq = Math.min(1, Math.max(0, state.burstQ * 1.25 - ringI * 0.22));
        if (rq <= 0) continue;
        const re = core.easeOutCubic(rq);
        ctx.strokeStyle = 'rgba(255,241,214,'
          + (0.75 * Math.pow(1 - rq, 1.6) * (ringI ? 0.6 : 1)).toFixed(3) + ')';
        ctx.lineWidth = ringI ? 1.4 : 2.2;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 8 + re * c.w * 0.58, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Radial streaks splitting outward, like dawn rays.
      const rand = core.mulberry32(4242);
      ctx.lineCap = 'round';
      for (let i = 0; i < 44; i++) {
        const a = rand() * Math.PI * 2;
        const inner = c.r * (0.25 + rand() * 0.6)
          + state.ring * c.r * (0.6 + rand() * 1.2);
        const outer = inner + state.ring * c.r * (0.7 + rand() * 1.3);
        ctx.strokeStyle = 'rgba(255,241,214,'
          + (0.65 * Math.pow(1 - state.burstQ, 1.4)).toFixed(3) + ')';
        ctx.lineWidth = 1 + rand() * 1.7;
        ctx.beginPath();
        ctx.moveTo(sp.x + Math.cos(a) * inner, sp.y + Math.sin(a) * inner);
        ctx.lineTo(sp.x + Math.cos(a) * outer, sp.y + Math.sin(a) * outer);
        ctx.stroke();
      }
      // Burst particles decelerating into the sky.
      const burstSecs = (core.MANIFEST_SEND_MS / 1000)
        * (1 - core.MANIFEST_BURST_AT) * state.burstQ;
      for (const part of manifestParticles) {
        const local = Math.max(0, burstSecs
          - part.delay * (core.MANIFEST_SEND_MS / 1000)
            * (1 - core.MANIFEST_BURST_AT));
        const dist = part.v * local * (1 - 0.35 * state.burstQ);
        ctx.globalAlpha = Math.pow(Math.max(0, 1 - state.burstQ), 1.2) * 0.95;
        ctx.fillStyle = part.warm ? '#ffe9c4'
          : 'rgb(' + part.grey + ',' + part.grey + ',' + part.grey + ')';
        ctx.beginPath();
        ctx.arc(sp.x + Math.cos(part.a) * dist,
          sp.y + Math.sin(part.a) * dist, part.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // Settled stars: born slowly after the burst — one, then
    // two, gradually building, in every direction above and
    // below the orbit — twinkling, with its bright star still
    // shining above the hole.
    if (state.settle > 0.01) {
      for (const star of manifestSettleStars) {
        const born = Math.min(1, Math.max(0,
          ((state.settleRaw || 0) - (star.birth || 0)) / 0.18));
        if (born <= 0) continue;
        const bornEase = born * born * (3 - 2 * born);
        const x = Math.min(viewW - 4, Math.max(4, c.x + star.dx * c.r));
        const y = Math.min(viewH - 4, Math.max(4, c.y + star.dy * c.r));
        const twinkle = 0.65 + 0.35 * Math.sin(star.twinkle + now * 0.0022);
        ctx.save();
        ctx.globalAlpha = bornEase * twinkle;
        ctx.fillStyle = star.warm ? '#fff3da' : '#ffffff';
        ctx.shadowColor = 'rgba(255,236,200,0.85)';
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(x, y, star.size * (0.4 + 0.6 * bornEase), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const twinkle = 0.8 + 0.2 * Math.sin(now * 0.003);
      ctx.save();
      ctx.globalAlpha = state.settle * twinkle;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(255,236,200,0.95)';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,241,214,0.65)';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      const flare = c.r * 0.55;
      ctx.beginPath();
      ctx.moveTo(sp.x - flare, sp.y); ctx.lineTo(sp.x + flare, sp.y);
      ctx.moveTo(sp.x, sp.y - flare * 1.2); ctx.lineTo(sp.x, sp.y + flare * 0.8);
      ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }

  function drawManifestFrame(now) {
    ctx.clearRect(0, 0, viewW, viewH);
    drawStars(now);
    const sendP = Math.min(1,
      elapsedSince(manifestSendStart, now) / core.MANIFEST_SEND_MS);
    const state = core.manifestSendStateAt(sendP);
    const c = holeCenter();
    const gaps = computeManifestGaps(now, sendP);
    drawHoleBack(c, now, 0, gaps);
    drawManifestLetters(now, c, true, sendP, state);
    drawHoleFront(c, now, 0, gaps);
    drawManifestLetters(now, c, false, sendP, state);
    drawManifestDawn(c, Math.min(1,
      state.dawn + state.burstEnvelope * 0.35));
    drawManifestClimax(now, c, state);
    if (state.burstQ > 0 && !manifestBurstAnnounced) {
      manifestBurstAnnounced = true;
      announce('Your wish bursts into stars.');
    }
    if (sendP >= 1) {
      manifestSending = false;
      orbitLetters = [];
      announce('Your wish is among the stars.');
      startManifestBreathing();
    }
  }

  // Same hologram lungs and baked blur as Release, plus the
  // word-by-word reveal: "Universe" after breath 1, "heard"
  // after breath 2, "you" after breath 3, then a held moment
  // with the full line glowing before finishing.
  // After the wish rises, breathing does not start at once:
  // a held pause line over the blurred void — 'Now, it is
  // time to breathe' — then the lungs and the reveal begin.
  function startManifestBreathing() {
    clearOrbit();
    clearStageText();
    manifestText = '';
    stageText.style.visibility = 'hidden';
    breathWrap.hidden = true;
    if (releaseReveal) releaseReveal.hidden = true;
    if (manifestReveal) manifestReveal.hidden = true;
    breathingActive = true; // baked blur fades in behind the line
    breathingStart = performance.now();
    blurSnapshot = null;
    document.body.classList.add('breathing-focus');
    showBreatheReady(true);
  }

  function beginManifestBreathing() {
    breathWrap.hidden = false;
    if (releaseReveal) releaseReveal.hidden = true;
    currentLinePick = window.VoidLines.next('manifest');
    if (manifestReveal) {
      manifestReveal.hidden = false;
      window.VoidLines.applyBreathing(manifestReveal, revealWords, currentLinePick);
      revealWords.forEach(function (w) { w.style.opacity = '0'; });
    }
    // Blur snapshot/start carry over from the pause, so the
    // lungs arrive over the same blurred void — no sharp flash.
    breathingActive = true;
    document.body.classList.add('breathing-focus');
    announce('Breathe in.');
    const generation = sequenceGeneration;
    const breathTotal = core.totalBreathMs();
    const total = breathTotal; // then the growing reveal finale holds the line
    const start = performance.now();
    let lastPhase = '';
    let announcedWords = 0;
    function step(now) {
      if (generation !== sequenceGeneration) return; // interrupted
      const elapsed = elapsedSince(start, now);
      const state = core.breathPhaseAt(Math.min(elapsed, breathTotal));
      const fullness = Math.min(1, Math.max(0, (state.scale - 1) / 0.35));
      if (reducedMotion) {
        lungExpand.style.transform = 'scale(1)';
        breathLungs.style.setProperty('--lung-glow', '0.8');
        breathLungs.style.setProperty('--lung-line', '0.8');
        breathLungs.style.setProperty('--lung-tree-glow', '0.55');
      } else {
        const lungsScale = 1 + fullness * 0.22;
        lungExpand.style.transform = 'scale(' + lungsScale.toFixed(3) + ')';
        // Linework brightens with the inhale and settles softer
        // on the exhale, synced to the same eased fullness as
        // the scale. Wider range than Release so the change
        // reads clearly; opacity only, no filters.
        breathLungs.style.setProperty('--lung-glow',
          (0.45 + fullness * 0.55).toFixed(3));
        breathLungs.style.setProperty('--lung-line',
          (0.35 + fullness * 0.65).toFixed(3));
        // Inner bronchial halo: near-invisible on the exhale,
        // clearly glowing at full inhale.
        breathLungs.style.setProperty('--lung-tree-glow',
          (0.04 + fullness * 0.84).toFixed(3));
      }
      if (state.phase !== lastPhase && elapsed < breathTotal) {
        lastPhase = state.phase;
        breathLabel.textContent = state.phase;
        if (state.phase === 'Breathe in') { tone(330, 2.6, 0.30, 0); tone(660, 2.2, 0.13, 0); tone(990, 1.8, 0.045, 0); }
        if (state.phase === 'Breathe out') { tone(262, 2.6, 0.28, 0); tone(524, 2.2, 0.12, 0); tone(786, 1.8, 0.04, 0); }
      }
      if (elapsed >= breathTotal) breathLabel.textContent = 'Rest';
      breathCycle.textContent = elapsed < breathTotal
        ? 'Breath ' + state.cycle + ' of ' + core.BREATH_CYCLES : '';
      const reveal = core.manifestRevealAt(elapsed);
      reveal.words.forEach(function (w, i) {
        if (revealWords[i]) {
          revealWords[i].style.opacity = reducedMotion
            ? String(w.opacity > 0 ? 1 : 0) : w.opacity.toFixed(3);
        }
      });
      if (reveal.revealedCount > announcedWords) {
        announcedWords = reveal.revealedCount;
        if (announcedWords === 3) announce((currentLinePick ? currentLinePick.line : 'Universe heard you') + '.');
      }
      if (elapsed < total) requestAnimationFrame(step);
      else startRevealFinale(true);
    }
    requestAnimationFrame(step);
  }

  function finishManifest() {
    hideSkip();
    manifestText = '';
    if (breathePause) breathePause.hidden = true;
    readyMode = null;
    stopStarWriting();
    if (revealFinale) { revealFinale.hidden = true; revealFinale.classList.remove('playing'); }
    breathWrap.hidden = true;
    if (manifestReveal) manifestReveal.hidden = true;
    breathingActive = false;
    blurSnapshot = null;
    document.body.classList.remove('breathing-focus', 'reveal-finale');
    lungExpand.style.transform = '';
    breathLungs.style.removeProperty('--lung-glow');
    breathLungs.style.removeProperty('--lung-line');
    breathLungs.style.removeProperty('--lung-tree-glow');
    stageText.style.visibility = '';
    closingLine.textContent = (currentLinePick ? currentLinePick.line : 'Universe heard you') + '.';
    manifestPromptIndex = core.nextIndex(
      manifestPromptIndex, core.MANIFEST_PROMPTS.length);
    promptText.textContent = core.manifestPromptAt(manifestPromptIndex);
    busy = false;
    input.disabled = false;
    releaseBtn.disabled = false;
    // Back to the main choice screen — not the typing screen.
    backToChoices();
  }

  /* ---------- PWA: install prompt + offline ---------- */
  const installBtn = document.getElementById('installBtn');
  const iosInstallHint = document.getElementById('iosInstallHint');
  let deferredInstall = null;

  // iOS/iPadOS Safari never fires beforeinstallprompt, so offer the
  // manual "Add to Home Screen" path instead.
  const ua = window.navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua)
    || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isStandalone = window.navigator.standalone === true
    || (typeof window.matchMedia === 'function'
      && window.matchMedia('(display-mode: standalone)').matches);
  if (isIOS && !isStandalone && installBtn) installBtn.hidden = false;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    if (installBtn) installBtn.hidden = false;
  });

  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!deferredInstall) {
        if (iosInstallHint) {
          iosInstallHint.hidden = !iosInstallHint.hidden;
          if (!iosInstallHint.hidden) announce('To install: tap Share in Safari, then Add to Home Screen.');
        }
        return;
      }
      deferredInstall.prompt();
      deferredInstall.userChoice.then(function () {
        deferredInstall = null;
        installBtn.hidden = true;
        if (iosInstallHint) iosInstallHint.hidden = true;
      }).catch(function () { /* dismissed */ });
    });
  }

  window.addEventListener('appinstalled', function () {
    deferredInstall = null;
    if (installBtn) installBtn.hidden = true;
    if (iosInstallHint) iosInstallHint.hidden = true;
  });

  /* Test build: NO service worker. A stale cache-first shell on
     the CEO phone served the previous build after the static fix.
     Unregister any old worker + drop its caches so a fresh link
     always loads fresh files. */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations()
      .then(function (regs) { regs.forEach(function (r) { r.unregister(); }); })
      .catch(function () {});
    if (window.caches) {
      caches.keys().then(function (keys) {
        keys.forEach(function (k) { if (k.indexOf('voidspace') === 0) caches.delete(k); });
      }).catch(function () {});
    }
  }

  /* ---------- init ---------- */
  setSound(storageGet(SOUND_KEY) === '1', true);
  // Opening choice screen owns the heading until a mode is picked.
  if (!document.body.classList.contains('choosing')) {
    promptText.textContent = core.promptAt(promptIndex);
  }
  renderStats();
  resize();
  rafId = requestAnimationFrame(frame);
  // Autofocus only with a fine pointer: on phones it would pop the
  // keyboard open and jump the layout on load.
  if (finePointer && !document.body.classList.contains('choosing')) {
    input.focus();
  }
})();
