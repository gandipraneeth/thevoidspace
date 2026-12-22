/* The Void Space — pure logic (browser + Node). No DOM, no storage access. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.VoidCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_WORRY_LENGTH = 280;

  const PROMPTS = [
    "What's on your mind?",
    'Name one thing weighing on you.',
    'What would feel lighter to set down?',
    'Say it plainly. No one is listening but the void.',
    'What keeps circling back today?',
    'One worry. One breath. Let it go.',
  ];

  const CLOSING_LINES = [
    'It is out of your hands now.',
    'You do not have to carry that alone.',
    'The void holds it, so you don\u2019t have to.',
    'Lighter already. Notice that.',
    'That thought has somewhere else to be.',
    'Breathe. This moment is yours again.',
  ];

  // 4-count inhale, 4-count exhale.
  const BREATH_CYCLE = [
    { phase: 'Breathe in', durationMs: 4000 },
    { phase: 'Breathe out', durationMs: 4000 },
  ];
  const BREATH_CYCLES = 3;

  function sanitizeWorry(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/\s+/g, ' ').trim().slice(0, MAX_WORRY_LENGTH);
  }

  function isReleasable(text) {
    return sanitizeWorry(text).length > 0;
  }

  function promptAt(index) {
    const i = ((index % PROMPTS.length) + PROMPTS.length) % PROMPTS.length;
    return PROMPTS[i];
  }

  function closingAt(index) {
    const i = ((index % CLOSING_LINES.length) + CLOSING_LINES.length) % CLOSING_LINES.length;
    return CLOSING_LINES[i];
  }

  function nextIndex(current, length) {
    if (!Number.isFinite(current) || length <= 0) return 0;
    return (Math.floor(current) + 1) % length;
  }

  // Deterministic PRNG so particle fields are testable and stable per release.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seedFromText(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function particleCountForText(text) {
    const len = sanitizeWorry(text).length;
    if (len === 0) return 0;
    return Math.min(900, Math.max(80, len * 14));
  }

  function dissolveDurationMs(text) {
    const len = sanitizeWorry(text).length;
    return Math.min(4200, 2200 + len * 12);
  }

  function easeOutCubic(t) {
    const x = Math.min(1, Math.max(0, t));
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInOutSine(t) {
    const x = Math.min(1, Math.max(0, t));
    if (x === 0) return 0;
    if (x === 1) return 1;
    return -(Math.cos(Math.PI * x) - 1) / 2;
  }

  /**
   * Build a particle field from sampled points (e.g. text pixels).
   * points: [{x, y}] in canvas coordinates. Returns particles with drift.
   */
  function createParticles(points, seed) {
    const rand = mulberry32(seed == null ? 1 : seed);
    return (points || []).map(function (p) {
      return {
        x: p.x,
        y: p.y,
        vx: (rand() - 0.5) * 26,
        vy: -(18 + rand() * 42),
        sway: rand() * Math.PI * 2,
        swaySpeed: 0.6 + rand() * 1.4,
        size: 0.8 + rand() * 1.9,
        delay: rand() * 0.35,
      };
    });
  }

  /** Position/alpha of a particle at normalized time t in [0,1]. */
  function particleAt(particle, t, durationMs) {
    const local = Math.min(1, Math.max(0, (t - particle.delay) / (1 - particle.delay || 1)));
    const eased = easeOutCubic(local);
    const seconds = (durationMs / 1000) * local;
    return {
      x: particle.x + particle.vx * seconds + Math.sin(particle.sway + seconds * particle.swaySpeed) * 7 * eased,
      y: particle.y + particle.vy * seconds * (0.55 + 0.45 * eased),
      alpha: local <= 0 ? 1 : Math.max(0, 1 - easeInOutSine(local)),
      size: particle.size * (1 - 0.45 * eased),
    };
  }

  function cycleDurationMs() {
    return BREATH_CYCLE.reduce(function (sum, s) { return sum + s.durationMs; }, 0);
  }

  function totalBreathMs(cycles) {
    return cycleDurationMs() * (cycles == null ? BREATH_CYCLES : cycles);
  }

  /**
   * Breathing state at an elapsed time.
   * Returns { phase, phaseProgress, cycle, scale, done } where scale is the
   * suggested circle scale (1 = resting, up to ~1.35 at full inhale).
   */
  function breathPhaseAt(elapsedMs, cycles) {
    const totalCycles = cycles == null ? BREATH_CYCLES : cycles;
    const cycleMs = cycleDurationMs();
    if (elapsedMs >= cycleMs * totalCycles) {
      return { phase: 'Rest', phaseProgress: 1, cycle: totalCycles, scale: 1, done: true };
    }
    const cycle = Math.floor(elapsedMs / cycleMs);
    let within = elapsedMs - cycle * cycleMs;
    for (let i = 0; i < BREATH_CYCLE.length; i++) {
      const step = BREATH_CYCLE[i];
      if (within < step.durationMs) {
        const progress = within / step.durationMs;
        const eased = easeInOutSine(progress);
        const scale = step.phase === 'Breathe in' ? 1 + 0.35 * eased : 1.35 - 0.35 * eased;
        return { phase: step.phase, phaseProgress: progress, cycle: cycle + 1, scale: scale, done: false };
      }
      within -= step.durationMs;
    }
    return { phase: 'Rest', phaseProgress: 1, cycle: totalCycles, scale: 1, done: true };
  }

  /**
   * Split a single word into chunks that each fit maxWidth.
   * measure(str) returns the rendered width of str at the current size.
   * A lone character wider than maxWidth is still emitted as its own chunk
   * so no character is ever dropped.
   */
  function breakWord(word, measure, maxWidth) {
    const chunks = [];
    let chunk = '';
    for (const ch of String(word)) {
      const trial = chunk + ch;
      if (chunk && measure(trial) > maxWidth) {
        chunks.push(chunk);
        chunk = ch;
      } else {
        chunk = trial;
      }
    }
    if (chunk) chunks.push(chunk);
    return chunks.length ? chunks : [''];
  }

  /**
   * Wrap text into lines that fit maxWidth. Words wider than a full line
   * are broken across lines. Every character of the input appears in the
   * output (joining lines with spaces may differ only where a word broke).
   */
  function wrapTextLines(text, measure, maxWidth) {
    const words = String(text == null ? '' : text).split(' ').filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      if (measure(word) > maxWidth) {
        if (line) { lines.push(line); line = ''; }
        const chunks = breakWord(word, measure, maxWidth);
        for (let i = 0; i < chunks.length - 1; i++) lines.push(chunks[i]);
        line = chunks[chunks.length - 1] || '';
        continue;
      }
      const trial = line ? line + ' ' + word : word;
      if (measure(trial) > maxWidth && line) { lines.push(line); line = word; }
      else line = trial;
    }
    if (line) lines.push(line);
    return lines;
  }

  /**
   * Pick the largest font size (maxSize down to minSize) whose wrapped
   * lines fit within maxLines. If even minSize needs more lines, the
   * minSize result is returned with all lines — callers grow their canvas
   * to fit, so a full 280-character worry always dissolves completely.
   * measureAt(str, size) returns the rendered width of str at that size.
   */
  function fitWorryText(text, measureAt, maxWidth, options) {
    const opts = options || {};
    const maxSize = opts.maxSize == null ? 40 : opts.maxSize;
    const minSize = opts.minSize == null ? 9 : opts.minSize;
    const maxLines = opts.maxLines == null ? 8 : opts.maxLines;
    let best = { size: minSize, lines: [] };
    for (let size = maxSize; size >= minSize; size -= 1) {
      const lines = wrapTextLines(text, function (s) { return measureAt(s, size); }, maxWidth);
      best = { size: size, lines: lines };
      if (lines.length <= maxLines) return best;
    }
    return best;
  }

  // One line-height for the stage text and the particle sampling alike,
  // so the on-screen block and the particle block are the same height.
  const STAGE_LINE_HEIGHT_RATIO = 1.25;
  // The stage text box is capped at 92% of the stage area in CSS
  // (.stage-text { max-width: 92% }); fitting uses the same fraction so
  // the fit width can never exceed the DOM text width.
  const STAGE_TEXT_WIDTH_FRACTION = 0.92;
  const STAGE_MAX_FIT_WIDTH = 560;

  /**
   * Width available for fitting stage text, derived from the stage AREA
   * (the stable parent container), never from the text node itself: the
   * text node is empty at release time and again mid-dissolve, so its
   * width is 0 exactly when the fit is computed. Capped at 560px and at
   * the viewport minus page padding. Falls back to the viewport cap
   * when the area width is unknown (e.g. before first layout).
   */
  function stageFitWidth(stageAreaWidth, viewportWidth) {
    const viewCap = Number.isFinite(viewportWidth) && viewportWidth > 32
      ? Math.floor(viewportWidth - 32) : STAGE_MAX_FIT_WIDTH;
    let width = Math.min(STAGE_MAX_FIT_WIDTH, viewCap);
    if (Number.isFinite(stageAreaWidth) && stageAreaWidth > 0) {
      width = Math.min(width, Math.floor(stageAreaWidth * STAGE_TEXT_WIDTH_FRACTION));
    }
    return width > 0 ? width : 280;
  }

  /**
   * Height budget for the fitted text block: at least the stage area's
   * resting height, and up to ~42% of the viewport (capped at 340px) so
   * long worries can use the room the card can grow into without pushing
   * the form far off screen. Short landscape screens get a tight budget,
   * which shrinks the font instead of overflowing the stage.
   */
  function stageHeightBudget(stageBaseHeight, viewportHeight) {
    const base = Number.isFinite(stageBaseHeight) && stageBaseHeight > 0 ? stageBaseHeight : 210;
    const viewPart = Number.isFinite(viewportHeight) && viewportHeight > 0
      ? Math.min(340, Math.floor(viewportHeight * 0.42)) : base;
    return Math.max(base, viewPart);
  }

  /**
   * Fit a worry into the stage as one block: the single result drives
   * BOTH the DOM stage text (font size, explicit line breaks, line
   * height, block height) and the particle sampling, so the worry does
   * not change size when it converts to particles.
   *
   * Picks the largest size whose wrapped lines fit maxLines AND whose
   * block height (lines x size x lineHeightRatio) fits maxBlockHeight.
   * If no size satisfies both, the height clamp wins (largest size that
   * fits the height, even with extra lines); if even minSize is too
   * tall, the minSize result is returned with every character kept —
   * the block is then as short as it can possibly be.
   *
   * fitWidth is the stage fit width (see stageFitWidth); lines are
   * wrapped to fitWidth - padding so canvas measurement and DOM layout
   * always agree with room to spare.
   * Returns { size, lines, lineHeight, blockHeight, width, maxWidth }.
   */
  function fitStageBlock(text, measureAt, fitWidth, options) {
    const opts = options || {};
    const maxSize = opts.maxSize == null ? 40 : opts.maxSize;
    const minSize = opts.minSize == null ? 9 : opts.minSize;
    const maxLines = opts.maxLines == null ? 8 : opts.maxLines;
    const maxBlockHeight = opts.maxBlockHeight == null ? Infinity : opts.maxBlockHeight;
    const padding = opts.padding == null ? 24 : opts.padding;
    const ratio = opts.lineHeightRatio == null ? STAGE_LINE_HEIGHT_RATIO : opts.lineHeightRatio;
    const width = Math.max(40, Math.floor(fitWidth) || 280);
    const maxWidth = Math.max(20, width - padding);
    let heightFit = null; // largest size whose block fits the height budget
    let linesFit = null; // smallest size whose lines fit maxLines
    let smallest = null; // minSize result: every character, shortest block
    for (let size = maxSize; size >= minSize; size -= 1) {
      const lines = wrapTextLines(text, function (s) { return measureAt(s, size); }, maxWidth);
      const lineHeight = size * ratio;
      const blockHeight = lines.length * lineHeight;
      const candidate = {
        size: size, lines: lines, lineHeight: lineHeight,
        blockHeight: blockHeight, width: width, maxWidth: maxWidth,
      };
      if (size === minSize) smallest = candidate;
      if (lines.length <= maxLines) linesFit = candidate;
      if (blockHeight <= maxBlockHeight && !heightFit) heightFit = candidate;
      if (lines.length <= maxLines && blockHeight <= maxBlockHeight) return candidate;
    }
    return heightFit || linesFit || smallest;
  }

  /**
   * Elapsed active time between startMs and nowMs, excluding hidden-tab
   * spans. pauses is a list of { start, end } timestamps (end may be null
   * for an ongoing pause). Used so backgrounding a tab pauses the
   * dissolve/breathing sequence instead of skipping phases on return.
   */
  function activeElapsedMs(startMs, nowMs, pauses) {
    let hidden = 0;
    for (const p of pauses || []) {
      if (!p) continue;
      const s = Math.max(p.start, startMs);
      const e = Math.min(p.end == null ? nowMs : p.end, nowMs);
      if (e > s) hidden += e - s;
    }
    return Math.max(0, nowMs - startMs - hidden);
  }

  function emptyStats() {
    return { total: 0, today: 0, lastDate: null };
  }

  /** Pure stats update. dateKey is a local YYYY-MM-DD string. */
  function recordRelease(stats, dateKey) {
    const s = Object.assign(emptyStats(), stats || {});
    const today = s.lastDate === dateKey ? s.today + 1 : 1;
    return { total: s.total + 1, today: today, lastDate: dateKey };
  }

  function statsForDate(stats, dateKey) {
    const s = Object.assign(emptyStats(), stats || {});
    return { total: s.total, today: s.lastDate === dateKey ? s.today : 0, lastDate: s.lastDate };
  }

  function formatCount(n) {
    return new Intl.NumberFormat('en-US').format(Math.max(0, Math.floor(n || 0)));
  }

  function releaseMessage(total) {
    if (total <= 1) return 'Your first worry, released.';
    if (total < 10) return formatCount(total) + ' worries released here.';
    if (total < 50) return formatCount(total) + ' worries set down. The void is holding them.';
    return formatCount(total) + ' worries released. That is a lot of lightness.';
  }

  return {
    MAX_WORRY_LENGTH: MAX_WORRY_LENGTH,
    PROMPTS: PROMPTS,
    CLOSING_LINES: CLOSING_LINES,
    BREATH_CYCLE: BREATH_CYCLE,
    BREATH_CYCLES: BREATH_CYCLES,
    sanitizeWorry: sanitizeWorry,
    isReleasable: isReleasable,
    promptAt: promptAt,
    closingAt: closingAt,
    nextIndex: nextIndex,
    mulberry32: mulberry32,
    seedFromText: seedFromText,
    particleCountForText: particleCountForText,
    dissolveDurationMs: dissolveDurationMs,
    easeOutCubic: easeOutCubic,
    easeInOutSine: easeInOutSine,
    createParticles: createParticles,
    particleAt: particleAt,
    cycleDurationMs: cycleDurationMs,
    totalBreathMs: totalBreathMs,
    breathPhaseAt: breathPhaseAt,
    breakWord: breakWord,
    wrapTextLines: wrapTextLines,
    fitWorryText: fitWorryText,
    STAGE_LINE_HEIGHT_RATIO: STAGE_LINE_HEIGHT_RATIO,
    STAGE_TEXT_WIDTH_FRACTION: STAGE_TEXT_WIDTH_FRACTION,
    STAGE_MAX_FIT_WIDTH: STAGE_MAX_FIT_WIDTH,
    stageFitWidth: stageFitWidth,
    stageHeightBudget: stageHeightBudget,
    fitStageBlock: fitStageBlock,
    activeElapsedMs: activeElapsedMs,
    emptyStats: emptyStats,
    recordRelease: recordRelease,
    statsForDate: statsForDate,
    formatCount: formatCount,
    releaseMessage: releaseMessage,
  };
});
