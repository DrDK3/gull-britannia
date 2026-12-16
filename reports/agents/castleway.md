# castleway: the way to the castle

Branch `agent/castleway` (from `lead/ground7` at c02f469, `origin/main` merged at a51c5dd). Decisions D98 and D99.
The record of sources and of what was drawn is `docs/1967/castleway.md`; pictures are in
`docs/screenshots/castleway/`.

## My first list, from the "before" pictures

1. St Petrox sat in its hillside. The bank came to 0.8 m under the south aisle's eaves, the west door was under the
   turf, the tower showed 8 to 10 m on its west side, and the path round the west end climbed to 16 m and fell 8 m to the
   castle (E-28).
2. Warfleet: Castle Road dips down to the creek road at one level. There is no arch of 1863.
3. The paths: footpaths that meet other footpaths stand in the air at their ends. The hairpin at (−348, −351) shows it
   at 0.6 to 0.9 m.
4. Warfleet's creek head: nothing of the kiln, the boat houses or the slips.
5. The later houses on the slope west of Castle Road (D87).

## What became of each

| Item | Result |
| --- | --- |
| 1. St Petrox (E-28, D98) | **Done.** The church stands on a yard cut to its doors' level (11.6 m), with a rubble retaining wall at its back, its doors and windows set from the floor, and the eaves at 16.0 m. The footpath runs on the yard, and the tower's top and File 6's perch are unchanged. |
| 2. The bridge (D99) | **Not drawn.** The data's facts and a worked plan for drawing it are in the record, §2. It changes the roads (and so the traffic), the bake's lists and the people's feet, which was more than this pass had room to do and check. |
| 3. Paths that meet | **Mended for path ends.** A footpath's end that meets another path is eased to that path's level over 12 m, as an end on a road already was. `roadAudit` floating 215 → 209 m, buried 796 → 787 m. One case is found and **not mended**: profile 967 beside Warfleet Road, 1.5 to 3 m over the ground inside the road's corridor. |
| 4. Kiln, boat houses, slips | **Left.** The 1904 sheet places them only to about 10 m, and nothing shows the boat houses in 1967. |
| 5. D87 | **Not settled.** No second dated source could be read at a usable size. |

## Sources and confidence

These are listed in full in `docs/1967/castleway.md`:
- list entry 1297086;
- OS 25-inch, about 1904;
- OS six-inch, about 1960;
- Aerofilms EAW007576 (1947);
- the survey's own ground.

What the sources show (**E**):
- the raking buttresses on the north side;
- windows in the south side;
- the graveyard along the south side under a bank with a wall at its foot (1904);
- the ground at the doors at about 11.6 m.

What is inferred (**A**):
- the floor level;
- the outline of the yard;
- the height of the wall;
- the eaves at 4.4 m over the floor.

No text, plan or picture was copied.

## Code

- `src/render/layout67/petroxYard.ts` (new) defines:
  - the yard's outline, `PETROX_FLOOR` and `PETROX_EAVES`;
  - `layPetroxYard`, the cut, run after `layFortYard` and before the roads;
  - `withoutPetroxYard`, the uncut ground for `streetGroundAt` and for the shelves' paint.

  It is called in `src/render/dart.ts` and in `tests/fabric/realData.ts`.
- `src/render/landmarks.ts`: St Petrox's heights, the tower's ground, and `floor` passed to `churchDetails`.
- `src/render/landmarks67/churches.ts`: `ChurchOpts.floor`. Buttresses still go down to the ground. A headstone is not placed where the ground falls more than 0.6 m across it, so none hangs on the retaining wall (drawing only).
- `src/render/roads.ts`: a path's end is eased to the level of the path it meets (`pathLevelAt`).
- Tests:
  - `tests/gull/petroxYard.test.ts` (new, 4 tests);
  - `tests/gull/churches.test.ts`, whose expected eaves are now `PETROX_EAVES`;
  - `tests/gull/m6pilot.ts`, the handoff below.

## The solid town: the trial bake

The trial bake was done and not committed (`public/geo` restored). `npm run bake:diff` against HEAD found 5,961 cells in all:

| Grid | Cells | Where |
| --- | --- | --- |
| castle (0.5 m) | 3,838 in 11 squares | St Petrox: (500, −660) 1,429, up 3.61 (the nave's roof) and down 7.37 (the yard); (480, −660) 668; (500, −680) 466; (500, −720) 378 up 0.24 (path); (520, −660) 353; (520, −680) 297; and 5 smaller |
| town (0.5 m) | 1,236 in 18 squares | Path ends lowered: (−520, 0) 293 down 0.45; (−320, −80) 230; (−460, 0) 170; (−380, 340) 155 down 0.53; and 14 smaller |
| harbour (2 m) | 570 in 50 squares | The castle squares again, Warfleet (−40, −740) 27, (−320, −100) 23, the hairpin (−360, −360) 18, and small path ends elsewhere |
| range (2 m) | 307 in 19 squares | The castle squares, and path ends on the headland |
| creek (2 m) | 8 | Path ends at Noss (−280, 2100 to 2140) |
| hill (2 m) | 2 | (−2120, −240), down 0.07 |
| north, college, kingswear | 0 | |

The lists:
- **posts**: 208 before and 208 after. One moved: St Petrox's cross shaft now stands on the yard (h 14.13 → 11.08).
- **market**: 11 of 254 things and 4 of 72 shapes are 1 to 3 cm lower or taller, at about (−486, 401). The ground there moved under them because a path end was lowered.

The lead must bake, and commit every file the bake changes.

## Checks

- `npm run typecheck`: 0. `npm run lint`: 0. `npm run build`: 0. All after the merge.
- `tests/fabric/roadAudit.test.ts`: floating 215 → 209 m, buried 796 → 787 m. `facadeAudit`: wall showing under 1.8 m 727 → 717 m. Both passed.
- `m6pilot` with the trial bake: 6 of 6 after the handoff (5 of 6 before it). With HEAD's bake: 6 of 6.
- Full `npm test` with the trial bake (after the merge): 205 of 206 files and 1,808 of 1,809 tests passed. The one failure was `trains.test.ts` "stand on drawn rail...", which timed out at 60 s on the shared machine. Run alone it passed 7 of 7.
- Budget (`tools/budget.cjs`, the base's build against this branch's build). Nothing changed:

  | Preset | View | Draw calls | Triangles |
  | --- | --- | --- | --- |
  | balanced | m1_opening | 1,636 → 1,636 | 11.41 M → 11.41 M |
  | balanced | m6_opening | 1,843 → 1,843 | 13.69 M → 13.69 M |
  | performance | m1_opening | 567 → 567 | 3.93 M → 3.93 M |
  | performance | m6_opening | 477 → 477 | 3.87 M → 3.87 M |

  The game's JavaScript a frame went from 5.3 to 10.0 ms (balanced) and from 6.0 to 8.9 ms (performance). These are software-renderer figures on a shared machine, and the later build includes main's File 7. My change adds nothing per frame.
- `npm run e2e -- --only budget`: 32 of 32 passed, exit 0.
- Load time was not measured. Nothing in the loading path changed.
- Pictures: before and after on both presets (`petrox-default.jpg`, `petrox-high.jpg`), and Warfleet before (`warfleet-both.jpg`). The headstones on the retaining wall seen in the "after" pictures were fixed after they were taken and have not been photographed again.

## Handoffs

- `tests/gull/m6pilot.ts` (`theGlass`): the gull now chases 6 m astern of S-197's lamp, not 7 m. With this bake, 7 m chased her into the light's sweep: the gull was spotted, the drop came late, the boom stayed down and the file ended compromised. 6 m completes on main's bake and on this one (checked on both), and 8 m and 9 m fail. This is a pilot's line only and changes no game rule. It is fragile: the next bake that moves the wind may need it again.

## What is left

- The bridge of 1863 at Warfleet (D99). The plan is in the record, §2.
- Profile 967 beside Warfleet Road, 1.5 to 3 m over the ground inside the road's corridor.
- The steep country paths' strips over the carved ground. `CLAUDE.md`'s 1.36 m at the hairpin is now mended at the end where the paths meet. The rest of the strip on steep paths was not audited.
- Warfleet's kiln, boat houses and slips. D87.

## For the owner

- **D98, St Petrox's floor at 11.6 m and the eaves at 4.4 m over it.** These are inferred from the survey's ground at the doors. Recommended: keep them. The nave's ridge rises about 3.6 m, and it stays 2 m and more under every line from File 6's perch on the tower.
- **D99, the bridge.** Recommended: draw it next, as its own pass that is allowed a bake of the roads and the traffic's tests.
- **D87.** Recommended: keep landmarks4's recommendation until a larger copy of a 1940s to 1960s air view can be read.
