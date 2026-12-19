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
