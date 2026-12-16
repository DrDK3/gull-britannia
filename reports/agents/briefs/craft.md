# craft: every boat, ship, car and lorry at a higher fidelity (O-68)

The owner flew the live game at 08:30 on 16 December 2026 and wrote, among ten things:

> Please improve graphic fidelity of all boats, ships, cars and lorries.

That is your whole brief. The lead has the other nine (the list is in `reports/backlog.md`, O-67 to O-76).

## What "fidelity" means here

The player is a gull. It perches on a bonnet, walks a deck, stands on a wheelhouse roof and flies past a quay at
head height: the things you are asked about are seen from 2 m as often as from 200 m. Agent `motors` gave each
British car its marks and agent `afloat2` gave the moorings 21 types of 1967; both were about *which* vehicle or
boat a thing is. You are about how well it is made. Judge by this: at 3 m, on both presets, would a stranger take
the thing for a model of a vehicle or a boat, or for boxes that suggest one?

Your first job is your own list. Take "before" pictures of **every** type from 3 m, 10 m and 40 m, on both presets
(the street studio `wheels.html` and `tools/motors/` for vehicles; `tools/afloat2/` for boats; and in the game,
from a gull's height and from the road or the quay at 1.8 m), put them side by side, and write down for each type
what is wrong with it as a thing made. Then fix the worst first. Expect to find, at least:

- **Wheels and arches.** Tyres that are prisms, no hub or rim, no arch cut in the body, wheels that do not turn
  with the ground covered or steer with the turn (the game knows both: the vehicle's speed and its yaw's rate).
- **Glass and pillars.** Windows that are dark paint on a box. Give them glazing that reads as glass (the matt
  rule: `installFinish`, roughness under 0.55 shines), pillars, a windscreen with rake, and something inside to be
  seen through it where it costs little: seats, a wheel, a driver in a moving vehicle (nobody drives them now).
- **Brightwork and lamps.** Bumpers, grilles, door handles, headlamps and tail lamps as geometry with their own
  material; lamps lit after dark (`DartScene.setDaylight` already lights the town's windows).
- **Lorries and the garrison's transport.** Chassis, springs, tilt hoops and canvas with sag, drop sides, mirrors,
  the tank's running gear (its figures in `TANK_GUN` and the driver are fixed: read the tank's two bullets).
- **Hulls.** Sheer, flare and tumblehome that follow a real section and not a box with a pointed end; a rubbing
  strake, a stem and a transom with thickness, planking or plating lines by paint or normal, a boot top and
  anti-fouling under it, weed at the waterline of a boat that never moves.
- **Decks and gear.** Coamings, thwarts, hatches, a tiller or a wheel, winches, a pot hauler and pots on a crabber,
  nets, fenders, cleats and fairleads, anchors, a mooring line from the bow to its buoy (a boat on a mooring
  with no line to it reads as adrift), standing rigging and a boom with a stowed sail on a yacht.
- **The big ships.** The paddle steamer, the Lower Ferry's float and tug, the Higher Ferry, the river boats, the
  torpedo boat, the submarine chaser, S-197, the picket boat, the Dorothy May and the cruiser: rails with
  stanchions, ladders, ventilators, boats in davits, ports and scuttles, funnel bands and stays, bridge windows,
  fairleads and bitts, rust streaks under the hawse and the scuppers, a waterline that is not a ruled edge.
- **Paint.** Flat single colours everywhere. Weathering that costs no triangle: a vertex-colour or shader term
  for road dirt along the sills, rust and salt on working boats, sun-faded tilt canvas, a worn deck.

None of that is a list to tick. If your pictures say something else is worse, do that.

## The rules that bind this work

Read these bullets of `CLAUDE.md` before you touch a model: "Cars, boats and arms are solid through lists",
"What moves is solid through one home: the movers" (shapes are **measured from the drawn models** into
`src/gull/game/moverShapes.json` by `tools/movers-shapes.ts`), "The cruiser in the Range is one plan", "PS Duke of
Devonshire is one ship in two files", "A flag is flown, not built into a model", "The garrison's tank" (both),
"A passenger vehicle is hollow by a plan" (trains are **not** yours: leave `carriage.ts` and `trainModels.ts`),
"A matt surface takes no mirror of the sky", "A shader that does not compile fails silently", "A town-wide mesh
is drawn in tiles", and the budget's line in the commands table.

1. **Solid shapes.** A gull stands on what is drawn. Keep every hull's and body's envelope where you can (length,
   beam, deck and roof heights), so that the measured shapes do not move; add detail inside it or as drawing only
   (rails, rigging, mirrors, aerials: nothing a gull could reasonably expect to stand on may be left unsolid, and
   nothing thin may be made solid without being a post or an arm by the lists' rules). Where a shape must change,
   run `tools/movers-shapes.ts`, say which in your report, and expect the lead to bake (the bake's `scenery`,
   `moorings`, `cars` and `vessels` lists; no cell of the grids should change: prove it with `bake:diff`).
   A mast top stays under 26 m; nothing reaches into the jets' or the helicopters' air.
2. **The plans are not yours.** Which boat lies where (`fleet67.ts`, `moorings1967`, `flotilla.ts`), which car
   drives or parks where (`street.ts`, `roadTraffic.ts`), the cruiser's parts (`cruiser.ts`) and the steamer's
   figures are other people's and are seeded: change none of it. You change how a thing is drawn.
3. **The budget is a hard wall.** The `budget` e2e suite caps draw calls and triangles; File 6's opening is
   already close under its cap. Read `docs/perf/budget-after.md` first. Measure before and after on both presets
   (`node tools/budget.cjs …`, `tools/budget-table.cjs`) at the views in `tools/budget/views.cjs` and put the table
   in your report. Fidelity goes where it is seen: a near shape within some tens of metres and the present shape
   (or a plainer one) beyond, as the people, the trees and the cruiser (`THREE.LOD`, 900 m) already do; instanced
   meshes stay instanced; no new draw call per vehicle. Raise no cap. If a cap must move, stop and say why.
4. **Both presets show the same things.** The performance preset may draw them plainer; it may not leave a vehicle
   or a boat out, and what is solid is the same on both.
5. **Nothing waits for the graphics card, nothing animates on the loading screen**, and the load time must not
   grow: `node tools/measure-load.cjs <url> 3` before and after.
6. **1967.** Every type is of or before June 1967 and is already researched (`docs/1967/`, `research_notes/`,
   `SOURCES.md`): use that; fetch more only from the hosts `dec14.md` allows. No badge, no maker's name, no trade
   name, no real registration and no real ship's name is drawn; a number plate or a name board carries invented
   marks in the period's style. All models are made here, in code: no outside model, texture or picture.
7. **Reduced motion.** Turning wheels and a line that slackens and tautens are fine; anything that flashes is not.

## Keep off

- `src/gull/game/roadTraffic.ts` and `src/gull/game/townsfolk.ts`: the lead is changing both now (vehicles stop
  for people; people keep out of their way). If you need a number from the driver for a wheel's turn or a
  driver's head, read it from the mover's pose and velocity in the view, not from the driver's state.
- The gull's own model (`src/gull/view/gullRig.ts`, `rig.ts`, `gullModel.ts`): the lead's.
- Trains, aircraft, people, buildings, the ground, the roads.
- Agent `walkout` has Files 1, 3 and 4's play; a roads-and-paths agent starts after you: neither touches a model.

## Verify, and show it

- `npm run typecheck`, `npm run lint`, and these alone before the full run: `tests/gull/moverShapes.test.ts`,
  `solids.test.ts`, `afloat.test.ts`, `cruiser.test.ts`, `flotilla.test.ts`, `tankPatrol.test.ts`,
  `tankGun.test.ts`, `riverTraffic.test.ts`, `jets.test.ts`, `helicopters.test.ts`, `flagsWind.test.ts`,
  `m5*.test.ts` (the steamer), `m6*.test.ts` and `m7*.test.ts` (S-197, the Dorothy May, the cruiser).
- Add a test that holds what you promise: every type's near shape under a triangle count you name, a far shape
  for every type, wheels on the ground (no tyre through the road or above it), every moored boat's line ending
  at her buoy, no part of a model outside its measured envelope unless it is named as drawing only.
- Pictures before and after of every type, on both presets, from 3 m and from 40 m, as contact sheets in
  `docs/screenshots/craft/`; and six views in the game (the Embankment's parked cars from the pavement at 1.8 m,
  a crabber alongside from the quay, the moorings from a gull at 15 m, the Lower Ferry under way, the cruiser
  from her forecastle, the tank passing). Look at each one yourself and say what you saw.
- The budget's table, the load time, the trial bake's `bake:diff`.

Decisions you must record for the owner are D112 to D114 (ask the lead for more). Your port is 4279.
