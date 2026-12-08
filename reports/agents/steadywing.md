# steadywing: an easy default flight (review rank 4)

Branch `agent/steadywing`, from `lead/firstminute` at e9001ff. Review rank 4 said that flying was hard work for a stranger. It no longer is: by default the gull flies itself and the player steers. Today's model is kept as a setting.

## What changed, and why

**Steady flight** (`src/gull/game/gull.ts`) is a flight style on the gull: `gull.flight: 'steady' | 'natural'`, with `DEFAULT_FLIGHT = 'steady'`. It is kept on the Gull rather than in the profile, because File 4 and File 5 replace the profile with heavy ones. Natural flight is today's model, unchanged. Steady flight changes only `flyAir`:

- **Its own wingbeat.** Below a cruise of 11.5 m/s (with a band of ±0.6), the gull flaps by itself, in bouts, at a thrust of 3.5 m/s² (scaled for heavy profiles).
  - It does not flap in a dive, going steeply downhill (a path below −0.35 rad), with food in its beak, or while the player is flapping.
  - `gull.wingbeat` (`flapping || ownFlap`) drives the model's wing animation in `game.ts`.
  - Guards hear it at 0.25 of a player's flap (`STEADY_NOISE`), and it makes no flap sound cue.
- **Height hold.** With the view within 0.16 rad of level (`STEADY_LEVEL`), the gull holds the height it is at. It works its way back gently (0.8 per second of error, at most 1.2 m/s), so rising and sinking air still move it. Beyond that margin, the path follows the view minus the margin, so a glance at the roofs below is not a descent.
- **No accidental stall.** The speed floor applies whatever the view (`STEADY_KEEP` 8.2 m/s). Only the brake takes the flying speed away. A gull slower than the stall flutters rather than drops.
- **Brisker turns.** A bank of up to 1.25 rad, a load factor of 3.4, a turn gain of 5 and at most 2.9 rad/s; the bank keys are 1.4× faster.
- **When it does not apply.** Steady flight is off:
  - in a room (a hull or a shaft);
  - for 1.5 s after entering the air without a take-off (walking off an edge, being knocked, coming out of a tumble), so that a step down is a step down;
  - while braking.
- **Left unchanged:** the dive, the swoop, flap top speed, brake, landing assist, take-off, perching, walking, water, wind and gusts, and every weather.
- **One change for both styles, at the map edge** (`boundsStep`). The turn back starts before the edge when the gull is fast over the ground: by one metre for every metre per second over 15. The radio still waits for the edge itself. This came from the gale test: the steady gull, holding its height downwind in the gale, reaches 38 m/s over the ground, and its turning circle carried it 33 m past the edge (the limit is 30). It is now 19 m past; natural flight goes 2 m past.

**The setting** (`src/gull/app/settings.ts`, `src/gull/ui/Settings.tsx`):

- `Settings.flight`, default `'steady'`, validated through `CHOICES`. An old save, which has no such key, or one with an unknown value, gets the default.
- In Settings, Assists, under the existing line "None of them lowers your grade", a "Flying" fieldset of two radio buttons. Neither choice changes the grade.
- `game.ts` sets `m.gull.flight` in `buildMission`, which covers start, restart and retry. It also sets it in `updateSettings`, so a change in the pause menu takes effect at the next step, as auto-land does. The gull's state carries it, so the simulation stays deterministic.

**The lessons** (`src/gull/game/coach.ts`). `inLessons()` and `endLessons` are untouched.

- In steady flight, File 1 teaches take off, steer and land. Two optional lessons come up only while the lessons last, and only when they would help:
  - `faster`, when the marker is more than 70 m away;
  - `climb`, when the marker is more than 3 m above the gull and within 90 m.
- Natural flight keeps take off, steer, flap and land. The `flap` lesson is now optional (taught only as nature intended), so skipping the tutorial no longer lists it as learned.
- The stall reminder is for natural flight only.
- `CoachSense.climbed` counts time flapping for height, through a new `gull.climbing` getter.

## The setting's name and wording

Settings, Assists, in a fieldset headed **Flying**:

- **Standard issue:** the gull keeps its own height and pace; you steer *(the default)*
- **As nature intended:** every wingbeat is yours, and so is every stall

## Flight figures, before and after (`npx tsx tests/gull/flightmetrics.ts`)

"Before" is today's model, which is unchanged as "As nature intended".

| Measure | Steady (default) | As nature intended (= before) |
| --- | --- | --- |
| Hands off, view level | 11.5 m/s, 0.00 m/s sink | 7.2 m/s, 0.72 m/s sink |
| Hands off, view as spawned (8.6° down) | 11.5 m/s, 0.00 m/s sink | 29.4 m/s, 4.39 m/s sink |
| Half turn at 11.5 m/s hands off (sweep / look / key) | 1.52 / 1.47 / 1.43 s, height ±0.1 m | 1.98 / 1.92 / 2.05 s |
| Half turn at 13 m/s flapping (sweep / look / key) | 2.08 / 2.00 / 1.98 s | 2.43 / 2.35 / 2.17 s |
| Pulled up hard, then levelled | lowest 5.9 m/s; loses 0.3 m | stalls; loses 9.4 m |
| Brake to a stop, let go (the stall on purpose) | loses 1.2 m in 0.70 s | loses 4.3 m in 1.12 s |
| View 20° up, hands off | climbs 2.45 m/s at 11.5 m/s | sinks 0.74 m/s at 6.2 m/s |
| View 52° up, hands off | climbs 2.21 m/s at 8.2 m/s, lowest speed 7.3 | sinks 0.74 m/s, lowest speed 1.7 |
| Swoop, 45° dive for 2 s then zoom 40° | 72% back, top 24.0 m/s | 73%, top 25.9 m/s |
| Swoop, 60° dive for 3 s then zoom 50° | 55%, top 32.0 m/s | 49%, top 32.0 m/s |
| Flap top speed (`{forward}`) | 18.3 m/s | 18.3 m/s |
| Take-off, height after 1 s / 2 s | 3.4 / 7.1 m | 3.2 / 5.9 m |
| Brake, walls, flap climb | unchanged | unchanged |

A stall in steady flight costs 1.2 m (with the brake), against the brief's "about 3 m". It is hard to reach and cheap. Raising the cost would mean making the floor weaker.

### Input devices (`tests/gull/flightstyle.test.ts`, "turns comfortably with every device")

A half turn from cruise, hands off, with the view turned at each device's rate:

| Device | View rate | Steady: track reversed / height / lowest speed | Natural |
| --- | --- | --- | --- |
| Arrow keys | 1.6 rad/s | 2.07 s / 0 m / 10.9 m/s | 2.27 s / −0.1 m / 7.1 |
| Gamepad stick (`PAD_LOOK_RATE`) | 2.2 | 1.58 s / 0 m / 10.9 | 1.82 s / −0.6 m / 7.8 |
| Trackpad edge (`TRACKPAD_RATE`) | 1.8 | 1.87 s / 0 m / 10.9 | 2.05 s / −0.2 m / 7.3 |
| Mouse, swept | 3.2 | 1.38 s / −0.1 m / 10.8 | 1.72 s / −0.7 m / 7.9 |

In every case the gull reverses its track no more than 0.4 s after the view has finished its own half turn, at about 11 m/s, losing no height.

- **Keyboard alone.** Covered by `keyboard.e2e` (arrows, W, Space, R to the station roof without a tumble) and by `onboarding.e2e`, both updated for steady flight. The arrows' pitch rate is greater than the level margin, so a tap of up or down climbs or descends.
- **Trackpad and gamepad.** Their look rates feed the same `g.look`, so the figures above stand for them.
- **Not checked by hand:** real hardware.

## The scripted player in each file

Each route is flown with player inputs only. The table gives the operation's time, grade and tumbles.

| Route | Steady (default) | As nature intended |
| --- | --- | --- |
| File 1 unseen, real town | 116 s, A+, 0 | 115 s, A+, 0 |
| File 1 tea, real town | 93 s, A, 0 | 89 s, A, 0 |
| File 1 unseen, stand-in town | 117 s, A+, 0 | 116 s, A+, 0 |
| File 2 strike, with the march | formation broken | formation broken |
| File 3 under the wall | 94 s, A+, 0 | 94 s, A+, 0 |
| File 3 the glint | 102 s, A, 0 | 113 s, A, 1 |
| File 4 with the stores | 205 s, A+, 0 | 205 s, A+, 0 |
| File 5 Borovsky's gate | 553 s, A+, 1 | 547 s, A+, 1 |
| File 6 the doze and the moon side | 797 s, A+, 2 | 794 s, A+, 2 |

All the suite's pilot routes pass in the default flight.

- `m1pilot.test.ts` now asserts no tumble on the real town in both routes.
- It also flies the unseen route as nature intended on the real town.

The pilots, and why they changed:

- `Pilot.fly(yaw, path)` turns a path angle into the view that gives it: in steady flight, the path plus the level margin.
- In steady flight a waiting gull circles, because left alone it flies on.
- The tumble on File 1's tea route was the pilot's own fault. `CovePilot.circle` spun the view by a fixed 0.5 rad per step, which outran the turn and made the circle depend on how the angle wrapped. It now holds the view 0.6 rad ahead of the flight.
- `swoopAndSnatch`, the File 4 samovar route (one waypoint off the jetty), File 6's chase and its Borovsky timing, and File 2's "along the column" were changed so that they fly steady flight as a player would.
- `compromisedByReading` (File 3) is pinned to natural flight. Its fifth read depends on a chaotic knock off the mast that steady flight does not repeat; the comment says why.

## Suite time

- `npm test`: 695 tests in about 98 s before; 711 tests in 95 s after, on this machine with others sharing it.
- The new `flightstyle.test.ts` takes under 1 s.
- The added real-town flight in `m1pilot` takes about 1 s.

## Pictures (`docs/screenshots/steadywing/`, 960×540, File 1, default flight, chase camera)

1. `1_cruise_hands_off.jpg`: hands off after take-off, with the view level. The gull holds 20.5 m at 12 m/s over the Embankment, wings spread. The steady steering prompt is up.
2. `2_half_turn.jpg`: 0.6 s into a half turn swept at 2.2 rad/s. The gull is banked at 1.2 rad over the pontoons, still at 20.5 m and 10.9 m/s.
3. `3_climb.jpg`: `{flap}` held for 2.5 s with the view a little up. The gull, seen from behind and below, has climbed 20.7 m to 31.4 m.
4. `4_dive.jpg`: the view pulled 0.9 rad down. The gull dives down the street at 16.5 m/s.
5. `5_faster.jpg`: `{forward}` held level. The gull flaps over the roofs at 18.8 m/s.
6. `6_settings_assists.jpg`: Settings, Assists, with the "Flying" fieldset, Standard issue chosen.

The camera needed no change. Two things in the pictures are artefacts of how they were taken:

- The radio line stays up in shots 3 to 5 because the script steps the game with `frozen` (as CLAUDE.md warns).
- In the climb, the gull sits small and high in the frame, because the chase camera lags a climb.

## Every new or changed line of player text

| Where | Text |
| --- | --- |
| Settings, Assists (fieldset legend) | Flying |
| Settings, Assists | Standard issue: the gull keeps its own height and pace; you steer |
| Settings, Assists | As nature intended: every wingbeat is yours, and so is every stall |
| File 1 lesson `steer`, steady flight only (natural flight keeps "Steer with {look}, and face the yellow marker.") | The gull flies itself. Steer with {look} to face the yellow marker. |
| File 1 lesson `faster`, new, steady flight | Hold {forward} to fly faster. |
| File 1 lesson `climb`, new, steady flight | Hold {flap} to climb. |

The `flap` lesson ("Hold {forward} to flap towards it, and let go to glide.") and the stall reminder ("Sinking: hold {forward} to flap.") are unchanged in wording and now appear only as nature intended.

## Files outside the brief's list

- `src/gull/ui/gull.css`: radio inputs in Settings sized like the checkboxes (`flex: none`, 18 px). The rule is a settings rule, not HUD layout.
- `tests/e2e/keyboard.e2e.cjs`, `onboarding.e2e.cjs`, `settings.e2e.cjs`: changed where my change is what they test.
  - The lesson order no longer has `flap`.
  - Onboarding checks `faster` when it comes up.
  - Settings checks that the two radio buttons are there and that the choice is saved.
- `src/gull/game/gull.ts` `boundsStep`, described above, which affects both styles.
- Nothing under `src/render/` was touched; there is no new dependency.

## How it was verified

- `npm run typecheck`, `npm run lint` and `npm test` are clean before every push: 711 of 711 pass at the last run.
- `flightmetrics.ts` and a survey of every file in both styles, the table above.
- The pictures were taken through `tools/shoot.cjs` against `vite preview` on port 4203, one browser at a time.
- CI is on GitHub; its result is in the hand-off.

## What is left, and what the owner must decide

- **The name.** "Standard issue" / "As nature intended" are my suggestions.
- **The stall's cost.** It is 1.2 m with the brake and 0.3 m pulled up, below the brief's "about 3 m". A larger figure would need a weaker floor. Say if you want it.
- **Hold strength.** The hold is gentle on purpose: rising and sinking air still move the gull, and the gale is not weakened. In the strongest lee sink, a hands-off gull still loses height.
- **Not tried:** real gamepad, trackpad and mouse hardware. The figures come from the rates the code uses.
- **The climb picture.** The chase camera lags a sharp climb, so the gull sits high in the frame. I left the camera alone. A small change to the follow would fix it, if wanted.

## Lead's note, 8 December

Merged on `lead/steadywing` over `main` at 7fc8ae6 (the par-time change): typecheck, lint and 712 tests pass. Read the
flight code, the lessons and the setting's wording, and looked at the six pictures: the gull stays in frame in the
cruise, the half turn, the climb, the dive and at full pace.

Decided, as lead, on the questions above: the names stand ("Standard issue", "As nature intended"); a stall that
costs 1.2 m with the brake stands (a stranger over roofs should not tumble for braking late); the gentle height hold
stands. The chase camera's lag in a sharp climb goes to the camera round (backlog R-5).

Not seen by anyone yet: a person flying it. The figures are from scripts.

