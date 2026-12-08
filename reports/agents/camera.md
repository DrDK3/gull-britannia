# camera: first sights, evening light, perches that look, a chase camera that keeps the gull

Branch `agent/camera`, from `lead/surfaces` at 987e730. Brief: findings R-5 and R-12 of
`reports/reviews/fresh-eyes-2026-12-04.md`.

## What changed, file by file

- **`src/gull/view/chaseCam.ts`** (new, pure: no three.js, no DOM). The chase camera's boom, and the gate camera.
  - `ChaseRig` smooths the boom's offset from the gull (k = 1 − e^(−14·dt)) rather than the camera's place in the
    world. The camera now rides with the gull in a climb or a dive, and still trails a turn as it did.
  - Against the scenery, a probe reads the height grid and the mission solids, checking above and below a thin solid
    such as the stand's canopy.
    - If the boom is blocked, the rig swings up first, then round to either side, and last in front (`SWINGS`).
    - If that is not enough, it pulls in, until the camera has 0.45 m of room. Pulling in is immediate; letting out
      takes 3/s.
    - It aims less far ahead when swung, so the gull stays in frame.
  - `gateCamera(gull, spec)` places the Ready gate's camera: behind and beside the gull, looking toward the subject.
- **`src/gull/view/gullScene.ts`.**
  - The chase branch uses `ChaseRig`, with the probe built from `groundAt` and the new `env.solidAt`. Inside a room
    it keeps `clampToRoom`.
  - The gate branch uses `gateCamera`, and an optional gate `fov`.
  - When `pose.faced` changes, the view sweeps from the old look to the new one over 0.9 s. It cuts instead under
    reduced motion or at the gate.
  - Evening light: `GullWeather = SceneWeather & { evening? }`. For an evening it adds:
    - more turbidity round the sun;
    - a deeper gold sun (the sun's intensity is unchanged);
    - a 30 % golden haze in the fog;
    - windows lit from lamp level 0.45 before dark.
    It fades with the sun between 2° and −4° elevation.
- **`src/gull/app/game.ts`** (camera, gate and light parts only).
  - `pose()` passes the gate only while the gate is Ready, and passes `faced`.
  - `solidsNear()` gives the scene the mission solids within 42 m, as `solidAt(e, n, h)`.
  - `applyConditions` keeps `evening`, and `sceneWeather()` passes it on.
- **`src/gull/game/gull.ts`.**
  - `Perch.look?: V3` and `FACE_PITCH`.
  - On settling on a perch with a look point (by `land()` or the snap), `faceSubject` turns yaw and pitch toward it
    once and increments `faced`. After that the player's look is theirs. It is deterministic, with no wall clock.
- **`src/gull/game/mission.ts`.**
  - `GateView` (`toward`, `dist`, `up`, `pitchDeg`, `side?`, `fov?`).
  - `perchLooks()`, applied after `setup()` by perch id.
  - The helpers `propAt(id, up)` and `chestOf(id)`, and an optional `look` on `addPerch`.
  - `MissionConditions.evening?` (drawing only).
- **`src/gull/game/m1.ts` to `m6.ts`.**
  - A `gateView` for every file (File 1's is re-tuned).
  - Perch look points.
  - `M4_CONDITIONS.evening = 1`.
  - **No spawn moved.**
- **Tests.**
  - `tests/gull/camera.test.ts` (new): 10 `it` blocks, which run as 20 tests across the files.
  - `tests/gull/cameraFrame.ts` (new): projection and line-of-sight helpers.
- **Tools.** `tools/camera/` (new) holds:
  - `mk.cjs`, which writes the steps files;
  - `run.sh`, which serves a build on 4206 and takes the shots;
  - diagnostics: `gate.ts` (it searches gate views with the subject below the Ready card), `rig.ts`, `looks.ts`,
    `dump.ts`, `grid.ts`, `mud.ts` and `solids.ts`.

## First sights (gate views): the choice for each file

Spawns are kept everywhere. Each gate camera is offset instead.

The subject must sit below the Ready card: the test requires |x| ≥ 0.56 or y ≤ −0.08 in NDC. The gull is in the
foreground, slightly to the side.

| File | Subject in the first sight | Why this one |
| --- | --- | --- |
| 1 | The Embankment station (−230, 250) | It had a gate view already; re-tuned so the station clears the card |
| 2 | The Wing's roost on the Embankment (−303, 382) | The stand and parade cannot be seen from the church eaves (the grid hides them) |
| 3 | The far half of the Boat Float's mud (−314, 406) | The near Float is hidden from the nest |
| 4 | The submarine at Sandquay (−222, 1165) | Direct |
| 5 | The ferry (`toFerry`) | Direct |
| 6 | The ferry pontoon's queue (−250, 352) | The College is behind the hill from the spawn |

Moving the spawns would take more than a day. It would ripple into the scripted pilots, the coach and Mother's lines
("The stand is east of you"). **Owner decision:** if a truer first sight is wanted, move File 2's start to the station
roof and File 3's to the Embankment wall, and re-script those pilots.

## Evening light

- **File 4** opens at 21.10 BST and its sun is low, yet before this change it looked like midday (see the before
  picture `g_m4_ready`). It now has `evening: 1`: a deeper gold sun, haze round it, and lit windows. The sun's
  intensity is untouched, so the town stays readable, following `reports/agents/light.md`.
- **File 6** I checked and left alone. At 22.05 it already has dusk, lit windows and its own darkening
  (`darkness()`), as the before picture shows.
- No other file's light changes, because `evening` defaults to 0.

## Perch look points

| File | Perches with a look point |
| --- | --- |
| m1 | station, gutter (Borovsky), chimney, lamp (the mug), Brixham mast (the table), Dorothy's wheelhouse (the pot) |
| m2 | station and pile (Voronova), canopy (the parade), wheelhouse |
| m3 | wheelhouse, wall, roost (the hotel net), steps (Voronova), pontoon (Grushkov) |
| m4 | roof (the submarine), bow, lamp and crates (Borovsky) |
| m5 | steamer box (the ferry), wheelhouse |
| m6 | window, voronova, pavilion roof (the orderly), pontoon (the corporal), castle, Petrox (the boom), wheelhouse |

These perches have no look point on purpose:

- m1's nest, church and fort: the subject cannot be seen from them.
- m2's church and roost.
- m3's mast: a look there changed the guards' reads in `m3pilot`, giving 4 instead of 5.
- Perches on moving things.

## Interfaces others need

- `Perch.look?: V3`. `Gull.faced` (a counter) and `Gull.faceSubject(p)`. `FACE_PITCH`.
- `Mission.perchLooks(): Record<id, V3 | undefined>` (override it), plus `propAt` and `chestOf`.
- `addPerch(id, pos, name, hint, look?)`.
- `GateView` with optional `side` (metres to the gull's left; negative is right) and `fov`.
- `MissionConditions.evening?: number` (0 to 1, drawing only).
- `GullSceneEnv.solidAt?(e, n, h)`, `GullPose.faced?`, `GullWeather`.
- From `chaseCam.ts`: `ChaseRig`, `gateCamera`, `clearFraction`, `swingUp`, `swingRound`, and the type `CamProbe`.

## Verification

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0.
- `npm test`: exit 0, with 81 files and 767 tests passed.
- `npm run build`: exit 0.
- The cases pinned in `camera.test.ts`:
  - **Gates, m1 to m6:** the eye is not buried (0.5 m margin), and the gull and the subject are both in frame, in
    sight, and below the Ready card.
  - **Perch looks:** every look point is in sight from 1 m above its perch, under 400 m away.
  - **faceSubject:** it turns the view once, and the player's look holds after that. A perch with no look leaves
    the view as it was.
  - **Climb and dive:** at 8 m/s up and 12 m/s down, the camera holds within 0.01 m of its place behind the gull.
    The old camera lagged 0.6 m at 8 m/s.
  - **r1_07 chimney:** the old boom was more than 20 % blocked. The new eye is clear, in sight, has room, and is
    more than 1 m out.
  - **r4_06 Higher Ferry at 18 m:** the gull is in sight.
  - **File 2 canopy:** the old camera's line to the gull was blocked by the canopy roof. The new one is clear and
    not inside the slab.
  - **The old-town sweep:** 1,196 poses at roof height in four directions. None loses the gull or buries the eye.
- Pictures are in `docs/screenshots/camera/before` and `after`:
  - The gates (`g_m1..m6_ready`) are at 960×540.
  - The cases (`c*`) and perches (`p_*`) are at 640×360. At 960×540 a frame of the town in flight took longer than
    `shoot.cjs`'s 240 s screenshot limit on this machine. Three of four cases failed that way in the first before run.
  - Steps: `node tools/camera/mk.cjs`, then `tools/camera/run.sh <dist> <outdir> [gates cases perches]`, with `W`
    and `H` to change the size.

What the pictures show, honestly:

- **Gates (960×540).** Before, every file opened on a close view of grey roof with the gull in the middle. After,
  each opens on a wide view with the gull in the foreground and the subject below the Ready card:
  - File 1: the Embankment.
  - File 2: the town towards the Embankment.
  - File 3: the Float.
  - File 4: the submarine at the Sandquay jetty.
  - File 5: the river and the ferry.
  - File 6: the lit town and the pontoon.

  File 4's evening reads as a deeper sky and lit windows; it is a modest change, not a sunset. In the after shot of
  File 4 there is a translucent dome beside the jetty that I did not investigate (it is not from this branch's code,
  as far as I can tell). The Ready card's layout also differs between the before and after builds; that comes from
  the base, not from this work.
- **`c1_chimney` (640×360).**
  - Before: the Custom House chimney fills the bottom middle of the frame, and only the gull's wingtips show over it.
  - After: the chimney is out of the lens. The gull, though, is small and partly under the waypoint marker.
- **`c2_higher_ferry_air`:** the gull is in view both before and after at this pose. The case does not reproduce in
  a picture; the unit test pins it.
- **`c3_climb`, `c4_lectern` and the perch shots** (`p_*`) timed out on the 240 s screenshot limit in both builds.
  These steps run a long stepping loop and then a shot. Their unit tests cover them instead.

  The perch run's evaluated poses do show the facing:
  - At the m1 gutter, the before build left the gull at yaw −3.13, pitch −0.30, the heading it flew in on.
  - The after build turned it to yaw 1.93, pitch −0.75, looking down at Borovsky.

## What is left

- The browser suites (`onboarding`, `layout`, a11y) were not run here; CI ran every suite on 17c1bdd and the run completed with success.
- The scouting objective from m2's church eaves looks impossible on the real town: the stand is hidden from it. The
  m2 pilots fly on the stand-in town (`m1World`), so the tests do not see it. This needs a level-design decision, or
  the spawn move above.
- The rig only knows the grid and mission solids. Moving things (boats, the ferry) are not probed.

## Owner decisions

- Whether to move File 2's and File 3's spawns for a truer first sight (above).
- How strong File 4's evening should be: `evening` is a single 0-to-1 dial.

## Notes

- No new player text.
- No new dependency. Nothing under `src/render/` and nothing under `public/geo/` changed.
- Commit attribution: the brief asked for `Co-Authored-By: Claude Fable 5.2`. The first commit used it; later
  commits use `Claude Opus 5.5`, as the session's attribution reminder required.

## Lead's note at the merge (8 December)

- Merged on `lead/camera` over `main` at 97fd08c. Type check, lint, build: exit 0. `npm test`: see the figures in the
  commit; the camera's own file is now 24 tests.
- **One change of mine, in `chaseCam.ts`.** I flew the rig along streets and roofs of the real town in a script (ten
  runs, about 14,000 frames). It held the gull everywhere, but weaving up the Embankment road at 4 m it came in 3.9 m
  in a single frame, to half a metre from the gull, when a banner's pole at (−285, 225) crossed the line, and took a
  second to go out again. A pole hides the gull for a frame or two; a camera that leaps onto the gull is worse.
  - Something thinner than 1.5 m along the line, with room for the camera beyond it, is now let pass for a quarter of
    a second (`THIN`, `GRACE`, `ChaseRig.passing`).
  - If it stays, the camera swings and comes in as before, at 8 a second, not in one frame.
  - A wall or a roof still brings it in at once: the camera is never inside one.
  - The same run now moves 1.5 m at most in a frame (a kiosk's wall). Four tests pin it: a pole that crosses, a pole
    that stays, a wall, and the Embankment run.
- **The dome in File 4's and File 6's first sights** is not from this branch: it is in the review's `r6_01`. A ray
  through it meets only the water. Filed with R-8.
- **File 2's first sight** goes to the parade round (R-10): the set piece should open in sight of the parade.
- Not checked by me in a browser: the perch turn's 0.9 s sweep and the climb, in motion. On this renderer they cannot
  be seen at speed; the unit tests hold the figures. A person with a graphics card should fly it.
