# App Rule Book

**Version:** 2.7 — Draft. CEO decision 2026-12-26: keep as draft, grow it from reels and documents sent in this chat. Not locked yet.  
**Purpose:** One rule book for every app we make: design, UI, price, marketing, trust, store launch, and quality.  
**Goal:** The app must be good first. Premium look second. Premium price only after both are true.

> Premium is not black and gold. Premium is not a high price. Premium means: clear in 5 seconds, fast, consistent, honest, and finished. No rough edges.

---

## 0. How this book works
- **This book is our constitution (CEO, 2026-12-26):** the backbone and law book for every app we build from now — Void, Mahabharata, JAYA, and every future app. Apps are checked against it, built from it, and judged by it. Project Black Books are state laws under it: they win on project taste, never against the constitution's common rules. Amendments come through intake, CTO judgement, CEO decision, and Architect review — never by silent drift in one app.

1. This chat is only for the App Rule Book.
2. Every reel, link, screenshot, or idea sent here gets filed by category. Content and pointers only. No usernames.
3. A reel pointer is not automatically a rule. First we judge: **Locked rule**, **Test it**, or **Reject it**.
4. Duplicate pointers are merged. The book stays short and useful, not a dump.
5. Every new rule needs four lines:
   - **Rule:** what we will do
   - **Why:** what problem it solves
   - **Where:** which apps or screens it applies to
   - **Check:** how we prove it is done
6. Project Black Books stay separate. This book holds common rules. A project book holds that project's exact design, content, and decisions.
7. If a rule makes the app slower, confusing, dishonest, or hard to maintain, the rule loses. We say so plainly.

### Rule status

- **LOCKED:** CEO approved. Follow it every time.
- **TEST:** CTO proposal. Try it in one app or one screen first.
- **REJECTED:** We looked at it. We will not use it. Reason stays written so we do not repeat the debate.

---

## 1. The premium test — first 5 seconds

A stranger opens the app. In 5 seconds they must know:

1. What is this app?
2. What good thing will it do for me?
3. What do I tap first?

If any answer is unclear, the first screen fails. Fix the first screen before adding features.

Two first-impression tests, both cheap and brutal:

- **Squint/blur test:** Blur the first screen. What must survive is one big shape, one accent, one hero. Template screens dissolve into mush; designed screens still read. Run it on the app icon, store screenshots, and landing hero too.
- **Flash test:** Show the first screen for a blink, then ask a stranger which of two versions they would tap. Quality is judged in the first frame, before understanding. The 5 seconds decide understanding; the first frame already decides quality.

### Locked rules

- One app, one main promise. Do not sell five promises on one screen.
- First screen shows the real value, not a logo, not a menu of everything, not a sign-up wall.
- One main action per screen. It must be the biggest, clearest thing to tap.
- No placeholder text, no blank rows, no "coming soon" buttons, no dead buttons.
- What we show in screenshots and previews must be exactly what the user gets.
- Build locally, check on a real phone, then publish in a batch only after CEO go.

### CTO warning

More features do not make an app premium. More gold, more gradients, more animation, and more screens usually make it look cheaper. Restraint is the premium signal: fewer things, each one finished.

### Onboarding structure that converts without lying

- Winning slide order: What's your goal? → You're in the right place → Why do you want this? → Say their reason back, then promise the plan. Welcome screen shows the app, not a logo animation.
- **Sign-in as a sheet, not a full screen** — smaller ask, higher completion. Sign-in after value or after payment; optional sign-in is the biggest drop-off fix there is.
- Question rules: one question per screen, binary choices over typing, easiest first, never ask name, inputs feel native. Answers must visibly build the plan, or do not ask.
- Structure menu (test): Calibration (goal, why) → Plan creation → Commitment → Testimonial → Paywall. Goal commitment screen — goal, target date, hold-to-commit fill — is a test, not a trap.
- Metric ladder as the app grows: judge onboarding by completion, then download-to-paid, then revenue per user, then activation and day-one retention. Slide count is not quality: 20–40 slide sunk-cost onboarding fights our 5-second clarity rule and stays **rejected for premium** unless CEO decides otherwise.
- **Rejected deception, permanently:** fake plan-loading (labor illusion), blurred insights as curiosity bait, sunk-cost pressure. Same family as fake countdowns.
- **Aha stacking (intake 2026-12-26):** three value beats in order — show how it solves their problem, personalise with their own real inputs, then preview the dream result. Paywall and review prompt sit after a real aha inside the app, never inside onboarding slides. **Review gating is rejected permanently:** sending low stars to a private form and high stars to the store is rating manipulation, whatever it does to the average. Ask everyone the same honest way, after real value.
- **Mom test + quickstart:** watch a non-technical person use it silently; where they tap everywhere and then stall is the design bug. An app that starts empty needs one-tap starter content or a guided first item, or activation dies at a blank screen.

- Feedback-only screens make forms feel endless: cut them, use toasts. Interactive tour is an anti-pattern; needing one means earlier design failed. Busy screens cause tours; cut options and tours become unnecessary.
- Optional fields later: every optional onboarding field forces a decide-or-skip choice. Short onboarding first, home summary with progress for optional bits after.
- Home is today's action, not product promotion. Design for distracted, stressed, in a rush. Cut half the copy; notes littered everywhere stop people reading anything.
- **App-or-not gate, five questions:** just sharing information? desk-only? once-only? must work wherever people are? must stay connected to their life? Ask the best way to solve this, not how to make it an app.

### De-slop checklist

Run before any screen is called done:

- Drop the purple-blue gradient. Say what the app actually does, no "elevate your journey" words.
- Font with character. Show the real product, not a floating 3D shape.
- Break the centred template layout. One clear button, with price in the label when money follows: "Buy a bottle $12" beats "Get started."
- Cut emoji cards. Delete fake stats; state something true instead.
- AI-slop giveaways — the cluster is the tell, no single item is a sin alone: purple-blue gradients, excessively rounded corners, default template font, pill buttons everywhere, glowing effects, bento grids, frosted glass, oversized bold headlines, floating 3D shapes, thin outline icons, gradient text, generic stock, repeated section backgrounds, overused shadows, generic palettes.

---

## 2. Product rules — good before beautiful

1. **Outcome before features.** Sell the result the user wants, not the tool list. "Sleep in 10 minutes" beats "50 sounds, timer, mixer."
2. **First value in under 60 seconds.** The user should feel one real result before we ask for account, money, or permission.
3. **Free must be genuinely useful.** A free version that only teases creates refunds and bad reviews. Free gives a complete small result. Paid gives depth, speed, or full access.
4. **One job done fully beats ten jobs done half.** Cut features that do not serve the main promise.
5. **Every screen answers one question.** If a screen needs a paragraph to explain itself, redesign the screen.
6. **No account for core use** unless the account is truly needed for sync, purchase restore across devices, or safety. Guest first. Sign-up last.
7. **Plugin-only additions.** A new feature sits beside what works. It never redesigns or breaks the approved flow.
8. **Say no on purpose.** Every feature added is design, testing, support, and store-review cost forever. "Nice to have" is not a reason.

---

## 3. UI design rules

### 3.1 Color

- **60 / 30 / 10 rule:** about 60% main background color, 30% secondary color or artwork, 10% accent. The 10% is what people remember.
- Accent everywhere means accent nowhere. Use the loud color only for the main action, selected state, and rare highlights.
- Pick the palette on purpose for this app. No default template colors. No rainbow. No random gradients.
- Check contrast with real text on real backgrounds. Pretty but unreadable fails. Check WCAG contrast numbers, not only eyes.
- Worked 60/30/10 examples to learn from, not copy blindly: Oat Milk #EEE5D4 / Forest Green #1D4A35 / Tomato Red #F2462E; Midnight Navy #0A1A38 / Powder Blue #ADC7E9 / Sunflower Yellow #FFC20D; Blush Pink #F3C3C8 / Charcoal Ink #2A2A2F / Fresh Mint #22E3A2; Storm Grey #566068 / Matte Black #1C1D20 / Safety Orange #FF5F00; Desert Sand #D8C3A0 / Olive Drab #5B5E3C / Signal Yellow #FFD21F; Polar White #FFFFFF / Glacier Blue #9CC6E0 / Racing Red #E4002B.
- Dark mode and light mode are both designed, not auto-inverted, if the app offers both.
- **Two quiet, one loud:** two calm colours get a palette close; one deliberate accent finishes it and carries identity. That is 60/30/10 with the 10 doing the remembering. A third loud colour is noise, not richness.

### 3.2 Type

- One font family per app. Two at most: one for headings, one for body.
- Big, clear headings. Body text easy to read on a small phone in bright light.
- Few text sizes. Same kind of text always looks the same size and weight everywhere.
- Support large system text sizes without breaking the layout.
- Short lines. Short words. No corporate English. Explain like to a kid: first screen, tap this, this happens.
- **Tabular numbers:** lock digit widths so prices, timers, and counts do not dance when they change.
- **Balance headlines** so no lonely last word hangs on its own line.
- Form text at least 16px, or phones auto-zoom on tap. Floating labels lift smaller, never disappear.
- Five text styles maximum per app. One grid, same few gaps everywhere. One accent color, used sparingly and on purpose — twice on a screen is a good test.

### 3.3 Space, shape, and consistency

- Use one spacing system (steps of 4 or 8). Random gaps look cheap even when users cannot name why.
- One corner-radius family. Cards, buttons, and sheets feel like relatives.
- Same button style for the same job everywhere. Main button, secondary button, and danger button never swap meanings.
- Icons: one icon style, one stroke weight, clear meaning. If an icon needs a label to be understood, add the label.
- Touch targets at least about 44 points. Main actions live in thumb reach at the bottom where possible.
- Align everything to a grid. One misaligned card breaks the premium feeling.
- **Nested radius:** inner corner radius = outer radius minus padding. Matching radii on nested cards look wrong.
- **Layered shadows:** one big shadow looks fake. Stack 3–4 faint shadows like real light.
- **Optical centring:** perfectly centred can look wrong (a play button needs a nudge). Trust eyes over math for icons in circles.
- Translucent borders blend with any background better than painted-on grey (test).
- **Cards only behind tappable things.** Delete card stripes, colored circles behind icons, emoji where icons belong, and any element carrying no information.
- **Every color gets a job:** one meaning per color, stated in the Black Book. Colors only where they mean something.
- **Brand-first home screen:** name and logo on top, not a generic greeting. One brand color only where eyes go. Main number is the hero. Reuse the logo shape inside charts and controls.
- Name the aesthetic and its light source before generating anything (for example neon minimalism: one subject, one color, one light; glow must come from something real). A style menu is a menu, not a default; several named styles are slop-adjacent themselves.
- **Dashboard craft:** goals not vanity totals, goal progress as ring, small chart each instead of five lines in one, fewer gridlines, widget titles, mobile order by importance.
- **Table craft:** merge name and contact with avatar, delete mostly-same columns, flag only unusual rows, frequent actions visible and rare ones in menus, mobile row becomes a card with less information.
- Profile page is about the person: picture, rank, best stats first; rare switches on their own pages; plain rows over outlined cards; loudest button must be the most important or it shrinks.
- Too many buttons: main actions in a bottom thumb panel, occasional actions behind a menu, once-only questions in a drawer, focus state gets its own screen.
- **Rank user journeys** by importance and frequency; visual hierarchy follows that order. Venue lens (test): design for the room and posture — hearth, workbench, reading nook, anywhere — not only the screen.
- Mobile landing: hide the menu, keep logo plus one button, words and button low near the thumb, photo faded behind words.

### 3.4 Images and artwork

- All artwork in one app shares one style, one light, one quality level. Mixed styles read as AI-clubbed and cheap.
- Real artwork over empty gradients. The hero image decides fast; make it the best asset in the app.
- No stretched, blurry, or cropped-wrong images on any phone size.
- Faces and figures must look dignified and correct. Wrong hands, wrong text, or distorted faces kill trust instantly.
- **Category metaphor from the product itself:** The hero scene explains the business without words — a bento box filling slot by slot, flavours lining up, treehouses glowing like fruit. If the hero could belong to any app, it belongs to no app.
- **One persistent hero object (test):** Keep one product object anchored while scenes change around it. Identity comes from the object, not decoration. Strong for product and brand apps, wrong for utility screens.
- **Colour world (test with caution):** One saturated colour field makes a brand recognisable from a thumbnail. Works on marketing surfaces; inside the app it can fight contrast, calm, and 60/30/10 restraint. Loud is not automatically premium.
- **Giant word as layout (test):** Brand word set huge behind the subject. Hero and marketing screens only, never body UI.
- **Three-beat headline (test):** Short verb triplets carry rhythm in landing and store copy. Use once per app; it turns cheesy fast.

### 3.5 Screens people forget

Every app must design these, not leave them default:

- Empty state: what is empty, why, and the one tap to fill it. Never a blank screen.
- Loading state: skeleton of the real screen, not a lonely spinner, when loading takes more than a moment.
- Error state: plain words, what happened, one tap to retry. No error codes for users.
- Offline state: what still works, what needs internet, no fake success.
- Success state: clear confirmation of what just happened.

---

## 4. UX and navigation rules

1. **Thumb first.** Main actions at the bottom. Destructive actions away from easy accidental taps.
2. **Navigation is visible.** Gestures can help, but a gesture is never the only way. Always show a button too.
   - Pattern menu to test, never all at once: floating pill bottom bar, tab bar that shrinks on scroll, bottom bar that grows into a menu, swipe between tabs, animated tab icons, bottom thumb search, push-over drawer, hold tab for shortcuts, big title collapsing into the top bar, swipe back anywhere. Pick the few that fit the app. A generic boring tab bar reads as a template; ten patterns at once reads as a toy.
3. **Back and Home behave the same everywhere.** The user is never trapped and never loses their place without warning.
4. **Search never dead-ends.** No result means: check spelling, show close matches, show popular items, offer a clear next tap.
5. **Headers help, not block.** A header that hides on scroll down and returns on scroll up beats a fixed header eating the screen, when content is long.
6. **Forms ask little.** One question at a time when possible. Guest continue always visible. Total price and total steps shown upfront, never as a surprise at the end.
7. **Sign-in done right:** no Sign In / Sign Up tabs, Apple and Google first where offered, one clear email button, privacy and terms at the bottom, "last used" badge when helpful. Controls in thumb reach.
8. **Permissions at the moment of need.** Ask for notifications, photos, or location only when the user taps the feature that needs it, with one plain line why.
   - Better: need no permission at all. Use the native photo picker (iOS 14+, Android 13+) instead of asking for photo-library access.
   - Sign-in screens carry our own name and domain, never a provider's raw domain. A login page that says another company's address reads unfinished and unsafe.
9. **Delete and cancel are easy.** If leaving is hard, trust dies and reviews say so. Easy exit is a premium feature.
10. **The app remembers.** Last position, saved items, progress, and settings survive closing the app. Preserve scroll position on back; recently viewed is one tap away (test).
11. **Main button always in the same spot.** Thumb memory builds fast; moving the main action breaks it.
12. **Sticky filters on list screens:** filter chips stay visible showing what is applied, result count and clear-all in one tap.
13. Tab-bar menu (test): floating pill, center notch with main action in the scoop, expanding label on tap, rising bump, morphing pill. Novelty never beats thumb memory.
14. **Dead ends kill apps:** delete anything users cannot actually use — dead View All buttons, unavailable-feature sections. Never tease what is not built.
15. **Use extra width, do not stretch:** on wide or foldable screens, content one side and actions the other beats one stretched column (test).

---

## 5. Motion, haptics, and sound

Motion is where cheap and premium split. Same screens, different motion, different price feeling.

- **Never linear.** Ease-out: fast start, soft stop. Motion should feel like a real object settling.
- **200–300 ms** for most transitions. Longer feels slow. Shorter feels jumpy.
- **Stagger lists and cards** by a few milliseconds. Everything appearing at once feels flat and cheap.
- **Tap feedback:** button scales to about 0.96 and springs back. The user must feel the tap registered.
- **Sheets and menus open from the thing tapped**, so the eye follows where it came from.
- **No cartoon bounce** in a premium app. Calm, soft, sure.
- **Respect reduced-motion settings.** Less motion, same clarity.
- Haptics: small, rare, meaningful — success, selection, warning. Buzzing on every tap feels cheap.
- Sound: off by default unless sound is the product. Never surprise the user with audio.
- **Timing numbers:** stagger list rows about 50 ms apart; dropdowns 150–250 ms; popovers start at 0.95 scale, never 0; exits shorter than entrances. Respond under 400 ms (Doherty threshold) or it feels broken.
- **Named laws:** Fitts's law — big and close beats tiny and far. Hick's law — every extra choice slows the decision; cut the menu.
- Animation craft: squash-and-stretch, anticipation wind-up, follow-through settle, arcs not straight lines, ease-in-out for on-screen moves. No bounce on everyday UI; a delete dialog should not jiggle. Save bounce for delight.
- Expand the same element instead of swapping it, so the eye never loses it. Practical transitions to pick from, few per app: hold-to-confirm for safer deletes, OTP auto-advance, button morphs into progress, skeleton hands off to real content, origin-aware menus, checkmark draw, toast stack. A transition catalogue is a menu, never a checklist.
- **Motion reference library:** 60fps.design (2,219 shots, 509 apps, 116 filters across Patterns, Elements, Gestures, Effects, Categories; free previews per filter, full access is a paid PRO tier — buy only if a project needs deep browsing) — a large, filterable gallery of real UI animations from best-in-class iOS apps (onboarding transitions, loading states, empty states, gestures, pickers, rings, dials). Use it before designing any signature motion or transition: study timing and craft, then design our own. Reference, never copy; another app's signature motion pasted into ours is template work with better taste.
- **Adopted tools (CEO authorized 2026-12-26, verify-first proof on GitHub before adoption):** Diagram Design concept (MIT) adopted as our own custom skill — deletion-first diagrams, brand tokens before drawing, one self-contained HTML+SVG file, no scripts; third-party package itself not installed after it failed an execution-risk check, principles distilled in our words. Awesome Harness Engineering (CC0) adopted as read-only reference: ratchet principle (every agent failure becomes a permanent check), plan artifacts as state, deterministic verification before human review, typed short handoffs, permissions as structure not prose. Cybersecurity skills library (Apache-2.0, NOT by the company its name suggests — borrowed name warning) cherry-picked into a launch checklist only: guest identity, input/spam abuse, payments, privacy/data, API rate limits, secrets/supply chain; whole library never installed. Guardrails for all adopted tools: licence checked, maintenance checked, no credentials handed over, no unknown code run, duplicates of what we already have are skipped.
- **Free reference stack first:** 60fps free previews for motion; Pttrns for mobile patterns; Vibecode Design Library and Pixlpin for open screens and flows; Dribbble, Behance, and Figma Community for craft (concepts, not shipped proof); the App Store and Google Play themselves for always-current real apps. Paid libraries (Mobbin, Refero, Page Flows, 60fps PRO) only when a project needs deep search — free first is the rule, same as domains.
- **One signature motion per app:** One memorable motion tied to the product story — bottles roll and each flavour names itself, a bento fills slot by slot. Motion demonstrates the product, never decorates. One signature, everything else calm.

---

## 6. Words and content rules

1. Write the outcome, not the mechanism. "Your words stay on your phone" beats "local-first architecture."
2. Short sentences. Simple words. One idea per line on key screens.
3. Honest claims only. No invented numbers, no fake reviews, no medical or money promises we cannot prove.
4. Every claim in the store listing must be true in the live app today, not planned for later.
5. Error and empty messages tell the user what to do next, in friendly plain words.
6. Button labels say what happens: "Start free trial," "Download for offline," not "Continue" when money follows.
7. If we do not know what to write, we ask. We never ship a blank or placeholder.
8. **Explain disabled buttons:** show why the user cannot continue yet, beside the button.
9. Errors explain the fix: "enter a valid email" beats "invalid input." 

---

## 7. Pricing and paywall rules

### 7.1 Choosing the model

- **One-time price** fits finished content or a finished tool: pay once, own it. Simple, trusted, no billing fear.
- **Subscription** only when value keeps coming: new content, cloud cost, live service, ongoing updates the user can feel. Subscribing to static content feels like a trap and refunds follow.
- **Lifetime option** beside a subscription helps premium users who hate subscriptions, priced so it does not kill the subscription.
- **Free with paid upgrade** fits apps where the free result proves value fast.
- Price follows value and depth, not our effort. Users pay for the result and the feeling, not our hours.
- A premium price needs premium proof before the paywall: real result, real artwork, real depth shown. High price with thin proof reads as a scam.
- **Too cheap also lies (test):** a very low subscription price can signal low quality and attract users who never value it. Price higher than instinct, then prove it with the result shown before the paywall. Evidence from refunds and conversion decides, not fear.

### 7.2 Paywall screen

1. Show the result first, then the price. Blurred real preview beats a feature list.
2. One clear recommended plan. Too many plans freeze the user.
3. Total price upfront. Trial length, price after trial, and renewal date in plain words on the same screen.
4. Trial timeline shown simply: today free, reminder before charge, charge date. Send the reminder. Surprise charges create refunds and one-star reviews.
5. Restore purchases button visible. Cancel instructions easy to find.
6. Close button visible and honest. No fake close buttons, no guilt text, no countdown pressure we invented.
7. Localized pricing per country where the store allows it. One US price for the whole world leaves money and users behind.
8. Test price like a feature: change one thing, watch conversion and refunds, keep the winner. Opinions do not set price. Evidence does.

- Action labels over problem labels: say what to do, not only what is wrong. Errors under the field in plain words.
- **Wait narration:** long waits narrate real steps or send the user back into the app with a background notice. Never leave them unsure whether leaving cancels the job.

### Paywall that earns trust

- **Note from the team** — a short honest human note — is a locked candidate for premium paywalls. Goal-focused copy in the user's own words; best real review as testimonial; trial timeline in three beats: free today, reminder, charge day.
- Feature-list paywalls are the weakest form. Discount front-center belongs on exit or sale screens only, never as the main face.
- **Removal-risk dark patterns, never ship:** fake countdown or markdown, "one-time" offer that returns, trial missing price or billing date or cancel steps (all three required), hidden or delayed close button, weekly price that bills yearly, free-trial toggle tricks.
- Hard-paywall decision rule (test, CEO call): do free users make the app better for payers? Yes, free tier. No, hard paywall is defensible. It conflicts with our free-complete-small-result proposal, so it does not auto-lock. Paid-to-free is easy; free-to-paid causes backlash.

- **Sixteen payment screens, all designed:** paywall, going to checkout, still confirming, confirmed, cancelled-nothing-taken, already paid, cannot reach payments, receipt email, billing page, change plan, update card, payment failed, cancel plan, ask refund, refund on the way, account on hold. Missing states are where trust dies.
- Regional pricing bands (test): honest country bands where AI or service cost differs, never a lesser-feeling app for poorer regions.
- Paywall-close exit survey (test): route by reason, offer more free value for try-more. **Instant half-price on close is rejected for premium:** it trains reject-to-get-discount and insults full-price buyers.

### Premium price presentation

- Small, understated, clean whole numbers. No .99 games. Minimal emphasis; the product sells, not the price. A giant loud price is a discount-store signal.
- Per-use framing (price per day, per serving) only beside the full price, with the usage assumption stated. Framing that hides the total is a dark pattern.
- Value/You-Pay framing beats a giant slash price (test).
- Never undercut your own plan: a sale or intro offer better than the subscription kills the reason to subscribe (test in trial design).
- Best offer above the fold, threshold clear per region and currency. A buried offer is an invisible offer.

### 7.3 After payment

- Never close the paywall silently. Show "You are Pro now," list what unlocked, and go straight to the feature the user tapped before the paywall.
- Verify payment on the server side where a server exists. The phone alone saying "paid" is not proof. Hiding a button is design, not security: a browser-side paid switch can be flipped by the user. The payment provider webhook tells the server who paid, and the server checks every paid-content request. Test question for every paid feature: is this checked in the browser, or on the server?
- **Fast on the screen, truth on the server (Locked, intake 2026-12-28):** entitlement — who paid, trial active, cancelled, refunded — is decided server/store-side, never by a flag on the phone. Screen may update optimistically; access truth never does.
- **Paywall bypass pre-launch test list:** try all twelve before charging money — flip paid flag in browser, close paywall via inspect element, call paid API directly, replay old receipt, refund then check access removed, cancel then check access ends at period end, expired promo code rejected, phone clock set back does not extend trial, reinstall does not mint a new paid trial, plus-alias email does not reset trial where account exists. Shared login and other-country price: accept within store rules — no family-punishing crackdowns, no region policing beyond what stores enforce. Free apps skip this list; fear is not architecture.
- **Guest period is not a paid trial (reconciled with 13A):** delete/reinstall = fresh guest start stays true for the free opening period, no fingerprinting, no secret linking. A paid trial is different: anchored to store account/server entitlement, so reinstall restores the same trial state instead of minting a new one. Honest users never punished for reinstalling; trial abuse closed by entitlement truth, not tracking.
- Refund path and support contact easy to find. A fast, kind refund saves the review and sometimes the customer.
- **Watch billing failures, not only conversion:** trials can die from card/billing errors while the paywall looks fine. Monitor trial-to-paid failure reasons, use store billing retry and grace periods, alert on spikes. A no-trial variant is a fair test when billing loss eats the trial's benefit.

### 7.4 Money hygiene

- Apply for the Apple Small Business Program manually; 30% commission can become 15%.
- Count real costs before pricing: store commission, server, AI or API cost per user, support time, refunds.
- Watch refund rate and trial-to-paid rate, not only downloads. Downloads are vanity. Paid retention is truth.
- **Tool and subscription audit before renewal:** list every paid tool, its job, renewal date, and free alternative. Swap only when quality, limits, and commercial rights pass — a free plan is not commercial rights, and a $0 tier that forbids commercial use or caps output is not a swap. Slide prices in reels are claims, not evidence.

---

## 8. Marketing and store-page rules

### 8.1 Store page (ASO)

1. **Icon first.** It must read clearly at tiny size, one idea, no small text. Test it small, beside competitor icons.
2. **First three screenshots sell the app.** Benefit words big on top, real app screen below. Outcome first, feature second. Most users never swipe past three.
3. Screenshots must match the live app exactly. Fake screenshots risk rejection and refunds.
4. Title and subtitle: what it is plus the main benefit, in words users actually search. Honest keywords only.
5. Preview video shows the real result in the first seconds. No logo intro wasting the opening.
6. First two lines of the description carry the promise. The rest is proof: what is inside, who it is for, privacy in plain words.
7. Ask for reviews only after a success moment inside the app. Never block the app behind a review ask.
8. **ASO keyword audit, method not vibes:** title carries the words users actually search, subtitle adds more with no repeats, keyword field (100 characters) takes the rest. Find terms from store autocomplete and search-popularity data, check current rank for the top terms, and pick winnable ones — real volume, beatable competition. A pretty name nobody searches wastes the most valuable characters in the listing. Re-audit after launch; rankings move.

### 8.2 Outside the store

- One promise, one link, one action per post or page. A post asking for three things gets zero.
- Show the result in motion: short screen recording of the real moment of value beats any poster.
- Content pillars: the problem, the result, the story behind it, proof from real users. Rotate. Never post the same copy twice.
- Every post ends with one easy invitation: try it, comment, or share. Pick one.
- Social proof must be real: real users, real words, real numbers we can prove.
- Build the share moment into the app: a result worth sending to a friend, shared only by the user's own tap.
- Landing page mirrors the store promise: same words, same hero, one download action.
- Launch where the users already are. A small right audience beats a big wrong one.
- **A/B rounds demo (test):** Generic version vs designed version, blurred first then sharp, with an action question per round: "Which one would you book?" Strong before/after format — but the opponent must be honest. Rigged strawmen are hype, not evidence.
- **Comment-a-keyword CTA (rejected as a growth model; narrow test only):** gating a link behind a comment is engagement bait when the link could sit in the caption, bio, or on the slide itself — never do that. Only fair test: something genuinely personalised that cannot be posted publicly, public link still reachable without a comment toll.
- **One save-worthy frame per post:** Design one frame worth saving or screenshotting and sending to a friend.
- **Closing choice question (test):** End demos with a genuine either/or question. Cheap comment driver; keep it real, not bait.
- **Free-browse funnel:** Free tier lets users browse the full library; the value gate sits elsewhere. Matches our rule: free must be genuinely useful.

- **Share-preview QA:** before publishing any link, check how it looks shared — image not cut, title not truncated. Every post needs its share image, title, and description set on purpose.
- **Citable content:** clear information, original sources, real statistics, clear headings, specific dates. This is what AI answers and search engines cite. Question-led pages: one best helpful page per real customer question.
- **AI-search visibility (test):** users now ask AI assistants, not only search engines. Landing content should answer the exact questions people ask AI. Inside stores, ASO still rules.
- **Interactive demo beats bullets:** let the user tap and feel the difference instead of reading claims. Transfers straight to onboarding.
- **Competitor ad research (test):** public ad libraries show longest-running ads; long-running usually means working. Study positioning, never copy claims.
- **Reddit conduct:** show up in real conversations, human language, add value first. Communities spot promotion instantly. Astroturfing is rejected, permanently.
- App name carries search terms. First screenshot is never a login screen. Demo video and listing event where the store supports them.
- **Nine research gold mines:** review sites, forums and comments, search data, feature-request boards, help centres and changelogs, ad libraries, watching the first user on their current tool, front-line staff, papers and engineering blogs.
- **Rejected:** guarantee-and-scarcity pitches ("results in 6 months or free, only 4 spaces") as a model. Unverifiable promise plus pressure is not premium.
- **Screenshot slot order:** 1 = the app in one sentence, 2 = main function, 3 = viral feature, rest = competitor gaps. Flowing brand background across slots, best number on top, real mockups not AI renders, headline readable at search size, A/B test in the store console.
- **Viral-feature test:** understandable with no explanation, uses something of theirs, result has an opinion people challenge, friend asks to try it. Judge promotion by downloads and revenue, never views. Five concepts times five hooks; first 10 seconds carry the hook; outcome not features; never hide the viral feature.
- **First 1,000 users (test):** many small creators over one big name, creator codes with commission, search ads on competitor names, invite links, community replies disclosing you built it. Mass-DM volume is spam-adjacent and rejected.
- **Visible, not exposed:** work online, family offline. One great photo consistently everywhere, one clear bio everywhere, talk business not personal life, let users and partners tell the story. Audit what search and AI answers show for the app and founder name, fix it proactively; invisibility lets others define you.
- **Free subdomains are for testing, never the premium face:** free subdomain services (DigitalPlat suffixes, DNSHE, isroot.in, pp.ua, is-a.dev and similar, catalogued in the free-for-dev list) are fine for prototypes, staging, and throwaway support pages. A flagship or paid app on a free subdomain reads cheap and can vanish with the provider; the real name gets its own domain. Free-tier catalogues are a launch-cost menu, read every limit before depending on one.
- **Claim the name everywhere as one launch step:** store name, domain, same handle on every platform, trademark check — before someone else does.
- **AI presenter disclosure:** any AI face or voice in promotion is labeled as AI, sources credited. Real story beats AI-slop content; authenticity claims from reels are cited claims only, verified before public use.
- The show is the ad (test): build-in-public content promotes the maker and process first, product second, inside our honesty limits. Adjacency (test): launch where users already gather; borrowed attention from placement is fine, staged drama is not.
- Audience is not revenue: fame without a product behind it does not pay. Attention serves the app, never replaces it.
- **Rejected permanently:** staged media drama, slipping into unrelated coverage, hostage negotiation, "#1 in the world" superlatives, domain-speculation hype.
- **Show finished work before the pitch:** build the thing from their real details, host a preview link, send that. Check each yourself, keep it to a few, never hundreds. Demo-first, human-checked, low volume.
- Promotion reel pipeline: Raw / Style / Export folders, 2–3 reference reels define the style, preview before full export, captions kept off the face.
- Design-system components over random UI, plus an anti-slop audit pass over screens before release. Specific tools are verified for existence and licence before adopting; star counts in reels are claims, not evidence.
- **"Free" honesty rule:** state total cost — hardware, keys, time, limits — or do not claim free. A $0 tool needing a big GPU is not free.
- Review that shows disagreement explicitly before the next step (test); persona theatre around it is not the point.
- Review reciprocity (test with caution): ship the begged-for feature, say "you asked, we built it," then ask after value. Bait buttons that secretly open the review prompt are rejected.
- **Rejected:** anti-thumbnail clickbait that starts an argument the content must finish. It fights premium trust.
- **Intent before polish:** views and downloads do not pay. Low-intent traffic will not convert however good the onboarding is, and optimising onboarding on the wrong audience wastes months. Judge every channel by paid conversion and profit, and set the kill rule before spending: review date, maximum spend, minimum paid result. Cut what is not working fast; doubling down only follows evidence.
- **Message match (test):** the ad's exact promise, the landing/funnel wording, and the onboarding promise say the same thing in the same words. A web funnel can test onboarding variants faster than store releases, inside store rules — it never becomes a way to steer digital-goods payment around store in-app purchase.
- **Creator/UGC economics (test):** niche fit matters, but communication speed and format discipline matter more. Cap view bonuses before a viral-but-non-converting video wrecks the budget; creators are data points, we own format and scripts; rotate creative every few weeks because the same ad decays. Study competitor ad formats, never copy them bar-for-bar.
- **Lifecycle email (test):** a short honest sequence after sign-up (for example day 0, 1, 3, 7, 14) only with consent, one-tap unsubscribe, each mail giving value or help — never pressure. No email programme for an app with no account; in-app guidance instead.
- **Bundle distribution (test):** a place inside an existing large platform's bundle or partner offer can beat ads for reach. Eligibility, trial end date, and price after trial stated plainly upfront, or it becomes a dark pattern.
- **Support agent with disclosure (test):** automated replies for common questions, qualification, and booking are fine when the user knows it is automated and a human handoff is always visible. Growth comment/DM automation stays rejected; disclosed customer support is different.
- **Social-link QA:** test the exact store link from inside social apps' in-app browsers, where store links can silently fail. One device-detecting landing link that routes iOS/Android correctly beats separate raw links, and its clicks are counted.

### 8.3 Positioning

- Know the one line: who it is for, what result it gives, and what pain it removes. If we cannot say it in one line, marketing will wander.
- Compare on outcome and feeling, never attack competitors by name in store assets.
- Price is part of positioning. Premium price plus premium proof says quality. Premium price plus weak proof says avoid.

---

## 9. Retention rules — reasons to come back

1. First session ends with a result saved, progress shown, or a clear reason to return.
2. Notifications: personal, useful, rare. At most one a day, and only if it truly helps. Generic blasts get the app deleted.
3. No guilt mechanics. Streaks and badges only where they fit the product and help the user, never to shame.
4. Progress the user can see: saved items, history, completion, growth. People return to what they built.
5. Updates users can feel. Release notes in plain benefit words, not "bug fixes and improvements" every time.
6. Win-back with value, not pressure: show what is new since they left.
7. **Activation event:** name the single event that best predicts payment or staying. Funnel everything to it in the fewest clicks, track drop-off at every step — that funnel is the second onboarding. Review prompt at first real completion.
8. Gamification (streaks, XP) is a test, never addiction design. "Almost forced to pay" framing is rejected for premium and calm apps.
9. **Notification service, three steps:** save the row with a unique key first so it never sends twice; check it is still true before sending, never remind about a finished thing; send with expiry, or it can arrive weeks late. Push only time-sensitive, rest in the in-app bell. Bundle, ease off when ignored, quiet hours, daily limits, learned timing. Notifications are the only time an app speaks first; earn it.
10. Share reason built in (test): correct but personality-free feels generated. Color and font alone are not identity; weave theme, mascot, or storyline into features, or give a real reason to share results.
11. **Leave-and-get-notified:** long jobs (export, generation) let the user leave and ping when ready. Never trap the user on a spinner screen.

---

## 10. Trust, privacy, and security rules

- Collect the least data possible. Data we do not collect cannot leak.
- Say in plain words what stays on the phone and what leaves it. Privacy is a selling point when true.
- Privacy policy exists even for zero-data apps, linked in the store and inside the app.
- Account creation means account deletion inside the app, plus a web deletion path where the store requires it.
- Store data-safety and privacy labels must match real collection, including third-party SDKs. Mismatch is a rejection and trust risk.
- Secrets never live in the app or in public code. A leaked key gets rotated immediately, not later.
- If user data is stored on a server: row-level security on, tested with a second user account trying to see the first user's data. Daily backups, tested restore.
- Sandbox and test payments never touch live money. Test mode stays test mode.
- Support contact is real and answered. Silence after payment is the fastest way to lose a premium name.
- **Pre-launch money and security floor:** support email and password resets from our own domain (free forwarding is fine, provider domain is not), terms page beside privacy policy, database backups with tested restore, row-level security proven with a second account, no secrets in the frontend, **spend caps on every API key and rate limits on AI calls** so one bug or abuser cannot create a surprise bill.
- **Free-tier cliff:** free plans end suddenly at scale and get expensive fast. Know every limit, set usage alerts before the cliff, check startup credits we honestly qualify for, and know cost per user before growth arrives.
- Feedback ladder: in-app feedback beats a bare support email; session replay only with clear consent, masked inputs, and a privacy line that says so. Auto-generated fixes from replay/analytics tools stay proposals — a human reviews before anything ships.
- **OWASP Top 10 as pre-launch checklist:** broken access control, misconfiguration, supply chain including AI-hallucinated package names, crypto failures, injection, insecure design and paywall bypass, auth failures, integrity and fake payments, logging failures, exception detail leaks. AI-era additions: slopsquatting, prompt injection, exposed API keys in generated code, excessive agent permissions.
- **Sixteen login screens, all designed:** sign up, email code, code expired, log in, wrong credentials, forgot, set new password, logged out, too many tries, log out, log out everywhere, change email or password, edit profile, delete account, account deleted. Ready-made auth, never build our own; native sign-in over web redirect, one less losing screen.
- **AI privacy pattern:** no account, no email, no training on user content, identifiers stripped before any provider, history stays on device. Voice and dictation on-device first; voice never leaves the machine by default.
- **Risky-action guardrails:** safe mode by default, rule-breaking actions blocked, nothing irreversible until the user explicitly confirms. Clip or reuse only what we have permission to use.
- **Undo over confirm** for low-risk actions, with a short undo window. Confirm dialogs are for truly destructive actions.
- **Form cluster:** mark optional fields; format hints before the error; inline validation when leaving a field, not a wall of red at submit; smart defaults prefilled; autocomplete where it helps; password rules shown upfront, paste allowed, show-password toggle.
- **Claim before you promote (intake 2026-12-28):** name, domain, handles, and trademark check are claimed before public promotion, not after downloads arrive — a copycat story in intake lost all three after publishing. Fear of copying is not a marketing strategy; claim the assets first, then promote loudly.
- **Core logic lives on the server (Locked):** the app's main brain, secrets, and entitlement truth stay server-side; the shipped app holds presentation and cache, never the crown jewels. Obfuscation slows a copier, server isolation starves them.
- **Release-build hardening (Test, paid apps):** code obfuscation and symbol stripping on release builds, mapping files kept private for crash reports; signature lock / runtime protection only where cloning risk is real and honest users, accessibility tools, and store review are tested against it. Anti-LLM decoy traps in shipped code are rejected — honeypots confuse maintenance and store review and create false confidence; nothing makes copying impossible, only slower and less profitable.
- **Contrast every state:** hover, disabled, placeholder, text over images — not only normal text. Visible keyboard focus. Selected states obvious with checkmark and border, never colour alone. Destructive actions separated from save and continue.
- **Every-app security gate (CEO, 2026-12-30):** the security, legal, and
  break-test checklists apply to every Venniverse app and surface — iOS,
  Android, website, backend — existing and future, not one app only.
  Before every production release, each item is marked PASS, FAIL, or
  N/A *with evidence* (what was checked, where, result). N/A without
  evidence is a FAIL. CEO sign-off closes the gate; no sign-off, no release.
- **Kids and consent:** anonymous by default; no tracking or ads SDKs;
  COPPA review before any app a child could use; explicit consent before
  SMS, email, or biometrics are ever used; fonts and assets self-hosted,
  no third-party CDN or tracker requests from our pages.
- **Spending kill switch:** every paid or free-tier service has a cap,
  a usage alert, and a named kill switch that stops spend without
  breaking honest users' saved data. Caps alone are not enough.
- **Never trust the client:** payment, premium/entitlement, login, role,
  price, and partition/ownership checks are all server-side. No secrets
  in the app bundle. No direct database access from the client.
- **Isolation:** changing an ID in a request must never reach another
  user, app, or platform record. Server checks ownership/partition on
  every query, deny by default. Tested by trying it, not by reading code.
- **Abuse limits:** rate limits on every user-input surface; trust only
  the platform's real client IP (spoofed IP headers must not bypass
  limits); DDoS/WAF protections on where the platform offers them.
- **Tokens and passcodes:** crypto-random only, never Math.random or
  time-based guesses; hashed storage; constant-time compare; single-use
  codes rejected on replay; expiry enforced server-side; attempt limits.
- **Input safety:** schema validation on every input; safe JSON parsing
  (prototype pollution); regex reviewed for ReDoS; Unicode normalised
  before checks; XXE/template injection checked where XML/templates exist.
- **Cache safety:** private ticket/account responses are never cached;
  public pages tested for cache poisoning.
- **Auth surfaces, only if present:** if an app adds JWT, OAuth, SAML,
  GraphQL, or WebSocket, that surface's attack checklist (alg confusion,
  redirect, introspection/field auth, socket origin/auth) becomes
  mandatory before launch. Absent = N/A with evidence, never skipped silently.
- **Support/chatbot words:** CEO approves the exact substantive text.
  No invented policy, prices, or promises in replies.

---

## 11. Store review rules

### Apple App Store

- Every button works. No placeholder, no "coming soon," no broken links.
- Login in the app means demo credentials in review notes.
- Digital goods sold through Apple in-app purchase only.
- Every permission has a clear reason string in plain words.
- AI-generated content is disclosed where required.
- Screenshots equal the live app.
- Social login offered means Sign in with Apple also offered.
- Account creation means in-app account deletion.
- Do not mention Android or competitor platforms in the iOS listing.
- Read the guidelines while building, not after rejection.
- EU listing can expose an individual seller address. Use a business address or company, or skip EU until ready.
- Old versions stay on phones. Ship a polite please-update screen early, before we need it.
- Featuring nomination form lives in App Store Connect. Use it when the app is truly ready.
- Budget the Apple Developer fee: $99/year.
- Website-in-app risk (Guideline 4.2, minimum functionality): a wrapped website can be rejected. Prove native value: real offline state that is not blank, native tab navigation, share sheet, notifications only if truly useful, and reviewer notes explaining the native features.
- Nine classic rejection reasons, check all before sending: crash or placeholder screens, website shell, no privacy link, no account deletion, no demo login, digital sales bypassing in-app purchase, Google login without Sign in with Apple, screenshots not matching the live app, no support link.
- Support link and privacy link both live and working before submission, not added after rejection.
- Disclose third-party AI providers and what data goes to them, in the app and listing, before review asks. Mark paid/Pro features clearly in the description. Sanity-check plan prices against each other — a monthly price displayed above the annual price is a rejection and a trust break.
- Version gate from day one: please-update screen built early, because old versions stay on phones for a long time.

### Google Play

- Closed testing: 12 testers opted in for 14 continuous days before production access. Invite about 20 to survive dropouts.
- Delete-account path in app plus web link.
- Data Safety form matches real collection, SDKs included.
- Privacy policy even with zero data, in store listing and in app.
- Send testers the opt-in link, not only the store link.
- Plan buffer after closed testing: production access needs its own application form and can take days. Check Play Console crash and ANR rates before widening rollout; Android device sizes vary more, so dynamic layout, never hard-coded pixels.

### Both stores

- Rejection-proof before sending: audit listing, declarations, asset sizes, policy wording, and the console error list.
- Phased rollout for risky updates. Watch crashes, then widen.

---

## 12. Performance and QA rules

1. **Cold launch on a real phone first.** CEO checks on his own phone and is satisfied before friends or testers are invited.
2. Test on a cheap, old phone and slow network, not only the best phone on fast Wi-Fi.
3. Test every phone size we support: smallest, common, largest. No cut text, no overlap, no stretched art.
4. Fast is a feature. Screens respond instantly; heavy work shows progress; nothing freezes without feedback.
5. Crash reporting on from day one. A crash we cannot see is a crash we cannot fix.
6. Accessibility check: large text, screen reader labels on main actions, contrast, reduced motion.
7. Test the money path end to end: trial start, reminder, charge, restore, cancel, refund, delete account.
8. Test the bad days: offline, server down, payment failed, empty account, first launch, update from old version.
9. Verify on the exact link and build the user will open. Fixed in one place is not fixed everywhere.
10. **Ten loading states, designed not default:** prefetch on intent; optimistic UI (update now, server catches up); blur-up images, never a blank box; reserved space so layout never jumps; no white flash between screens; streaming results shown as found; honest progress percentage; preload the next batch; auto-retry with countdown on disconnect; leave-and-get-notified for long jobs. Text and prices render first, images load behind.
11. Image discipline: modern formats, compressed before upload. Session-replay or heatmap tools only with clear consent; privacy rule stands.
12. Crash and support-email alerts land in chat the same day. One dashboard merging support, feedback, and feature requests. Watch real usage and cut unused features.
13. **Row virtualisation:** rendering, not data, makes lists slow. Visible rows plus buffer, reuse offscreen, stable IDs, preserve scroll height, test with 10,000 items.
14. **Perceived speed:** tiny image preview with text, real image fades over; cache last screen for instant open, refresh behind; optimistic actions queued offline; upload media while the form is still being filled. Per-section loading: own skeleton, fixed space, per-section error and retry while the rest works; optimistic save with rollback and message.
24. **Backend speed checklist (intake 2026-12-28):** hunt N+1 queries — one page, one database trip, not a hundred; index columns searched and sorted by; cache rare-change data (settings, menus, reference lists) with expiry; lazy-load images below the fold, hero image first. Applies where a server/database exists; static/free apps take only lazy images + cache. Measure before and after — speed work without numbers is guessing.
15. Testing pyramid: many unit, fewer integration, few end-to-end journeys. Tests from the beginning, not after launch.
16. Reliability parable: retries and health checks can stampede a recovering system. Retry with backoff and jitter; monitoring must never kill capacity.
17. **Never block the user on background work:** uploads and analysis run behind the scenes with honest progress; a 10-second frozen screen teaches users to leave.
18. **Join the numbers before deciding:** events, user activity, and payments live in different tools; joined, they show which action actually predicts paying (the activation event). One tool's funnel alone can lie by omission.
19. **Fake data for QA and screenshots (test):** generated names, emails, and addresses in tests, demos, and store screenshots. Never real user data in any of them.
20. **Experiment discipline:** one change at a time, feature-flag split, enough users before judging — five conversions from ninety people is noise, not a breakthrough. Weekly review cadence beats daily tinkering. Vendor statistics about other apps' revenue are claims, not our evidence.
10. QA gate before publish: **PASS**, **CONDITIONAL PASS** with named risks, or **BLOCKED**. No silent shipping past a block.
21. **Persona QA matrix (Test, intake 2026-12-27):** testers combine device size + language + text size + direction in one persona — small phone, largest text, long language, right-to-left — because that is how real users arrive and where layout breaks first. Sizes and large text tested separately miss the combination.
22. **Parallel agent testers (Test):** AI agents exploring the native app like new users on many simulators/emulators at once, each filing a bug report with numbered screenshots; modes include reproduce-one-bug-on-every-phone and compare-two-versions. Extends browser-agent QA to native. Trial on a public-repo app first with run cost measured; runners are free only on public repos and model cost is per phone, so estimate full cost before adopting. Verify the tool (licence, maintenance, scope limits) before it enters the stack.
23. **Agent findings never gate release (Locked guardrail):** agent runs are non-deterministic and a finding can be wrong — findings are leads for human review, kept non-blocking, never a replacement for deterministic tests on money path, login, or data integrity, and never a substitute for CEO phone check. Every agent run carries cost cap, turn cap, screenshot cap, time cap, and host blocklist set before it starts; fake accounts and data only, never real credentials or production.
25. **Break tests, every build (CEO, 2026-12-30):** airplane/offline
    (honest error, no fake success, typed text kept for retry); biggest
    text size (readable, no overlap/clipping); half-filled form, swipe
    away and back (no crash, no accidental submit, state clear); five
    fast taps (one action only, no duplicate tickets/charges/records);
    dark and light mode (readable contrast both); rotate; keyboard
    open/close; reopen app mid-flow; emoji and very long text.
    Pass/fail evidence per build; CEO sign-off before production.

**Per-app gate row (copy per release, one page per app):**
App / build / date:
§10 security gate: PASS / FAIL / N/A+evidence per item —
Break tests §12.25: PASS / FAIL per test —
CEO sign-off: yes / no —
11. First-impression QA: squint/blur test and flash test on first screen, icon, and store screenshots before publish. If blur kills it, redesign it.

---

## 13. Building and release rules

- Plan clear before building. Small sample of the exact change shown before full build when design is unsure.
- Show what will be delivered. Mockups are labeled mockups, with the difference said plainly.
- Local first, publish in batches, CEO go before anything public.
- Docs and Black Book update with every real change. Book follows app, never leads it.
- Version content and data so updates never break saved user progress.
- Backups of signing keys, store credentials, and source are load-bearing. Keep them safe and separate.
- Measure the few numbers that matter: activation (first result reached), paywall conversion, trial-to-paid, refunds, retention, crashes. Ignore vanity counts.
- Small fix, small process. Big launch, full gate. Process size matches risk.
- **Art-direction spec before generation:** Template look comes from thin specs, not from the tool. Before any AI-built screen, the project Black Book carries a written spec in this shape: 0 Concept, 1 Art Direction, 2 Typography, 3 Layout, 4 Motion. Named concept plus written rules is what makes output non-generic. Serious specs run to hundreds of lines; that hidden work is the real work.
- **Name the direction:** Every app's art direction gets a name and category in its Black Book, so taste is discussable and reusable instead of re-argued per screen.
- **Direction first, generation second:** Taste decision happens before building, not after. Pick the direction, then build to it.
- Convert text-only documents to Markdown before feeding them to AI tools; keep the original only when charts or tables are the point. Cheaper, cleaner, fewer errors.
- Named style presets in the Black Book are good process. Calling them "secret codes" is marketing; they are prompt shorthand, same lesson as the art-direction spec.
- **MVP ten rules:** one feature at a time; do not build what you can rent; verify demand first; one reason to choose you beats ten nice-to-haves; tests from start; split-test important things; UI needing teaching is too complicated; distribution built into product; scale after users; charge day one.
- Rent the stack (test as decision frame): rented auth, files, email, payments; relational database when data is relational; know backend cost at 100K users before building.
- **Agent guardrail:** agents read and deploy, never apply a database migration alone. Bound agent permissions; crash-fix loops keep human review.
- **Describe v1 in one tweet or it is too complex.** Two-week v1 deadline, cut the rest to v2, real users before perfect.
- Launch-stack cost menu (test, prices move): analytics, crash reporting, email, payments, paywall tooling, and alerts each have a free or near-free tier; know the stack cost before building, not after.
- **Niche checklist:** boring but growing, fixes the 1-star reviews of incumbents, built for one person, people already pay, no giants, daily problem, ongoing need, easy to film. More features is not growth (already above).
- Pay-for-success pricing is worth testing for AI features: failed generations free, charge only for results. Conversion bought by constant promos brings bargain hunters, not loyal customers. More features is not growth; it cannibalises the hero and makes operations harder.
- **Intake means use it (CEO correction 2026-12-26):** reels, accounts, websites and documents sent in are work orders, not filing. Every intake ends with what will be applied and where, proactively, before being asked — or rejected with reason. Never shelve silently.
- **PRD before build:** one-page Product Requirements Document for every feature or small app — problem, who, success measure, first screen to tap to result, features in, out of scope, design rules, price, risks, acceptance criteria. Template: PRD-TEMPLATE.md beside this book. Black Book is the big PRD; no PRD, no build.
- **Definition of done, written before code:** problem, success measure, features, out-of-scope, and acceptance criteria in a short PRD; design exploration and tech plan validated before building; done means built to criteria, tested on a real run, and checked across screen sizes. Saved UI rules live in the project so every build follows them.
- **Theme tokens before screens:** colours, type, and themed components (text, button, card) are set up first, even roughly. Retrofitting a theme across finished screens is rewrites and wasted spend.
- **Exact UI terminology:** name components properly in specs and agent instructions — bottom sheet, skeleton loader, toast, snackbar, alert dialog. Describing shapes gets guesses; naming gets the exact thing.
- **Over-the-air updates (test):** use them for bug fixes where store rules allow, never to change the app's purpose or dodge review. Money and store-console changes always get human confirmation; computer-use agents do not submit prices or listings unsupervised.
- **Design.md file in the repo (test):** one written design-system file — colours, spacing, type, components — that AI tools read before generating UI. Concrete form of the art-direction spec and theme-tokens-first rules; the file lives with the code so every build follows it.
- **AI code review as second pair of eyes (test):** automated review before ship catches what the builder missed; a human still owns the merge. Feed coding agents current documentation, not memory — stale API guesses are wasted builds. Verify any such tool before adopting.
- **Public APIs for prototypes (test):** free public API catalogues unblock prototypes with no backend. Check key requirements, rate limits, and terms; never make a core feature depend on a free third-party API with no fallback.
- **Animation libraries, named options (test):** Lottie, Motion, anime.js, PixiJS are mature picks for signature motion and 2D graphics, licence-checked per project. AI animation repos are verify-first experiments, never pipeline dependencies sight unseen.
- **Rejected hype, permanently:** "One prompt" framing when the prompt is a long curated spec; agency-price claims with no client, conversion, or QA evidence; rigged A/B comparisons; "add the name and send" delivery with no testing, accessibility, rights, or support step. We keep the spec lesson and reject the framing.

---

## 13A. Guest identity, references, and feedback — CEO/Architect call 2026-12-26

### Guest-first identity (LOCKED direction)
- **Rule:** No login wall at launch. A free opening period (JAYA: first 90 days free for everyone) runs guest-first while the login page is built; login appears after, never as a surprise.
- **Rule:** At download/first open, generate a hidden internal install ID (random UUID). Guest progress, saved items, and suggestions live under it. No name, email, or device fingerprint is collected to create it.
- **Rule:** When the user later signs up, the same ID and progress simply continue. There is no merge step and nothing is lost. A separate friendly account ID may be shown after sign-up; the internal ID stays hidden.
- **Rule:** Delete the app = guest ID and guest progress gone. Reinstall = a different new ID and a fresh start. Never secretly restore guest progress — it feels like tracking and risks store-rule trouble. Only a logged-in account restores progress.
- **Rule:** The internal database keeps each install as its own separate record (install ID, install date). Installs are never secretly linked as the same person; only login proves identity. Referral/campaign source is recorded only when the store actually provides it.
- **Check:** Privacy policy and store data forms disclose the install ID; a reset/delete path exists for associated data; restart, sign-up, existing-account login, and conflict cases are tested without silently overwriting either side.

### References and Suggestion Box (LOCKED direction)
- **Rule:** Content apps carry a References tab (side menu): search/filter by person, claim, and evidence tag, with exact locator, edition, region/date/language, proof, and counter-evidence. Users can verify themselves; story screens stay clean, proof one tap away.
- **Rule:** Evidence tags are few, clear, and never merged; each tag on a claim needs its own source. Nearby context is not proof of the exact claim.
- **Rule:** In-app Suggestion Box, no email needed: correction/feedback with screen/claim auto-attached, recorded into our backend queue, contact optional, spam/rate limits, privacy note, thank-you with reference number.

### Character art scale (LOCKED direction)
- **Rule:** One fixed relative scale for all characters/figures. Reject the same-body costume-swap look: each person has a distinct silhouette (height, shoulders, chest, waist, age, posture, face, hair). Where research is silent on a trait, label it art interpretation.
- **Rule:** Placard under the figure: name, group/kingdom, main skill, tool/weapon, one strength; tapping a skill opens its source proof. No power bars or invented rankings.

---

## 13B. Full-read backfill additions — batch 1 (2026-12-26 evening)

CEO rule: read everything sent, fully — in a 100-page book only 20–30 pages are ours, and we read the whole book to find them. Caption-scan coverage is ended; earlier partial sweeps are being backfilled reel by reel. Batch 1: e-commerce/UX account older 114, consumer-growth account older 15, free-tool account older 37, consumer-builder account older chunk 1 of 5 (100). Duplicates merged; only genuinely new matter below. Locked still needs CEO approval, so strong items are marked locked candidate.

### QA, performance, trust
- **State survives resize, split-view, and unfold (Test, locked candidate):** test money and core flows at half-viewport, near-square and wide ratios, and mid-flow resize/fold/unfold; cart, form input, scroll, and progress must survive.
- **Image format by job, with size proof (Test, locked candidate):** WebP general, AVIF for large hero images with fallback, SVG only for logos/icons/simple illustration, never photos; record before/after size at same visual quality.
- **Checkout friction specifics (Test, locked candidate):** promised discount applies automatically, never sell what is unavailable, no irrelevant asks (tips, unrelated upsells) at the payment moment, address autocomplete wherever an address form exists.
- **QR codes generated locally and scan-tested (Test, locked candidate):** never send a password or private data to a third-party QR-generator URL; publish only locally generated QR, physically scan-tested on a real phone; AI QR art never trusted unscanned.
- **No ad spend before tracking is proven (Test, locked candidate):** analytics, conversion events, and attribution proven with one real test install/conversion landing in the ad platform before budget; otherwise spend is unjudgeable.
- **Cloud-device end-to-end video replay (Test):** see UX bugs error logs miss; verify tool, licence, and data handling first.
- **Choose AI models by measured latency on our own messy inputs (Test):** not newest version or cheapest per call; a slower cheaper model can lose the user.

### Design, copy, paywall
- **Variant picker shows the real thing (Test):** visually different options get real preview thumbnails, not abstract colour dots or names alone.
- **Selected extras inside the main action (Test):** selections plus main Buy/Continue must include the extras, or say plainly before the tap that they are separate; silent drop is a broken promise.
- **Main CTA must advance, never loop (Test):** primary button goes to the next decision or result, not a repeat of content already on screen.
- **Descriptive alt text (Test):** every meaningful landing/store/support image described plainly; decorative marked decorative; no keyword stuffing.
- **Opt-in copy names the exact thing (Test):** specific benefit and rough frequency, never generic "news and offers."
- **Post-purchase aha first screen (Test):** first screen after purchase/trial start shows the hero feature working on the user's own goal, not a home menu or settings tour.
- **User-chosen trial reminder timing (Test):** user picks reminder time before charge, exact charge date shown, reminder actually sent at the chosen time.
- **Quarterly middle plan (Test):** when annual intimidates and weekly feels predatory, quarterly is a fair test — total upfront, judged on refunds and trial-to-paid.
- **Discovery sheet + activation checklist (Test):** after first value, one short dismissible checklist surfaces the second feature.
- **No naked AI scores (Test):** any score sits beside its breakdown and source count; a single unexplained number is not shown.

### Marketing and store
- **Answer-first landing intro (Test):** two plain sentences — what this is, who it helps — then hero proof, real FAQ, one true proof line.
- **One curated page per real intent (Test):** genuinely helpful page for one person-and-occasion question; thin doorway/keyword pages rejected.
- **Earned links only, relevance first (Test):** legitimate niche listings, resource pages, journalist-quote platforms, real digital PR; paid links stay rejected.
- **Search-console AI-discovery checklist (Test, verify-first):** AI inclusion setting on, preferred-source deeplink only with genuinely helpful content, social profiles connected where supported for real query terms; ranking hype rejected.
- **Triadic contrast for promo thumbnails only (Test):** colours ~120 degrees apart for thumbnail contrast with a contrast check; never an in-app palette rule.
- **Competitor landing-structure audit (Test):** heading structure, meta, canonical, links, image format/alt — structure lessons only, never copied claims.
- **Pre-launch legal/trust checklist, web (Test):** accessibility, terms, privacy, consent where tracking exists, asset copyright, contact info, pricing/refund disclosure, no fake reviews; a prompt, not legal advice.
- **Claim local profiles only if truly local (Test):** no local presence, no listings theatre.
- **Landing launch checklist (Test):** one CTA above fold, sticky mobile CTA, FAQ, stated support response time, designed confirmation page, robots.txt, meta, share image, alt text, privacy, analytics.
- **Post-purchase useful extra + real vote (Test):** one useful extra and an honest build-next vote that actually influences the roadmap, over discount pressure.
- **Specific-cohort nostalgia angle, dignity limit (Test):** only where the memory and problem are truly ours to claim; health claims need proof or stay out.
- **Mockup/reference libraries licence-checked (Test):** real app screens preferred; named sites verify-first.
- **Mine unfiltered objections (Test):** answer real hesitation reasons from forums/reviews plainly in FAQ/landing; no astroturfing, ever.
- **Reply to all store reviews (Test):** short, human, specific; weekly sweep, none unanswered over a week.
- **Post match audit (Test):** caption promise = cover/first frame = first seconds = delivered link, same words, checked before publishing.
- **Store price-test calendar differs by store (Test, verify in consoles):** plan pricing tests around approval lag; never promise a same-day Apple price test.
- **Review-prompt scarcity and delay (Test, verify current store docs):** spend the native prompt once after a real aha, never in onboarding; wait days before judging rating change. Review forcing and harvesting stay rejected permanently.
- **Name the funnel job before buying creators (Test):** awareness and install-driving content are different purchases; buy neither before the funnel converts.
- **Search ads as paid keyword research (Test):** small capped test bought for converting-term data, not cheap installs.
- **Ad objective ladder and geo discipline (Test):** install optimisation until enough signal, then trial/conversion; broad targeting, geography by purchasing power and language, separate ads per creative — inside kill rule and spend cap.

### Backfill batch 2 — consumer-builder account completed (older 387)
- **Waitlist decays in weeks; it is not demand (Test):** never delay launch for a waitlist count or report waitlist size as users; keep it warm with real value or ship while intent is alive.
- **Confirmation page is a high-intent moment (Test):** one short optional question set after signup/purchase/feedback; label the sample honestly — respondents are the keenest segment, not the market.
- **A vote informs, it never promises (Test):** votes rank demand, roadmap decides; close the loop publicly — shipped, planned, or not building and why.
- **Consent before using other people's photos (Test, locked candidate):** uploading someone else's photo to an AI provider, demoing on strangers, or posting it in promotion needs clear consent first, delete on request; default test set is our own photos and fake data.
- **Cost per accepted AI result (Test):** try cheap-model-plus-post-processing and native on-device pipelines on our own messy inputs before paying for the premium model; judge cost per result users keep, not per call.
- **Egress/render-loop guard before beta (Test, locked candidate):** cap repeated network fetches per screen, usage/egress alerts before any external tester, check provider dashboard after first real-device run; spend caps extend to database/storage egress.
- **Design source of truth to the coding agent (Test):** components/tokens from the actual design file beat screenshots; only files we own or are authorised to use, human reviews output.
- **Instrument duplicate entry points, delete the loser (Test):** same action in two places gets source-tagged events before beta; keep winner, remove or demote loser.
- **Autosave and crash recovery (Test):** user-created work autosaves as they edit and restores after crash/kill/restart with a plain "draft restored" note; check by killing the app mid-edit on a real phone.
- **Self-refreshing daily checklist, no streak guilt (Test):** only where a daily routine is the product; clean reset, missed day shows no shame, no streak loss, no XP.
- **Builder cadence (Test, process only):** Monday named goals, Sunday score the week; night-before top intentions. Operating rhythm, not an app feature.

## 13C. Recovered golden points — full re-read diff (2026-12-26 evening)

CEO order: re-read everything sent today fully and report the difference. Audit of all eight account sweeps plus single items found points that were in raw inventories but missing, weakened, or only in the intake record — the PRD failure pattern. Recovered here; full audit in reread-diff-2026-12-26.md beside this book. Locked still needs CEO approval; strong items are locked candidates.

### Restored — recorded as merged, never written
- **Second-app stack, cheaper on purpose (Test):** every paid service earns its place again on app two; free/cheap tier first. Watch the hidden costs the reel named: database egress fees, auth setup you must build yourself (password reset), email priced per contact, store commission and review delay. Consolidate analytics + error tracking into one tool where it truly covers both. Rejected as blind rules: migrating a working stack only to save small money, and web checkout replacing store in-app purchase for digital goods inside iOS/Android apps — web checkout is right for web sales, store purchase inside the app, never steer around store rules. Web-first is a Test: faster updates and control, but loses store discovery, trust, and push.
- **"What it does / what it replaces" framing (Test):** two honest lines per feature or tool — value, then what it displaces. Real screenshot above, never floating 3D, never invent a competitor claim; if it replaces nothing, name the step/wait/cost it removes or drop the frame.
- **Browser-driving agents for QA (Test, guardrails locked):** repeatable store/listing/link checks with human review of every result; never credentials, never bypass access controls, never submit prices/listings/payments unsupervised.
- **Verify before adopting any listed repo (locked candidate):** listicles are leads, never proof — licence, last commit, maintenance, security checked on the source itself; one tool at a time on real need, never a whole carousel at once.

### Onboarding and product
- **Onboarding psychology, honest half (Test):** easiest questions first so real progress builds fast; "almost done" only when true; customise one thing before entering so it feels theirs; mirror their answers back as visuals; preselect the genuinely recommended default. Dishonest half stays rejected: fake loading, blurred insights, sunk-cost pressure.
- **Say why each question is asked**, one plain line on the same screen. A question we cannot justify to the user does not get asked.
- **Niche copy menu (Test):** health sells a plan with a date; productivity sells one true sourced number; photo/AI sells magic fast proven on their own input; education teaches the first lesson before any paywall.
- **Pivot to the core desire (Test):** when growth stalls, check if we sell a feature while users came for one core desire; re-aim promise, first screen, paywall before adding features.
- **Screenshot reference before generation (locked candidate):** no AI-built screen without a reference image of the intended look beside the spec; name the style direction first, several named styles are slop-adjacent themselves.
- **Identity lock for generated artwork (Test):** specs carry named locks (identity, pose only, studio quality, clean background, upscale) so the same person/product survives every image; preset library lives in the Black Book.

### Design and motion craft
- **Named-transition menu (Test, pick few):** filter reflow, spotlight border, dark-mode wipe, number odometer, text decode (delight only), toggle squash, magnetic button. Ask for motion by name in specs or accept default motion on purpose.
- **Sticky action bar:** on long screens the main action stays pinned in thumb reach.
- **Live preview:** wherever the user chooses or edits, show the real result updating; never submit-to-see.
- **Forgiving search:** typos and near-matches still find results; zero results is our failure.
- **Highlight differences only** when comparing versions/plans/before-after; identical parts stay quiet.
- **Exploded view / drag before-after (Test):** labelled layers that snap back whole; draggable divider the user proves with their own thumb.
- **Redesign detail (Test):** hero top third, fewer boxes, filler cut, units small beside numbers, details carry data. Redesign brief: facts stay identical, only design changes.
- **Exaggerate one scale:** one element honestly huge beats five slightly bigger.
- Avatar choices fit the app world before initials; plus/minus pairs for wide ranges become scroll wheel or direct entry; progress in theme language, never streak shame (all Test).

### Pricing, money, trust
- **Guest checkout (locked candidate):** never force account creation before payment; email for receipt first, account offered after, password optional.
- **Recognisable charge:** billing descriptor, receipt, and in-app plan name say the same name; an unidentifiable charge becomes a dispute.
- **Trust proof at the payment moment:** one real testimonial line beside the pay button; never invented badges.
- **Deletion proof:** delete means deleted — test account, content, backups actually go; say what remains and for how long.
- **Price direction is an open test, both claims on record:** cheap-yearly-wins vs too-cheap-signals-low-quality; neither is evidence, judge on conversion and refunds. Free users cost real money; count it in price and free limits.
- **Downloads are not profit (locked candidate):** judge every app, including the second, on paid retention minus real costs.
- **Check the third feature before paying (Test):** over-the-air fixes, experiments, replay, export, limits — real cost/saving hides there.
- **Session mechanics (locked candidate):** signed tokens, password never in token, OAuth one-time code swap. Unlock only on signed webhook verified server-to-server; success-page arrival proves nothing.
- **Bring-your-own-key / local model (Test):** honest cost architecture where AI cost threatens price, privacy wording updated to match.
- **Scan before opening (locked candidate):** unknown external files/links scanned or isolated before touching machines with store/signing access.

### Store and launch
- **User content means moderation (locked candidate):** filtering, report, block, contact path ship before review and before real users; a suggestion box counts.
- **Apple listing mechanics, verified in console at submission:** name character limit, 1024px icon, current screenshot sizes, App Privacy / Age Rating / Export Compliance / EU Trader forms, TestFlight limits; verification takes days, Mac/Xcode or cloud build planned; website footer carries Privacy, Terms, Support, Delete Account together.
- **Google Play base plans checked before launch:** base plan, offers, grace period, regional prices match paywall words exactly.
- **Nielsen ten, pre-ship pass (locked candidate):** status visible, real-world words, undo/freedom, consistency, error prevention, recognition over recall, shortcuts added never replacing visible path, minimalism, plain error recovery, help findable but unneeded. Failing two or more means redesign, not patch.
- **Package menu checked before building (Test):** validation, query/cache, forms, crash alerts, analytics, subscriptions, internationalisation, icons, toasts, dead-code finder. Missing i18n beside localized pricing is a launch gap.
- Four loader types chosen on purpose: skeleton, masked areas, button spinner, progress bar; photos get blurred preview, not skeleton boxes.

### Marketing and positioning
- **Own the name and the work (locked candidate):** domain, handles, store name, trademark as one launch step, and ownership written down — code, artwork, content, masters, accounts; contractor agreements state who owns what and exit rights.
- **Canonical home (locked candidate):** our own site is the home profiles point to; profiles are rented, site and story are owned.
- **Repetition and placement (Test):** every real milestone gets a story, a date, a place where right people already are; manufactured news stays rejected.
- **Machine-readable facts (Test):** structured catalog page — what, who, price, platforms, privacy — so search and AI assistants recommend accurately; AI-search audit quarterly, striking-distance pages fixed first.
- **Perceived value / one-axis reinvention (Test):** presentation is part of product, priced honestly; familiar category made calmer/more beautiful on one axis beats inventing a category nobody searches.
- **Bundle builder (Test):** users build their own pack, saving beside full price, thresholds localised.
- **Creator brief checklist (Test):** visual hook first seconds, outcome not features, viral feature never hidden, must not look like an ad; judge downloads/revenue, never views. Ads vs creators is one budget decision under the same kill rule; persisting owned assets over rented reach.
- **Distribution is harder than building.** Budget effort accordingly.
- **Sell setup and outcome, not code (Test):** free tools become paid services when people pay for installation, customisation, result; people already paying is the signal, income never guaranteed.
- **Four-role outreach (Test):** hunter, auditor, writer, closer — human reads and sends every message personally; automated volume rejected.

### Rejected, reasons now in body
- Clone a competitor app or copy ads bar-for-bar; disguised Continue-to-review-prompt button; public XP/social challenges for calm premium; scraping leads/reviews/ads; auto-posting and growth automation; face/voice cloning without consent framework; free-LLM aggregation as production stack; piracy-adjacent downloaders; buying/selling unused subscriptions; trading/spyware repos as product ideas; cheap-hosting-on-price guidance; paparazzi/insider/celebrity-access tactics; model and revenue claims as evidence — test on our own inputs.


## 14. Premium scorecard — CTO proposal to test

Score every app before publish. Below 85, we fix before we ship.

| Area | Points | What earns full marks |
| --- | ---: | --- |
| First 5 seconds | 15 | Promise, result, and first tap clear instantly |
| Clarity of flow | 15 | One action per screen, no dead ends, guest first |
| Design consistency | 15 | One palette, one type system, one artwork style, aligned grid |
| Speed and reliability | 15 | Fast cold launch, no crashes, works offline where promised |
| Trust and privacy | 10 | Least data, plain words, easy delete and cancel |
| Pricing honesty | 10 | Total upfront, trial timeline, restore, post-purchase confirmation |
| Store page and marketing | 10 | Icon reads small, first 3 screenshots sell, one-line positioning |
| Retention | 10 | Saved progress, useful rare notifications, felt updates |
| **Total** | **100** | **85+ to publish, 92+ to call premium** |

---

## 15. Categories for new pointers

File every new reel or idea under one of these. Add a category only when nothing fits.

1. First Screen and Onboarding
2. UI Design and Color
3. Typography and Layout
4. Navigation
5. Motion and Haptics
6. Content and Copy
7. Pricing and Paywall
8. Marketing and ASO
9. Retention and Notifications
10. Trust, Privacy, and Security
11. Apple App Store Review
12. Google Play Launch
13. Performance and QA
14. Building and Release Process
15. Money and Business

---

## 16. Open decisions for CEO

These are CTO proposals in this draft. They become locked only after CEO approval:

1. Premium scorecard: 85 to publish, 92 to call premium.
2. Subscription only when value keeps coming; one-time price for finished content or tools.
3. Free version must give one complete small result, never a pure tease.
4. Notifications at most one a day, personal and useful only.
5. This book sits above project Black Books for common rules; project books win on project-specific taste.

---

---

## 17. Intake record

- v1.0 (2026-12-26): first draft. Design, UI, pricing, marketing, trust, store, QA, premium scorecard.
- v1.1 (2026-12-26): reel-pointers document received and read fully (17 pages). Pointers filed category-wise; most were already in v1.0 and were merged as duplicates. New matter added: navigation pattern menu, worked 60/30/10 palette examples with hex codes, paywall webhook/server-check test, Apple $99/year fee, Guideline 4.2 native-value proof, nine classic rejection reasons, support-link and day-one version-gate rules. No usernames kept.

- v1.2 (2026-12-26): account sweep, 19 of 19 reels fully read (caption, transcript, on-screen text). Honest headline: the account is an ad channel for one art-direction prompt library, 14 of 19 reels the same demo with different fictional brands; nothing on pricing, paywall, store review, retention, privacy, or QA. New matter filed: squint/blur and flash first-impression tests, category metaphor, persistent hero object, colour world caution, giant-word hero, three-beat headline, one signature motion, A/B rounds and comment-keyword marketing formats with honesty limits, save-worthy frame, closing choice question, art-direction spec sections for Black Books, named direction. Rejected as hype: "one prompt" framing, agency-price claims, rigged comparisons, send-without-QA delivery. No usernames kept.

- v1.3 (2026-12-26): e-commerce/UX account sweep, partial and stated plainly — 50 most recent reels fully read, 114 older caption-scanned only, not a complete sweep. New matter filed: de-slop checklist and AI-slop giveaways, nested radius, layered shadows, optical centring, tabular numbers, headline balance, sticky filters, motion timing numbers (50 ms stagger, 150–250 ms dropdowns, 0.95 popover, 400 ms Doherty), Fitts and Hick laws, explain-disabled-buttons, premium price presentation with per-use honesty limit, share-preview QA, citable content, interactive demo over bullets, Reddit conduct, leave-and-get-notified, undo over confirm, form cluster, contrast every state, ten loading states, text-before-assets, retry backoff. Rejected: anti-thumbnail clickbait, secret-code framing, paid-link SEO tactics, sponsored superlative claims, e-commerce-only tactics that do not transfer to apps. No usernames kept.

- v1.4 (2026-12-26): consumer-app growth account sweep, partial and stated plainly — 50 most recent reels fully read, 15 older caption-scanned only; money claims in reels self-reported and unverified. New matter filed: onboarding slide order with reason-back, sign-in as sheet, question rules, metric ladder, cards-only-tappable, color-has-a-job, brand-first home, named aesthetic and light source, five text styles, tab-bar menu, note-from-team paywall, paywall removal-risk dark-pattern list, hard-paywall decision rule as CEO-call test, screenshot slot order, viral-feature test, first-1,000-users test with mass-DM rejected, activation event, crash/support alerts, one-tweet v1, launch-stack cost menu, niche checklist. Rejected: fake loading, blurred insights, sunk-cost long onboarding for premium, clone-app and rip-ads tactics, streak addiction framing, model hype as evidence. No usernames kept.

- Same-hour addition (2026-12-26): fame/personal-brand account sweep, partial — 50 most recent fully read, 704 older caption-scanned only; zero app design, pricing, store, or QA content, positioning only. Filed: visible-not-exposed, name-search and AI-answer audit, claim name/domain/handles as one launch step, AI presenter disclosure, build-in-public and adjacency as tests, audience-is-not-revenue. Rejected: staged media manipulation, superlatives, domain hype, celebrity-access tactics that do not transfer. CEO rule same day: add only what cto judges right.

- Same-hour addition (2026-12-26): senior UI engineer account sweep, partial — 50 most recent fully read, 23 older caption-scanned only; most directly app-relevant account yet, lowest hype. Filed: feedback-only screen cut, optional-fields-later, home-is-today's-action, cut-half-copy, app-or-not five questions, dashboard and table craft, journey ranking, 16px form text, dead-end removal, wait narration, sixteen payment screens, sixteen login screens, notification three-step service, OWASP and AI-era security checklist, row virtualisation, perceived-speed set, per-section loading, testing pyramid, MVP ten rules, agent guardrails, research gold mines. Rejected: instant half-price paywall recovery, guarantee-and-scarcity pitch, comment-to-DM automation, XP gamification as default.

- Same-hour addition (2026-12-26): single-reel intake on free developer tiers (free-for-dev catalogue), CEO asked specially for domains. Filed: free subdomains for testing only, never the premium face; own domain for the real name; read free-tier limits before depending on them.

- Same-hour addition (2026-12-26): free-AI-tool listicle account sweep, 27 of 30 fully read, 3 caption-only; zero pricing, paywall, store, retention, or QA matter. Filed: show-finished-work-before-pitch, Raw/Style/Export reel pipeline, design-system plus anti-slop audit principle, free total-cost honesty, AI privacy pattern, offline-voice-first, risky-action guardrails. Rejected: scraping, mass outreach, auto-posting without human review, face/voice cloning, trading products, unverified model claims as facts, comment-keyword farming as a growth model.

- v1.5 (2026-12-26): CEO/Architect/CTO joint-call decisions filed as locked direction — guest-first identity with hidden install ID, 90-day free no-login opening period, same-ID continuation at sign-up (no merge), delete/reinstall = new ID and fresh start, no secret linking or fingerprinting, References tab, in-app Suggestion Box, fixed character scale with distinct silhouettes and skill placards.

- v1.6 (2026-12-26): website intake, 60fps.design checked live — filterable gallery of 2,000+ real iOS UI animations, 116 filters, weekly updates. Filed as the motion reference library: study before designing signature motion, reference never copy.

- v1.7 (2026-12-26 evening): single-reel intake, first-app vs second-app cheaper stack. Filed as test with store-billing correction: Stripe fits web sales, never replaces store in-app purchase for digital goods. No usernames kept.

- v1.8 (2026-12-26 evening): consumer-app builder account sweep — 50 most recent reels fully read, 487 older caption-scanned only, heavy repetition and self-reported money numbers treated as cautionary evidence, not facts. Filed: intent-before-polish and channel kill rule, ASO keyword audit method, aha stacking, mom test and quickstart, pre-launch spend caps and AI rate limits, billing-failure monitoring, free-tier cliff alerts, native photo picker, branded auth domain, background-work rule, joined analytics, experiment discipline, theme tokens first, exact UI terminology, social-link QA. Rejected: review gating as rating manipulation, copying competitor ads, scraping, auto-posting, dopamine gamification for calm premium, unverified statistics as facts. No usernames kept.

- v1.9 (2026-12-26 evening): free-tool listicle account sweep — 87 posts returned, 50 most recent fully read (transcripts on 17), 37 older caption-scanned only; same swap/repo lists reposted reshuffled, comment-keyword gate on nearly every post, slide prices unverified. Filed: tool/subscription audit before renewal with commercial-rights check, Design.md file format, AI code review second pair, current-docs feed for agents, public-API prototype rule with fallback, named animation library options, bundle distribution, disclosed support agent, fake data for QA. Rejected: comment-keyword farming, reshuffled reposts, free-forever and unlock-premium claims, piracy-adjacent downloaders, subscription resale, free-API aggregation as stack. No usernames kept.

- v2.1 (2026-12-26 evening): full-read backfill batch 1 under CEO read-everything rule — e-commerce/UX older 114 (113 usable, 1 no-text), consumer-growth older 15/15, free-tool older 37 (33 usable, 4 no-text), consumer-builder older chunk 1 100/100. New matter in section 13B; bulk was duplicates, counted in backfill result files. Rejected reaffirmed: review forcing/harvesting, credential sharing, piracy downloaders, caption-video bait mismatch, paid links, astroturfing, unverified stats. No usernames kept.

- v2.2 (2026-12-26 evening): backfill batch 2 — consumer-builder account completed, older 387/387 read-attempted (chunks 2-5; oldest 187 are pre-app recovery/diary content, zero new app pointers in chunk 5). Final coverage that account: 537/537 attempted. New matter in section 13B batch 2. Remaining backfill: fame account 704, senior-UI account 23, free-AI-tool account 3 — post-list fetch rate-limited (429), paced retry pending. No usernames kept.

*End of version 2.2 (intake record above; earlier version lines kept as history). Next version grows from reels and ideas filed in this chat, category by category.*
