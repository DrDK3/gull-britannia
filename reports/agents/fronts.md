# Fronts: every landmark to the houses' standard, and true to its own entry

Agent `fronts`, branch `agent/fronts`, from `lead/b10` at de09eb0. For O-104. Brief: `reports/agents/briefs/fronts.md`.
The table of every landmark, its befores and what each entry says: `docs/1967/fronts.md`.

## Where each item stands

| Item | State |
| --- | --- |
| 1. Look at all of them | **Done.** 80 landmarks and small things from two eyes on Balanced and the near one on Smooth; a contact sheet a district; the table. |
| 2. Worst first, a building at a time | **Built** for every building in the table through four things they share (below), and by hand for those named under "By hand". |
| 3. True to its entry | **Built:** R-1 to R-4, R-14, R-17, R-32, R-33, R-39, R-40, R-41, R-48, R-49, R-51. **Not built:** R-53 (the east kiln), R-38 (it is `listed.ts`'s: proposed below), R-68 (the record's row says nothing now). |
| 4. After dark | **Built.** Every pane of a landmark's own geometry lights with the town; so do the inns' lamps and St Barnabas's gate lamps. |

## How each is worked

**What a colour is made of** (`src/render/landmarks67/surfaces.ts`). A landmark's kit is `dressed` (`Kit.dress`), and then a
colour its builder already draws in names a stuff: sash glass, leaded lights, church glass, dressed stone, ashlar, stucco,
brick, lead, sheet, tile, boards, toothed slate panels, a lantern's glass (`DRESSED`, `DRESS`). The kit's shader draws the
stuff by place. No triangle, no texture. A pane's vertices carry where on the pane they are and the window's number in
place of a colour, so the shader hangs nets, curtains and a blind behind the glass, mirrors the sky where the preset has one
(Balanced, Ultra) and lights it at dusk (`KIT_NIGHT`, from `DartScene.setDaylight`). Every pattern fades to its mean by the
pixel's footprint. The Butterwalk and the Pannier Market name their own stuffs and are left out.

**What the builder's own walls are made of.** A landmark drawn by the town's builder took the finish "paint" whatever it was.
`Look.finish` and `Look.masonry` now say: brick for the College, the cottage hospital and Noss, rubble for both castles, the Old
Battery, the Guildhall and the torpedo battery, limewash over rubble for St Petrox and the tearooms.

**The near level** (`src/render/landmarks67/close.ts`). Mouldings, glazing bars, sills, door panels and knockers, balusters,
quoins and dentils go to a second kit (`kit.close`), cut into 5 m squares and drawn about the camera, nearest first, to 62 m
and 29,000 triangles (Balanced, Ultra; the nearest 8,000 cast a shadow) or 40 m and 14,500 (Smooth, no shadow). The last 4 m
dissolve (0.8 m on Smooth). A square is made when the camera first comes within reach (all of them at the start broke the `gate` suite's caps on what is made
before the title); one triangle that is never drawn has its shader compiled with the rest. Where the triangles run out first the range shrinks: before the South Embankment it is 22 to 36 m, and 9 to 17 m on
Smooth. It hangs under `near-things`, which
the bake and the water's mirror leave out; it casts into the nearest shadow map only. A front's far drawing is flat and is what
it was, or less. The joiner's and mason's parts are in `trim.ts`: a builder calls one function for a window or a door and gets
both levels.

**What paid for it.** A box fixed to a wall in the drawing-only kit is drawn without its back (`Front.box`, `Kit.onWall`); joints
of 25 mm and glazing bars that were boxes are flat from afar.

## By hand

| Building | What |
| --- | --- |
| York House and No. 1 the Quay | Two houses in one outline by their entries (`embankmentPlan.ts`, `embankment.ts`): four storeys, two bays forward under gables, narrow panels between studs hung with toothed slates in grey and purple, cross-braced under the windows, iron balconies between; No. 1 a bay wide, a storey lower and flat. |
| Nos 2 to 5 South Embankment | No. 2 under a flat roof with its pargetted floor and balcony; No. 3 the pale-timbered gable; No. 4 a room wide with a crested ridge; No. 5, the Raleigh, three storeys and attics with paired gables. |
| The Guildhall | Three-light windows under labels, weathered buttresses, a taller left bay, the Tudor doorway in two orders, two doorways to a balcony over the banner, a four-light west window, the wall running west with its own doorway. |
| The cottage hospital | Stone bands, quoins, coped gables with a ball at each apex; its painted eaves board across the gables is gone. |
| Every canted bay the builder draws | Sashes, a panelled apron, a sill, a dentilled cornice (the yacht club, the hospital, the Custom House, the listed houses' bays). |
| The nine conduits; St Barnabas's wall, gates and lamps | New (`record.ts`). |
| The Dolphin, the Market Inn, Speedwell's arch, the clinic, St Petrox's doorway | New (`record.ts`), drawing only. |
| Tudor House, the Shambles, Agincourt House, the Mansion House, the Old Post Office, both Custom Houses, the station, the churches' windows and doors, the Seven Stars, the Cherub | Near level on what was there. |

## Commits that want a bake, and where

Compared triangle by triangle at each stage, over the walls, stacks and every solid landmark mesh: nothing solid moved outside
these places. Until they are baked the gull flies by the old shapes there.

| Commit | Where (east; north) | Files to fly |
| --- | --- | --- |
| "bake: the South Embankment and York House" | -320 to -280; 300 to 360 | 1 and 2 |
| "bake: the Guildhall" | -680 to -640; 300 to 340 | none play there; its vents and stack are where they were |
| "bake: eight conduits and St Barnabas's wall" | Bayard's Cove (-327, 75) and St Barnabas (-347, 51), File 1's ground; Crowthers Hill (-468, 279), South Ford Road (-451, 312), Broadstone (-414, 577), Ford (-721, 263), Ridge Hill (-341, 727), Southtown (-314, -152), Above Town (-285, -298) | 1 |

Every other commit is "bake: none". `tests/fabric/housesSame.test.ts` has each stage's own figures.

## Cost

| | Smooth before | Smooth after | Balanced before | Balanced after |
| --- | --- | --- | --- | --- |
| Roofs (calls / M triangles) | 399 / 3.54 | 399 / 3.53 | 894 / 8.57 | 899 / 8.55 |
| Lower ferry | 641 / 4.04 | 643 / 4.02 | 1214 / 8.40 | 1226 / 8.44 |
| File 1's opening | 560 / 4.04 | 567 / 4.01 | 1551 / 11.40 | 1573 / 11.41 |
| File 6's opening | 434 / 3.93 | 435 / 3.90 | 1660 / 13.62 | 1711 / 13.65 |

The befores are `houses2`'s last figures, so the ground work merged since is in the afters too. No cap was raised. The landmarks'
far triangles went down (the fine mesh from 365,000 vertices to 324,000 in the drawing-only commit).

Frame time at seven eyes, now against the same frame with the near level away and every kit's material plain (which is
less than the kits drew before, so the difference is not flattered): 

| Eye | Smooth | Balanced |
| --- | --- | --- |
| York House, 6 m | ×1.043 | ×1.033 |
| No. 2 South Embankment, from the water | ×1.002 | ×0.991 |
| Guildhall, 6 m | ×1.023 | ×1.022 |
| Old Custom House, 25 m | ×1.002 | ×1.007 |
| Tudor House, 25 m | ×1.001 | ×0.964 |
| Dartmouth Castle, from the water | ×1.006 | ×1.033 |
| Kingswear Hall, 25 m | ×1.006 | ×1.004 |
| Mean | ×1.011 | ×1.007 |

**Over the brief's 3 per cent on Smooth in one place:** close before the South Embankment. Three runs of York House gave ×1.043, ×1.058
and (40 pairs) ×1.018; No. 4 beside it ×1.076 and (40 pairs) ×1.045, its least frames ×0.972. The machine was shared and its noise is as large as
the difference; taken apart, neither the near level nor the surfaces showed a steady cost. If it must come down, lower
`CLOSE.low.triangles` (`close.ts`): it shortens the range there from about 10 m.

Load to the title (`tools/measure-load.cjs`, median of three): 31.7 s before, 31.3 s after; single runs spread from 21 to 37 s.
The scene holds 358 MB of vertices against 350, the ground work's included.

Moving 0.1 m sideways, the share of pixels that change by more than 24: level with the plain side from 25 m, and higher six metres
from a front (York House 25 against 16 per cent, the Guildhall 18 against 15): more edges, not a pattern that crawls.

The frame times, the caps' table and the pictures (but for the South Embankment's near ones) were taken before the last merge of
`lead/b10` (bc7b46d and 280a60b: `was67` and `storeys`) and before two late mends: a near square is now made when the camera comes to it, and the
band the range ends in is 0.8 m on Smooth, not 4. The frame was not timed again after them. At the title the lower preset now makes
1,577 geometries (cap 1,726), 7.67 M vertices (cap 7.73 M: little room is left) and 55 programs (cap 56).
The near row on the South Embankment also showed No. 3's panes pink, its glass being in the plane of its plaster, and a timber at
York House through a side light: both mended, and `fronts.test.ts` now looks at every pane of the landmarks for the same. The solid figures in `housesSame` are the three pieces of work added
together to the vertex.

## Tests

Type check and lint clean. Alone, on the merged tree, all pass: `was67` 6, `peopleTown` 6, `fronts` 9, `landmarks67` 6, `oldtown` 3,
`churches` 7, `college` 5, `bayards` 9, `monuments` 8, `listed` 12, `finish` 8, `shadowCull` 10, `signsFit` 12, `trainShed` 11,
`kingswear4` 6, `kingswear5` 7, `sandquay67` 11, `housesSame` 1, `facadeAudit` 14. Before that merge: `townsfolk` 10, `solids` 24,
`footing` 12, `photographs` 24. The scripted flights were not flown: they want the bakes.
`streets67` 8 (a handoff: York House's outline is one entry more). `weather.test.ts`, "the gale: can be flown 100 m upwind … and landed in",
fails on this branch and fails the same way with `lead/b10`'s own `src`, `tests` and `public` (280a60b): it is not this work's.

## Pictures

`docs/screenshots/fronts/`: `before-*` and `after-*` sheets, one a district, Balanced and Smooth (the afters from the near eye
only); `after-new.jpg` the things that had nothing drawn, and the chase camera at the station, Bayard's Cove, York House and the
bank; `after-night.jpg`, `after-dusk.jpg`, `after-ultra.jpg`.

## Still reads as a model

- **Sandquay's and Noss's sheds and the College boathouses**: right stuff on the sheet and brick, but long bare walls with no doors or gutters.
- **The Royal Dart Hotel and the Yacht Club**: glass of their own materials, one dark sheet by day.
- **Kingswear's school and chapel**: plain walls of the town's builder.
- **Dartmouth Castle six metres off**: masonry with flat openings; no stone stands proud but the quoins.
- **The Royal Navy College's windows**: the builder's own, with no bars near to.

## `// handoff:` left

`src/render/layout67/plan.ts` (`kingswearParts`: York House as two parts); `tests/gull/kingswear5.test.ts` (its count of parts, and
two); `tests/gull/landmarks67.test.ts` (counts with the near level apart); `tests/fabric/streets67.test.ts` (its count of houses, and one).

## Proposed for `src/render/fabric/listed.ts`

- **k 3174, the Floating Bridge Inn (R-38, entry 1297083)**: `slateAbove` in white paint, seven windows, a first-floor bay at each end.
- **k 3045 (R-39)**: a line that makes it no shop, so that the shop window behind the Speedwell's arch goes (D332).

## For the owner

D331 to D335, built as recommended, in `reports/backlog.md`.

## A paragraph for CLAUDE.md

- **A landmark's colour says what it is made of, and its mouldings are in a near level.** `DRESSED` (`src/render/landmarks67/surfaces.ts`)
  maps a colour to a stuff (sash glass, leaded lights, stone, brick, sheet, boards, slate panels) on a kit that is `dressed`; the kit's
  shader draws it by place. So a new part in a window's colour is a window: it has curtains and is lit at night (the station's canopy
  was). Give a thing that is not one another colour. `trim.ts` draws a window, a door or a railing twice: flat into `kit.thin` for the
  town's distances and as mouldings into `kit.close`, which `CloseLevel` (`close.ts`) draws about the camera to 62 m (40 on Smooth)
  and which the bake leaves out. A drawing-only change must leave `tests/fabric/housesSame.test.ts` as it is; that test does not hash
  the `landmarks67` mesh (conduits, walls), which is solid too. York House's outline is two houses (`embankmentPlan.ts`); the Guildhall's
  buttresses and windows stand clear of the garrison's banner and notices. `tests/gull/fronts.test.ts`.
