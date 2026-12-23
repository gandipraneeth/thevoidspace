const { test } = require('node:test');
const assert = require('node:assert/strict');
const core = require('../core.js');

test('sanitizeWorry trims, collapses whitespace, caps length', () => {
  assert.equal(core.sanitizeWorry('  too   many\n worries  '), 'too many worries');
  assert.equal(core.sanitizeWorry(''), '');
  assert.equal(core.sanitizeWorry(null), '');
  assert.equal(core.sanitizeWorry(42), '');
  assert.equal(core.sanitizeWorry('x'.repeat(500)).length, core.MAX_WORRY_LENGTH);
});

test('isReleasable requires non-empty text', () => {
  assert.equal(core.isReleasable('  deadline '), true);
  assert.equal(core.isReleasable('   '), false);
  assert.equal(core.isReleasable(''), false);
});

test('prompt and closing rotation wraps around', () => {
  assert.equal(core.promptAt(0), core.PROMPTS[0]);
  assert.equal(core.promptAt(core.PROMPTS.length), core.PROMPTS[0]);
  assert.equal(core.promptAt(-1), core.PROMPTS[core.PROMPTS.length - 1]);
  assert.equal(core.closingAt(core.CLOSING_LINES.length + 1), core.CLOSING_LINES[1]);
  assert.equal(core.nextIndex(0, 6), 1);
  assert.equal(core.nextIndex(5, 6), 0);
  assert.equal(core.nextIndex(NaN, 6), 0);
});

test('particle count is bounded and grows with text', () => {
  assert.equal(core.particleCountForText(''), 0);
  assert.ok(core.particleCountForText('a') >= 80);
  assert.ok(core.particleCountForText('a longer worry about tomorrow') > core.particleCountForText('a'));
  assert.ok(core.particleCountForText('x'.repeat(280)) <= 900);
});

test('dissolve duration is bounded', () => {
  assert.ok(core.dissolveDurationMs('hi') >= 2200);
  assert.ok(core.dissolveDurationMs('x'.repeat(280)) <= 4200);
});

test('easing functions stay within [0,1]', () => {
  for (const fn of [core.easeOutCubic, core.easeInOutSine]) {
    assert.equal(fn(0), 0);
    assert.equal(fn(1), 1);
    assert.equal(fn(-5), 0);
    assert.equal(fn(5), 1);
    assert.ok(fn(0.5) > 0 && fn(0.5) < 1);
  }
});

test('seedFromText is deterministic and text-sensitive', () => {
  assert.equal(core.seedFromText('worry'), core.seedFromText('worry'));
  assert.notEqual(core.seedFromText('worry'), core.seedFromText('worries'));
});

test('createParticles + particleAt drift upward and fade out', () => {
  const points = [{ x: 100, y: 200 }, { x: 120, y: 210 }];
  const particles = core.createParticles(points, 42);
  assert.equal(particles.length, 2);
  const again = core.createParticles(points, 42);
  assert.deepEqual(particles, again);
  const start = core.particleAt(particles[0], 0, 3000);
  assert.equal(start.alpha, 1);
  const end = core.particleAt(particles[0], 1, 3000);
  assert.ok(end.y < start.y, 'particle should rise');
  assert.equal(end.alpha, 0);
  assert.ok(end.size < particles[0].size);
});

test('breathPhaseAt follows 4s in / 4s out and finishes', () => {
  assert.equal(core.cycleDurationMs(), 8000);
  assert.equal(core.totalBreathMs(), 24000);
  const start = core.breathPhaseAt(0);
  assert.equal(start.phase, 'Breathe in');
  assert.equal(start.cycle, 1);
  assert.equal(start.scale, 1);
  const midIn = core.breathPhaseAt(2000);
  assert.equal(midIn.phase, 'Breathe in');
  assert.ok(midIn.scale > 1.1 && midIn.scale < 1.35);
  const fullIn = core.breathPhaseAt(4000);
  assert.equal(fullIn.phase, 'Breathe out');
  assert.ok(Math.abs(fullIn.scale - 1.35) < 0.01);
  const cycle2 = core.breathPhaseAt(9000);
  assert.equal(cycle2.cycle, 2);
  const done = core.breathPhaseAt(24000);
  assert.equal(done.done, true);
  assert.equal(done.phase, 'Rest');
  assert.equal(done.scale, 1);
});

test('recordRelease accumulates total and resets today on a new day', () => {
  let s = core.emptyStats();
  s = core.recordRelease(s, '2026-12-18');
  s = core.recordRelease(s, '2026-12-18');
  assert.deepEqual(s, { total: 2, today: 2, lastDate: '2026-12-18' });
  s = core.recordRelease(s, '2026-12-19');
  assert.deepEqual(s, { total: 3, today: 1, lastDate: '2026-12-19' });
  assert.equal(core.statsForDate(s, '2026-12-20').today, 0);
  assert.equal(core.statsForDate(s, '2026-12-19').today, 1);
  assert.equal(core.statsForDate(null, '2026-12-19').total, 0);
});

// Fake monospace-ish measure: every character is half the font size wide.
const measureAt = (s, size) => s.length * size * 0.5;
const measure = (size) => (s) => measureAt(s, size);

test('wrapTextLines wraps words and breaks over-wide words', () => {
  const lines = core.wrapTextLines('one two three four', measure(20), 100);
  assert.ok(lines.length > 1);
  for (const l of lines) assert.ok(measureAt(l, 20) <= 100, 'line fits: ' + l);
  assert.equal(lines.join(' '), 'one two three four');

  const longWord = 'x'.repeat(60);
  const broken = core.wrapTextLines('before ' + longWord + ' after', measure(20), 100);
  for (const l of broken) assert.ok(measureAt(l, 20) <= 100, 'broken line fits: ' + l);
  // No characters lost: removing the spaces introduced by breaking
  // reassembles the original text.
  assert.equal(broken.join('').replace(/ /g, ''), ('before' + longWord + 'after'));
  assert.deepEqual(core.breakWord('abcdef', measure(20), 25), ['ab', 'cd', 'ef']);
});

test('fitWorryText shrinks below 16px so a full 280-char worry fits', () => {
  const worry = ('I keep worrying about tomorrow and everything I still have to do. ').repeat(5).slice(0, 280);
  assert.equal(worry.length, 280);
  const fit = core.fitWorryText(worry, measureAt, 300, { maxSize: 40, minSize: 9, maxLines: 8 });
  assert.ok(fit.size < 16, 'font shrinks below the old floor, got ' + fit.size);
  assert.ok(fit.lines.length <= 8);
  for (const l of fit.lines) assert.ok(measureAt(l, fit.size) <= 300);
  assert.equal(fit.lines.join(' ').replace(/\s+/g, ' '), worry.replace(/\s+/g, ' ').trim());

  const short = core.fitWorryText('a small worry', measureAt, 536, { maxSize: 40, minSize: 9, maxLines: 8 });
  assert.equal(short.size, 40);
  assert.deepEqual(short.lines, ['a small worry']);
});

test('fitWorryText keeps every character of a single 280-char word', () => {
  const word = 'y'.repeat(280);
  const fit = core.fitWorryText(word, measureAt, 200, { maxSize: 40, minSize: 9, maxLines: 8 });
  assert.equal(fit.lines.join(''), word);
  for (const l of fit.lines) assert.ok(measureAt(l, fit.size) <= 200);
});

test('activeElapsedMs excludes hidden-tab spans', () => {
  assert.equal(core.activeElapsedMs(0, 10000, []), 10000);
  assert.equal(core.activeElapsedMs(0, 10000, [{ start: 2000, end: 5000 }]), 7000);
  // Ongoing pause (end null) counts up to now.
  assert.equal(core.activeElapsedMs(0, 10000, [{ start: 8000, end: null }]), 8000);
  // Spans outside the window are clamped; result never goes negative.
  assert.equal(core.activeElapsedMs(1000, 3000, [{ start: 0, end: 9000 }]), 0);
  assert.equal(core.activeElapsedMs(5000, 4000, []), 0);
  // A dissolve paused while hidden resumes where it left off.
  const pauses = [{ start: 1000, end: 60000 }];
  assert.equal(core.activeElapsedMs(0, 61000, pauses), 2000);
});

test('releaseMessage scales with total', () => {
  assert.match(core.releaseMessage(1), /first worry/);
  assert.match(core.releaseMessage(5), /5 worries released/);
  assert.match(core.releaseMessage(1234), /1,234/);
  assert.equal(core.formatCount(-3), '0');
});

// --- Stage fitting: one fit for DOM text + particles (desktop B1 fix) ---

// Representative stage-area widths from the card layout: the card is
// min(680px, 100%) with stage padding and card padding subtracted.
const STAGE_CASES = [
  { viewport: 320, stageArea: 256 },
  { viewport: 390, stageArea: 312 },
  { viewport: 1280, stageArea: 598 },
];

const WORRY_280 = ('I keep worrying about tomorrow and everything I still have to do, '
  + 'the bills, the deadlines, the messages I have not answered, and '
  + 'whether I am doing enough for the people I love. It circles back '
  + 'every night and I just want a quiet moment to breathe and let it '
  + 'rest somewhere else for a while tonight please.').slice(0, 279) + '!';

test('stageFitWidth comes from the stage area, never wider than the DOM text box', () => {
  assert.equal(WORRY_280.length, 280);
  for (const { viewport, stageArea } of STAGE_CASES) {
    const domTextWidth = Math.floor(stageArea * core.STAGE_TEXT_WIDTH_FRACTION);
    const w = core.stageFitWidth(stageArea, viewport);
    assert.equal(w, domTextWidth, `viewport ${viewport}`);
    assert.ok(w <= domTextWidth, 'fit width never exceeds DOM text width');
    assert.ok(w <= viewport - 32, 'fit width stays inside the viewport');
  }
  // Desktop no longer collapses to the old empty-node 280px fallback.
  assert.equal(core.stageFitWidth(598, 1280), 550);
  // Capped sensibly on very wide layouts, viewport-capped when the
  // area is unknown (before first layout).
  assert.equal(core.stageFitWidth(4000, 2560), core.STAGE_MAX_FIT_WIDTH);
  assert.equal(core.stageFitWidth(0, 390), 358);
  assert.equal(core.stageFitWidth(0, 1280), core.STAGE_MAX_FIT_WIDTH);
});

test('stageHeightBudget keeps the stage resting height and caps by viewport', () => {
  assert.equal(core.stageHeightBudget(210, 800), 336); // desktop: 42% of 800
  assert.equal(core.stageHeightBudget(180, 844), 340); // phone: capped at 340
  assert.equal(core.stageHeightBudget(118, 390), 163); // short landscape: tight
  assert.equal(core.stageHeightBudget(210, 320), 210); // never below resting height
});

test('fitStageBlock is a single consistent fit: size, lines, line height, block height', () => {
  const fit = core.fitStageBlock(WORRY_280, measureAt, 550, { maxBlockHeight: 336 });
  // DOM rendering and particle sampling both consume exactly these fields.
  assert.equal(fit.width, 550);
  assert.equal(fit.maxWidth, 550 - 24);
  assert.equal(fit.lineHeight, fit.size * core.STAGE_LINE_HEIGHT_RATIO);
  assert.equal(fit.blockHeight, fit.lines.length * fit.lineHeight);
  for (const l of fit.lines) assert.ok(measureAt(l, fit.size) <= fit.maxWidth, 'line fits: ' + l);
  // The DOM text (lines joined with breaks) and the sampled canvas
  // (same lines) both reconstruct the full worry.
  assert.equal(fit.lines.join(' ').replace(/\s+/g, ' '), WORRY_280);
  assert.equal(fit.lines.join('\n').replace(/\s+/g, ' '), WORRY_280);
  assert.ok(fit.lines.length <= 8);
  assert.ok(fit.blockHeight <= 336);
  // Deterministic: recomputing (e.g. on resize mid-dissolve, when the
  // text node is empty) yields the identical fit — no shrink jump.
  assert.deepEqual(core.fitStageBlock(WORRY_280, measureAt, 550, { maxBlockHeight: 336 }), fit);
});

test('fitStageBlock fits a 280-char worry at 320 / 390 / 1280 widths', () => {
  const budgets = { 320: core.stageHeightBudget(180, 568), 390: core.stageHeightBudget(180, 844), 1280: core.stageHeightBudget(210, 800) };
  const sizes = {};
  for (const { viewport, stageArea } of STAGE_CASES) {
    const w = core.stageFitWidth(stageArea, viewport);
    const fit = core.fitStageBlock(WORRY_280, measureAt, w, { maxBlockHeight: budgets[viewport] });
    sizes[viewport] = fit.size;
    assert.equal(fit.lines.join(' ').replace(/\s+/g, ' '), WORRY_280, `all text kept at ${viewport}`);
    for (const l of fit.lines) assert.ok(measureAt(l, fit.size) <= fit.maxWidth);
    assert.ok(fit.blockHeight <= budgets[viewport], `block clamped at ${viewport}: ${fit.blockHeight} <= ${budgets[viewport]}`);
    assert.equal(fit.blockHeight, fit.lines.length * fit.size * 1.25);
  }
  // Wider stage, larger type — desktop is not stuck at the phone size.
  assert.ok(sizes[1280] > sizes[390], `desktop ${sizes[1280]} > phone ${sizes[390]}`);
  assert.ok(sizes[390] >= sizes[320]);
});

// W is the widest common glyph; measure it realistically.
const measureW = (s, size) => [...s].reduce((sum, ch) => sum + (ch === 'W' ? 0.94 : ch === ' ' ? 0.3 : 0.5) * size, 0);

test('fitStageBlock keeps every character of 280xW and clamps its block height', () => {
  const word = 'W'.repeat(280);
  for (const { viewport, stageArea } of STAGE_CASES) {
    const w = core.stageFitWidth(stageArea, viewport);
    const budget = core.stageHeightBudget(viewport === 1280 ? 210 : 180, viewport === 1280 ? 800 : 844);
    const fit = core.fitStageBlock(word, measureW, w, { maxBlockHeight: budget });
    assert.equal(fit.lines.join(''), word, `no W lost at ${viewport}`);
    for (const l of fit.lines) assert.ok(measureW(l, fit.size) <= fit.maxWidth, `line fits at ${viewport}`);
    assert.ok(fit.blockHeight <= budget, `height clamped at ${viewport}: ${fit.blockHeight} <= ${budget}`);
  }
});

test('fitStageBlock shrinks the font to meet a tight height budget (short screens)', () => {
  const roomy = core.fitStageBlock(WORRY_280, measureAt, 550, { maxBlockHeight: 336 });
  const tight = core.fitStageBlock(WORRY_280, measureAt, 550, { maxBlockHeight: 150 });
  assert.ok(tight.blockHeight <= 150, `tight block ${tight.blockHeight} <= 150`);
  assert.ok(tight.size < roomy.size, 'font shrinks for the tight budget');
  assert.equal(tight.lines.join(' ').replace(/\s+/g, ' '), WORRY_280);
  // Even an impossible budget keeps every character at the smallest size.
  const impossible = core.fitStageBlock('W'.repeat(280), measureW, 235, { maxBlockHeight: 40 });
  assert.equal(impossible.size, 9);
  assert.equal(impossible.lines.join(''), 'W'.repeat(280));
});

test('orbitStateAt: slow start, accelerating spin, gravity collapse', () => {
  const a = core.orbitStateAt(0);
  const b = core.orbitStateAt(0.25);
  const c = core.orbitStateAt(0.5);
  const d = core.orbitStateAt(0.75);
  const e = core.orbitStateAt(1);
  assert.equal(a.rotation, 0);
  assert.equal(a.radiusFactor, 1);
  assert.equal(a.alpha, 1);
  // Each quarter turns more than the one before: acceleration.
  assert.ok(b.rotation - a.rotation < c.rotation - b.rotation);
  assert.ok(c.rotation - b.rotation < d.rotation - c.rotation);
  assert.ok(d.rotation - c.rotation < e.rotation - d.rotation);
  // Radius only collapses; letters stay readable early, gone at the end.
  assert.ok(b.radiusFactor > 0.85);
  assert.ok(c.radiusFactor < b.radiusFactor && d.radiusFactor < c.radiusFactor);
  assert.ok(e.radiusFactor < 0.1);
  assert.equal(e.alpha, 0);
  assert.ok(e.stretch > d.stretch && d.stretch > 1);
  assert.equal(core.SPIN_MS, 13000);
  assert.ok(core.ORBIT_PERIOD_MS >= 13000 && core.ORBIT_PERIOD_MS <= 15000, '13-15s typing revolution');
  assert.ok(core.SPIN_MS >= 12000 && core.SPIN_MS <= 14000, '~13s gravity pull');
  assert.ok(core.DARK_MS >= 1400, 'darkness holds, not immediately');
  assert.ok(core.BLAST_MS >= 1600, 'flash blooms/fades slowly');
  const totalMs = core.SPIN_MS + core.CRUSH_MS + core.DARK_MS + core.BLAST_MS;
  assert.ok(totalMs >= 15000 && totalMs <= 18000, 'whole Enter sequence 15-18s');
});

test('globeOrbitPoint: front is large/bright, back is small/dim/behind', () => {
  const front = core.globeOrbitPoint(0, 130, 46);
  assert.equal(front.x, 0);
  assert.equal(front.y, 46);
  assert.equal(front.depth, 1);
  assert.equal(front.behind, false);
  assert.ok(Math.abs(front.rotation) < 1e-9); // upright across the front
  const back = core.globeOrbitPoint(Math.PI, 130, 46);
  assert.ok(Math.abs(back.x) < 1e-9);
  assert.equal(back.y, -46);
  assert.equal(back.depth, -1);
  assert.equal(back.behind, true);
  assert.ok(front.scale > back.scale, 'front letters larger');
  assert.ok(front.alpha > back.alpha, 'front letters brighter');
  assert.equal(front.alpha, 1);
  const side = core.globeOrbitPoint(Math.PI / 2, 130, 46);
  assert.equal(side.x, 130);
  assert.ok(Math.abs(side.y) < 1e-9);
  assert.ok(side.scale > back.scale && side.scale < front.scale);
});

test('idleOrbitPhase: one calm revolution per ORBIT_PERIOD_MS', () => {
  assert.equal(core.idleOrbitPhase(0), 0);
  assert.ok(Math.abs(core.idleOrbitPhase(core.ORBIT_PERIOD_MS) - Math.PI * 2) < 1e-9);
  assert.ok(Math.abs(core.idleOrbitPhase(core.ORBIT_PERIOD_MS / 2) - Math.PI) < 1e-9);
  assert.equal(core.idleOrbitPhase(-100), 0);
});

test('orbitPhiForArc: even arc spacing on the flat disc-plane ellipse', () => {
  const rx = 130;
  const ry = 26; // flat disc plane: limbs would bunch without this
  assert.equal(core.orbitPhiForArc(0, rx, ry), 0);
  // Signed and monotonic.
  assert.ok(core.orbitPhiForArc(-40, rx, ry) < 0);
  assert.ok(Math.abs(core.orbitPhiForArc(-40, rx, ry) + core.orbitPhiForArc(40, rx, ry)) < 1e-9);
  assert.ok(core.orbitPhiForArc(80, rx, ry) > core.orbitPhiForArc(40, rx, ry));
  // Equal arc steps give near-equal chord spacing front and side:
  // consecutive letters 12px of arc apart stay ~12px apart on screen.
  const chord = (arc) => {
    const a = core.globeOrbitPoint(core.orbitPhiForArc(arc, rx, ry), rx, ry);
    const b = core.globeOrbitPoint(core.orbitPhiForArc(arc + 12, rx, ry), rx, ry);
    return Math.hypot(b.x - a.x, b.y - a.y);
  };
  assert.ok(Math.abs(chord(0) - 12) < 1.5, 'front spacing');
  const sideArc = 150; // near the right limb
  assert.ok(Math.abs(chord(sideArc) - 12) < 2.5, 'limb spacing, no bunching');
});

test('orbitLineSegments: letters replace only their own piece of the gold line', () => {
  const PI = Math.PI;
  // No letters: the whole gold line remains, both halves.
  assert.deepEqual(core.orbitLineSegments([], 0, PI), [[0, PI]]);
  assert.deepEqual(core.orbitLineSegments([], PI, PI * 2), [[PI, PI * 2]]);
  // A short word near front-center (theta = PI/2) gaps only its own
  // wording space; gold remains on both sides of it.
  const short = core.orbitLineSegments([[PI / 2 - 0.1, PI / 2 + 0.1]], 0, PI);
  assert.equal(short.length, 2);
  assert.ok(Math.abs(short[0][1] - (PI / 2 - 0.1)) < 1e-9);
  assert.ok(Math.abs(short[1][0] - (PI / 2 + 0.1)) < 1e-9);
  // Adjacent letter gaps merge into one wording-space gap, and a
  // longer sentence leaves proportionally less gold line.
  const total = (segs) => segs.reduce((sum, s) => sum + (s[1] - s[0]), 0);
  const letters = [[1.2, 1.35], [1.35, 1.5], [1.5, 1.68], [1.68, 1.85]];
  const word = core.orbitLineSegments(letters, 0, PI);
  assert.equal(word.length, 2);
  assert.ok(Math.abs(total(word) - (PI - 0.65)) < 1e-9);
  const sentence = core.orbitLineSegments([[0.35, PI - 0.35]], 0, PI);
  assert.ok(total(sentence) < total(word), 'longer text replaces more line');
  assert.ok(total(sentence) > 0, 'remaining arc stays gold');
  // Gaps wrap around the ellipse seam and clip to the half drawn.
  const wrapped = core.orbitLineSegments([[-0.2, 0.25]], 0, PI);
  assert.deepEqual(wrapped, [[0.25, PI]]);
  const back = core.orbitLineSegments([[-0.2, 0.25]], PI, PI * 2);
  assert.equal(back.length, 1);
  assert.ok(Math.abs(back[0][1] - (PI * 2 - 0.2)) < 1e-9);
  // A gap covering everything leaves no line; junk is ignored.
  assert.deepEqual(core.orbitLineSegments([[0, PI * 2]], 0, PI), []);
  assert.deepEqual(core.orbitLineSegments([[NaN, 1], [2, 1], null], 0, PI), [[0, PI]]);
});

test('releaseOrbitStateAt: starts at idle speed, spins very fast, orbit only tightens', () => {
  const a = core.releaseOrbitStateAt(0);
  assert.equal(a.rotation, 0);
  assert.equal(a.radiusFactor, 1);
  assert.equal(a.alpha, 1);
  // Initial slope matches the idle revolution speed: no jerk on Enter.
  const eps = 0.001;
  const slope = core.releaseOrbitStateAt(eps).rotation / eps;
  const idleSlope = (Math.PI * 2 * core.SPIN_MS) / core.ORBIT_PERIOD_MS;
  assert.ok(Math.abs(slope - idleSlope) < 0.05, `slope ${slope} vs idle ${idleSlope}`);
  const quarters = [0, 0.25, 0.5, 0.75, 1].map((p) => core.releaseOrbitStateAt(p));
  for (let i = 1; i < quarters.length - 1; i++) {
    const prev = quarters[i].rotation - quarters[i - 1].rotation;
    const next = quarters[i + 1].rotation - quarters[i].rotation;
    assert.ok(next > prev, 'each quarter turns more than the last');
  }
  assert.ok(Math.abs(quarters[4].rotation - Math.PI * 2 * 7.5) < 1e-9, 'very fast by the end');
  assert.ok(quarters[1].radiusFactor > 0.95, 'orbit holds early');
  // Uncaptured letters keep orbiting: gravity takes letters one by
  // one (capturePlan), it does not collapse the whole orbit at once.
  assert.ok(quarters[4].radiusFactor > 0.8, 'remaining orbit only tightens');
  assert.equal(quarters[4].alpha, 1);
  assert.ok(quarters[4].stretch > quarters[2].stretch);
});

test('capturePlan: staggered random one-by-one grabs across the spin', () => {
  const plan = core.capturePlan(40, core.seedFromText('I keep worrying about tomorrow'));
  assert.equal(plan.length, 40);
  const starts = plan.map((c) => c.start).sort((a, b) => a - b);
  assert.ok(starts[0] >= 0.04 && starts[0] < 0.15, 'first grab early');
  assert.ok(starts[starts.length - 1] > 0.7 && starts[starts.length - 1] <= 0.84, 'last grab late');
  // Spread out, not all at once: mid-sequence only some are grabbed.
  const grabbedByHalf = plan.filter((c) => c.start < 0.5).length;
  assert.ok(grabbedByHalf > 5 && grabbedByHalf < 35, 'one by one, got ' + grabbedByHalf);
  // Random order: starts are not monotonic in letter order.
  const inOrder = plan.every((c, i) => i === 0 || plan[i - 1].start <= c.start);
  assert.equal(inOrder, false, 'no specific order');
  // Every letter is swallowed before the spin ends.
  for (const c of plan) assert.ok(c.start + c.duration <= 1, 'capture completes in spin');
  // Deterministic per seed.
  assert.deepEqual(core.capturePlan(40, core.seedFromText('I keep worrying about tomorrow')), plan);
  assert.deepEqual(core.capturePlan(0, 1), []);
  assert.equal(core.capturePlan(1, 1).length, 1);
});

test('captureStateAt: resists, stretches, then is dragged in and swallowed', () => {
  const cap = { start: 0.3, duration: 0.2 };
  assert.deepEqual(core.captureStateAt(0.2, cap), { pull: 0, stretch: 1, alpha: 1, swallowed: false });
  const resisting = core.captureStateAt(0.3 + 0.2 * 0.2, cap);
  assert.ok(resisting.pull < 0.05, 'sticks before gravity wins, pull ' + resisting.pull);
  assert.ok(resisting.stretch > 1.3, 'stretching toward the center');
  const dragged = core.captureStateAt(0.3 + 0.2 * 0.7, cap);
  assert.ok(dragged.pull > 0.3 && dragged.pull < 0.85);
  const gone = core.captureStateAt(0.5, cap);
  assert.equal(gone.swallowed, true);
  assert.equal(gone.alpha, 0);
  // Pull only ever increases.
  let prev = -1;
  for (let p = 0; p <= 1; p += 0.05) {
    const s = core.captureStateAt(p, cap);
    assert.ok(s.pull >= prev);
    prev = s.pull;
  }
});

test('releaseSequenceAt: pull, crush, darkness, then fission blast', () => {
  assert.equal(core.releaseSequenceAt(0).phase, 'spin');
  assert.equal(core.releaseSequenceAt(core.SPIN_MS - 1).phase, 'spin');
  assert.equal(core.releaseSequenceAt(core.SPIN_MS).phase, 'crush');
  assert.equal(core.releaseSequenceAt(core.SPIN_MS + core.CRUSH_MS - 1).phase, 'crush');
  assert.equal(core.releaseSequenceAt(core.SPIN_MS + core.CRUSH_MS).phase, 'dark');
  assert.equal(core.releaseSequenceAt(core.SPIN_MS + core.CRUSH_MS + core.DARK_MS - 1).phase, 'dark');
  assert.equal(core.releaseSequenceAt(core.SPIN_MS + core.CRUSH_MS + core.DARK_MS).phase, 'blast');
  assert.equal(
    core.releaseSequenceAt(core.SPIN_MS + core.CRUSH_MS + core.DARK_MS + core.BLAST_MS).phase,
    'done');
  assert.ok(core.SPIN_MS >= 12000 && core.SPIN_MS <= 14000, '~13 seconds of gravity pull');
  assert.ok(core.CRUSH_MS > 0 && core.CRUSH_MS < 2500, 'crush beat');
  assert.ok(core.DARK_MS >= 1400 && core.DARK_MS <= 2000, 'darkness holds before the flash');
  assert.ok(core.BLAST_MS >= 1600 && core.BLAST_MS <= 2200, 'slow flash bloom/fade');
});

test('crushStateAt: words implode into the core, then fission splits outward', () => {
  const start = core.crushStateAt(0);
  const mid = core.crushStateAt(0.4);
  const fission = core.crushStateAt(0.8);
  const end = core.crushStateAt(1);
  assert.equal(start.implode, 0);
  assert.equal(start.fission, 0);
  assert.equal(start.coreRadius, 1);
  // Implosion: core collapses, glyphs compress, brightness climbs.
  assert.ok(mid.coreRadius < start.coreRadius);
  assert.ok(mid.glyphScale < start.glyphScale);
  assert.ok(mid.brightness > start.brightness);
  assert.equal(mid.fission, 0, 'no fission before the crush completes');
  // Fission: streaks split outward while the core stays dense.
  assert.ok(fission.fission > 0 && fission.streakLength > 0);
  assert.ok(end.streakLength > fission.streakLength);
  assert.ok(end.coreRadius < 0.3, 'core stays crushed');
  assert.equal(end.brightness, 1);
});

test('orbitPlan: one ring on the gold line, full ellipse arc, long text shrinks', () => {
  const short = core.orbitPlan('I keep worrying about tomorrow', measureAt, 182);
  assert.equal(short.rings.length, 1);
  assert.equal(short.rings[0].text, 'I keep worrying about tomorrow');
  assert.ok(short.size >= 16, 'readable size, got ' + short.size);
  assert.ok(short.rings[0].width <= short.capacity, 'fits the ellipse arc');

  // ~120 chars: still one ring, readable size, no second line.
  const mediumText = WORRY_280.slice(0, 120).trim();
  const medium = core.orbitPlan(mediumText, measureAt, 182);
  assert.equal(medium.rings.length, 1);
  assert.equal(medium.rings[0].text, mediumText);
  assert.ok(medium.size >= 10, 'medium size readable, got ' + medium.size);
  assert.ok(medium.rings[0].width <= medium.capacity);

  // Full 280 chars: shrinks onto the same single ellipse — every
  // word survives in order, width within the full arc capacity.
  const long = core.orbitPlan(WORRY_280, measureAt, 182);
  assert.equal(long.rings.length, 1, 'never a second line');
  assert.equal(long.rings[0].text, WORRY_280);
  assert.ok(long.rings[0].width <= long.capacity + 1e-9, 'full-arc capacity respected');
  assert.ok(long.size < medium.size, 'longer text, smaller type');
  // Narrow stage (320px phone geometry) still fits 280 on one ring.
  const narrow = core.orbitPlan(WORRY_280, measureAt, 150, 150 * (0.11 / 2.394));
  assert.equal(narrow.rings.length, 1);
  assert.ok(narrow.rings[0].width <= narrow.capacity + 1e-9, 'narrow stage fits');
  // Wider stage earns larger type.
  const wide = core.orbitPlan(WORRY_280, measureAt, 260);
  assert.ok(wide.size > long.size);
  // Capacity is the true ellipse circumference (flat disc line),
  // not a circle's — and a hair of gold line always remains.
  const circ = core.ellipseCircumference(182, 182 * (0.11 / 2.394));
  assert.ok(Math.abs(long.capacity - circ * 0.985) < 1e-9);
  assert.ok(circ < Math.PI * 2 * 182 * 0.75, 'flat ellipse, not a circle');
});

test('orbitPlan: a single 280-char word stays whole on the one ring', () => {
  const word = 'y'.repeat(280);
  const plan = core.orbitPlan(word, measureAt, 182);
  assert.equal(plan.rings.length, 1);
  assert.equal(plan.rings[0].text, word);
  assert.ok(plan.rings[0].width <= plan.capacity + 1e-9);
  assert.deepEqual(core.orbitPlan('', measureAt, 182).rings.map((r) => r.text), ['']);
});

/* Manifest plugin */
test('manifest prompts rotate and wrap', () => {
  assert.equal(core.manifestPromptAt(0), core.MANIFEST_PROMPTS[0]);
  assert.equal(core.manifestPromptAt(core.MANIFEST_PROMPTS.length), core.MANIFEST_PROMPTS[0]);
  assert.equal(core.manifestPromptAt(-1), core.MANIFEST_PROMPTS[core.MANIFEST_PROMPTS.length - 1]);
});

test('liftPlan staggers letters one by one, deterministic per seed', () => {
  const plan = core.liftPlan(20, 42);
  assert.equal(plan.length, 20);
  assert.deepEqual(core.liftPlan(20, 42), plan);
  for (const l of plan) {
    assert.ok(l.start >= 0.015 && l.start <= 0.54);
    assert.ok(l.duration >= 0.10 && l.duration <= 0.14);
    // All letters are stars before the burst climax.
    assert.ok(l.start + l.duration <= 0.70);
  }
  // Stars in every direction: above AND below the orbit.
  assert.ok(plan.some((l) => l.starDy < -0.5), 'stars above');
  assert.ok(plan.some((l) => l.starDy > 0.5), 'stars below');
  assert.ok(plan.some((l) => l.starDx < -0.5), 'stars left');
  assert.ok(plan.some((l) => l.starDx > 0.5), 'stars right');
  // Slow birth: one, then two, gradually building — few stars
  // early, many more later (not all at once).
  const bornBy = (p) => plan.filter((l) => l.start <= p).length;
  assert.ok(bornBy(0.10) <= 3, 'sparse first stars, got ' + bornBy(0.10));
  assert.ok(bornBy(0.30) > bornBy(0.10));
  assert.ok(bornBy(0.54) === 20);
  const starts = new Set(plan.map((l) => l.start.toFixed(4)));
  assert.ok(starts.size > 10, 'organic stagger, not all at once');
  assert.deepEqual(core.liftPlan(0, 1), []);
  assert.equal(core.liftPlan(1, 1).length, 1);
});

test('liftStateAt: glyph becomes star, never vanishes abruptly', () => {
  const lift = { start: 0.2, duration: 0.2 };
  assert.deepEqual(core.liftStateAt(0.1, lift),
    { lift: 0, glyphAlpha: 1, starAlpha: 0, risen: false });
  const mid = core.liftStateAt(0.3, lift);
  assert.ok(mid.lift > 0 && mid.lift < 1);
  assert.ok(mid.glyphAlpha > 0 && mid.starAlpha > 0, 'crossfade mid-rise');
  const done = core.liftStateAt(0.5, lift);
  assert.equal(done.lift, 1);
  assert.equal(done.glyphAlpha, 0);
  assert.equal(done.starAlpha, 1);
  assert.equal(done.risen, true);
  assert.equal(core.liftStateAt(0.5, null).glyphAlpha, 1);
});

test('manifestSendStateAt: calm rotation, dawn only late', () => {
  const start = core.manifestSendStateAt(0);
  assert.equal(start.rotation, 0);
  assert.equal(start.dawn, 0);
  assert.equal(core.manifestSendStateAt(0.45).dawn, 0);
  const end = core.manifestSendStateAt(1);
  assert.equal(end.dawn, 1);
  assert.equal(end.bloom, 1);
  // Calm: about one revolution across the longer 16.5s send.
  assert.equal(core.MANIFEST_SEND_MS, 16500);
  assert.ok(end.rotation < Math.PI * 2 * 1.2);
  assert.ok(core.manifestSendStateAt(0.7).dawn > 0);
  assert.ok(core.manifestSendStateAt(0.7).dawn < 1);
});

test('manifest climax: lift, converge, burst, settle beats', () => {
  // Nothing climactic while letters are still lifting.
  const lift = core.manifestSendStateAt(0.4);
  assert.equal(lift.converge, 0);
  assert.equal(lift.burstQ, 0);
  assert.equal(lift.settle, 0);
  // Converge accelerates (ease-in): halfway in raw progress is
  // well under halfway in eased progress, full at the burst.
  const mid = core.manifestSendStateAt(
    (core.MANIFEST_CONVERGE_START + core.MANIFEST_BURST_AT) / 2);
  assert.ok(mid.convergeRaw > 0.45 && mid.convergeRaw < 0.55);
  assert.ok(mid.converge < mid.convergeRaw * 0.4, 'accelerating');
  assert.equal(mid.burstQ, 0);
  const burst = core.manifestSendStateAt(core.MANIFEST_BURST_AT);
  assert.equal(burst.converge, 1);
  assert.equal(burst.burstQ, 0);
  // Flash envelope blooms after the burst, then decays to zero.
  const flash = core.manifestSendStateAt(core.MANIFEST_BURST_AT + 0.04);
  assert.ok(flash.burstEnvelope > 0.6);
  assert.ok(flash.ring > 0 && flash.ring < 1);
  const end = core.manifestSendStateAt(1);
  assert.equal(end.burstQ, 1);
  assert.equal(end.burstEnvelope, 0);
  assert.equal(end.ring, 1);
  assert.equal(end.settle, 1);
  // Settle only in the final stretch, monotonic.
  assert.equal(core.manifestSendStateAt(core.MANIFEST_SETTLE_START).settle, 0);
  assert.ok(core.manifestSendStateAt(0.93).settle > 0);
  assert.ok(core.manifestSendStateAt(0.93).settle < 1);
});

test('manifestStarPlan: deterministic sky, every direction, slow birth', () => {
  const plan = core.manifestStarPlan(90, 7);
  assert.equal(plan.length, 90);
  assert.deepEqual(core.manifestStarPlan(90, 7), plan);
  assert.deepEqual(core.manifestStarPlan(0, 7), []);
  // Above AND below the orbit, all around — not only above.
  assert.ok(plan.filter((s) => s.dy < -0.4).length >= 15, 'stars above');
  assert.ok(plan.filter((s) => s.dy > 0.4).length >= 15, 'stars below');
  assert.ok(plan.some((s) => s.dx < -1) && plan.some((s) => s.dx > 1));
  // Slow staggered birth: one, then two, gradually building.
  const bornBy = (p) => plan.filter((s) => s.birth <= p).length;
  assert.ok(bornBy(0.08) <= 4, 'first stars sparse, got ' + bornBy(0.08));
  assert.ok(bornBy(0.35) > bornBy(0.08) * 2, 'building');
  assert.equal(bornBy(0.82), 90);
  for (const s of plan) assert.ok(s.birth >= 0 && s.birth <= 0.82);
  for (const star of plan) {
    assert.ok(star.size >= 0.7 && star.size <= 2.4);
    assert.ok(Math.abs(star.dx) <= 3.8 && Math.abs(star.dy) <= 3.8);
  }
});

test('manifestRevealAt: one word per completed breath, in order', () => {
  const cycle = core.cycleDurationMs();
  const before = core.manifestRevealAt(0);
  assert.deepEqual(before.words.map((w) => w.word), ['Universe', 'heard', 'you']);
  assert.ok(before.words.every((w) => w.opacity === 0), 'starts invisible');
  assert.equal(before.revealedCount, 0);
  // Mid breath 1: still invisible.
  assert.equal(core.manifestRevealAt(cycle - 1).revealedCount, 0);
  // Breath 1 complete + fade: only "Universe".
  const one = core.manifestRevealAt(cycle + 1600);
  assert.equal(one.words[0].opacity, 1);
  assert.equal(one.words[1].opacity, 0);
  assert.equal(one.words[2].opacity, 0);
  // Breath 2 complete + fade: "Universe heard".
  const two = core.manifestRevealAt(cycle * 2 + 1600);
  assert.equal(two.words[0].opacity, 1);
  assert.equal(two.words[1].opacity, 1);
  assert.equal(two.words[2].opacity, 0);
  // Breath 3 complete: "you" begins, then full line.
  const threeStart = core.manifestRevealAt(cycle * 3);
  assert.equal(threeStart.words[2].opacity, 0);
  const full = core.manifestRevealAt(cycle * 3 + 1600);
  assert.ok(full.words.every((w) => w.opacity === 1));
  assert.equal(full.complete, true);
  assert.equal(full.revealedCount, 3);
  // Words stay revealed (never fade back out).
  assert.equal(core.manifestRevealAt(cycle * 9).complete, true);
});

test('manifestMessage counts wishes, ritual wording only', () => {
  assert.match(core.manifestMessage(1), /first wish/);
  assert.match(core.manifestMessage(5), /5 wishes/);
  assert.ok(!/guarantee|will come true|granted/i.test(core.manifestMessage(60)));
});

test('releaseRevealAt: "Let it go", one word per completed breath', () => {
  const cycle = core.cycleDurationMs();
  const before = core.releaseRevealAt(0);
  assert.deepEqual(before.words.map((w) => w.word), ['Let', 'it', 'go']);
  assert.ok(before.words.every((w) => w.opacity === 0), 'starts invisible');
  assert.equal(core.releaseRevealAt(cycle - 1).revealedCount, 0);
  const one = core.releaseRevealAt(cycle + 1600);
  assert.deepEqual(one.words.map((w) => w.opacity), [1, 0, 0]);
  const two = core.releaseRevealAt(cycle * 2 + 1600);
  assert.deepEqual(two.words.map((w) => w.opacity), [1, 1, 0]);
  assert.equal(core.releaseRevealAt(cycle * 3).words[2].opacity, 0);
  const full = core.releaseRevealAt(cycle * 3 + 1600);
  assert.ok(full.words.every((w) => w.opacity === 1));
  assert.equal(full.complete, true);
  assert.equal(full.revealedCount, 3);
  // Identical timing to Manifest reveal, word for word.
  for (const t of [0, cycle, cycle + 800, cycle * 2 + 800, cycle * 3 + 800]) {
    assert.deepEqual(
      core.releaseRevealAt(t).words.map((w) => w.opacity),
      core.manifestRevealAt(t).words.map((w) => w.opacity));
  }
});
