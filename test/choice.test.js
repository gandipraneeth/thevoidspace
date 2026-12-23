const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

test('opening screen: choosing state with the two exact options', () => {
  assert.match(html, /<body class="choosing">/);
  assert.match(html, /id="chooseRelease"[^>]*>[\s\S]*?Release a worry/);
  assert.match(html, /id="chooseManifest"[^>]*>[\s\S]*?>Manifest</);
  assert.match(html, /role="group" aria-label="Choose Release or Manifest"/);
});

test('choice layer hides mode UI only while choosing', () => {
  assert.match(css, /body\.choosing #worryForm/);
  assert.match(css, /body\.choosing \.choice-row \{[^}]*display: flex/);
  assert.match(css, /\.choice-row \{ display: none; \}/);
});

test('opening options stack vertically over a full-screen blur', () => {
  // Up/down at every width, never side by side.
  assert.match(css, /body\.choosing \.choice-row \{[\s\S]*?flex-direction: column/);
  assert.match(css, /body\.choosing \.choice-row \{[\s\S]*?width: min\(340px, 100%\)/);
  assert.match(css, /\.choice-btn \{[\s\S]*?width: 100%/);
  assert.doesNotMatch(css, /flex-wrap: wrap;[\s\S]{0,80}choice/);
  // Baked-pixel blur (no CSS filter) held while choosing.
  assert.match(js, /choiceBlurSnapshot = makeBlurSnapshot\(0\.42, 16\)/);
  assert.match(js, /classList\.contains\('choosing'\) && choiceBlurSnapshot/);
  assert.match(js, /ctx\.drawImage\(choiceBlurSnapshot, 0, 0, viewW, viewH\)/);
});

test('entering a mode is a smooth blur-out transition', () => {
  assert.match(js, /classList\.add\('choice-leaving'\)/);
  assert.match(js, /classList\.add\('entering-mode'\)/);
  assert.match(js, /choiceBlurFadeStart = performance\.now\(\)/);
  assert.match(css, /body\.choice-leaving \.choice-btn\.choice-selected/);
  assert.match(css, /@keyframes voidEnter/);
  assert.match(css, /body\.entering-mode #worryForm/);
  // Reduced motion: immediate entry, no animation.
  assert.match(js, /if \(reducedMotion\) \{[\s\S]*?classList\.remove\('choosing'\);[\s\S]*?setMode\(manifest\);[\s\S]*?return;/);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*?\.breathe-pause \{ animation: none; \}/);
});

test('tapping an option enters the existing mode unchanged', () => {
  assert.match(js, /chooseRelease\.addEventListener\('click', function \(\) \{ enterMode\(false\); \}\)/);
  assert.match(js, /chooseManifest\.addEventListener\('click', function \(\) \{ enterMode\(true\); \}\)/);
  // enterMode delegates to the pre-existing setMode flow.
  assert.match(js, /function enterMode\(manifest\) \{[\s\S]*?setMode\(manifest\);/);
});

test('quiet switching: between modes and back to choices', () => {
  assert.match(html, /id="modeToggle"/);
  assert.match(html, /id="choiceBack"[^>]*>Back to choices</);
  assert.match(js, /choiceBack\.addEventListener\('click', backToChoices\)/);
  assert.match(js, /function backToChoices\(\) \{[\s\S]*?classList\.add\('choosing'\)/);
  // Busy sequences cannot be interrupted by switching.
  assert.match(js, /function enterMode\(manifest\) \{\s*if \(choiceTransitioning\) return;[\s\S]*?busy = false;/);
  assert.match(js, /function backToChoices\(\) \{\s*if \(busy \|\| choiceTransitioning\) return;/);
});

test('choice screen is responsive and reduced-motion safe', () => {
  assert.match(css, /body\.choosing \.choice-row \{[\s\S]*?flex-direction: column/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.choice-btn \{ transition: none; \}/);
  assert.match(css, /\.choice-btn:focus-visible/);
  assert.match(css, /min-height: 72px/);
});

test('both modes pause on a breathe line before breathing', () => {
  assert.match(html, /id="breathePause"[^>]*hidden><p class="breathe-pause-line">Now, it&rsquo;s time to breathe\.<\/p><button id="readyBtn"[^>]*>Ready<\/button>/);
  // Ready gate: breathing starts only on the Ready tap, both modes.
  assert.match(js, /function startBreathing\(\) \{[\s\S]*?breathWrap\.hidden = true;[\s\S]*?showBreatheReady\(false\);/);
  assert.match(js, /function startManifestBreathing\(\) \{[\s\S]*?breathWrap\.hidden = true;[\s\S]*?showBreatheReady\(true\);/);
  assert.match(js, /readyBtn\.addEventListener\('click'[\s\S]*?beginManifestBreathing\(\);[\s\S]*?beginReleaseBreathing\(\);/);
  // Reveals still timed from breathing start, one word per breath.
  assert.match(js, /function beginReleaseBreathing\(\) \{[\s\S]*?releaseRevealAt\(elapsed\)/);
  assert.match(js, /function beginManifestBreathing\(\) \{[\s\S]*?manifestRevealAt\(elapsed\)/);
  // Interruption (minimize) hides the pause line too.
  assert.match(js, /if \(breathePause\) breathePause\.hidden = true;/);
});

test('opening options: middle, slim non-color borders, grow/merge on tap', () => {
  // Stacked pair lifted into the middle of the screen.
  assert.match(css, /body\.choosing \.choice-row \{[\s\S]*?top: -124px/);
  // Normal slim grey border, no color.
  assert.match(css, /\.choice-btn \{[\s\S]*?border: 1px solid rgba\(255, 255, 255, 0\.32\)/);
  // No initial autofocus outline thickening the first border.
  assert.doesNotMatch(js, /chooseRelease\.focus\(\);\s*else input\.focus/);
  // Tap: outer border expands to the phone-frame outline and the
  // word travels to the gold orbit line (aligned, not drifting up).
  assert.match(js, /selected\.classList\.add\('choice-selected'\)/);
  assert.match(html, /id="choiceFrame"/);
  assert.match(html, /id="choiceWord"/);
  assert.match(js, /width: \(window\.innerWidth - 20\) \+ 'px'/);
  assert.match(js, /height: \(window\.innerHeight - 20\) \+ 'px'/);
  assert.match(js, /const orbitY = c\.y \+ c\.r \* DISC_ORBIT_Y;/);
  assert.match(css, /#choiceFrame \{[\s\S]*?position: fixed/);
  assert.match(css, /body\.choice-leaving \.choice-btn:not\(\.choice-selected\)/);
  // Reduced motion: grow/merge animations off (immediate entry in JS).
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*?\.choice-selected \.choice-title,[\s\S]*?animation: none/);
});

test('release reveal: "Let it go" shares the manifest reveal line', () => {
  // Both reveals live in the same breath-wrap slot, same class.
  assert.match(html, /id="releaseReveal" class="breath-reveal"[^>]*hidden><span class="reveal-word">Let<\/span> <span class="reveal-word">it<\/span> <span class="reveal-word">go<\/span>/);
  assert.match(html, /id="manifestReveal" class="breath-reveal"[^>]*hidden><span class="reveal-word">Universe<\/span> <span class="reveal-word">heard<\/span> <span class="reveal-word">you<\/span>/);
  assert.match(css, /\.breath-reveal \{/);
  assert.match(css, /\.breath-wrap:has\(\.breath-reveal:not\(\[hidden\]\)\) \{/);
  // Lung-line glow stays Manifest-only; Release linework unchanged.
  assert.match(css, /\.breath-wrap:has\(#manifestReveal:not\(\[hidden\]\)\) \.lung-expand \.lung-line/);
  // Release breathing drives the reveal and holds the full line.
  assert.match(js, /function beginReleaseBreathing\(\) \{[\s\S]*?releaseReveal\.hidden = false;[\s\S]*?core\.releaseRevealAt\(elapsed\)/);
  assert.match(js, /const total = breathTotal; \/\/ then the growing reveal finale/);
  assert.match(js, /if \(announcedWords === 3\) announce\('Let it go\.'\);/);
  // Reveal hides on finish and on minimize-reset; closing line stays.
  assert.match(js, /function finishRelease\(\) \{[\s\S]*?releaseReveal\.hidden = true;[\s\S]*?closingLine\.textContent = core\.closingAt\(closingIndex\);[\s\S]*?backToChoices\(\);/);
  assert.match(js, /if \(releaseReveal\) releaseReveal\.hidden = true;\s*if \(typeof manifestReveal/);
});

test('reveal finale: line grows 6.5s over darkening blur, then choice screen', () => {
  assert.match(html, /id="revealFinale" class="reveal-finale" hidden><p id="revealFinaleLine"/);
  // Manifest finale is written by starlight; Release keeps popup line.
  assert.match(html, /id="starWriting" class="star-writing"[^>]*aria-label="Universe heard you, written in starlight" hidden/);
  assert.match(html, /id="starPen"/);
  assert.match(js, /const STAR_LETTERS = \[/);
  assert.match(js, /function startStarWriting\(generation\)/);
  assert.match(js, /STAR_FLY_MS = 700/);
  assert.match(js, /STAR_WRITE_MS = 3400/);
  assert.match(js, /strokeDashoffset/);
  assert.match(js, /spawnSparkle\(penX, penY/);
  assert.match(js, /if \(manifest && !reducedMotion\) startStarWriting\(sequenceGeneration\);/);
  assert.match(css, /\.star-write-core \{ stroke: #fff6df;/);
  assert.match(css, /@keyframes starFinaleGrow/);
  // Minimize/finish stop the pen and clear sparkles.
  assert.match(js, /function stopStarWriting\(\) \{[\s\S]*?cancelAnimationFrame\(starWriteRaf\)/);
  assert.ok((js.match(/stopStarWriting\(\);/g) || []).length >= 6);
  assert.match(js, /const REVEAL_FINALE_MS = 6500;/);
  assert.match(js, /function startRevealFinale\(manifest\) \{[\s\S]*?manifest \? 'Universe heard you' : 'Let it go'/);
  assert.match(js, /else startRevealFinale\(false\);/);
  assert.match(js, /else startRevealFinale\(true\);/);
  assert.match(css, /@keyframes finaleGrow \{[\s\S]*?scale\(1\.22\)/);
  assert.match(css, /@keyframes finaleDark \{[\s\S]*?rgba\(0,0,0,0\.96\)/);
  // Both finishes return to choices, never the typing screen.
  assert.match(js, /function finishRelease\(\) \{[\s\S]*?backToChoices\(\);\s*\}/);
  assert.match(js, /function finishManifest\(\) \{[\s\S]*?backToChoices\(\);\s*\}/);
  // Minimize hides finale + Ready gate cleanly.
  assert.match(js, /readyMode = null;\s*stopStarWriting\(\);\s*if \(revealFinale\)/);
});

test('preview build strips the service worker', () => {
  const builder = fs.readFileSync(
    path.join(root, 'scripts', 'build-preview.mjs'), 'utf8');
  assert.match(builder, /serviceWorker\.register/);
  assert.match(builder, /no service worker/);
});

test('manifest climax: converge star, burst, settle, tones', () => {
  // Letters converge into the star point above the hole.
  assert.match(js, /function manifestStarPoint\(c\) \{[\s\S]*?c\.y - c\.r \* 1\.55/);
  assert.match(js, /const conv = convRaw \* convRaw \* convRaw;/);
  assert.match(js, /drawManifestLetters\(now, c, false, sendP, state\)/);
  // Burst + settled stars drawn after the dawn, before Ready.
  assert.match(js, /function drawManifestClimax\(now, c, state\)/);
  assert.match(js, /drawManifestDawn\(c, Math\.min\(1,[\s\S]*?drawManifestClimax\(now, c, state\);/);
  assert.match(js, /manifestSettleStars = core\.manifestStarPlan\(/);
  // Star birth every direction, slow staggered appearance.
  assert.match(js, /l\.lift\.starDx \* c\.r/);
  assert.match(js, /state\.settleRaw/);
  assert.match(js, /star\.birth/);
  assert.match(js, /announce\('Your wish bursts into stars\.'\)/);
  // Sound climax lands at the burst beat, not before.
  assert.match(js, /const burstAt = core\.MANIFEST_SEND_MS \* core\.MANIFEST_BURST_AT \/ 1000;/);
  // Minimize clears burst state cleanly.
  assert.match(js, /if \(typeof manifestParticles !== 'undefined'\) manifestParticles = \[\];/);
  assert.match(js, /if \(typeof manifestSettleStars !== 'undefined'\) manifestSettleStars = \[\];/);
  // Release blast path untouched by the Manifest climax.
  assert.match(js, /function startBlast\(now\)/);
  assert.doesNotMatch(js, /function drawManifestClimax[\s\S]*?startBlast/);
});

test('final polish: sparse full-screen stars + release particle scatter', () => {
  const stars = html.match(/finale-sky-star/g) || [];
  assert.ok(stars.length >= 25 && stars.length <= 45, 'sparse, not a bunch');
  assert.match(html, /cy="-\d+"/); // stars above the line
  assert.match(html, /cy="[4-9]\d\d"/); // stars below the line
  assert.match(css, /@keyframes finaleStarTwinkle/);
  // Bright enough to clearly see on a phone dark background.
  const radii = [...html.matchAll(/finale-sky-star"[^>]*? r="([0-9.]+)"/g)]
    .map(m => parseFloat(m[1]));
  assert.ok(radii.length === stars.length && Math.min(...radii) >= 1.9,
    'finale stars large enough, min r=' + Math.min(...radii));
  assert.match(css, /\.finale-sky-star \{[^}]*opacity: 0\.95/);
  assert.match(css, /@keyframes finaleStarTwinkle \{\s*0%, 100% \{ opacity: 0\.6; \}\s*50% \{ opacity: 1; \}/);
  assert.match(js, /function startReleaseScatter\(generation\)/);
  assert.match(js, /SCATTER_GROW_MS = 2400/);
  assert.match(js, /SCATTER_LETTER_STAGGER_MS = 320/);
  assert.match(js, /if \(!manifest && !reducedMotion\) startReleaseScatter\(sequenceGeneration\);/);
  assert.match(js, /function stopReleaseScatter\(\)/);
  assert.match(css, /\.finale-particle \{/);
  assert.match(css, /scale\(0\.72\)/); // starts smaller, grows bigger
});
