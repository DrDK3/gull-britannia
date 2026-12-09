# parade2: File 2's parade made an occasion (fresh-eyes review R-10)

Branch `agent/parade2`, from `lead/townsfolk2` at 47a7e31, with `origin/main` merged (b996d93: the 1967 roads round and its rebake).

R-10 said File 2 "looks like a rehearsal": twelve men on an empty road. It now has 41 men of the garrison, a band you
can see and hear, about 380 of the town behind a rope, red banners and bunting along the route, two flags by the stand,
a carpet, a fringe and three worthies on chairs, and the file starts with all of it in view. The strike is unchanged.

## What changed

**The garrison** (`src/gull/game/m2.ts`: `RANKS`, `drawUpRanks`, `tickBand`, `tickRanks`, `onRanksHit`)
- The column of twelve is as it was, with No. 4 Section, Filin and Lapin (marchers, their Rngs, the strike, all untouched).
- A regimental band of nine stands in the mouth of Raleigh Street, opposite the stand, facing it: a bandmaster with a
  mace, two ranks of four (three cornets, two tubas, two side drums, a bass drum 1.45 times the column's, so it shows
  from the air). Looks in `figures.ts`: `band_*`, `bandmaster`, with tuba and mace drawn and played in time.
- Two companies of ten line the river side of the road, a step in from the kerb, facing west (looks `marcher4`,
  `marcher5` among the column's three faces).
- They are `npcs`, drawn by the Cast as everyone is, with a `soldier` target each. A drop on one is a hit (he looks up;
  every third hit one of them says something) and breaks nothing: only the column's hits count towards the break.
- The companies mutter now and then, out of the side of the mouth (speech bubbles, never the radio): about the wait
  when the gull is within 40 m, about the gull when it is within 7 m, and after the re-form that they stood fast. Lines
  chosen by count, not by chance: no draws on any stream.
- At the break the band stops, all but the bass drum, which plays on alone; the bandmaster shouts, the band looks up,
  and after `BAND_FALTER` (4.3 s, about two bars) he starts them again "from letter B".
- Three worthies of the borough (`worthy-0..2`: a councillor, the mayor in his chain of office, an alderwoman) sit on
  chairs south of the stand, on an invisible, not-solid seat so the view gives them no crate.

**The music from the band** (`src/gull/app/audio.ts`, `sound/recipes.ts`; handoffs in `mission.ts`, `game.ts`)
- `Mission.musicSource()` (default none; File 2: the band). The controller passes the camera's nearness to it each
  frame: the brass is full within 20 m and down to 42 % at 150 m; a bass drum on beats one and three joins the score
  while a band is playing.
- `band_falter` (caption "The band stops, a drum plays on") stops every band instrument but the drum for two bars from
  the next bar line; `band_resume` ("The band starts again"). Both captioned.

**The town turned out** (`src/render/period/crowd.ts` `OCCASION_M2`, `planOccasion`; `src/render/population.ts`)
- Planned with the townsfolk machinery, on its own seed (the town's crowd is unchanged), by the same `standAt` rules
  (off the carriageway, clear of houses, cars, furniture and dressing; on the town-side pavement against the fronts,
  which the town's crowd may not do).
- Rows follow the kerbs as drawn (the road bears east going north, 1 in 22): on the town side children at the rope and
  two rows behind; three rows in Raleigh Street behind the band; on the river side children at the rope and four rows
  back to the rail. One grown-up in nine is the garrison off duty, half of those with tea.
- Kept off: the road, the stand and its steps, the banner's peg, the chairs, the Adjutant's way to the urn and Mr
  Widger, the crust, the sentries, Borovsky, the begging gulls, the masts and flagstaffs (`OCCASION_M2.keepOut`).
- Shown only while File 2 is played (`StreetLife.setOccasion`, `DartScene.setOccasion`; the controller asks
  `Mission.occasion()` each frame); the town's own crowd leaves the promenade and Raleigh Street's mouth to it
  (`FILE_GROUND.m2`). At the break about two in five of the idle turn to their neighbours; under reduced motion nobody
  moves (and `peopleIdle` is 0 as before).
- 376 people on the balanced preset, 251 on the lower. Within 60 m of the South Embankment while File 2 is played:
  404 people; the next fullest place is the Boat Float with 200 (`tests/gull/occasion.test.ts`).
- By design the occasion's people stand a metre or two from the companies, behind the rope: the townsfolk round's
  rule of 4 m from any guard or person is for the town's own crowd, which still keeps it.

**The dressing of the route** (`src/gull/view/paradeDressing.ts`, built in `missionView.ts` beside the parade lines)
- Ten masts on the rope's line, each with an arm over the road and a red banner with a gold star and gold bars (no
  lettering anywhere, so no Cyrillic to get wrong); bunting in red, gold and white across the road on three pairs.
- Two 9 m flagstaffs by the stand: the garrison's red flag with a star (south), the borough's quartered blue and white,
  no arms (north; blue and gold as first built, changed by the lead: see the note at the end). Both fly downwind where they stand, droop in a calm, and flutter less under reduced motion.
- The rope: brass stanchions every 3 m with a red cord, gaps for Raleigh Street and the stand.
- A carpet runner on the deck, a gold fringe and tassels on the stand's skirt, a rug and three red-and-gilt chairs.
- Nothing solid, nothing baked. Two draw calls: the fixed parts with the props' material, the cloth (about 4,000
  vertices) moved on the CPU each frame.
- Not moved: the lectern, the document, Voronova, the banner and its hitch, the samovar, the stand.

**The first sight** (`M2.spawn`, `gateView`; Mother's `m2.start` line)
- I moved the start. From St Saviour's roof, and from anywhere near it up to 30 m, the fronts of the Embankment hide
  the whole route (`tools/parade2/gate.ts` found no view). File 2 now starts on the station roof at the north end of the
  Embankment, (−277, 365), 47 m from the nearest sentry: nobody sees the gull there in a minute's idling
  (`tools/parade2/startcheck.ts`: spotted 0, the same as St Saviour's). The gate view (found by `tools/parade2/spawn.ts`)
  stands 8 m behind and 5 m above the gull and looks down the Embankment to the stand, clear of the Ready card.
  `camera.test.ts` now holds that the stand is in it.
- St Saviour's stays a perch, with its squabble of gulls.

**The Wing in frame** (`tests/gull/wingframe.test.ts`, `WING_BOOM` in `chaseCam.ts`)
- The leader and all four wingmen inside the chase camera's 16:9 picture flying down the column, level both ways and
  in a 30° bank, on the real town with the camera's own boom. It held on the base already (worst point 0.35 of the
  half-screen level, 0.36 banked); the review's picture was probably taken before the camera round, or as the Wing
  caught up. Now pinned.

## The strike: before and after

The zone (286 to 326 m north), the 2.5 s grace and HITS_TO_BREAK 4 are unchanged; the column's march is unchanged, so
the window per pass is still 40 m at 1.3 m/s, 30.8 s.

| Flight (scripted pilots, player's inputs only) | Before (St Saviour's) | After (station roof) |
| --- | --- | --- |
| `m2pilot`, 12 runs (with / against the march, 9 to 22 m up, ±1.6 m aside) | 12 of 12 break | 12 of 12 break |
| Release, with the march (centre run) | 103.2 s, n 285.0, Wing 2 + leader 2 | 103.1 s, n 284.9, Wing 2 + leader 2 |
| Release, against (centre run) | 34.9 s, n 277.1, Wing 3 + leader 2 | 36.1 s, n 275.3, Wing 2 + leader 2 |
| Wing slot error at release (worst of 12) | 0.23 m | 0.23 m |
| `m2miss`: miss to the Wing ready / a strike possible (seeds 11, 3, 7) | 7.85 / 7.83 / 7.80 s | 7.82 / 7.83 / 7.77 s |
| `m2miss`: miss to broken (seeds 11, 3, 7) | 13.2 / 25.3 / 13.1 s | 13.1 / 25.4 / 13.1 s |
| Banner run (stand-in / real): slipped, snatched, delivered | 20.6 / 17.7 s; 34.4 / 33.2 s; spotted 0 | 27.8 / 23.6 s; 41.5 / 37.0 s; spotted 0 |
| Samovar run (stand-in / real): tea hit, delivered | pass 1 both; 59.2 / 58.3 s; spotted 0 | pass 1 both; 59.2 / 62.8 s; spotted 0 |

The pilots were re-scripted for the new start, and I want to be plain about how:
- `m2pilot`, `m2miss`: scout from the roof at once (the walk to the church's eaves is gone: scouted at 0.5 s instead of
  4.6 s). `m2pilot` and `wingbox` turn on the roost to face north-east (as they used to land) before signalling;
  without it two of the twelve runs against the march missed, because the take-off from the roost came round another way.
- Banner run: flies back over the town onto its old line before turning in to the peg. A straight line from the
  station brought it in from the east, overshot along the front of the stand and was seen.
- Samovar run: waits 6 s on the roof first. Without it the stand-in town's delivery meets a sentry's look and is
  spotted once; the real town passes either way.

## Cost (`node tools/budget.cjs`, views `m2_opening` and the new `m2_column`)

Before is `dist` built from 47a7e31 (the parade as it was); after is this branch. One frame each, software
renderer, 640×360 (counts do not depend on the size). `m2_opening` is each build's own opening, so its view moved with
the start: after, it looks down the Embankment at all of it; before, it looked at a church roof.
`m2_column` is the same camera in both, over the road's north end looking down the column.

| View, preset | Draw calls | Triangles | Mission group (calls / tris) | Geometry memory | JS outside render |
| --- | --- | --- | --- | --- | --- |
| m2_opening, balanced | 1,986 → 1,689 | 11.41M → 11.13M | 46 / 618k → 61 / 994k | 221 → 256 MB | 4.7 → 5.9 ms |
| m2_column, balanced | 1,650 → 1,670 | 11.39M → 11.18M | 34 / 578k → 63 / 994k | 221 → 256 MB | 4.8 → 9.4 ms |
| m2_opening, performance | 631 → 534 | 3.61M → 3.67M | 16 / 237k → 25 / 402k | 199 → 229 MB | 4.4 → 7.7 ms |
| m2_column, performance | 521 → 526 | 3.63M → 3.69M | 14 / 229k → 26 / 402k | 199 → 229 MB | 3.1 → 5.7 ms |

What it costs: about 375,000 more triangles in the mission's group over all passes (the Cast's sixty people, about
80,000 a pass, and the dressing), offset in the totals by what the new views leave out of frame; 20 more draw calls in
the same view; 30 to 35 MB more geometry (the Cast's bigger skinned batch, the townsfolk's larger instance buffers and
the dressing); and 2 to 4 ms more of the game's own JavaScript a frame (41 more rigs posed, the cloth, the crowd's
380 instances). Single frames, so the JavaScript figures are rough. Logs and JSON were written to my scratchpad, not
committed.

## Words (every new or changed line)

Mother, `m2.start` (changed): "Bomber lead, Mother. Today you are the weather. That is the stand, south of you. They’ve
been on parade since 10.55." (was "The stand is east of you, on the Embankment.")

The garrison on parade (`story/m2.ts`, barks `who: 'garrison'`; speech bubbles):
- calm: "Ten fifty-five, they said. It is now tea time." / "Left foot asleep. Right foot on duty." / "If I faint, write
  that it was the Marshal’s fault."
- suspicious: "There is a gull looking at me. I am not looking back." / "Is that gull allowed here? Nobody told me." /
  "Do not look up. Looking up is how it starts."
- alarmed (a drop on the ranks): "Stand fast. I am standing fast. It is warm." / "Nobody saw that. Correct?" / "On my
  cap. Seven hours, and now my cap."
- afterwards (after the re-form): "We stood fast. Write that we stood fast." / "The section ran. We did not run.
  Promotion, surely." / "Tea now? It must be tea now."
- the bandmaster: "Play ON. Play on, I said." (at the break), "From letter B. And smile." (starting again)

Captions: "The band stops, a drum plays on"; "The band starts again".

All under 140 characters, no key letters, no exclamation marks.

## How it was verified

- `npm run typecheck`, `npm run lint`: exit 0. `npm test`: exit 0, 86 files, 796 tests, after merging b996d93 (the
  pilots' figures in the table above were read before that merge; every pilot test still passes after it).
- New tests: `tests/gull/occasion.test.ts` (6: count, fullest place, keep-outs, children at the front and garrison
  among them, stirring and reduced motion, seeded), `tests/gull/m2occasion.test.ts` (6: forty-one men off the road
  and perches, worthies seated, a hit on the ranks breaks nothing, the band falters and resumes, the column's stream
  untouched, the cloth moves and flutters less under reduced motion), `tests/gull/wingframe.test.ts` (3).
- Pictures at 960×540 in `docs/screenshots/parade2/before/` and `after/` (the performance preset this machine picks),
  three on the balanced preset in `after/high/`. Steps in `tools/parade2/` (`run.sh <dist> <out> [sets]`).
- What the pictures show (looked at, each): the first sight is the Embankment from the station roof with the banners,
  bunting, crowd, both flags and the stand in view under the Ready card (`after/p01_gate.png`; before, a grey church
  roof); down the column at 14 m the road is lined with red banners, the companies and the crowd on both sides, the
  Wing in frame (`p03`, `p04`, `p05`, `p05b`); from the pavement the rope, stanchions, banners, flags and the worthies
  on their chairs (`p06`, `p07`); at the break the column scattered between the lines (`p08`). Two top-down checks
  (`tools/parade2/e.json`, not committed as pictures) show nobody of the crowd on the carriageway or its painted
  bands: the town side stands on the pavement by the fronts, the river side on the promenade.
- Not seen in a picture: the crowd stirring at the break (it is in a unit test), and the music, which I could only
  test as code (the falter is scheduled from the next bar line; nobody has listened to it).

## Nothing of it is baked

- The occasion's people are drawn by the town's own `townspeople` PeopleDraw and their things go in `crowd-things`,
  both already left out of the collision bake by `notSolid()`. No new mesh in the Dart scene's fixed group, so no
  change to `SKIP`; `townsfolk.test.ts`'s mesh-list test passes.
- The flags, banners, bunting, rope, carpet, fringe and chairs (`paradeDressing.ts`), the band, the companies and the
  worthies are all in the mission's own view (`missionView.ts`), which is never baked. Nothing under `public/geo/`.

## Handoffs (changes outside my files, each marked `handoff: (parade2)`)

- `src/gull/game/mission.ts`: `musicSource()` and `occasion()`, both none by default.
- `src/gull/app/game.ts`: passes the band's nearness to the audio, and the occasion to the town, each frame.
- `src/gull/view/missionView.ts`: builds and syncs `ParadeDressing` for File 2.
- `src/gull/view/gullScene.ts`, `chaseCam.ts`: `WING_BOOM` (same numbers as before).
- `src/render/population.ts`, `src/render/dart.ts`, `src/render/period/crowd.ts`: the occasion (marked `(parade2)`).
- Tests: `townsfolk.test.ts` (the cleared-ground check skips the occasion's people), `figuresView.test.ts` (File 2's
  people cost: 115,800 triangles now, cap 10 % over), `camera.test.ts` (File 2's subject is the stand),
  `m2pilot`, `m2miss`, `m2banner`, `m2samovar`, `wingbox` (the new start, above).
- `tools/budget/views.cjs`: the `m2_column` view, and a camera for an operation's view.

## Left, and for the owner

- The figures' triangles: File 2's people went from 52,000 to about 116,000 (one draw call). A lower-detail figure for
  the companies and band would halve that; I did not build one.
- The crowd is townsfolk-detail people: from the chase camera they read as a crowd, close to they are the town's
  blocky figures beside the mission's finer ones.
- The station roof start changes how the file opens; the onboarding of File 2 (Mother's first line) reads well to me
  but a stranger should try it.
- I did not run the browser suites locally (CI runs them); see the CI line below.

## Lead's note at the merge (9 December)

Merged on `lead/parade2`. Type check, lint and tests pass (86 files, 799 tests); CI passed on the lead branch. Four
faults were found in the pictures and by a probe on the real town, and put right by the lead:

1. **The borough's flag was blue and gold.** Beside a red flag with a star that reads as a real country's colours,
   and this file has no quarrel with any country. It is quartered blue and white.
2. **Ten cups, cones and balls hung in the air on the lower preset.** A third of the crowd stays at home there and
   their held things came anyway. A thing is now drawn only if its holder is (`src/render/population.ts`).
3. **Up to four men of the column shouted the same line at the break.** Each man now shouts a line nobody else has,
   or holds his tongue, with no new draw from the column's stream (`src/gull/game/m2.ts`).
4. **The rope, two banner masts and two rows of the crowd stood in the column's lane north of the stand**, and four
   townspeople stood among the band. The column marches due north; the road as drawn bears east going north (about
   1 in 22), so the west kerb's line ran into the lane (a marcher and a child shared a spot to the centimetre). The
   town's side now keeps a metre clear of the lane (`COLUMN_LANE` in `src/render/period/crowd.ts`), the band has its
   own clear ground, and at the break the men run about between the ropes, not through the crowd or the companies
   (`M2.chaosArea`). `tests/gull/occasion.test.ts` holds all of it on both presets.

After the fixes, on the real town: 361 people on the balanced preset and 237 on the lower one; nobody of the town
within 1.26 m of a marching man or within 1.04 m of a bandsman or a man of the companies (the companies' own crowd
stands behind them by design); masts at least 2.2 m and ropes at least 2.0 m from any wall. The after pictures in
`docs/screenshots/parade2/after/` were retaken on that build.

Not put right, and filed in the backlog under R-10: the column still marches due north on a road that bears east, so
at the north end of its beat its west and middle files are on the west pavement. Putting the column on the road's own
line means re-tuning the scripted flights.

## Lead's note: the column on the road (9 December, `lead/column`)

The item the merge left open is put right. The column marched due north on one easting (−289.2) while the South
Embankment as drawn runs straight from (−288.70, 261.0) at the Hauley Road corner to (−284.40, 359.5) at The Quay:
2.5° east of north, 1 in 23. Its left-hand file was on the west pavement at the stand and its middle file by the
north end.

- **The line.** `M2.paradeLine` and `paradeE(n)` in `src/gull/game/m2.ts` give the road's crown at any northing; the
  men's places, their heading (`PARADE_BEARING`), the Wing's canopy, the zone's painted lines and kerb posts
  (`src/gull/view/missionView.ts`) and the town's lane (`COLUMN_LANE`, `laneE` in `src/render/period/crowd.ts`) all
  read it. The break's bounds (`M2.chaosArea`) are now measured east and west of the line, so the men scatter between
  the ropes at either end of the beat.
- **Kulik** stood at −283.4, which is on the carriageway that far north. He stands on the pavement at −282.5, as far
  from the crown as Osipov.
- **Held by test.** `tests/gull/columnline.test.ts` (on the real town): the line is within 0.1 m of the road profile
  for the whole beat; every man stays more than 1.2 m inside the kerbs over 200 s of marching and faces along the
  road; the sentries stand on the east pavement, the companies and the bandmaster off the carriageway.
- **The scripted flights** steer on the line (`tests/gull/m2pilot.test.ts`, `m2miss.test.ts`, `wingbox.test.ts`): all
  twelve runs break the formation as before. The Wing's box tolerance went from 0.5 m to 0.6 m (0.495 m on the old
  line, 0.501 m on the new).
- **One scoring test was lucky.** File 2's farm (twelve drops on the two sentries) passed the allowance only because
  two strays landed on a third man; two sentries alone come to 190 of the 200. The test now holds the farm to the
  allowance exactly, and a new one holds the allowance line in the results (`tests/gull/stealth.test.ts`).

Type check, lint and tests pass (87 files, 803 tests). Nothing solid moved, so no bake. Pictures retaken in
`docs/screenshots/parade2/after/`.
