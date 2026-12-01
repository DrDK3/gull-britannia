# Flight and physics (agent/flight-2)

Taken over from `agent/flight`, which had a flight lab (kept, `tests/gull/flightlab.ts` and `flightmetrics.ts`) and
an unfinished wind field (kept and finished, `src/gull/game/flight/wind.ts`; its duplicate real-town loader
`tests/gull/flighttown.ts` was dropped for the existing `realtown.ts`).

**Steps done: 1, 2, 3 and 4.** Each was committed, tested and pushed in order.

## Before and after

`npx tsx tests/gull/flightmetrics.ts` prints the table. Every number is flown with the player's controls only.

| Feel metric | Before | After |
| --- | --- | --- |
| Best glide ratio (view pitch, airspeed) | 55.9:1 (−1°, 7.1 m/s) | 11.4:1 (−5°, 10.5 m/s) |
| Slowest sink | 0.13 m/s | 0.72 m/s at 7.2 m/s |
| Hands off, view level: speed, sink, ratio | 6.9 m/s, 0.18 m/s, 38:1 | 7.2 m/s, 0.72 m/s, 10:1 |
| Stall (pulled up hard, no wingbeat): lowest speed, fastest descent | 1.6, 6.2 m/s | 0.0, 5.7 m/s |
| Stall: recovered, time from levelling the view, height lost | **no** (lab criterion), 12.7 m | yes, 0.77 s, 9.4 m |
| 180° turn at 13 m/s with W (look / sweep / bank key): time, radius, bank | 3.72 / 2.28 / 2.07 s, 8–10 m, **no bank** | 2.35 / 2.43 / 2.17 s, 11 m, 65° |
| 180° turn gliding from 8 / 13 / 20 / 28 m/s: radius | 2.1 / 4.7 / 7.9 / 10.4 m | 4.3 / 6.5 / 12.3 / 17.5 m |
| 180° turn gliding from 28 m/s: end speed (cost of the turn) | 19.1 m/s | 25.4 m/s |
| Fastest path turn after a 90° flick at 3 / 13 m/s (twitch) | 7.54 / 3.28 rad/s | 1.60 / 1.71 rad/s |
| Swoop: 45° dive 2 s, zoom 40°: lost, regained, recovery, top speed | 46.5, 28.3 m, 61%, 32 m/s | 29.2, 21.4 m, **73%**, 25.9 m/s |
| Swoop: 60° dive 3 s, zoom 50° (hits the speed cap) | 33% | 49% |
| Flap for speed, level: top speed | 17.6 m/s | 18.3 m/s |
| Climb: flap for height, view level; flap for speed, view 20° up | 4.2, 6.4 m/s | 4.1, 5.9 m/s |
| Climb from a near-standstill with W and Space, +18 m | (not measured) | 3.4–3.7 s |
| Brake from 15 to 4.5 m/s: time, distance; sink held; with flap | 1.02 s, 9.7 m; 2.2; climbs 1.5 m/s | 1.12 s, 10.4 m; 2.2; climbs 1.5 m/s |
| Take-off, still air: height after 1 s, 2 s | 3.8, 6.2 m | 3.2, 5.9 m |
| Take-off in 8 m/s: into wind / downwind, height after 2 s | 6.2 / 6.2 m | 5.6 / 5.5 m (ground track differs) |
| 0.5 m wall at 32 m/s, 0° / 60° / 80° off square | tumble / tumble / slid, none through | tumble / tumble / slid, none through |
| Kiting, 20 kn headwind over a 25° ridge: worst drift over 5 s | (no wind) | 0.00 m, 9 m above the slope, silent |
| Ridge lift, gliding head to wind 10 m over the windward slope | (no wind) | +17.7 m in 6 s |
| Lee of the ridge: sink rate | (no wind) | 2.1 m/s (still air 0.72) |
| A drop from 12 m in Mission 1's breeze (9 kn from 235°): drift | (no wind) | 1.07 m downwind |
| Marker against the splat, Mission 1's breeze | (no wind) | 0.15 m |

(The lab's own wall test used a wall that ended within its 6 s; it was lengthened. Before, the 80° row read
−0.99 m because the old model scraped to a near stop along the face.)

## What changed, by step

### 1. Air that exists

- `World.setWind(spec)`, `World.wind(e, n, h, ahead?)`, `World.tick(dt)`, `World.windSpec`. A world with no wind set
  has still air, so every existing test world is unchanged.
- `flight/wind.ts`: `WindField`, `windOf(conditions, seed, gust)`, `KNOT`. The day's wind at 10 m, a power-law profile
  (slower near the surface), the lee of anything taller upwind (out to about 7 times its height), a wall's windward
  block, and lift and sink from the slope of the surface at four scales (3, 9, 27, 81 m: a wall matters within a few
  metres, a hillside for a hundred). Gusts: seeded value noise drifting downwind, ±12% and a few degrees of veer by
  default. About 3 µs a call.
- The gull flies in the air mass: ground velocity = its air velocity + the wind. When the wind about it changes (a
  gust, the lee of a roof) its ground velocity carries on and its airspeed takes the change (inertia).
- Kiting (finished in step 2's model): braking head to wind with a headwind of `kiteWind` (5 m/s) or more, the gull
  flies at the headwind's speed and hangs; it holds its height by spilling lift, and moves up or down gently with the
  view's pitch (up to 2 m/s). Silent.
- Drops (`flight/drop.ts`): `dropStep(world, p, v, dt, ahead)` with `POOP_GRAVITY` and `DROP_WIND_PUSH` (0.3/s). The
  wind pushes a drop along; still-air ballistics are exactly as before (relative-air drag was tried and broke the
  Wing's tuned box). The mission moves drops and the gull predicts them with the same function.
- Missions set their wind from their conditions: Mission 1 and free flight 9 kn from 235°, Mission 2 7 kn from 250°.

### 2. Energy and weight

`flight/aero.ts` is a drag polar built from the best glide ratio and the speed it is flown at, plus the gull folding
its wings back at speed (which is why a dive's speed comes back as height). Lift is limited by `(V / stallSpeed)²` and
`maxLoad` (3 g).

- The view says where to go. The gull banks towards the view's heading (bank builds and unwinds at `rollRate`) and
  uses its lift to bring its path to the view's pitch. Mouse look and the bank keys both turn the view, so both give
  the same coordinated, banked turn. Turn radius grows with speed; a hard turn costs speed (induced drag).
- It will not stall itself: flapping, it climbs no steeper than its power allows at best glide speed; with the view
  near level and no wingbeat it noses down to its slowest-sink speed. Pulling the view well up without a wingbeat
  zooms and stalls; the nose drops and it recovers (always), losing about 9 m.
- W is thrust; Space is most of a flap's thrust plus lift (a climb with the view level); both at once is the steepest
  climb. Too slow to fly on the wing, Space flutters the gull up bodily (off a quay, up a wall face).
- No twitch at low speed: the path turns no faster than `maxTurnRate`, and a slow gull pivots at `pivotRate`.

### 3. Landings you can trust

- Landing needs no perch marker: anything flat it meets at 11 m/s or less (17 on water) is a landing. The landing
  assist ({land}) glides onto a perch in view if there is one, and otherwise onto any flat spot with room to stand
  that the view rests on within 18 m (`Gull.landingSpot(world)`).
- The flare: braking with flying speed, the gull rises a little as it stops (`FLARE_CLIMB` 1.2 m/s), so braking just
  short of a ledge puts it on the ledge rather than into the face.
- Too fast to settle but not a crash (into the floor at 4–9 m/s): a hop and a flutter (`events.hop`), then down. A
  skim when shallow; a tumble only when hard (9 m/s into a floor or a wall). A glancing wall contact slides on along
  the face with 98.5% of the speed along it each step. Flapping for height and not coming down, a floor contact is
  climbing over an edge, not a landing.
- No tunnelling: movement is sub-stepped at 0.2 m against a 0.3 m sphere; tested at 32 m/s into a 0.5 m wall at 0°,
  30°, 60° and 80°.

### 4. The long call

- New press action `call` (`{call}`, verb "give the long call", default key **Y**: X is used as the free key in
  `input.test.ts`, and Z and B in its table tests). `Gull.call()` starts it (not while tumbling, not again until done),
  `gull.calling` and `gull.callTimer` (1.3 s) show it, and the next step reports `events.call` and `events.longCall`.
  The mission already answers those with `longCall()` (the stealth engineer's flock and guards). {signal} still gives
  the call where the mission has no signal of its own.
- Section B: kiting (above) is in. Swoop, Drop-an-object, Loaf and the rest are not.

## For the view, sound, interface and stealth

All plain fields on `Gull` (`src/gull/game/gull.ts`), updated every step:

| Field | Meaning |
| --- | --- |
| `roll` | Bank (rad), **positive is the right wing down** (turning right). 0 off the wing; decays on landing. `GullModel.watch` already reads it. |
| `gamma` | Path climb angle through the air (rad). |
| `turnRate` | How fast the path is turning (rad/s, clockwise positive). |
| `load` | Lift in g (1 level; up to 3 in a hard turn or pull-out). |
| `noise` | 0 to 1: 0 gliding, kiting or standing; 1 flapping; up to 0.35 in a fast dive (wind in the feathers); 0.6 for half a second after a hop. `gullNoise()` reads it. |
| `airState` | `'glide' \| 'soar' \| 'flap' \| 'dive' \| 'stall' \| 'brake' \| 'flare' \| 'hover' \| 'kite' \| 'ground' \| 'water' \| 'tumble' \| 'landing'`. The model spreads the wings for names with brake, flare, hover or land, and tucks them for dive. Kite and soar want spread wings, still. |
| `kiting` | Hanging in a headwind on the brake. |
| `wind` | The air's velocity where the gull is (m/s, `{e, n, h}`), as of its last step aloft: for streaming feathers, a wind sock, a wind sound, a HUD arrow. |
| `calling`, `callTimer` | The long call is under way, and for how long yet (s). |
| `events.hop`, `events.call`, `events.longCall` | New, optional on `GullEvents` (`game.ts` builds the old shape and still type-checks). Hop wants a scuffle, not a bonk. |
| `modeName()` | Adds `KITING` and `SOARING`. |

On the world: `world.wind(e, n, h)` and `world.windSpec` for weather effects and the water. `Mission.dropPrediction()`
already includes the drift.

New `GullProfile` fields (all defaulted in `STANDARD_PROFILE`; Mission 2's Bomber lead sets none of them and flies
heavier through `turnRate`, which now also scales its steepest bank and roll rate: 52° and 3.25 rad/s): `glideRatio` 11.5, `bestGlideSpeed` 9.5,
`diveDragFactor` 0.35, `maxLoad` 3, `maxBank` 1.13 (65°), `rollRate` 4, `maxTurnRate` 2.4, `pivotRate` 1.6,
`brakeSink` 2.2, `kiteWind` 5. `stallSpeed` is now 6.2 (was 7: a 7.2 m/s slowest-sink glide needs it lower). `drag`
and `diveDrag` are kept for compatibility and unused.

**To turn the air up in a mission:** `world.setWind({ speed, fromDeg, gust, seed })` in its constructor, or
`windOf(conditions, seed, gust)` with stronger conditions. 15–20 kn makes ridge lift and kiting easy over the
Kingswear hillside and the roofs; at Mission 1's 9 kn the effects are gentle (lift of 1–2 m/s on the windward faces
near the cove, about 1 m of drift on a drop).

## Edits outside my files (all marked `// handoff: flight`)

- `src/gull/game/mission.ts`: `world.tick(dt)` at the start of `step`; `stepPoops` uses `dropStep`; `press('call')`
  calls `gull.call()`.
- `src/gull/game/m1.ts`, `m2.ts`, `free.ts`: one line each in the constructor setting the day's wind.
- `src/gull/game/actions.ts`: one new action, `call`.

How tests fly (no assertion changed anywhere):

- `tests/gull/pilot.ts`: in the air the pilot heads into a crosswind (it reads `gull.wind`, as a player reads drift);
  `flyTo` keeps clear of roofs on the line ahead (`Pilot.clearance`).
- `tests/gull/m1pilot.ts`: `cruiseTo` keeps clear of roofs ahead; `climbOut` bears off from a wall right ahead; the tea
  run steers the drop marker (not the gull) onto the mug's line and climbs away after the release.
- `tests/gull/m2pilot.test.ts`: the run lines up from 40 m further back and steers the marker onto the file.
- `tests/gull/stealth.test.ts`: the scripted `bomb()` aims off for the wind (`dropStep`).
- `tests/gull/coach.test.ts`: "comes down during a lesson" brakes to settle on the roof instead of letting go (a hands-
  off glide now goes on, and in the breeze off the roof).
- `tests/e2e/missions.e2e.cjs`: the bombing run steers the marker onto the line and heads into the crosswind;
  deliveries close to within 2 m.

## How it was verified

- `npm run typecheck`, `npm run lint`, `npm test`: 162 tests pass (134 before; 20 new in `flightfeel.test.ts` and 8 in
  `flightwind.test.ts`), about 13 s. Every pilot test (M1 unseen, tea and Compromised runs on the stand-in
  and the baked town; M2 strike with and against the march, higher, lower and on outer files; the coach's lessons;
  stealth) passes **with the missions' wind on**.
- The browser suite's autopilot (`missions.e2e.cjs`'s `suite()`) was run in Node against the baked town with the real
  missions: every check passes except three that read `world.groundAt`, which the Node stand-in cannot supply (they
  fail the same way on the old code). The browser suites themselves were left to CI (see below).
- CI on the branch, merged with main at `19eef72` (the story merge came in cleanly; 176 unit tests pass): type check,
  lint, tests, build, and the browser suites **missions, onboarding, gate and layout pass**. The **a11y** job printed
  every check as PASS, "no page errors" included, and was then cancelled by the job's 30-minute limit 20 s later, in
  teardown (each axe scan takes about 2.5 minutes there; main's own a11y job took 27.5 minutes on the same morning).
  That limit wants raising, or the scans splitting; it is not a flight failure.
- No screenshots: nothing in the view was changed. The bank (`roll`) is new to the picture, as are kiting and the
  hop; they should be looked at in the browser.

## Tuning notes

- The swoop's 73% is the band edge's margin (test: ≥ 70%). More comes from less parasitic drag at speed
  (`sweep` in `aero.ts`), not from the dive itself.
- The M1 unseen pilot on the baked town takes 7 s to climb out (3.9 s before): it turns round after the snatch and
  meets the Custom House's east wall, and flutters up it. It still scores Ghost, but the sentry's suspicion reached
  about 80 on that run (0 before). If stealth testing finds the take-off from the table too loud, raise
  `FLAP_BOTH_THRUST` or the wall flutter rather than the general climb.
- The take-off is a little lower than before (3.2 m after 1 s, was 3.8).
- Mission 1's breeze makes a hands-off glide drift; the onboarding lessons are flown with keys and still pass in the
  unit tests, but a first-time player gliding off the nest will drift north-east.

## What is left

- Swoop as a verb (knocking caps), Drop-an-object, Loaf, Hitch, from section B.
- Kiting has no prompt or coach lesson yet, and the HUD has no wind indicator (`gull.wind` is there for it).
- The landing assist's unmarked spots are found by one ray along the view; a cone search would be kinder.
- Camera: the chase camera does not yet lean with `roll` or steady itself while kiting.
- Wind is uniform in its gust pattern across the town; the river's open fetch and the funnel up the Dart are not
  modelled (the lee and lift are).

## For the owner to decide

- The default key for the long call (Y). G already gives it where a mission has no signal; a single call key for
  both may be clearer.
- How strong the wind should be in later missions; Mission 1's 9 kn is kept gentle.
