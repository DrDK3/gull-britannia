# Launch: report

Branch `agent/launch` (no change on `origin/main` to merge since File 6 at `ab6ab67`). All six steps done, each tested and pushed in order. The release record is `reports/release-3.0.md`.

## What was built

1. **A link that travels.** `index.html`: description in the game's voice, canonical, Open Graph and Twitter card tags (absolute, as crawlers require; everything the page loads is relative), theme colour, a real `<noscript>` card (the premise, what to do, a link to the press page). `public/og.jpg` (1200×630) composed from a real shot of the gull over the river towards the town (`tools/ogshot.json`, `tools/make-og.cjs`). A favicon drawn for the game (`public/icons/favicon.svg`, white gull on navy, reads at 16 px), PNGs at 16, 32, 180 (Apple), 192, 512 and a maskable 512 (`tools/make-icons.cjs`), `manifest.webmanifest`, `robots.txt`, `sitemap.xml`.
2. **Phones and small screens.** `src/gull/app/device.ts` decides (touch-only, or a window under 560 px; `?play` and `?landing` override; "Try anyway" is remembered for the visit). `src/gull/ui/Landing.tsx`: title, premise, "Best on a computer: send yourself the link" with Copy the link and Email it to yourself, three pictures, Try anyway, and a link to the press page. `main.tsx` constructs the game only after that, so nothing under `geo/` is fetched.
3. **Something to share.** `src/gull/app/share.ts` (the line: "Form G/17b. File 1: A Chip Off the Old Block. Ghost, A+, in 0:03. Cited: Ghost of Bayard's Cove. https://…"; Compromised: "… Compromised at 4:12. The operative was not. Nothing filed. …"), `src/gull/app/card.ts` (deterministic, DOM-free layout of the 1200×630 cards: header, red stamp FILED / NOT FILED / IN PROGRESS / CAMPAIGN COMPLETE, the grade box, approach, time and points, up to three citations, one Committee remark if there is room, Mother's note in Cedarville Cursive, the address), `src/gull/ui/cardCanvas.ts` (draws and downloads), `src/gull/ui/Share.tsx` (the row: Copy result, Save card; Save the whole file on Form 7G; a status line).
4. **Knowing whether it works.** `src/gull/app/config.ts`: `GOATCOUNTER_CODE`, `FEEDBACK_URL` (both empty), `SITE_URL`, each settable by `VITE_` variables at build. `analytics.ts` builds GoatCounter's count request itself (no third-party script, no cookie, no identifier, Do Not Track and Global Privacy Control respected) and sends nothing without a code. `analyticsWatch.ts` reads the events from the game's state, so `game.ts` is untouched; it is not even subscribed when counting is off. Events: page view, mobile-landing, try-anyway, landing-link-copied / -mailed, file-started, first-take-off, file-finished (file, outcome, approach, grade, seconds rounded to half a minute), file-abandoned (to the title, or leaving the page), settings-opened (title or pause), share-copied, card-saved, feedback-opened, webgl-failed / load-failed. A privacy note in Credits (now "Credits, licences and privacy") that says what this build does. "Send feedback" on the title, pause menu and review, only when set.
5. **Press page and the record.** `public/press/index.html` (served at `press/`): static, no script, relative paths; pitch, fact sheet, eight screenshots (`public/shots/`), the og image, controls, how it was made, credits and privacy. `public/press/itch-io.md`. `README.md` rewritten for the six-file campaign. `reports/release-3.0.md` with the playtest script. A short note in `SOURCES.md`.
6. **Checks.** Lighthouse 12.8.2 (run with `npx`, not added to the project) and the iframe check (below).

## Interfaces others may need

- `frontDoor(DeviceInfo)` in `device.ts`; `?play` skips the landing page, `?landing` forces it.
- `track(name, props)` and `trackPageView()` in `analytics.ts`: safe to call anywhere; a no-op unless a code is set.
- `shareResult(results, record, url)`, `shareText`, `campaignResult` in `share.ts`; `layoutFileCard` / `layoutCampaignCard(…, measure)` in `card.ts`.
- `window.__gull.lastCard` (the last card saved: size, bytes, texts) for browser tests.
- `tests/e2e/lib.cjs`: `still()` now returns at once on a page without the game (the landing and press pages), so `scanner()` works there.

Shared files touched, each a small local edit: `index.html`, `src/main.tsx`, `src/gull/ui/App.tsx` (the Settings button counts; the credits button's label; two feedback links), `EndOfFile.tsx` (the share row; the feedback link; Form 7G's foot), `Credits.tsx` (the privacy note), `gull.css` (appended), `hooks.d.ts` (`lastCard`), `tests/e2e/lib.cjs` (`still`).

## How it was verified

- `npm run typecheck`, `npm run lint`: clean. `npm test`: **429 tests in 43 files** (404 in 40 before): new `device.test.ts` 6, `card.test.ts` 11 (every text within its room and the margins, no two texts overlapping, boxes clear, for all six files won and lost, in Courier and in a wider fallback face, with and without a Committee remark; Form 7G empty and complete), `analytics.test.ts` 8 (no code: no beacon, no image, no fetch; a bad code or an opt-out: nothing; on: one request with only `p t e s rnd`; the watcher's events in order).
- New browser suite **`launch`: 33 of 33** here, 2 min 50 s: l1 the phone page at 390×844 with touch (nothing under `geo/` until Try anyway, three pictures, no text under 16 px, clipboard, mailto, axe); l2 Copy result and Save card lost and won, and Save the whole file (PNG header 1200×630, the words on the card, axe); l3 with counting off every request stays on the game's own address and nothing goes to GoatCounter, no feedback link, privacy note says so (axe); l4 the press page with script off at 1280 and 390 (eight shots and the og image load, all paths relative, nothing under 16 px; axe); l5 the game in a 960×600 iframe on another origin.
- **Switched on** (a one-off build with `VITE_GOATCOUNTER_CODE=gbtest` and a feedback address, requests intercepted): the phone sent `/`, `mobile-landing`, `try-anyway`; the computer sent the page view, `file-started/m1`, `first-take-off/m1`, `file-finished/m1/complete/ghost/A+`; the feedback link was on the title and the note said "counting".
- **Lighthouse** on the landing state (its default phone emulation): **SEO 100, best practices 100, accessibility 100**, performance 77 (first paint 2.5 s, largest 5.2 s: the phone downloads the game's code). Press page: **100, 100, 100, 100**. SEO was 92 until `robots.txt` was added.
- **Iframe** (as itch.io embeds games): loads to the title, storage works, Click to fly captures the mouse (pointer lock granted), full screen works with `allowfullscreen`; without it the game's button fails quietly. A host page on a public origin cannot frame a local server in Chromium (local network access checks), so the test frames `127.0.0.1` from `localhost`.
- **Load time** (`tools/measure-load.cjs`, 1280×720, software WebGL): before, `main` on a quiet machine, **8.25 s** median (8.07, 8.25, 9.37). After, on a busy shared machine: 11.3 s median of three; then interleaved with `main` built alongside: `main` 13.1, 18.5, 17.6 s against this branch 16.2, 25.6, 12.4 s (medians 17.6 and 16.2). No difference can be measured through that noise, and the desktop path's only additions are a device check and tags in the head.
- **Looked at**: the og image, the favicon at 16 and 32 px on light and dark tabs and enlarged, the landing page at 390×844 (three screenfuls), both file cards (complete and compromised) and the Form 7G card, the review and Form 7G with the share row, the press page at 1280 and 390. All in `docs/screenshots/launch/`. One fix from looking: Form 7G's foot stretched the Close button; one from the press page: shot 02 carried the "AFTER" label of an art comparison, re-cropped.
- **CI**: the first run with the cards failed in `launch` (the download waited 30 s while CI's software frames held the main thread); the card is now saved with the picture held still. With that, CI on `efd7253` is **green**: check, and all ten browser suites; the `launch` job took 5 min 39 s with set-up.

## What is left

- Phones download the game's JavaScript (about 700 KB compressed) before the landing page; splitting the game behind a dynamic import would save it at the cost of a round trip on computers.
- The cards draw the typed face with the system's Courier: on a machine without Courier New the fallback face is used (the layout measures it, so it still fits).
- No load budget in CI (backlog P-3).

## For the owner

- **Switch on counting**: a free GoatCounter site, then `VITE_GOATCOUNTER_CODE` (or `GOATCOUNTER_CODE` in `config.ts`).
- **Switch on feedback**: a form or address, then `VITE_FEEDBACK_URL` (or `FEEDBACK_URL`).
- **itch.io**: optional; follow `public/press/itch-io.md`.
- **A custom domain**, if ever: `VITE_SITE_URL`, and the absolute `canonical` and `og:` addresses in `index.html` and `public/press/index.html`.
- Decide whether to split the code for phones (above).
