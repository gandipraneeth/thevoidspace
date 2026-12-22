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
