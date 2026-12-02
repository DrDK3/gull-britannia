# Landmarks agent: Dartmouth and Kingswear as themselves, June 1967

Branch `agent/landmarks`. Research first (`docs/1967/landmarks.md`: 21 places ranked, positions in the game's frame,
form, colours, 1967 differences, sources, confidence, labelled assumptions), then the models.

## What changed

**Modelled as themselves** (all 1967-only, in `src/render/landmarks67/`, one merged vertex-colour mesh, one lettering
mesh with one canvas texture, and the unit's meshes):

- **The Butterwalk** (`butterwalk.ts`), on its four footprints in Duke Street: granite piers and the walk under the
  jettied first floor, carved brackets, mullioned windows, slate-hung second floors on the eastern pair, four attic
  gables with bargeboards and finials, stacks on the party walls, DARTMOUTH MUSEUM board.
- **The bandstand** (`bandstand.ts`), Royal Avenue Gardens: octagonal plinth and steps, iron columns, balustrade,
  lead roof, drum, dome and pinnacle.
- **Kingswear station** (`kingswear.ts`): boarded booking office with hipped roof and toothed canopy, BRITISH RAILWAYS
  / KINGSWEAR STATION board; two KINGSWEAR running-in boards on the platform; a GWR-type hipped signal box at the
  country end; a green three-car Class 116 unit at the platform (reuses File 5's `buildM5Prop({kind:'dmu'})`).
- **Royal Castle Hotel** (`details.ts`, through a new `kit` extra in `landmarks.ts`): the two first-floor bows,
  machicolation corbels under the battlements, string course, plinth band, flagstaffs (no roof stacks: File 3 nets that roof).
- **Old Custom House (No. 4) and Custom House (No. 3), Bayard's Cove**: pilasters, plat band, pediment over the centre
  bays, eared door with segmental hood and 1739; No. 3 with its canted bay, door, H.M. CUSTOMS AND EXCISE board, and a
  stack exactly at File 1's chimney perch (−325, 60), top 16.0 m.
- **Royal Dart Hotel**: the name back on the fascia (ROYAL DART HOTEL) and a slate roof (the zinc is today's).
- **Newcomen engine house**: plain grey rubble look and its 1963 plaque.

**Lettering that states place and year**: BRITISH RAILWAYS and DARTMOUTH on Dartmouth station (the booking office
without trains); KINGSWEAR; BOROUGH OF DARTMOUTH · LOWER FERRY tariff board (2s 6d a car, 3d on foot) and DARTMOUTH
BOROUGH COUNCIL on the Kingswear slip; DARTMOUTH FLOATING BRIDGE · PHILIP & SON LTD at the Higher Ferry; a harbour
master's NOTICE by the passenger landing. Boards find open ground near each slip, clear of every footprint (tested).

**Studio**: `landmarks67.html?show=butterwalk|castle|bayards|bandstand|newcomen|station|kingswear|signal&view=street|gull|top`
(dev server only, not in the build). Prints draw calls and triangles; `window.__studio67` for scripts.

**Names**: `names.ts` holds the 1967 names (Royal Dart Hotel, Market Inn, ...) but nothing uses it yet: the game shows
no place labels (`showLabels: false`).

## Handoff edits outside my files

`src/render/dart.ts` (fabric's), three lines, each marked `// handoff: (landmarks)`:
1. import `MODELLED_67, buildLandmarks67` from `./landmarks67`;
2. `MODELLED_1967` (from `MODELLED_67`): in 1967 only, the town's building loop skips those footprints;
3. after Bayard's fort: `if (this.input.era === '1967') this.fixed.add(buildLandmarks67({...}).group)`.

Also `src/render/landmarks.ts` and `royalDart.ts` (mine by the brief), marked `// Gull Britannia:`.

## Verification

- `npm run typecheck`, `npm run lint`, `npm run build`: pass.
- `npm test`: 494 passed in 49 files (489 in 48 before). New: `tests/gull/landmarks67.test.ts` (each modelled place
  matches one footprint; builds without a document, under 25 000 triangles and 6 meshes; no ferry board inside a
  building; File 1's chimney stays at (−325, 60); the lettering atlas packs without overlap).
- Cost, software renderer, 640×360, survey views, main → this branch:

  | View | Performance calls | Performance triangles | High calls | High triangles |
  | --- | --- | --- | --- | --- |
  | 01 | 609 → 614 (+0.8%) | 3 179 508 → 3 208 332 (+0.9%) | 1289 → 1300 (+0.9%) | 9 523 332 → 9 585 764 (+0.7%) |
  | 05 | 544 → 547 (+0.6%) | 3 264 792 → 3 288 764 (+0.7%) | 1202 → 1209 (+0.6%) | 10 791 207 → 10 843 935 (+0.5%) |
  | 06 | 395 → 400 (+1.3%) | 2 484 198 → 2 513 022 (+1.2%) | 1061 → 1074 (+1.2%) | 8 889 463 → 8 956 773 (+0.8%) |

  Budget was +8% calls, +25% triangles. landmarks67 itself is about 14 000 triangles.
- Load to title (`tools/measure-load.cjs`, 3 runs, shared CPU): main median 24.1 s (36.3, 24.1, 22.3), branch 22.4 s
  (19.7, 22.4, 25.3). No measurable increase; the noise is several seconds.
- Screenshots: `docs/screenshots/1967/landmarks/` (960×540 JPEG q82): L01–L12 landmarks from street and gull height,
  and survey views 01, 02, 05, 06, 14, 16, each `_perf` and `_high`. Steps: `tools/landmarks67shots.json` (landmarks),
  `tools/landmarks67measure.json` (cost).
- CI on `agent/landmarks`: 730fcb9 green (all suites). The earlier run's `launch` failure (save download timeout)
  also failed on the docs-only commit d05eae3, so it is not from this work.
- Perches: the grids are not committed, so in this branch every perch still meets main's grids. Checked against the
  new shapes: File 1's chimney stack is drawn at (−325, 60), top 16.0 m, as the town's own stack was; the Custom
  House gutter (−320.6, 59) has no new geometry above it; Dartmouth station's roof (−277, 372) is unchanged (lettering
  only on the frieze and valance); the church is untouched; the Royal Castle roof keeps no stacks (File 2 roost and
  File 3 net and roost), flagstaffs only at the front turrets, outside the net's ±8 m.
- With a local bake (build, `bake:collision`, build; grids then restored, not committed): `npm run e2e -- --only
  missions.e2e` 111 of 111 passed, and `npm test` 494 of 494 passed, including the File 1 to 6 pilots flying the real
  town on the new grids. I did not look at each perch from the chase camera on the baked build; the pilots and the
  missions suite are the evidence.

## Bake needed

Yes, after merging (I did not commit grids). Changed shape: the Butterwalk (four gabled houses instead of flat
prisms, the walk cut back under the jetty), the bandstand (domed octagon instead of a prism), the Kingswear booking
office (hipped roof and canopy), the shed-roof footprint at Kingswear (no longer drawn), the Royal Castle (bows,
corbels, flagstaffs), the Custom Houses (pediment, hood, stacks: the File 1 chimney stack stands where the town's
auto chimney stood, top 16.0 m), the signal box, boards and the unit at Kingswear's platform.

## Left, and for the owner

- Not modelled: Pannier Market, Guildhall, the Cherub, Kingswear's St Thomas, the castle lighthouse (ranked 15–21).
- Dartmouth station keeps today's paint; the 1967 colours are unknown.
- Royal Dart's 1967 fascia colour is unknown (navy assumed).
- Ferry tariffs and wording, signal box position and paints are assumptions (listed in the doc).
- The new looks in `landmarks.ts` (Royal Castle and Custom House details, ROYAL DART HOTEL) apply in any era; the
  game is always 1967, but SailSim's present-day river would show them too.
- Kingswear's train shed (vendored `railway.ts`) reads red-walled from above; its 1967 colours were not in my brief.
- The studio's flat ground makes Bayard's Cove look crowded there; judge it in the game.
