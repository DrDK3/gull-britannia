# Gull Britannia

*Dartmouth, Devon, 1967. The town is under occupation. The gulls are not.*

A free, single-player seagull stealth comedy that plays in the browser. You are Operative SCRUMPY, a herring gull of the Resistance's Section G, over a real, solid, open-data Dartmouth and Kingswear, taken back to an alternate June 1967 and occupied by a slapstick garrison. Nobody suspects a gull. Steal a dispatch from a sentry at his tea, break up a parade, rob a submarine, and see the garrison off on the last ferry. Afterwards both sides do the paperwork.

![The gull on the courier’s table in Bayard’s Cove](public/og.jpg)

| | |
| --- | --- |
| ![File 3, Low Tide: the Boat Float on the mud](public/shots/03_low_tide.jpg) | ![File 4: S-197 alongside at Sandquay](public/shots/04_watch_your_steppe.jpg) |
| ![File 5: the floating bridge, the courier and his dog](public/shots/06_the_dachshund_exchange.jpg) | ![The other side's paperwork, intercepted](public/shots/08_the_intercept.jpg) |

## Play

**https://gull-britannia.pages.dev/** (press kit: [`press/`](https://gull-britannia.pages.dev/press/))

A computer with a browser that has WebGL 2 (current Chrome, Edge, Firefox or Safari). A mouse and keyboard is best; keyboard alone, a trackpad and a controller all work. The first visit downloads about 4 MB and lays the town out in a few seconds. On a telephone or tablet held on its side every file can be flown with two thumbs: the left steers, the right has the buttons. A phone, or a window narrower than 560 px, is shown a landing page first (the premise, pictures, "send yourself the link", and "Try anyway"); nothing of the town is fetched until the player chooses to.

Each operation opens on the scene with a **Click to fly** card: nothing moves and the clock does not start until you take control. Click to capture the mouse, or choose **Keyboard only** (look with the arrow keys) or **Trackpad** (point to steer, tap to act). Esc pauses and releases the mouse.

## The campaign

Six files, played in order (each opens the next; *Unlock all operations* in Settings opens them all), a postscript that is listed once File 6 is done, and free flight.

| # | File | Where, and what | Par |
| --- | --- | --- | --- |
| 1 | **A Chip Off the Old Block** | Bayard's Cove. One sentry, one dispatch, one lunch. Learn to fly, then take the courier's dispatch from the table outside the Custom House, unseen or by distraction. | 5 min |
| 2 | **The Inspection** | The South Embankment. A parade, a lectern, a flock. Scout the stand, signal the Bomber Wing, lead a strike on the column, take the Inspection Order in the chaos. | 6 min |
| 3 | **Low Tide** | The Boat Float at low water. Twelve boats, one list, one tin. Reach the *Dorothy May* without being read through Sgt Sorokin's glass. | 7 min |
| 4 | **Watch Your Steppe** | Sandquay at dusk. A submarine, an open hatch, twenty-four crates. Go below decks and come out with the cipher wheel. | 7 min |
| 5 | **The Dachshund Exchange** | The Higher Ferry, first crossing, in mist. A wheel for a fisherman, and a dog with the post. | 9 min |
| 6 | **The Last Ferry** | The whole harbour, after dark, in a rising gale. A warrant, a key, a chain, the last ferry. | 14 min |
| 7 | **Elevenses** (postscript) | The Range, off the mouth. A cruiser, a stowaway gull who wants to come over and squawks no English, a signal to read with the cipher wheel and a dumb show, then one run down her blind side to the galley's ventilator before tea, and home again with the galley's own two gulls behind you. | 4 min |

The campaign is about an hour at par; one and a half to two hours the first time through, with retries. **Free flight** gives you the harbour with no orders, in calm, breeze or gale.

At the end of each file: the other side's intercepted account of what you did, Mother's debrief, and the performance review (Form G/17b): points, a grade from *Under Review* to the *Distinguished Gull Cross*, the approach (**Ghost**, **Shadow**, **Saboteur** or **Hooligan**), and citations and reprimands entered on **Form 7G**, the operative's personnel file, where Mother adds a line by hand. A Compromised run is not filed, and "Try again" is never more than one action away.

**Sharing.** The review has **Copy result** (a line of text: "Form G/17b. File 3: Low Tide. Ghost, A+, in 6:42. Cited: Under the Wall." and the link) and **Save card** (a 1200×630 PNG in the style of the forms). Form 7G has **Save the whole file**.

## Controls

The defaults. Every action can be rebound in Settings (keyboard, mouse or controller), and every prompt names the current binding. With a controller alone the menus work too: the D-pad or left stick moves between controls, A chooses, B goes back, the right stick scrolls.

| To | Keys and mouse |
| --- | --- |
| Steer: the gull flies where you look | Mouse, or the arrow keys |
| Flap for speed / brake (hold both with flap to hover) | W / S |
| Flap for height; take off | Space |
| Bank left / right | A / D |
| Dive | Shift |
| Land on what you are looking at (landing assist) | R |
| Scout: zoom in; hold on a guard to tag him and read his routine | T or right mouse |
| Poop (it keeps your momentum; a ring shows where it will land, **ON TARGET** when it will hit) | Q or left mouse |
| Snatch, set down, deliver | E |
| Eat what is in your beak | F |
| Signal the flock (File 2) / the long call | G / Y |
| Camera: chase, first person, scenic, orbit (wheel zooms) | C |
| Pause; controls; radio log; repeat the last message | Esc or P; H or F1; L; V |

On foot, perched or afloat, W A S D walk or paddle and Space takes off.

**Settings** (title screen or pause menu), in tabs: camera (sensitivity, invert, field of view, camera lean), display (graphics preset, HUD and text size, subtitle background), sound, accessibility (**reduced motion**: no camera roll, head bob or shake; the system preference is honoured too), assists, and controls (rebinding, toggles for held actions). Progress, settings and Form 7G are kept in your browser.

## How it plays

- **Flight is forgiving.** Stalls recover; a wall strike is a short tumble, never a death. Hovering near a perch settles you onto it; R glides you onto any perch in view. Gulls float. The wind is real in each file's weather: ridge lift on the windward side of a roof, sink in its lee, gusts you can see coming on the water, and kiting into a strong wind.
- **Everything you see is solid.** Roofs, chimneys, quays, walls and treetops are where the picture draws them: any roof in Dartmouth is a perch.
- **To them, you are just a gull.** Guards ignore an ordinary gull. Suspicion builds when you loiter near what they guard, carry papers, or come too close. A yellow **?** is a question, a red **!** is being seen; an alert ladder runs from calm to alarmed. Scout a guard to read his routine and wait for his back.
- **One beak.** Food scores when eaten or stashed at the nest; lunch is a Standing Order. A dispatch set down is a dispatch a guard will tidy away.
- **The story is told in play.** Mother and the Committee on the radio, at reading speed, one line at a time (L for the log); the garrison talks among itself; the Bomber Wing talk back. A coach teaches one thing at a time, by action name.

## Building and running locally

Requires Node.js 22 or later.

```bash
npm ci
npm run dev        # the address it prints
npm run build      # type check, then the static site into dist/
npm run preview    # serve dist/
```

### Settings for the owner

`src/gull/app/config.ts` holds three values, each off or default until set (in the file, or as Vite environment variables at build time):

| Value | What it switches on |
| --- | --- |
| `VITE_GOATCOUNTER_CODE` | Cookieless counting with GoatCounter: page views and a few events (file started, first take-off, file finished with outcome, approach, grade and time, abandoned, settings opened, share copied, card saved, mobile landing, Try anyway, WebGL failed). Empty: nothing is loaded or sent. |
| `VITE_FEEDBACK_URL` | A "Send feedback" link on the title, the pause menu and the review. Empty: not shown. |
| `VITE_SITE_URL` | The address in shared results, cards and the phone page (default: the Cloudflare Pages address). |

## Testing

```bash
npm run typecheck   # the browser code, and separately that src/gull/game/ is DOM-free
npm run lint        # ESLint, with the purity rules for src/gull/game/ and src/sim/
npm test            # Vitest: 429 tests in 43 files, game logic on a stand-in town and on the real collision grids
```

The unit tests in `tests/gull/` cover flight and the flight lab's feel metrics, the wind, collision and sight lines, each file's mission logic, and a **pilot** for each file (`pilot.ts`, `m1pilot.ts` to `m6pilot.ts`) that flies it with the player's own inputs (rate-limited look, the control keys; no teleports). Also the story's rules (no key letters, radio lines of 140 characters or fewer, no exclamation marks from Section G), awards and Form 7G, the message queue, input and bindings, the front door (`device.test.ts`), the result cards' layout (`card.test.ts`: every text fits, nothing overlaps, for all six files won and lost) and counting (`analytics.test.ts`: with no code set nothing is sent by any route).

### End to end, in a browser

```bash
npm run build
npm run e2e                     # serves dist/ and runs every suite in tests/e2e/
npm run e2e -- --only launch    # one suite
```

| Suite | What it drives |
| --- | --- |
| `gate` | The Click to fly card, pause, resume, restart, each file's own day |
| `missions` | The autopilot flies every file over the real town with the player's controls |
| `onboarding`, `keyboard`, `layout`, `settings` | The first minute of File 1; File 1 with real key events alone; the HUD at three sizes; the settings tabs and rebinding |
| `fold` | The briefing and every end sheet, lost and won, at 1280×720 and 960×540: the last line in view or a "More below" plate |
| `a11y`, `a11ypause`, `a11yends`, `a11yfiles`, `a11ylast` | axe-core scans of every menu, briefing, end-of-file screen and Form 7G |
| `papers`, `papers2`, `papers3` | What the title offers for four saves, a file's two pages, and that no saved record loses anything; every button of them pressed by key and by thumb |
| `padmenus` | The whole of File 1's screens with a fake controller alone: title, briefing, settings, remapping, the end-of-file sheets; no key or mouse event is sent |
| `launch` | The phone landing page at 390×844 (nothing under `geo/` before "Try anyway"); Copy result and Save card (PNG size and words); nothing leaves the page with counting off; the press page; the game inside an iframe |

CI (`.github/workflows/ci.yml`) runs the type check, lint, unit tests and build on every push, then each browser suite as its own job. Once they all pass on `main`, it still publishes `main` to GitHub Pages (the old address, kept up for now). Cloudflare Pages separately builds and publishes every push to `main` at https://gull-britannia.pages.dev/, which is now the main address; it does not wait for CI. The suites use headless Chromium with software WebGL (`CHROMIUM_PATH`, or `/opt/pw-browsers/chromium`).

### The collision bake

The gull collides with what is drawn: the scenery is rendered from straight above into height grids (0.5 m over the old town, 2 m over the harbour), baked into `public/geo/collision-*.i16z`. After changing anything that stands still in the scene:

```bash
npm run build && npm run bake:collision && npm run build
```

`?survey` measures the roofs in the browser instead; `?debug` shows the frame rate and camera readout.

### Tools

| Command | What it does |
| --- | --- |
| `node tools/measure-load.cjs <url> 3` | Load time to the title screen, median of three |
| `node tools/shoot.cjs <url> <outdir> <steps.json>` | Screenshots with real input (the `*shots.json` files pose each file) |
| `node tools/make-og.cjs <shot.png>` | The link preview `public/og.jpg` from a picture taken with `tools/thumbs/press.cjs` |
| `node tools/make-icons.cjs` | The favicon set in `public/icons/` from `favicon.svg` |
| `node tools/launchshots.cjs <url>` | The landing page and press page, for `docs/screenshots/launch/` |

## Project layout

| Path | What it is |
| --- | --- |
| `src/main.tsx` | Entry point: the front door (landing page or game) |
| `src/gull/game/` | The game, deterministic and DOM-free: world and collision, the gull's flight (`gull.ts`, `flight/`), guards and the alert ladder, items, `mission.ts` and the six files (`m1.ts` to `m6.ts` with their watch, ferry, boat and route scripts), scoring and awards, the coach and narrator, weather; the story as data in `story/` |
| `src/gull/view/` | three.js drawing: the scene and cameras, the gull's rig, people, props for each file, effects, mud, 1967 removals, the baked collision |
| `src/gull/app/` | The controller (`game.ts`), synthesised sound, briefings, input and bindings, settings, progress, messages; the launch kit: `config.ts`, `device.ts`, `analytics.ts`, `share.ts`, `card.ts` |
| `src/gull/ui/` | React screens and HUD, the landing page, the end of a file, Form 7G, the share row and card drawing |
| `src/render`, `src/sim`, `src/app`, `public/geo` | SailSim's River Dart, vendored (`VENDORED.md`) |
| `public/` | The link preview (`og.jpg`), icons and manifest, screenshots (`shots/`), the press page (`press/`, with itch.io notes) |
| `tests/gull/`, `tests/e2e/` | Unit tests and browser suites |
| `docs/story/` | The story bible and a brief for each file |
| `docs/screenshots/` | Pictures of every file and of each round of work |
| `reports/` | `release-3.0.md` (the record of this release), `backlog.md`, the 1967 research, the foundation plan, and `agents/`: each agent's report (art, flight, stealth, story, narrative, ux, ux2, m3 to m6, launch) |

The first version (Godot 4) is kept as the branch `godot-v1-archive`.

## Credits and licences

An original parody. The characters, the occupation and the operations are invented. Gulls, people, props, sounds and music are made in code. Mother's handwriting is Cedarville Cursive by Kimberly Geswein, SIL Open Font License 1.1 (`src/gull/ui/fonts/`). Built by one person directing AI coding agents.

Designed and owned by David Griffiths (<david@k3cubed.com>). © 2026 David Griffiths. The game is open source under the MIT licence (`LICENSE`): anyone may copy, change and share it, provided the copyright line and the licence go with every copy or substantial part, and it comes with no warranty. The same licence goes out with the published game (`public/LICENSE.txt`, which a test holds to `LICENSE`), with other people's licences beside it (`public/THIRD-PARTY-NOTICES.txt`, written by `node tools/notices.cjs`), and the credits name the owner (`src/gull/app/ownership.ts`). The River Dart data in `public/geo/` keeps the licences of its sources (`public/geo/LICENSE.md`):

- Map data © OpenStreetMap contributors, ODbL 1.0, via Overture Maps Foundation; Microsoft ML Building Footprints, ODbL.
- Terrain © Environment Agency copyright and/or database right 2015. All rights reserved. Open Government Licence v3, via Tilezen terrain tiles.
- Contains modified Copernicus Sentinel data 2025.

Details, and what was changed for 1967, are in `SOURCES.md`.
