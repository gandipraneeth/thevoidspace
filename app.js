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
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let promptIndex = 0;
  let closingIndex = 0;
  let busy = false;
  let soundOn = false;
  let audioCtx = null;
  let stars = [];
  let particles = [];
  let dissolveStart = 0;
  let dissolveMs = 0;
  let rafId = null;

  function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      return core.statsForDate(raw ? JSON.parse(raw) : null, todayKey());
    } catch (e) {
      return core.emptyStats();
    }
  }

  function saveStats(stats) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) { /* private mode */ }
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
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function tone(freq, durationSec, gainValue, delaySec) {
    if (!soundOn || !audioCtx) return;
    const t0 = audioCtx.currentTime + (delaySec || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(gainValue, t0 + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.05);
  }

  function setSound(on) {
    soundOn = on;
    soundToggle.setAttribute('aria-pressed', String(on));
    soundIcon.textContent = on ? '🔊' : '🔇';
    soundLabel.textContent = on ? 'Sound on' : 'Sound off';
    try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (on) { ensureAudio(); tone(392, 0.7, 0.05, 0); }
  }

  soundToggle.addEventListener('click', function () { setSound(!soundOn); });

  /* ---------- canvas: stars + dissolve particles ---------- */
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedStars();
  }

  function seedStars() {
    const rand = core.mulberry32(20261218);
    const count = Math.round(Math.min(190, Math.max(70, (window.innerWidth * window.innerHeight) / 14000)));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand() * window.innerWidth,
        y: rand() * window.innerHeight,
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

  function sampleTextPoints(text) {
    const off = document.createElement('canvas');
    const w = Math.min(560, Math.max(280, window.innerWidth - 80));
    off.width = w; off.height = 170;
    const octx = off.getContext('2d');
    octx.fillStyle = '#fff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    let size = 40;
    octx.font = '700 ' + size + 'px sans-serif';
    while (octx.measureText(text).width > w - 24 && size > 16) {
      size -= 2;
      octx.font = '700 ' + size + 'px sans-serif';
    }
    // Simple word wrap into up to 3 lines.
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const trial = line ? line + ' ' + word : word;
      if (octx.measureText(trial).width > w - 24 && line) { lines.push(line); line = word; }
      else line = trial;
    }
    if (line) lines.push(line);
    const shown = lines.slice(0, 3);
    const lineH = size * 1.25;
    shown.forEach(function (l, i) {
      octx.fillText(l, w / 2, off.height / 2 + (i - (shown.length - 1) / 2) * lineH);
    });
    const data = octx.getImageData(0, 0, w, off.height).data;
    const rect = stageText.getBoundingClientRect();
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
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    drawStars(now);
    if (particles.length) {
      const t = Math.min(1, (now - dissolveStart) / dissolveMs);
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
    stageText.classList.remove('fading');
    breathWrap.hidden = false;
    announce('Now breathe with the circle.');
    const total = core.totalBreathMs();
    const start = performance.now();
    let lastPhase = '';
    function step(now) {
      const elapsed = now - start;
      const state = core.breathPhaseAt(elapsed);
      breathCircle.style.transform = 'scale(' + state.scale.toFixed(3) + ')';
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
    input.focus();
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
    announce('Releasing: ' + text);

    stageText.textContent = text;
    if (reducedMotion) {
      requestAnimationFrame(function () { stageText.classList.add('fading'); });
      setTimeout(startBreathing, 1100);
      return;
    }
    // Let the text paint, then sample it into particles.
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

  window.addEventListener('resize', resize);

  /* ---------- PWA: install prompt + offline ---------- */
  const installBtn = document.getElementById('installBtn');
  let deferredInstall = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    if (installBtn) installBtn.hidden = false;
  });

  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      deferredInstall.userChoice.then(function () {
        deferredInstall = null;
        installBtn.hidden = true;
      }).catch(function () { /* dismissed */ });
    });
  }

  window.addEventListener('appinstalled', function () {
    deferredInstall = null;
    if (installBtn) installBtn.hidden = true;
  });

  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline is a bonus, never a blocker */ });
    });
  }

  /* ---------- init ---------- */
  try { setSound(localStorage.getItem(SOUND_KEY) === '1'); } catch (e) { setSound(false); }
  promptText.textContent = core.promptAt(promptIndex);
  renderStats();
  resize();
  rafId = requestAnimationFrame(frame);
  input.focus();
})();
