# Agent water2: the water close to (R-8)

Branch `agent/water2`, from b996d93, with origin/main merged in twice (last at d2471d0). Nothing baked; nothing under
`public/geo/` changed.

## What a player sees

- **Swimming.** A thin bright meniscus round the gull's body where the water bends up to her feathers, and a darker
  ring just outside it. A small standing ripple from her paddling. Rings spread when she lands, takes off or paddles:
  one every 0.28 s while she swims, and one every 1.6 s while she sits still. They run out at about half a metre a
  second. From behind, these read as a short wake. All of it runs at 0.3 of its pace under reduced motion.
- **Boats from 20–60 m up.** Each moored yacht and motor boat within 700 m now has a soft dark contact shadow, with a
  reflection under the hull, a bright waterline and foam on the weather side. The same goes for each boat afloat in
  the Boat Float (none on the mud). Stream marks now trail from each hull's downstream side, where before they sat
  under her.
- **Boats close to.** A white hull now shows a pale reflection at 6 m (`m01_yacht_6m`). The shadow fades out where it
  would reach under a camera beside the hull.
- **Walls.** The Embankment wall's reflection shows at its foot, with a darker wet foot (`m05_embankment_foot`). In
  the Float, the steps and the quay wall are mirrored (`f03_float_steps`).
- **Two shores to a bearing.** The skyline texture has a second row, the nearest shore on each bearing within
  600 m. From the water you now see the near quay or wall reflected, not only the far hills. This is the Float's own
  quay through the arch, or the Embankment beside a swimming gull. At dusk and at night the lit fronts' reflections
  break up across the near water (`e01_m4_dusk_swim`).
- **The grazing smear.** Close to a low eye, the ripples now fade by the pixel's short side, not its long side. Below
  4 m and within 45 m, the water keeps its ripples instead of blurring to grey. The review's grey-brown smear came mostly from the
  shallow, bed-coloured spots in the Float and at the Dorothy May. There the near-shore reflection now gives the water something to
  mirror. At the Kingswear eye spot, before and after look much the same: the water there already had its
  ripples.

The pictures are in `docs/screenshots/water2/{before,after}/{perf,balanced}/`: 20 views on Performance and 8 on
Balanced, at 960×540. `docs/screenshots/water2/sheet.jpg` puts six side by side: `s03_float_chase`,
`s04_float_first`, `m01_yacht_6m`, `m05_embankment_foot`, `e01_m4_dusk_swim` and `f03_float_steps`.

Both sets are on the HUD as it stood before the interface round. The after set includes main's townsfolk, which the
before set does not: the people on the quay in `f03`, `f04` and `a03` are theirs, not mine.

## The changes

| File | Change |
| --- | --- |
| `src/render/water.ts` (vendored, every change marked `Gull Britannia (agent water2)`) | **New uniforms:** `uRing[10]`, `uRingBound`, `uBodyA` and `uBodyB`. **Ring loop:** runs only inside the circle round the rings' reach. **Body meniscus:** an oriented ellipse. **`footK`:** the footprint for ripples and chop. **Skyline:** the texture is now 64×2. The far row is at v 0.25; the near row at v 0.75 is a mirrored near shore with a wet foot. `heightAt` and the wave displacement are unchanged. |
| `src/gull/view/waterSkyline.ts` | The second row: the nearest shore within 600 m. The march starts at 1 m, with finer steps near to. |
| `src/render/afloat/skirt.ts` (new) | `ContactSkirts`: one instanced mesh per fleet. Transparent, no depth write, stencil NotEqual 1 (kept off decks), fog. Each quad lies on the waves through `SEA_DISPLACE`. 48 triangles a boat. |
| `src/render/berthed.ts`, `src/render/afloat/fleet1967.ts` | Skirts for the berthed boats, and a `tone` on each of the 12 variants. |
| `src/render/boatfloat.ts` | Skirts for the Float's boats (see below). |
| `src/render/dart.ts` | `mooredNow`, for the stream marks. |
| `src/gull/view/gullScene.ts` | **Wiring:** `bindSkirtSea`, `SKIRT_LIGHT` each frame, and the skyline rebuilt after 6 m of movement (was 15). **Stream marks:** at the downstream side of each hull. **`updateGullOnWater`:** rings and body. |
| `src/gull/app/game.ts` | One line: `afloat` in the pose (see below). |
| `tests/gull/waterSkyline.test.ts` | The 7 existing tests are unchanged and pass. Four new tests for the near shore: the basin's own quay through the arch, the quay between basin and river, the wall beside a swimming gull, and near equals far where the river is the only water. |
| `tools/water2/` | Shot lists (`mk.cjs`), `run.sh` (waits for no other browser), `serve.sh` (port 4211; stops only its own preview), `sheet.py` and `perf.json`. |

### Exactly what changed in the two files the closeup agent also edits

- `src/gull/app/game.ts`: one line in the GullPose literal, after `tumbling:`:
  `afloat: g.mode === Mode.Water, // handoff: (water2) …`
- `src/render/boatfloat.ts`, four places, all marked:
  1. `import { ContactSkirts } from './afloat/skirt';`
  2. A field, `private readonly skirts: ContactSkirts;`
  3. In the constructor, after the batches: `this.skirts = new ContactSkirts(this.slots.length, 'boatfloat-skirts'); this.floating.add(this.skirts.mesh);`
  4. In `placeBoats()`: `this.skirts.begin()` before the loop. Inside the loop, `this.skirts.add(...)` for boats with
     `position.y <= 1e-3`, sized at length × 0.9, beam × 0.92, tone 0.6. `this.skirts.finish()` after `batches.finish()`.

## Interfaces for others

- **`Water`:**
  - `setRings(list: {x, z, born, strength}[])`: three.js x and z, `born` on the water's clock. Up to `N_RING = 10`.
  - `setBody({x, z, hx, hz, halfLength, halfWidth, afloat} | null)`.
  - `get time()`: the water's clock.
  - `SKYLINE_NEAR_H_MAX = 30` and `SKYLINE_NEAR_DIST_MAX = 600`.
- **Skyline row 1** (texture v 0.75, per bearing): R = height / 30, G = built, B = sqrt(dist / 600), A = 255 when a near
  shore lies within 600 m. Where the river is the only water, this may be the same shore as the far row.
- **`ContactSkirts(capacity, name)`:**
  - `begin()`, then `add(matrix, length, beam, tone)`, then `finish()`, and add `.mesh` to the scene.
  - `bindSkirtSea(water.seaUniforms)` once.
  - Set `SKIRT_LIGHT.{uLight, uDrift, uWeather}` each frame.
  - Skirts belong in a `floating` group, which the bake does not capture, so no `notSolid` change was needed.
- **Other additions:** `Dart.mooredNow: {n, e, heading, l}[]`, `GullPose.afloat?: boolean`, and an optional `tone`
  on the fleet variants (1 = white hull, 0 = dark).

## How it was verified

- **On the merged tree (d2471d0 plus this branch):** `npm run typecheck` exit 0, `npm run lint` exit 0, `npm test`
  exit 0 (87 files, 809 tests), `npm run build` exit 0. No "program not valid" in any picture run.
- **CI:** 4e4da84 all green (16 browser suites). An earlier run, 51eaec2 (pictures only), failed on gate's "Resume"
  click timeout: the known timing flake, which passed on the next run with the same code.
- **Budget** (`tools/budget.cjs`, views s02_boat_float, s05_town_roofs_oblique, s08_lower_ferry, m1_opening and
  m6_opening). The before build is b996d93; the after build is this branch with the main of that time merged in, so the
  totals also carry main's changes. Per group, what is mine:

  | group | Performance (mean of 5 views) | Balanced |
  | --- | --- | --- |
  | water | 1 call / 68 k → 1 / 68 k (no mesh added to the water) | 1 / 68 k → 1 / 68 k |
  | berthed-boats | 2 / 6 k → 3 / 9 k | 35 / 51 k → 36 / 55 k (shadow and reflection passes unchanged) |
  | boatfloat-boats | 1 / 26 k → 2 / 28 k | 2 / 34 k → 3 / 37 k (+1 call in the reflection pass in m1, see below) |

  - **Totals, Performance:**
    - s02: 341 → 342 calls
    - s05: 400 → 400
    - s08: 673 → 666
    - m1: 552 → 548
    - m6: 451 → 497 (game/mission people from main, not mine)
  - **No new render pass.**
- **Frames over a 20 s window** (`tools/water2/perf.json`, Performance, 1280×720, software renderer, fps):
  - **Load.** The first pairing (before vs after) was taken under heavy load from other agents (load average 7–8)
    and showed the after run at 0.04–0.25 fps against 0.13–0.35. That run was not trustworthy.
  - **Re-run.** It was re-run alternately against main at the merge point (e96441c, so the only difference is this
    branch):

    | view | main r1 | water2 r1 | main r2 | water2 r2 |
    | --- | --- | --- | --- | --- |
    | 08_lower_ferry | 0.255 | 0.241 | 0.248 | 0.241 |
    | 09_higher_ferry | 0.355 | 0.330 | 0.312 | 0.338 |
    | 11_trots_midriver | 0.324 | 0.282 | 0.226 | 0.305 |
    | 12_riverboat_pontoon | 0.219 | 0.204 | 0.148 | 0.205 |
    | w2_kingswear_eye | 0.192 | 0.176 | 0.133 | 0.178 |
    | w2_float_eye | 0.218 | 0.191 | 0.099 | 0.200 |

    In round 1, water2 is 5–13 % slower. In round 2 (main measured under load 7.7), water2 is faster. Call it a few per
    cent on a software renderer. The water2 builds measured here predate the `uRingBound` guard, which now skips the
    ring loop away from the gull.

## What still reads as a plane, and what is left

- **Contact shadow from 40 m.** It reads only faintly. Close beside a white hull, the shadow is a dark angular sheet
  with streaks (`s04_float_first`); it reads as a shadow more than as a reflection.
- **Far quay in the Float.** Its reflection is a soft brown band, not a mirrored wall.
- **No contact yet:**
  - pontoon piles;
  - the Dorothy May (a mission prop, drawn by `missionView.ts`, outside my files);
  - the `lying-1967` vessels;
  - the traffic.
- **Night.** It barely changed. The meniscus and rings are lit by the day light term and almost vanish at File 6's
  night.
- **Float skirts in the mirror.** The Float's skirts are drawn in the Balanced reflection pass too (1 call). They are
  invisible there, but they could be layered out.
- **Optional item 5.** The Float's dinghies sitting in the water: done only as far as the skirt goes. No heel and no
  bob.

## For the owner

- Whether the contact shadow should be stronger from the air. It is held back now so that close to it does not turn
  into a grey sheet. A stronger one would need the two distances to be told apart more sharply.
- Whether to extend the skirts to the Dorothy May and the 1967 lying vessels. The first is in the mission view's files;
  the second is a few lines in `lying1967`.
