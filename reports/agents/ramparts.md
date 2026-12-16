# Agent ramparts: the Kommandatura's defences round the College (O-72)

Branch `agent/ramparts`, made from `lead/ramparts-start`, with `origin/main` merged in twice (ac8cf95, agent `craft`; then 34763dc, the Old Battery's rooms). Research, plan and decisions D125 to D127 are in `docs/1967/college-defences.md`. Pictures are in `docs/screenshots/ramparts/`: `before-*` and `after-*`, on both presets (`-bal` and `-high`), at 960×540, eight views each. The views are listed in `tools/ramparts/mk.cjs`.

## What changed

- **The defences, as one plan.** `KOMMANDATURA` in `src/render/dressing/kommandatura.ts` is appended to the dressing's `ON_GROUND`, and every piece is placed exactly where it is asked for. It has:
  - **The gate** (on the west lawn by the drive's foot): a sentry box, a barrier, a sandbagged post, a bilingual notice (`order-kpp` in `texts.ts`), a flagstaff, a knife rest, an urn and wire.
  - **The parade ground:** two watchtowers, a twin 23 mm gun in a sandbag pit, and two sentry boxes before the stair.
  - **The river bank:** a watchtower over it.
  - **The playing fields:** a watchtower, a gun pit, a signals cabin with a 15 m mast, and wire.
- **Two new dressing kinds**, `gunpit` and `aerial`, in `src/render/dressing/build.ts`, with `GUNPIT` and `SIGNALS` exported. Their bags, mount, seats and cabin are solid (`SOLID_KINDS`). The wheels, barrels, magazines, mast detail and guys are drawing only, and the aerial's mast is a post (`piecePosts`). They go into the dressing's existing meshes, so they add no draw call.
- **Sentry boxes at the College have no bicycle.** A sentry box asked with `v` 1 is drawn without one. A bicycle is about 3,400 triangles, and leaving it off keeps the dressing under its 60,000-triangle test.
- **Twelve men**, `COLLEGE_GUARD` (`src/render/period/collegeGuard.ts`, group 9,000,000):
  - They follow a fixed plan on no random stream, the same on both presets, appended after the market folk in `src/render/population.ts`.
  - Each answers a gull only by pointing or saluting.
  - The garrison's loop, which mans every sandbagged post and urn, now skips the estate and the gate.
- **The parade ground's kerb and paint** (`paradeMarks`, `src/render/green/townGreen.ts`): a granite kerb, a white line inside it, the markers' line with spots every 3 m, and a dashed centre line. They are drawing only, in the existing `college-grounds` mesh.
- **Tests.**
  - New: `tests/gull/kommandatura.test.ts`, 6 tests: placement, the baked ground under every footprint, and the clearances (roads, files, File 6's way, the cricket field, the trees, the clock tower, the mast, the saluting base, the tank). The men are held to the baked ground, to being last of the list, the same on both presets, and to answering by pointing or saluting only.
  - `tests/dressing/plan.test.ts`: the counts are updated (sentry boxes 4 → 7; barriers, poles and towers 20 → 27).
- **Tools:** `tools/ramparts/run.sh` (pictures) and `budget.sh`, both of which wait until no other browser has run for 20 s.

## Handoffs (files outside my brief)

No `// handoff:` comments are in code. These changes outside my brief are marked by an agent-ramparts comment:

- `src/render/population.ts`:
  - the College guard is appended to the standing list (it is now its last);
  - the garrison loop skips the estate and the gate box.
- `tests/gull/permits.test.ts`, `lookouts.test.ts`, `folkBand.test.ts`: each subtracts `COLLEGE_GUARD.length` in its tail-index sum.
- `tests/dressing/plan.test.ts`: counts, as above.
- `src/render/dressing/build.ts`, `plan.ts`, `texts.ts`: the new kinds, the sentry box's `v` 1, the KPP notice.

## Verification

- **Checks:** `npm run typecheck` 0 and `npm run lint` 0, before and after the merge of `main`.
- **Unit tests, without the bake:**
  - Each alone, all exit 0: `tests/dressing` (the whole folder), `kommandatura`, `garrisonPosts`, `lookouts`, `folkBand`, `permits`, `ensigns`, `college`, `townsfolk`, `battery`, `story`, `text`, `peopleTown`, `tankPatrol`, `jets`, `helicopters`, `m4pilot`, `filesFeet`, `streams`, `monuments`, `platformFolk`, `m6`, `sitting`, `people`, and `tests/green`.
  - After the merge: 11 files and 82 tests passed.
- **Budget (`tools/budget.cjs`), `main` ac8cf95 → this branch:**

  | view | balanced calls | balanced triangles | performance calls | performance triangles |
  | --- | --- | --- | --- | --- |
  | m1_opening | 1584 → 1585 | 11.30 M → 11.36 M | 573 → 573 | 4.05 M → 4.07 M |
  | m6_opening | 1843 → 1843 | 13.69 M → 13.74 M | 481 → 481 | 3.96 M → 3.99 M |
  | s05_town_roofs_oblique | 945 → 945 | 8.72 M → 8.76 M | 414 → 414 | 3.64 M → 3.66 M |

  - That is about 60,000 triangles over all passes and one draw call at File 1's balanced opening, the planned amount.
  - Most of it is in `dressing-solid`, which every shadow pass draws: its mean over the three views went from 35k to 60k.
- **`npm run e2e -- --only budget`:** 32 of 32 passed, with no cap raised:
  - m1 balanced: 11.36 M of 11.65 M, and 1585 of 1750 calls;
  - m6 balanced: 13.74 M of 13.90 M;
  - s05 balanced: 8.58 M of 8.80 M;
  - performance: m1 4.07 M of 4.20 M, s05 3.59 M of 3.65 M.
- **Load time (`measure-load`, 3 runs, median to the title screen):** `main` 20.4 s, this branch 22.0 s. The machine was shared with other agents' browsers, and the dressing's build is a few milliseconds, so this is noise.
- **Pictures:** I looked at them.
  - From the air, the parade now has its towers, the gun pit, the boxes and a white edge line.
  - At 1.8 m on the parade, the towers stand at each end and the boxes by the stair.
  - At the gate, the red and white barrier and the notice stand by the steps.
  - On the fields, the signals mast shows against the sky.
  - From the river, almost nothing of this shows, because the town and Sandquay's hill hide the College.

## Trial bake (not committed; `public/geo` restored)

`npm run build`, `bake:collision`, `bake:diff`, then `build` again; all exited 0. It was run twice, on `main` at ac8cf95 and again after merging 34763dc, and both runs gave the same table.

```
collision-college.i16z: 225 cells of 0.5 m changed, in 10 squares of 20 m
  (-580, 980) 52 up 6.48 | (-660, 940) 43 up 6.48 | (-600, 960) 41 up 1.01 | (-600, 980) 33 up 6.25
  (-640, 940) 16 up 6.32 | (-640, 960) 15 up 2.42 | (-620, 980) 14 up 2.43 | (-660, 920) 6 up 6.17
  (-620, 960) 4 up 2.40  | (-640, 920) 1 up 6.01
collision-harbour.i16z: 69 cells of 2 m changed, in 20 squares of 20 m
  (-600, 960) 7 | (-500, 980) 7 up 6.44 | (-600, 860) 6 up 2.11 | (-880, 920) 6 | (-580, 980) 6
  (-900, 920) 5 | (-600, 980) 5 | (-660, 940) 4 | (-1040, 920) 3 | (-1020, 920) 3 | (-640, 960) 3
  (-580, 840) 2 up 4.97 | (-580, 860) 2 | (-640, 940) 2 | (-880, 1000) 2 | (-860, 1000) 2
  (-660, 920) 1 | (-620, 960) 1 | (-620, 980) 1 | (-520, 980) 1
  every change is up; nothing went down
town, north, kingswear, castle, range, hill, creek: 0 cells
294 cells changed in all.
collision.json: "posts" 208 -> 214 (the flagstaff, the signals mast and the towers' staffs)
```

- Every change is in the estate or at its gate.
- The changes up by 6 m or more are the watchtowers.
- The 4.97 m change at (-580, 840) is the barrier's raised pole: the barrier kind draws its pole up, and the pole is solid.
- **`npm test` on the first trial bake:** 214 of 215 files and 1862 of 1864 tests passed. The two failures were in my own `kommandatura.test.ts`:
  - its check of the ground as baked read my own baked pieces;
  - it compared a man under the post's roof to `footAt`, not `groundAt`.

  The fixes:
  - the test now looks past cells its own solid pieces may fill (`ownCell`) and uses `groundAt` for the men;
  - the signaller moved from 1.5 m to 2.6 m before his cabin's door, out of the cabin's 2 m cell.

  On the second trial bake, `kommandatura`, `carriage`, `passages` and `townsfolk` pass (51 tests). Unbaked, `kommandatura`, `lookouts`, `permits`, `folkBand` and `tests/dressing` pass (53).
- **For the lead's bake:** commit all seven files the bake changes (`collision-college`, `collision-harbour`, each with its `-cover` and `-drop`, and `collision.json`).

## What is left, and what is wrong

- **The College is nearly invisible from the river**, and none of this changes that. A tower or flag high on the front's ridge would show, but the ranges are not mine.
- **The grounds' fidelity is only part done.** The parade's kerb and paint are drawn. Still to do:
  - the drive's lamps (posts: a bake) and its kerb;
  - seats (benches are solid and placed by the people's plan);
  - a cricket pavilion (a building: a bake).
  - The pitch's creases and stripes were already drawn by agent `grounds`.
  - The terrace still reads as flat white blocks; that is `college.ts`, not mine.
- **Shadows of small things.** The dressing's meshes are not given to `castOnlyInto` or `castWholeOnlyInto`. The wire and the gun's barrels cast into all three shadow maps along with the rest of the dressing. That is the dressing's existing behaviour, and I did not change it.
- **Garrison vehicles.** None are drawn in the grounds. The five lorries before the arcade are the existing `GARRISON_MOTORS`.

## For the owner

- **D125:** the gate stands on the lawn west of the drive, not across it, because the avenue's crowns are solid. If you want a barrier across the drive itself, either the first trees go (a bake) or the barrier is drawing only.
- **D126:** the guns are twin 23 mm guns of 1960, manned and never fired.
- **D127:** the guard is twelve men who only point or salute. Should a file one day play here, they could raise the alarm.
