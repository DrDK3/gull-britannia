# Layout agent: what stood where in June 1967

Branch `agent/layout`. Research and sources: `docs/1967/layout.md`. Pictures: `docs/screenshots/1967/layout/`
(before / after / after at `?quality=high`, 640 × 360).

## What changed

1. **Kingswear's goods yard (E-8)**. Area `kingswear-yard` removes Darthaven's 10 sheds, office and stores and their
   service lanes, and repaints the drape as cinders. It adds a wharf siding, a turntable road and a 65 ft pit with its
   bridge, three carriage and yard sidings with buffer stops, three idle opens and a van, and five yard lamps. All of
   it is one merged mesh (about 330 m of track). No garden trees are planted on the yard. The station, the signal box
   and DMU (landmarks agent), the running line and the Lower Contour Road terraces stay.
2. **Mayor's Avenue and the North Embankment (E-11, E-12)**. The clinic is removed by name and *The Cinema* is put
   back on its footprint (gabled, ridge 13 m). The Marks & Spencer plot is tarmac for the wheels agent's buses
   (area `bus-park`). Behind the North Embankment: the paint works as two gabled blocks, the Boatel (flat roof, low
   confidence), a works shed, and a long store on the community greenhouse's footprint. The yards are tarmac. E-7 was
   not attempted.
3. **College Way and the Mount Boone estate (E-6, housing)**. College Way's 1969 line across the valley (west of
   e −490) is removed by name, along with Mount Boone Way and Redwalls Meadow. Area `mount-boone` removes 53 houses
   and garages and returns the ground to fields, with Devon hedgebanks round the area and three between fields.
4. **Gazetteer** (`src/gull/game/places.ts`). New entries: *The goods yard* (Kingswear, r 32), *The bus park* (r 20)
   and *The Cinema* (r 13). `tests/gull/places.test.ts` gained three assertions for them.
5. **Not done**: Sandquay and the 1965 Dart Marina hotel (E-10), Noss (E-9), the Townstal industrial estate, the
   Milton Lane schools, Archway Drive and the other undated estates (listed in `docs/1967/layout.md` §5). E-7 was not
   attempted either.

## Interfaces

- `src/render/layout67/plan.ts` (pure):
  - `AREAS` (ring, ground, was, source, confidence), `clearedAt(e, n, 'buildings' | 'roads')` and `treelessAt(e, n)`.
  - `BUILDINGS_1967`, buildings in the data's own form, appended to `features.buildings` by `features1967`.
  - `MODERN_ROADS` and `modernByName`.
  - The yard: `SIDINGS`, `TURNTABLE`, `WAGONS`, `LAMPS`, and `FIELD_HEDGES`.
- `src/render/layout67/index.ts`: `buildLayout67({ ground, detail, free?, buildings? })` returns one mesh, and
  `stats` with `triangles`, `sidingsM`, `wagons` and `hedgeM`.
- `src/render/layout67/ground.ts`: `drape1967(img, spec)`, which returns a canvas with the areas repainted.
- `src/gull/view/era1967.ts` exports `modernBuilding`, `modernRoad`, `roads1967` and `MODERN_STATIONS` (Greenway Halt
  is gone, as asked for in E-13). `data1967` now filters roads and repaints the drape.

## Handoffs (edits outside my files, each marked `// handoff: (layout)`)

- `src/render/dart.ts`:
  - imports `buildLayout67` and `treelessAt`;
  - adds the layout mesh in the 1967 branch;
  - in 1967, the Woodland `onRoad` callback also returns true on `treelessAt` ground (no garden trees on yards and
    fields).
- `src/app/geoLoader.ts`: `drape` may also be an `HTMLCanvasElement`.
- `tests/gull/era1967.test.ts`: the "fewer than 40 removals" check now leaves out removals by area and counts the
  added 1967 buildings back in. Removals by area are tested in `tests/gull/layout67.test.ts`.

## Verification

- `npm run typecheck` and `npm run lint` are clean. `npm test`: 55 files, 547 tests passed, of which 12 are in
  `tests/gull/layout67.test.ts`. Those check the removals, that nothing new stands inside a kept building, on a kept
  road, in `KEEP_CLEAR` or in the water, the road filter, the drape repaint, and the cost caps.
- **Local bake, run twice** (after items 1–2, and after item 3: build, `bake:collision`, `npm test`, then
  `git checkout -- public/geo/`): all 547 tests pass on the new grids, so the scripted routes hold. No grids are
  committed.
- **Collision areas that change when you bake**:
  - the Kingswear yard, e 105..345, n 150..370 (sheds out; low track and wagons in);
  - Zion Place, (−442, 522) (the roof is higher);
  - the North Embankment, e −289..−256, n 569..716 (works buildings in where the flats were);
  - Townstal, e −1135..−762, n 527..602 (53 buildings out; hedgebanks about 2.4 m high);
  - College Way's corridor from (−1170, 584) to (−495, 729), where the ground is no longer carved.
- **Cost**: draw calls after vs before at the default preset:

  | View | After | Before |
  | --- | --- | --- |
  | Yard k1 | 406 | 421 |
  | Yard k2 | 449 | 444 |
  | m1 | 363 | 379 |
  | m2 | 335 | 343 |
  | m3 | 331 | 345 |
  | t1 | 391 | 405 |
  | t2 | 262 | 260 |

  The worst rise is +1.1%, at yard k2. Triangles are within the noise (for example 3.38M vs 3.37M). The layout is
  one mesh with no texture, built once at load. At detail low it leaves out the sleepers and the hedge tops.
- **CI**: 27780bc (items 1–2) passed. f14133d (everything, with this report) passed every job; Pages publish is
  skipped on branches.

## For the owner to decide

- Whether to bake the collision grids for these changes (the lead's step), and when.
- Uncertain forms that could be checked against photographs: the Boatel, the cinema's front, and whether the yard's
  sidings were still laid in June 1967 (lifting dates were not found).
- College Way's cutting and embankments remain in the terrain model (it is today's survey), but none was visible
  from the air at Townstal.
