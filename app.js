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
    gain.connect(outputNode());
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.05);
  }

  function setSound(on, fromInit) {
    soundOn = on;
    soundToggle.setAttribute('aria-pressed', String(on));
    soundLabel.textContent = on ? 'Sound on' : 'Sound off';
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
  function captureBlurSnapshot() {
    try {
      const small = document.createElement('canvas');
      small.width = Math.max(24, Math.round(canvas.width / 14));
      small.height = Math.max(24, Math.round(canvas.height / 14));
      const sctx = small.getContext('2d');
      const snap = document.createElement('canvas');
      snap.width = canvas.width;
      snap.height = canvas.height;
      const bctx = snap.getContext('2d');
      if (!sctx || !bctx) return;
      sctx.imageSmoothingEnabled = true;
      bctx.imageSmoothingEnabled = true;
      for (let pass = 0; pass < 2; pass++) {
        sctx.clearRect(0, 0, small.width, small.height);
        sctx.drawImage(pass === 0 ? canvas : snap, 0, 0, small.width, small.height);
        bctx.clearRect(0, 0, snap.width, snap.height);
        // Slight overscan so edges don't darken from outside pixels.
        const mx = snap.width * 0.02;
        const my = snap.height * 0.02;
        bctx.drawImage(small, -mx, -my, snap.width + mx * 2, snap.height + my * 2);
      }
      // Dim it: the void recedes, the lungs own the focus.
      bctx.fillStyle = 'rgba(0,0,0,0.30)';
      bctx.fillRect(0, 0, snap.width, snap.height);
      blurSnapshot = snap;
    } catch (e) {
      blurSnapshot = null; // sharp scene still shows; lungs stay visible
    }
  }

  function frame(now) {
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
    rafId = requestAnimationFrame(frame);
  }

  /* ---------- breathing sequence ---------- */
  function startBreathing() {
    clearOrbit();
    clearStageText();
    // The worry has dissolved; drop every reference to its text.
    releaseText = '';
    stageText.style.visibility = 'hidden';
    breathWrap.hidden = false;
    // Focus: space, stars and black hole blur away (still visible);
    // only the hologram lungs and breathing text stay sharp. The
    // blur is baked into canvas pixels in frame() — CSS filter
    // blur on the canvas silently failed on a real phone.
    breathingActive = true;
    breathingStart = performance.now();
    blurSnapshot = null;
    document.body.classList.add('breathing-focus');
    announce('Now breathe with the lungs.');
    const total = core.totalBreathMs();
    const start = performance.now();
    let lastPhase = '';
    function step(now) {
      const elapsed = elapsedSince(start, now);
      const state = core.breathPhaseAt(elapsed);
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
        breathLungs.style.transform = 'scale(1)';
        breathLungs.style.setProperty('--lung-glow', '0.75');
      } else {
        const lungsScale = 1 + fullness * 0.22;
        breathLungs.style.transform = 'scale(' + lungsScale.toFixed(3) + ')';
        breathLungs.style.setProperty('--lung-glow',
          (0.65 + fullness * 0.35).toFixed(3));
      }
      if (state.phase !== lastPhase) {
        lastPhase = state.phase;
        breathLabel.textContent = state.phase;
        if (state.phase === 'Breathe in') { tone(330, 2.6, 0.30, 0); tone(660, 2.2, 0.13, 0); tone(990, 1.8, 0.045, 0); }
        if (state.phase === 'Breathe out') { tone(262, 2.6, 0.28, 0); tone(524, 2.2, 0.12, 0); tone(786, 1.8, 0.04, 0); }
      }
      breathCycle.textContent = state.done ? '' : 'Breath ' + state.cycle + ' of ' + core.BREATH_CYCLES;
      if (elapsed < total) requestAnimationFrame(step);
      else finishRelease();
    }
    requestAnimationFrame(step);
  }

  function finishRelease() {
    releaseText = '';
    breathWrap.hidden = true;
    breathingActive = false;
    blurSnapshot = null;
    document.body.classList.remove('breathing-focus');
    breathLungs.style.transform = '';
    breathLungs.style.removeProperty('--lung-glow');
    stageText.style.visibility = '';
    closingLine.textContent = core.closingAt(closingIndex);
    closingIndex = core.nextIndex(closingIndex, core.CLOSING_LINES.length);
    promptIndex = core.nextIndex(promptIndex, core.PROMPTS.length);
    promptText.textContent = core.promptAt(promptIndex);
    announce(closingLine.textContent);
    tone(523, 1.1, 0.22, 0);
    tone(659, 1.4, 0.15, 0.18);
    tone(1046, 0.9, 0.07, 0.18);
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
      setTimeout(startBreathing, 1100);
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
    if (!soundOn || !audioCtx || audioCtx.state !== 'running') return;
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
