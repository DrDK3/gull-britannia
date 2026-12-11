# Agent garrison: tanks in the streets, the stations and the submarine defended (O-6)

Branch `agent/garrison`. The owner's words (10 December): "I need to see occassional Russian tanks patrolling the
streets. I also need to see the station and submarine to be well defended." Taken to mean both stations (Dartmouth's,
on the Embankment, and Kingswear's) and S-197 at her berth at Sandquay.

## 1. What changed

### The tank (Tank 217)

- `src/gull/game/tankPatrol.ts` (new): `TankPatrol`, a `MoverDriver` named `'garrison'` on the movers' home. One tank,
  solid, a platform (the gull may ride turret, gun and engine deck), never firing, gun fixed. Its round is built once
  from the street's plan: down the A379 from (-494, 731), College Way, the back streets of 6 m and more, the foot of
  Duke Street, home by the Embankment; about 2,040 m and 13 to 15 minutes with its stops, then away 4 to 7 minutes
  (`AWAY_S`, seeded). So it is out about two-thirds of the time.
- In a file whose own ground the full round would cross (m2, m3, m5, m6) it drives a short round (`SHORT_TURNS`: College
  Way and the North Embankment, over 1,200 m), so it is seen in every file; m1, m4 and free flight get the full round.
  `reset(missionGround(id, m))` in `game.ts` chooses.
- Everything gives way to it: road traffic (`keepOut`, `tankHeading` in `roadTraffic.ts`), walkers (`townsfolk.ts`). It
  waits for anyone already in its way, the gull on its feet included (the commander's whistle). Held 10 s by a car or a
  walker that cannot go on, it backs 3 m at 0.7 m/s if nothing is behind it (`HELD_PATIENCE_S`, `BACK_M`).
- `src/gull/game/garrisonPlay.ts`: what the mission does with its events: Mother's line once a file ("Tank, medium,
  one, with L-plates. ..."), the whistle, the commander's shoo of a rider after 2.5 s and his written report after each
  shoo, a splat on it as an incident with a form number.
- Sound: its own engine and track bed in the soundscape, heard from 60 m.
- Shape: `moverShapes.json` `vehicles.tank`, measured from the drawn model (`tools/movers-shapes.ts`).

### The defended places (set-dressing, both presets alike)

`GARRISON_POSTS` in `src/render/dressing/plan.ts`, drawn by `src/render/dressing/build.ts`:

| Place | First sitting | Second sitting |
| --- | --- | --- |
| Dartmouth station (North Embankment) | sandbagged post, knife rests, bilingual notice, tea urn, men | watchtower (-267, 437), 9 m flagstaff, pole barrier, 9 m of wire along the river's edge |
| Sandquay, the road into S-197's yard | sandbagged post, knife rests, sentry box, notice, urn | watchtower (-350, 1181), flagstaff, wire; afloat: a boom of red and white floats (64 m) and a grey picket boat off the berth |
| Kingswear station forecourt | sandbagged post, knife rests, notice | watchtower (57, 42) behind the Steam Packet, flagstaff |

- The watchtower: four legs, braces, a platform at 4.2 m, a hut in the garrison's red and white slats under a red
  pyramid roof at 6.5 m, all solid (`dressing-solid`, baked). The ladder, the searchlight and the flag are drawing only.
  Its flagstaff and each 9 m staff are posts: `piecePosts` (build.ts) feeds `gatherPosts` (heightCapture.ts) through
  `DartScene.dressingPieces`.
- The boom and the picket boat are `FIXED_AFLOAT_1967` lying vessels (`src/gull/view/river1967.ts`, models in
  `src/render/afloat/lying1967.ts`): solid through `sceneryLists` at the next bake. Held clear of S-197's track and of
  File 4's ground by `tests/gull/garrisonPosts.test.ts`.
- The railway's envelope and Britannia Crossing: every piece is kept 2.5 m + 2 m from Kingswear's running line and off
  `KEEP_CLEAR` (the test). The tank's round goes no further north than n = 931 m, nowhere near the crossing.
- New Russian: `ОХРАНЯЕМЫЙ ОБЪЕКТ` (guarded site) in `RUSSIAN`.

### Handoffs (outside my ground, marked `// handoff: (garrison)`)

- `src/gull/game/roadTraffic.ts`: a junction claim held by a car stopped and waiting for this one is ignored; a claim on a
  junction not yet reached, held while stopped, is given up after 3 s (`CLAIM_HOLD_S`). Without these, cars round the
  tank waited for each other for ever.
- `src/gull/game/townsfolk.ts`: a walker pinned with no way back squeezes by after 4 s (`PINNED_S`).
- `src/gull/view/heightCapture.ts`: `gatherPosts` reads the dressing's pieces' posts.
- `src/render/dart.ts`: `dressingPieces` getter (`// Gull Britannia:`).
- `src/gull/game/movers.ts`, `mission.ts`, `story/common.ts`, `soundscape.ts`, `game.ts`: the tank's events, play,
  line, sound bed and wiring, beside the trains' and the jets'.

## 2. Interfaces for others

- `world.movers.driver<TankPatrol>('garrison')`: `tank` (the `Mover`), `s` (m along the round), `held`, `roundName`,
  `keepOut(e, n, pad)`, `reset(ground)`, `setOut()`.
- `GarrisonEvent` (`movers.ts`): `'seen' | 'shoo' | 'report' | 'whistle'`.
- Places to keep off (afloat2 and anyone at Sandquay): the boom from (-192, 1176) heading 170°, 64 m; the picket boat at
  (-186.5, 1213); the yard's tower, staff, wire and post between (-352, 1170) and (-330, 1191).

## 3. Verified

See section 5 (numbers filled in as they come).

## 4. Left, and for the owner

- The searchlight is static: it neither sweeps nor lights in the dark files.
- The tank appears and goes at (-494, 731) on the main road, in view if the gull is there.
- The tests' street (1,775 segments) is not the game's (1,743): the tank's round is the same to about 2 m because it
  starts where both have roads, but other drivers' tests do not drive the game's street.
- Questions: should the boom and the picket boat stand when S-197 is not at her berth (free flight)? They stand always
  now; I recommend keeping them (the berth is guarded whether or not she is in). Is "occasional" right at two-thirds of
  the time out? I recommend it: less and a stranger may never see it.

## 5. Measurements

(pending)
