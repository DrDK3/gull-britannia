# leads: the roofs a file opens on, and the first second after a landing

## 1. What a player sees first, ranked (before a line was changed)

Every file and free flight at its Ready gate, one second into play, and as the feet come down on the first perch it leads to, on
Balanced at 960×540 with the interface on: `docs/screenshots/leads/first_sights_before_1.jpg` and `_2.jpg` (eyes: `tools/leads/frames.json`,
drawn by `tools/cinema/frames.cjs` with `SWAP=tools/leads/helper.js`; File 1's landing is flown by the stranger's inputs). Ranked by how much of
the picture is bare roof and for how long.

| Rank | Where | How much, how long | What it is |
| --- | --- | --- | --- |
| 1 | File 1, the first landing (station roof) | two fifths of the picture from the touch until take-off, 5 s or more; at the touch the view still looks the way it flew | one lead box in one colour with four faint lines |
| 2 | File 6's opening (Royal Castle Hotel) | half the picture, from the gate to take-off | the landmarks' old rule for a flat: near black, ruled lines |
| 3 | File 4's opening (the hotel at Sandquay) | a third to two fifths, gate and first seconds | the same rule, and a plain cream band for a parapet |
| 4 | File 3's opening (the bank's flat) | a third, until take-off | a plain pale slab with box rolls |
| 5 | File 2's opening (the station again) | a third, under the prompt | as 1 |
| 6 | File 1's nest | a fifth at the gate, a quarter in the first second | felt in smooth blotches, no grain |
| 7 | File 2, the stand's canopy, if a stranger lands there | two thirds | a cream sheet with nothing on it (a prop, not a roof) |
| 8 | File 5's opening | half, but slates in courses with the low sun on them | reads as a roof; left |
| 9 | Files 7, 8, 9 and free flight | a wheelhouse, a casemate, the air | no roof of the town's; left |

At the touch, in every file, the view looks where it did in the glide: down at the spot. It then took 0.9 s to come round.

## 2. What was built

Nothing solid moved, no mesh, draw call, pass, target or download was added. (The bank's drawn roll boxes were taken out: 120
vertices fewer; they were drawing only.)

- **Roofs near to** (`src/render/fabric/roofs.ts`, `leadFlat.ts`, `facade.ts`). Lead lies in bays of 0.66 m between rolls, with a drip
  every 2.35 m; a roll has its lit and its shaded side from where the sun is. Felt has bitumen beads at its laps, grit, blisters, bleached
  strips. Asphalt is a weathered grey with joints, fine crazing, a worn path and a darker skirt. All have silt along the edge, green in
  the damp corner, and droppings of a gull's size. The relief is in metres and gone before it can shimmer (28 mm a pixel).
- **The landmarks' flats** (`dart.ts`, `landmarks.ts`, `landmarks67/surfaces.ts`). File 4's hotel and File 6's Royal Castle Hotel now have
  the town's rule and not the old grey with ruled lines. The station's flat and the bank's (Files 1, 2, 3) are sheet lead by the same
  function. File 4's parapet has coping lengths, mortar joints and drip stains (`DRESS.coping`).
- **The first second after a landing** (`gull.ts` `LANDED_LOOK`, `turningTo`; `mission.ts` `liftsLook`; `gullScene.ts`). The view sets out for
  the perch's subject 0.45 s before the feet are down, on the same curve, and arrives half a second after. At a perch with no subject
  a look steeper than 20 degrees comes up to 7 on its own bearing. It never does so with something in the beak, in a room, or with the marker
  within 25 m (`LOOK_KEPT_M`). The early turn is the drawing's alone: the player's aim is untouched until the feet are down, and a moved
  mouse wins. Under reduced motion it is a cut.
- **Prompt and bird, B-30** (`gullScene.ts` `tipForFeet`). The bird moves, not the plate: the view tips until her feet, not her middle, stand
  over the plates at the foot. Both in the chase and in a gate's view held into play.
- **A closer look shows what is looked at** (`gullScene.ts` `scoutK`). Found late, in the strip of File 1's first seconds. The first landing's lesson is
  "hold for a closer look", and a player who held it saw five seconds of bare roof: in the scout's lens of 30 degrees the view was still tipped to
  stand the gull over the plates, and the point looked at was off the top of the picture (y 1.58 where 1 is the edge). It is an old fault, on every
  perch. On her feet the view now goes where she looks (y 0.19); she herself is out of the picture while the key is held. In the air, in a room
  and unheld, nothing changed. `closer_look.jpg`.

Tried and taken out: relief by pixel differences for rolls (rows of teeth); mended patches on lead (read as an outline drawn on the
screen); strong soft relief (a rippled sheet in File 6's low sun on Smooth); near-black asphalt (File 4 at dusk was a hole); and turning the
player's own aim before the touch (a stranger still steering lost 5 s in File 2: `strangerFinishes2` failed, and passes now).

## 3. Pictures (`docs/screenshots/leads/`, base on the left)

`pairs_balanced.jpg`, `pairs_smooth.jpg`, `pairs_ultra.jpg` (noon, File 4's dusk, File 6's evening), `pairs_wet.jpg`,
`pairs_air.jpg` (frames 01, 04, 15: no pattern to be seen), `pairs_interface.jpg` (four sizes), `closer_look.jpg`,
`strip_first_seconds.jpg` (File 1 by a stranger's inputs, the base above).

Every pair was taken with both sides under the old sky, before the new clouds were merged. `new_sky_balanced.jpg` is mine on the merged base,
under the new one, with no before. The times in section 5 are from before that merge too.

On Ultra I looked at File 1's nest (near) and File 6 (hazy evening) once, on the finished shaders, not after each step. Steps 2 to 5 were built
together and are one commit and its corrections, not a commit each. File 6 is seen at its opening, before full dark; its night on
these roofs was timed (`19_m6_night`) but I did not look at a picture of it.

## 4. Her feet and the plates

Pixels her feet stand above the plate over them after two seconds of play (`tools/leads/feet.cjs`; minus is hidden):

| | 960×540 | 1280×720 | 667×375 | 844×390 |
| --- | --- | --- | --- | --- |
| File 1 | 104 → 107 | 139 → 139 | 72 → 72 | 20 → 20 |
| File 2 | −7 → 14 | 41 → 41 | 28 → 28 | 26 → 26 |
| File 4 | −47 → 13 | −25 → 18 | −6 → 9 | −9 → 9 |
| File 9 | −7 → 14 | 47 → 47 | 22 → 22 | 41 → 41 |

Files 3 and 6 are clear at all four sizes too; the base was not measured there.

Measured again for Files 1 and 4 on the merge with the first minutes' rules: the same to a pixel or two. The item's new mark and the plates cannot meet:
`placeMark` puts it clear of the fixed plates or does not draw it, and step 5 moves the view, not a plate. After an overshoot and "come round" the station's
landing ends on the same view as a straight one (`openingRoofs.test.ts`, from five sides; `come_round.jpg`).

## 5. Cost

Software renderer, base and mine turn about, the median of four readings (`tools/proof/times.cjs`); under 1 is faster than the base.

| | Smooth | Balanced | others on the machine |
| --- | --- | --- | --- |
| The review's twenty frames | 0.960 (0.83 to 1.11) | 1.005 (0.79 to 1.17) | 5% and 3% |
| My six (File 1's gate, opening, touch, a second after; Files 4 and 6 opening) | 0.961 (0.86 to 1.09) | 0.993 (0.86 to 1.09) | 22% and 0% |

Nothing was given back. Single frames swing by more than a tenth either way, so this says "no cost that can be measured", not "faster".
In my six, File 1's touch and the second after it look a different way from the base's by design, so those two compare views,
not shaders. Steps were not timed one by one: the figure is for all of them together. Ultra was not timed. The asphalt's colour (two
constants) and the closer look's view were changed after these runs.

`gate` on CI, base 9580975 (before the shop windows) → mine: made 1,345 → 1,358 of 1,726, vertices 7,538,271 → 7,552,011 of 7,730,000,
programs 53 → 53 of 56. Against my true base, measured here: 1,358 → 1,358, 7,552,131 → 7,552,011, 53 → 53. `budget` and `layout` pass before
and after. Load to the title here, turn about: base 28.5, 22.9, 24.4 s; mine 26.4, 24.6, 27.2 s. No difference beyond the spread.

**Open: `onboarding` fails on CI's slow runners.** One check, from the click on File 1 to the first input in under 10 s. `npm ci`, which runs none of
my code, tells the runners apart:

| Runner | mine | other branches |
| --- | --- | --- |
| ordinary (`npm ci` 36 s or less) | 5.5, 6.4, 6.7 s | 4.5 to 8.1 s |
| slow (`npm ci` 41 s or more) | 10.3, 10.4, 10.5, 11.3 s | 8.4, 8.7, 9.3, 9.6 s |

(10.5 is a re-run of the same commit as 10.3.) On a slow runner all of mine are over all of theirs, so it may be a real second or two of mine there, and I
could not find it. Here, six pairs of the suite's own steps, turn about: mine 17.6 to 25.0 s, median 20.4; base 18.0 to 24.9 s, median 22.0; the one
heavy frame 3.1 and 3.2 s; the same programs at every step. The first version of the branch had it already (b20ab1c). The limit was
not touched. The base itself has 0.4 s to spare on such a runner. (The lead has since seen the same check fail at 10.2 to 10.3 s on two other
branches while CI's queue was full, and puts it down to the machine.)

## 6. Tests

New: `tests/gull/openingRoofs.test.ts` (9, about 35 s): the roofs Files 1, 2, 3, 4 and 6 open on have the new coverings; the shader's constants are
finite and use no reserved word; the landing's turn starts before the feet are down, leaves the player's aim alone until then,
and is not made with something in the beak or the marker close by; a closer look has its subject in the picture.
No existing test was changed. Scripted flights run here on the landing as it now is: `strangerFinishes1, 2, 34, 5, 6, 9`, `m1pilot`,
`m3pilot`, `m4pilot`. `strangerFinishes7a, 7b, 8`, the other pilots, `openings`, `firststarts` were run here on the earlier version of the
rule, and on the present one by CI's eight unit parts.

## 7. Left, in the order a player would notice

0. Scouting in the air goes by the old rule still, and by its arithmetic has the same fault; the brief kept me off the air's camera. Not measured.
1. File 2's stand canopy: a stranger who lands there has two thirds of the picture in blank cream. It is a prop's, not a roof.
2. The station's slates beside the lead still have the old white pools of droppings, half a metre long, on pitched slate.
3. The balusters' stars on the station's flat are plain black shapes near to.
4. The covers of the vents on that flat are one colour.
5. Free flight's landing on the station keeps its steep look (31 degrees down), because the survey's next station is 19 m away.

## 8. Decisions for the owner (open rows; not in `reports/backlog.md`)

- **D591** The view sets out for the town 0.45 s before the feet are down, as drawing alone. Or wait for the feet.
- **D592** Where a perch has no subject, a steep look comes up to 7 degrees down on its own bearing. Or leave it as the player had it.
- **D593** Not within 25 m of the marker's thing, nor with something in the beak. The distance is a guess.
- **D594** For B-30 the view tips and the plates stay. In File 4 at 960×540 that is about 6 degrees more roof in the opening view.
- **D595** File 4's hotel roof is asphalt and File 6's lead, by the town's own rule by number, and lead lies in bays of 0.66 m with drips at
  2.35 m: no source says so of these roofs; the sizes are ordinary practice as I know it.
- **D596** Scouting on her feet, the gull is out of the picture and what she looks at is in it. Or keep her and widen the lens.

## 9. Handoffs

No `// handoff:` line was needed. Files outside those the brief gives me, changed as little as would do and marked `(leads)`: `dart.ts`, `facade.ts`
(flat roofs only), `landmarks.ts`, `landmarks67/surfaces.ts`, `listed.ts`, `sandquay67/index.ts`, `gull.ts`, `mission.ts`, `game.ts`.

## For `CLAUDE.md`

- **A flat roof a gull stands on is paint, and so is its relief.** `leadFlat` (`src/render/fabric/leadFlat.ts`) is the one rule for sheet lead, used by the
  town's flats (`roofs.ts`) and, as `DRESS.leadFlat`, by the station's and the bank's; `DRESS.coping` is a jointed parapet. Relief is in metres
  (`flatRelief`); anything as sharp as a roll gives its own tilt, since pixel differences draw it as teeth. Marks fade before 28 mm a pixel. A
  landing's view sets out for the perch's subject 0.45 s before the feet are down (`LANDED_LOOK`, `Gull.turningTo`: drawing only; turning the player's own
  aim early lost a steering stranger 5 s in File 2). Scouting on her feet, the view follows her look and nothing tips it (`scoutK`). `tipForFeet` (`gullScene.ts`) keeps her feet over the plates; `tools/leads/feet.cjs` measures it at four
  sizes. A script that steps the game with nothing drawn must hold back `takeDue`, or a file's print is taken blank. `tests/gull/openingRoofs.test.ts`.
