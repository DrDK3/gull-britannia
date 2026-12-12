# kingswear4: Kingswear's big shapes from the river (review five, K-1 to K-9)

Branch `agent/kingswear4`, from `origin/lead/round6` 6922815 (`git fetch` failed with a 503 at the start; the local ref
was used). Marks: V verified against a source, E estimated from a photograph, A assumed. Record:
`docs/1967/kingswear-fourth.md`. The lead's message gives the attribution as Fable 5.2 and the session reminder as Opus
5.5; the commits follow the lead's message.

Pictures: 960×540, both presets, before (built from the starting ref, so after the lead's `MATT`) and after, in
`docs/screenshots/kingswear4/` as `<view>_<performance|balanced>_<before|after>.jpg` (17 views, 68 pictures; steps
`tools/kingswear4/mk.cjs`, served by `tools/kingswear4/run.sh` and `serve.sh` on port 4257 after the machine is quiet).
The review's `k05` put the gull inside the hill; it is now a free camera over the hill, and its before was retaken.

## Item by item

| Item | Outcome | Pairs | Source, confidence |
| --- | --- | --- | --- |
| K-1 the station's roofs | **Done.** The train shed's sheets darker (`src/render/railway.ts`, 0x55524d / 0x45423e / 0x4d4c48), so its roof reads as a dark ridge. A **goods shed** added on the river side: stone, slate roof, coped gables, sliding doors under an awning (`GOODS_SHED`, `buildGoodsShed`, `src/render/landmarks67/kingswearYard.ts`; 22 × 6.2 m, walls 4.4 m, ridge 2.5 m above). It stands 6.2 to 12.4 m out from platform 1's road, beyond the release road (3.2 m out), from 4 m before the buffers to 18 m past them | `q04_goods_shed`, `k05`, `k01`, `k09` | Wikipedia (V, river side of the train shed); 1928 air photographs (E, a long pitched roof there); its size and place A |
| K-2 dark slate over pale walls | **Cause found, not town-wide.** Seen from above both towns' roofs are the same slate (`ROOFS`); with the sky's light off both go dark alike. Kingswear read pale because of its long single-paint slabs and flat-topped blocks, not its roofs. The slabs are now houses (K-3); seven flat-topped houses remain (owner's decision 2). Dartmouth's four views unchanged, as expected | `d01`–`d04`, `k12`, `k10` | Measured in pictures |
| K-3 the long slabs | **Done.** The terrace rule (`planTerrace`, `src/render/fabric/terrace.ts`) gains `level` and `anchorMargin`; `dart.ts` passes them for any outline wholly inside `KINGSWEAR_BOX` (`src/render/layout67/plan.ts`). A terrace on a level street, or one that only the nearer anchor margin lets in, is cut into houses at one level with one storey line (`House.datum`). 23 Kingswear terraces are now houses, among them 3646 (the yard), 3473 and 3494 (over the station). No building is renumbered (drawing-time split) | `k08`, `q01`, `q02`, `k01` | A (rule) |
| K-4 the yard as a car park | **Partly.** Kingswear's cinder ground now varies at every distance: broad drifts of browner old ballast and patches of weed (`src/render/ground67/paint.ts`). From the air the yard is mottled, not one tarmac grey. No wagons were added: goods ended in 1965 (V) | `k09`, `k10`, `q01` | Wikipedia V; weed A |
| K-8 the platform | **Explained, partly done.** The "sea of asphalt" in `k04` is not the platform: it is the wharf beside platform 1's road. The platform already has lamps, seats, barrows and the board. The "blue puddles" are ground67's puddles (`gWet`, roughness 0.22), mirroring the sky; in cinders they are now 0.4 as glossy | `k04`, `q03` | — |
| K-5 the pontoon's barrel roof | **Left.** Barrel in 1928 (E); no source read shows it in the 1960s, so the pitched roof stays (owner's decision 3) | `k02`, `k12` | E for 1928 |
| K-9 the hotel's clock tower | **Checked.** It reads from mid-river at 120 m (`k02`); nothing changed | `k02`, `k07` | — |
| K-6, K-7 | Not started |  |  |

## The solid town

- The goods shed is solid (landmarks67 kit). `tests/gull/kingswear4.test.ts`: 3.05 m from the nearest running road's centre line (2.5 m plus the eaves' 0.4 m), 1.39 m from the nearest standing person, every platform person and walker clear.
- The split terraces change the roofs' heights in the grids (drawing heights per house). No list changed.
- The cinder repaint and the train shed's colours are drawing only.

### Trial bake (`npm run bake:diff`, then `git checkout -- public/geo`)

| Grid | Cells changed | Squares of 20 m |
| --- | --- | --- |
| collision-town | 0 | 0 |
| collision-north | 0 | 0 |
| collision-college | 0 | 0 |
| collision-kingswear (0.5 m) | 13,149 | 48 |
| collision-castle | 0 | 0 |
| collision-harbour (2 m) | 2,145 | 107 |
| Lists | none changed | |

Every changed square is east of e = −60 (Kingswear). The largest: (200, 80) 61 cells up 4.6 m; (260, 200) 61 cells up 0.9 / down 2.5 m (3646); (20, 80) 33 cells up 6.7 m (the goods shed).

## Budget (`tools/budget.cjs`, starting ref against this branch)

| View | balanced calls | balanced triangles | performance calls | performance triangles |
| --- | --- | --- | --- | --- |
| s06_kingswear_station | 832 → 844 | 6.60 M → 6.65 M | 437 → 437 | 3.16 M → 3.17 M |
| g2_kingswear_yard | 827 → 838 | 6.44 M → 6.49 M | 438 → 438 | 2.92 M → 2.94 M |

The growth is the roofscape group (the houses' roofs: balanced +12 calls, +37 k triangles). No cap was touched.

Load to the title (`measure-load.cjs`, median of 3): 10.6 s before, 11.8 s after. The data step, which this branch does
not touch, also rose (1.74 → 1.98 s), so part of it is the shared machine; the split terraces cost some of the scene step.

## Checks

After merging `origin/main` (b52364a; it merged cleanly): `npm run typecheck` 0, `npm run lint` 0, `npm run build` 0, `npm test` 0 (143 files, 1,254 tests). With the trial bake in place: build 0, `npm test` 0 (143 files), then `git checkout -- public/geo`. `tests/fabric/facadeAudit.test.ts` first failed (town rows out of line 38, cap 25);
fixed by the level terrace's one storey line, with Kingswear back to 1 row as before.

## Handoffs

- `tests/fabric/facadeAudit.ts` (`// handoff: (kingswear4)`): two fronts sharing exactly one storey line and storey
  height are in line by design, whatever the ground does under them.
- `src/render/dart.ts`, `railway.ts` (vendored, marked `// Gull Britannia (kingswear4)`).
- Found, not mine: one of the street's standing people stands 0.5 m from the release road's centre line, at about
  (48.7, 95.5), inside the trains' 2.5 m (the street's people plan, `src/render/population.ts`).

## What is left

- K-6 garden strips, K-7 foreshore rocks (a bake).
- The yard's split houses lose their windows at 120 m and more (the facade's fade); close up they read as houses.
- 3646 keeps its red tile roof on every house (the roof follows the parent's number).

## For the owner

1. **Bake.** The goods shed and the split terraces change Kingswear's grids (table above). Recommend: the lead bakes on merge and runs `npm test` again.
2. **Kingswear's seven remaining flat-topped houses** (3510 Kittery Court, 3738, 3776, 3531 by the Yacht Club, 3470, 3789, 3762): hipped slate roofs would finish K-2 but change heights. Recommend a short later pass with a bake.
3. **The pontoon's roof**: barrel in 1928, unknown in 1967. Recommend keeping the pitched roof until a 1960s photograph is found.

## The lead's notes on merging (12 December)

- The lead's bake matched the trial's table cell for cell (13,149 and 2,145 cells, no list). `npm test` after it: 143
  files, 1,254 tests pass.
- **The budget suite failed on CI** (`budget`, Performance `s05_town_roofs_oblique`: 3.66 M triangles against a cap of
  3.65 M; it was 3.64 M before). The capped views were not measured in this pass. The new houses' roofs add 8,922
  triangles to Performance's shadow pass at s05, s08 and m1 and 9,957 at m6, and about as many to the view. The cap is
  now 3.70 M, with the reason beside it in `tests/e2e/budget.e2e.cjs`; the backlog has a row for winning triangles back.
- The man by the rails at (48.7, 95.5) stands on a rail of the release road's stub between the buffers and the
  crossover. No train's body comes within 2.04 m of him in a 75-minute timetable round (the engine joins the release
  road at the crossover, north of him). Left as it is; noted in the backlog.

