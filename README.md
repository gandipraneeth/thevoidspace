<div align="center">

<img src="./assets/banner.svg" alt="The Void Space — type a worry, watch the black hole take it, and breathe" width="100%" />

# The Void Space

> A quiet place to set things down. Type a worry, watch the black hole take it, and breathe.

**Live demo:** https://gandipraneeth.github.io/thevoidspace/

</div>

![The Void Space preview](assets/preview.png)

---

## The idea

We carry a lot of small worries around all day. The Void Space gives you a quiet place to set them down: type what's on your mind, watch your words revolve around a black hole and fall in — one letter at a time — then breathe while hologram lungs rise and settle with you.

No feeds. No streaks. No notifications. Just space.

## Experience

- A black hole in deep space: black sphere, a translucent golden arch of bent light over the top, and a wide golden orbit line — everything else black and grey
- Type a worry (up to 280 characters): your exact words replace their own segment of the golden orbit line and revolve around the black hole while you type, never stopping
- Press **Enter** or **Release it**: gravity grabs the letters one by one, in no order, as the orbit spins faster and faster — each letter resists, stretches, and is dragged into the center
- The words crush into the core, light fades to darkness, then a quiet flash
- A guided breathing moment follows: hologram lungs enlarge as you breathe in and settle as you breathe out, three breaths, with the void blurred behind them
- A gentle closing line, and a quiet counter of worries released (total and today), kept only on your device
- Optional deep gravity hum and soft breathing tones, generated live with WebAudio — no audio files
- Reduced-motion support (a gentle fade instead of spinning), keyboard friendly, screen-reader announcements

## Privacy

**Nothing you type ever leaves your device.** There are no accounts, no tracking, no analytics, and no network calls after the app loads. The only things stored are a simple counter of how many worries you've released and your sound on/off preference, kept in your browser's `localStorage`. The worries themselves are never saved. Full details: [privacy.html](privacy.html) (also linked from the app footer).

## Install it (PWA)

The Void Space is a Progressive Web App: installable, offline-capable, and packaged for Google Play as a Trusted Web Activity (package `io.github.gandipraneeth.voidspace`; store graphics and listing copy live in [`store/`](store/listing.md)).

- **Install:** open the hosted app in a mobile browser and tap **Install app** (or "Add to Home screen"). The install button appears only when the browser offers installation.
- **Offline:** a service worker (`sw.js`) caches the app shell on first load, so the app opens and works with no connection at all.

## Compatibility

Built with plain HTML, CSS, and JavaScript — no build step, no dependencies, no external resources — and designed to work on any phone, tablet, or computer:

- **Browsers:** current Chrome, Edge, Firefox, Safari, and Samsung Internet, on desktop and mobile, with graceful fallbacks for older engines
- **Responsive range:** 320px-wide phones up to large desktop monitors, portrait and landscape, safe-area insets for notched phones, 44px+ tap targets, 16px input so iOS doesn't auto-zoom
- **Accessibility:** keyboard navigation with visible focus, screen-reader announcements (never echoing your worry), `prefers-reduced-motion` support, forced-colors adjustments
- **iOS / iPadOS install:** tap **Install app** in the app for guidance, or use Safari's **Share → Add to Home Screen**

## Run it

It's a static site with zero dependencies:

```bash
# Option 1: just open the file
open index.html

# Option 2: serve it locally (recommended)
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Tests

```bash
node --test test/core.test.js
```

Pure logic (orbit geometry, gravity-capture timing, breathing, stats) lives in `core.js` and is covered by the `node:test` suite. After changing any app file, restamp the service worker cache:

```bash
node scripts/stamp-sw.mjs
```

## How it works

| File | Role |
| :--- | :--- |
| `index.html` | Page structure, hologram lungs SVG, accessible labels |
| `styles.css` | Black/grey design system, responsive layout, breathing blur |
| `core.js` | Pure, testable logic: orbit math, gravity capture plan, sequence timing, breathing, stats |
| `app.js` | Canvas black hole + revolving words, one-by-one gravity pull, crush/darkness/flash, breathing sequence, WebAudio hum and tones, install prompt, service-worker registration |
| `manifest.webmanifest` | PWA manifest (name, icons, theme) for install + Play TWA packaging |
| `sw.js` | Service worker: content-hash versioned cache, network-first pages, exact-match versioned assets, offline fallback |
| `privacy.html` | Privacy policy page (linked in the footer; used as the Play privacy URL) |
| `assets/icons/` | Black-hole PWA icons (192, 512, maskable 512, Apple touch icon) |
| `store/` | Google Play listing pack: copy, graphics, screenshots |
| `test/core.test.js` | `node:test` suite for `core.js` |

The black hole, golden orbit line, revolving letters, gravity capture, and blast are all hand-written Canvas 2D — no libraries, no images, no network.

## License

MIT © 2026 Praneeth Gandi

---

<div align="center">

*Sometimes the most helpful thing software can do is help you let go.*

</div>

Built by [Praneeth Gandi](https://github.com/gandipraneeth).
