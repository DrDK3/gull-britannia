# wheels: what stands and moves on the streets of June 1967

Branch `agent/wheels`. Research in `docs/1967/wheels.md`. Pictures in `docs/screenshots/1967/wheels/`: the software default, the same views with `?quality=high` (`*_high.jpg`), and the studio sheets (`30`–`35`).

## What a player now sees

- **Traffic.** The street is sparse and of its period: Minors, a Traveller, Anglias, Minis, BMC 1100s, Farinas, Cortinas, Minxes, Imps, Heralds, Victors, a Rover P4 and Land Rovers. Behind them come vans (Morris Minor van, Bedford CA, Thames 400E), a flatbed, a coal lorry and a milk float.
  - 58 vehicles move (22 on low detail). Among them are a Western National single-decker and, on high detail, a double-decker.
  - The paints are of the period: no badges, and black plates with silver, invented marks.
- **Parking.**
  - Cars stand nose to the river along both Embankments and on the Boat Float's south side.
  - Cars park on the left kerb in the town streets: 170 at most, 60 on low.
  - The bus park on the Mayor's Avenue site holds two green deckers, two single-deckers and a cream coach. A single-decker waits at the North Embankment stop, with its flag.
  - A flatbed stands on the North Embankment, a coal lorry in Mayor's Avenue and a milk float in Clarence Street.
  - Bicycles lean against walls. A combination, a scooter, a pram and a hand cart stand about.
- **Ferry queues.** Cars wait with their noses to the slip: four on the Lower Ferry Slip in Dartmouth, five on Coombe Road at the Higher Ferry, and six on Bridge Road at its Kingswear end. Moving traffic keeps off those lanes.
- **Furniture.** Everything is merged into one mesh, except the placards' bills and the wires.
  - The six listed K6 kiosks at their five listed sites, the two beside the Boat Float first.
  - The two listed Boat Float lamp posts and the Bayard's lamp.
  - Embankment swan-neck columns every 30 m, with litter baskets between them.
  - Pillar and lamp boxes, a Belisha pair, road signs of both generations, fingerposts and a bus-stop flag.
  - Telegraph poles every 35 m on Clarence Hill, Ridge Hill, Higher Street, Church Hill and Beacon Road, with two wires a span.
  - Three newsagent's placards: "GARRISON TEA RATION: STATEMENT", "MARSHAL'S HAT — LATEST" and 'GULLS: COUNCIL "CONCERNED"'.
- **People.** There are four looks, each with three options chosen per person, so 12 figures in all:
  - men in jacket and tie, with a trilby, a flat cap or bare-headed
  - women in knee-length dresses, with a headscarf, set hair, or set hair and a handbag
  - shirtsleeves or a jumper, with children in school caps
  - uniforms: a custodian helmet, a peaked cap, or a white-topped cap

  This works within the instanced figure system: one `aOpt` attribute, and the same draw calls as before.

## Interfaces for others

- `src/render/period/vehicles.ts`: `VEHICLES`, `VEHICLE`, `vehicleParts(id, far)` and `vehicleGeometry(id, far)` (27 models, each near and far).
- `src/render/period/furniture.ts`: `FURNITURE`, `furnitureGeometry(id)`, `HEADLINES` and `placardTexture()`.
- `src/render/period/street.ts`: `planStreet`, `KEEP_CLEAR`, `clearOfMissions`, `LISTED`, `FERRY_QUEUES` and `ferryQueue`.
- `src/render/period/fleet.ts`: `Fleet`, a single `BatchedMesh` for every street vehicle, which switches between near and far models.
- `src/render/carShape.ts` still exports `carParts`, `CAR_TRIM`, `CarType`, `CAR_SIZE` and `wheelBase` for the afloat agent's `vessels.ts` and `deckLoad.ts`. The four types are now the BMC 1100, Minor, Anglia and Bedford CA.
- `population.ts` keeps `ROAD_WIDTH`, `TOWNS`, `RoadsData` and its other exports unchanged. `counts` gains `furniture` and `buses`.
- The studio is dev only: `http://127.0.0.1:5443/wheels.html?sheet=cars|vans|buses|small|furniture|people|everything`.
- **There are no `// handoff:` edits.** No file outside my brief was touched.

## Verified

- Type check, lint, `npm test` and `npm run build` all pass.
- Unit tests went from **489 (48 files) to 500 (49 files)**. The new file is `tests/gull/street1967.test.ts`, which covers:
  - sizes within 12%
  - the carShape contract
  - the K6 listing sites
  - a seeded plan
  - the keep-clear zones
  - no overlap
  - the ferry queues
  - the people options
  - StreetLife on high and on low, with one batch named `cars`
- **Missions kept clear.**
  - `KEEP_CLEAR` lists the parade route and stand, the File 3 fish quay and pontoon, the Bayard's Cove tables and kitchen, the office, Sandquay, the inn, the castle, St Petrox, and the Kingswear slip and station.
  - Every parked vehicle, bus and non-listed piece of furniture is tested against `KEEP_CLEAR`.
  - A separate test asserts that nothing stands on the parade road (e −300 to −270, n 250 to 362).
- **Cost.** Draw calls and triangles were measured with `tools/wheels-measure.json`.

  | View | Calls before → after | Triangles before → after |
  | --- | --- | --- |
  | 01 | 609 → 614 (+0.8%) | 2,998,488 → 3,064,176 (+2.2%) |
  | 05 | 544 → 550 (+1.1%) | 3,264,792 → 3,326,746 (+1.9%) |
  | 15 | 425 → 430 (+1.2%) | 2,905,055 → 2,959,459 (+1.9%) |

- **Load time.** The machine is shared by four agents, so a clean figure was impossible.
  - The baseline and new builds were served side by side and alternated four times each. Median time to title: base 23.8 s, new 22.6 s. The difference is inside the noise, which ranged from 18 s to 36 s.
  - The scene stage (data to scene) had medians of 4.5 s base and 5.3 s new. **The building of the street may cost up to about 0.8 s on this loaded machine.** Re-measure on a quiet machine.
  - Nothing animates on the loading screen.
- **Both presets.**
  - On the software default (`detail: 'low'`), the fleet holds only the plain models.
  - On `quality=high` (scenery `high`, cascaded shadows), the near models switch in within 45 m.
  - The vehicles, buses and furniture cast shadows on high and receive them on both presets. The placards receive them.
  - Every material is a `MeshStandardMaterial`, so `sunlight.ts` chains its cascades onto it.
  - Both picture sets were checked by eye.
- **Collision bake.** I baked locally with build, bake, build, then ran `npm run e2e -- --only missions.e2e`: **111 of 111 passed.** The baked grids were then restored and are **not committed**.

- **CI.** Run 46977030575 (commit f29d7d4) went green on its second attempt: type check, lint, tests, build and all 12 browser suites passed.
  - On the first attempt, the `launch` suite timed out waiting for the "Save card" download. The same suite passed locally, 33 of 33.
  - The `agent/landmarks` branch shows the same two CI timeouts: the launch download and the campaign `page.reload`.
  - These look like CI load. If they recur on main, the suite's 90 s download wait may need room.

## Collision: a bake is needed on main

- `parked-buses` (the bus park and the bus at the stop) and `street-furniture` (kiosks, pillar boxes, lamps, columns, poles, signs, benches and bins) are baked. They are solid, and you can perch on them.
- These are not baked:
  - the `cars` batch, moving and parked: the bake skips it by name
  - the `wires`: lines are skipped
  - the `placards`: thin, so a bake would add little
- Run `npm run build && npm run bake:collision && npm run build` after merging.

## What still looks wrong, and what is left

- **The Kingswear Lower Ferry queue is left out**, because the road data runs its approach under a building.
- **The Lower Ferry queue's cars bunch at the bend** of the slip road.
- **Survey view 15 points into a building wall**, so it shows nothing of mine. The close-ups `21`, `23` and `27` stand in for it.
- **Placard bills are drawn only in the town.** The studio shows a blank board, because the bill texture needs the DOM.
- **Lettering is too small to read at play distance**: WESTERN NATIONAL, destination blinds and plates.
- **Studio labels use the models' period names.** They are dev-only labels, never in game text. The vehicles themselves carry no badges.
- **Firefox has no `WEBGL_multi_draw`.** Without it, three.js draws the batch one instance at a time, so Firefox pays one draw per visible vehicle. Chromium and Safari do not.
- **The afloat agent's `vessels.ts` `CAR_COLOURS`** is still a modern palette for the cars on ferry decks. `PERIOD_PAINT` in `vehicles.ts` could replace it.
- **The zebra crossing's stripes** are left to the fabric agent's road surface. Only the Belisha beacons are mine.

## For the owner to decide

- **Embankment parking nose to the river is an assumption.** I found no dated 1960s photograph of it.
- **The Bayard's lamp stands at its listed position on Bayard's Hill**, about 20 m from the File 1 kitchen. It is outside the keep-clear zone. Confirm that it reads well in the mission.
