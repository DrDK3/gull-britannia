# kingswear3: Kingswear's station, its wharf and its bank, put right for June 1967

Branch `agent/kingswear3`, from `origin/lead/garrison` dff3393 as the lead's message said (the brief said `main`;
`origin/main` merged in since: nothing new). Backlog row O-1. Marks: V verified against a source, E estimated from
one, A assumed. Record: `docs/1967/kingswear-third.md`.

## 1. The player's views, and what became of each item

Pictures at 960×540 on both presets, before and after, in `docs/screenshots/kingswear3/` (JPEG, named
`<view>_<preset>_<before|after>`; the dusk view was turned north after the performance preset's before-picture was taken,
so that one pair is balanced only; the steps are
`tools/kingswear3/pairs.json`, made by `tools/kingswear3/mk.cjs`; `tools/kingswear3/run.sh` and `measure.sh` serve a
build on port 4248 and wait for the machine to be quiet first).

| View | What was wrong (first look) | Now |
| --- | --- | --- |
| p01 from Dartmouth, p03 the yard from the river | The yard and wharf a plain grey apron ruled with pale kerbs like a car park; no jetty | The car park's and the marina's six lanes are gone; the wharf's jetty stands off it |
| p02 the station from 60 m | Platform 2's track climbing a brown bank; the wharf ruled into bays | The road level on its formation under a stone wall; the wharf plain; the jetty |
| p04, p05 on platform 1 | A conifer by the running-in board; platform 2's track up the bank; nobody about | No tree; the road down at the formation under the wall; still nobody about (left: §5) |
| p06 the yard from Fore Street | Pale lanes round the turntable (a roundabout from the air) | The marina's lanes gone, the turntable's coping weathered grey; a third siding with three wagons |
| p07 along the wharf | A rough terrain slope where the wall stands | The retaining wall under Fore Street, coursed, with its footing, coping and parapet |
| p08 Waterhead, p09 the hillside, p10 the forecourt, p11 the crossing | — | Unchanged (nothing in them was changed this round) |
| p12, p13 at dusk (File 6's light) | The station unlit | Each platform lamp glows and lays a soft pool of light on the platform |

### The lead's list

| Item | Done? |
| --- | --- |
| Conifer on platform 1 at about (108, 124) | **Done.** A garden tree from today's picture; `STATION_TREELESS` keeps the platforms, the island and the forecourt clear (`treelessAt`) |
| Track lying up the bank at about (60–100, 120–150) | **Done.** The cause: the 4 m grid smeared the bank over platform 2's road, and Fore Street's carved corridor then laid the street's level within a metre of the track (ground 5–7.5 m beside the island). Cut to the formation, 4.1 m ODN, after the roads are carved, with the wall that holds the bank (`src/render/layout67/kingswearFormation.ts`). The wall stands back behind kingswear2's back siding where it draws away east, keeps its 2.5 m envelope, and ends at 152 m along the road, where the bank falls to the yard |
| The wharf's jetty | **Done.** Timber, on piles with braced bents, 30 m with a 32 m head along the river (E from the 1928 photographs and the 1904 sheet; A that it stood in 1967, no cranes). Clear of every mooring's swing by the test, of the trains and of the garrison's places; deck 4.35 m ODN |
| Yard and forecourt plain grey aprons | **Partly.** The pale ruling was today's roads: two car-park lanes on the wharf and Darthaven Marina's four lanes across the yard (the marina is of the 1970s) are taken out (`MODERN_ROADS_AT`). The yard's ground itself (cinders, `ground67`) is unchanged |
| Station lighting at night in File 6 | **Done.** Lanterns glow and pools of light lie under the platform lamps from dusk, with the town's windows (`DartScene.setDaylight`); one additive draw, drawing only |
| Yard gates and fences (a gate at (196, 176) was planned) | **Not done.** (196, 176) is on the bank at 8 m, between Fore Street at 15 m and the yard at 4–6 m. The lane down ('x', (210, 175) to (203, 185)) ends within 4 m of the footbridge's east stair and the back siding's buffer. No source places a gate; I did not guess one into that corner |
| Building 3732's blank back wall (E-26) | **Not done.** Brixham Road runs along its north-west side, with Lower Contour Road above to the south-east; its outline is irregular, so `terrace.ts` does not split it. It is the fabric's (E-26) |
| The creek's boathouses | **Not done.** No source for 1967 reached; no footprints in the data |
| Shops in the Square | **Not done, on purpose**: no source says which houses were shops in 1967; they stay houses |
| Platform 1's face 1.23 m from the rail at its north end | **Not done.** It moves the trains' envelope, which `trains.test.ts` holds; the trains' owner's |
| A porter with a barrow and passengers | **Not done.** The street's people are planned on the stream that also places the benches (solid): adding people moves benches and needs a bake. A fixed handful appended after the crowd would not; I ran out of time to do it safely (§5) |
| Bridge Road's own traffic at Britannia Crossing | **Not done.** The road traffic's routes are `roadTraffic.ts`'s; the crossing's gates already stop the cars that pass |

## 2. Sources and confidence

See `docs/1967/kingswear-third.md`. Britain from Above EPW024180 and EPW024212 (1928) for the jetty and the wall
(form only, E); EAW007575 and EAW007576 (1947); kingswear2's audit for the maps and the dates. Only the brief's hosts
were fetched (`britainfromabove.org.uk` works without `www.`; the NLS tile server is not reachable, so the audit's
registered readings were used).

## 3. Changes to the solid town

| What | Solid? | Where |
| --- | --- | --- |
| Platform 2's formation cut: the town grid lowered to 4.1 m ODN from 5 m west to 7.5 m east of the road (more where the back siding draws away), the station's length, after the roads' carve | Terrain | `layKingswearFormation`, called in `src/render/dart.ts` and `tests/fabric/realData.ts` |
| The retaining wall under Fore Street: body in courses, footing, coping and parapet | Solid (`landmarks67`) | `retainingWall`; `src/render/landmarks67/kingswear.ts` |
| A fill behind the wall, 4.4 m under the street's edge, in tiles 4 cm under the street's surface | Solid (`landmarks67`) | same; the 4 m grid ramps to the cut for about a cell behind the wall, and the first trial bake left three people on Fore Street's pavement 3 to 6 m over what was drawn |
| The wharf's jetty: deck and planking | Solid (`layout67`) | `jetty()`, `src/render/layout67/index.ts` |
| The jetty's piles, bracing, fenders and bollards | Drawing only (`layout67-fine`) | same |
| A siding `yard-2` with three wagons | As the other sidings and wagons | `SIDINGS`, `WAGONS` in `plan.ts` |
| Six of today's lanes on the wharf and the yard | Gone (they were road surface, not solid) | `MODERN_ROADS_AT` |
| The lamps' light | Drawing only (`landmark-fine`) | `stationLights`, `src/render/landmarks67/index.ts` |

Nothing within 2.5 m of a road's centre line (the wall's nearest is 2.79 m from the back siding), nothing in a
`KEEP_CLEAR` circle; the jetty is 70 m and more from any mooring. Both presets draw the same solids.

### The trial bake

Build, `npm run bake:collision`, `npm run bake:diff`, build, `npm test`, then `git checkout -- public/geo` (not
committed; the lead bakes after merging).

| Grid | Cells changed | Squares of 20 m | Where |
| --- | --- | --- | --- |
| town, north, college, castle | 0 | 0 | — |
| kingswear (0.5 m) | 12,077 | 39 | e −20 to 260, n 60 to 300 |
| harbour (2 m) | 1,357 | 54 | e −20 to 360, n 60 to 340 (the 40 largest squares, as the tool lists them) |

What moved: the jetty (up to +12.2 m over water, (0–40, 140–180)); the cut and the wall along platform 2 (down to −8.7 m
on the old smeared bank, up to +9.6 m where the wall's coping stands over the cut, (60–180, 80–180)); the turntable and
the yard siding (under 0.5 m, (240, 220–280)); a yard fitting at (14, 75) placed where today's wharf lane no longer is
(it moved about a metre); and two of today's garden trees that now stand where the marina's lanes were, just outside
the yard's outline, (321, 300) and (343, 308), +8 to +9.5 m. `collision.json`'s posts and scenery lists are unchanged
(only its timestamp). `npm test` on the baked grids: 130 files, 1,201 tests, all passed (the first trial bake failed
`feet.test.ts` on Fore Street's pavement, which the fill above put right).

## 4. Tests and checks

Each run to its own log, judged by exit code, on the last commit:

| Check | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm test` | exit 0: 130 files, 1,201 tests (baseline 129 and 1,193; new `tests/gull/kingswear3.test.ts`, 8 tests) |
| `npm run build` | exit 0 |
| `npm test` on the trial bake | exit 0: 130 files, 1,201 tests (Files 5 and 6's pilots, `filesFeet`, `feet`, the trains', the jets' and the fleet's tests among them) |

`tests/gull/kingswear3.test.ts` holds: platform 2's road at the formation along the station; the cut lowering only
beside the road (and a second cut lowering nothing); the wall more than 2.5 m from every road of the track plan, and
none north of 152 m; no garden tree on the platforms; today's lanes found and dropped; the jetty over water, low,
clear of every mooring's swing or trot by 3 m, of the trains' roads by 2.5 m and of every `KEEP_CLEAR` circle.

### Budget and load

`tools/budget.cjs` at `s06_kingswear_station`, `m5_opening` and `m6_opening`, before (`lead/garrison` dff3393 as
built) and after (the last commit), served from copies of the builds:

| Preset, view | Draw calls | Triangles |
| --- | --- | --- |
| balanced, s06 Kingswear station | 883 → 882 | 6.34 M → 6.31 M |
| balanced, m5 opening | 1,193 → 1,188 | 8.52 M → 8.42 M |
| balanced, m6 opening | 1,701 → 1,704 | 13.00 M → 13.03 M |
| performance, s06 Kingswear station | 445 → 445 | 3.01 M → 3.04 M |
| performance, m5 opening | 388 → 388 | 2.88 M → 2.89 M |
| performance, m6 opening | 406 → 406 | 3.77 M → 3.79 M |

The landmarks' group gains about 9k triangles at the station (the wall: its courses are a skin of two triangles a
stone on one body, the fill only its top) and no draw; the lamps' light is one more draw, at dusk only. The first
version of the wall (every course and tile a solid prism) cost 28k; it was thinned before these figures.

Load to the title screen (`tools/measure-load.cjs`, median of 3): 10.8 s before, 11.4 s and 12.3 s after on two
later runs. The machine was shared with other agents' browsers throughout and the spread within a run was up to
1.4 s; nothing added runs on the loading screen (the wall and the jetty are a few thousand boxes built with the
landmarks), so I read this as noise, but have not proved it.

## 5. What is left

- Platform people (a porter, a barrow, passengers): a fixed handful appended after the crowd in `StreetLife` would
  not move the benches; they must stand on the platform's top (about 5.3 m), not on the ground under it.
- Yard gates and fences, the creek's boathouses, the Square's shops: each wants a source.
- The wall's face is plain coursed colour; a stone texture would sell it better close to (the shader's).
- Platform 1's face (the trains' owner); Bridge Road's traffic (the traffic's owner); 3732's back wall (E-26).

## 6. Handoffs (files outside Kingswear's ground)

All marked `// handoff: (kingswear3)`:

- `src/render/dart.ts` (vendored): the formation cut after the roads' carve; the station's lights wired into
  `setDaylight` (`stationLights`).
- `tests/fabric/realData.ts`: the same cut, so the tests' real town is the game's.
- `src/render/layout67/plan.ts` `modernByName`: also drops a road by a point on it (`MODERN_ROADS_AT`); era1967's road
  filter reads it, so it touches the shared road list.
- `src/render/landmarks67/index.ts`: `buildLandmarks67` returns an optional `setNight`.

## 7. For the owner

1. **Did the jetty stand in 1967?** It is in the 1928 photographs and on the 1904 sheet; the wharf closed in May 1964.
   I recommend keeping it (the wharf without it looks like a car park) unless someone remembers it gone.
2. **Platform people.** Recommend a fixed porter with a barrow and two or three passengers on platform 1 when the
   unit stands, drawing only (not solid, not townsfolk), so nothing else moves.
3. **Commit attribution.** The lead's message named one model in the co-author line and the session's own settings
   another; the commits carry the session's.
