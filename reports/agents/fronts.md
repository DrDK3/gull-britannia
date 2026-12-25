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
quoins and dentils go to a second kit (`kit.close`), cut into 10 m squares and drawn about the camera, nearest first, to 62 m
and 19,000 triangles (Balanced, Ultra) or 40 m and 13,000 (Smooth). The last 9 m dissolve. It hangs under `near-things`, which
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

