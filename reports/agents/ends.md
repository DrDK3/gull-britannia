# Agent ends: five loose ends in play

Branch `agent/ends`, from `origin/lead/landmarks3` (which already contains `origin/main` at 90376d0; the merge before
hand-back was "already up to date"). One commit for each piece that was done. Four of the five are done. **2, File 3's
nest, is not done**: no roof by the Float gives the view without a bake, and the brief says not to move scenery. The
best candidates are listed below for the owner to choose from.

| # | What | Commit |
| --- | --- | --- |
| 1 | The plan after the tag in Files 3 and 4 | 24ac990 |
| 2 | File 3's nest by the Float | not done: proposal below |
| 3a | The survey's castle station on the gun tower | 0bbf6b9 |
| 3b | PS Duke of Devonshire as a paddle steamer | 8890382 |
| 4 | People on Kingswear's platform | 3e9ac09 |
| 5 | Footpath walkers on the drawn strip | 39563b6 |

## 1. The plan after the tag (U-5)

**What changed:** Files 3 and 4 now have File 1's kind of plan prompt.

- **File 3** (`Mission3.prompt`, `glassAway`, `src/gull/game/m3.ts`):
  - The watcher is Sorokin's glass (the spotter).
  - "Go" shows only when the glass does not see the Dorothy May's wheelhouse top: `!spotter.sees(top)`, and the glass is not holding a watch on the Float.
  - I measured the other eyes too. Over 420 s and 3 seeds, no other guard ever `watches` the pot while the glass is away, so the glass is the only eye the prompt needs.
- **File 4** (`Mission4.prompt`, `officeClear`, `src/gull/game/m4.ts`):
  - "Go" shows only when Golubev is away from the office: off duty, busy, or at step 2 of his routine (aft, taking his bearing).
  - It also needs nobody below decks with the wheel in sight (`watches(wheel.pos)`, leaving out Chaikin at the periscope).
- **When the prompt gives way:** both give way exactly as File 1's does:
  - not before the scout is done;
  - not once the thing is taken or delivered;
  - not with anything in the beak;
  - not while a snatch is on offer (File 3: `pieceArmed`);
  - not over any other prompt except the perch's own description.

**New lines a player reads** (toasts, not radio):

| File | When | Line |
| --- | --- | --- |
| 3 | `planWait` | The glass is on the Boat Float. Wait for it to move on. |
| 3 | `planGo` | The glass has moved on. The Dorothy May is yours: go. |
| 4 | `planWait` | Golubev has the office. Wait for him to take a bearing aft. |
| 4 | `planGo` | Golubev is aft with his bearing. The wheel is yours: go. |

**Verified:** `tests/gull/planprompt34.test.ts` (new) checks the following:

- **File 3:**
  - Over 120 s the prompt follows `glassAway`, and both lines appear.
  - "Go" is shown between 15 % and 85 % of the time.
  - Whenever "go" shows, the spotter cannot see the wheelhouse.
  - A gull put on the wheelhouse at the start of a "go" window is not read within 4 s.
  - The prompt gives way once the tin is delivered.
- **File 4:**
  - Over 100 s the prompt follows `officeClear`, and "go" shows for more than 300 steps.
  - Whenever "go" shows, Golubev is at step 2 and nobody watches the wheel.
  - Others' eyes on the wheel while "go" shows: 8 steps in 6,000. These are single frames as a crew member's routine step changes; the test allows fewer than 30.
  - The prompt gives way once the wheel is delivered.

Other test runs:

- With planprompt, m3 and m4: 54 passed.
- `openings.test.ts`: 8 passed, and the reading waiting stays under 12 s. The prompt is a toast, so it adds nothing to the radio.
- story, perchtoast, m3pilot and m4pilot: 30 passed.

## 2. File 3's first view (U-16, D31): not done

I searched every 1 m cell from e −400 to −262 and n 320 to 450, using the scratch tools `nest3.ts` and `eyes3.ts`. I was
looking for a place that is:

- flat to within 0.6 m over a 0.25 m reach;
- drawn and baked;
- in sight of File 3's tower, which `m3.test` needs and from which the pilot's opening tag is made;
- out of the glass;
- looking down on the mud.

Only the netted station roof met all of these, and that roof is not available.

For comparison, today's nest at (−330, 302.6), h 16.3, is flat and never in the glass, but sees only 21 % of the Float's mud grid.

The best candidates, for the owner:

- **(a) West side: the quay-side house's east slope at (−362, 371), h 13.6.**
  - It sees 48 % of the mud.
  - The glass never sees it, and the tower is in sight.
  - It is about 24 m from the mud's edge.
  - The catch: 35° slates. It would need a small level place drawn there (a leads, a dormer's flat, or a parapet gutter) and a bake.
  - The ridge at (−362.75, 371), h 14.2, is level but is in the glass for 23 s of every 115 s sweep.
- **(b) South side: the terrace chimney stack at (−310.25, 347.4), h 19.3.**
  - The stack is about 1.6 × 1.0 m, with pots to 19.8.
  - It sees 67 % of the mud, the tower is in sight, and the glass sees it for about 0.8 s per sweep.
  - The catch: pot counts and aerials differ between the presets (Roofscape low has 1 to 2 pots, and aerials only on high), so a nest there would clash with what is drawn on one preset.
  - A view I found from it: toward (−312, 395), distance 2.5, up 1, side 0.5, pitch 18, fov 50.

**Recommendation:** (a), with a lead flat drawn on the east slope (about 2 × 1.5 m) and baked. Then move the nest and
fly the File 3 pilots again. That is a scenery change and a bake, so it is the lead's call.

## 3. The survey's castle station, and the Duke

**Castle station** (`src/gull/game/survey.ts`, commit 0bbf6b9):

- `dartmouth-castle` moves from the Old Battery (542, −688) to the gun tower's leads at (531, −635).
- That is the middle of the square tower's roof: h 15.4, inside the 17.1 m parapet.
- It is 5+ m from the stair turret's flagstaff post at about (531.6, −641).
- The chase camera is clear on 5 of 8 headings.
- `m6.ts` and `m6route.ts` are untouched; File 6 keeps the battery.

**PS Duke of Devonshire** (commit 8890382):

- **Funnel:** 8.6 m to 11 m over the water, raked 1.1 m aft, painted buff (0xc49a55) with a black top 1.1 m deep, two iron bands, and a steam pipe aft.
- **Paddle boxes:** radius 3.7 on a hub at 0.5, so the top is 4.2 m. That is 2.6 m over the deck (it was 2.0 m, under the saloon roof). Each has a black rim, 11 radial vent rods and a boss.
- **Bridge:** raised onto the box tops.
- **Already there:** the sponsons and the forward mast with its yard and stays (agent landmarks2's detail). I kept them.
- **Solids changed:** they come from one function, `steamerSolids` (`src/gull/game/m5.ts`), used by both `m5.ts` and `free.ts`:
  - the hull, unchanged;
  - each paddle box as two steps under its arc (0.2 to 2.6 m, then 2.6 to 4.2 m);
  - the saloon, unchanged;
  - the funnel as two cylinders up its rake.
- **File 5's perch:** the congregation's spot on her (`steamerSpot`) is raised to the new box tops (hub + r + 0.25).
- **Not done:** the mast is still not solid (it never was; a mission prop has no posts). Noted under "left".

**Verified:**

- `survey.test.ts`: 41 passed. Every station is standable, and 4 of 8 camera headings are clear.
- m5, survey, camera and m5pilot: 100 passed.
- **Pictures** (scratch, 640×360, before and after):
  - Before: the funnel was cream and shorter.
  - After: the funnel is buff and taller, and the boxes show over the saloon.
  - The first picture run's object views (`S.at`) did not move the camera. I re-shot them with a fixed camera (`S.cam`).

**Pictures** (960×540, both presets) in `docs/screenshots/ends/`:

- `{high,default}_duke_{astern,abeam,ahead,abeam_w}_100`
- `{high,default}_duke_quarter_35`: the clearest view. At 100 m from astern she is small in the frame.
- `{high,default}_castle_station`

## 4. People on Kingswear's platform (O-1)

**What changed** (commit 3e9ac09):

- `src/render/period/platformFolk.ts` (new) places 11 people on the island platform, using the same frame as its seats and barrows. That frame is `kingswearPlatform`, factored out of `buildKingswearRailway` in `src/render/landmarks67/kingswear.ts`.
- Who they are:
  - a ticket collector by the gate, in uniform;
  - a porter, in uniform;
  - two sitting on a seat;
  - a couple, the man with a case;
  - one more sitter;
  - a mother with a child carrying a bucket;
  - a garrison soldier with a case;
  - a man standing.
- That is three seated places (two on one seat, one on another) — the commit message says "four", which is wrong. They sit on the platform's own seats, which are drawing only, so no bench is added or moved.
- They are appended last to the street's standing people (`StreetLife`, `src/render/population.ts`, option `railway`), on their own stream (seed + 1864). No other draw shifts.
- They are the same on both presets, solid as movers, and answer the gull like anyone else.

**Verified:** `tests/gull/platformFolk.test.ts` (new, 4 tests) checks:

- **Count and presets:** 11 people, and the same 11 on both presets.
- **Feet:** on the platform as drawn. 7 of the 11 are under the shed's roof, where `footAt` is the roof, so the test skips those.
- **Uniforms and props:** two in uniform, and a case.
- **Clearances:**
  - The nearest running road's centre line is 2.68 m away (the rule is 2.5).
  - Everyone is at least 0.6 m inside platform 1's face.
  - Nobody is near the gates.
- **Trains:** a 75-minute timetable round against every vehicle's rectangle, 1,083,830 looks; the closest is 1.23 m clear.
- **File 5:** all 11 are about, and none is inside File 5's ground.

Other test runs:

- peopleTown, townsfolk, trains, trainsPilot, kingswear3, people, occasion and feet: 62 passed.
- landmarks67 and garrisonPosts: 8 passed.

**No bake:** the people are movers, and people are `notSolid` to the bake. No bench, seat or solid scenery moved.

**Pictures** in `docs/screenshots/ends/`, on both presets:

- `{high,default}_platform_1`: under the shed. A uniformed man stands in the middle distance.
- `{high,default}_platform_1_north`: the open platform, with a man standing by a lamp.
- `{high,default}_platform_river`: the station front from the slip. The people are too small to make out at that range.

The people are spread over 106 m of platform, so any one frame shows only one or two.

To confirm the rest are there, I asked the browser for the people driver's folk near the platform (`__gull.game`). All 11 are active at their planned spots: (30.0, 74.8, 5.48) to (136.1, 145.2, 5.35). An air view at 640×360 shows them as figures along the platform.

## 5. Footpath walkers on the drawn strip (U-14's leftover)

**The cause:**

- A footpath's strip is drawn as straight quads between the network's samples, 3 m apart in town and 6 m in the country.
- Walkers kept to the map's polyline instead. Round a bend, or up a spike the samples step over, they walked off the strip. At (273, −731) the line runs 2.3 m off the strip to a vertex at (272.0, −729.6).
- Their feet came from the nearest sample's profile, not the chord the strip is drawn on.
- At the hairpin at (−348, −351) the strip itself stands up to 1.36 m over the carved ground (strip 93.19, ground 91.83). That is because `carve()` lowers the 4 m ground grid to the lowest nearby sample of a 30° path.
- So "1.3 m up" was a walker on a strip that floats. That is a roads-and-ground problem, and I left it alone (see "left").

**What changed** (commit 39563b6):

- `RoadNetwork.pathLane(e, n, reach)` (`src/render/roads.ts`) returns the nearest point inside a path's walk lane, which is the strip less 0.25 m each side. Its height is the top of what is drawn there: the strip, or a road or another strip over it.
- `RoadNetwork.pathTop(e, n)` returns the top of the highest path strip drawn over a point.
- `StreetLife.walkAt` puts a walker on a footpath (class f or w) onto `pathLaneAt`, looking up to 6 m away (`PATH_SNAP_M`).
- `walkerFeet` stands such a walker on the lane's top. The existing rules for never above what is drawn and never in the ground still apply after it.
- `DartScene.drawnFootAt`, and the tests' copy `drawnFootInput`, now include `pathTop`.
- New option `pathLaneAt` is passed in `src/render/dart.ts` and in `feetInput` (`tests/fabric/realData.ts`).
- Nothing solid changed: walkers are movers and the bake leaves people out, so no bake.

**Verified:**

- **New tests in `peopleTown.test.ts`** walk every footpath within 60 m of each place, end to end, both ways, and on both sides of the line, as the game walks them.
  - At (−348, −351): 2 paths and 27,140 steps. Off the strip at most 0.00 m (it was 0.73 m). Feet −0.08 to +0.10 m on what is drawn (low before: −0.76).
  - At (273, −731): 6 paths and 45,476 steps. Off the strip at most 0.00 m (it was 2.30 m). Feet −0.08 to 0.00 m (low before: −0.69).
  - None of the steps was in the ground.
- **The old three-minute test** on both presets: 3,612 looks each, 0 in the air, 0 in the ground. The whole file: 6 passed.
- **A scratch run across the whole country** (400 s of the game's own `Townsfolk`, 84,472 looks at footpath walkers outside the fine grids):
  - Off the strip: 3,728 looks before (583 by more than 0.5 m), 0 after.
  - More than 0.15 m over what is drawn: 69 looks.
  - More than 0.1 m under it: 166 looks.
  - Those remaining cases are ease-in steps at 1 to 2 m drops, such as a path's end at (−303, −94). They last a fraction of a second.
- **`tankPatrol.test.ts`:**

  | When | Total | Each half-hour test | Load |
  | --- | --- | --- | --- |
  | Before | 313.6 s | not timed separately | about 4.3 |
  | After | 358.8 s | 128.8 s and 129.5 s | about 3 |

  - Each half-hour test's limit is 300 s, so they stay well inside it.
  - The added cost is about one network lookup per feet reading.

## Changes outside the brief's files

All are marked `Gull Britannia: (ends)`.

- `src/render/roads.ts`: `pathLane` and `pathTop`, both new.
- `src/render/population.ts`:
  - the `railway` option (platform people);
  - the `pathLaneAt` option;
  - `walkAt` and `walkerFeet`.
- `src/render/dart.ts`: passes `railway` and `pathLaneAt` to the street; `drawnFootAt` counts `pathTop`.
- `src/render/landmarks67/kingswear.ts`: `kingswearPlatform` factored out. No drawing changed.
- `tests/gull/sceneryPlans.ts` and `tests/fabric/realData.ts`: pass the same inputs as the game.

## Checks before hand-back

Run after the last code commit (39563b6), each to its own log:

| Check | Exit | Result |
| --- | --- | --- |
| `npm run typecheck` | 0 | clean |
| `npm run lint` | 0 | clean |
| `npm test` | 0 | 142 files and 1,245 tests passed, in 855 s |
| `npm run build` | 0 | built |

`origin/main` (90376d0) was already contained in this branch, so the merge had nothing to do.

I did not run the e2e suites; CI runs them on push.

## Left, and for the owner

- **File 3's nest** (section 2): pick (a) or (b). Either needs a small drawn level place and a bake.
- **The Duke's mast** is not solid. A gull can fly through it.
- **Floating footpath strips:** on steep country paths the strip floats over the carved ground, by up to 1.36 m at the hairpin at (−348, −351). The fix is in `RoadNetwork.carve` (lower the ground only to the nearest sample's height, not the lowest within reach). It changes the ground, so it needs a bake and the scripted flights flown again. That is for the roads or ground owner.
- **`CLAUDE.md`'s "Still open: walkers on country footpaths…"** can now say they stand on the strip as drawn.
