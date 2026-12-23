// Integration check: minimizing the app stops all sound and
// interrupts the sequence; returning restarts from a clean ready
// state with sound able to play again (Release and Manifest).
// Run: node test/visibility.integration.mjs
// Requires Playwright + Chromium; skips cleanly if unavailable.
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

let chromium = null;
try {
  ({ chromium } = await import('playwright'));
} catch (e) {
  try {
    ({ chromium } = await import(
      '/home/hatch/workspace/rework/VID--verified-ID/node_modules/playwright/index.mjs'));
  } catch (e2) { /* unavailable */ }
}
if (!chromium) {
  console.log('SKIP visibility integration: Playwright unavailable');
  process.exit(0);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const url = 'file://' + path.join(here, '..', 'index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await chromium.launch({
  args: ['--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));

// Instrument oscillators + capture the AudioContext before app code runs.
await page.addInitScript(() => {
  window.__audio = { ctx: null, started: 0, stopCalls: 0, live: new Set() };
  const AC = window.AudioContext;
  window.AudioContext = function () {
    const ctx = new AC();
    window.__audio.ctx = ctx;
    const create = ctx.createOscillator.bind(ctx);
    ctx.createOscillator = function () {
      const osc = create();
      const start = osc.start.bind(osc);
      const stop = osc.stop.bind(osc);
      osc.start = function (t) {
        window.__audio.started += 1;
        window.__audio.live.add(osc);
        return start(t);
      };
      osc.stop = function (t) {
        window.__audio.stopCalls += 1;
        if (!t) window.__audio.live.delete(osc); // immediate stop
        return stop(t);
      };
      osc.addEventListener('ended', () => window.__audio.live.delete(osc));
      return osc;
    };
    return ctx;
  };
});

const audioState = () => page.evaluate(() => ({
  ctxState: window.__audio.ctx ? window.__audio.ctx.state : 'none',
  started: window.__audio.started,
  live: window.__audio.live.size,
}));
const setHidden = hidden => page.evaluate(h => {
  Object.defineProperty(document, 'hidden', { value: h, configurable: true });
  Object.defineProperty(document, 'visibilityState', {
    value: h ? 'hidden' : 'visible', configurable: true,
  });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);
const uiState = () => page.evaluate(() => ({
  inputDisabled: document.getElementById('worryInput').disabled,
  btnDisabled: document.getElementById('releaseBtn').disabled,
  breathHidden: document.getElementById('breathWrap').hidden,
  status: document.getElementById('status').textContent,
}));

await page.goto(url);
await page.click('#chooseRelease'); // opening choice -> Release
await page.click('#soundToggle'); // Sound on (user gesture)
await sleep(300);

// --- Release: minimize mid-hum ---
await page.fill('#worryInput', 'a heavy worry');
await page.click('#releaseBtn');
await sleep(1500);
let a = await audioState();
assert.ok(a.started >= 6, `hum oscillators started (${a.started})`);
assert.ok(a.live > 0, 'oscillators live during release');
const startedBeforeHide = a.started;

await setHidden(true);
await sleep(400);
a = await audioState();
assert.equal(a.live, 0, 'all oscillators stopped on hidden');
assert.equal(a.ctxState, 'suspended', 'context suspended on hidden');
let ui = await uiState();
assert.equal(ui.inputDisabled, false, 'input re-enabled after interrupt');
assert.equal(ui.btnDisabled, false, 'button re-enabled after interrupt');
await sleep(1500);
a = await audioState();
assert.equal(a.started, startedBeforeHide, 'nothing scheduled while hidden');

await setHidden(false);
await sleep(500);
a = await audioState();
assert.equal(a.ctxState, 'running', 'context resumed on visible');
ui = await uiState();
assert.match(ui.status, /Welcome back/, 'welcome-back announcement');

// Restart cleanly: a second release plays sound again, exactly
// one hum (6 partials), no double-play from the interrupted run.
await page.fill('#worryInput', 'another worry');
await page.click('#releaseBtn');
await sleep(1200);
a = await audioState();
assert.equal(a.live, 6, `exactly one hum after restart (live=${a.live})`);
await setHidden(true);
await sleep(300);
await setHidden(false);
await sleep(400);

// --- Manifest: minimize mid-send ---
await page.click('#modeToggle');
await page.fill('#worryInput', 'a quiet wish');
await page.click('#releaseBtn');
await sleep(1500);
a = await audioState();
assert.ok(a.live > 0, 'manifest tones live during send');
const manifestStarted = a.started;
await setHidden(true);
await sleep(400);
a = await audioState();
assert.equal(a.live, 0, 'manifest oscillators stopped on hidden');
assert.equal(a.ctxState, 'suspended', 'context suspended (manifest)');
ui = await uiState();
assert.equal(ui.inputDisabled, false, 'input re-enabled (manifest)');
await sleep(1200);
a = await audioState();
assert.equal(a.started, manifestStarted, 'nothing scheduled while hidden (manifest)');
await setHidden(false);
await sleep(500);
a = await audioState();
assert.equal(a.ctxState, 'running', 'context resumed (manifest)');

// pagehide also silences.
await page.fill('#worryInput', 'one more wish');
await page.click('#releaseBtn');
await sleep(1200);
a = await audioState();
assert.ok(a.live > 0, 'tones live before pagehide');
await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
await sleep(400);
a = await audioState();
assert.equal(a.live, 0, 'pagehide stops all oscillators');

// --- Breathing reveal interrupt (reduced motion reaches
// breathing fast): minimize mid-breathing in each mode hides
// the reveal + lungs and restarts clean. ---
const rmContext = await browser.newContext({
  viewport: { width: 412, height: 915 }, reducedMotion: 'reduce',
});
const rm = await rmContext.newPage();
rm.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
rm.on('pageerror', e => errors.push(String(e)));
const rmSetHidden = hidden => rm.evaluate(h => {
  Object.defineProperty(document, 'hidden', { value: h, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);
const rmState = () => rm.evaluate(() => ({
  inputDisabled: document.getElementById('worryInput').disabled,
  breathHidden: document.getElementById('breathWrap').hidden,
  releaseRevealHidden: document.getElementById('releaseReveal').hidden,
  manifestRevealHidden: document.getElementById('manifestReveal').hidden,
  pauseHidden: document.getElementById('breathePause').hidden,
  status: document.getElementById('status').textContent,
}));
await rm.goto(url);
await rm.click('#chooseRelease');
await rm.fill('#worryInput', 'a heavy worry');
await rm.click('#releaseBtn');
await sleep(2200); // fade, then held line + Ready gate
let rmUi = await rmState();
assert.equal(rmUi.pauseHidden, false, 'release Ready gate showing');
assert.equal(rmUi.breathHidden, true, 'lungs hidden until Ready (release)');
await sleep(1500); // breathing must NOT start on its own
rmUi = await rmState();
assert.equal(rmUi.breathHidden, true, 'breathing waits for Ready tap');
await rm.click('#readyBtn');
await sleep(700); // breathing + "Let it go" reveal
rmUi = await rmState();
assert.equal(rmUi.breathHidden, false, 'release breathing showing');
assert.equal(rmUi.releaseRevealHidden, false, 'release reveal showing');
assert.equal(rmUi.manifestRevealHidden, true, 'manifest reveal stays hidden');
await rmSetHidden(true);
await sleep(400);
rmUi = await rmState();
assert.equal(rmUi.breathHidden, true, 'lungs hidden on minimize (release)');
assert.equal(rmUi.releaseRevealHidden, true, 'release reveal hidden on minimize');
assert.equal(rmUi.inputDisabled, false, 'input re-enabled (release breathing)');
await rmSetHidden(false);
await sleep(400);
rmUi = await rmState();
assert.match(rmUi.status, /Welcome back/, 'welcome back (release breathing)');

await rm.click('#modeToggle');
await rm.fill('#worryInput', 'a quiet wish');
await rm.click('#releaseBtn');
await sleep(2200); // fade, then held line + Ready gate
rmUi = await rmState();
assert.equal(rmUi.pauseHidden, false, 'manifest Ready gate showing');
assert.equal(rmUi.breathHidden, true, 'lungs hidden until Ready (manifest)');
await rm.click('#readyBtn');
await sleep(700); // breathing + reveal
rmUi = await rmState();
assert.equal(rmUi.breathHidden, false, 'manifest breathing showing');
assert.equal(rmUi.manifestRevealHidden, false, 'manifest reveal showing');
assert.equal(rmUi.releaseRevealHidden, true, 'release reveal stays hidden');
assert.equal(rmUi.pauseHidden, true, 'pause line gone once breathing starts');
await rmSetHidden(true);
await sleep(400);
rmUi = await rmState();
assert.equal(rmUi.breathHidden, true, 'lungs hidden on minimize (manifest)');
assert.equal(rmUi.manifestRevealHidden, true, 'manifest reveal hidden on minimize');
assert.equal(rmUi.inputDisabled, false, 'input re-enabled (manifest breathing)');
await rmSetHidden(false);
await sleep(400);
await rmContext.close();

assert.deepEqual(errors, [], 'no console/page errors: ' + errors.join('; '));
await browser.close();
console.log('PASS visibility integration: Release + Manifest stop on '
  + 'hidden/pagehide, nothing scheduled while hidden, clean restart '
  + 'with sound on visible, no double-play, breathing reveals '
  + 'interrupt cleanly in both modes.');
