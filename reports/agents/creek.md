# The flight area to the hilltop and Old Mill Creek (the lead, O-21, first part)

The owner: "Please extend the flight area to the top of the hill in Dartmouth and over toward old mill creek (I want
flight enable across this area, as a future update will include new levels incorporating Dittisham) - please ensure
old mill creek is historically accurate."

This is the flight. The creek's accuracy for 1967 is agent millcreek's (`reports/agents/briefs/millcreek.md`, which
now says what is built here).

## What changed

- **Two more boxes of the play area** (`src/gull/game/playArea.ts`): `HILL_BOX` (e −2200 to −900, n −800 to 1350:
  Townstal and the fields west of the town) and `CREEK_BOX` (e −2200 to 640, n 1100 to 2500: Old Mill Creek from the
  mill at its head to its mouth, and the river north of the Higher Ferry to Noss). The play area was 1,790 by
  2,170 m and the Range; it is now 2,840 m from west to east and 3,320 m from south to north besides the Range.
  The boxes overlap each other by 250 m, more than free flight's wind edge (`WIND_EDGE`, 220 m, now exported from
  `src/gull/game/free.ts`), so the wind does not fade at a seam.
- **A 2 m collision grid under each** (`CAPTURE_AREAS`, `src/gull/app/game.ts`): `hill` (520 by 1,700 cells) and
  `creek` (940 by 600), 1.0 MB more in `public/geo/`. Houses, woods and banks out there are solid, where before the
  world knew only the bare ground. The creek's grid starts at n 1340, under the harbour's last 60 m, because the
  harbour's grid stops at e 600 and the boxes at 640.
- **The jets touch nothing up-river of the Higher Ferry** (`Jets.meet`, `src/gull/game/jets.ts`): their warning
  counts twelve seconds down to the ferry, so a gull off Noss would have had two to five. They are heard there.
- **Mother says where it is**, once a flight each, in free flight (`PLACE_LINES`, `src/gull/game/free.ts`):
  "Townstal, the top of the town. From up here the occupation is quite small, Scrumpy. Remember that." and "Old Mill
  Creek. No sentries, no forms, no tea. Section G is keeping it for later."

## Interfaces

- Ask `World.inPlay`, `roomTowards`, `homeBox` as before. `edgeRoom` is the best single box's room: near a seam it
  reads short (it is never under 110 m inside an overlap; its one user asks for 30 m).
- A new box must overlap its neighbour by more than the wind's edge and needs a grid under all of it.

## How it was verified

- The bake: no cell of the seven old grids and no list changed (`npm run bake:diff`: "No cell changed. No list
  changed."). Build 19 s, bake 39 s.
- `tests/gull/flightArea.test.ts` (new, 4 tests): the boxes and their overlaps; the wind whole across every seam
  (more than 10,000 places and ways asked); a grid under every part of the new boxes (more than 2,500 points); and a
  free-flight flight by the player's inputs alone from over the town up to Townstal (the ground there is 97 m), down
  to the creek's head, along it, out by its mouth, up to Noss and home past the Higher Ferry: 378 s, never outside,
  never turned by an edge, both of Mother's lines heard once.
- `tests/gull/jets.test.ts`: a gull head-on in the lead's way off Noss is passed within 6 m and not touched. Two
  older tests there counted on the old north edge to turn a gull left flying hands off; they now say what they mean.
- `tests/gull/trainsPilot.test.ts` reads the play area's edge, not the first box's: the rider is put off at Hoodown,
  (230, 449), as before.
- Twenty-five test files round the edges, the aircraft, free flight and the wind: all pass (364 tests). Type check
  and lint: clean.
- The load to the title, three runs each on this machine: 13.0 s before, 13.2 s after (the collision step 0.16 s
  before, 0.26 s after).
- Pictures, higher preset, 960 by 540 (free flight): over Townstal looking back at the town, the creek's head and
  the mill, the creek's mouth, Noss.

## What is left

- Townstal's estates of after 1967 are still drawn (the roads agent's brief, step 3).
- **The creek and Noss for 1967: done by the lead after this note** (`lead/creek67`, `docs/1967/creek.md`). This note
  first said that Noss was today's yard and that a long building standing in the water at the creek's head was a
  fault. Both were wrong: the sandquay agent had drawn a shipyard at work at Noss, and the building over the water
  is the boatyard's boathouse, which the sheet of about 1960 has. What was wrong, and is now put right: the
  boatyard's sheds were drawn as rows of cottages with chimneys; at Noss the works stood 20 m off the sheet's
  building with garden plots on its site, three buildings of 2023 stood about it, and the south shed was missing;
  and every hill beyond the green mask's box was painted as garden terraces (a shader's default). Left: the hall's
  identity, the sidings, the slips by Lower Noss Point, the unnamed pier beside the jetty, a photograph of either
  yard in the 1960s.
- Nothing moves on the hill: the moving traffic keeps to the old box and 300 m round it by fixed numbers
  (`src/render/population.ts`); widening that re-deals the 58 vehicles everywhere.
- No perch and no survey station of its own: there is nothing to do there yet but fly and look.
- The jets appear about 100 m beyond the north edge, 110 m up, and the helicopters come from the same line.
- The 40 m at the east edge of the harbour's box (e 600 to 640) has never had a grid under it, and still has none
  south of n 1340.

## For the owner

Decision D69 in the backlog: how far the area goes (to Noss, not yet to Dittisham, which is 2 km further), and
that the jets are harmless up-river of the Higher Ferry.
