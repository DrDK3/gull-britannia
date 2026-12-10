# kingswear2: Kingswear and its station, put right for June 1967

Branch `agent/kingswear2` (from `main` 4ea524e, merged with `main` a30fa71). Backlog row O-1.
Every statement below is marked V (verified against a source), E (estimated from a source) or A (assumed).

## 1. The audit (`docs/1967/kingswear-audit.md`, committed first, fa15fe5)

Sources: the OS six-inch sheet of about 1960 and the 25-inch sheet of 1904 (National Library of Scotland tiles, read, not copied), the list entries for the station (1308783) and the Royal Dart Hotel (1146644), Wikipedia and search extracts. Historic England, geograph, rmweb, railcar.co.uk, disused-stations and Britain from Above were refused here and were not got round.

| | Count |
| --- | --- |
| Footprints in today's data in the Kingswear box | 171 |
| Already taken out for 1967 before this work | 12 |
| Drawn | 159 |
| On the c.1960 sheet in the right place (V) | 121 |
| On neither sheet: later houses (E) | 38 |
| Missing: the terrace end under Marina View Apartments (V on both sheets) | 1 |
| Unknown | 2 (3580, perhaps the goods shed; 3713) |

Types: the Royal Dart Hotel was already right (V). The booking office was right but lacked its stacks (V). A chapel (3735, E) and the school (3756, E) were drawn as plain houses. Terrace 3732 above the yard reads as a modern block because of its 15 m blank back wall: that is the fabric's to change (E-26), not mine. Boathouses on the creek are missing (E); the lighthouses were not settled.

### Against the audit's ranked list (§6)

| # | Item | Done? |
| --- | --- | --- |
| 1 | The shed reads as glass | Done: timber shed, matt dark grey sheets, boarded sides |
| 2 | 38 later houses on the hill | Done: out, numbers kept |
| 3 | The pale block over the yard (3732) | **Left**: its back wall is the fabric's (E-26) |
| 4 | The terrace's missing end | Done |
| 5 | Canopy valance; booking office stacks | Done |
| 6 | Chapel and school as houses | Done |
| 7 | Bus stop; yard gates and fences; the wharf's jetty | Bus stop done; **gates, fences and jetty left** |

## 2. The station, part by part

| Part | Before | After | Confidence |
| --- | --- | --- | --- |
| Train shed | Pale glassy roof that mirrored the sky; read as modern glass | Timber shed about 100 ft: dark brown posts and trusses, iron ties and rod bracing, matt dark grey corrugated slopes (0x6b665f, roughness 0.92) with darker laps, a grimy glazed ridge with capping, boarded outer wall and north gable | Form V (list entry); colours E |
| Platform canopy | Plain slab, no valance | Canvas piers, a dark roof, a sawtooth valance on both edges | Valance V (photograph extracts); colour E |
| Booking office | No stacks | Two rendered stacks with caps and pots on the ridge | V (list entry) |
| Bus stop | None | A pole and BUS STOP flag on Fore Street by the entrance, a solid post | Place E; operator unknown |
| Signal box, footbridge, signals, discs | Placed in the landmark file | Moved into the track plan as data; the four ground discs taken out of the four-foot to the sides of the points | Box and footbridge V (sheet); signals and discs A |
| Track | As the map lines | Unchanged in drawing; now named and described (below) | Roads V; which sidings were laid in 1967 E |

Pictures (960×540): `docs/screenshots/kingswear2/` holds before and after of the shed roof (`before-v04…`, `after-v04…` standard, `after-high-v04…` balanced), the hillside (`before-v13`, `after-v13`), the station from above on the balanced preset and the yard from the footbridge. The thirteen views of both sets were looked at: the shed no longer mirrors the sky on either preset. With the first grey (0x8b8a82) the roof still read pale sky-blue from the ridge on the standard preset (`after-v04-shed-roof.png`), so the sheets were darkened to a weathered grey (0x6b665f). The picture after that (`after-v04-shed-roof-darker.png`) is darker but **still blue**: the cast is not the colour but the light. The shed is in `VMAT.canvas`, a plain matt `MeshStandardMaterial` that takes the scene's blue sky irradiance from above, where the town's slate roofs beside it read grey. **Left**: give the shed its own clone of the canvas material with a lower `envMapIntensity` (about 0.35) or a warmer tint, and look again; a change of colour and roughness alone does not do it.

## 3. The track plan as data (for O-2 trains)

`src/render/layout67/kingswearTrack.ts`, pure, no three.js.

- `kingswearTrackPlan(lines, platform?, ground?)` turns the map's railway lines into named `Road`s (`id`, `name`, `line`, `laid1967`, `mark`, `note`): platform 1, platform 2, the release road, the crossover, the wharf-side road, the back siding, the running line to Paignton (cut at n 1400), the second road over the Waterhead bridge, the Hoodown siding and lines. Roads are matched by their ends within 3 m, so a change to the map lines fails loudly in `tests/gull/kingswear2.test.ts`.
- It returns `points`, `buffers`, platform `faces` and `runRound.via` (crossover, release, over-bridge, Hoodown, running): the way a train runs round.
- `SIGNAL_BOX`, `FOOTBRIDGE`, `SIGNALS` (each says what it `governs`), `DISCS`, `BRITANNIA_CROSSING` (Bridge Road at 20.6, 1332.8, two gates).
- `kingswearYard.ts` draws from these, and the test holds drawing and data equal.

## 4. Where a garrison could stand (for O-6)

`KEEP_CLEAR` in the same file: places the trains, passengers and the gull need, so a sentry stands beside them, not on them: the forecourt (33, 58) r 4, the south and north ends of the platform, both ends of the footbridge and the yard gate (196, 176) r 3. Good places to stand (E): the forecourt's kerb by the bus stop, the footbridge's shore stair, the yard gate, the signal box steps. The plan SVG (`docs/1967/kingswear-plan.svg`) draws points, buffers, discs and the kept-clear circles.

## 5. The village

- 38 later houses taken out (`KINGSWEAR_LATER` in `src/render/layout67/plan.ts`, applied by `era1967.ts` with numbering kept, as `keepNumbers` does), so no other building's look changes. Drawn at Kingswear: 159 before, 122 after (121 kept plus the terrace end). The town's count in `tests/gull/sandquay67.test.ts` is now `5313 - KINGSWEAR_LATER.length + …`.
- The terrace end under Marina View added (`kingswear-terrace-end`, slate, gabled).
- The chapel and the school drawn as themselves (`src/render/landmarks67/kingswearPlan.ts`).
- The creek: Kingswear's marina is not in the 1967 scene already (era1967); nothing further drawn.

## 6. What was not found

The shed's paint (photographs refused); whether its sides were boarded to the ground; which sidings were lifted by 1967; the yard's entrance; whether 3580 was the goods shed; the shops in the Square; the bus operator; signal positions (assumed from a branch terminus of the period).

## 7. Trial bake

Build, `bake:collision`, `bake:diff`, build, `npm test`, then `git checkout -- public/geo` (nothing of the grids committed).

- `collision-kingswear`: 22 274 half-metre cells in 52 squares of 20 m, all between e 60 and 260, n −60 and 160. The largest: (200, 140) 1358 cells (the terrace end, up to +12 m), (180, 140) 256 cells up 14 m, and the removed houses (down 6 to 8 m) along Fore Street and the hill.
- `collision-harbour` (2 m): 3842 cells in 131 squares, all inside e 100 to 400, n −140 to 280, the same changes at coarse scale.
- `collision-north`: 1 cell at (−320, 1160), up 0.72 m. Not my work; probably someone else's change on main.
- Town, college, castle: no change.
- Also a lot of +2 to +10 m changes: trees and gardens where the later houses stood (E: the planting avoids buildings).
- With the baked grids, `npm test`: 1017 of 1017 passed.

**The lead must bake after merging.** The survey station `kingswear-station` stands on the shed roof; its roof height is unchanged, and the gull stands on it in v04 on both presets.

## 8. Budget and load

`node tools/budget.cjs`, balanced preset, 640×360, `main` 4ea524e (before) against this branch at 7a2201b (after). Draw calls / triangles per pass:

| View | Pass | Before | After |
| --- | --- | --- | --- |
| s06_kingswear_station | main | 447 / 2.62M | 445 / 2.64M |
| | shadow0 | 121 / 764k | 119 / 782k |
| | shadow1 | 121 / 1.26M | 121 / 1.28M |
| | shadow2 | 210 / 1.75M | 210 / 1.77M |
| g2_kingswear_yard | main | 448 / 2.72M | 448 / 2.73M |
| | shadow0 | 77 / 682k | 77 / 700k |
| | shadow1 | 116 / 1.08M | 116 / 1.10M |
| | shadow2 | 237 / 1.84M | 237 / 1.85M |

Calls down by 2 on the station (the shed is one mesh where it was three), triangles up about 1% (the shed's framing and boards, the stacks). The performance preset was not measured (time; the shared machine).

Load, `node tools/measure-load.cjs`, 3 runs, after: median 23.1 s to the title (21.5, 23.1, 23.9), data 6.1 s, scene 14.1 s. Before was not measured in the time; the machine was shared with other agents' browsers throughout, so these figures are high for everyone. Nothing in this work loads at start beyond a few hundred vertices.

## 9. Checks

- `npm run typecheck`: exit 0. `npm run lint`: exit 0.
- `npm test` after the merge: 1017 tests, 1016 passed on the first run; m2pilot timed out under load and passed 5 of 5 alone. With the trial bake: 1017 of 1017.
- After the roof's darker grey: typecheck 0, lint 0, `npm test` 1017 of 1017 (108 files).
- `npm run build`: exit 0.
- New tests: `tests/gull/kingswear2.test.ts`, 12.

## 10. Changes outside my ground (handoffs)

There is no literal `// handoff:` comment in the branch: each change below is marked `// Gull Britannia (kingswear2)` at its place.

- `src/render/railway.ts` (vendored): the shed, marked `// Gull Britannia (kingswear2)`.
- `src/render/landmarks.ts`: one import and one spread of `KINGSWEAR_LANDMARKS`.
- `src/gull/view/era1967.ts`: one line for `kingswearLater`.
- `tests/gull/era1967.test.ts`, `tests/gull/sandquay67.test.ts`: counts less `KINGSWEAR_LATER`.
- For agent streets (ground I did not paint): the forecourt and Fore Street should be tarred; the yard cinders and ballast, with a setted crossing at the gate.
- For the fabric (E-26): 3732's 15 m blank back wall needs windows or a stepped form.

## 11. What is left

- The yard's gates and fences; the wharf's jetty (audit item 7).
- 3732's back wall (audit item 3, the fabric's).
- The boathouses on the creek; the lighthouses.
- Shops in the Square (no rule here yet).
- A totem is not drawn, as the brief says.
- The trains themselves (O-2) and the garrison (O-6) use the data above.

## 12. Questions for the owner

Each with my recommendation if no answer comes.

1. Was the chapel 3735 or 3736, and the school 3756 or 3759? *Recommend: keep 3735 and 3756 as drawn; both fit the sheet's lettering best.*
2. The shed's colours, and were its sides boarded to the ground? *Recommend: keep the dark brown framing, light stone boards and dark grey sheets, the Western Region's late colours; a photograph would settle it in one line of `railway.ts`.*
3. Did any of the 38 removed houses stand by June 1967 (for instance "Wayford" at (230, 43), the flats at (380, 290))? *Recommend: keep them out; none is on the sheet of about 1960, and putting one back is one line of `KINGSWEAR_LATER`.*
4. Where was the yard's entrance, and which sidings were lifted? *Recommend: the gate at (196, 176) as planned, all sidings laid (the yard still took coal in 1967, E).*
5. Was 3580 the goods shed? *Recommend: leave it as drawn until a source says.*
6. Which houses in the Square were shops, and whose buses met the trains? *Recommend: no shops by rule yet; the bus stop carries no operator's name, which is safe either way.*
