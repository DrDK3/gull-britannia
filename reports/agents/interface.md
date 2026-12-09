# interface: one designed interface (finding R-14)

Branch `agent/interface`, from `b4f3528`; finished, CI green on `497653e`. The fresh-eyes review (row 14) found two looks in every frame: cream
typewriter paper in the menus, a dark modern sans-serif plate at the Ready gate and in the HUD. This branch makes it one
set of stationery, issued by Section G in 1967, from the loading screen to the end-of-file sheet.

## The style rules (also at the top of `src/gull/ui/gull.css`)

- **Type.** One typewriter face for everything, cards and HUD alike: *Courier Prime* (SIL OFL 1.1), regular and bold,
  shipped with the game (`src/gull/ui/fonts/`), so it is the same on every machine. Mother's hand (Cedarville Cursive)
  only where someone has written by hand. No sans-serif anywhere. Figures are bold. Italic is the browser's slant of
  the regular (not shipped, to keep the weight down).
- **Material: two, and only two.** *Paper* (`--paper`, ink type) for what is handed to the operative: every card, the
  Ready gate, the HUD's stamp, the speech of people in the town. *Ink plates* (`--plate`: the dossier's own ink,
  `#1d1c19` at 0.94, with paper-coloured type) for the instruments in flight. Never a third.
- **Shapes.** Square corners on every plate, card, button and key. Plates are ruled like a form: a fine paper rule
  round the edge; the main ones (status, watch, orders: `.gb-ruled`) a second rule inside. Field labels in capitals,
  letter-spaced (`.gb-label`: BEAK, HEIGHT, WIND). Heads in capitals with a rule under them (card `.gb-h`, the orders'
  title). Urgent things are stamped: a 3 px box with an inner rule in the tone's colour, capitals, turned 1.5° and
  still (it fades in; it never moves).
- **Colour.** The tokens in `:root` and nothing else. On paper: `--ink`, `--ink-soft`, `--stamp` and the dark tones
  `--p-good/food/warn/bad/info`. On a plate: `--hud-ink`, `--hud-soft`, `--accent` (a pencil yellow) and the light
  tones `--good/food/warn/bad/info`. A tone is never the only sign: each keeps its mark (○ ◇ △ ▲, ✓ + ? !).
- **Keys.** `.gb-key`: a typewriter key, square (2 px), ruled in the text's colour and heavier along the bottom; on
  paper it is lighter paper, in flight it takes the accent. The pad's prompts use the same cap with the pad's label.
- **Focus.** One ring: 4 px of stamp red outside the control with 2 px of paper between, on every card, the Ready gate
  and the landing page (6.0:1 on paper; 6.9:1 on a paper button).
- **Buttons.** Paper (`--paper-light`) ruled in `--rule`; the one to press is inked (`--ink`, paper type). Square,
  44 px tall or more. Sliders, boxes and radio buttons in the cards' ink (`accent-color`), not the browser's blue.
- **Sizes.** Unchanged: every HUD text on a plate at 4.5:1 or better whatever is behind it, and 16 px or more on a
  1080-line screen.

## Ink plate or paper plate in flight

**Chosen: the ink plate**, with the dossier's type, rules, labels and stamp. Pictures of both, same poses:
`docs/screenshots/interface/after/i09_hud_day.jpg`, `i11_hud_dusk_m4.jpg`, `i12_hud_night_m6.jpg` (ink) against
`t1_paper_day.jpg`, `t2_paper_dusk_m4.jpg`, `t3_paper_night_m6.jpg` (paper, `body.gb-hud-paper`).

- At noon over the white fronts of Bayard's Cove the paper plates lose their edges against the walls: the text still
  reads (the plates are solid), but the HUD stops looking like a separate layer and the pale houses look busier.
- At File 4's dusk and File 6's night the paper plates are the brightest things on the screen, cream slabs over a dark
  harbour; they pull the eye from the scene and the night stops being night.
- The ink plate is the dossier's own ink (`#1d1c19`) with its paper as the type, so it reads as the same stationery
  turned over, not as a modern overlay; its contrast is higher than the old plate's (table below).
- Paper is kept where it is a document handed over: the Ready gate, the stamp in flight (one transient line, where
  brightness is the point), the cards and the speech of people in the town. That rule is written down.

The trial stays in the CSS behind one class so the owner can look again.

## What changed, screen by screen

- **Every screen**: the face (Courier Prime instead of whatever `'Courier New'` falls back to on each machine:
  Liberation Mono here, something else on Android); one set of tokens; square buttons; one focus ring; card heads
  ruled; inputs inked.
- **Loading, title, briefing, pause, settings, remapping, credits, end-of-file sheets, Form 7G**: already paper; now
  the shipped face, ruled heads, square controls, inked sliders and boxes. Nothing on the loading screen moves (the
  stamp's angle is static, as before).
- **The Ready gate** (`App.tsx` ReadyGate, `.gb-ready-card`): was a dark plate with a yellow button; now a slip of
  dossier paper with the file's red stamp beside its title (`SECTION G / FILE 1`, from `BRIEFINGS[id].file`; none in
  free flight), the dateline under a rule, the first order, the inked *Click to fly* and the three lesser buttons. Its
  buttons, keys and focus ring are the cards' own.
- **The HUD** (`Hud.tsx`): ink plates with paper type, square and ruled; field labels BEAK, HEIGHT, WIND in
  letter-spaced capitals (CSS capitals: the words are unchanged); the payload as a form's tick boxes; the orders'
  title ruled; the speaker on the radio in capitals, as a transcript names one; the stamp (alerts and banners) on paper
  in the dark tone of its kind; the marker and the edge arrow in the accent; speech bubbles on square paper.
- **Settings' subtitle sample**: no longer sans-serif; its speaker styled as on the radio. The three backgrounds
  (`SubtitleBg`: dark plate, solid black, paper) still work and now match the HUD's materials.
- **Landing page** (`landing.css`): the shipped face, square buttons, the 4 px ring.
- **The result card** drawn on canvas (`cardCanvas.ts`): the shipped face too.

No wording was changed. CSS `text-transform` puts some labels in capitals; the text read by a screen reader is as it was.

## Interfaces for others

- Tokens (`:root` in `gull.css`): `--paper --paper-light --paper-edge --rule --ink --ink-soft --stamp`,
  `--p-good --p-food --p-warn --p-bad --p-info`, `--plate --plate-solid --plate-edge --hud-ink --hud-soft --accent`,
  `--good --food --warn --bad --info`, `--type`, `--hand-type`.
- Classes: `.gb-plate` (an ink plate), `.gb-ruled` (its inner rule), `.gb-label` (a field label on a plate),
  `.gb-plate-head` (a ruled head on a plate), `.gb-key`, `.gb-stamp` (paper), `.gb-stamp-hud` (the HUD's paper stamp).
- `.gb-ready-card` no longer has `.gb-plate`; it has `.gb-ready-head` (stamp and title) inside. All `data-hud`,
  `data-*` hooks, roles and the class names the suites use are unchanged.
- `body.gb-hud-paper` turns the HUD's plates to paper (the trial; not reachable from the game).

## The Ready card's footprint

At 960×540: **532×263 px at (214, 14)**, was 657×200 at (151, 14). In screen units the card now spans
|x| ≤ 0.554 and reaches down to y = −0.026; the old card spanned |x| ≤ 0.685 to y = +0.207. It is narrower and a
little taller, about 7% less area, and it now lies wholly inside the region `tests/gull/camera.test.ts` keeps subjects
out of (|x| < 0.56, y > −0.08), which the old card did not (it reached |x| 0.685). So the test's figures can stay as
they are; nothing that was composed beside the card is now under it. The camera test was not changed.
CI's layout suite: 1024×768 card 532×263, 1280×720 532×263, 1920×1080 616×281; the gull clear of it at all three.
The wide monospace face is why it is taller: the three lesser buttons no longer fit one row at 14 px, so they take
two. Moving the card to a side was not tried: the six first sights were composed around a top-centre card.

## How it was verified

**Commands** (exit codes from logs, final tree):

| Command | Exit | Result |
| --- | --- | --- |
| `npm run typecheck` | 0 | |
| `npm run lint` | 0 | |
| `npm test` | 0 | 83 files, 781 tests passed |
| `npm run build` | 0 | |
| CI on `47bf97f` (all 15 browser suites, incl. a11y, a11yends, a11yfiles, a11ylast, layout, gate, onboarding, padmenus, settings, keyboard) | success | |
| CI on `497653e` (final code: includes the narrow-window rules of `b79ad84`), every job | success | |

No browser suite was run locally (CI is the safety net, as the brief says).

**Smallest HUD text** (CI layout suite, busiest state): 16.2 px at 1920×1080; 14.0 px at 1280×720 and 1024×768
(the floor), as before.

**Contrast, computed (WCAG 2), each plate composited over white and over black:**

| Text on the ink plate (`#1d1c19` at 0.94) | over white | over black |
| --- | --- | --- |
| `--hud-ink` #efe8d6 | 11.7 | 14.2 |
| `--hud-soft` #cdc4ad (labels) | 8.3 | 10.0 |
| `--accent` #ecc75f | 8.8 | 10.7 |
| `--good` #a9dc9c | 9.2 | 11.1 |
| `--food` #f3d27c | 9.8 | 11.9 |
| `--warn` #f5b862 | 8.1 | 9.9 |
| `--bad` #f8a093 | 7.1 | 8.6 |
| `--info` #c8d5e4 | 9.6 | 11.7 |

| Text on paper (`#efe8d6`, solid: cards, Ready gate, HUD stamp, paper subtitles) | ratio |
| --- | --- |
| `--ink` #1d1c19 | 13.9 |
| `--ink-soft` #4a4538 | 7.8 |
| `--stamp` / `--p-bad` #a3261b | 6.0 |
| `--p-good` #2d5e27 | 6.3 |
| `--p-food` #6a4b00 | 6.6 |
| `--p-warn` #7a4300 | 6.5 |
| `--p-info` / carbon #2b2a63 | 10.6 |
| hand #1c3570 | 9.6 |
| focus ring `--stamp` on `--paper-light` button | 6.9 |
| inked button: paper on ink | 13.9 |

Solid black subtitles: white 21.0, accent speaker 12.9. The paper trial (0.96): worst 5.5 (stamp red over black).
For comparison the old plate's worst was 6.7 (`--bad` over white); the new worst is 7.1.

**Font files:** `courier-prime-latin-400.woff2` 17,972 B, `courier-prime-latin-700.woff2` 18,664 B: **36.6 KB**
added to the download (fontsource's Latin files were 18,640 + 19,348 B before subsetting). No italic file: the
browser slants the regular. `font-display: swap`, no preload.

**Load to the title** (`node tools/measure-load.cjs <url> 3`, software rendering, a machine shared with other agents):

| Round | before (b4f3528) | after |
| --- | --- | --- |
| 1 (load ~4) | 11.3, 11.8, 10.6 s: median 11.3 | 12.0, 11.5, 12.8 s: median 12.0 |
| 2 (load average 7.5) | 16.5, 15.8, 14.8 s: median 15.8 | 11.2, 13.6, 15.7 s: median 13.6 |

(One more before run, cut short when its shell was killed, gave 10.8, 12.1, 11.5 s.) All six of rounds 1 and 2:
before median 13.3 s, after median 12.4 s. The spread between runs (10.6 to 16.5 s) is far larger than any difference, and the `data` stage, which comes before any font is drawn, moved as much as the total. I can
only say that no difference shows through the noise; 36.6 KB fetched without blocking should not cost a measurable
second.

**Pictures** (960×540 unless said), all in `docs/screenshots/interface/{before,after}/`, steps in `tools/interface/`
(`node tools/interface/mk.cjs`, then `tools/interface/run.sh <url> <outdir> [names]`):
loading `i01`, title `i02`, briefing `i03`, settings with remapping `i04`, accessibility `i05`, credits `i06`, Ready
gate File 1 `i07` and File 6 `i08`, HUD File 1 by day with radio and toast `i09`, pause `i10`, File 4 dusk `i11`,
File 6 night with a stamp `i12`, File 2's watch plate with the column's cue `i13`, intercept `i14`, debrief `i15`,
review `i16`, landing at 390×844 `i17`, the radio at 175% on each background `i18_sub_{plate,opaque,paper}`, the
layout suite's busiest state `i19`; the paper trial `t1`–`t3` (after only); `after/1920/` and `after/640/`:
Ready gate, HUD by day, pause. (The *before* File 6 night has no stamp and a game radio line: its steps put the
messages up a way that did not hold them; the *after* steps use the mission's own calls.)

## What is left, and what still looks like two games

Looking at the pictures as a stranger would:

- **One look now.** Cards, Ready gate and HUD are the same typewriter, the same square ruled stationery, the same red
  stamp, the same keys. The HUD reads as the dossier's cousin (the ink side of the same paper). At 640×360 it can
  still be read at a glance, but only just: the typewriter is wide, so plates wrap more (the orders are clipped at the
  bottom of their column, as by design, and the watch wraps to two lines).
- **The busiest state at 960×540 loses the third toast**: the orders plate is taller in a monospace face, so the
  right column (clipped at its row) shows two toasts, not three, until the first goes. At 1024×768 and up all three
  show (CI layout suite passes). Not fixed.
- **Symbols** (○ ◇ △ ▲ ✓ ✗ ▸ ⌖ ●, arrows) are not in Courier Prime and still come from the system's fonts, so they
  differ slightly between machines.
- **The boot screen** in `index.html` (before the scripts run) is still `'Courier New'`; the face changes when the
  game's own loading card takes over. Outside my files; a preload and an inline `@font-face` there would fix it.
- **The press page** (`public/press/`) credits only Cedarville; it should also credit Courier Prime. Outside my files.
- **What still looks like another game**: the marker pin and the world labels (speech, guard tags) are typewriter now
  but are drawings over the scene, not stationery; and the cast against the town (the other half of R-14) is not
  mine.
- The italic (gull subtitles, optional orders) is the browser's slant of the regular, not a true italic.

## For the owner to decide

- **Ink plate or paper plate** in flight: I chose ink (reasons above). One class (`body.gb-hud-paper`) shows paper.
- **The face**: Courier Prime (SIL OFL), regular and bold. A true italic would add 21.6 KB.
- Whether to accept the taller-but-narrower Ready card (it is inside the camera test's region; the old one was not).
- Credits: added in-game and in `SOURCES.md`; the press page needs the same line (outside my files).

## Notes

- Port 4209 was held by another worktree's `vite preview` (agent/roads) when I began, so my previews ran on 4219
  (before) and 4220 (after).
- A first copy of `dist` went into the shared scratchpad's existing `dist-before/dist` (another agent's folder) by
  mistake before I gave mine its own folder; whatever was in `scratchpad/dist-before/dist` was overwritten by a build
  of `b4f3528`.

## Lead's note at the merge (9 December)

Merged on `lead/interface` over the parade round (`e96441c`). Type check, lint and tests pass (86 files, 799 tests).
The lead's own pictures of the merged build (960×540 and 1280×720: six Ready gates, the menus, the HUD by day, File 2
in flight, the busiest state) found three faults, put right in `b2a8598`:

1. **The status plate ran into the watch plate.** `.gb-status` capped its width at the column's (`max-width: 100%`)
   but its padding and rule were added on top (`content-box`), so with a long place name ("The South Embankment ·
   Dartmouth", wider in a typewriter face) it stood 24 px into the watch plate at 960×540 (`i18_sub_paper` shows it).
   The left column's plates, the prompt and the radio now count padding and rule inside their width; the name is cut
   with an ellipsis. Measured in the page: status 16 to 304 px, column 16 to 304, watch from 315.
2. **Free flight's dateline was cut in half** by the focus ring of *Click to fly*: no order line lies between them
   there, and the ring stands 6 px outside the button. The button now keeps that much clear above and below. The card
   is 530×261 at 960×540 for a file (263 before) and about 530×236 for free flight.
3. **The boot screen** (`index.html`) asks for the same two font files with the first bytes (Vite gives the inline
   style the same hashed files: one copy of each in `dist/assets`), so the face no longer changes when the game's
   loading card takes over. **The press page** credits Courier Prime (it keeps the system's Courier itself).

File 2's Ready gate, new since this branch was cut: the stand sits just under the card at 960×540 (the card's foot at
277 px, the stand's roof from about 283), clear but close; at 1280×720 and up there is room. The camera test's region
was not changed.

The after pictures `i07`, `i08`, `i18_sub_*` and `i19` were retaken on the merged build; `i07b_ready_m2` and
`i07c_ready_free` are new. `i13` is the agent's (File 2 has since moved its start to the station roof).

Not put right: the third toast at 960×540, the cramped 640×360, the signs that are not in the face (above).

