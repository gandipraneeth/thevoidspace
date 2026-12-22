# The Void Space — Google Play listing pack

Everything needed to fill in the Play Console listing for The Void Space, packaged as a Trusted Web Activity (TWA) from the PWA in this repo. Character counts are noted so each field can be pasted as-is.

## App name (Play title, max 30 chars)

```
The Void Space: Let It Go
```
(25 characters)

## Short description (max 80 chars)

```
Type a worry, watch it dissolve, and breathe. Private, offline, no accounts.
```
(77 characters)

## Full description (max 4,000 chars)

```
Some worries don't need solving. They just need somewhere to go.

The Void Space is a quiet, minimalist place to set a worry down. Type what's on your mind, watch your words dissolve into the void, and take three slow breaths. That's the whole app — no feeds, no streaks, no notifications, nothing competing for your attention.

HOW IT WORKS
• Type a worry (up to 280 characters) and tap Release it
• Your words break into soft particles that drift upward and dissolve away
• A short guided breathing moment follows: 4 counts in, 4 counts out, three breaths
• A gentle closing line, and a quiet counter of the worries you've let go

WHY IT FEELS DIFFERENT
• Watching a worry physically dissolve gives your mind a small, satisfying sense of "done"
• The breathing pause that follows is just long enough to reset, never long enough to feel like a chore
• Optional soft tones, generated on your device — no audio files, nothing streamed
• A calm starfield and a single card: nothing else on screen, ever

PRIVATE BY DESIGN
• Nothing you type is stored or sent anywhere — it exists only long enough to dissolve on your screen
• No accounts, no sign-ups, no tracking, no analytics, no ads
• The only thing kept on your device is a simple counter of worries released (numbers only, never words)
• Works fully offline once installed
• No permissions requested: no location, contacts, camera, microphone, or notifications

GENTLE ON EVERYONE
• Reduced-motion support: worries fade gently instead of dissolving into particles
• Screen-reader announcements for every step
• Large, simple controls that work with one hand

The Void Space is a relaxation and mindfulness aid for everyday moments. It is not a medical device and does not diagnose, treat, or prevent any condition. If you're struggling, please reach out to someone you trust or a qualified professional — you deserve support beyond an app.

Sometimes the most helpful thing software can do is help you let go.
```

## Category

- **Suggested: Lifestyle**
- Reasoning: The app is a mindfulness/relaxation ritual, not a fitness tracker, workout, or health-monitoring tool. Lifestyle fits "daily wellbeing rituals" and avoids implying medical or health-outcome claims, which keeps review simpler. Health & Fitness is a defensible alternative if the listing later leans into breathing exercises, but Lifestyle is the safer, more accurate fit today.
- Tags (pick from Play's list at submission): Mindfulness, Relaxation, Breathing, Stress relief, Meditation, Wellness

## Content rating questionnaire (expected answers)

- Violence, sexual content, language, controlled substances, gambling: **No** to all
- User-generated content: **No** — text typed in the app is never shared, published, or visible to anyone else
- User interaction / communication: **No**
- Ads: **No**
- Expected rating: **Everyone**

## Data safety form (expected answers)

- Does your app collect or share any of the required user data types? **No**
- Data collected: **None.** The app stores only a release counter (numbers) and a sound on/off preference in on-device local storage. Neither leaves the device, and neither is a Play "data type" that is collected or shared.
- Data shared with third parties: **No**
- Data encrypted in transit: Not applicable (no data is transmitted). The TWA loads the PWA over HTTPS.
- Data deletion: Users can delete all on-device data by clearing app storage or uninstalling. There is no account and no server-side data to delete.
- Privacy policy URL: host `privacy.html` from this repo at the PWA's public HTTPS URL (e.g. `https://<host>/privacy.html`) and paste that URL into Play Console. Play requires a live, public URL — the file in this repo is ready to serve as-is.

## Assets in this folder

| File | Play requirement | Status |
| :--- | :--- | :--- |
| `icon-512.png` | 512×512 PNG with alpha (RGBA), ≤1 MB | ✅ Ready |
| `feature-graphic.png` | 1024×500 PNG/JPG | ✅ Ready |
| `screenshots/01-home.png` | Phone screenshot, 320–3840 px per side | ✅ Real UI, 1080×1920 |
| `screenshots/02-typing.png` | Phone screenshot | ✅ Real UI, 1080×1920 |
| `screenshots/03-dissolving.png` | Phone screenshot | ✅ Real UI, 1080×1920 |
| `screenshots/04-breathing.png` | Phone screenshot | ✅ Real UI, 1080×1920 |

Play needs at least 2 phone screenshots; 4 are provided. Tablet screenshots are optional (the layout is responsive and works on tablets, but dedicated tablet shots can be added later if desired).

## TWA packaging checklist (before upload)

1. **Host the PWA on HTTPS** at a stable domain (e.g. GitHub Pages). TWA requires a secure origin; the service worker and manifest in this repo assume one.
2. **Digital Asset Links:** after creating the app in Play Console and enrolling in Play App Signing, copy the SHA-256 signing-certificate fingerprint into `/.well-known/assetlinks.json` on the PWA host, pointing at the app's package name. Without this, the TWA shows a browser URL bar.
3. **Build the Android package** with Bubblewrap (or PWABuilder): package name `io.github.gandipraneeth.voidspace` (unique and permanent once published). Set the theme/background colors to `#050816` to match `manifest.webmanifest`.
4. **Target API level:** use the current Play-required target SDK at submission time (Bubblewrap's defaults track this).
5. **Play developer account:** registered for Praneeth Gandi (Personal account, United States). Identity verification and Android device verification are in progress; "Create app" unlocks once they complete. New personal accounts must also complete Play's testing requirements (a closed test with the required number of testers for the required period) before production release.
6. **App signing:** enroll in Play App Signing and upload an Android App Bundle (`.aab`), not an APK.
7. **Versioning:** each upload needs a higher `versionCode`. Bump `CACHE_VERSION` in `sw.js` whenever app-shell files change, so installed users get updates.

## Known gaps before submission

- The PWA still needs a public HTTPS host (e.g. GitHub Pages after this work merges) before the privacy-policy URL and Digital Asset Links steps above can be completed.
- Play account verifications (identity review, Android device verification, contact phone) must finish before the app can be created in Play Console.
- Screenshots show the phone layout; consider adding 7-inch and 10-inch tablet screenshots for a stronger listing.
- The listing copy deliberately avoids medical claims. Keep it that way in future edits to stay clear of health-claim policy issues.
