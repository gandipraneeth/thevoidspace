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
  const breathCircle = document.getElementById('breathCircle');
  const breathLabel = document.getElementById('breathLabel');
  const breathCycle = document.getElementById('breathCycle');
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
    const onMotionChange = function (e) { reducedMotion = !!e.matches; };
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
  let stars = [];
  let particles = [];
  let dissolveStart = 0;
  let dissolveMs = 0;
  let dissolveText = '';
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

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (hiddenSince == null) hiddenSince = performance.now();
    } else if (hiddenSince != null) {
      pauses.push({ start: hiddenSince, end: performance.now() });
      hiddenSince = null;
      if (pauses.length > 40) pauses = pauses.slice(-20);
    }
  });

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
  function ensureAudio() {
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
    if (!soundOn || !audioCtx) return;
    // Never schedule on a suspended context: the tone would sound later,
    // uninvited, on the first user gesture. Resume first, then schedule
    // only if the context is actually running.
    if (audioCtx.state !== 'running') {
      const p = audioCtx.resume();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (soundOn && audioCtx && audioCtx.state === 'running') scheduleTone(freq, durationSec, gainValue, delaySec);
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
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.05);
  }

  function setSound(on, fromInit) {
    soundOn = on;
    soundToggle.setAttribute('aria-pressed', String(on));
    soundIcon.textContent = on ? '🔊' : '🔇';
    soundLabel.textContent = on ? 'Sound on' : 'Sound off';
    storageSet(SOUND_KEY, on ? '1' : '0');
    // At init there has been no user gesture yet: don't create an
    // AudioContext or schedule a preview tone that could sound later.
    // The context is created lazily on the first toggle/release gesture.
    if (on && !fromInit) { ensureAudio(); tone(392, 0.7, 0.05, 0); }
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
    seedStars();
    // A resize/rotation mid-sequence invalidates the fit and particle
    // origins; refit from the stage area (stable whether or not the
    // text node currently holds the worry) and resample.
    if (particles.length && dissolveText) {
      activeFit = computeStageFit(dissolveText);
      reserveStageBlock(activeFit);
      particles = core.createParticles(sampleTextPoints(dissolveText, activeFit), core.seedFromText(dissolveText));
      if (!particles.length) startBreathing();
    } else if (stageTextValue) {
      // Reduced-motion fade is showing the DOM text: refit it in place.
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
      ctx.globalAlpha = 0.25 + 0.6 * twinkle;
      ctx.fillStyle = '#dbe2ff';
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
      maxSize: 40, minSize: 9, maxLines: 8, maxBlockHeight: budget,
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

  function sampleTextPoints(text, fit) {
    const off = document.createElement('canvas');
    const w = fit.width;
    const size = fit.size;
    const lines = fit.lines;
    const lineH = fit.lineHeight;
    // The sampling canvas is exactly the fitted block: same width,
    // same lines, same line height as the DOM text it replaces.
    off.width = w;
    off.height = Math.max(1, Math.ceil(fit.blockHeight));
    const octx = off.getContext('2d');
    octx.fillStyle = '#fff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = stageFont.weight + ' ' + size + 'px ' + stageFont.family;
    lines.forEach(function (l, i) {
      octx.fillText(l, w / 2, (i + 0.5) * lineH);
    });
    let data;
    try {
      data = octx.getImageData(0, 0, w, off.height).data;
    } catch (e) {
      return [];
    }
    // Center the block on the stage area, where the DOM text sat. The
    // reserved block keeps the stage at least block-height tall, so
    // the block stays inside it; the scale factors are a final guard
    // for extreme resizes, shrinking the sampled block into the stage
    // rather than letting it spill over the prompt or form.
    const rect = stageArea.getBoundingClientRect();
    const scaleX = rect.width > 0 && w > rect.width ? rect.width / w : 1;
    const scaleY = rect.height > 0 && fit.blockHeight > rect.height * 1.15
      ? rect.height / fit.blockHeight : 1;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const points = [];
    const step = 4;
    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < w; x += step) {
        if (data[(y * w + x) * 4 + 3] > 120) {
          points.push({
            x: centerX + (x - w / 2) * scaleX,
            y: centerY + (y - off.height / 2) * scaleY,
          });
        }
      }
    }
    const target = core.particleCountForText(text);
    if (points.length > target) {
      const rand = core.mulberry32(core.seedFromText(text));
      points.sort(function () { return rand() - 0.5; });
      points.length = target;
    }
    return points;
  }

  function frame(now) {
    ctx.clearRect(0, 0, viewW, viewH);
    drawStars(now);
    if (particles.length) {
      const t = Math.min(1, elapsedSince(dissolveStart, now) / dissolveMs);
      for (const p of particles) {
        const pos = core.particleAt(p, t, dissolveMs);
        if (pos.alpha <= 0) continue;
        ctx.globalAlpha = pos.alpha;
        ctx.fillStyle = '#c7d2fe';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, Math.max(0.3, pos.size), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (t >= 1) {
        particles = [];
        startBreathing();
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  /* ---------- breathing sequence ---------- */
  function startBreathing() {
    clearStageText();
    // The worry has dissolved; drop every reference to its text.
    dissolveText = '';
    breathWrap.hidden = false;
    announce('Now breathe with the circle.');
    const total = core.totalBreathMs();
    const start = performance.now();
    let lastPhase = '';
    function step(now) {
      const elapsed = elapsedSince(start, now);
      const state = core.breathPhaseAt(elapsed);
      // Reduced motion: keep only a whisper of movement.
      const scale = reducedMotion ? 1 + (state.scale - 1) * 0.25 : state.scale;
      breathCircle.style.transform = 'scale(' + scale.toFixed(3) + ')';
      if (state.phase !== lastPhase) {
        lastPhase = state.phase;
        breathLabel.textContent = state.phase;
        if (state.phase === 'Breathe in') tone(330, 2.4, 0.035, 0);
        if (state.phase === 'Breathe out') tone(262, 2.4, 0.03, 0);
      }
      breathCycle.textContent = state.done ? '' : 'Breath ' + state.cycle + ' of ' + core.BREATH_CYCLES;
      if (elapsed < total) requestAnimationFrame(step);
      else finishRelease();
    }
    requestAnimationFrame(step);
  }

  function finishRelease() {
    dissolveText = '';
    breathWrap.hidden = true;
    closingLine.textContent = core.closingAt(closingIndex);
    closingIndex = core.nextIndex(closingIndex, core.CLOSING_LINES.length);
    promptIndex = core.nextIndex(promptIndex, core.PROMPTS.length);
    promptText.textContent = core.promptAt(promptIndex);
    announce(closingLine.textContent);
    tone(523, 1.1, 0.04, 0);
    tone(659, 1.4, 0.025, 0.18);
    busy = false;
    input.disabled = false;
    releaseBtn.disabled = false;
    // Refocusing on touch devices would reopen the keyboard uninvited.
    if (finePointer) input.focus();
  }

  /* ---------- release flow ---------- */
  function release(text) {
    busy = true;
    input.disabled = true;
    releaseBtn.disabled = true;
    closingLine.textContent = '';
    ensureAudio();
    tone(440, 1.2, 0.04, 0);
    tone(554, 1.4, 0.025, 0.15);

    const stats = core.recordRelease(loadStats(), todayKey());
    saveStats(stats);
    renderStats();
    // Screen readers get a generic announcement — never the worry itself.
    announce('Releasing your worry…');

    // One fit, computed from the stage area, sizes the on-screen text
    // and (below) the particle sampling identically — same font size,
    // same line breaks, same block height — so the worry does not jump
    // when it converts to particles.
    activeFit = computeStageFit(text);
    stageTextValue = text;
    renderStageText(activeFit);
    if (reducedMotion) {
      requestAnimationFrame(function () { stageText.classList.add('fading'); });
      setTimeout(startBreathing, 1100);
      return;
    }
    // Let the text paint, then sample it into particles. The text
    // node empties but its fitted box stays reserved, holding the
    // stage open at exactly the block's size while it dissolves.
    dissolveText = text;
    requestAnimationFrame(function () {
      const points = sampleTextPoints(text, activeFit);
      stageText.textContent = '';
      stageTextValue = '';
      particles = core.createParticles(points, core.seedFromText(text));
      dissolveMs = core.dissolveDurationMs(text);
      dissolveStart = performance.now();
      if (!particles.length) startBreathing();
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    const text = core.sanitizeWorry(input.value);
    if (!core.isReleasable(text)) {
      announce('Type a worry first, then release it.');
      input.focus();
      return;
    }
    input.value = '';
    release(text);
  });

  window.addEventListener('resize', scheduleResize);
  window.addEventListener('orientationchange', scheduleResize);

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

  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js')
        .then(function (reg) {
          // Ask for an update check now instead of waiting for the
          // browser's throttled navigation check: CACHE_VERSION is a
          // content hash (scripts/stamp-sw.mjs), so a changed shell
          // installs promptly and serves on the next visit.
          if (reg && typeof reg.update === 'function') return reg.update();
        })
        .catch(function () { /* offline is a bonus, never a blocker */ });
    });
  }

  /* ---------- init ---------- */
  setSound(storageGet(SOUND_KEY) === '1', true);
  promptText.textContent = core.promptAt(promptIndex);
  renderStats();
  resize();
  rafId = requestAnimationFrame(frame);
  // Autofocus only with a fine pointer: on phones it would pop the
  // keyboard open and jump the layout on load.
  if (finePointer) input.focus();
})();
