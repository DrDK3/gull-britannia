# Brief: the ugliest and the most modern things a stranger meets (agent ground7)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, the sources you may fetch, how to
verify and hand back: all of it binds), then the seventh review, `reports/reviews/fresh-eyes-2026-12-16-seventh.md`:
section 5 in full (the owner's rows, "The ten ugliest things met", "The ten most modern-looking things met") and
findings X-6 to X-9 and X-15. Its pictures are in `docs/screenshots/review-7/`; its cameras are in
`tools/review7/mk.cjs`: retake each picture you mean to mend before you touch anything.

- Branch: `agent/ground7`. Preview port: 4274. Scratch: the path the lead gives you.
- Your ground: the drawn town (`src/render/`, `src/gull/view/` where the scenery is made) and its tests. No rule of
  play, no radio line, no HUD. Another agent has File 7, the coach and the radio.

## The owner's words that govern

> "Graphics are poor at the moment ... this game really needs to be a best-in-class experience"
>
> "it is critical that this is identified as 1967 Dartmouth"
>
> "Houses on hills seem to appear buried into the hip at the rear of the house."
>
> "every road needs to be checked for completion - some roads are incomplete and lack graphic fidelity."

## What to mend, loudest first

For each: your own picture from the review's camera and from the road at 1.8 m, on both presets; the record, where
the mend is a question of what stood there in 1967 (the six-inch sheet of about 1960 and the 25-inch sheet of about
1904 through `tools/kingswear/sheet.py`, the list entries, `docs/1967/`); the mend; the same pictures again.

1. **X-6. The hill cut on Lower Contour Road shows as sheer green walls** (Kingswear, the review's camera at
   (451, 288) looking to (547, 295): two faces 4 to 6 m high, one each side of a house; "the ugliest picture in the
   set", and it reads as modern landscaping). `cutBehindHouses` (`src/render/layout67/hillCut.ts`) lowers the 4 m
   grid for a shelf behind each house, and the face it leaves is one cell of turf stood on end. Mend it for every
   shelf in both towns, not for this one: a face that steep is not turf. The cheapest mend that reads right is
   drawing only (the ground's shader, `src/render/ground67/paint.ts` and `src/render/green/ground.ts`: where the
   drawn ground is steeper than a bank of earth will stand, paint coursed rubble, the quay walls' own stone, with
   weeds at its foot and a line of coping at its head); a retaining wall drawn as geometry along the face is better
   and is a bake. Choose by your pictures, and say what you chose and why. Then O-44's leftover in the same sitting:
   above the town at (-425, 180) a house's wall still meets a bank of turf at its back corner (`o48`), and
   `tests/fabric/facadeAudit.test.ts` counts 683 m of wall showing under 1.8 m: make that number smaller, never
   larger.
2. **X-7. The chapel's road on Lower Contour Road floats over the turf, and the chapel is a grey slab**
   (the camera at (330, 195) looking to (345.8, 210.1)). The strip's edges stand proud of the grass: find why
   (`RoadNetwork.carve`, the footpaths' bench, `contourGround`: Kingswear's contour roads are cut by a rule of
   their own) and mend the rule, then walk every road of Kingswear's hill for the same fault with
   `tests/fabric/roadAudit.test.ts` (make its numbers smaller). Then the chapel from that road: give its wall and
   roof what its entry in `docs/1967/` says it had. Ground changed is a bake.
3. **X-9. The South Embankment's flat white block with plain blue windows** (about (-285, 200 to 240); `a06_m1_090s`:
   File 1's player flies past it in the first two minutes). Find which outlines it is, what stood there in June 1967
   (the sheets; the list), and draw that: a listed house is one line in `src/render/fabric/listed.ts`; a building
   that is not listed takes the street's rule, and a flat-topped block that was two or three houses is `TOWN_BLOCKS`.
   File 1 and File 2 play along this Embankment and File 1's first perch is Dartmouth station's roof: change no
   height on a sight line without those files' flights in hand (`tests/gull/m1*.test.ts`, `m2real.test.ts`,
   `camera.test.ts`), and renumber no building. The same for the review's "long grey windowless block" seen from
   (-250, 250, 40 m) on the bearing to (-450, 330): find it, say what it is, mend it.
4. **X-8. The George & Dragon stands beside a wide empty sheet of tarmac with painted islands** (about (-400, 530),
   Mayor's Avenue; `o66`). First the record: what the sheets of about 1904 and 1960 show north of the market (the
   reviewer's "the market's edge, not a coach park" is a guess). Then draw the ground as it was: no painted islands
   and no marked bays of today (`drape1967`'s `AREAS`, `drapeDrawn`: a repaint for looks alone goes in the picture
   as drawn, so that no tree moves), a kerbed yard or cobbles where the record has them, and vehicles of the era
   only by the plans that already park them (a new parked thing is solid: the `cars` list, a bake).
5. **X-15. The Embankment's ground is today's at a gull's eye**: crisp white centre lines and wide even tarmac
   (`c_people_embankment_5m`, `o39`). In the roads' shader (drawing only): centre lines worn, broken and narrower as
   they were, tar patched and seamed, a darker wheel track, setts or a channel at the kerb where the record has
   them. No road's level changes.
6. **File 3's nets read as slabs of dark glass.** The nets over the hotel's roof and Dartmouth station's
   (`kind: 'net'`, `src/gull/game/m3.ts`; drawn in `src/gull/view/`) are a flat dark gridded sheet that from the
   quay at 30 m looks like a glass canopy hung over the building (`docs/screenshots/landmarks4/lead_m3_river_low.jpg`
   shows the station's on the skyline). Draw them as netting: a mesh one can see through, sagging between its
   pegs, tarred twine's colour. Drawing only; the net's place and size are the game's and do not move.
7. **If time remains: Kingswear station's leftover.** Toothed heaps of ground at the retaining wall's foot beside
   platform 2's road (the lead's note: `CUT.east` in `src/render/layout67/kingswearFormation.ts` wants to be about
   9.3; a bake, with the trains' clearances in `reports/agents/trains.md` held).

## Rules that bind this work

- **The lead bakes.** Anything that changes the ground, a roof, a wall or a parked thing is a bake: do a trial bake
  (build, bake, `npm run bake:diff`, build), put its table in your report, commit no `public/geo/collision*`.
  Expect changes only where you worked; say where and why for every square.
- **The ground is made in more than one place** (`src/render/dart.ts`, the tests' real town in
  `tests/fabric/realData.ts`, and for some places the physics' ground): a new rule for the ground goes in each, or
  the tests plan a different town from the game's.
- **No building is renumbered, no shop made or unmade, no road taken out of or put into the list of driven roads**
  without saying so: the traffic, the parked cars and the tank's round are picks over that list (`CLAUDE.md`, "A
  building taken out of a road opens the road"). The lead's check on 16 December: a footpath can be taken out by
  `MODERN_ROADS_AT` and the 312 walkers, the 58 vehicles and every parked car stay as they were; a driven road is
  another matter.
- **Draw calls and triangles are capped** (`tests/e2e/budget.e2e.cjs`; File 6's opening on the higher preset stands
  at 13.70 M of 13.9 M triangles, File 1's at 11.44 M of 11.65 M). New geometry joins an existing merged mesh
  (`landmark-details`, `landmark-fine`); measure with `tools/budget.cjs` before you hand back.
- A shader that does not compile draws nothing and only warns: look at a picture after every shader edit. GLSL
  reserves `patch`, `sample`, `filter`, `input`, `output`, `common`, `active`.
- Matt things are rough (0.85 and over): `CLAUDE.md`, "A matt surface takes no mirror of the sky".
- Every estimate is written down as an estimate in `docs/1967/ground7.md`, with its source; decision numbers from
  **D95** up.

## Hand back

`reports/agents/ground7.md`: for each item the picture before and after (yours, both presets, from the road and
from a gull's height, in `docs/screenshots/ground7/`), the record you found, what you drew, the audits' numbers
before and after (`facadeAudit`, `roadAudit`), the budget's figures, the trial bake's table, what is still wrong,
and what the owner must decide. Then `npm run typecheck`, `npm run lint`, the tests you touched and the scripted
flights named above, each with its exit code.
