/* Suggestion Box plugin — Privacy & Disclaimer page only.
   Xerox of iOS v26 wording/layout (iOS CTO answers, 2026-12-30).
   The ONLY network calls in the app: submit / check / followup below,
   only when the user taps. Ritual worry/wish words are never read or
   sent here. Anonymous: no name, no email, no device ID.
   Passcode: displayed exactly as backend returns (CEO 2026-12-30:
   keep 6-digit for now; no length validation client-side). */
'use strict';
(function () {
  var API = 'https://venniverse-support.praneethgandi3.workers.dev/api/tickets';
  var STORE_KEY = 'void-suggestions-v1';
  var inFlight = false; // five fast taps = one ticket

  var overlay = document.getElementById('suggestOverlay');
  if (!overlay) return;
  var sheet = document.getElementById('suggestSheet');
  var lastFocus = null;

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; }
    catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) {}
    refreshCount();
  }
  function refreshCount() {
    var el = document.getElementById('suggestMineCount');
    if (el) el.textContent = load().length;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function open(html) {
    lastFocus = document.activeElement;
    sheet.innerHTML = html;
    overlay.classList.add('open');
    var first = sheet.querySelector('textarea') || sheet.querySelector('button');
    if (first) first.focus();
  }
  function close() {
    overlay.classList.remove('open');
    sheet.innerHTML = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('open')) close();
  });
  function post(path, payload) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) throw new Error('http-' + r.status);
        return data;
      });
    });
  }
  function offline() { return navigator.onLine === false; }

  /* ---- Form view ---- */
  function composeView() {
    open('<p class="suggest-eyebrow">Venniverse</p>' +
      '<h2 class="suggest-title">Questions or suggestions?</h2>' +
      '<p class="suggest-note">No name. No email. Only what you type here is sent, and only if you press Submit.</p>' +
      '<textarea id="suggestBody" class="suggest-text" rows="4" maxlength="1000" placeholder="Type here…" aria-label="Your question or suggestion"></textarea>' +
      '<p class="suggest-status" id="suggestStatus" role="alert"></p>' +
      '<div class="suggest-row-actions">' +
      '<button type="button" class="suggest-btn" id="suggestCancel">Cancel</button>' +
      '<button type="button" class="suggest-btn suggest-btn-gold" id="suggestSend">Submit</button></div>');
    var ta = document.getElementById('suggestBody');
    var status = document.getElementById('suggestStatus');
    var send = document.getElementById('suggestSend');
    document.getElementById('suggestCancel').addEventListener('click', close);
    send.addEventListener('click', function () {
      if (inFlight) return;
      var body = ta.value.trim();
      if (!body) { status.textContent = 'Type a few words first.'; return; }
      inFlight = true; send.disabled = true; status.textContent = 'Sending…';
      post('', { kind: 'suggestion', app: 'Void Space', platform: 'android', body: body })
        .then(function (data) {
          var id = data.id != null ? data.id : (data.ticket_id != null ? data.ticket_id : data.ticketId);
          var pass = data.passcode || data.password || data.code;
          if (id == null || !pass) throw new Error('bad-response');
          var list = load();
          list.unshift({ id: id, passcode: pass, body: body, createdAt: Date.now() });
          save(list);
          inFlight = false;
          successView(id, pass);
        })
        .catch(function () {
          inFlight = false; send.disabled = false;
          status.textContent = offline()
            ? 'You are offline. Nothing was sent — try again when you are back online.'
            : 'Could not send. Nothing was sent — please try again.';
          // text preserved for retry; no fake ID/success
        });
    });
  }
  function successView(id, pass) {
    open('<div class="suggest-check" aria-hidden="true">✓</div>' +
      '<h2 class="suggest-title">Thank you. Sent to Venniverse.</h2>' +
      '<p class="suggest-cred-line">Suggestion #' + esc(id) + ' · Passcode ' + esc(pass) + '</p>' +
      '<p class="suggest-note">Saved in My Suggestions on this phone. To check the reply, open the Suggestion Box here, or visit venniverse.com.</p>' +
      '<button type="button" class="suggest-btn suggest-btn-gold suggest-btn-full" id="suggestDone">Done</button>');
    document.getElementById('suggestDone').addEventListener('click', close);
  }

  /* ---- My Suggestions view ---- */
  function listView() {
    var list = load();
    var html = '<p class="suggest-eyebrow">Venniverse</p>' +
      '<h2 class="suggest-title">My Suggestions</h2>';
    if (!list.length) {
      html += '<p class="suggest-note">Nothing here yet. When you send a suggestion, its number and passcode are saved here on this phone only — no screenshot needed.</p>';
    } else {
      html += '<div class="suggest-list">';
      list.forEach(function (t, i) {
        html += '<div class="suggest-row"><span class="row-id">#' + esc(t.id) + '</span>' +
          '<span class="row-meta">Passcode ' + esc(t.passcode) + ' · ' +
          esc(new Date(t.createdAt).toLocaleDateString()) + '</span>' +
          '<button type="button" class="suggest-row-btn" data-open="' + i + '">Open Suggestion Box</button>' +
          '<button type="button" class="suggest-row-btn quiet" data-del="' + i + '">Delete</button></div>';
      });
      html += '</div><p class="suggest-note" style="margin-top:12px">To check a reply, visit venniverse.com — or open the Suggestion Box here.</p>';
    }
    html += '<button type="button" class="suggest-btn suggest-btn-full" id="suggestCloseList">Close</button>';
    open(html);
    document.getElementById('suggestCloseList').addEventListener('click', close);
    sheet.querySelectorAll('[data-open]').forEach(function (el) {
      el.addEventListener('click', function () { threadView(load()[+el.dataset.open]); });
    });
    sheet.querySelectorAll('[data-del]').forEach(function (el) {
      el.addEventListener('click', function () {
        var l = load(); l.splice(+el.dataset.del, 1); save(l); listView();
      });
    });
  }

  /* ---- Thread view ---- */
  function threadView(ticket) {
    if (!ticket) return;
    open('<p class="suggest-eyebrow">Suggestion Box</p>' +
      '<h2 class="suggest-title">Suggestion #' + esc(ticket.id) + '</h2>' +
      '<p class="suggest-meta">Passcode ' + esc(ticket.passcode) +
      ' · To check reply, visit venniverse.com — or stay here.</p>' +
      '<div class="suggest-thread" id="suggestThread">Checking…</div>' +
      '<textarea id="suggestFollow" class="suggest-text" rows="3" maxlength="1000" placeholder="Reply again…" aria-label="Reply again"></textarea>' +
      '<p class="suggest-status" id="suggestStatus" role="alert"></p>' +
      '<div class="suggest-row-actions">' +
      '<button type="button" class="suggest-btn" id="suggestBack">Back</button>' +
      '<button type="button" class="suggest-btn suggest-btn-gold" id="suggestSendFollow">Reply again</button></div>');
    var status = document.getElementById('suggestStatus');
    document.getElementById('suggestBack').addEventListener('click', listView);
    function renderThread() {
      var box = document.getElementById('suggestThread');
      return post('/check', { id: ticket.id, passcode: ticket.passcode })
        .then(function (data) {
          var msgs = data.thread || data.messages || data.replies || [];
          var text = 'Status: ' + (data.status != null ? data.status : '') + '\n\n';
          if (!msgs.length) {
            text += 'No reply yet. We read every suggestion.';
          } else {
            text += msgs.map(function (m) {
              var who = (m.from || m.author || m.role || 'you');
              var label = /reply|admin|ceo|support|venniverse/i.test(who) ? 'Venniverse' : 'You';
              return label + ': ' + (m.body || m.text || m.message || '');
            }).join('\n\n');
          }
          if (box) box.textContent = text; // plain text, status verbatim
        })
        .catch(function () {
          if (box) box.textContent = 'You: ' + ticket.body;
          status.textContent = offline()
            ? 'You are offline. Connect and try again.'
            : 'Could not check right now. Please try again.';
        });
    }
    renderThread();
    var send = document.getElementById('suggestSendFollow');
    send.addEventListener('click', function () {
      if (inFlight) return;
      var ta = document.getElementById('suggestFollow');
      var body = ta.value.trim();
      if (!body) { status.textContent = 'Type a few words first.'; return; }
      inFlight = true; send.disabled = true; status.textContent = 'Sending…';
      post('/followup', { id: ticket.id, passcode: ticket.passcode, body: body })
        .then(function () {
          inFlight = false; send.disabled = false; ta.value = '';
          status.textContent = 'Thank you. Sent on #' + ticket.id + '.';
          renderThread();
        })
        .catch(function () {
          inFlight = false; send.disabled = false;
          status.textContent = offline()
            ? 'You are offline. Nothing was sent.'
            : 'Could not send. Nothing was sent — please try again.';
        });
    });
  }

  document.getElementById('suggestOpen').addEventListener('click', composeView);
  document.getElementById('suggestMine').addEventListener('click', listView);
  refreshCount();
})();
