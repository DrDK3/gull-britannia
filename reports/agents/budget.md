# Budget: a cheaper frame, the same picture

Agent `budget`, branch `agent/budget` (main merged at 0384655). Figures and tables: `docs/perf/budget-before.md`,
`docs/perf/budget-after.md`.

## What changed

Balanced at the eight survey views: draw calls 1069–1600 → 813–1263 (down 18 to 26%), triangles 11.1–13.4 M →
6.25–8.20 M (down 35 to 46%). Mission openings: m1 2116 → 1633 calls and 17.0 → 10.9 M triangles; m3 2212 → 1725 and
17.7 → 12.1 M. Performance: triangles down 9 to 18% at every view; calls within 6% of before (down at seven views,
up by 10 to 26 at the other seven).

The cuts, biggest first. All are drawing only.

| Cut | Where | Saved (Balanced, mean of 14 views) | Picture |
|---|---|---|---|
| Shadow casters drawn only where their shadow can land in view (capsule down the sunlight against the view's slice; the water's mirror counted; cars culled one by one) | new `src/render/shadowCull.ts`; `src/render/sunlight.ts`; one line in `src/gull/view/gullScene.ts` (mirror on when the reflection is) | cascades: 7.8–9.2 M → 3.3–4.7 M triangles at the survey views; cars 567 k → 225 k; lying boats 98 → 47 calls | identical within noise |
| Town-wide merged meshes in quadtree tiles of ≤ 30,000 triangles (same triangles, order, material, name) | new `src/render/tiles.ts`; end of the `DartScene` constructor | roofscape 1.75 M → 0.62 M triangles (6 → 50 calls); landmark details 243 k → 145 k | identical within noise |
| Near woods in 200 m blocks, Balanced only | `src/render/trees.ts`; `blocks:` in `dart.ts` | woodland 6.10 M → 3.61 M triangles, 347 → 332 calls (with the shadow cut) | identical within noise |
| The Boat Float's ninety boats in two BatchedMeshes, placed only when the water level changes | new `src/render/batch.ts`; `src/render/boatfloat.ts` | at m1's opening, 91 calls in the view and 91 in the reflection → 2 and 2 | identical within noise |
| The 1967 superyacht not built at all (the lead's note) | `src/render/mosaique.ts` (`withYacht`); `dart.ts` | 64 geometries, about 3 MB, her flags' and lights' work per frame | she was hidden already |

**Pictures.** Balanced, frozen game, same camera, 640×360, before against after, all 14 views
(`docs/perf/budget-pictures.txt`): largest difference 13 of 255 in one channel (single pixels at tile seams), mean
under 0.01, no pixel over the threshold of 24. Nothing above noise, so no pairs are kept. One cut that showed was put
back: far-shape stand-ins casting the near trees' shadows into the far cascade (speckle of up to 17 of 255 on distant
woods; `castOnlyInto` in `shadowCull.ts` stays, unused, for a later look). A trap for the next person: pictures
compare only between runs that visit the same views in the same order, because the water's ripples move on with each
frame drawn (a subset run differs from a full run by up to 2.6 on average).

**The bake is unaffected.** `src/gull/view/heightCapture.ts` draws `dart.fixed` from overhead with an override
material and shadows off. Shadow culling only acts on a shadow camera's frustum, so it never runs. The tiles keep the
same triangles, material and name as the mesh they replace, so the same heights are drawn and the name-based skips
still apply. The woods and the Boat Float's boats are not baked. The yacht is in the floating group, which is not
baked. `public/geo/collision-*` is untouched, and nothing in `src/gull/game/` changed.

**Dressing.** The new `dressing` and `dressing-solid` groups (5 calls, about 80 k triangles at most) are under the
same generic rules: each mesh casts into a cascade only if its shadow can land in that slice of the view, and none
crosses the tiling threshold (30,000 triangles, 200 m). A 36 m banner costs a cascade only when its shadow is in it.

## The guard and the tools

- `tests/e2e/budget.e2e.cjs` (in `npm run e2e`, its own CI job): s05, s08, m1 and m6 on Performance and Balanced at
  480×270, caps about 10% above the figures now, a floor on what the view draws, three cascades on Balanced, no page
  or shader errors. 311 s here. 30 of 30 checks pass locally. It loads with `?play`: a window under 560 px now gets
  the landing page and the game never starts, which is why it timed out on CI before (fixed in the last pushes; the
  CI run on the final commit was not in when this was written).
- `node tools/budget.cjs <url> <out.json> [balanced|performance] [views|survey|missions|all]`: per pass and per group
  calls and triangles, cascade membership, programs, memory, culling, and the game's JavaScript per frame.
  `SHOTS=<dir>` takes pictures with the HUD hidden. `tools/budget-table.cjs a.json [b.json]` prints the tables, and
  `tools/budget-compare.cjs <before> <after> <diffdir>` compares pictures (no dependencies). One line added to the
  command table in `CLAUDE.md`.

**Vendored files touched** (each marked `// Gull Britannia`): `src/render/sunlight.ts`, `dart.ts` (three lines:
tiling at the end of the constructor, `blocks:` for the woods, the yacht flag; not restructured), `trees.ts`,
`boatfloat.ts`, `mosaique.ts`. New: `shadowCull.ts`, `tiles.ts`, `batch.ts`. No new dependency.

**Tests**: typecheck, lint, 616 unit tests pass (new `tests/gull/shadowCull.test.ts`, `tests/gull/tiles.test.ts`).
No shader warnings in any run. Time to the title is unchanged: 12.7 s median here against 12.3 s for main (runs from
11.5 to 13.9 s on a shared CPU).

## Not met, and why

The targets were under 900 calls and under 6 M triangles at the survey views on Balanced. Calls are under 900 at three
of eight (813, 889, 899), and triangles are 6.25 to 8.20 M. What is left is mostly real: the view itself draws
2.7 to 3.7 M triangles and 365 to 665 calls (woods 1.07 M, terrain 0.58 M), and the far cascade 1.5 to 2.6 M. Getting
further needs a change of look, or more work than was left:

- **Woods** (3.6 M of the remaining triangles): the near shape (188 triangles a broadleaf) out to 850 m. A shorter near
  distance, or a middle shape, would save most of a million in the view; it would show, a little, at the edge.
- **Far cascade** (1.5 to 2.6 M): terrain and woods casting into the cascade read from 400 m to 1.1 km. Casting
  the far-shape trees there showed as speckle; a smaller far distance changes distant shadows.
- **Reflection** (450 to 620 calls, 2.9 to 3.7 M triangles on the calm openings): a second full drawing of the scene.
  The water shifts reflection samples by up to a quarter of the picture, so proving that a cull there is invisible is
  hard; I did not try. A cull by "can this be seen in the water at all" (behind the land, above the view's mirror) is
  the next big saving.
- **m6** (a high view over the whole town) has 1792 calls against 1560 before (the tiles and blocks cost calls where
  nothing can be culled) and 1.3 M fewer triangles. It is in the guard so it cannot grow.

## What this machine cannot tell

Frame time on a real graphics card. Every count here is exact, but the time per frame here is a software renderer's.
The JavaScript inside `renderer.render` is about 12 µs a call on this shared CPU, so the calls saved are about 3 to
6 ms of CPU a frame here; on a desktop, perhaps a third of that. Someone with a card should open `?debug` at s05 (or
fly over the Embankment) on main and on this branch and compare the frame rate.

## Proposal: a middle step before Performance

From the per-pass figures: on Balanced the reflection is 450 to 620 calls and about 3 M triangles when drawn, and the
far cascade 210 to 330 calls and 1.5 to 2.6 M at the survey views. A "Balanced, light" step that keeps the three cascades but draws the
far cascade every other frame (shadows that far move slowly), and the reflection at half resolution without the
woods and terrain beyond 1 km, would bring m1 from about 1630 calls and 10.9 M triangles to roughly 1150 and 7 M, while
keeping near shadows and the mirror. That is a look change, so it is the owner's decision.

## For the owner

- Whether to accept a small look change for the next steps above (near-tree distance, the reflection cull, a middle
  preset).
- The guard's caps are in `tests/e2e/budget.e2e.cjs`. A change that raises the cost fails it; raise a cap only with a
  line in the report saying why.
