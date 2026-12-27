/* Void reveal lines plugin — ONLY the finale/breathing line.
   12+12 lines, shuffle bag no-repeat, persisted on device.
   Styles rotate best 3+3 (M1/M4/M5, R1/R2/R4), no repeat in a row.
   No network, no tracking; words typed by the user never touch this. */
(function () {
  'use strict';
  var LINES = {
    manifest: ['Universe heard you', 'Stars heard you', 'Sky is listening',
      'Heard in silence', 'Your wish travels', 'Night heard you',
      'Light carries it', 'Cosmos heard you', 'Silence heard you',
      'Wish sent upward', 'Stars are listening', 'Held by stars'],
    release: ['Let it go', 'Set it down', 'Breathe it out',
      'Leave it here', 'Quiet returns now', 'Exhale and rest',
      'Mind is lighter', 'Put it down', 'Hands are empty',
      'Nothing to carry', 'Rest your mind', 'It stays here']
  };
  var STYLES = {
    manifest: ['M1', 'M4', 'M5'],
    release: ['R1', 'R2', 'R4']
  };
  var KEY = 'voidspace.lines.v1';
  var anims = [];
  var temps = [];

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (data && typeof data === 'object') return data;
    } catch (e) { /* private mode: in-memory fallback below */ }
    return load.memory || (load.memory = {});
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
  function draw(state, mode, kind, count) {
    var slot = state[mode] || (state[mode] = {});
    var bagKey = kind + 'Bag', lastKey = kind + 'Last';
    if (!Array.isArray(slot[bagKey]) || !slot[bagKey].length) {
      slot[bagKey] = shuffled(count, slot[lastKey]);
    }
    var idx = slot[bagKey].pop();
    if (typeof idx !== 'number' || idx < 0 || idx >= count) {
      slot[bagKey] = shuffled(count, slot[lastKey]);
      idx = slot[bagKey].pop();
    }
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
        A(c, [{ opacity: 0, filter: 'blur(6px)', transform: 'translateY(6px)' },
              { opacity: 1, filter: 'blur(0)', transform: 'none' }],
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
      A(lineEl, [{ opacity: 0, transform: 'translateY(26px) scale(.96)', filter: 'blur(14px)' },
                 { opacity: 1, transform: 'translateY(0) scale(1.03)', filter: 'blur(0)', offset: 0.72 },
                 { opacity: 1, transform: 'scale(1)' }],
        { duration: 2400, easing: EASE, fill: 'both' });
    }
    if (pick.style === 'R1') { /* letters stretch into the void, calm line settles */
      chars.forEach(function (c, i) {
        var v = vec(c);
        A(c, [{ opacity: 0, transform: 'translateY(-8px)', filter: 'blur(4px)' },
              { opacity: 0.85, transform: 'none', filter: 'blur(0)', offset: 0.22 },
              { opacity: 0.9, transform: 'translate(' + v.x * 0.45 + 'px,' + v.y * 0.45 + 'px) scale(1.25,.55)', offset: 0.58 },
              { opacity: 0, transform: 'translate(' + v.x + 'px,' + v.y + 'px) scale(.08)', filter: 'blur(2px)', offset: 0.72 },
              { opacity: 0, transform: 'translateY(10px) scale(.96)', filter: 'blur(6px)', offset: 0.8 },
              { opacity: 1, transform: 'none', filter: 'blur(0)' }],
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
              { opacity: 0, transform: 'translateY(12px)', filter: 'blur(6px)', offset: 0.82 },
              { opacity: 1, transform: 'none', filter: 'blur(0)' }],
          { duration: 3200, delay: i * 340, easing: 'linear', fill: 'both' });
      });
      ringPulse(1400);
    }
    if (pick.style === 'R4') { /* crush to bright point, flash, calm expand */
      chars.forEach(function (c, i) {
        var v = vec(c);
        A(c, [{ opacity: 0, transform: 'scale(1.15)', filter: 'blur(6px)' },
              { opacity: 1, transform: 'none', filter: 'blur(0)', offset: 0.26 },
              { opacity: 1, transform: 'translate(' + v.x * 0.8 + 'px,' + v.y * 0.8 + 'px) scale(.35)', offset: 0.55 },
              { opacity: 0, transform: 'translate(' + v.x + 'px,' + v.y + 'px) scale(.04)', offset: 0.64 },
              { opacity: 0, transform: 'scale(.9)', filter: 'blur(10px)', offset: 0.74 },
              { opacity: 1, transform: 'scale(1.02)', filter: 'blur(0)', offset: 0.92 },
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
