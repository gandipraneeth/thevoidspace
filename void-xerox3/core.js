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

  let graphemeSegmenter = null;
  function graphemes(text) {
    const s = String(text == null ? '' : text);
    if (!s) return [];
    try {
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        if (!graphemeSegmenter) graphemeSegmenter = new Intl.Segmenter(undefined,{granularity:'grapheme'});
        return Array.from(graphemeSegmenter.segment(s), x=>x.segment);
      }
    } catch(e) {}
    // Fallback: keep ZWJ, variation selectors, skin tones, flags together.
    const out=[]; let cur='';
    for (const ch of s) {
      const cp=ch.codePointAt(0);
      const join = cur && (cp===0x200d || cur.endsWith('\u200d') || (cp>=0xfe00&&cp<=0xfe0f) || (cp>=0x1f3fb&&cp<=0x1f3ff) || (cp>=0x1f1e6&&cp<=0x1f1ff && [...cur].length%2===1));
      if (join) cur+=ch; else { if(cur)out.push(cur); cur=ch; }
    }
    if(cur)out.push(cur); return out;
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

  // Black-hole release: the orbit spins faster and faster for
  // 19.5s while gravity grabs letters one by one, the swallowed
  // words are crushed into a dense core that implodes, then
  // everything goes dark and holds before the fission flash
  // blast blooms and fades slowly. Whole Enter sequence:
  // 19.5 + 1.8 + 1.6 + 1.8 = 24.7 seconds. (v4: slowed ~50% at
  // the owner's request — letters were falling too fast to watch
  // them leave; calmer, more time, same ritual.)
  const SPIN_MS = 19500;
  const CRUSH_MS = 1800;
  const DARK_MS = 1600;
  const BLAST_MS = 1800;
  // While typing, the words revolve calmly around the globe: one
  // full revolution every 14 seconds.
  const ORBIT_PERIOD_MS = 14000;
  // Orbit rings for longer worries: each extra ring sits a little
  // further out, like matter at a wider orbit.
  const ORBIT_RING_SCALES = [1, 1.18, 1.36];

  /** Idle revolution phase (radians) after elapsedMs of calm orbiting. */
  function idleOrbitPhase(elapsedMs) {
    if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
    return (elapsedMs / ORBIT_PERIOD_MS) * Math.PI * 2;
  }

  /**
   * Point on the globe orbit at phase phi.
   * phi = 0 is front-center (nearest the viewer, bottom of the disc);
   * phi = PI is back-center, hidden behind the sphere. x/y are offsets
   * from the hole center for an orbit ellipse of radii rx/ry.
   * depth in [-1, 1]: +1 front, -1 back. scale/alpha give the depth
   * cueing (front letters larger and brighter); behind tells the
   * renderer to draw before the sphere so it occludes them.
   * rotation orients the letter with its top toward the hole center,
   * so front-arc letters read upright.
   */
  function globeOrbitPoint(phi, rx, ry) {
    const x = rx * Math.sin(phi);
    const y = ry * Math.cos(phi);
    const depth = Math.cos(phi);
    const frontness = (depth + 1) / 2;
    return {
      x: x,
      y: y,
      depth: depth,
      behind: depth < 0,
      scale: 0.78 + 0.32 * frontness,
      alpha: 0.42 + 0.58 * frontness,
      rotation: Math.atan2(-x, y),
    };
  }

  /**
   * Phase phi whose arc length along the orbit ellipse (from
   * front-center, phi = 0) equals `arc` pixels. The words travel a
   * flat disc-plane ellipse, where equal phase steps bunch letters
   * together at the side limbs; spacing letters by true arc length
   * keeps them evenly spread all the way around, so the phrase
   * itself forms a clean orbit line. Signed: negative arc mirrors.
   */
  function orbitPhiForArc(arc, rx, ry) {
    if (!Number.isFinite(arc) || arc === 0 || !(rx > 0) || !(ry > 0)) return 0;
    const sign = arc < 0 ? -1 : 1;
    const target = Math.abs(arc);
    const speed = function (phi) {
      const dx = rx * Math.cos(phi);
      const dy = ry * Math.sin(phi);
      return Math.sqrt(dx * dx + dy * dy);
    };
    // Arc length 0..phi by Simpson integration (speed is smooth).
    const arcTo = function (phi) {
      const steps = 12;
      const h = phi / steps;
      let sum = speed(0) + speed(phi);
      for (let i = 1; i < steps; i++) {
        sum += speed(i * h) * (i % 2 ? 4 : 2);
      }
      return (sum * h) / 3;
    };
    // Bisection: arcTo is monotonic in phi.
    let lo = 0;
    let hi = Math.PI * 2;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (arcTo(mid) < target) lo = mid; else hi = mid;
    }
    return sign * ((lo + hi) / 2);
  }

  /**
   * Remaining segments of the gold orbit line after typed letters
   * replace their own small pieces of it. `gaps` are [start, end]
   * canvas-ellipse angles (radians, any range — they wrap); the
   * result is the parts of [rangeStart, rangeEnd] (a half of the
   * disc, within [0, 2π]) NOT covered by a letter. A four-letter
   * word therefore interrupts only its own wording space: the rest
   * of the gold line stays, and the gaps revolve with the letters.
   */
  function orbitLineSegments(gaps, rangeStart, rangeEnd) {
    const TAU = Math.PI * 2;
    if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeEnd)
      || rangeEnd <= rangeStart) return [];
    const pieces = [];
    for (const gap of gaps || []) {
      if (!gap || !Number.isFinite(gap[0]) || !Number.isFinite(gap[1])) continue;
      const width = gap[1] - gap[0];
      if (width <= 0) continue;
      if (width >= TAU) return [];
      const start = ((gap[0] % TAU) + TAU) % TAU;
      const end = start + width;
      pieces.push([start, Math.min(end, TAU)]);
      if (end > TAU) pieces.push([0, end - TAU]);
    }
    pieces.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    const merged = [];
    for (const piece of pieces) {
      const last = merged[merged.length - 1];
      if (last && piece[0] <= last[1] + 1e-9) {
        if (piece[1] > last[1]) last[1] = piece[1];
      } else {
        merged.push([piece[0], piece[1]]);
      }
    }
    const segments = [];
    let cursor = rangeStart;
    for (const gap of merged) {
      if (gap[1] <= cursor) continue;
      if (gap[0] >= rangeEnd) break;
      if (gap[0] > cursor) segments.push([cursor, Math.min(gap[0], rangeEnd)]);
      cursor = Math.max(cursor, gap[1]);
      if (cursor >= rangeEnd) break;
    }
    if (cursor < rangeEnd) segments.push([cursor, rangeEnd]);
    return segments.filter(function (s) { return s[1] - s[0] > 1e-4; });
  }

  /**
   * Release spin state at normalized progress p in [0,1].
   * rotation starts at exactly the idle revolution speed (no jerk when
   * Enter is pressed) and accelerates to ~7.5 turns total over the
   * 19.5s pull — very, very fast by the end. radiusFactor is the
   * orbit of the letters gravity has not grabbed yet: it only
   * tightens a little, because letters are pulled in one by one
   * (see capturePlan), not all at once.
   */
  function releaseOrbitStateAt(p) {
    const x = Math.min(1, Math.max(0, p));
    const idleSlope = (Math.PI * 2 * SPIN_MS) / ORBIT_PERIOD_MS; // d(rotation)/dp at p=0
    const totalRotation = Math.PI * 2 * 6;
    const rotation = idleSlope * x + (totalRotation - idleSlope) * Math.pow(x, 2.6);
    return {
      rotation: rotation,
      radiusFactor: 1 - 0.16 * Math.pow(x, 2),
      alpha: 1,
      stretch: 1 + 0.5 * Math.pow(x, 3),
      sizeFactor: 1 - 0.12 * x * x,
    };
  }

  /**
   * One-by-one gravity capture plan for `count` letters.
   * Returns [{ start, duration }] in normalized spin progress: starts
   * are staggered across the long pull (first grab ~5% in, last
   * ~82%) and assigned to letters in random order — no specific
   * order, here and there — so gravity visibly picks letters off
   * one after another instead of taking everything at once.
   * Deterministic per seed so a release is stable and testable.
   */
  function capturePlan(count, seed) {
    const n = Math.max(0, Math.floor(count) || 0);
    if (n === 0) return [];
    const rand = mulberry32(seed == null ? 1 : seed);
    const order = [];
    for (let i = 0; i < n; i++) order.push(i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
    }
    const plan = new Array(n);
    for (let rank = 0; rank < n; rank++) {
      const spread = n === 1 ? 0.4 : rank / (n - 1);
      // Slight jitter so grabs feel organic, not metronomic.
      const jitter = (rand() - 0.5) * (0.7 / Math.max(8, n));
      plan[order[rank]] = {
        start: Math.min(0.84, Math.max(0.03, 0.05 + 0.77 * spread + jitter)),
        duration: 0.11 + rand() * 0.05,
      };
    }
    return plan;
  }

  /**
   * A single letter's capture state at spin progress p.
   * Before its start it simply orbits (pull 0). Once grabbed it
   * resists for a moment — barely moving, stretching toward the
   * center — then gravity wins and it is dragged in faster and
   * faster. pull: 0 = in orbit, 1 = swallowed. swallowed letters
   * are gone (alpha 0).
   */
  function captureStateAt(p, capture) {
    if (!capture) return { pull: 0, stretch: 1, alpha: 1, swallowed: false };
    const q = Math.min(1, Math.max(0, (p - capture.start) / capture.duration));
    if (q <= 0) return { pull: 0, stretch: 1, alpha: 1, swallowed: false };
    if (q >= 1) return { pull: 1, stretch: 2.6, alpha: 0, swallowed: true };
    let pull;
    if (q < 0.28) {
      // Sticking/resisting: gravity tugs, the letter holds on.
      pull = 0.05 * Math.pow(q / 0.28, 2);
    } else {
      const r = (q - 0.28) / 0.72;
      pull = 0.05 + 0.95 * Math.pow(r, 1.9);
    }
    const stretch = 1 + 1.6 * Math.sin(Math.PI * Math.min(1, q * 1.08));
    const alpha = q < 0.78 ? 1 : Math.max(0, 1 - (q - 0.78) / 0.22);
    return { pull: pull, stretch: stretch, alpha: alpha, swallowed: false };
  }

  /**
   * Release sequence phase at an elapsed time: spin (19.5s of
   * accelerating orbit + one-by-one capture), crush (the swallowed
   * words compressed into an imploding core), dark (all light dies
   * and holds, not immediately), then blast (fission flash of
   * light, blooming and fading slowly).
   */
  function releaseSequenceAt(elapsedMs) {
    const t = Math.max(0, elapsedMs || 0);
    if (t < SPIN_MS) return { phase: 'spin', progress: t / SPIN_MS };
    if (t < SPIN_MS + CRUSH_MS) {
      return { phase: 'crush', progress: (t - SPIN_MS) / CRUSH_MS };
    }
    if (t < SPIN_MS + CRUSH_MS + DARK_MS) {
      return { phase: 'dark', progress: (t - SPIN_MS - CRUSH_MS) / DARK_MS };
    }
    if (t < SPIN_MS + CRUSH_MS + DARK_MS + BLAST_MS) {
      return { phase: 'blast', progress: (t - SPIN_MS - CRUSH_MS - DARK_MS) / BLAST_MS };
    }
    return { phase: 'done', progress: 1 };
  }

  /**
   * Crush/fission core state at normalized progress q in [0,1].
   * First the swallowed words implode: coreRadius collapses and
   * brightness climbs as the letters are crushed together. Past
   * ~55% the core fissions: streaks split outward (fission 0→1)
   * while the core stays dense and bright, before darkness falls.
   */
  function crushStateAt(q) {
    const x = Math.min(1, Math.max(0, q));
    const implode = Math.min(1, x / 0.55);
    const fission = Math.max(0, (x - 0.55) / 0.45);
    return {
      implode: implode,
      fission: fission,
      coreRadius: 1 - 0.78 * Math.pow(implode, 1.6),
      brightness: 0.35 + 0.65 * Math.pow(x, 1.4),
      glyphScale: 1 - 0.62 * implode + 0.18 * fission,
      streakLength: Math.pow(fission, 1.5),
    };
  }

  /** Circumference of an ellipse (Ramanujan approximation). */
  function ellipseCircumference(rx, ry) {
    if (!(rx > 0) || !(ry > 0)) return 0;
    const a = rx;
    const b = ry;
    return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  }

  /**
   * Plan how a worry sits on the gold orbit line: ONE ring, exactly
   * on the disc-line ellipse, using its full arc — across the front
   * of the sphere and around behind it. Long worries shrink (in
   * half-pixel steps) until the whole sentence fits that single
   * ellipse, so letters never spill past the stage edges and never
   * stack onto a second line inside the hole; as the phrase
   * revolves, every part of it takes its turn reading across the
   * front. measureAt(str, size) returns width. baseRx/baseRy are
   * the disc-line ellipse radii in px (baseRy defaults to the disc
   * line's flat ratio). Returns
   * { size, capacity, rings: [{ scale, rx, text, width }] } with
   * exactly one ring; a hair of gold line always remains.
   */
  function orbitPlan(text, measureAt, baseRx, baseRy) {
    const clean = sanitizeWorry(text);
    const rx = Number.isFinite(baseRx) && baseRx > 0 ? baseRx : 182;
    const ry = Number.isFinite(baseRy) && baseRy > 0 ? baseRy : rx * (0.11 / 2.394);
    const capacity = ellipseCircumference(rx, ry) * 0.985;
    const maxSize = 18;
    const minSize = 4;
    // v8 typing perf: width scales ~linearly with size, so estimate
    // the fitting size from ONE measure instead of measuring the
    // whole string at up to 29 sizes on every keystroke (that
    // blocked the input thread; words arrived in batches).
    const widthAtMax = clean ? measureAt(clean, maxSize) : 0;
    let size = maxSize;
    if (widthAtMax > capacity && widthAtMax > 0) {
      size = Math.max(minSize,
        Math.floor((maxSize * capacity / widthAtMax) * 2) / 2);
    }
    // v20: emoji whole-string measure is costly in WKWebView.
    // Width scales linearly; estimate, verify once, step by ratio.
    let width = size === maxSize ? widthAtMax : widthAtMax * size / maxSize;
    if (width > capacity && size > minSize) {
      size = Math.max(minSize, Math.floor((size * capacity / width) * 2) / 2);
      width = measureAt(clean, size);
      if (width > capacity && size > minSize) {
        size = Math.max(minSize, size - 0.5);
        width = widthAtMax * size / maxSize;
      }
    }
    return {
      size: size,
      capacity: capacity,
      rings: [{ scale: 1, rx: rx, text: clean, width: width }],
    };
  }

  /**
   * Orbit state at normalized spin progress p in [0,1].
   * rotation: radians turned so far (slow start, fast finish).
   * radiusFactor: 1 = starting distance, ~0.04 = swallowed.
   * alpha / stretch / sizeFactor shape each letter as it falls in.
   */
  function orbitStateAt(p) {
    const x = Math.min(1, Math.max(0, p));
    const rotation = Math.PI * 7 * Math.pow(x, 2.4); // 3.5 turns total
    let radiusFactor;
    if (x < 0.2) radiusFactor = 1 - 0.08 * (x / 0.2);
    else radiusFactor = 0.04 + 0.88 * (1 - Math.pow((x - 0.2) / 0.8, 1.7));
    const alpha = x < 0.82 ? 1 : Math.max(0, 1 - (x - 0.82) / 0.18);
    return {
      rotation: rotation,
      radiusFactor: radiusFactor,
      alpha: alpha,
      stretch: 1 + 1.7 * Math.pow(x, 3),
      sizeFactor: 1 - 0.55 * x * x,
    };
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

  /* ---------- Manifest plugin (additive; Release untouched) ---------- */
  // The opposite direction of Release: a wish revolves on the same
  // gold orbit line while typing, then on Enter the letters lift
  // one by one, accelerate upward and converge into one bright
  // star above the hole, which bursts like a dawn supernova —
  // ring, streaks, stars scattering and settling — while the gold
  // arch brightens. Equal weight to Release's crush/blast, opposite
  // direction. Then the same hologram-lungs
  // breathing, with "Universe heard you" revealed one word per
  // completed breath. Ritual wording only: no promise is made.
  const MANIFEST_PROMPTS = [
    'What are you wishing for?',
    'Say it as if the universe is listening.',
    'One wish. Speak it plainly.',
    'What do you want to call into your life?',
    'Whisper it here. No one else will read it.',
  ];
  const MANIFEST_SEND_MS = 23000; // v4: slowed with Release; strong emotion needs the wait
  const MANIFEST_REVEAL_WORDS = ['Universe', 'heard', 'you'];

  function manifestPromptAt(index) {
    const i = ((index % MANIFEST_PROMPTS.length) + MANIFEST_PROMPTS.length)
      % MANIFEST_PROMPTS.length;
    return MANIFEST_PROMPTS[i];
  }

  /**
   * One-by-one lift plan for `count` letters, mirroring capturePlan's
   * organic stagger (random order, here and there) but for rising:
   * stars are born slowly — one, then two, gradually building
   * (start times ease in, so early births are sparse) — first
   * ~1.5% in, last ~54%, each letter takes ~10-14% of the send
   * to become a star, all stars by ~68%. Each letter travels to
   * its own place in EVERY direction — above and below the
   * orbit, all around the hole — before the converge climax.
   */
  function liftPlan(count, seed) {
    const n = Math.max(0, Math.floor(count) || 0);
    if (n === 0) return [];
    const rand = mulberry32(seed == null ? 1 : seed);
    const order = [];
    for (let i = 0; i < n; i++) order.push(i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
    }
    const plan = new Array(n);
    for (let rank = 0; rank < n; rank++) {
      const spread = n === 1 ? 0.35 : rank / (n - 1);
      const jitter = (rand() - 0.5) * (0.5 / Math.max(8, n));
      // Golden-angle directions by birth rank (+ jitter): stars
      // fill every direction evenly — above, below, all around —
      // never only above the orbit.
      const angle = rank * 2.399963 + (rand() - 0.5) * 0.7;
      const dist = 1.15 + rand() * 1.15;
      plan[order[rank]] = {
        // Ease-in birth curve: one star, then two, then more —
        // sparse at first, gradually building. Make them wait.
        start: Math.min(0.54, Math.max(0.015,
          0.015 + 0.525 * Math.pow(spread, 0.62) + jitter)),
        duration: 0.10 + rand() * 0.04,
        // Each letter's own star place, in hole radii from center.
        starDx: Math.cos(angle) * dist * 1.25,
        starDy: Math.sin(angle) * dist * 0.92,
        driftX: (rand() - 0.5) * 1.6,
        rise: 0.75 + rand() * 0.65,
        twinkle: rand() * Math.PI * 2,
      };
    }
    return plan;
  }

  /**
   * A single letter's lift state at send progress p.
   * lift 0 = still revolving on the gold line; lift 1 = a star.
   * The rise eases in gently, then floats; the glyph fades as the
   * star point takes over (starAlpha), so letters become stars
   * instead of vanishing.
   */
  function liftStateAt(p, lift) {
    if (!lift) return { lift: 0, glyphAlpha: 1, starAlpha: 0, risen: false };
    const q = Math.min(1, Math.max(0, (p - lift.start) / lift.duration));
    if (q <= 0) return { lift: 0, glyphAlpha: 1, starAlpha: 0, risen: false };
    const eased = easeInOutSine(q);
    return {
      lift: eased,
      glyphAlpha: Math.max(0, 1 - Math.max(0, (q - 0.45) / 0.55)),
      starAlpha: Math.min(1, Math.max(0, (q - 0.35) / 0.65)),
      risen: q >= 1,
    };
  }

  // Climax beats inside the 23s send, as fractions of progress:
  // letters are born as stars one by one in every direction
  // (0-.68, sparse then building), accelerate and converge into
  // one bright star above the hole (.58-.82), the star bursts
  // like a dawn supernova (.82-1: flash, expanding ring,
  // streaks), and the scattered stars are born again slowly,
  // one then two then many, all around (.88-1), into Ready.
  const MANIFEST_CONVERGE_START = 0.58;
  const MANIFEST_BURST_AT = 0.82;
  const MANIFEST_SETTLE_START = 0.88;

  /**
   * Manifest send state at normalized progress p: the orbit keeps
   * its calm idle speed while letters lift (no violent spin — this
   * is sending, not gravity), then converge accelerates them into
   * the star point, burst is the supernova (burstQ 0..1 across the
   * final stretch, burstEnvelope its flash bloom/decay), settle
   * fades the scattered stars in to stay, and dawn brightens the
   * arch from the converge through the burst.
   */
  function manifestSendStateAt(p) {
    const x = Math.min(1, Math.max(0, p));
    const convergeRaw = Math.min(1, Math.max(0,
      (x - MANIFEST_CONVERGE_START)
        / (MANIFEST_BURST_AT - MANIFEST_CONVERGE_START)));
    const burstQ = Math.min(1, Math.max(0,
      (x - MANIFEST_BURST_AT) / (1 - MANIFEST_BURST_AT)));
    const settleRaw = Math.min(1, Math.max(0,
      (x - MANIFEST_SETTLE_START) / (1 - MANIFEST_SETTLE_START)));
    const settle = easeOutCubic(settleRaw);
    return {
      // Calm revolution continues at typing speed throughout.
      rotation: (Math.PI * 2 * MANIFEST_SEND_MS / ORBIT_PERIOD_MS) * x,
      // Dawn: arch/glow brightening from mid-send, full at burst.
      dawn: Math.min(1, Math.pow(Math.max(0, (x - 0.48) / 0.42), 1.5)),
      bloom: easeOutCubic(Math.max(0, (x - 0.25) / 0.75)),
      convergeRaw: convergeRaw,
      // Ease-in: letters accelerate upward into the star point.
      converge: convergeRaw * convergeRaw * convergeRaw,
      burstQ: burstQ,
      // Flash blooms fast at the burst, then decays slowly.
      burstEnvelope: burstQ <= 0 ? 0
        : Math.min(1, burstQ / 0.14) * Math.pow(1 - burstQ, 1.6),
      ring: easeOutCubic(burstQ),
      settle: settle,
      settleRaw: settleRaw,
    };
  }

  /**
   * Deterministic scatter plan for the stars the burst leaves
   * behind: each star gets a resting place in EVERY direction
   * around the hole — above and below the orbit alike
   * (normalized offsets from the hole center, in hole radii),
   * a size, a twinkle phase, and a birth moment: stars appear
   * slowly, one then two then many (birth eases in), never all
   * at once. Same seed, same sky.
   */
  function manifestStarPlan(count, seed) {
    const n = Math.max(0, Math.floor(count) || 0);
    const rand = mulberry32(seed == null ? 1 : seed);
    const plan = [];
    for (let i = 0; i < n; i++) {
      // Golden angle + jitter: even coverage all around, while
      // birth order stays i — direction and birth are decoupled,
      // so early stars already appear above AND below.
      const angle = i * 2.399963 + (rand() - 0.5) * 0.9;
      const dist = 0.85 + Math.pow(rand(), 0.75) * 2.35;
      const rank = n === 1 ? 0 : i / (n - 1);
      plan.push({
        dx: Math.cos(angle) * dist * 1.18,
        dy: Math.sin(angle) * dist * 0.88,
        size: 0.7 + rand() * 1.7,
        twinkle: rand() * Math.PI * 2,
        warm: rand() < 0.45,
        // One star, then two, gradually building: sparse first.
        birth: Math.pow(rank, 0.58) * 0.82,
      });
    }
    return plan;
  }

  const RELEASE_REVEAL_WORDS = ['Let', 'it', 'go'];

  /**
   * Breathing reveal, shared by both modes with identical
   * timing: Release "Let it go" and Manifest "Universe heard
   * you". The line starts invisible; one word reveals per
   * completed breath step (breathe in + out = one step):
   * step 1 word 1, step 2 word 2, step 3 word 3. Each word
   * fades/glows in over the first ~1.6s after its step
   * completes and then stays.
   * Returns per-word opacity in [0,1] plus revealedCount.
   */
  function breathRevealAt(revealWords, breathElapsedMs) {
    const totalMs = totalBreathMs();
    const wordsIn = Array.isArray(revealWords) ? revealWords : [];
    const count = Math.max(1, wordsIn.length);
    // v8 owner timing: word 1 reveals DURING breath 1, word 2
    // during breath 2, word 3 during breath 3; full line visible
    // exactly when breath 3 completes. Letters of each word
    // reveal one by one across that word's breath window.
    // Lines with != 3 words split the same total evenly.
    const windowMs = totalMs / count;
    const words = wordsIn.map(function (word, i) {
      const start = i * windowMs;
      const progress = Math.min(1, Math.max(0,
        (breathElapsedMs - start) / windowMs));
      const chars = String(word).split('');
      const letters = chars.map(function (ch, j) {
        // Each letter starts at its slice of the window and
        // finishes fading by the window end (last letter lands
        // exactly at breath completion).
        const letterStart = chars.length ? j / chars.length : 0;
        const fadeSpan = chars.length ? 1 / chars.length : 1;
        const t = (progress - letterStart) / fadeSpan;
        const raw = Math.min(1, Math.max(0, t));
        return {
          ch: ch,
          opacity: raw > 0.999999 ? 1 : raw,
        };
      });
      return {
        word: word,
        opacity: progress,
        letters: letters,
        complete: progress >= 1,
      };
    });
    return {
      words: words,
      revealedCount: words.filter(function (w) { return w.opacity > 0; }).length,
      complete: words.length > 0 && words.every(function (w) { return w.complete; }),
    };
  }

  function releaseRevealAt(breathElapsedMs) {
    return breathRevealAt(RELEASE_REVEAL_WORDS, breathElapsedMs);
  }

  function manifestRevealAt(breathElapsedMs) {
    return breathRevealAt(MANIFEST_REVEAL_WORDS, breathElapsedMs);
  }

  function manifestMessage(total) {
    if (total <= 1) return 'Your first wish, sent to the universe.';
    if (total < 10) return formatCount(total) + ' wishes sent here.';
    if (total < 50) return formatCount(total) + ' wishes spoken into the void.';
    return formatCount(total) + ' wishes sent. The universe is listening.';
  }

  return {
    MAX_WORRY_LENGTH: MAX_WORRY_LENGTH,
    PROMPTS: PROMPTS,
    CLOSING_LINES: CLOSING_LINES,
    BREATH_CYCLE: BREATH_CYCLE,
    BREATH_CYCLES: BREATH_CYCLES,
    sanitizeWorry: sanitizeWorry,
    graphemes: graphemes,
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
    SPIN_MS: SPIN_MS,
    CRUSH_MS: CRUSH_MS,
    DARK_MS: DARK_MS,
    BLAST_MS: BLAST_MS,
    ORBIT_PERIOD_MS: ORBIT_PERIOD_MS,
    ORBIT_RING_SCALES: ORBIT_RING_SCALES,
    idleOrbitPhase: idleOrbitPhase,
    globeOrbitPoint: globeOrbitPoint,
    orbitPhiForArc: orbitPhiForArc,
    orbitLineSegments: orbitLineSegments,
    releaseOrbitStateAt: releaseOrbitStateAt,
    capturePlan: capturePlan,
    captureStateAt: captureStateAt,
    releaseSequenceAt: releaseSequenceAt,
    crushStateAt: crushStateAt,
    ellipseCircumference: ellipseCircumference,
    orbitPlan: orbitPlan,
    orbitStateAt: orbitStateAt,
    emptyStats: emptyStats,
    recordRelease: recordRelease,
    statsForDate: statsForDate,
    formatCount: formatCount,
    releaseMessage: releaseMessage,
    MANIFEST_PROMPTS: MANIFEST_PROMPTS,
    MANIFEST_SEND_MS: MANIFEST_SEND_MS,
    MANIFEST_REVEAL_WORDS: MANIFEST_REVEAL_WORDS,
    manifestPromptAt: manifestPromptAt,
    liftPlan: liftPlan,
    liftStateAt: liftStateAt,
    manifestSendStateAt: manifestSendStateAt,
    manifestStarPlan: manifestStarPlan,
    MANIFEST_CONVERGE_START: MANIFEST_CONVERGE_START,
    MANIFEST_BURST_AT: MANIFEST_BURST_AT,
    MANIFEST_SETTLE_START: MANIFEST_SETTLE_START,
    RELEASE_REVEAL_WORDS: RELEASE_REVEAL_WORDS,
    breathRevealAt: breathRevealAt,
    releaseRevealAt: releaseRevealAt,
    manifestRevealAt: manifestRevealAt,
    manifestMessage: manifestMessage,
  };
});
