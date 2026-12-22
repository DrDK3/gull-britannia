# The batteries wake (O-79): agent launchers

The owner, 22 December 2026: "I want SAM modules to come to life as the gull passes - with random test firing". Brief
`reports/agents/briefs/launchers.md`. Branch `agent/launchers`, from 3b95f5a, with `origin/main` (55f2fab) merged in.
**The lead must bake**: the `battery` list loses every launcher's missiles (365 things to 284, no cell changes).

## What changed

- **`src/gull/game/samPractice.ts`**. Every launcher of a site is now laid by the driver: a `SamLay` each (traverse,
  elevation, stops, its rails as movers, its own start, lag and stow order). The practice launcher is the site's
  `practice` lay; the old fields (`traverse`, `rails`, `rest`...) read and write it. A site is `asleep`, `waking`,
  `awake` or `resting` (`SamRun.wake`):
  - **Waking.** The mission sets `r.seen` while the radar holds a flying gull within `WAKE_M` (park 330 m, hill
    420 m); held `WAKE_NOTICE_S` (0.5 s) the site is awake. It barks the klaxon only when it has slept
    `KLAXON_GAP_S` (30 s) or more.
  - **Awake.** Every launcher comes round at the practice launcher's rates after its own delay (`WAKE_DELAY_S`,
    0.15 to 1.4 s, in a shuffled order) and lays on where the gull was its own lag ago (`WAKE_LAG_S`, 0.3 to 0.9 s),
    inside its stops. The guidance radar's aerial (`r.aerial`) follows the gull by bearing and nod (1.1 and
    0.7 rad/s).
  - **Resting and asleep.** Lost for `SLEEP_AFTER_S` (5 s), the site rests. The launchers go home one by one
    (`STOW_EVERY_S`), each snapped exactly to its rest pose on arrival, and the site sleeps when all are home.
  - **A practice by waking.** On a klaxon waking a draw on the site's own stream (`wakeRng`) may begin a practice
    (`WAKE_FIRE`: free 0.5; Files 1, 3 and 4 0.25). Never within `WAKE_GAP_S` (75 s) of the site's last opening,
    never with the rail empty, never past the policy's `most`, never while another site's practice is open. It
    runs exactly as a scheduled practice (watch, siren, plate, `TRACK_S`, round), except that it fires at no echo:
    with no gull its watch lapses after `WAKE_WINDOW_S`. The schedule (`SAM_POLICY`) is unchanged and shares the
    count.
  - **Where a launcher may go.** A launcher with a free table (`SamLay.free`) never passes a fouled lay. It takes
    the short way round, else the long way, else lifts only, else turns level, else holds, and it lowers its goal
    to the highest free lift. A launcher with no table yet does not leave rest while `checked` is set. A launcher
    whose `waits` is set does not move.
- **`src/gull/game/samPlay.ts`** (`Mission.sam`):
  - `watch()` sets `d.following` (the file is in `WAKE_FILES` and running) and the radar's `r.seen`. It works out
    each launcher's free lays on the world as the gull comes within `WAKE_M` + 200 m (`freeTable`, `layClear`:
    72 bearings by 6° of lift, six lines a rail along the missile and the beam, four bearings a step, about 2 ms a
    bearing). It sets each lay's `waits` for a gull on its feet inside that launcher's revetment and not riding its
    rails.
  - `follow()` plays the traverse whine. `onEvent` handles 'wake': the klaxon, and Mother's `sam.follow` once a
    file when the waking is no practice.
- **`src/gull/game/battery.ts`**: no launcher's missiles are in `pieceSolids` any more (every one is the driver's
  mover). The SM-63 lifts to 48° at most (`LauncherSpec.lift`): past 48° its tail met the outriggers and the turf.
  `siteLaunchers(s)` is new.
- **`src/render/battery/index.ts`**: `buildLaunchers` draws every launcher's turning parts as four instanced meshes
  a site (`battery-cheeks`, `-beams`, `-rams`, `-missiles`), plus the practice round's banded mesh. The guidance
  radar's aerials are their own mesh, laid by `aim(bearing, nod)`. The park's P-15 head turns with the hill's P-12
  (`k.spin`). A red lamp in a cage stands on each control cabin's roof (`PracticeDrawn.lamp`).
  `practiceLaunchers()` and `DartScene.practiceLaunchers` keep their names, and `dart.ts` is unchanged.
- **`src/gull/view/samView.ts`** lays every launcher between steps, lays the aerial, and lights the lamps: one
  `glowPoints` (from `jetsView.ts`) for both sites, drawn 0.3 m out of the glass towards the eye. The lamps swell
  and fade over 2.4 s, and are steady under reduced motion.
- **`src/gull/game/story/common.ts`**: `sam.follow` (Mother, colour, 134 characters).
- **Tests.**
  - `tests/gull/samWake.test.ts` is new (13 tests).
  - `samPractice.test.ts` checks the bake's list holds no launcher's missiles and every rail is a mover.
  - `battery.test.ts` lands on driver movers.
- **Docs and tools.** `docs/1967/sam.md` gains "The battery stands to", all of it assumed. `reports/backlog.md`
  gains D154 to D156 and an updated O-79. The pictures' scripts are in `tools/launchers/`.

## Interface

- **A site's state:**
  - `driver.run(id).wake` is one of `'asleep' | 'waking' | 'awake' | 'resting'`. `.state` is the practice's, as
    before.
  - `.aerial.{bearing, nod}` is in radians, compass.
  - `.moving` is true when any launcher turned this step.
  - Events (`SamEvent.what`) are `'wake'` (with `klaxon`, `byWake`), `'stand'` and `'sleep'`. `'window'`, `'track'`
    and `'fire'` carry `byWake`.
- **A launcher's lay:** `run.lays[i]` holds `traverse`, `elevation`, `prevTraverse`, `prevElevation`, `rest`, `stops`
  and `rails` (movers `sam:<site>:launcher-<n>:rail-<k>`; the practice launcher's keep `sam:<site>:rail-<k>`).
- **How a hazard asks.** `m.sam.busy()` is unchanged: true only while a practice is tracking or its round is away. A
  site that is only following is not busy, and blocks no jets, helicopter or gun. `SamPlay.allowed()` is unchanged.

## How it was checked

- `npm run typecheck` 0. `npm run lint`: 0 errors in the committed tree (the probes it flagged are deleted).
- Unit tests, each to a log with its exit code read:

  | Test | Exit | Tests passed |
  | --- | --- | --- |
  | `samWake` | 0 | 13 |
  | `samPractice` | 0 | 20 |
  | `battery` | 0 | 7, with the trial bake; before it, 6 of 7 |
  | `solids` | 0 | 24 |
  | `jets` | 0 | 35 |
  | `helicopters` | 0 | 18 |
  | `tankGun` | 0 | 12 |
  | `story` | 0 | 15 |
  | `text` | 0 | 6 |
  | `medals` | 0 | 17 |

  - Before the trial bake, `battery`'s "lists every box and post ... for the bake" fails as it must: the baked list
    on disk has 365 things and the plan 284. It passes once the lead bakes.
  - `samWake`, `samPractice`, `story`, `text` and `medals` were run again after the merge: all passed.
- The pilots and strangers:

  | Test | Exit | Tests passed |
  | --- | --- | --- |
  | `jetsFiles` | 0 | 16 |
  | `m1pilot` | 0 | 6 |
  | `m3pilot` | 0 | 9 |
  | `m4pilot` | 0 | 6 |
  | `strangerFinishes1` | 0 | 1 |
  | `strangerFinishes34` | 0 | 2 |
  | `firststarts1` | 0 | 1 |
  | `firststarts2` | 0 | 2 |

  These suites lay their files without the 'sam' driver (as before this work), so they measure the shared code only.
- **File 4's twenty starts** (the review's seeds, the literal stranger, with the 'sam' driver added as the game seeds
  it): the park's battery woke on none of the twenty, and fired on none. Every start delivered the wheel between
  127 and 135 s, unspotted. The stranger's way never comes within 330 m of the park with the radar's line on it.
- **Free flight, ten minutes on 20 seeds**, with the tank, the jets and the helicopters. People and road traffic
  were left out for time.

  | | Practices in 10 min | By waking | Wakings | Marked |
  | --- | --- | --- | --- | --- |
  | Passing the park every two minutes (in to 120 m, out to 700 m) | 2.2 | 0.7 | 6 | about 1 |
  | Never near (a circle over Kingswear) | 1.75, all at echoes | 0 | 0 | 0 |

  The gap and the shared count are what hold it down: most wakings come within 75 s of a practice or with the rail
  empty. The loiterer is marked about once in ten minutes because it flies a fixed path and never takes a roof.
- **Free lays on the real town.** Every launcher's pose at rest is clear. More than 70 per cent of each table is free:
  the hill's 48° row is fouled behind most launchers, and the park's tables are all free. A gull flown round each
  site twice (at 30° and 10°) never had a launcher laid where its rails or beam met anything drawn, with more than
  80 per cent of the lays off rest.
- **A missile's nose at full lift.** It is checked on every bearing and rail, against the aircraft:

  | Site | Highest nose | Over its ground | Nearest point of the jets' line |
  | --- | --- | --- | --- |
  | Park | 8.6 m ODN | 5.6 m | 289 m (the jets pass at 44 m) |
  | Hill | 169.4 m ODN | 8.1 m | 1,138 m |

  Every helicopter station is more than 250 m from either site.

## Trial bake

The bake was build, `bake:collision`, `bake:diff`, then build again. `bake:diff`: "No cell changed." in every grid
(town, north, college, kingswear, castle, harbour, range, hill, creek). Then: `collision.json: the scenery's
"battery" changed since HEAD: shapes (22 of 21), things (361 of 284)`. Counted in the file, the list goes from 365
things and 25 shapes to 284 and 21. No other list changed. The bake was then undone (`git checkout -- public/geo`).

## Budget

`tools/budget.cjs`, the four capped views, 3b95f5a against this branch (before the merge). The cost is +2 draw calls
a pass where the park's near level is in view; the triangles are within 0.01 M. Every cap is far off.

| View | Performance before | Performance after | Balanced before | Balanced after | Caps (perf / bal) |
| --- | --- | --- | --- | --- | --- |
| s05_town_roofs_oblique | 396, 3.51 M | 396, 3.51 M | 901, 8.50 M | 901, 8.50 M | 435 / 1000 |
| s08_lower_ferry | 660, 4.06 M | 660, 4.06 M | 1283, 8.44 M | 1283, 8.44 M | 730 / 1370 |
| m1_opening | 559, 3.99 M | 561, 3.99 M | 1545, 11.22 M | 1549, 11.22 M | 595 / 1750 |
| m6_opening | 467, 3.90 M | 469, 3.91 M | 1817, 13.68 M | 1819, 13.68 M | 520 / 1990 |

In m1_opening, `dart-fixed/battery` goes from 7 calls and 8.8 k triangles to 9 and 9.1 k (performance), and from 19
and 27.1 k to 23 and 27.7 k (balanced: two of those are the shadow cascades).

## Pictures

`docs/screenshots/launchers/`, both presets (`p_` default, `h_` `?quality=high`), taken on the trial-baked build with
`tools/launchers/run.sh` (`mk.cjs` for the steps). At the park and on the hill:

| Picture | What it shows |
| --- | --- |
| `_a_rest` | At rest |
| `_b_east`, `_b_east_road` | Laid on a gull to the east, from the air and from the road at 1.8 m |
| `_c_north`, `_c_north_road` | Laid on a gull to the north, from the air and from the road |
| `_d_lamp` | The lamp |
| `_e_practice_round` | A practice by waking, its round away |
| `_f_back_at_rest` | Back at rest |

What I saw:
- Each launcher is laid on the gull at its own angle and lag. The aerials face the gull.
- From the road at the park, the revetments hide most of the launchers.
- The round is a small streak at that range, and the plate reads "Practice missile away · get behind a roof".
- On the first pass, the lamp's glow was hidden inside its glass. It is now drawn 0.3 m out of the glass and larger
  (2.4 m, never under 55 per cent): `_d_lamp` was taken again with that (the `l` and `hl` pieces).

## Sounds wanted (for agents foley and maestro)

The game uses existing names only.

- **The klaxon.** It is `sam_siren` at −9 dB and rate 2.2, twice 0.55 s apart. Its caption reads "Battery siren",
  which a player may take for a practice. Wanted: `sam_klaxon`, two short low barks, captioned "Battery klaxon: it is
  following you".
- **The launchers turning.** They use `tank_turret` (−4 dB, rate 1.15, at most every 1.6 s, within 450 m of the
  site), captioned "Tank turret turning", which is wrong at a battery. Wanted: `sam_traverse`, a hydraulic whine,
  captioned "Missile launchers turning".
- Optional: a relay's click as the lamp lights.

## What is left

- **The crew (item 5) is not built.** On waking the man with glasses would point and the clipboard man would write.
  The battery's crew are not `Townsfolk` people with their own natures but the street's standing crowd, and giving
  them a waking needs a hook from the driver into `townsfolk.ts`, which is not my ground.
- **No medal proposed.**
- **Not tested here:** a gull standing on a launcher's missile while the site wakes. The movers' platform rule
  carries it round by yaw (pitch is not carried); a gull standing in the revetment holds the launcher still
  (`waits`, tested).
- The pilots and strangers lay their files without the 'sam' driver, so they cannot see a battery at all. If the lead
  wants them to, `layFile` (`tests/gull/stranger.ts`) is the place.

## Decisions for the owner

D154 (how often a waking is a practice, and the gap), D155 (which files wake and which fire), D156 (only the
practice launcher fires): `reports/backlog.md`.
