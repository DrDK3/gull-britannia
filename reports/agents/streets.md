# Agent streets: the ground a walking gull sees (December 2026)

Branch `agent/streets`, from `origin/lead/critic3`, with `origin/main` (8fde557) merged in. The owner: "streets are
low detail". The third fresh-eyes review (T-3, T-11, T-13, T-4) found it still true. This round is drawing only:
no height, nothing solid and no collision grid changed, so **no bake is needed**.

## What a stranger now sees

Pictures: `docs/screenshots/streets/` (pairs, before and after, 960×540) and `docs/screenshots/streets/before/`
(the whole before set, 640×360, both presets). On the default preset, which most players and every tester see:

- **Streets** (Duke Street, the Quay, the Embankments, Lower Street): tar with its aggregate showing within a few
  metres, mottled at a metre, paler on the crown and grimy towards the channel, cracked along the wheel tracks, patched
  in rectangles with a dark seam, a trench's scar with its two seams; water standing in the channel's low spots and
  polished wheel tracks, both glossier (they take the sky by day and the lamps at night). The setts' channel and the
  gully gratings were there before.
- **Kerbs**: the kerb's 0.12 m granite face is now drawn on the default preset too (it was left out there, so a
  pavement had no edge at the gull's eye), and the pavement's first 0.3 m is the kerb's granite top, speckled, in
  1.05 m stones with joints.
- **Pavements**: 900 by 600 mm flags whose joints fade by their own axis (the joints along the pavement stay when those
  across it have gone to grey), an odd flag cracked or patched in tar, coal-hole plates by the house side, an odd
  rectangular cover.
- **Quays, squares, yards, the open ground** (`ground67`): the fine pattern (setts with their joints and domes, flags,
  chippings, cracks, gravel) now on the default preset, within 26 m of the eye; tar patches, oil, gratings and puddles
  out to where a pixel is most of a metre. **Courses run along their own quay wall, street or house front** (E-20), not
  north-south everywhere.
- **Kingswear**: the goods yard and carriage sidings, which were the 10 m picture's repaint, are now on the ground's
  mask: cinders with drifts of pale ash, black coal dust, the beds of lifted roads in paler ballast with the sleepers'
  places dark across them and oil down the middle, and puddles. The wharf and its setts as before.
- **Sandquay**: the old yard's level ground is a boatyard's gravel hard, not tar.
- **The Boat Float's wall** (T-13): coursed rubble with straight bed and end joints, each stone its own size, from the
  foot to the coping on every side; the sine wobble that melted at the waterline is gone. The Embankment's wall is the
  same shader, so it changed too (it reads the same at its usual distance).
- **The parade's kerbs** (File 2, T-3's "oversized white blocks"): 0.3 m wide, 0.12 m up, 1 m stones with a joint,
  every other one whitewashed, the rest granite.
- **Blank walls** (T-4): faint rain streaks hanging from the eaves and a greenish damp foot on every wall, so a
  windowless pale wash reads as a wall.

## What it cost

All on this machine's software renderer (SwiftShader, 640×360, four shared cores and two other agents' browsers about), so
frame times are noisy; "main" is `origin/main` 8fde557 built the same way. Builds and logs in the scratchpad.

**Budget** (`tools/budget.cjs`, s01_embankment_street and s05_town_roofs_oblique, main → this branch):

| preset | draw calls | triangles | programs | geometry memory | textures |
|---|---|---|---|---|---|
| default (`performance`) | 560 → 560, 419 → 419 | 3.34 → 3.35 M, 3.51 → 3.52 M (roads 57 k → 68 k: the kerb faces) | 68 → 68, 69 → 69 | 229.8 → 230.7 MB | 64.2 → 64.2 MB, 67 → 67 |
| balanced | 1115 → 1115, 966 → 966 | 6.70 → 6.70 M, 8.14 → 8.14 M | 119 → 119, 120 → 120 | 256.7 → 256.7 MB | 70.4 → 70.4 MB, 69 → 69 |

No cap in `tests/e2e/budget.e2e.cjs` is near. The course field is one more 570×770 RGBA texture (1.7 MB), sampled once
per paved fragment.

**Frame time** (default preset, ms per frame, the lowest of five; two runs of the final build against main between them):

| view | main | final (two runs) |
|---|---|---|
| Duke Street, camera 1.2 m up | 4200 | 4183, 4300 |
| Duke Street from 40 m | 2567 | 3050, 2667 |
| the Quay, 1.2 m | 4750 | 6450, 5550 |
| the Quay from 40 m | 2983 | 3717, 3300 |
| Kingswear yard, 1.2 m | 3967 | 4983, 4050 |
| Kingswear yard from 40 m | 2567 | 2950, 2367 |

About **+10 to 20 %** on the default preset under software rendering, worst on a wide tarred square near to (the Quay).
The first full build cost +40 to 75 %; branching each surface and keeping the mid tier within 80 m (`MID_TO`) and the
roads' fine work within 26 m brought it to this. Balanced (one run each, heavier load): Duke 1.2 m 8066 → 5900, the
Quay 1.2 m 6766 → 6600, from 40 m 7600 → 4467; within noise, no worse. On a real GPU this is a few dozen noise lookups a
fragment; nobody has measured it on one.

**Load to the title** (`tools/measure-load.cjs`, 3 runs, median): main 19.7 s, this branch 21.2 s (+1.5 s; the larger
terrain shader now compiles on the default preset too). An earlier pair under heavier load gave 20.0 → 27.7 s; the
second pair was run back to back on a quieter machine.

## What was assumed about 1967 (E) and from where

- The old town's streets tarred wall to wall, with setts only in the channels (`docs/1967/fabric.md`: "Tarmac, older
  and more patched than today, with exposed chippings"; "gutters of setts on the older streets"). Setts at Bayard's
  Cove (high), Lower Street and the Market (low), as before. The steep stepped lanes (The Cobbles) are footpaths in
  the data and were not drawn by this round.
- Kerbs: 0.3 m granite, 0.12 to 0.15 m upstand, 0.9 to 1.2 m stones (`docs/1967/fabric.md`, medium).
- Coal-hole plates: ordinary in any Victorian street with cellars; where they were in Dartmouth is not known.
- Kingswear's yard: idle railway ground since 1965 (`docs/1967/ground.md`, `docs/1967/layout.md`); the lifted roads'
  places are invented (no source says which sidings were lifted by June 1967).
- Sandquay's hard: gravel and grit, as a yard's hard for laid-up boats was (low).
- No real maker's name on any cover; 1967's road paint only (nothing added).

## Drawing only; no bake

Nothing in `src/gull/game/`, nothing solid, no change to any height. The kerb faces are vertical (the bake reads tops,
and is taken at full detail, where they were already drawn); the parade's kerb stones are scenery in the mission's view
(never in the bake), now 0.12 m high instead of 0.16. The ground's new areas are paint on the mask. `tests/gull/
streets.test.ts` holds the roads' tops the same on both presets.

## Interfaces

- `src/render/ground67/mask.ts`: `buildCourseField`, `courseAt`, `COURSE_REACH`, `COURSE_BLUR`; `source.ts`:
  `courseFieldFromData`. The worker now posts `{ bytes, course }`; `setGroundMask(bytes, course?)`;
  `GROUND_UNIFORMS.uCourse`.
- `src/render/ground67/paint.ts`: `FINE_FROM`, `FINE_TO`, `COURSE_PANEL`; the shader leaves `gWet` for the roughness.
- `src/render/roads.ts`: `KERB_TOP_M`, `KERB_STONE_M`. A pavement's vertex carries its width in `aKind.y`.
- `terrainDetail` (`src/render/dart.ts`) lost its `fine` argument: one shader on both presets.

## Handoffs (outside the brief's files)

- `src/gull/view/missionView.ts` `buildParadeLines`: the parade's kerb stones (marked `// handoff: (streets)`); the
  kerbs live there, not in `paradeDressing.ts`.
- `tools/review3/mk.cjs`: the lead's lint fix (`frames` to `frameCounter`), not mine.

## Tests

`tests/ground/courses.test.ts` (new, 8): courses along a quay, a house front and a slanting street on a stand-in; none
where there is nothing to lay them along; a quay wins over a house just behind its coping; along every long straight
quay wall in the real towns (more than 20 checked, under 10% off by more than 11 degrees); the panel and the fine
and mid tiers' reach; Kingswear's yard and Sandquay's hard loose. `tests/gull/streets.test.ts` (new, 2): the kerbs' sizes; kerb
faces on both presets and the street tops identical on both. No existing test changed. `npm test`: 1017 passed (main
at a30fa71 has 1007).

## Merges

`origin/main` merged twice: 8fde557, then **a30fa71** (the owner's new flags; clean, no conflict in `paradeDressing.ts`:
the parade's kerbs are in `missionView.ts`). The lead has merged this branch up to 7a11c46 into `lead/feet` (with
`roads.ts`'s new `pavedSides` and `footway`); the last commits (72e291c the yard's tones, 2850b18 the 80 m reach) go on
top of that.

## Checks

`npm run typecheck` 0, `npm run lint` 0, `npm test` 0: 1017 passed in 109 files (main at a30fa71 has 1007), on 2850b18.
`npm run build` 0. CI on the branch green at 883738f and 7a11c46. Pictures looked at: every place on foot and at 1.2 m
on the default preset, from 15, 40 and 120 m (no shimmer: the joints go to their mean by footprint, and nothing fine
is worked out past 26 m), File 4 at dusk and File 6, and the balanced preset on foot. A browser suite was not run here.

**Wet tar under lamps:** puddles in the tar's and cinders' low spots (terrain) and the roads' channel pools and wheel
tracks lower the roughness (to 0.22 and 0.2), so they take the sky and any lamp's highlight; nothing else was done for
night (no lamp pools are painted). In File 6's pictures at its hour the sheen is slight.

## What is left

- **Foss Street's flags fan to a point** beside the gull where the street bends: the course field turns there and the
  panels meet. A cure is to blur the field harder at bends or fall back to the street's own direction where the field
  turns more than a panel in a cell; not done (no browser time left to see it).
- The tar flags (an odd flag replaced in tar) read a little dark and large at Foss Street.
- Kingswear's platform is the landmark's own flat surface (`landmarks67`, not in my brief); the camera's view there is
  poor from where the place list stands.
- The Embankment's and the station pontoon's railings are in `pontoons.ts` and a landmark, outside the brief; the Boat
  Float's railing was left as it was.
- No lamp pools at night; the steep stepped lanes (The Cobbles) not drawn as steps.
- Frame time was measured only on a software renderer.

## For the owner to decide

1. Whether +10 to 20 % frame time on a software renderer (and about 1.5 s more to the title) is worth the fine ground on
   the default preset. `MID_TO` and `FINE_TO` (`src/render/ground67/paint.ts`) are the two knobs; the fine tier could
   also be kept to Balanced only.
2. The ghosts of lifted sidings in Kingswear's yard are invented: keep them, or plain cinders.
3. Whether the parade's kerbs should be whitewashed alternately (as now) or all granite.
