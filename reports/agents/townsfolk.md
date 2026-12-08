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

## What was left after round 1 (round 2 below supersedes it)

- `t8_duke_street_eye` looks into a wall (in both before and after); `close.json`'s `c3_duke_street` is the useful
  view. Duke Street itself is narrow with walls at the kerb: its people are mostly at the ends and walking.
- Reduced motion: done in round 2 (below).
- The density is about 4× in the eight places, not 3×: the counting circles overlap and walkers pass through them.
  Lower the factors in `planCrowd` (rails 0.24, pavements 0.17, squares 0.32, deckchairs 0.26) if it reads as busy.
- The deckchairs face the bandstand, so from the Embankment one sees their backs.

## For the owner

- Is about four times right, or should the riverside be quieter?
- The garrison off duty: seven pairs at most, with tea or an ice cream. Keep, or fewer?

## Round 2 (after the lead's review of af96832)

The lead found it still read as a quiet town on the performance preset, and asked for twice the standing crowd,
the same crowd on both presets, a far form that reads from the air, pictures that can show it, and reduced motion.
Merged `origin/main` (b85b1ed, the camera round) first; no conflict.

### What changed

- `src/render/period/crowd.ts`:
  - The lower preset now has **the same standing crowd** as balanced (`keep = 1`: deckchairs, fishermen, garrison,
    rails, pavements and squares alike). It gets fewer walkers instead (160 against 380).
  - The Embankments' rail has a slot every 5.5 m (fill 0.95); a slot blocked by a parked car, a lamp or a bin tries
    1.5 m and 3 m either way along the rail before giving up. The Quay every 5.5 m, the Lower Ferry slip every 5 m,
    Bayard's Cove and Kingswear's Square every 6 m.
  - New scenes at the rail: a bench just behind it facing the river, with one or two on it (kept off the missions'
    fixed ground, `clearOfMissions`); a family (two leaning, a child between); "watching the river" is now two, one
    talking. Fewer lone leaners.
  - Deckchairs: about two in three taken (0.66). Pavements: 0.42 of the slots (was 0.17). Squares: 0.8 of their
    groups (was 0.32), and more groups in the Gardens (18), at the Lower Ferry slip (10) and on Kingswear's front (12)
    and station forecourt (11).
  - Summer clothes: fewer men in jackets among the crowd (27 % from 36 %), more in shirtsleeves.
- `src/render/people.ts`:
  - Lighter summer colours added to the jacket and shirtsleeves palettes (linen, cream, pale blue, pale yellow).
  - **The far form fills out with distance**: beyond the near range it grows to twice as broad and 1.3 times as tall
    at 120 m, and its clothes are lifted 28 % towards white, so a person at 60 to 120 m is three or four pixels wide
    at 960 by 540 and stands off the paving.
  - **Reduced motion**: a new uniform `peopleIdle` drives the idle clock (`ti`) of the weight shift, the arm sway, a
    chatter's gestures and the turning head. Under the reader's reduced-motion setting it is 0, so standing and
    sitting people hold a still pose (each its own); walkers still walk. `customProgramCacheKey` is now `people-v5`.
- `src/render/population.ts`: sets `peopleIdle` each frame from `flagMotionReduced()` (src/render/flagMotion.ts),
  which `gullScene.updateCamera` already sets from the setting and the system preference, so no edit to gullScene
  was needed. Walkers: 380 (balanced) and 160 (performance), weighted 16 times to the busy places. The crowd's
  benches are drawn with the quays' own in the one `benches` instanced mesh.
- `tests/gull/townsfolk.test.ts`: new ranges (with the reason in a comment): both presets measured against the
  balanced count before this work, the sum 6 to 12 times (balanced) and over 5 times (performance), each place at
  least 40 (30), the lower preset fewer in all. A new test holds `peopleIdle` at 0 under reduced motion and 1
  without. The File 2 clearing test is unchanged and passes.

### Numbers

People within 60 m of each place (unit test, real town; walkers at their start and everyone standing):

| Place | Before (987e730, balanced) | Round 1 balanced | Round 2 balanced | Round 1 performance | Round 2 performance |
|---|---|---|---|---|---|
| North Embankment | 7 | 53 | 133 | 24 | 153 |
| South Embankment | 10 | 46 | 83 | 24 | 87 |
| Boat Float | 6 | 59 | 134 | 28 | 154 |
| Duke Street and the Butterwalk | 6 | 25 | 70 | 13 | 68 |
| Royal Avenue Gardens | 8 | 66 | 148 | 27 | 160 |
| Bayard's Cove | 12 | 31 | 61 | 21 | 59 |
| Lower Ferry, Dartmouth | 12 | 43 | 69 | 24 | 59 |
| Kingswear front and station | 13 | 38 | 70 | 29 | 58 |
| Sum | 86 | 361 | 768 (8.9×) | 190 | 798 |
| Whole town | | 581 | 972 | 295 | 843 |

Scenes on balanced include 70 deckchair sitters, 9 garrison pairs off duty, 12 crabbing, 9 fishing off the quay,
benches at the rail, families and couples at the rail, 35 pairs talking on the pavements, 8 dogs on leads.

Budget (`node tools/budget.cjs`, both presets, the same eight views; "before" is 987e730 as in round 1; "people"
is the townspeople, walkers, crowd-things and benches groups). No cap raised; all hold.

Balanced (caps: s05 1000 / 8.8 M, s08 1370 / 8.75 M, m1 1750 / 11.65 M, m6 1990 / 13.9 M):

| view | before calls / tris | round 2 calls / tris | people before | people round 2 |
|---|---|---|---|---|
| s01_embankment_street | 1101 / 6.51 M | 1098 / 6.48 M | 11 / 190 k | 8 / 160 k |
| s02_boat_float | 834 / 7.65 M | 831 / 7.59 M | 10 / 190 k | 7 / 135 k |
| s05_town_roofs_oblique | 954 / 8.03 M | 950 / 7.96 M | 11 / 190 k | 7 / 114 k |
| s06_kingswear_station | 895 / 6.36 M | 888 / 6.25 M | 10 / 190 k | 3 / 82 k |
| s08_lower_ferry | 1289 / 7.60 M | 1281 / 7.49 M | 11 / 190 k | 3 / 78 k |
| s16_bayards_cove | 986 / 7.72 M | 979 / 7.61 M | 11 / 190 k | 4 / 80 k |
| m1_opening | 1664 / 10.41 M | 1656 / 10.24 M | 22 / 380 k | 14 / 219 k |
| m6_opening | 1794 / 12.67 M | 1815 / 12.46 M | 10 / 190 k | 6 / 61 k |

Performance (caps: s05 435 / 3.65 M, s08 730 / 4.15 M, m1 595 / 4.2 M, m6 520 / 4.05 M):

| view | before calls / tris | round 2 calls / tris | people before | people round 2 |
|---|---|---|---|---|
| s01_embankment_street | 547 / 3.20 M | 543 / 3.21 M | 12 / 83 k | 8 / 94 k |
| s02_boat_float | 348 / 3.14 M | 344 / 3.17 M | 11 / 83 k | 7 / 112 k |
| s05_town_roofs_oblique | 407 / 3.37 M | 402 / 3.38 M | 12 / 83 k | 7 / 85 k |
| s06_kingswear_station | 452 / 2.96 M | 444 / 2.92 M | 11 / 83 k | 3 / 45 k |
| s08_lower_ferry | 675 / 3.72 M | 666 / 3.67 M | 12 / 83 k | 3 / 40 k |
| s16_bayards_cove | 425 / 3.44 M | 416 / 3.39 M | 12 / 83 k | 3 / 40 k |
| m1_opening | 556 / 3.81 M | 550 / 3.80 M | 12 / 83 k | 6 / 73 k |
| m6_opening | 451 / 3.62 M | 495 / 3.66 M | 11 / 83 k | 6 / 52 k |

The people now cost 40 k to 220 k triangles on balanced and 40 k to 112 k on performance, still at most a few per
cent of a frame. m6_opening's calls rose by 21 and 44 against 987e730 while its people calls went down: that is
main's camera round, not the crowd (the people groups are 6 calls there).

Checks on the final code (65b87ad, the code of the branch head): `npm run typecheck` exit 0, `npm run lint` exit 0, `npm test`
exit 0 (83 files, 778 tests). CI: 14dca25 (the round's main commit) success; af96832's one failure (onboarding,
"two lines said together", a radio timing check this work does not touch) passed on a re-run.

### Pictures

`tools/townsfolk/round2.json` (15 views) and `round2-balanced.json` (3 views), at 960 by 540.

- `docs/screenshots/townsfolk/after-r2/` and `before-r2/`: **performance preset** (this machine's own choice, as the
  lead's). "Before" is `origin/main` b85b1ed built without this branch, the same views. Eye height (1.6 to 1.7 m) at
  8 to 25 m from groups: a01 South Embankment, a03 North Embankment, a06 the Gardens, a08 the Boat Float, a13
  Kingswear's square, a14 Duke Street. A gull's flying height, 12 to 14 m over the ground or water: a02 and a04 along
  the South and North Embankments, a06b over the Gardens, a07 the Boat Float, a10 the Lower Ferry, a11 Bayard's Cove,
  a12 Kingswear's front. a05 is the lead's Gardens view at 6 m, a09 the lead's Lower Ferry view.
- `after-r2-balanced/` and `before-r2-balanced/`: **balanced preset** (`?quality=high`): a01, a02, a06b.
- Heights checked against the quay: every camera is at the ground or the water there plus its height (`S.over`
  takes the higher of the two), and a03 was moved off the water onto the road after a first try sat below the wall.

What they show: main shows almost nobody in any of them (on this machine its daylight bug hides most people).
Round 2 shows the South Embankment promenade with people every few metres at eye height and along the rail from
12 m, the Boat Float's quays full, Bayard's Cove with people the length of its quay, the Gardens with people on the
paths and lawn and sitters in the chairs that face the camera.

### What still looks thin

- **The Lower Ferry slip** (a09, a10): a queue of three or four by the office and a few onlookers. The slip is mostly
  carriageway and the space beside it is small; the squares' tries fail for room.
- **Kingswear's front from the river** (a12): people are there (the queue by the telephone box, the forecourt) but
  small and partly behind the hotel from that side.
- **Duke Street** (a14): two or three under the Butterwalk. It is a narrow street with walls at the kerb; most of its
  count is at the two ends and walking.
- **The deckchairs from the south**: they face the bandstand, so from the Embankment one sees canvas backs; the sitters
  read only in the chairs facing the camera.
- **The North Embankment at eye level** (a03): the people are on the river side of the parked cars and the cars hide
  them; from the air (a04) they show along the wall, three to five pixels each at 100 m and more.
- Far people are still a few pixels at 120 m and beyond at 960 by 540: the far form is as broad as I would make it
  before it stops looking like a person.

### For the owner

- The far form grows with distance (twice as broad at 120 m): a deliberate cheat for legibility. Keep it?
- The performance preset now has the same standing crowd as balanced and fewer walkers. If a low-end machine
  struggles, the walkers are the knob (`nWalk` in population.ts), then `keep` in crowd.ts.

## Lead's note at the merge of round 2 (8 December)

Merged on `lead/townsfolk2` over `main` 11967c1 with no conflict: `npm run typecheck`, `npm run lint` exit 0; `npm test`
exit 0 (83 files, 781 tests, with the lead's three for the water's skyline); the branch's CI run 48175687452 green,
the budget suite with it.

- **My own pictures** (`docs/screenshots/townsfolk/lead-r2/`, 960 by 540, the performance preset this machine picks):
  from the chase camera in free flight at 10 m the South Embankment has a dozen people on its promenade and at its
  rail in one view, the North Embankment has people by the parked cars and in the Gardens, and the Quay beside the
  Boat Float is busy. It now reads as a town on a summer Saturday.
- **Mission ground, measured in the page** at the start of each file: nobody of the town stands within 4 m of any
  guard, person, item or marcher (the nearest: 4.8 m in File 1, 4.2 m in File 2, 7.8 m in File 3, 188 m in File 4,
  7.7 m in File 5, 6.1 m in File 6; 775 to 850 townspeople in the scene). File 1's quay at Bayard's Cove and File 3's
  quays round the Float are clear in the pictures.
- **Still thin, as the agent says:** the Lower Ferry slip, Kingswear's front from the river, Duke Street. And one I
  saw: a deckchair stands in a flower bed by the bandstand (a06).
- The parade agent (R-10) builds File 2's crowd on this machinery.
