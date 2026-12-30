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
  let currentLinePick = null; // reveal-lines plugin pick {line, style}
  let readyGeneration = 0;
  const closingLine = document.getElementById('closingLine');
  const status = document.getElementById('status');
  const releaseCount = document.getElementById('releaseCount');
  const todayCount = document.getElementById('todayCount');
  const releaseMessage = document.getElementById('releaseMessage');
  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  const soundOnBtn = document.getElementById('soundOnBtn');
  const soundOffBtn = document.getElementById('soundOffBtn');
  const statsBox = document.getElementById('statsBox');
  const skipBtn = document.getElementById('skipBtn');
  const ritualProgress = document.getElementById('ritualProgress');
  const ritualProgressFill = document.getElementById('ritualProgressFill');
  const finaleActions = document.getElementById('finaleActions');
  const finaleDone = document.getElementById('finaleDone');
  const finaleAgain = document.getElementById('finaleAgain');
  const finaleOther = document.getElementById('finaleOther');
  const guidanceLine = document.getElementById('guidanceLine');
  const signatureStar = document.getElementById('signatureStar');
  const signatureBloom = document.getElementById('signatureBloom');
  const milestoneLine = document.getElementById('milestoneLine');
  // Gentle skip + progress (better-update, 2026-12-29): a small muted
  // Skip appears during the long animation/breathing; the finale now
  // holds until Done/Again/Other instead of auto-returning.
  let ritualPhase = null; // 'animation' | 'breathing' | null
  let phaseStart = 0;
  let phaseDuration = 0;
  let progressTimer = 0;
  let finaleManifest = false;
  let validationShown = false;
  // v4: native shell detection up front (perf caps + layout guards
  // key off it; the PWA section below reuses this same flag).
  const isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform
    && window.Capacitor.isNativePlatform());
  let skipReadyTimer = 0;
  let finaleReadyTimer = 0;
  // v5 motion polish helpers (60fps.design free-pattern study):
  // WAAPI transform/opacity only, always reduced-motion aware.
  let pendingCounterPulse = false;
  function motionPulse(el, scale) {
    if (!el || reducedMotion || typeof el.animate !== 'function') return;
    el.animate([
      { transform: 'scale(1)', opacity: 0.55 },
      { offset: 0.45, transform: 'scale(' + (scale || 1.14) + ')', opacity: 1 },
      { transform: 'scale(1)', opacity: 1 },
    ], { duration: 520, easing: 'cubic-bezier(0.34,1.35,0.64,1)' });
  }
  function motionFadeIn(el, ms, delayMs) {
    if (!el || reducedMotion || typeof el.animate !== 'function') return;
    el.animate([
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: ms || 450, delay: delayMs || 0,
      easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'backwards' });
  }

  const STATS_KEY = 'voidspace.stats.v1';
  const SOUND_KEY = 'voidspace.sound.v1';
  const JOURNEY_KEY = 'voidspace.journey.v1';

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
  // v21 journey: permanent stars (positions only, never words),
  // random constellation lines redrawn each moment, guidance flag.
  let journey = { guidanceSeen: false, stars: [], pattern: [] };
  let journeyPrevPattern = [];
  let journeyPatternBorn = 0;
  let livingConstellation = null; // v22 continuous star-to-star sequence
  let holeGlide = null; // v22 smooth Void position glide home<->mode
  let pendingSignature = null;
  let signatureTimers = [];
  let breathSkyLevel = 0;
  let soundWarmth = 0;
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
  let choiceBlurFadeInStart = 0; // v13 back-to-choices blur fade-in
  const CHOICE_BLUR_FADE_MS = 900; // v14 Trial 1: synced with 900ms border
  let choiceBlurCache = null; // v8: reuse, recapture froze/jumped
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
  let snapshotDrawn = null; // v4: static blur snapshot already blitted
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
    stopStarWriting(); stopSignatureStar();
    if (revealFinale) { revealFinale.hidden = true; revealFinale.classList.remove('playing'); }
    if (choiceFrame) choiceFrame.hidden = true;
    if (choiceWord) choiceWord.hidden = true;
    hideSkip();
    if (finaleReadyTimer) { clearTimeout(finaleReadyTimer); finaleReadyTimer = 0; }
    if (finaleActions) { finaleActions.hidden = true; finaleActions.classList.remove('ready'); }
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
    if (statsBox) statsBox.setAttribute('aria-label', 'Your releases');
    const s = loadStats();
    releaseCount.textContent = core.formatCount(s.total);
    todayCount.textContent = core.formatCount(s.today);
    releaseMessage.textContent = s.total > 0 ? core.releaseMessage(s.total) : 'Nothing released yet. The void is patient.';
  }

  
  function randomJourneyPosition(rand) {
    rand = rand || Math.random;
    for (let tries = 0; tries < 80; tries++) {
      const x = 0.06 + rand() * 0.88;
      const y = 0.09 + rand() * 0.79;
      const dx = x - 0.5, dy = y - 0.42;
      if (Math.hypot(dx, dy * 1.25) < 0.20) continue; // hole stays dominant
      if (y < 0.20 && x > 0.22 && x < 0.78) continue; // headline zone
      if (y > 0.62 && y < 0.86 && x > 0.18 && x < 0.82 && tries < 55) continue; // choices
      let clear = true;
      for (const st of journey.stars) {
        if (Math.hypot(st.x - x, st.y - y) < 0.045) { clear = false; break; }
      }
      if (clear) return { x: x, y: y };
    }
    return { x: 0.08 + rand() * 0.84, y: 0.12 + rand() * 0.7 };
  }
  function newLivingConstellation(now) {
    // v22: one living sequence, 9-10 distinct stars, random
    // every cycle. Journey stars first; ambient bright stars
    // complete the sequence for new users. Nodes are normalized
    // positions only (never words), rebuilt fresh each cycle.
    const pool = journey.stars.map(function (st) { return { x: st.x, y: st.y, journey: true }; });
    if (stars && viewW && viewH) {
      for (const st of stars) {
        if (st.bright) pool.push({ x: st.x / viewW, y: st.y / viewH, journey: false });
      }
    }
    if (pool.length < 2) { livingConstellation = null; return; }
    const count = Math.min(pool.length, Math.random() < 0.5 ? 9 : 10);
    const used = new Set();
    const nodes = [];
    let cur = Math.floor(Math.random() * pool.length);
    for (let i = 0; i < count; i++) {
      used.add(cur); nodes.push(pool[cur]);
      if (i === count - 1) break;
      let best = -1, bestScore = 1e9;
      for (let j = 0; j < pool.length; j++) {
        if (used.has(j)) continue;
        const d = Math.hypot(pool[cur].x - pool[j].x,
          (pool[cur].y - pool[j].y) * 1.15);
        if (d < 0.035) continue; // no cramped hops
        // Prefer nearer stars, strongly randomized: a new
        // wandering path every cycle, never a fixed shape.
        const score = d * (0.25 + Math.random() * 1.35);
        if (score < bestScore) { bestScore = score; best = j; }
      }
      if (best < 0) break;
      cur = best;
    }
    livingConstellation = {
      nodes: nodes, born: now || performance.now(),
      segMs: 620, holdMs: 1500, fadeMs: 750,
    };
  }
  function regenerateConstellation() {
    journeyPrevPattern = journey.pattern || [];
    journeyPatternBorn = performance.now();
    newLivingConstellation(journeyPatternBorn);
    const n = journey.stars.length;
    const lines = [];
    if (n >= 2) {
      const seen = new Set();
      const target = Math.min(90, Math.max(1, n - 1));
      for (let k = 0; k < target * 4 && lines.length < target; k++) {
        const a = Math.floor(Math.random() * n);
        // Prefer a near neighbour, chosen randomly: pattern is
        // chance every time, never a fixed constellation shape.
        let best = -1, bestScore = 1e9;
        for (let j = 0; j < n; j++) {
          if (j === a) continue;
          const d = Math.hypot(journey.stars[a].x - journey.stars[j].x,
            journey.stars[a].y - journey.stars[j].y);
          const score = d * (0.35 + Math.random());
          if (score < bestScore) { bestScore = score; best = j; }
        }
        if (best < 0) continue;
        const key = Math.min(a, best) + ':' + Math.max(a, best);
        if (seen.has(key)) continue;
        seen.add(key); lines.push([a, best]);
      }
    }
    journey.pattern = lines;
  }
  function saveJourney() { storageSet(JOURNEY_KEY, JSON.stringify(journey)); }
  function loadJourney() {
    try {
      const raw = storageGet(JOURNEY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.stars)) {
          journey = {
            guidanceSeen: !!parsed.guidanceSeen,
            stars: parsed.stars.filter(function (st) {
              return st && isFinite(st.x) && isFinite(st.y);
            }).slice(-120),
            pattern: Array.isArray(parsed.pattern) ? parsed.pattern : [],
          };
          return;
        }
      }
    } catch (e) { /* fresh sky */ }
    // Seed from existing counters so returning users keep their sky.
    const rel = loadStats().total;
    let man = 0;
    try {
      const rawM = storageGet('voidspace.manifest.stats.v1');
      man = core.statsForDate(rawM ? JSON.parse(rawM) : null, todayKey()).total;
    } catch (e) { man = 0; }
    const rand = core.mulberry32(20261229);
    const total = Math.min(120, rel + man);
    for (let i = 0; i < total; i++) {
      const pos = randomJourneyPosition(rand);
      journey.stars.push({ x: pos.x, y: pos.y,
        mode: i < rel ? 'release' : 'manifest', seed: rand() * 6.28 });
    }
    journey.guidanceSeen = total > 0;
    regenerateConstellation();
    saveJourney();
  }
  function addJourneyMoment(manifest) {
    const pos = randomJourneyPosition(Math.random); // random destination, every time
    const star = { x: pos.x, y: pos.y,
      mode: manifest ? 'manifest' : 'release', seed: Math.random() * 6.28 };
    journey.stars.push(star);
    if (journey.stars.length > 120) journey.stars = journey.stars.slice(-120);
    regenerateConstellation(); // random lines, no fixed pattern
    saveJourney();
    pendingSignature = star;
    return star;
  }
  function drawJourney(now) {
    // v22 living constellation: everywhere the sky is visible,
    // a line draws star -> star through 9-10 random stars at a
    // medium pace, holds, fades, then a NEW random sequence
    // begins. Continuous process, never a static zigzag.
    if (!livingConstellation) newLivingConstellation(now);
    if (livingConstellation && livingConstellation.nodes.length >= 2) {
      const lc = livingConstellation;
      const segs = lc.nodes.length - 1;
      const segMs = frameEmaMs > 26 ? lc.segMs * 1.5 : lc.segMs;
      const drawMs = segs * segMs;
      const totalMs = drawMs + lc.holdMs + lc.fadeMs;
      let age = now - lc.born;
      if (age >= totalMs) { newLivingConstellation(now); }
      else {
        let alpha = 1;
        if (age > drawMs + lc.holdMs) {
          alpha = Math.max(0, 1 - (age - drawMs - lc.holdMs) / lc.fadeMs);
        }
        const progress = reducedMotion ? segs
          : Math.min(segs, age / segMs);
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        // Soft under-glow pass, then fine bright core. Max 9
        // segments: trivial cost, iPhone 11 safe.
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass === 0
            ? 'rgba(232,184,119,' + (0.10 * alpha).toFixed(3) + ')'
            : 'rgba(243,217,164,' + (0.34 * alpha).toFixed(3) + ')';
          ctx.lineWidth = pass === 0 ? 3.2 : 1.15;
          ctx.beginPath();
          for (let i = 0; i < segs; i++) {
            if (progress <= i) break;
            const a = lc.nodes[i], b = lc.nodes[i + 1];
            const t = Math.min(1, progress - i);
            const e = t * t * (3 - 2 * t); // smooth arrival
            ctx.moveTo(a.x * viewW, a.y * viewH);
            ctx.lineTo((a.x + (b.x - a.x) * e) * viewW,
              (a.y + (b.y - a.y) * e) * viewH);
          }
          ctx.stroke();
        }
        // Travelling head of light while drawing.
        if (!reducedMotion && progress < segs && alpha > 0.02) {
          const i = Math.floor(progress);
          const a = lc.nodes[i], b = lc.nodes[i + 1];
          const t = progress - i, e = t * t * (3 - 2 * t);
          const hx = (a.x + (b.x - a.x) * e) * viewW;
          const hy = (a.y + (b.y - a.y) * e) * viewH;
          ctx.globalAlpha = 0.28 * alpha; ctx.fillStyle = '#e8b877';
          ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 0.95 * alpha; ctx.fillStyle = '#fff6df';
          ctx.beginPath(); ctx.arc(hx, hy, 1.9, 0, Math.PI * 2); ctx.fill();
        }
        // Sequence stars gently brighten as the line reaches them.
        for (let i = 0; i < lc.nodes.length; i++) {
          const reached = reducedMotion || progress >= i;
          if (!reached) continue;
          const n = lc.nodes[i];
          ctx.globalAlpha = (n.journey ? 0.95 : 0.75) * alpha;
          ctx.fillStyle = '#fff3d6';
          ctx.beginPath();
          ctx.arc(n.x * viewW, n.y * viewH, n.journey ? 2.2 : 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    for (const st of journey.stars) {
      const tw = reducedMotion ? 0.85
        : 0.62 + 0.38 * Math.sin(st.seed + now * 0.0016);
      const gold = st.mode === 'manifest';
      const x = st.x * viewW, y = st.y * viewH;
      ctx.save();
      ctx.globalAlpha = (gold ? 0.34 : 0.22) * tw;
      ctx.fillStyle = gold ? '#e8b877' : '#dfe6ee';
      ctx.beginPath(); ctx.arc(x, y, gold ? 6.5 : 5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = Math.min(1, (gold ? 1 : 0.82) * tw + 0.18);
      ctx.fillStyle = gold ? '#fff3d6' : '#f4f7fa';
      ctx.beginPath(); ctx.arc(x, y, gold ? 2.1 : 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function showGuidance() {
    if (!guidanceLine || journey.guidanceSeen) return;
    if (loadStats().total > 0) { journey.guidanceSeen = true; saveJourney(); return; }
    const delay = document.documentElement.classList.contains('opening') && !reducedMotion ? 4400 : 650;
    setTimeout(function () {
      if (journey.guidanceSeen || busy
          || !document.body.classList.contains('choosing')) return;
      guidanceLine.hidden = false;
      guidanceLine.classList.add('guidance-show');
      journey.guidanceSeen = true; saveJourney();
      setTimeout(function () {
        guidanceLine.classList.add('guidance-hide');
        setTimeout(function () { guidanceLine.hidden = true; }, 900);
      }, 3400);
    }, delay);
  }
  if (guidanceLine) guidanceLine.addEventListener('pointerdown', function () {
    guidanceLine.classList.add('guidance-hide');
    setTimeout(function () { guidanceLine.hidden = true; }, 500);
  });
  function stopSignatureStar() {
    signatureTimers.forEach(clearTimeout); signatureTimers = [];
    [signatureStar, signatureBloom].forEach(function (el) {
      if (!el) return;
      if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
      el.hidden = true;
    });
    if (milestoneLine) milestoneLine.hidden = true;
    if (revealFinale) revealFinale.classList.remove('signature-leaving');
  }
  function startSignatureStar(manifest, generation) {
    if (!signatureStar || !signatureBloom) return;
    stopSignatureStar();
    const star = pendingSignature || journey.stars[journey.stars.length - 1];
    if (!star) return;
    const morph = document.getElementById('successMorph');
    const rect = morph ? morph.getBoundingClientRect()
      : { left: viewW / 2 - 60, top: viewH / 2 - 60, width: 120, height: 120 };
    const sx = rect.left + rect.width / 2, sy = rect.top + rect.height / 2;
    const tx = star.x * (viewW || window.innerWidth);
    const ty = star.y * (viewH || window.innerHeight);
    const isSeventh = journey.stars.length === 7;
    const land = function () {
      if (generation !== sequenceGeneration || document.hidden) return;
      signatureBloom.hidden = false;
      signatureBloom.style.left = tx + 'px';
      signatureBloom.style.top = ty + 'px';
      if (!reducedMotion && signatureBloom.animate) {
        signatureBloom.animate([
          { transform: 'translate(-50%,-50%) scale(0.25)', opacity: 0.9 },
          { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 },
        ], { duration: 950, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'forwards' });
      }
      if (manifest) {
        // v24: soft rising sparkle tail as the star lands.
        tone(1046, 1.25, 0.075, 0);
        tone(1318, 1.15, 0.055, 0.16);
        tone(1568, 1.35, 0.040, 0.34);
        tone(2093, 1.10, 0.018, 0.55);
      } else {
        tone(784, 1.15, 0.13, 0);
        tone(1046, 0.9, 0.05, 0.08);
      }
      if (window.VoidNative && window.VoidNative.starLanding) window.VoidNative.starLanding();
      if (isSeventh && milestoneLine) {
        milestoneLine.hidden = false;
        milestoneLine.classList.add('milestone-show');
      }
      // Release fades peacefully; Manifest stays shining.
      if (!manifest && signatureStar.animate && !reducedMotion) {
        signatureStar.animate([
          { opacity: 1 }, { opacity: 0.28 },
        ], { duration: 1600, delay: 350, easing: 'ease-out', fill: 'forwards' });
      }
    };
    signatureStar.hidden = false;
    signatureStar.style.left = sx + 'px';
    signatureStar.style.top = sy + 'px';
    signatureStar.classList.toggle('signature-release', !manifest);
    if (reducedMotion || !signatureStar.animate) {
      signatureStar.style.left = tx + 'px';
      signatureStar.style.top = ty + 'px';
      signatureTimers.push(setTimeout(land, 350));
      return;
    }
    // Check has drawn (~1.85s); morph melts as star is born.
    signatureTimers.push(setTimeout(function () {
      if (generation !== sequenceGeneration) return;
      if (revealFinale) revealFinale.classList.add('signature-leaving');
      if (manifest) singingBowl(330, 0, 0.72);
      else { tone(523, 1.5, 0.10, 0); tone(784, 1.3, 0.06, 0.35); }
      const mx = (sx + tx) / 2, my = Math.min(sy, ty) - Math.max(60, Math.abs(tx - sx) * 0.22);
      const anim = signatureStar.animate([
        { transform: 'translate(-50%,-50%) scale(0.45)', opacity: 0 },
        { offset: 0.16, transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1 },
        { offset: 0.58, left: mx + 'px', top: my + 'px',
          transform: 'translate(-50%,-50%) scale(0.92)', opacity: 1 },
        { left: tx + 'px', top: ty + 'px',
          transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      ], { duration: 1250, easing: 'cubic-bezier(0.32,0.72,0.24,1)', fill: 'forwards' });
      if (anim && anim.finished && anim.finished.then) {
        anim.finished.then(land).catch(function () {});
      } else signatureTimers.push(setTimeout(land, 1250));
    }, 1900));
  }

  function announce(msg) { status.textContent = msg; }

  function setModeHint(manifest) {
    const hint = document.getElementById('inputHint');
    if (!hint) return;
    hint.classList.remove('validation');
    validationShown = false;
    hint.innerHTML = manifest
      ? (finePointer
        ? 'Press <kbd>Enter</kbd> and watch your wish rise '
          + 'into the stars. It is never sent anywhere.'
        : 'Tap <strong>Send it</strong> and watch your wish rise '
          + 'into the stars. It is never sent anywhere.')
      : (finePointer
        ? 'Press <kbd>Enter</kbd> and watch the black hole '
          + 'take it. It is never sent anywhere.'
        : 'Tap <strong>Release it</strong> and watch the black hole '
          + 'take it. It is never sent anywhere.');
  }

  function showSkip(phase, durationMs) {
    if (skipFadeTimer) { clearTimeout(skipFadeTimer); skipFadeTimer = 0; }
    if (skipBtn) {
      skipBtn.style.pointerEvents = '';
      if (skipBtn.getAnimations) {
        skipBtn.getAnimations().forEach(function (a) { a.cancel(); });
      }
    }
    ritualPhase = phase;
    phaseStart = performance.now();
    phaseDuration = durationMs;
    // v4: ritual focus — form/hint/mode/stats/message step aside
    // (layout kept) so the animation owns the screen and Skip can
    // never sit over text; also kills stray-tap navigation.
    document.body.classList.add('ritual-active');
    if (skipBtn) {
      skipBtn.hidden = false;
      // Invisible controls must not catch taps: pointer-events stay
      // off until the pill has actually faded in (CSS .ready).
      skipBtn.classList.remove('ready');
      if (skipReadyTimer) clearTimeout(skipReadyTimer);
      skipReadyTimer = setTimeout(function () {
        if (ritualPhase && skipBtn) skipBtn.classList.add('ready');
      }, reducedMotion ? 60 : 1500);
    }
    if (ritualProgress) ritualProgress.hidden = false;
    if (ritualProgressFill) ritualProgressFill.style.transform = 'scaleX(0)';
    if (progressTimer) clearInterval(progressTimer);
    progressTimer = setInterval(function () {
      if (!ritualPhase || !phaseDuration) return;
      const p = Math.min(1, elapsedSince(phaseStart, performance.now()) / phaseDuration);
      if (ritualProgressFill) {
        ritualProgressFill.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      }
    }, 250);
  }

  let skipFadeTimer = 0;
  function hideSkip(fade) {
    ritualPhase = null;
    document.body.classList.remove('ritual-active');
    if (skipReadyTimer) { clearTimeout(skipReadyTimer); skipReadyTimer = 0; }
    if (progressTimer) { clearInterval(progressTimer); progressTimer = 0; }
    if (skipBtn) {
      skipBtn.classList.remove('ready');
      // v13: Skip fades/rises out (Skip->Ready, breathing->finale)
      // instead of vanishing; pointer-events die immediately.
      if (fade && !reducedMotion && !skipBtn.hidden
          && typeof skipBtn.animate === 'function') {
        skipBtn.style.pointerEvents = 'none';
        skipBtn.animate([
          { opacity: 0.85, transform: 'translate(-50%, 0) scale(1)' },
          { opacity: 0, transform: 'translate(-50%, 8px) scale(0.96)' },
        ], { duration: 300, easing: 'cubic-bezier(0.65,0,0.35,1)',
             fill: 'forwards' });
        if (skipFadeTimer) clearTimeout(skipFadeTimer);
        skipFadeTimer = setTimeout(function () {
          skipFadeTimer = 0;
          if (!ritualPhase && skipBtn) {
            skipBtn.hidden = true;
            skipBtn.style.pointerEvents = '';
            skipBtn.getAnimations().forEach(function (a) { a.cancel(); });
          }
        }, 310);
      } else {
        skipBtn.hidden = true;
        skipBtn.style.pointerEvents = '';
      }
    }
    if (ritualProgress) ritualProgress.hidden = true;
  }

  function skipRitual() {
    if (!ritualPhase || document.hidden) return;
    const phase = ritualPhase;
    hideSkip(true);
    // Invalidate pending timers/rAF steps for the skipped phase
    // (reduced-motion timeout, breathing step) so nothing fires late.
    sequenceGeneration += 1;
    stopAllSound();
    restoreSound();
    if (phase === 'breathing') {
      startRevealFinale(manifestMode);
      return;
    }
    spinning = false;
    crushStart = 0;
    darkStart = 0;
    blastActive = false;
    blastParticles = [];
    crushGlyphs = [];
    orbitLetters = [];
    clearOrbit();
    if (typeof manifestSending !== 'undefined') manifestSending = false;
    if (manifestMode) startManifestBreathing();
    else startBreathing();
  }
  if (skipBtn) skipBtn.addEventListener('click', skipRitual);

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
        if (audioCtx) audioCtx.onstatechange = function () {
          // v20: iOS interrupts audio (calls, route/silent changes).
          // Recover on next gesture/phase; never leave gain at 0.
          if (soundOn && !document.hidden && audioCtx.state !== 'running') {
            const p = audioCtx.resume();
            if (p && p.catch) p.catch(function () {});
          }
          if (soundOn && masterOut && audioCtx.state === 'running') {
            try { masterOut.gain.setTargetAtTime(MASTER_GAIN, audioCtx.currentTime, 0.03); } catch(e) {}
          }
        };
      }
    }
    if (audioCtx && audioCtx.state !== 'running' && audioCtx.state !== 'closed') {
      const p = audioCtx.resume();
      if (p && typeof p.catch === 'function') p.catch(function () { /* needs a user gesture */ });
    }
    if (soundOn && audioCtx && masterOut) {
      try { masterOut.gain.setTargetAtTime(MASTER_GAIN, audioCtx.currentTime, 0.03); } catch(e) {}
    }
  }
  // Any real gesture re-unlocks audio when Sound is On (v20:
  // sometimes silent even On). No tone here, so no double sound.
  document.addEventListener('pointerdown', function () {
    if (soundOn) ensureAudio();
  }, true);
  document.addEventListener('touchend', function () {
    if (soundOn) ensureAudio();
  }, true);

  function tone(freq, durationSec, gainValue, delaySec) {
    if (!soundOn || document.hidden) return;
    if (!audioCtx) ensureAudio();
    if (!audioCtx) return;
    if (masterOut) { try { masterOut.gain.setTargetAtTime(MASTER_GAIN, audioCtx.currentTime, 0.02); } catch(e) {} }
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

  // v24 Manifest identity: generated singing bowl (no audio
  // file). Inharmonic partials + a barely detuned fundamental
  // give the slow beating/shimmer of a real bowl; long decay
  // carries peace, not excitement. Release never calls this.
  function singingBowl(base, delaySec, strength) {
    const g = strength || 1;
    const d = delaySec || 0;
    tone(base, 6.8, 0.20 * g, d);
    tone(base * 1.004, 6.2, 0.13 * g, d);
    tone(base * 2.74, 4.6, 0.055 * g, d + 0.02);
    tone(base * 5.43, 2.8, 0.020 * g, d + 0.04);
    tone(base * 8.21, 1.6, 0.007 * g, d + 0.06);
  }

  function setSound(on, fromInit) {
    const changed = soundOn !== on;
    soundOn = on;
    soundWarmth = on ? 1 : 0;
    document.body.classList.toggle('sound-on', on);
    // v8 segmented toggle: On left / Off right, glider + fill
    // show state (never a label that flips meaning).
    if (soundToggle) soundToggle.classList.toggle('is-on', on);
    if (soundOnBtn) {
      soundOnBtn.setAttribute('aria-checked', String(on));
      soundOnBtn.tabIndex = on ? 0 : -1;
    }
    if (soundOffBtn) {
      soundOffBtn.setAttribute('aria-checked', String(!on));
      soundOffBtn.tabIndex = on ? -1 : 0;
    }
    if (!fromInit && changed) {
      motionPulse(soundIcon, 1.18);
      // Exactly one selection haptic per real change (native.js).
      if (window.VoidNative && window.VoidNative.soundSelection) {
        window.VoidNative.soundSelection();
      }
    }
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

  // v4: first tap must work. Warm/create the AudioContext inside
  // the pointerdown gesture itself, so the click that follows only
  // flips state + schedules the preview on a running context.
  if (soundToggle) {
    soundToggle.addEventListener('pointerdown', function () {
      // v22: whole pill toggles. Warm audio when this tap will
      // turn sound ON (currently off, wherever tapped).
      if (!soundOn) ensureAudio();
    });
    // v22 owner rule: tap ANYWHERE on the pill (icon, Sound,
    // On, Off, glider) flips to the opposite state. Tap On
    // while on -> off. Tap Off while off -> on. One handler
    // on the pill; segment buttons bubble here exactly once.
    soundToggle.addEventListener('click', function () {
      setSound(!soundOn);
    });
  }
  if (soundToggle) soundToggle.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const on = e.key === 'ArrowLeft';
    if (on !== soundOn) setSound(on);
    const target = on ? soundOnBtn : soundOffBtn;
    if (target) target.focus();
  });

  /* ---------- canvas: stars + dissolve particles ---------- */
  function resize(force) {
    // Use the canvas CSS box (not innerWidth, which includes the desktop
    // scrollbar) so drawing coordinates match what is on screen.
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (!w || !h) return;
    if (!force && w === viewW && h === viewH && canvas.width) return;
    viewW = w;
    viewH = h;
    // v4 perf: cap backing-store resolution. The scene is soft
    // glow/disc art; 1.5x on native (~44% fewer pixels than 2x)
    // is visually identical and far kinder to WKWebView.
    const dpr = Math.min(isNativeApp ? 1.5 : 2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    blurSnapshot = null; // geometry changed; recapture next frame
    choiceBlurSnapshot = null;
    choiceBlurCache = null;
    choiceBlurFadeInStart = 0;
    snapshotDrawn = null;
    if (typeof refreshHoleCache === 'function') refreshHoleCache();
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
    const count = Math.round(Math.min(280, Math.max(110, (viewW * viewH) / 8500)));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand() * viewW,
        y: rand() * viewH,
        r: 0.5 + rand() * 1.7,
        phase: rand() * Math.PI * 2,
        speed: 0.4 + rand() * 1.6,
        bright: rand() < 0.18,
      });
    }
  }

  function drawStars(now) {
    // v24 depth: stars dim as they approach the horizon, as if
    // their light is being pulled in. One cached center + a
    // squared-distance check per star; no blur, iPhone 11 safe.
    const hc = (typeof holeCenter === 'function' && viewW && viewH)
      ? holeCenter() : null;
    // v9: alive sky — more, brighter stars, each twinkling on its
    // own random phase/speed (never all at once); ~14% are bright
    // shining stars with a soft halo that blooms at twinkle peak.
    for (const s of stars) {
      const tw = reducedMotion ? 0.8
        : 0.5 + 0.5 * Math.sin(s.phase + now * 0.001 * s.speed);
      const pop = tw * tw; // sharper random blink, calm base
      ctx.fillStyle = s.bright ? '#fff3d6' : '#f0f0f0';
      let horizonDim = 1;
      if (hc) {
        const dx = s.x - hc.x, dy = (s.y - hc.y) * 1.35;
        const d2 = dx * dx + dy * dy;
        const near = hc.r * 1.55, far = hc.r * 2.65;
        if (d2 < far * far) {
          const q = Math.max(0, (Math.sqrt(d2) - near) / (far - near));
          horizonDim = 0.18 + 0.82 * q * q;
        }
      }
      ctx.globalAlpha = Math.min(1, ((s.bright ? 0.46 : 0.26) + 0.66 * pop) * (0.92 + soundWarmth * 0.10 + breathSkyLevel * 0.16) * horizonDim);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (s.bright ? 1.10 + 0.12 * pop : 1.08), 0, Math.PI * 2); // v21 brighter, still elegant
      ctx.fill();
      if (s.bright && pop > 0.84 && !reducedMotion) { // v17 rarer halo
        ctx.globalAlpha = (pop - 0.84) * 0.55 * horizonDim;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Measure text exactly as the stage text renders it: same computed
  // font family and weight, so canvas fitting/sampling and DOM layout
  // agree on every line width.
  let measureCtx = null;
  let stageFont = null;
  // v4 perf: text measurement cache — orbit rebuilds per keystroke
  // re-measured every character; widths are pure functions of
  // (font, size, string), so cache them (bounded, cleared if huge).
  const measureCache = new Map();
  function cachedMeasure(kind, s, size, font) {
    const key = kind + '|' + size + '|' + s;
    let w = measureCache.get(key);
    if (w === undefined) {
      if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
      measureCtx.font = font;
      w = measureCtx.measureText(s).width;
      if (measureCache.size > 4000) measureCache.clear();
      measureCache.set(key, w);
    }
    return w;
  }
  function measureStageText(s, size) {
    if (!stageFont) {
      const cs = window.getComputedStyle(stageText);
      stageFont = { weight: cs.fontWeight || '600', family: cs.fontFamily || 'sans-serif' };
    }
    return cachedMeasure('stage', s, size,
      stageFont.weight + ' ' + size + 'px ' + stageFont.family);
  }

  // The revolving words are set in Calibri where available, with
  // Carlito (metric-compatible) and system fallbacks — no font files
  // are embedded or downloaded. Measurement and drawing share this
  // stack so letter spacing and gold-line gaps stay exact.
  const ORBIT_FONT_FAMILY = "Calibri, Carlito, 'Segoe UI', system-ui, sans-serif";
  const ORBIT_FONT_WEIGHT = '600';
  const orbitBaseCache = new Map();
  function measureOrbitText(s, size) {
    // v20 emoji latency: never measure a whole emoji string per
    // keystroke. Measure each grapheme once at 18px, cache it,
    // scale linearly. Letters/emoji/ZWJ families stay one unit.
    let total = 0;
    for (const g of core.graphemes(s)) {
      let w = orbitBaseCache.get(g);
      if (w === undefined) {
        if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
        measureCtx.font = ORBIT_FONT_WEIGHT + ' 18px ' + ORBIT_FONT_FAMILY;
        w = measureCtx.measureText(g).width;
        if (!(w > 0)) w = 18;
        if (orbitBaseCache.size > 1200) orbitBaseCache.clear();
        orbitBaseCache.set(g, w);
      }
      total += w;
    }
    return total * size / 18;
  }
  // v20 glyph sprites: color-emoji fillText every frame is the
  // WKWebView hot spot. Rasterize each glyph+size once, blit it.
  const glyphSprites = new Map();
  function glyphSprite(ch, size) {
    const px = Math.max(4, Math.round(size * 2) / 2);
    const key = px + '|' + ch;
    let sp = glyphSprites.get(key);
    if (sp) return sp;
    const pad = Math.ceil(px * 0.65);
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(px * 2.2) + pad * 2;
    cv.height = Math.ceil(px * 1.8) + pad * 2;
    const g = cv.getContext('2d');
    g.font = ORBIT_FONT_WEIGHT + ' ' + px + 'px ' + ORBIT_FONT_FAMILY;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.fillText(ch, cv.width / 2, cv.height / 2);
    sp = { cv: cv, w: cv.width, h: cv.height };
    if (glyphSprites.size > 360) glyphSprites.clear();
    glyphSprites.set(key, sp);
    return sp;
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

  // v4 perf: getBoundingClientRect() every frame forces layout in
  // WKWebView and was starving input. Cache document-space geometry;
  // refresh on resize / stage-area size changes (ResizeObserver),
  // subtract scroll per frame (cheap, no layout).
  let holeCache = null;
  function refreshHoleCache() {
    const rect = stageArea.getBoundingClientRect();
    holeCache = {
      docX: rect.left + (window.scrollX || 0) + rect.width / 2,
      docY: rect.top + (window.scrollY || 0) + rect.height / 2,
      w: rect.width,
      h: rect.height,
      r: Math.max(44, Math.min(108, Math.min(rect.width, rect.height) * 0.24)),
    };
    return holeCache;
  }
  function holeCenter() {
    const c = holeCache || refreshHoleCache();
    const target = {
      x: c.docX - (window.scrollX || 0),
      y: c.docY - (window.scrollY || 0),
      w: c.w, h: c.h, r: c.r,
    };
    if (!holeGlide) return target;
    const p = Math.min(1,
      (performance.now() - holeGlide.start) / holeGlide.dur);
    if (p >= 1) { holeGlide = null; return target; }
    // Smootherstep: zero velocity at both ends, no jump/snap.
    const e = p * p * p * (p * (p * 6 - 15) + 10);
    const f = holeGlide.from;
    const to = holeGlide.to || target;
    return {
      x: f.x + (to.x - f.x) * e,
      y: f.y + (to.y - f.y) * e,
      w: f.w + (to.w - f.w) * e,
      h: f.h + (to.h - f.h) * e,
      r: f.r + (to.r - f.r) * e,
    };
  }
  function startHoleGlide(from, dur, to) {
    if (reducedMotion || !from) { holeGlide = null; return; }
    refreshHoleCache(); // target = new layout geometry
    holeGlide = { from: from, to: to || null,
      start: performance.now(), dur: dur || 980 };
  }
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(function () { refreshHoleCache(); }).observe(stageArea);
  }

  // Arc length along an ellipse from angle 0 to `theta`, so dash
  // streaks stay continuous when the line is drawn in segments
  // around the letters replacing pieces of it.
  function ellipseArcLength(rx, ry, theta) {
    const steps = 8;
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
    layers.forEach(function (layer, li) {
      // v15 liquid shimmer: each stream breathes in alpha on its
      // own phase (globalAlpha only, no extra paint cost class).
      ctx.globalAlpha = reducedMotion ? 1
        : Math.min(1, (0.94 + 0.06 * Math.sin(now * 0.0011 + li * 1.7 + (front ? 0 : 2.1)))
          * (1 + (frameEmaMs > 26 ? 0 : 0.10 * Math.max(spinP || 0, breathSkyLevel * 0.55))
             + soundWarmth * 0.03)); // v21 living disc, cut first if frames drop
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
    });
    ctx.globalAlpha = 1;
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
    const layers = 10; // v4 perf (was 15 + shadowBlur)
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
      // v4 perf: no shadowBlur (software blur per layer per frame
      // was the main WKWebView jank); the 15 translucent layers
      // already read as glow.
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
    // v24 subtle depth (baked gradients only, no per-frame
    // blur/shadow): inner shadow just inside the horizon so
    // the sphere reads as a dark hole with depth, not a flat
    // black disc. Center stays pure black.
    const inner = ctx.createRadialGradient(
      c.x - c.r * 0.22, c.y - c.r * 0.26, c.r * 0.18,
      c.x, c.y, c.r * 1.02);
    inner.addColorStop(0, '#000000');
    inner.addColorStop(0.72, '#000000');
    inner.addColorStop(0.92, 'rgba(58,38,22,0.55)');
    inner.addColorStop(1, 'rgba(120,82,44,0.35)');
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(HOLE_TILT);
    // Photon ring: cream, brighter upper-left where disc light
    // bends over the top, softer lower-right (depth cue).
    const ring = ctx.createLinearGradient(-c.r, -c.r, c.r, c.r);
    ring.addColorStop(0, 'rgba(255,251,240,1)');
    ring.addColorStop(0.45, 'rgba(255,243,214,0.92)');
    ring.addColorStop(1, 'rgba(232,201,154,0.62)');
    ctx.strokeStyle = ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, c.r * 1.005, 0, Math.PI * 2);
    ctx.stroke();
    // Faint outer photon glow, baked as one translucent ring.
    ctx.strokeStyle = 'rgba(255,240,214,0.14)';
    ctx.lineWidth = Math.max(2, c.r * 0.035);
    ctx.beginPath();
    ctx.arc(0, 0, c.r * 1.035, Math.PI * 0.95, Math.PI * 1.95);
    ctx.stroke();
    // Lensed crescent below: the far disc seen under the sphere,
    // kept translucent to match the arch veil above.
    ctx.strokeStyle = 'rgba(255,240,218,0.26)';
    ctx.lineWidth = c.r * 0.045;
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
      for (const ch of core.graphemes(ring.text)) {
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
      const glyphSize = Math.max(4, l.size * pt.scale * sizeFactor * (1 - pull * 0.45));
      const sp = glyphSprite(l.ch, glyphSize);
      ctx.drawImage(sp.cv, -sp.w / 2, -sp.h / 2);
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
    const chars = core.graphemes((releaseText || 'void').replace(/\s+/g, ''));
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
      const csp = glyphSprite(g.ch, Math.max(4, g.size * state.glyphScale));
      ctx.drawImage(csp.cv, -csp.w/2, -csp.h/2);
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
      // v4 perf: snapshot is blurred by construction — half
      // resolution is indistinguishable and 4x cheaper to blit.
      snap.width = Math.max(24, Math.round(canvas.width * 0.75));
      snap.height = Math.max(24, Math.round(canvas.height * 0.75));
      const bctx = snap.getContext('2d');
      if (!sctx || !bctx) return null;
      sctx.imageSmoothingEnabled = true;
      bctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in sctx) sctx.imageSmoothingQuality = 'high';
      if ('imageSmoothingQuality' in bctx) bctx.imageSmoothingQuality = 'high';
      for (let pass = 0; pass < 2; pass++) {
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
    blurSnapshot = makeBlurSnapshot(0.30, 10);
  }

  // v4 perf: adaptive canvas rate. If frames run long (simulator
  // software rendering), draw the canvas every other frame —
  // animations are time-based so motion stays true, and input /
  // validation / typing get main-thread slots back instantly.
  let frameEmaMs = 16;
  let typingUntil = 0;
  let lastFrameAt = 0;
  let frameToggle = false;
  let frameCount = 0;
  function frame(now) {
    try { frameInner(now); } catch (e) {
      // v7: one bad frame must never kill canvas/ritual forever.
      rafId = requestAnimationFrame(frame);
    }
  }
  function frameInner(now) {
    if (lastFrameAt) {
      const dt = now - lastFrameAt;
      if (dt > 0 && dt < 250) frameEmaMs = frameEmaMs * 0.9 + dt * 0.1;
    }
    lastFrameAt = now;
    frameToggle = !frameToggle;
    frameCount += 1;
    // v13: frame-skip OFF during every transition window —
    // opening, choice border/blur, entry, back crossfade,
    // breathing blur fade-in, finale exit, disclaimer exit.
    const inTransition = !!choiceBlurFadeStart
      || !!choiceBlurFadeInStart
      || document.documentElement.classList.contains('opening')
      || document.body.classList.contains('entering-mode')
      || document.body.classList.contains('choice-leaving')
      || document.body.classList.contains('returning-home')
      || document.body.classList.contains('page-leaving')
      || (revealFinale && revealFinale.classList.contains('finale-leaving'))
      || (breathingActive && !reducedMotion
          && elapsedSince(breathingStart, now) < 1250);
    // v8 typing: while keys are landing, canvas draws alternate
    // frames so input always gets main-thread slots (words were
    // arriving in batches). Transitions never skip (stuck/jump).
    const typingNow = performance.now() < typingUntil && !busy;
    // v9: while typing/keyboard open, canvas draws ~1 frame in 4
    // so keystrokes + validation paint instantly (no word batches).
    const kbOpen = document.documentElement.classList.contains('keyboard-open');
    // v14 Trial 1: active typing gets canvas 1 frame in 6 (~10fps
    // scene, input owns main thread); keyboard-open idle 1 in 3.
    const canvasEvery = typingNow ? 8 : 3;
    if (!inTransition && !busy && !document.hidden
        && (typingNow || kbOpen) && (frameCount % canvasEvery !== 0)) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    if (!inTransition && frameToggle && !document.hidden
        && frameEmaMs > 26) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    // Manifest plugin: its own send frame; Release frames below
    // are exactly as before.
    if (manifestSending) {
      drawManifestFrame(now);
      rafId = requestAnimationFrame(frame);
      return;
    }
    // v20 home: sharp bright hole at rest (v19 blur snapshot
    // dimmed 42% = faint/dotted, almost invisible). Blur only
    // as a brief transition overlay below, never home state.
    // Breathing: once the blurred snapshot exists and the fade-in
    // is done, one blit per frame — no scene redraw, no CSS blur.
    if (breathingActive && blurSnapshot) {
      const fade = reducedMotion ? 1
        : Math.min(1, elapsedSince(breathingStart, now) / 1200);
      if (fade >= 1) {
        // v21 breathing sky: one cheap blit, brightness breathes.
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, viewW, viewH);
        ctx.save();
        ctx.globalAlpha = reducedMotion ? 1 : 0.80 + breathSkyLevel * 0.20;
        ctx.drawImage(blurSnapshot, 0, 0, viewW, viewH);
        ctx.restore();
        snapshotDrawn = blurSnapshot;
        rafId = requestAnimationFrame(frame);
        return;
      }
    }
    snapshotDrawn = null;
    ctx.clearRect(0, 0, viewW, viewH);
    drawStars(now);
    drawJourney(now);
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
      if (choiceBlurSnapshot && choiceBlurFadeInStart) {
        if (!reducedMotion) {
          // v13: blur fades IN over sharp scene on back-to-choices
          // (smootherstep, same curve as blur->sharp out).
          const p = Math.min(1,
            elapsedSince(choiceBlurFadeInStart, now) / 650);
          const eased = p * p * p * (p * (p * 6 - 15) + 10);
          ctx.save();
          ctx.globalAlpha = eased;
          ctx.drawImage(choiceBlurSnapshot, 0, 0, viewW, viewH);
          ctx.restore();
          if (p >= 1) { choiceBlurFadeInStart = 0; choiceBlurSnapshot = null; }
        } else {
          choiceBlurFadeInStart = 0; choiceBlurSnapshot = null;
        }
      }
    } else if (choiceBlurFadeStart && choiceBlurSnapshot) {
      const p = Math.min(1,
        elapsedSince(choiceBlurFadeStart, now) / CHOICE_BLUR_FADE_MS);
      // Smootherstep: continuous blur->sharp, no stuck start/jump end.
      const eased = p * p * p * (p * (p * 6 - 15) + 10);
      const alpha = 1 - eased;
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
      // v13: Ready gate crossfades out as lungs fade in.
      if (breathePause && !reducedMotion
          && typeof breathePause.animate === 'function') {
        const gate = breathePause;
        gate.style.pointerEvents = 'none';
        gate.animate([
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(-10px)' },
        ], { duration: 450, easing: 'cubic-bezier(0.65,0,0.35,1)',
             fill: 'forwards' });
        setTimeout(function () {
          gate.hidden = true;
          gate.style.pointerEvents = '';
          gate.getAnimations().forEach(function (a) { a.cancel(); });
        }, 460);
      } else if (breathePause) {
        breathePause.hidden = true;
      }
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
        // v4 perf: no per-frame blur filter on finale letters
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
    hideSkip(true);
    // v8: finale hole must be sharp main image, not the dotted
    // breathing blur snapshot left blitted on canvas.
    breathingActive = false;
    blurSnapshot = null;
    snapshotDrawn = null;
    document.body.classList.remove('breathing-focus');
    finaleManifest = manifest;
    // v13: lungs/label crossfade out under the growing finale
    // line instead of hard-cutting (transform/opacity WAAPI).
    if (!reducedMotion && breathWrap && !breathWrap.hidden
        && typeof breathWrap.animate === 'function') {
      const wrap = breathWrap;
      wrap.animate([
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(-10px)' },
      ], { duration: 500, easing: 'cubic-bezier(0.65,0,0.35,1)',
           fill: 'forwards' });
      setTimeout(function () {
        wrap.hidden = true;
        wrap.getAnimations().forEach(function (a) { a.cancel(); });
      }, 510);
    } else if (breathWrap) {
      breathWrap.hidden = true;
    }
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
    // Better-update: the payoff holds until the person chooses
    // Done / Again / the other flow (buttons fade in after the
    // line has had its moment; see .finale-actions in styles.css).
    // No silent auto-return. Backgrounding still resets cleanly
    // via handleHidden -> resetSequenceToReady.
    if (finaleOther) {
      finaleOther.textContent = manifest ? 'Release a worry' : 'Manifest a wish';
    }
    if (finaleActions) {
      finaleActions.hidden = false;
      // Invisible-until-3s buttons must not catch stray taps
      // (owner: "clicked somewhere, came back home").
      finaleActions.classList.remove('ready');
      if (finaleReadyTimer) clearTimeout(finaleReadyTimer);
      finaleReadyTimer = setTimeout(function () {
        if (finaleActions && !finaleActions.hidden) {
          finaleActions.classList.add('ready');
        }
      }, reducedMotion ? 60 : 3320);
    }
    startSignatureStar(manifest, sequenceGeneration);
    void REVEAL_FINALE_MS;
  }

  let finaleLeaving = false;
  function finaleChoice(action) {
    stopSignatureStar(); // interruptible during bloom
    if (finaleLeaving) return;
    if (finaleReadyTimer) { clearTimeout(finaleReadyTimer); finaleReadyTimer = 0; }
    if (finaleActions) { finaleActions.classList.remove('ready'); }
    const manifest = finaleManifest;
    const proceed = function () {
      finaleLeaving = false;
      if (revealFinale) revealFinale.classList.remove('finale-leaving');
      if (manifest) finishManifest();
      else finishRelease();
      // finish* returns to the choice screen; Again/Other then enter
      // the chosen mode through the same choice transition as a tap.
      if (action === 'again') enterMode(manifest);
      else if (action === 'other') enterMode(!manifest);
    };
    // v13: payoff crossfades out (420ms ease-in-out) instead of a hard cut.
    // Pointer-events die immediately via .finale-leaving CSS.
    if (reducedMotion || !revealFinale || revealFinale.hidden) { proceed(); return; }
    finaleLeaving = true;
    revealFinale.classList.add('finale-leaving');
    setTimeout(function () { if (finaleLeaving) proceed(); }, 660);
  }
  if (finaleDone) finaleDone.addEventListener('click', function () { finaleChoice('done'); });
  if (finaleAgain) finaleAgain.addEventListener('click', function () { finaleChoice('again'); });
  if (finaleOther) finaleOther.addEventListener('click', function () { finaleChoice('other'); });

  /* v8 breathing letter reveal helpers */
  function prepareRevealLetters(wordEls) {
    wordEls.forEach(function (w) {
      const text = w.textContent;
      w.textContent = '';
      w.style.opacity = '1';
      text.split('').forEach(function (ch) {
        const span = document.createElement('span');
        span.className = 'reveal-letter';
        span.textContent = ch;
        span.style.opacity = '0';
        w.appendChild(span);
      });
    });
  }
  function applyRevealLetters(reveal, wordEls) {
    reveal.words.forEach(function (w, i) {
      const el = wordEls[i];
      if (!el) return;
      const letters = el.querySelectorAll('.reveal-letter');
      if (!letters.length) {
        el.style.opacity = reducedMotion
          ? String(w.opacity > 0 ? 1 : 0) : w.opacity.toFixed(3);
        return;
      }
      letters.forEach(function (span, j) {
        const lo = w.letters && w.letters[j] ? w.letters[j].opacity : w.opacity;
        span.style.opacity = reducedMotion
          ? String(lo > 0 ? 1 : 0) : lo.toFixed(3);
      });
    });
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
    hideSkip(); // Ready gate: the person controls when breathing starts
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
    showSkip('breathing', core.totalBreathMs());
    breathWrap.hidden = false;
    motionFadeIn(breathLungs, 750, 0); motionFadeIn(breathLabel, 650, 180);
    currentLinePick = window.VoidLines.next('release');
    if (releaseReveal) {
      releaseReveal.hidden = false;
      window.VoidLines.applyBreathing(releaseReveal, releaseRevealWords, currentLinePick);
      prepareRevealLetters(releaseRevealWords);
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
      breathSkyLevel = reducedMotion ? 0 : fullness;
      // No per-frame CSS filter on the SVG (unreliable/expensive
      // on phones): scale via transform, glow via a CSS variable
      // driving the halo stroke opacity.
      if (reducedMotion) {
        lungExpand.style.transform = 'scale(1)';
        breathLungs.style.setProperty('--lung-glow', '0.75');
        breathLungs.style.setProperty('--lung-tree-glow', '0.30');
      } else {
        const lungsScale = 1 + fullness * 0.18; // v24: slightly gentler peak, lungs stay in front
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
        motionFadeIn(breathLabel, 520, 0);
        if (state.phase === 'Breathe in') { tone(330, 2.6, 0.30, 0); tone(660, 2.2, 0.13, 0); tone(990, 1.8, 0.045, 0); }
        if (state.phase === 'Breathe out') { tone(262, 2.6, 0.28, 0); tone(524, 2.2, 0.12, 0); tone(786, 1.8, 0.04, 0); }
      }
      if (elapsed >= breathTotal) breathLabel.textContent = 'Rest';
      breathCycle.textContent = elapsed < breathTotal
        ? 'Breath ' + state.cycle + ' of ' + core.BREATH_CYCLES : '';
      const reveal = core.releaseRevealAt(elapsed);
      applyRevealLetters(reveal, releaseRevealWords);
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
    if (finaleActions) { finaleActions.hidden = true; finaleActions.classList.remove('ready'); }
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
    backToChoices(true);
  }

  /* ---------- release flow ---------- */
  function release(text) {
    busy = true;
    showSkip('animation', reducedMotion ? 1100
      : core.SPIN_MS + core.CRUSH_MS + core.DARK_MS + core.BLAST_MS);
    input.disabled = true;
    releaseBtn.disabled = true;
    closingLine.textContent = '';
    ensureAudio();

    const stats = core.recordRelease(loadStats(), todayKey());
    saveStats(stats);
    pendingCounterPulse = true; // tick seen when stats return
    addJourneyMoment(false);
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
  // orbit accelerates across the full 19.5 seconds, ending as the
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
  let orbitRebuildRaf = 0;
  let pendingOrbitText = null;
  let lastOrbitRebuildAt = 0; // v14: max-wait throttle, never starves
  input.addEventListener('input', function () {
    // v8: input handler stays near-zero cost. Orbit rebuild is
    // coalesced to the next animation frame with latest text
    // only, so letters appear in the box instantly, one by one.
    typingUntil = performance.now() + 220;
    document.body.classList.toggle('has-text', !!input.value.trim());
    if (validationShown) {
      input.removeAttribute('aria-invalid');
      setModeHint(manifestMode);
    }
    if (busy) return;
    pendingOrbitText = input.value.replace(/\s+/g, ' ').trimStart();
    if (orbitRebuildRaf) return; // trailing timer already armed
    // v14 Trial 1: 40ms trailing debounce, but at most 90ms since
    // last rebuild — continuous typing updates orbit live instead
    // of debounce resetting forever then dumping words in a batch.
    const wait = Math.max(0, Math.min(16,
      50 - (performance.now() - lastOrbitRebuildAt)));
    orbitRebuildRaf = setTimeout(function () {
      orbitRebuildRaf = 0;
      lastOrbitRebuildAt = performance.now();
      const text = pendingOrbitText;
      pendingOrbitText = null;
      if (text == null || busy) return;
      if (!text.trim()) {
        clearOrbit();
        clearStageText();
        stageText.style.visibility = '';
        return;
      }
      if (reducedMotion) {
        stageTextValue = text;
        activeFit = computeStageFit(text);
        renderStageText(activeFit);
        return;
      }
      const wasRevolving = orbitText.length > 0;
      orbitText = text;
      buildOrbitLetters(text);
      if (!wasRevolving) orbitEpoch = performance.now();
      if (stageText.textContent) stageText.textContent = '';
      if (stageText.style.visibility !== 'hidden') {
        stageText.style.visibility = 'hidden';
      }
    }, wait);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    const text = core.sanitizeWorry(input.value);
    if (!core.isReleasable(text)) {
      const msg = manifestMode
        ? 'Type a wish first — even a few words will do.'
        : 'Type a worry first — even a few words will do.';
      announce(msg);
      // Visible too, not only for screen readers: the hint line
      // (right under the input) carries the message until typing.
      const hint = document.getElementById('inputHint');
      if (hint) { hint.textContent = msg; hint.classList.add('validation'); }
      validationShown = true;
      typingUntil = performance.now() + 700; // v9 canvas yields, hint paints instantly
      if (!reducedMotion && typeof input.animate === 'function') {
        // v14: WAAPI pulse restart — no void offsetWidth forced
        // synchronous layout between tap and hint paint.
        input.animate([
          { boxShadow: '0 0 0 0 rgba(232,184,119,0.55)' },
          { boxShadow: '0 0 0 10px rgba(232,184,119,0)' }
        ], { duration: 650, easing: 'cubic-bezier(0.22,1,0.36,1)' });
      }
      input.setAttribute('aria-invalid', 'true');
      // v4: show instantly, no focus churn. Refocusing on touch
      // reopened/scrolled the keyboard and delayed the message;
      // only desktop (fine pointer) refocuses.
      if (finePointer) input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    if (orbitRebuildRaf) { clearTimeout(orbitRebuildRaf); orbitRebuildRaf = 0; }
    pendingOrbitText = null;
    input.value = '';
    document.body.classList.remove('has-text');
    if (manifestMode) manifestSend(text);
    else release(text);
  });

  window.addEventListener('resize', scheduleResize);
  // v8 rotation auto-fit: refit immediately + after the web view
  // settles, clear any residual scroll/zoom offset. No double-tap.
  function handleOrientation() {
    try { window.scrollTo(0, 0); } catch (e) { /* cosmetic */ }
    [0, 60, 300].forEach(function (ms) {
      setTimeout(function () { resize(true); }, ms);
    });
  }
  window.addEventListener('orientationchange', handleOrientation);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleResize);
  }
  // No double-tap zoom anywhere on the ritual screen.
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  // v9 smooth transition into Privacy & Disclaimer (fade, no jump).
  document.querySelectorAll('.footer-link').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (reducedMotion || busy) return;
      e.preventDefault();
      document.body.classList.add('page-leaving');
      setTimeout(function () { location.href = a.getAttribute('href'); }, 340);
    });
  });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });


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
    if (statsBox) statsBox.setAttribute('aria-label', 'Your wishes');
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
    document.body.classList.remove('has-text');
    // v5: mode swap crossfades instead of hard-cutting text.
    // Skipped during entering-mode (CSS stagger already plays).
    if (!document.body.classList.contains('entering-mode')) {
      [eyebrowText, promptText, releaseMessage].forEach(function (el, i) {
        motionFadeIn(el, 420, i * 60);
      });
    }
    // Action link, not a toggle: its label already says the action,
    // so no aria-pressed (it read as "Back to Release, pressed").
    modeToggle.removeAttribute('aria-pressed');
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
      setModeHint(true);
      renderManifestStats();
      announce('Manifest mode. Type a wish to send to the universe.');
    } else {
      eyebrowText.textContent = 'A quiet place to set things down';
      promptText.textContent = core.promptAt(promptIndex);
      inputLabel.textContent = 'Type a worry to release';
      input.placeholder = 'Type it here, just for you…';
      releaseBtn.textContent = 'Release it';
      setModeHint(false);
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
    choiceBlurFadeInStart = 0;
  }
  function enterMode(manifest) {
    if (choiceTransitioning) return;
    // v4: never enter a mode mid-ritual. (Previously busy was
    // force-cleared here, which could strand a running sequence
    // and let stray taps jump screens.) Finale Again/Other call
    // this after finish* has already cleared busy.
    if (busy) return;
    if (reducedMotion) {
      choiceBlurSnapshot = null;
      choiceBlurFadeStart = 0;
      if (choiceFrame) choiceFrame.hidden = true;
      if (choiceWord) choiceWord.hidden = true;
      document.body.classList.remove('choosing');
      setMode(manifest);
      if (pendingCounterPulse) {
        pendingCounterPulse = false;
        motionPulse(releaseCount); motionPulse(todayCount);
      }
      return;
    }
    // Frame transition: the tapped option's outer border grows
    // bigger and bigger until it becomes the outline of the
    // phone frame, while its word travels to the gold orbit
    // line (aligned on the disc, not drifting upward) and
    // merges into it; then the typing frame appears.
    choiceTransitioning = true;
    choiceEntered = false;
    choiceBlurSnapshot = makeBlurSnapshot(0.16, 6); choiceBlurCache = choiceBlurSnapshot;
    choiceTimers = [];
    choiceAnimations = [];
    const selected = manifest ? chooseManifest : chooseRelease;
    const title = selected ? selected.querySelector('.choice-title') : null;
    if (selected) selected.classList.add('choice-selected');
    document.body.classList.add('choice-leaving');
    const rect = selected ? selected.getBoundingClientRect() : null;
    const titleRect = title ? title.getBoundingClientRect() : rect;
    const c = holeCenter();
    const homeHole = c; // v22 glide start
    // Measure mode-layout hole in same task (no paint between):
    // glide can then run continuously from tap, word merges
    // into the moving orbit, no jump at the 160ms layout swap.
    document.body.classList.remove('choosing');
    document.body.classList.add('entering-mode');
    refreshHoleCache();
    const modeHole = holeCenter();
    document.body.classList.remove('entering-mode');
    document.body.classList.add('choosing');
    refreshHoleCache();
    startHoleGlide(homeHole, 980, modeHole);
    const orbitX = modeHole.x;
    const orbitY = modeHole.y + modeHole.r * DISC_ORBIT_Y;
    if (choiceFrame && rect) {
      // v4 perf/smoothness: the borderline grows center->corners
      // with transform only. Animating left/top/width/height/
      // borderWidth forced layout+paint every frame in WKWebView
      // (owner: "borderline not smooth"). The frame is laid out
      // once at final size, scaled down onto the tapped button,
      // then scaled up to the phone outline on the compositor.
      const fw = Math.max(1, window.innerWidth - 20);
      const fh = Math.max(1, window.innerHeight - 20);
      choiceFrame.hidden = false;
      choiceFrame.style.left = '10px';
      choiceFrame.style.top = '10px';
      choiceFrame.style.width = fw + 'px';
      choiceFrame.style.height = fh + 'px';
      choiceFrame.style.borderWidth = '1px';
      choiceFrame.style.borderRadius = '30px';
      choiceFrame.style.opacity = '1';
      if (typeof choiceFrame.animate === 'function') {
        const sx = rect.width / fw;
        const sy = rect.height / fh;
        const tx = rect.left - 10;
        const ty = rect.top - 10;
        // Border grows center->all corners in one continuous
        // transform motion, tiny spring settle at the frame edge.
        choiceAnimations.push(choiceFrame.animate([
          { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(' + sx + ',' + sy + ')', opacity: 1, borderRadius: '22px' },
          { offset: 0.55, borderRadius: '36px' },
          { offset: 0.8, transform: 'translate(0px,0px) scale(1,1)', opacity: 1, borderRadius: '34px' },
          { transform: 'translate(0px,0px) scale(1,1)', opacity: 0, borderRadius: '30px' },
        ], { duration: 900, easing: 'cubic-bezier(0.32,1.04,0.36,1)', fill: 'forwards' }));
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
        // Transform/opacity only (letter-spacing animation forced
        // text layout per frame); the word still lifts, warms to
        // gold and merges into the orbit line.
        // No filter animation (full text repaint/frame = stuck).
        choiceAnimations.push(choiceWord.animate([
          { transform: 'translate(-50%,-50%) translate(0px,0px) scale(1)',
            color: '#ffffff', opacity: 1 },
          { offset: 0.55,
            transform: 'translate(-50%,-50%) translate(' + (dx * 0.7) + 'px,' + (dy * 0.7) + 'px) scale(1.06,0.94)',
            color: '#f3d9a4', opacity: 1 },
          { transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px) scale(1.25,0.82)',
            color: '#f3d9a4', opacity: 0 },
        ], { duration: 900, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'forwards' }));
      }
    }
    choiceLater(function () {
      choiceBlurFadeStart = performance.now();
      choiceBlurFadeInStart = 0;
    }, 90);
    // Typing frame becomes usable early (~160ms, Rule Book
    // <400ms response); the frame-grow / word-merge overlay
    // keeps playing above it until 900ms, feel unchanged.
    choiceLater(function () {
      choiceEntered = true;
      document.body.classList.remove('choosing');
      document.body.classList.add('entering-mode');
      setMode(manifest);
      refreshHoleCache(); // layout now matches glide target
      if (pendingCounterPulse) {
        pendingCounterPulse = false;
        setTimeout(function () {
          motionPulse(releaseCount); motionPulse(todayCount);
        }, 340);
      }
    }, 160);
    choiceLater(function () {
      document.body.classList.remove('choice-leaving');
      if (selected) selected.classList.remove('choice-selected');
      if (choiceFrame) choiceFrame.hidden = true;
      if (choiceWord) choiceWord.hidden = true;
      choiceAnimations = [];
    }, 900);
    choiceLater(function () {
      document.body.classList.remove('entering-mode');
      choiceTransitioning = false;
      choiceEntered = false;
      choiceTimers = [];
    }, 1180);
  }

  let returningHome = false;
  function backToChoices(instant) {
    if (busy || choiceTransitioning || returningHome) return;
    const modeHole = holeCenter(); // v22 glide start
    const applyHome = function () {
      clearOrbit();
      clearStageText();
      stageText.style.visibility = '';
      input.value = '';
      closingLine.textContent = '';
      eyebrowText.textContent = 'A quiet place to set things down';
      promptText.textContent = 'What do you need?';
      choiceBlurSnapshot = null; // v20 home sharp, no washed snapshot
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
      startHoleGlide(modeHole, 980); // Void glides back down
      regenerateConstellation(); saveJourney(); // fresh living sequence every return
      announce('Choose Release a worry, or Manifest.');
      if (finePointer) {
        const target = manifestMode ? chooseManifest : chooseRelease;
        if (target) target.focus();
      }
    };
    // v13: back crossfades — mode screen fades out 240ms, home
    // rises in with blur fading in over the sharp hole (650ms).
    // Finale Done/Again pass instant (finale already crossfaded).
    if (instant || reducedMotion
        || document.body.classList.contains('choosing')) {
      choiceBlurFadeInStart = 0;
      applyHome();
      return;
    }
    returningHome = true;
    document.body.classList.add('returning-home');
    const card = document.querySelector('.card');
    if (card && typeof card.animate === 'function') {
      card.animate([
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(10px)' },
      ], { duration: 240, easing: 'cubic-bezier(0.65,0,0.35,1)',
           fill: 'forwards' });
    }
    setTimeout(function () {
      applyHome();
      choiceBlurFadeInStart = performance.now();
      if (card && typeof card.animate === 'function') {
        card.getAnimations().forEach(function (a) { a.cancel(); });
        card.animate([
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 520, easing: 'cubic-bezier(0.22,1,0.36,1)',
             fill: 'backwards' });
      }
      setTimeout(function () {
        returningHome = false;
        document.body.classList.remove('returning-home');
      }, 540);
    }, 250);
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

  // v24: singing-bowl strikes under the send (see below).
  function manifestTones() {
    if (!soundOn || !audioCtx || document.hidden) return;
    // v24 owner choice: singing bowl is the Manifest sound
    // (ranked above rising chime; universe hum rejected).
    // Slow bowl strikes rise in pitch as the wish lifts;
    // each long decay overlaps the next like breath. No
    // chime arpeggio, no hum. Release sound is unchanged.
    singingBowl(196, 0, 1.0);
    singingBowl(220, 5.4, 0.92);
    singingBowl(262, 10.8, 0.96);
    singingBowl(294, 15.6, 0.82);
    // Burst: one warm answering bowl, then quiet shimmer
    // decay while stars settle (sparkle tail returns at the
    // signature-star landing in the finale).
    const burstAt = core.MANIFEST_SEND_MS * core.MANIFEST_BURST_AT / 1000;
    singingBowl(330, burstAt, 1.05);
    tone(660, 3.2, 0.045, burstAt + 0.4);
    tone(990, 2.6, 0.020, burstAt + 0.9);
  }

  function manifestSend(text) {
    busy = true;
    showSkip('animation', reducedMotion ? 1100 : core.MANIFEST_SEND_MS);
    input.disabled = true;
    releaseBtn.disabled = true;
    closingLine.textContent = '';
    ensureAudio();
    const stats = core.recordRelease(loadManifestStats(), todayKey());
    storageSet(MANIFEST_STATS_KEY, JSON.stringify(stats));
    pendingCounterPulse = true;
    addJourneyMoment(true);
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
        const msp = glyphSprite(l.ch, Math.max(4, l.size * pt.scale * (1 - ls.lift * 0.35) * (1 - conv * 0.45)));
        ctx.drawImage(msp.cv, -msp.w/2, -msp.h/2);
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
        ctx.beginPath();
        ctx.arc(x, y, star.size * (0.4 + 0.6 * bornEase), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const twinkle = 0.8 + 0.2 * Math.sin(now * 0.003);
      ctx.save();
      ctx.globalAlpha = state.settle * twinkle;
      ctx.fillStyle = '#ffffff';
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
    drawJourney(now);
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
    hideSkip(); // Ready gate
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
    showSkip('breathing', core.totalBreathMs());
    breathWrap.hidden = false;
    motionFadeIn(breathLungs, 750, 0); motionFadeIn(breathLabel, 650, 180);
    if (releaseReveal) releaseReveal.hidden = true;
    currentLinePick = window.VoidLines.next('manifest');
    if (manifestReveal) {
      manifestReveal.hidden = false;
      window.VoidLines.applyBreathing(manifestReveal, revealWords, currentLinePick);
      prepareRevealLetters(revealWords);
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
      breathSkyLevel = reducedMotion ? 0 : fullness;
      if (reducedMotion) {
        lungExpand.style.transform = 'scale(1)';
        breathLungs.style.setProperty('--lung-glow', '0.8');
        breathLungs.style.setProperty('--lung-line', '0.8');
        breathLungs.style.setProperty('--lung-tree-glow', '0.55');
      } else {
        const lungsScale = 1 + fullness * 0.18; // v24: slightly gentler peak, lungs stay in front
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
        motionFadeIn(breathLabel, 520, 0);
        if (state.phase === 'Breathe in') { tone(330, 2.6, 0.30, 0); tone(660, 2.2, 0.13, 0); tone(990, 1.8, 0.045, 0); }
        if (state.phase === 'Breathe out') { tone(262, 2.6, 0.28, 0); tone(524, 2.2, 0.12, 0); tone(786, 1.8, 0.04, 0); }
      }
      if (elapsed >= breathTotal) breathLabel.textContent = 'Rest';
      breathCycle.textContent = elapsed < breathTotal
        ? 'Breath ' + state.cycle + ' of ' + core.BREATH_CYCLES : '';
      const reveal = core.manifestRevealAt(elapsed);
      applyRevealLetters(reveal, revealWords);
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
    if (finaleActions) { finaleActions.hidden = true; finaleActions.classList.remove('ready'); }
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
    backToChoices(true);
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
  if (isIOS && !isStandalone && !isNativeApp && installBtn) installBtn.hidden = false;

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

  if ('serviceWorker' in navigator && window.isSecureContext && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) {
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
  // Opening choice screen owns the heading until a mode is picked.
  if (!document.body.classList.contains('choosing')) {
    promptText.textContent = core.promptAt(promptIndex);
  }
  loadJourney();
  renderStats();
  resize();
  showGuidance();
  rafId = requestAnimationFrame(frame);
  // Autofocus only with a fine pointer: on phones it would pop the
  // keyboard open and jump the layout on load.
  if (finePointer && !document.body.classList.contains('choosing')) {
    input.focus();
  }
})();
