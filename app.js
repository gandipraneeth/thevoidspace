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
    // A resize/rotation mid-dissolve invalidates particle origins; resample.
    if (particles.length && dissolveText) {
      particles = core.createParticles(sampleTextPoints(dissolveText), core.seedFromText(dissolveText));
      if (!particles.length) startBreathing();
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

  // Width available for the dissolving text: the card's text area, never
  // wider than the viewport on tiny screens.
  function stageWidth() {
    const rect0 = stageText.getBoundingClientRect();
    return Math.max(160, Math.min(560, Math.floor(rect0.width) || 280, viewW - 32));
  }

  // Fit a worry into the stage: shrink the font (below the old 16px floor
  // when needed) and wrap — breaking over-wide words — so every character
  // is drawn and dissolves. Nothing is clipped or silently dropped.
  function fitStageText(text, w) {
    const scratch = document.createElement('canvas').getContext('2d');
    return core.fitWorryText(text, function (s, size) {
      scratch.font = '700 ' + size + 'px sans-serif';
      return scratch.measureText(s).width;
    }, w - 24, { maxSize: 40, minSize: 9, maxLines: 8 });
  }

  function sampleTextPoints(text) {
    const off = document.createElement('canvas');
    const w = stageWidth();
    const fit = fitStageText(text, w);
    const size = fit.size;
    const lines = fit.lines;
    const lineH = size * 1.25;
    // The canvas grows with the line count so long worries fit in full.
    off.width = w;
    off.height = Math.max(120, Math.ceil(lines.length * lineH) + 24);
    const octx = off.getContext('2d');
    octx.fillStyle = '#fff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = '700 ' + size + 'px sans-serif';
    lines.forEach(function (l, i) {
      octx.fillText(l, w / 2, off.height / 2 + (i - (lines.length - 1) / 2) * lineH);
    });
    let data;
    try {
      data = octx.getImageData(0, 0, w, off.height).data;
    } catch (e) {
      return [];
    }
    // Center on the stage area (stable even when the text node is empty,
    // e.g. when resampling after a resize mid-dissolve).
    const rect = stageText.parentNode.getBoundingClientRect();
    const originX = rect.left + rect.width / 2 - w / 2;
    const originY = rect.top + rect.height / 2 - off.height / 2;
    const points = [];
    const step = 4;
    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < w; x += step) {
        if (data[(y * w + x) * 4 + 3] > 120) points.push({ x: originX + x, y: originY + y });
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
    stageText.textContent = '';
    stageText.style.fontSize = '';
    stageText.classList.remove('fading');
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

    // Size the on-screen text with the same fit used for the dissolve, so
    // long worries are fully visible before they break into particles.
    stageText.style.fontSize = fitStageText(text, stageWidth()).size + 'px';
    stageText.textContent = text;
    if (reducedMotion) {
      requestAnimationFrame(function () { stageText.classList.add('fading'); });
      setTimeout(startBreathing, 1100);
      return;
    }
    // Let the text paint, then sample it into particles.
    dissolveText = text;
    requestAnimationFrame(function () {
      const points = sampleTextPoints(text);
      stageText.textContent = '';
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
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline is a bonus, never a blocker */ });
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
