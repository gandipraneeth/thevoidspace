<div align="center">

<img src="./assets/banner.svg" alt="The Void Space — type a worry, watch it dissolve, and breathe" width="100%" />

# 🌌 The Void Space

> A minimalist stress-relief space to visually let go of your worries.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![No dependencies](https://img.shields.io/badge/dependencies-none-22D3EE?style=flat)
![License: MIT](https://img.shields.io/badge/License-MIT-818CF8?style=flat)

</div>

---

## The idea

We carry a lot of small worries around all day. The Void Space gives you a quiet place to set them down: type out what's on your mind, watch it dissolve into the void, and breathe.

No feeds. No streaks. No notifications. Just space.

## ✨ Experience

- 🌌 A calm, dark void with softly twinkling stars
- ✍️ Type a worry (up to 280 characters) and press **Enter** or **Release it**
- 💨 Your words break into particles that drift upward and dissolve away
- 🌬️ A short guided breathing moment follows — 4 counts in, 4 counts out, three breaths
- 💭 A gentle closing line, and a new prompt for next time
- 🔢 A quiet counter of worries released (total and today), kept only on your device
- 🔊 Optional soft tones, generated live with WebAudio — no audio files
- ♿ Reduced-motion support (a gentle fade instead of particles), keyboard friendly, screen-reader announcements

## 🔒 Privacy

**Nothing you type ever leaves your device.** There are no accounts, no tracking, no analytics, and no network calls after the app loads. The only things stored are a simple counter of how many worries you've released and your sound on/off preference, kept in your browser's `localStorage`. The worries themselves are never saved. Full details: [privacy.html](privacy.html) (also linked from the app footer).

## 📱 Install it (PWA)

The Void Space is a Progressive Web App: installable, offline-capable, and ready to package for Google Play as a Trusted Web Activity.

- **Install:** open the hosted app in a mobile browser and tap **Install app** (or "Add to Home screen"). The install button appears only when the browser offers installation.
- **Offline:** a service worker (`sw.js`) caches the app shell on first load, so the app opens and works with no connection at all.
- **Google Play path:** host the PWA on HTTPS, verify Digital Asset Links, and wrap it with Bubblewrap/PWABuilder. Ready-made listing copy, data-safety answers, and store graphics live in [`store/`](store/listing.md) — see `store/listing.md` for the full checklist and remaining gaps (hosting, developer account).

## 🚀 Run it

It's a static site with zero dependencies:

```bash
# Option 1: just open the file
open index.html

# Option 2: serve it locally
python3 -m http.server 8000
# then visit http://localhost:8000
```

## 🧪 Tests

Pure logic (particle timing, breathing phases, stats, prompt rotation) lives in `core.js` and is covered by Node's built-in test runner:

```bash
node --test
```

## 🛠️ How it works

| File | Role |
| :--- | :--- |
| `index.html` | Page structure and accessible labels |
| `styles.css` | Dark void theme, glass card, responsive layout |
| `core.js` | Pure, testable logic: particles, breathing, stats, prompts |
| `app.js` | Canvas starfield + text-to-particle dissolve, breathing sequence, WebAudio tones, install prompt, service-worker registration |
| `manifest.webmanifest` | PWA manifest (name, icons, theme) for install + Play TWA packaging |
| `sw.js` | Service worker: versioned app-shell cache, cache-first, offline fallback |
| `privacy.html` | Privacy policy page (linked in the footer; used as the Play privacy URL) |
| `assets/icons/` | Generated PWA icons (192, 512, maskable 512, Apple touch icon) |
| `store/` | Google Play listing pack: copy, data-safety answers, graphics, screenshots |
| `test/core.test.js` | `node:test` suite for `core.js` |

The dissolve effect renders your text to an offscreen canvas, samples its pixels into particles, and animates them drifting upward as they fade — all hand-written Canvas 2D, no libraries.

## 📄 License

MIT © 2026 Praneeth Gandi

---

<div align="center">

*Sometimes the most helpful thing software can do is help you let go.*

</div>

Built by [Praneeth Gandi](https://github.com/gandipraneeth).
