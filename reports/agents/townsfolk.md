# townsfolk: a June Saturday where the gull flies (fresh-eyes review R-2)

Branch `agent/townsfolk`, from `lead/surfaces` at 987e730.

## What changed

- `src/render/period/crowd.ts` (new, pure, seeded): the crowd planned in the busy places (`BUSY`, eight of them):
  the Embankments' rail, the Boat Float's quays, Duke Street and the Quay, the Gardens' deckchairs, Bayard's Cove,
  the Lower Ferry, Kingswear's front, square and station. Scenes: deckchair sitters (a lounge pose) and the deckchair
  attendant; leaning on the rail; couples; crabbing children with a line, a bucket and a parent; a man fishing off the
  quay with rod and bucket; fishermen at their pots; twos and threes talking; window shoppers; mother and child (with
  a basket); a man with a dog on a lead; a postman (at most two); children with a ball; people waiting with a case;
  and the garrison off duty in pairs with tea or an ice cream (at most 7 pairs; 3 on the lower preset), facing the
  river, not anyone. Nobody stands below the quay's top (no one on the face of a wall); pavement people find the
  pavement where it is narrow.
- `src/render/period/crowdProps.ts` (new): their things (rod, crabline, bucket, ball, dog, cup, cone, case, basket)
  in one merged mesh, in its own group so the tiler does not cut it.
- `src/render/people.ts`: a fifth look, the garrison off duty (field shirt, side cap with a star, breeches, boots);
  poses `lounge`, `fish`, `hold`; children (negative seed: smaller, larger head); skin, hair and trousers per person
  from palettes (no clones in a row); a far form of about 100 triangles; `PeopleDraw`, which draws everyone in five
  near meshes (one per look) and one far mesh, compacting each frame so only the drawn instances cost triangles.
- `src/render/population.ts`: walkers weighted 8× to the busy places (same count: 320, low 120); queues for the
  ferries longer and on the floating pontoons; everyone drawn by one `PeopleDraw` (near 60 m / far 600 m; low 35 /
  350); still people respect daylight (normalised: the scene's `lampDay` is at most 0.55 by day); `standAt` keeps
  people off carriageways, out of buildings, parked cars, benches, furniture and dressing, and off bare ground within
  4 m of a wall or below 2.3 m ODN; `setCleared(areas)`; `peopleNow()`; `counts.scenes`, `counts.drawn`.
- `src/render/dart.ts`: passes dressing and pontoon decks to the street; `clearCrowd(areas)`; `streetCounts`.
- Handoffs:
  - `src/gull/app/game.ts`, one line in `startOperation`, marked `// handoff: (townsfolk)`:
    `this.dart?.clearCrowd(missionGround(id, m))`. Nothing in `src/gull/game` changed.
  - `src/render/dressing/build.ts`: the `Dressing` interface exposes `pieces` (marked `// handoff:`).

## Interfaces

- `missionGround(id, mission?) -> ClearArea[]` (crowd.ts): the operation's fixed ground (`FILE_GROUND`, m1 to m6;
  m2 includes the parade route and stand), plus circles round its guards and their rounds (10 to 12 m, and along
  each leg), people (5 m), marchers (6 m), props and items (3 m). `'free'` gives none.
- `DartScene.clearCrowd(areas)`: hides every group of the crowd that touches the areas, and turns walkers back at
  their edge. An empty list restores everyone.
- `PeopleDraw(capacity, nearRange, farRange, name)`: `begin()`, `push(person, x, y, z, yaw, d2)`, `end()`, `drawn`.

## Numbers

People within 60 m of each place, counted by `tests/gull/townsfolk.test.ts` on the real town (walkers at their
start and everyone standing; the circles overlap, so the Gardens, Boat Float and North Embankment share people).

| Place | Before (balanced) | After (balanced) | Before (performance) | After (performance) |
|---|---|---|---|---|
| North Embankment | 7 | 53 | 1 | 24 |
| South Embankment | 10 | 46 | 8 | 24 |
| Boat Float | 6 | 59 | 3 | 28 |
| Duke Street and the Butterwalk | 6 | 25 | 0 | 13 |
| Royal Avenue Gardens | 8 | 66 | 3 | 27 |
| Bayard's Cove | 12 | 31 | 7 | 21 |
| Lower Ferry, Dartmouth | 12 | 43 | 7 | 24 |
| Kingswear front and station | 13 | 38 | 7 | 29 |
| Sum | 86 | 361 (4.2×) | 36 | 190 |
| Whole town | | 581 | | 295 |

The test pins: after/before between 2.6 and 6 (balanced), 2.2 and 8 (performance); each place at least 12 (5); the
lower preset under 0.6 of the balanced total; the same each time; nobody in a building or off the drawn surface;
File 2 clearing and restoring; near and far drawing.

Budget (`node tools/budget.cjs`, both presets, eight views; "people" is the townspeople, walkers, crowd-things and
benches groups). The after run is on 85c108c; the last commit only moves a few pavement people.

Balanced:

| view | before calls / tris | after calls / tris | people before | people after |
|---|---|---|---|---|
| s01_embankment_street | 1101 / 6.51 M | 1096 / 6.39 M | 11 / 190 k | 6 / 69 k |
| s02_boat_float | 834 / 7.65 M | 830 / 7.52 M | 10 / 190 k | 6 / 66 k |
| s05_town_roofs_oblique | 954 / 8.03 M | 949 / 7.90 M | 11 / 190 k | 6 / 56 k |
| s06_kingswear_station | 895 / 6.36 M | 887 / 6.21 M | 10 / 190 k | 2 / 40 k |
| s08_lower_ferry | 1289 / 7.60 M | 1280 / 7.45 M | 11 / 190 k | 2 / 38 k |
| s16_bayards_cove | 986 / 7.72 M | 977 / 7.57 M | 11 / 190 k | 2 / 39 k |
| m1_opening | 1664 / 10.41 M | 1654 / 10.13 M | 22 / 380 k | 12 / 102 k |
| m6_opening | 1794 / 12.67 M | 1789 / 12.51 M | 10 / 190 k | 5 / 32 k |

Performance:

| view | before calls / tris | after calls / tris | people before | people after |
|---|---|---|---|---|
| s01_embankment_street | 547 / 3.20 M | 542 / 3.14 M | 12 / 83 k | 7 / 25 k |
| s02_boat_float | 348 / 3.14 M | 342 / 3.08 M | 11 / 83 k | 5 / 23 k |
| s05_town_roofs_oblique | 407 / 3.37 M | 400 / 3.31 M | 12 / 83 k | 5 / 22 k |
| s06_kingswear_station | 452 / 2.96 M | 442 / 2.89 M | 11 / 83 k | 1 / 13 k |
| s08_lower_ferry | 675 / 3.72 M | 666 / 3.64 M | 12 / 83 k | 3 / 12 k |
| s16_bayards_cove | 425 / 3.44 M | 415 / 3.37 M | 12 / 83 k | 2 / 12 k |
| m1_opening | 556 / 3.81 M | 549 / 3.75 M | 12 / 83 k | 5 / 20 k |
| m6_opening | 451 / 3.62 M | 445 / 3.55 M | 11 / 83 k | 5 / 12 k |

Five times the people for fewer calls and triangles on every view: the old instanced meshes paid for every instance
up to `count`; `PeopleDraw` pays only for the ones in range, and far ones cost about 100 triangles. No cap raised.

Checks: `npm run typecheck` exit 0; `npm run lint` exit 0; `npm test` exit 0 (81 files, 752 tests) on 85c108c, and the
townsfolk test again after the last change. CI on fd572f9 and 85c108c: success (all suites).

Pictures: `docs/screenshots/townsfolk/{before,after}/` at 960×540, steps in `tools/townsfolk/views.json`
(`close.json` has eight street-level views for feet). Checked close up: deckchair sitters sit in the chairs; leaners
stand at the rail on the pavement; a queue stands on the town pontoon; mother, child and basket on Duke Street's end.
Found and fixed: a man fishing stood on the sloping face of the Embankment's wall; the crowd's things vanished when
the tiler rebuilt the fixed group; people hidden at noon because daylight never passes 0.55.

## What is left

- `t8_duke_street_eye` looks into a wall (in both before and after); `close.json`'s `c3_duke_street` is the useful
  view. Duke Street itself is narrow with walls at the kerb: its people are mostly at the ends and walking.
- Reduced motion: the idle movement is small (breathing, a turn of the head) but not switched off.
- The density is about 4× in the eight places, not 3×: the counting circles overlap and walkers pass through them.
  Lower the factors in `planCrowd` (rails 0.24, pavements 0.17, squares 0.32, deckchairs 0.26) if it reads as busy.
- The deckchairs face the bandstand, so from the Embankment one sees their backs.

## For the owner

- Is about four times right, or should the riverside be quieter?
- The garrison off duty: seven pairs at most, with tea or an ice cream. Keep, or fewer?
