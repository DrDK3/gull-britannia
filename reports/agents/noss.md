# Noss: the yard of 1967 and its cranes (agent noss)

You asked: "Please make Noss historically accurate and improve graphic fidelity of cranes etc." (O-60).

## For the owner, first

- **The yard follows the record more closely now.** Two sources carry it: an air photograph of 1928 and the Ordnance Survey's sheet of about 1960. The works used to be three long sheds lying along the quay. They are now five gabled bays side by side, gable ends to the river. The largest and palest is at the south-east end, as in the photograph. Each bay has tall doors in its river gable. The two stores up the bank are black timber, not brick. Everything this page says, with how sure each point is, is in `docs/1967/noss.md`.
- **Ships are built in the open, on one berth.** It runs from the works' doors out to the quay's corner. A 36 m hull in red lead sits on the ways, in staging. Before, the slip's hull hung out over the river.
- **There are four machines, built from a new kit, and what you see is what the gull hits.** On the point stands a guyed derrick, as in 1928. A portal crane runs on rails beside the berth. A steam crane stands on the quay's siding. The 100-ton sheerlegs from the apprentice's memoir leans over the jetty. Each is a lattice with braces, ropes, hook blocks and a cab. The gull can land on a jib's head or a cab roof (tested).
- **Sandquay's two cranes are redrawn with the same lattice, as drawing only.** Their solids have not changed.
- **Three decisions are yours:**
  1. **The brick hall** (`noss-philip-hall`). It is not on the sheet of about 1960. I kept it, because the sheet may be older than the hall, and nothing yet shows it was built after 1967.
  2. **The quay line.** The 1960 line lies about 25 m inside today's shore at the corner. I kept today's ground: moving it means a bake and new ground.
  3. **A ship alongside.** None is drawn. Adding one is a lying vessel with a measured shape.

Pictures, before and after, on both presets at 960×540 (`low-` and `high-`, `before-`/`after-`), are in `docs/screenshots/noss/`. The views are `photo`, `quay`, `crane`, `berth`, `far` and `sandquay`, plus close-ups `high-after-m-*` of each machine.

## What changed

| File | What |
| --- | --- |
| `src/gull/game/plant.ts` (new, DOM-free) | The kit's plans: `JibCraneSpec` (portal or truck, tower, slewing house, luffing jib, optional steam chimney), `DerrickSpec`, `SheerlegsSpec`, together `Machine`. `machineSolids(m)` gives the boxes and posts. `plantList(machines)` gives a scenery list (kind `plant`, tag `roof`). `machineTop(m)` gives the top. A raking member is solid as a `chain` of upright boxes, 1.6 m apart. |
| `src/render/plant/index.ts` (new) | The drawing: `buildPlant(machines, { low, ground, name, far })` returns a `THREE.LOD` with three meshes. `<name>-near` casts shadows and holds chords and houses. `<name>-fine` casts none and holds braces, battens, ropes and ladders; it is halved on `low`. `<name>-far` is the solid boxes, from 420 m (`FAR_M`). `lattice()` and `strut()` are exported. |
| `src/render/sandquay67/plan.ts` | `NOSS_SHEDS` (12: `works-bay-1..4`, `works-big-shed`, and the rest), `NOSS_BERTH` with `berthTop`/`berthAt`, `NOSS_SLIPS` (now derived from the berth), `NOSS_HULL`, `NOSS_PLANT` (the four machines), `NOSS_QUAY`, `NOSS_RAILS`. `SHEERLEGS` and `NOSS_CRANES` are gone. |
| `src/render/sandquay67/index.ts` | Noss is redrawn: gabled bays with ribs, roof lights and doors; the quay face, coping, fenders, bollards and ladders; rails; the berth with its ways, blocks, hull, shores, staging, plate rack, timber, winch and capstan; the plant. Sandquay's `jib()` uses the kit's lattice. |
| `src/gull/view/heightCapture.ts` | `plant` is added to `SKIP`. `sceneryLists` adds `plantList(NOSS_PLANT)`. |
| `src/gull/view/river1967.ts` | **handoff:** `MODERN_FIXED_AT` adds "Noss marina access" (-280.6, 2039.4, r 4): today's access bridge from the quay's corner. |
| Tests | New `tests/gull/nossPlant.test.ts` (6 tests). `creek67.test.ts` gets the new shed ids and count (12), keeps the plant out of sheds, and allows a 0.5 m margin at the berth's head, which meets the works' doors on purpose. `sandquay67.test.ts` raises its mesh cap from 10 to 14. `era1967.test.ts` now counts 27 fixed piers taken out, not 26 (the access bridge). |
| Docs | `docs/1967/noss.md` (new). `creek.md` and `sandquay.md` point to it. |

### The machines (m ODN, positions east/north)

| Machine | Where | Top | Solid | Drawing only |
| --- | --- | --- | --- | --- |
| Derrick | (-246.2, 2052.1) | 30.1 | Mast (post r 0.43), cap, boom chain, head, winch house: 19 boxes, 1 post | Bracing, guys and anchors, topping lift, falls, hook, the frame on the hook |
| Portal crane | (-221.6, 2039.1) | 34.4 | Four legs (posts), deck, tower, ring, house and cab, counterweight, jib chain, head: 20 boxes, 4 posts | Bracing, knees, ladder, handrails, ropes, hook, plate |
| Steam crane | (-196.0, 2008.6) | 15.4 | Truck, ring, house, counterweight, chimney (post), jib chain, head: 15 boxes, 1 post | As above |
| Sheerlegs | (-253, 2092) | 31.9 | Three legs as chains, crosshead, shoes, screw box: 79 boxes | Tackle, blocks, winch rope, ladder |

All four are under 35 m. The jets and the helicopters pass at 80 m or more, the railway is 166 m away, and no mooring is within 40 m.

## How it was verified

- `npm run typecheck`: exit 0. `npm run lint`: exit 0. `npm run build`: exit 0 (after the grids were restored).
- Targeted tests:
  - `nossPlant` 6/6. It flies a gull, by the player's inputs, to land on the portal crane's jib head and on the steam crane's cab roof.
  - `creek67`, `sandquay67` and `afloat` (10/10) pass.
- Full `npm test` with the trial bake in place: 1677 of 1681 passed (exit 1).
  - `era1967` expected 26 and got 27. This was my change; the test is now 27.
  - `keptcolour` had two timeouts at 60 s. `tankPatrol` (File 3's half hour) timed out at 300 s.
  - Re-run on their own with the bake still in place, `era1967`, `tankPatrol`, `jets` and `helicopters` pass (76 of 77). `keptcolour` timed out once more under load. Alone on a quiet machine it passes 8/8 in 87 s, so I read it as machine load. File 5 does not touch Noss.
- **Budget** at `s17_noss_river` (`tools/budget.cjs`, before and after):

| Preset | Calls | Triangles | Main pass |
| --- | --- | --- | --- |
| balanced | 617 → 622 | 4.57 M → 4.57 M | 288 / 1.86 M → 291 / 1.87 M |
| performance | 283 → 286 | 1.93 M → 1.94 M | 257 / 1.84 M → 260 / 1.86 M |

  - sandquay67's group goes from 6 to 11 calls and from 25 k to 42 k triangles.
  - The plant's meshes are near 2,644, fine 3,556 (1,564 on low) and far 1,644 triangles.
  - Game JavaScript per frame goes from 12.1 to 12.3 ms.
  - The `budget` e2e suite was not run.
- **Pictures.** I looked at the after pictures on both presets. The bays read as gabled sheds facing the river. The hull is red lead in its staging. The lattices, ropes and hook blocks read as machines from 30 m and from across the river.

## Trial bake (not committed; grids restored with `git checkout -- public/geo`)

The steps were build, `bake:collision`, `bake:diff`, then build again, after merging main at c58e392. All exited 0.

- `collision-creek`: 1,577 cells of 2 m changed, in 41 squares of 20 m. All lie between e -320..-160 and n 1960..2080, which is Noss alone. The largest squares:

| Square | Cells changed | Up | Down |
| --- | --- | --- | --- |
| (-180, 2040) | 99 | +6.23 | -4.65 |
| (-200, 2060) | 99 | | |
| (-260, 2020) | 94 | +9.98 | -30.77 |
| (-180, 2020) | 94 | | |
| (-200, 2040) | 91 | | |
| (-220, 2060) | 88 | | |
| (-180, 2060) | 86 | | |
| (-280, 2000) | 77 | | |
| (-240, 2040) | 74 | | |
| (-160, 2020) | 63 | +11.65 | |

- The old sheerlegs and crane columns are gone from the grid: (-260, 2080) went down 29.74 m and (-260, 2060) down 23.84 m.
- Every other grid (town, north, college, kingswear, castle, harbour, range, hill) changed by 0 cells.
- Lists: only `plant` changed, and it is new. That makes 7 scenery lists and 202 posts.
- **The lead's bake must commit** `collision-creek.i16z`, `-cover`, `-drop` and `collision.json`.

## What is still wrong or left

- The quay is on today's shore, not the 1960 line.
- The berth's place is a judgement. The sheet's two parallel lines run east-south-east where the brick hall now stands.
- No men of the yard are drawn (the brief's option), and no ship lies alongside.
- The rails are drawing only: nothing runs on them, and the cranes do not move.
- The firm's name is drawn nowhere, as the brief asked.
- Checked by test or picture: the solids match the drawing, the gull can land on the plant, the plant is clear of the sheds and the hull, and the bake's extent. Inferred from the record: the machines' sizes, places and colours, and that the 1928 derrick still stood in 1967.

## Owner decisions

1. Keep the brick hall, or take it out as later than 1960? I would keep it until a 1960s photograph says otherwise.
2. Move the quay to the 1960 line? That means new ground, a bake, and File 4's flights in hand if any pass here.
3. Add a vessel fitting out alongside, and men at work in the yard?
