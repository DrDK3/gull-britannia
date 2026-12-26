# The water's edge (agent `edge`)

Branch `agent/edge`. Three parts, all done. Nothing baked, no word added for the player, no frame cap raised, no shader program added.

## 1. Nobody stands in the tide

**The level is 2.5 m above datum** (`QUEUE_DRY_ODN`, the cars' own). The highest water any file plays at is 2.26 m (File 4); File 5 has 2.18, File 2 2.08, free flight and File 1 1.38. File 3's next high water is 2.38, but 6.5 hours after it starts.

| | Before | After |
| --- | --- | --- |
| Standing people, each preset | 1,109 | 1,109 |
| Of them under 2.5 m where the tide reaches | 18 | 0 |
| Left out for want of a dry place | | 0 |
| Benches moved | | 0 |

(Counted before the last merge of `lead/b10`; `tests/gull/dryfeet.test.ts` holds the "after" on the merged town.)

The eighteen: five of the Dittisham launch's queue (1.54 to 2.43 m), five of the Lower Ferry's queue and three of its permit check (2.36 to 2.49), a soldier on the North Embankment's river steps (1.44), a man on the steps by Bayard's Cove (1.83), a child on the foreshore at Kingswear (2.31), one of File 2's occasion (2.49) and the hauling netsman (2.14).

- **The rule** is `keepAboveTide` (`src/render/period/crowd.ts`), run at the end of `StreetLife.setDrawnFoot`: after the plan, on no stream, from the ground as drawn. A queue moves whole, keeping its shape; one person goes to the nearest dry footing within 5 m with ground on every side; anyone with nowhere to go is counted (`StreetLife.fromTide.left`), not removed.
- The singles moved 0.5 to 1.5 m. The Lower Ferry's queue was also turned a little, so it no longer stands through the waiting van at (-305, 105), an older fault.
- The permit check and the netsman are plans of the game's, so they were moved there: the check about 5 m up from the slip (`src/gull/game/checkpoints.ts`), the hauler 1.15 m up the beach (`NET_HAULER`, `src/gull/game/additions67.ts`).
- **Railings.** The houses' small things keep clear of the people, but read their places before they had settled: Dittisham's queue came to stand through a front's railings. `nearWorld` now asks for the people at its first question (`standing` may be a function).
- **Whose are the people on the mud** in `docs/screenshots/crew/lower_at_slip.jpg`? The picture is of Kingswear's side, and the one on the mud is the street's: the child above. None is the crew's or a file's.
- **Walkers** (counted, not changed): no route goes under 2.26 m. Four routes, five walkers, go under 2.5 m for 33.5 m of 28,369 m: 30 m of route 1695 near (94, 1214), lowest 2.31, and a metre or so each at (223, 363), (-300, 104) and (2, 72). No walker is sent down a slip.
- **Found, not changed:** the tests' plan of where walkers may go (`walkKeepOut`, `tests/gull/sceneryPlans.ts`) is not told the tide's mask, so a few low inland streets are walked in the game and not in the tests.

## 2. The Higher Ferry's gates run back with her ramp

- `gateOpen` (`src/gull/game/crew.ts`) says when: back from 2.2 to 7.6 s after she berths, across again from 5.6 to 1.2 s before she leaves; under reduced motion simply open or shut. The hand who has the prow turns to the gate and hauls while it runs.
- `prowGate` and `setGate` (`src/render/afloat/floatingBridge1967.ts`) draw it: one mesh an end, a lattice leaf that closes up against the starboard post: flat bar crossed on both faces of its uprights, a pin at every crossing, wheels in forks, a pull bright from use, rust where the bars stand by the wet deck. The hull no longer has a gate in it.
- File 5's floating bridge has the same gates (`data.gateK`, `data.gateD`, `src/gull/game/m5.ts`), and her solid gate is lowered once it is more than half back, so Krull walks ashore through an open way.
- File 5's bridge is drawn in 16 parts, not 14, since each gate moves by itself: the count in `tests/gull/setPiecesView.test.ts` is raised by those two (CI found it; the first run on this branch failed there).
- The exception in `tests/gull/crew.test.ts` is gone. In its place: nobody goes through a gate that is not open, and the hand is at the gate while it moves.
- The timetable ferry's measured shape never had the gate in it, so `tools/movers-shapes.ts` had nothing to change; `moverShapes.test.ts` passes.

## 3. The skippers are seen

The wheelhouses' lights were already openings; what hid the men was wall. A probe cast rays at head, shoulders and chest (15 points) from 6 and 15 m off at 25 degrees, and from a quay at 6 degrees. Percentage seen, before and after:

| | Astern, 6 m | Abeam, 6 m | Quarter, 6 m | From a quay |
| --- | --- | --- | --- | --- |
| Higher Ferry's control room | 67 → 100 | 40 → 73 to 87 | 60 → 87 | 13 and 40 → 73 and 100 |
| Lower Ferry's tugs | 13 → 40 | 0 → 20 | 0 → 13 | 0 → 87 |
| Passenger ferry | 13 → 13 | 13 → 20 | 33 → 53 | 40 → 60 |
| Totnes boat | 13 → 27 | 0 → 0 | 0 → 20 | 60 → 67 |

- The lights now run from the wheel's height to the plate under the roof; the tugs' doors are glazed above a panel; the passenger ferry's lifebuoys hang under her saloon's lights instead of over the wheelhouse window.
- From above, a head is still behind the roof: from abeam at 25 degrees the Totnes skipper's upper body is hidden altogether, and what shows is below the chest. From dead ahead at that height the tugs' and the Totnes skipper are hidden too.
- The paddle steamer and the Dittisham launch needed nothing: their men stand in the open. From dead ahead the steamer's helmsman is behind her funnel, which is where it is.
- There is no pane in these lights: glass would need another material and a program, and the title has one to spare.
- Drawing only. The measured shapes are as they were (`moverShapes`, `solids`, `crew`).

## Frame costs

Measured on this branch's own base before and after, both before the last merge of `lead/b10`. Every check of both suites passed.

| | Before | After | Cap |
| --- | --- | --- | --- |
| `gate`, title on Smooth: vertices | 7,326,755 | 7,326,011 | 7,730,000 |
| `gate`: programs | 55 | 55 | 56 |
| `gate`: made | 1,576 | 1,578 | 1,726 |
| `budget`, draw calls, Smooth: roofs, Lower Ferry, File 1, File 6 | 403, 645, 565, 448 | 403, 647, 567, 448 | 435, 730, 595, 520 |
| `budget`, draw calls, Balanced: the same | 901, 1231, 1562, 1740 | 901, 1235, 1568, 1740 | 1000, 1370, 1750, 1990 |
| `budget`, triangles, every view | | the same to 0.01 M | |

The two draws more are the ferry's two gates.

Then again on the last build (the gates remade, `lead/b10` merged, so its changes are in these too): 7,266,565 vertices, 55 programs, 1,283 made; draw calls on Smooth 403, 647, 567, 448 and on Balanced 927, 1235, 1584, 1772; every triangle count under its cap, the closest File 6 on Balanced at 13.76 of 13.90 M. Every check passed.

## How it was verified

On the merged town, before the gate's ironwork was remade, each file alone, every one exit code 0: `crew` 17, `moverShapes` 2, `solids` 24, `m5` 31, `tankPatrol` 11, `townsfolk` 10, `peopleTown` 6, `people` 17, `streams` 4, `ferryQueues` 4, `openings` 10, `m1pilot` 6, `m2pilot` 5, `m3pilot` 9, `m4pilot` 7, `m5pilot` 8, `m6pilot` 6, `m7pilot` 7, `m8pilot` 1, `strangerFinishes1` 1, `strangerFinishes5` 1, `firststarts1` 1, `monuments` 8, `additions` 10, `tankStarts` 2, `motors` 6, `feet` 10, `platformFolk` 4. Together in one run: `dryfeet`, `permits` and `tests/fabric/nearThings`, 27 (exit code not kept). New: `tests/gull/dryfeet.test.ts` (6), two tests in `crew`, one in `nearThings`. After the gate was remade: `crew` 17, `solids` 24, `moverShapes` 2, `m5` 31, `m5pilot` 8 and `strangerFinishes5` 1, all exit 0. The type check and lint are clean. The whole `npm test` was not run here; CI runs it on the last commit.

Pictures: `docs/screenshots/edge/`, `_before` and `_after`, the street's at a water level of 2.26 m. The netsman, File 2's quay and the permit check moved in the plan or by half a metre and are not kept as pairs. The close ones on Ultra are `gate_close_ultra`, `gate_folded_ultra`, `tug_close_ultra` and `control_room_close_ultra`; `higher_gate_*_after` were taken before the gate's ironwork was remade. Smooth and night were looked at and not kept.

## Where it falls short of the owner's direction of 26 December (highest fidelity)

The direction came when the drawing was done. The gates were remade to it; the rest was looked at close to on Ultra and left, being outside this brief's order:

- **The skippers** are the street's people: plain faces, flat cloth, hands without fingers. At 2 m from a wheelhouse window that is what the eye goes to.
- **The wheelhouses** have no glass, so no reflection or salt on it, and flat-painted joinery without grain.
- **The gates' wear** is colour by the bar, not a texture: rust begins at a line.
- **The Higher Ferry's ramp, deck and cars** beside the gate are plainer than it now is.
- **The foreshore** under the ramp and at Kingswear is a smooth dark surface: no weed, shingle or tide line in relief.

## Handoffs

No `// handoff:` was added. Outside the brief's files, each marked `(edge)`: `src/render/fabric/nearWorld.ts` and one line of `src/render/dart.ts` (the railings), `src/gull/game/checkpoints.ts`, `src/gull/game/additions67.ts`, `src/render/additions67/netsmen.ts`; and the bound in `tests/gull/permits.test.ts` for how far the Lower Ferry's check may stand from its barrier (8 m, now 12).

No command was refused.

## For the owner (open; built as recommended)

- **D423** The dry level is 2.5 m, the cars' own, and not each file's own tide: people stand in one place in every file.
- **D424** The Lower Ferry's permit check stands about 5 m further up from the slip, and about 11 m from its barrier.
- **D425** The Higher Ferry's gate is one lattice leaf that closes up to the starboard post. How the real one ran is not known here.
- **D426** File 5's gate stops being solid once it is half back.
- **D427** The wheelhouses' lights are taller than their models' first drawing, and stay unglazed.

## For CLAUDE.md

- **Nobody of the street stands where the tide reaches under 2.5 m** (`QUEUE_DRY_ODN`). `keepAboveTide` (`src/render/period/crowd.ts`) moves whoever the plans put there, at the end of `StreetLife.setDrawnFoot`: a queue whole, one person to the nearest dry footing, on no stream, and no bench. So the people's places are final only after `setDrawnFoot`: read `peoplePlan()` after it, and give `nearWorld` its `standing` as a function. A fixed plan of the game's (a permit check, the netsmen) is put on dry ground in the plan. `tests/gull/dryfeet.test.ts`. The Higher Ferry's gates are meshes of their own (`prowGate`, `src/render/afloat/floatingBridge1967.ts`), and the game says when they move (`gateOpen`, `src/gull/game/crew.ts`): the timetable's ferry is drawn from it, while File 5's moves her own by her ramp (`GATES`, `src/gull/game/m5.ts`). `tests/gull/crew.test.ts`.
