# Gull Britannia: a fresh-eyes review, 4 December 2026

Reviewer: agent `critic`. No game code changed. Pictures in `docs/screenshots/review-1204/` (JPEG, 960×540, software
renderer; `-high` in a name means `?quality=high`). Steps files that took them: `tools/critic/`.

*Work in progress: this file grows as the pictures come in.*

## Notes as gathered

### Story in play (from the source)

- `beats.ts` `BEATS_NOT_YET` lists seven beats in Files 1 and 2 that nothing plays: the File 1 mackerel and hand
  from the wheelhouse, the sugar, the File 2 banner (two beats), the samovar, Grushkov's tag, File 2's lockdown.
  The File 1 debrief still says "The friend at the pot sent a mackerel and no message": the player never saw one.
- The `when` notes in `story/m1.ts` and `story/m2.ts` still say "Not yet wired" for fourteen lines that are now wired
  (`beats.ts`). Misleading for the next writer, harmless to the player.

### The front door (run 1, default preset, 960×540)

- `r1_01_loading`: cream card, still bar, "about ten seconds". The title came up 26 s after the page was opened
  on this machine, with another agent's browser running.
- `r1_02_title`: the card covers the left 55% and is cut off at the bottom: Free flight, Form 7G, Controls and Settings
  are below the fold at 960×540; five of the six files read "finish the previous operation to open this file" in grey
  at 3.9:1. Behind: a distant aerial of Dartmouth, the College on the skyline. Nothing in it says occupation or 1967.
- `r1_03_briefing`: 87 words before Begin, fine; the fourth order is cut by the sticky footer at 960×540.
- `r1_04_ready_gate`: the first sight of the game world is a featureless slate roof filling the lower 60% of the
  screen, the gull about 30 px tall in a nest. A big grey box at right (a chimney stack or gable wall) in blotchy
  noise. The gate card is a dark modern sans-serif plate; the menus are cream typewriter paper: two design languages.
- `r1_05_prompt1_takeoff`: seven plates on screen at the first second (beak and status, wind, courier clock, orders,
  prompt, radio with its V/L hints). The ten-minute courier clock is already running while the player is being taught
  to take off (`m1watch.ts`: COURIER_BACK counts from the operation's start, tutorial included).
- `r1_06_prompt2_steer`: "face the yellow marker": the marker is a yellow diamond about 10 px tall over a chimney,
  with no label or distance beside it. The gull, seen from above and behind, is pale on a pale pink wall and
  nearly vanishes (crop checked at 3×).
- `r1_07`: a red chimney stack fills a 70×110 px slab at the left edge, the camera all but inside it.
- `r1_08`: after a scripted glide the gull sat on the river (Height 0 m, 0 km/h, "The River Dart"). The water is a
  dark green plane with regular parallel ripples, no reflection of the hills. The radio's first line stayed up long
  after the take-off; "Airborne" came some seconds after the gull was airborne.

### File 1 at its key moments (run 2, posed: the gull placed, the rest as the player sees it)

(The radio box in these shows Mother's first line throughout: an artefact of posing with the clock stepped, not a
fault.)

- `r2_01_south_to_cove`: over the Embankment at 31 m heading south. Reads as a hillside town of slate roofs; good.
  But on the right a wide modern road with dashed centre lines curves past a row of identical pale three-storey
  blocks that read as 1960s–70s council flats, with a modern white hatchback.
- `r2_02_gutter_sentry`: on the Custom House gutter, the place the story calls "right above the table". The default
  view looks east over the river: Borovsky is not in the picture, nor is the table. Bayard's Cove below is a flat,
  even grey plane with a lamp, one gull and the *Brixham Lass*. No people, no setts readable at this distance.
- `r2_03_dispatch_taken`: on the quay by the table. Close to, the Custom House has a lettered "H.M. CUSTOMS AND
  EXCISE" board and panelled green doors (good). The setts are a regular brick-grid texture that reads as modern
  block paving. A guard stands in the left foreground: chunky, low-poly, peaked cap, toothbrush moustache. The
  dispatch is not visible in the gull's bill at this size (gull about 30 px). The prompt offers "E Set down
  courier's dispatch", not where to take it. **The orders panel keeps Lunch as the active order (yellow ▸, 19 m)
  with the dispatch in the bill; the marker leads to the chips, not the boat.**
- `r2_04_wheelhouse`: on the *Dorothy May*. The Boat Float's dinghies are plain hull shapes with flat tops; they sit
  on a water plane with no contact ring, wake or reflection. A red kiosk on the far quay (good).
- `r2_05_intercept`, `r2_06_debrief`, `r2_07_review`: the best-made screens in the game. Two faults: the debrief's
  foot has both "On to the review" and "Skip to the review", which do the same thing (`EndOfFile.tsx` `onward()`
  when there is no epilogue); at 960×540 the review's four buttons wrap to two rows and the sticky foot hides all
  but two lines of the score.

### Flight figures (`npx tsx tests/gull/flightmetrics.ts`, 4 December)

See the Numbers section.
