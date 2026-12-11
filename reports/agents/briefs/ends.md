# Brief: loose ends in play (agent ends)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then the rows U-5, U-14 and U-16
at the top of `reports/backlog.md` and decisions D31 and O-1 further down, then the last sections of
`reports/agents/firstminutes.md`, `reports/agents/look3.md` and `reports/agents/landmarks3.md` ("Left"). Three agents
have just handed back, and each left one or two small things a stranger will still trip on. Your job is those things.
They are small and separate: do them in this order, commit each on its own, and stop when one is done rather than
leave two half done.

- Branch: `agent/ends`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4254. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency.
- **Never run two browsers at once.** Before any picture run or bake, wait until `pgrep -f chrom | wc -l` is 0 and has
  stayed 0 for 20 s. Iterate at `W=640 H=360`; hand back pictures at 960×540 on both presets (`QUERY='?quality=high'`
  and the default).
- **Do not commit anything under `public/geo/`.** Where a change moves something solid, do a trial bake (`npm run
  build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test`), report the diff's table, then
  `git checkout -- public/geo` and leave the real bake to the lead.
- Every new line a player reads is in the house voice (`CLAUDE.md`, "Writing for the player"): British English, dry,
  short, no key letters (`{flap}`), under 140 characters on the radio. List every new line in your report.

## 1. The plan after the tag, in Files 3 and 4 (U-5)

File 1 now says the plan on screen once the sentry is tagged: "He is watching the table. Wait for his back." and
"His back is turned. The table is yours: go." (`Mission1.prompt`, `backTurned`, `src/gull/game/m1.ts`; the words are
`planWait` and `planGo` in `src/gull/game/story/m1.ts`; `tests/gull/planprompt.test.ts`). Files 3 and 4 have the same
hole, smaller:

- **File 3** (`m3.ts`): tagging Voronova shows her routine's clock, but nothing says when to go for the tin.
- **File 4** (`m4.ts`): tagging Golubev likewise; the prompt speaks only once the wheel is in the beak.

Give each the same kind of prompt: one line while the watcher is looking, one when it is safe to go, in that file's
own words (who is watching what). The prompt must give way to anything nearer (a snatch on offer, a delivery, food in
the beak) exactly as File 1's does, and must be true: "go" only when every eye on the thing is elsewhere. A kept test
for each, after `planprompt.test.ts`. Then play each file's first three minutes as the stranger does
(`tests/gull/openings.test.ts`, `tests/gull/stranger.ts`) and check the reading waiting is still under 12 s.

## 2. File 3's first view says "low tide" (U-16, D31)

File 3 is called Low Tide, and its Ready view is roofs with the Boat Float's mud in a gap (`docs/screenshots/look3/
after_h_t21_ready_m3.jpg`). The nest is 90 m from the Float behind a terrace (`M3.nest`, `gateView`, `m3.ts`).
Move the nest to a roof or wall top at the Boat Float's west or south side, about 30 m from the mud, so that the
Ready view looks down on the Float at low water: the mud, the boats lying on it, the Dorothy May, the river beyond.
Then:

- the nest stands on something drawn and baked (`World.footAt`), with nothing solid in the gull's first two metres of
  flight, and the chase camera clear of roofs behind it (look at it from the chase camera, not only in a test);
- the file's scripted flight is flown again from the new nest (`tests/gull/m3pilot*.ts` and whatever else starts
  from `M3.nest`): every test of File 3 passes, and the file's par time is checked against the new distances;
- the nest's perch text, the briefing and any radio line that says where the nest is are still true;
- pictures of the Ready view and the first second, before and after, on both presets.

If no roof by the Float gives that view without a bake, say so and propose the best one; do not move scenery.

## 3. The survey's stations at the castle and the paddle steamer

- **"Dartmouth Castle"** in free flight's survey stands on the Old Battery of 1861, not the castle (the castle was a
  box until agent landmarks3 drew it: `src/render/landmarks67/castle.ts`). Move the survey's station to the gun
  tower's roof (find the station in `src/gull/game/free.ts` and where its list is made). File 6 keeps its own perch
  on the battery: do not touch `m6.ts` or `m6route.ts`. The roof must be standable from the chase camera, and the
  flagstaff on the stair turret is a post: keep the station clear of it.
- **PS Duke of Devonshire** (File 5's laid-up paddle steamer, also a survey station: `buildSteamer`,
  `src/gull/view/m5props.ts`; `free.ts` and `m5.ts` draw her) reads as a white launch from astern: the paddle boxes
  are hidden and the gull covers the funnel. Make her read as a paddle steamer from every side at 100 m: a taller,
  raked buff funnel with a black top, paddle boxes that stand proud of the hull with their radial vents, the
  sponsons, a mast forward. She is drawn by the mission and solid through its own `solids`: if her outline changes,
  change her solids to match and say so; File 5's perch on her (`m5.ts`, about line 276) must still be standable and
  File 5's tests must pass.

## 4. People on Kingswear's platforms (O-1's leftover)

Kingswear station has trains, signals, lamps and wagons, and nobody on its platforms. A provincial terminus in June
1967 has a porter with a barrow, a few passengers waiting with cases, a ticket collector by the gate. Put about eight
to twelve people there as the street's own people (the people's plan: `placePeople` and `planCrowd`,
`src/render/population.ts`, `src/render/period/crowd.ts`; solid and answering the gull through `Townsfolk`), with
these rules:

- the same people on both presets, from the plan's own random stream (`tests/gull/peopleTown.test.ts`,
  `townsfolk.test.ts`); **no bench is added or moved** (benches are solid: that would be a bake);
- nobody within 0.6 m of platform 1's face, within 2.5 m of a running road's centre line, or inside the gates'
  circles (the table in `reports/agents/trains.md`); nobody on the track, ever, at any time of a walker's round
  (standers are safest: use them);
- nobody inside File 5's own ground while File 5 is played (`missionGround`), as the street's people already keep out;
- their feet on the platform as drawn (`tests/gull/peopleTown.test.ts`'s rule: within 0.15 m above and 0.1 m below);
- `tests/gull/trains.test.ts`, `trainsPilot.test.ts` and `kingswear3.test.ts` pass; a train arriving does not pass
  through anybody (add that to a test: every person against the swept stock for one whole timetable round).

Pictures from platform 1 and from the river, both presets.

## 5. Walkers on country footpaths (U-14's leftover)

`reports/agents/look3.md`, "Not met in full": a few walkers on footpaths and lanes outside the fine grids stand 0.2 to
0.4 m over the drawn strip, once 1.3 m (at about (−348, −351) and (273, −731)). The network's surface there is not
under the drawn strip. Make a footpath's walker stand on the strip that is drawn (the walk lane inside its width), and
extend `tests/gull/peopleTown.test.ts` to those two places. Mind the cost: reading feet more often slows the street's
step (`FEET_EVERY_M`, `FEET_FAR_M`, `townsfolk.ts`), and `tests/gull/tankPatrol.test.ts`'s half hour must stay well
inside its limit: report its time before and after.

## What must not break

- Game logic stays deterministic and DOM-free (rule 4); every objective by keyboard and by trackpad (rule 5).
- The radio's rule (`Mission.say`, never a pushed event) and the plates' arrival.
- File 5's and File 6's scripted flights, the trains' clearances, both presets alike in everything solid.
- `npm run typecheck`, `npm run lint` and the whole of `npm test`, each to a log with its exit code.

## Report

`reports/agents/ends.md`: for each of the five, what changed, how it was verified (with numbers), the pictures'
names (`docs/screenshots/ends/`), every new line a player reads, any trial bake's table, what is left, and anything
the owner must decide.
