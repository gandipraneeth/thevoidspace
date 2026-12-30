/* Void reveal lines plugin — ONLY the finale/breathing line.
   v25 kid-deep set: 67 Manifest + 67 Release lines, every
   line exactly 3 words (one per breath). Simple words on the
   surface, deep meaning underneath; no dead/death theme.
   Shuffle bag PER FLOW, persisted on device: a line shown
   today cannot repeat until all 67 lines of that flow have
   been used; only then does the bag reshuffle, and the
   reshuffle never puts the just-shown line first again.
   Styles rotate best 3+3 (M1/M4/M5, R1/R2/R4), no repeat
   in a row. No network, no tracking; words typed by the
   user never touch this. */
(function () {
  'use strict';
  var LINES = {
    manifest: [
      "Someone remembers you", "Your tears matter", "Mother prayed first",
      "Home remembers you", "Your name glows", "Love knows you",
      "Light finds you", "Someone hears you", "Empty chair waits",
      "Grandma hums softly", "Your prayer landed", "Silence knows you",
      "Someone misses you", "Wish held safe", "Scars can shine",
      "Love is near", "Mother dreams you", "Little you waits",
      "Love finds door", "Your name loved", "Someone waits nearby",
      "Your heart seen", "Stars know you", "Moon watches you",
      "Hope sits near", "Your dream matters", "Kind hearts notice",
      "Your voice matters", "Love calls softly", "Morning knows you",
      "Old love follows", "Mother's prayer follows", "Love stays near",
      "Childhood calls home", "Hurt can bloom", "Alone feeling fades",
      "Empty hands receive", "Hope finds you", "Name stays bright",
      "Mother's hands near", "Your prayer breathes", "Life leans closer",
      "Heart finds mother", "Tears water tomorrow", "Tomorrow feels softer",
      "Someone comes closer", "Heartbeat crosses silence", "Name lights darkness",
      "Love crosses miles", "Your mother knows", "Night kisses forehead",
      "Stars whisper softly", "Tears turn gold", "Love comes home",
      "Hurt learns softness", "Room misses you", "Home inside you",
      "Your childhood forgiven", "Your heart held", "Name rises gently",
      "Universe heard you", "Wish becomes star", "Dawn knows name",
      "Love beats time", "Your name shines", "You are remembered",
      "Sky holds you"
    ],
    release: [
      "Hands open slowly", "You are forgiven", "Childhood releases you",
      "Words lose sting", "Love loosens hands", "Fear loosens fingers",
      "Hurt stops hurting", "Home feels safe", "Empty chair rests",
      "Lonely leaves room", "Your name free", "Tears dry gently",
      "Mother's voice softens", "Young heart rests", "Your heart softens",
      "Someone lets go", "Love becomes memory", "Memories feel softer",
      "Hands feel light", "Bad feelings fade", "Hurt closes quietly",
      "Name rests lightly", "You made it", "Kindness stays here",
      "Mother's love stays", "Tears wash pain", "Love after goodbye",
      "Sadness loses address", "Childhood forgives you", "Your name returns",
      "Scar stops aching", "Lonely loses key", "Night holds you",
      "Breath softens everything", "Your hurt breathes", "Yesterday lets go",
      "Heart rests safely", "Home stops hurting", "Tears clean heart",
      "Love stays safe", "Memory rests gently", "You deserve kindness",
      "You deserve rest", "Room feels peaceful", "Pain grows quieter",
      "Young heart sleeps", "Home feels softer", "Name fades gently",
      "Love becomes gift", "Hurt grows quiet", "Memory loses teeth",
      "Empty hands shine", "Night becomes gentle", "You survived sadness",
      "Yesterday forgets name", "Heavy feels light", "Little you sleeps",
      "Family shares pain", "Mother's arms open", "Tears wash clean",
      "Nothing to carry", "Night forgives everything", "You are whole",
      "Heart becomes feather", "Breath becomes sky", "Silence feels home",
      "You are free"
    ]
  };
  var STYLES = {
    manifest: ['M1', 'M4', 'M5'],
    release: ['R1', 'R2', 'R4']
  };
  var KEY = 'voidspace.lines.v1';
  var STATE_VERSION = 2; // v25: 67+67 lines (was 12+12)
  var anims = [];
  var temps = [];

  /* Old (pre-v25) line sets, ONLY to migrate the last-shown
     line safely: if that exact line still exists in the new
     set, remember it so it is not shown first again. Old bag
     indices pointed into a 12-line list, so old bags are
     discarded and a fresh full 67-line bag is shuffled. */
  var OLD_LINES = {
    manifest: ['Universe heard you', 'Stars heard you',
      'Sky is listening', 'Heard in silence',
      'Your wish travels', 'Night heard you',
      'Light carries it', 'Cosmos heard you',
      'Silence heard you', 'Wish sent upward',
      'Stars are listening', 'Held by stars'],
    release: ['Let it go', 'Set it down', 'Breathe it out',
      'Leave it here', 'Quiet returns now', 'Exhale and rest',
      'Mind is lighter', 'Put it down', 'Hands are empty',
      'Nothing to carry', 'Rest your mind', 'It stays here']
  };

  function isIndex(v, count) {
    return typeof v === 'number' && isFinite(v) &&
      Math.floor(v) === v && v >= 0 && v < count;
  }

  /* Keep only valid, unique indices; the just-shown item is
     never left in the remaining bag (no immediate repeat,
     even if stored state was corrupted or hand-edited). */
  function sanitizeBag(bag, count, last) {
    if (!Array.isArray(bag)) return null;
    var seen = {}, out = [];
    for (var i = 0; i < bag.length; i++) {
      var v = bag[i];
      if (isIndex(v, count) && v !== last && !seen[v]) {
        seen[v] = true;
        out.push(v);
      }
    }
    return out;
  }

  function migrate(data) {
    var out = { v: STATE_VERSION };
    ['manifest', 'release'].forEach(function (mode) {
      var slot = (data && typeof data[mode] === 'object' &&
        data[mode]) || {};
      var nextSlot = {};
      if (data && data.v === STATE_VERSION) {
        nextSlot.lineLast = isIndex(slot.lineLast,
          LINES[mode].length) ? slot.lineLast : null;
        nextSlot.lineBag = sanitizeBag(slot.lineBag,
          LINES[mode].length, nextSlot.lineLast);
      } else {
        // Pre-v25 state: drop old 12-line bag; carry over only
        // the last-shown line if it survives in the new set.
        nextSlot.lineBag = null;
        nextSlot.lineLast = null;
        if (isIndex(slot.lineLast, OLD_LINES[mode].length)) {
          var at = LINES[mode].indexOf(
            OLD_LINES[mode][slot.lineLast]);
          if (at >= 0) nextSlot.lineLast = at;
        }
      }
      // Finale styles did not change in v25: keep their bag.
      nextSlot.styleLast = isIndex(slot.styleLast,
        STYLES[mode].length) ? slot.styleLast : null;
      nextSlot.styleBag = sanitizeBag(slot.styleBag,
        STYLES[mode].length, nextSlot.styleLast);
      out[mode] = nextSlot;
    });
    return out;
  }

  function load() {
    if (load.memory) return load.memory;
    var data = null;
    try {
      var raw = window.localStorage.getItem(KEY);
      data = raw ? JSON.parse(raw) : null;
    } catch (e) { data = null; }
    if (!data || typeof data !== 'object' ||
        Array.isArray(data)) data = {};
    load.memory = migrate(data);
    if (data.v !== STATE_VERSION) save(load.memory);
    return load.memory;
  }
  function save(data) {
    load.memory = data;
    try { window.localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { /* private mode */ }
  }
  function shuffled(n, avoidFirst) {
    var bag = [];
    for (var i = 0; i < n; i++) bag.push(i);
    for (var j = bag.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var t = bag[j]; bag[j] = bag[k]; bag[k] = t;
    }
    // Never the same item twice in a row across a reshuffle:
    // next pick pops from the end, so keep avoidFirst off the end.
    if (avoidFirst != null && bag.length > 1 && bag[bag.length - 1] === avoidFirst) {
      var tmp = bag[bag.length - 1];
      bag[bag.length - 1] = bag[0]; bag[0] = tmp;
    }
    return bag;
  }
  /* Draw one item from a per-flow shuffle bag. The bag holds
     every not-yet-used index, so nothing repeats until the
     whole set (all 67 lines) has been used; the reshuffle
     keeps the just-shown item off the front. */
  function draw(state, mode, kind, count) {
    var slot = state[mode] || (state[mode] = {});
    var bagKey = kind + 'Bag', lastKey = kind + 'Last';
    if (!isIndex(slot[lastKey], count)) slot[lastKey] = null;
    slot[bagKey] = sanitizeBag(slot[bagKey], count,
      slot[lastKey]);
    if (!slot[bagKey]) {
      // Fresh/migrated bag: the just-shown line already counts
      // as used, so leave it out until the other 66 are used.
      slot[bagKey] = shuffled(count, slot[lastKey]);
      if (slot[lastKey] != null) {
        var at = slot[bagKey].indexOf(slot[lastKey]);
        if (at >= 0) slot[bagKey].splice(at, 1);
      }
    } else if (!slot[bagKey].length) {
      slot[bagKey] = shuffled(count, slot[lastKey]);
    }
    var idx = slot[bagKey].pop();
    slot[lastKey] = idx;
    return idx;
  }

  /* Pick next line + style for a mode. Separate bags per mode. */
  function next(mode) {
    var state = load();
    var line = LINES[mode][draw(state, mode, 'line', LINES[mode].length)];
    var style = STYLES[mode][draw(state, mode, 'style', STYLES[mode].length)];
    save(state);
    return { line: line, style: style };
  }

  function styleClass(style, line) {
    return 'vl-' + style + (line.length > 15 ? ' vl-long' : '');
  }

  /* Breathing reveal: set the 3 word spans + style class.
     Opacity pacing stays with the existing breathing code. */
  function applyBreathing(el, wordEls, pick) {
    if (!el) return;
    el.className = el.className.replace(/\bvl-\S+/g, '').trim()
      + ' ' + styleClass(pick.style, pick.line);
    var words = pick.line.split(' ');
    for (var i = 0; i < wordEls.length; i++) {
      if (words[i]) wordEls[i].textContent = words[i];
    }
  }

  function stop() {
    anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    anims = [];
    temps.forEach(function (el) { el.remove(); });
    temps = [];
  }
  function A(el, frames, opts) {
    if (!el || typeof el.animate !== 'function') return null;
    var a = el.animate(frames, opts);
    anims.push(a);
    return a;
  }
  function temp(cls, parent) {
    var el = document.createElement('div');
    el.className = cls;
    el.setAttribute('aria-hidden', 'true');
    (parent || document.body).appendChild(el);
    temps.push(el);
    return el;
  }
  var EASE = 'cubic-bezier(.22,1,.36,1)';

  /* Finale: render line in its style and play the style motion.
     Existing finale overlay/darken/grow/timing are untouched;
     this only fills the line element. Ends readable, then holds. */
  function applyFinale(finaleEl, lineEl, pick, reducedMotion) {
    stop();
    if (!lineEl) return;
    lineEl.className = 'reveal-finale-line ' + styleClass(pick.style, pick.line);
    lineEl.setAttribute('aria-label', pick.line);
    lineEl.textContent = '';
    var words = [], chars = [];
    pick.line.split(' ').forEach(function (word, wi, arr) {
      var ws = document.createElement('span');
      ws.className = 'vl-word';
      ws.setAttribute('aria-hidden', 'true');
      word.split('').forEach(function (ch) {
        var s = document.createElement('span');
        s.className = 'vl-ch';
        s.textContent = ch;
        ws.appendChild(s);
        chars.push(s);
      });
      lineEl.appendChild(ws);
      words.push(ws);
      if (wi < arr.length - 1) lineEl.appendChild(document.createTextNode(' '));
    });
    if (reducedMotion) return; // plain readable line, existing fade only

    var cx = window.innerWidth / 2, cy = window.innerHeight * 0.64;
    function vec(el) {
      var r = el.getBoundingClientRect();
      return { x: cx - (r.left + r.width / 2), y: cy - (r.top + r.height / 2) };
    }
    function ringPulse(delay) {
      var ring = temp('vl-ring', finaleEl);
      A(ring, [
        { opacity: 0, transform: 'translate(-50%,-50%) rotate(-7deg) scale(.92)' },
        { opacity: 1, offset: 0.3 },
        { opacity: 0.55, transform: 'translate(-50%,-50%) rotate(-7deg) scale(1.06)', offset: 0.55 },
        { opacity: 0, transform: 'translate(-50%,-50%) rotate(-7deg) scale(1)' }
      ], { duration: 2600, delay: delay, easing: EASE, fill: 'both' });
    }

    if (pick.style === 'M1') { /* starlight write, gold key word */
      chars.forEach(function (c, i) {
        A(c, [{ opacity: 0, transform: 'translateY(6px)' },
              { opacity: 1, transform: 'none' }],
          { duration: 900, delay: i * 95, easing: EASE, fill: 'both' });
      });
      var r = lineEl.getBoundingClientRect();
      var spark = temp('vl-spark', finaleEl);
      spark.style.left = (r.left - 8) + 'px';
      spark.style.top = (r.top + r.height / 2 - 4) + 'px';
      A(spark, [{ opacity: 0, transform: 'translate(0,0) scale(.6)' },
                { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.85 },
                { opacity: 0, transform: 'translate(' + (r.width + 16) + 'px,-14px) scale(1.25)' }],
        { duration: chars.length * 95 + 500, easing: 'ease-in-out', fill: 'both' });
    }
    if (pick.style === 'M4') { /* words arrive along the gold arc */
      ringPulse(500);
      words.forEach(function (w, i) {
        var x = (i - (words.length - 1) / 2) * 120;
        A(w, [{ opacity: 0, transform: 'translate(' + x + 'px,-86px) rotate(' + (x / 9) + 'deg) scale(.8)' },
              { opacity: 1, transform: 'none' }],
          { duration: 1250, delay: i * 330, easing: EASE, fill: 'both' });
      });
    }
    if (pick.style === 'M5') { /* dawn glow rise */
      A(lineEl, [{ opacity: 0, transform: 'translateY(26px) scale(.96)' },
                 { opacity: 1, transform: 'translateY(0) scale(1.03)', offset: 0.72 },
                 { opacity: 1, transform: 'scale(1)' }],
        { duration: 2400, easing: EASE, fill: 'both' });
    }
    if (pick.style === 'R1') { /* letters stretch into the void, calm line settles */
      chars.forEach(function (c, i) {
        var v = vec(c);
        A(c, [{ opacity: 0, transform: 'translateY(-8px)' },
              { opacity: 0.85, transform: 'none', offset: 0.22 },
              { opacity: 0.9, transform: 'translate(' + v.x * 0.45 + 'px,' + v.y * 0.45 + 'px) scale(1.25,.55)', offset: 0.58 },
              { opacity: 0, transform: 'translate(' + v.x + 'px,' + v.y + 'px) scale(.08)', offset: 0.72 },
              { opacity: 0, transform: 'translateY(10px) scale(.96)', offset: 0.8 },
              { opacity: 1, transform: 'none' }],
          { duration: 3100, delay: i * 55, easing: 'linear', fill: 'both' });
      });
      ringPulse(1200);
    }
    if (pick.style === 'R2') { /* words ride the gold orbit, swallowed, settle */
      words.forEach(function (w, i) {
        var v = vec(w), side = i === 0 ? -1 : (i === words.length - 1 ? 1 : 0);
        A(w, [{ opacity: 0, transform: 'translate(' + side * 150 + 'px,-70px) rotate(' + side * 16 + 'deg) scale(.85)' },
              { opacity: 1, transform: 'translate(' + side * 46 + 'px,-34px) rotate(' + side * 6 + 'deg)', offset: 0.34 },
              { opacity: 0.95, transform: 'translate(' + v.x * 0.55 + 'px,' + v.y * 0.55 + 'px) rotate(' + side * 22 + 'deg) scale(.55)', offset: 0.6 },
              { opacity: 0, transform: 'translate(' + v.x + 'px,' + v.y + 'px) scale(.1)', offset: 0.72 },
              { opacity: 0, transform: 'translateY(12px)', offset: 0.82 },
              { opacity: 1, transform: 'none' }],
          { duration: 3200, delay: i * 340, easing: 'linear', fill: 'both' });
      });
      ringPulse(1400);
    }
    if (pick.style === 'R4') { /* crush to bright point, flash, calm expand */
      chars.forEach(function (c, i) {
        var v = vec(c);
        A(c, [{ opacity: 0, transform: 'scale(1.15)' },
              { opacity: 1, transform: 'none', offset: 0.26 },
              { opacity: 1, transform: 'translate(' + v.x * 0.8 + 'px,' + v.y * 0.8 + 'px) scale(.35)', offset: 0.55 },
              { opacity: 0, transform: 'translate(' + v.x + 'px,' + v.y + 'px) scale(.04)', offset: 0.64 },
              { opacity: 0, transform: 'scale(.9)', offset: 0.74 },
              { opacity: 1, transform: 'scale(1.02)', offset: 0.92 },
              { opacity: 1, transform: 'scale(1)' }],
          { duration: 3200, delay: i * 28, easing: 'linear', fill: 'both' });
      });
      var flash = temp('vl-flash', finaleEl);
      A(flash, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(0)' },
                { opacity: 0, offset: 0.58 },
                { opacity: 1, transform: 'translate(-50%,-50%) scale(9)', offset: 0.68 },
                { opacity: 0, transform: 'translate(-50%,-50%) scale(15)' }],
        { duration: 3200, easing: 'linear', fill: 'both' });
      ringPulse(1700);
    }
  }

  window.VoidLines = {
    next: next,
    applyBreathing: applyBreathing,
    applyFinale: applyFinale,
    stop: stop,
    LINES: LINES,
    STYLES: STYLES
  };
})();
