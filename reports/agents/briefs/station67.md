# Brief: agent `station67` (the owner, 14 December 2026, first message; backlog O-19)

Read `CLAUDE.md` first, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and how to
hand back: all of it binds), then this. Your first commit puts this file at `reports/agents/briefs/station67.md`.

## What the owner said

> "The train station and platform area are not drawn correctly."

and, of the same place, in the list of 10 December: "Kingswear is still very inaccurate - I really need attention to
getting Kingswear and the station correct for 1967".

The track is now laid by a plan of 1967 (`src/render/layout67/kingswearTrack.ts`, fifteen roads; agent `kingswear6`),
the train shed and the canopy have air under them (`trainShedSolids`, `SHED_FORM`, `CANOPY_FORM` in
`src/render/railway.ts`), the trains run and can be boarded. What was never redrawn is the station itself: **the
station building, the platforms as built things (faces, copings, ramps, surfaces, the buffer end and the concourse),
the canopy's detail, and the footbridge**. That is this brief. Do not move a rail.

## What to build

1. **The record first** (`docs/1967/kingswear-station.md`): what stood at Kingswear station in June 1967, piece by
   piece, each line marked verified, estimated or assumed, with its source. Start from what the repository already
   holds (`docs/1967/kingswear.md`, `kingswear-third.md` to `kingswear-sixth.md`, `kingswear6.md`, `kingswear-trains.md`:
   the list entry for the station is quoted there) and add what the allowed hosts give (the list entry, old maps at
   `maps.nls.uk`, air photographs at `britainfromabove.org.uk`, Wikipedia). Read sources for what each thing is; copy no
   text, plan or picture.

2. **The station building** as its list entry and photographs of the period have it: its plan and height, walling,
   roof, chimneys, doors and windows to the road and to the platform, the booking hall's way through to the
   concourse, its paint in British Railways (Western Region) colours of the 1960s. Find what is drawn there now (a
   landmark, the town's builder, or nothing) before choosing the mechanism: `CLAUDE.md` describes four (a landmark
   with its own file, as `src/render/station.ts` is for Dartmouth's; a line in `src/render/fabric/listed.ts`; parts,
   as `KINGSWEAR_HOUSES`; a kit on the builder's walls). Walls and roof solid; joinery, signs and ironwork drawing
   only (`landmark-fine`). Station name boards in the period's style, in words only, with the garrison's bilingual
   board beside them in the house style of `src/render/dressing/texts.ts` (a Russian line never smaller than the
   English under it). No railway company's emblem or totem is drawn.

3. **The platforms**: faces of stone or brick with a coping and a white edge line, ramps at the ends where the record
   has them, the surface (paving under the roof, tarmac or chippings beyond, as the record says), the buffer stops'
   end and the concourse behind them, platform numbers, the seats (the eleven people of `platformFolk.ts` sit and stand
   on the platform's own seats: keep their places or move them with their plan), barrows, a weighing machine if the
   record has one. Everything solid keeps the trains' rule (the table in `reports/agents/trains.md`: nothing within
   2.5 m of a running road's centre line to 4.2 m above the rail, nothing on platform 1 within 0.6 m of its face,
   nothing inside the 9.5 m circles at the crossing's gates).

4. **The shed and the canopy in detail**: the trusses, the boarded sides, the glazed ridge, the valance's teeth, the
   columns and their brackets, to the list entry. The solid plan stays what it is (`trainShedSolids`: a gull flies
   under the canopy and walks the platform; `tests/gull/trainShed.test.ts`); if you must change a figure of
   `SHED_FORM` or `CANOPY_FORM`, the drawing and the solids change together and it is a bake of the lists.

5. **The footbridge** at about (185 to 194, 199 to 213) is a block to the ground in the baked grid, over five roads
   (the lead read the grid along every rail: +5.5 to +6.9 m). Give it air under it by the train shed's mechanism (a
   plan of solids tagged `roof`, its drawn mesh left out of the bake by name, piers and trestles as posts), so that a
   train passes under it in the game as it does in the picture and a gull can fly under and land on it. Say in the
   record whether a footbridge stood there in 1967 at all, and what kind; if the record says none, take it out and
   say so.

6. **The ground's paint**: the "ghosts of lifted sidings" painted on the cinders (`src/render/ground67/paint.ts`) are
   heavy from the air, and some now lie under or beside real rails of the 1967 plan. Keep them only where a siding
   had been lifted by 1967 and no rail is laid now, and make them faint (drawing only).

## Rules of the ground

- No rail, turnout, signal or timetable changes. The trains' tests (`trains`, `trainsPilot`, `carriage`,
  `trainShed`, `platformFolk`, `kingswear2` to `kingswear5`, `tests/ground/courses`) must pass as they are; where a
  platform's seat moves, the plan and its test move together and you say so.
- File 5 plays here (the 07.05, Krull at the gate, the collar): `tests/gull/m5pilot.ts`, `strangerFinishes5.test.ts`
  and `keptcolour` must pass, and nothing new may stand between the gate, the platform and the ferry's slip without
  File 5's flights in hand. Free flight's survey stations at Kingswear (the shed's roof, the goods yard) are not moved.
- The same on both presets; everything solid by a plan or by being drawn, never by the preset.
- The garrison's post behind the Steam Packet Inn (`GARRISON_POSTS`), the permits' barrier, the lookout on St
  Thomas's, the goods shed (`GOODS_SHED`) and the wharf's jetty stay where they are.
- Another agent may be at work on the patrol vessels at the railway jetty's head: keep off the water and the jetty.
- A trial bake, with `bake:diff`'s table in the report: expect changes only at the station.
- Pictures on both presets from the platform at 1.8 m, from the road outside the booking office, from a carriage
  window if you can, and from a gull's height, before and after, in `docs/screenshots/station67/`.
- A test of your own (`tests/gull/station67.test.ts`): the building's storeys and openings as recorded, the trains'
  envelope against everything you made solid, a gull flown under the footbridge and landed on it, a walker on the
  platform with their feet on what is drawn, triangle counts capped.

## Hand back

`reports/agents/station67.md`: before and after, what is verified and what is guessed, the trial bake's table, every
`// handoff:`, what is still wrong, and what the owner must decide.
