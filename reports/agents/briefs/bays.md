# Brief: the solid pieces the record still asks for (agent bays)

Branch `agent/bays`, preview port 4373, decisions D362 to D366. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then `docs/1967/buildings-record.md` (the record: rows R-26, R-38, R-50, R-52 and R-53 are yours), and the reports
of the two sittings whose ground you stand on: `reports/agents/storeys.md` (the South Embankment's storeys; D345)
and `reports/agents/fronts.md` (the landmarks; its last sections are "Still reads as a model" and "Proposed for
`src/render/fabric/listed.ts`"). The paragraphs of `CLAUDE.md` that begin "A listed house is one line in a table",
"A landmark’s colour says what it is made of", "The list's small monuments stand at fixed places", "An ordinary old
house takes its walling and its storeys from its street", "Fixed scenery changed? Bake", "The bake takes
everything drawn in the fixed scenery as solid", "A cell has two levels", "The garrison's tank drives a fixed
round", "Every place of the people's plans has its own random stream" and "A shader that does not compile fails
silently" are the rules you work inside.

- Your ground: new lines and `extras` in `src/render/fabric/listed.ts` **for the houses named below and no
  others**; `src/render/landmarks67/record.ts` (the small things of the record: a wall, a gateway, a summerhouse);
  `src/render/landmarks67/warfleet.ts` (the kiln); for the last part, the landmarks' own files
  (`src/render/landmarks67/`, `src/render/landmarks.ts`, `rdyc.ts`, `royalDart.ts`, `noss.ts`,
  `src/render/sandquay67/`); tests of your own in `tests/gull/` and `tests/fabric/`; `tools/fronts/`.
- Not yours: every `shop` field and every shop's trade, `src/render/fabric/shops.ts`, `goods.ts` and the dressing's
  boards (agent `trades` is at work there, and adds lines to `listed.ts` too: keep your lines apart from the
  shops' and expect a merge); the wall's and roof's shader and plans (`src/render/fabric/facade.ts`, `wallPlan.ts`,
  `roofs.ts`, `depth.ts`, `nearPlan.ts`, `nearThings.ts`, `streets67.ts`: agent `sides`); the ground, the roads,
  the people's and the dressing's plans, the game's logic. If you must touch one of these, make the smallest
  change, mark it `// handoff:` and list it.

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) The record of June 1967 (`docs/1967/buildings-record.md`) has been worked through sitting by
sitting: the later buildings are out, the ordinary houses have their streets' storeys and walling, the landmarks
have their stuffs and mouldings. What is left of it that can be built without asking the owner is small and
**solid**: bays and gables on a known row, a wall and gateway, a summerhouse, a kiln. After those, the landmarks'
own list of what still reads as a model.

## What to do, in this order (surest first; a commit for each)

Parts 1 to 5 are solid: each changes what the bake reads. **You bake nothing**: the lead bakes when you hand back.
For each, say in the commit's message and in your report where the bake will change cells or lists (by 20 m
square), and what stands near (a file's perch, a guard, a road, a path, a mooring).

1. **The Floating Bridge Inn (R-38; k 3174; its line is in `listed.ts`).** Its entry: two storeys, seven windows,
   the first floor hung with slate, a bay window at each end, all of it painted. So: `slateAbove` in white paint
   on its fronts, seven windows to the long front if the wall's rule can be made to give them without moving a
   door, and a first-floor bay at each end (`bay` with floors `1, 2`: an oriel, solid). It keeps its board, sign,
   lamp and bar (`INN_BOARDS`, `inns.ts`): look that none of them is covered. File 4 flies past it: nothing of
   yours stands in the Higher Ferry's queue, the road or the slip.
2. **The Harbour Office's row on the South Embankment (R-26, D345).** Nos 3125, 3127 and 3128 take canted bays
   through their upper floors, and 3124 and 3285 a gable each on the eaves, as lines in `listed.ts`, like the
   listed houses beside them (York House and Nos 2 to 5, which agent `fronts` drew by hand in
   `src/render/landmarks67/embankment.ts`: match their bays' depth and their paint's family, not their detail).
   Their storeys and eaves are right already (`STREETS_1967`, the storeys' sitting): change no height. **File 6
   perches on the Harbour Office and Files 1 and 2 fly this front**: find every perch, prop, guard and item of
   every file within 30 m (`createMission` on the real town: each file's `perches`, `props`, `guards`, `items`)
   and keep every new solid 3 m clear of each in plan, and out of the line between a perch and what its file
   looks at. Say which bays you left off for that reason.
3. **Mount Boone's wall and gateway (R-50; about (-631, 535)).** A tall battlemented rubble wall with granite
   coping and a gateway of sandstone piers with stepped caps and ball finials. About 30 m of wall 2 m high with
   merlons, and two piers; the gateway stands open (no leaf, or leaves drawn folded back). Place it by the
   entry's words and the ground as drawn: along the boundary it bounds, off every road and pavement as drawn
   (`RoadNetwork.surfaceAt`), off every way people walk and every spot they stand, and not within reach of the
   tank on any round (`TankPatrol.sweep`). Wall and piers solid; finials posts (`addChurchPost` is the pattern);
   coping and joints drawing. Its run is a guess: say so (a D row).
4. **The temple summerhouse above Southtown (R-52; about (-163, -418)).** An open portico of three bays with
   timber Doric columns on a terrace in the hillside: white, about 5 by 2.5 m, under a slate pediment, facing the
   river. Floor, back wall and roof solid; columns posts; it stands on the ground as cut (`footAt`), on a small
   terrace of its own if the hill needs one drawn (a filled deck, as the College's terrace: cut no ground). It is
   seen from across the river: look at it from Kingswear. Its size is a guess: say so.
5. **The east lime kiln at Warfleet (R-53; about (66, -598)).** A quay of 30 m with a kiln near its east end, two
   arched openings under timber lintels. `docs/1967/castleway.md` (line 85 or so) knows the place to 6 m. Settle
   the quay on the foreshore as drawn first, then the kiln as the west one is built
   (`src/render/landmarks67/warfleet.ts`). **File 6 plays here**: the Dorothy May lies on a buoy at (485, −597)
   and S-197's way out passes; keep the kiln and its quay on the shore, clear of every mooring's swing and of
   the channel, and under every sight line File 6 uses (`tests/gull/m6.test.ts`, `m6end.test.ts`,
   `m6pilot.test.ts` name them). If the foreshore as drawn cannot take a quay without cutting ground, stop,
   leave the row and say what it wants.

Then, drawing only (every one of these commits ends "bake: none", and you prove it):

6. **The landmarks that still read as a model**, by the last sitting's own list, worst first:
   - Sandquay's and Noss's sheds and the College's boathouses: long bare walls. Give them what such walls have:
     sliding doors with their rails and a wicket, gutters and downpipes, a row of high lights, vents, a painted
     number or nothing (no words), by each shed's own plan. Flat on the wall and in the near level
     (`trim.ts`, `kit.thin`, `kit.close`); nothing solid, nothing over File 4's sight lines at Sandquay.
   - The Royal Dart Hotel's and the Yacht Club's glass: one dark sheet by day. Dress it as the other landmarks'
     glass (`DRESSED`: panes, nets, a blind; lit at night).
   - Kingswear's school and chapel: plain walls of the town's builder. Their stuffs and windows after their
     entries where they have one, else the ordinary thing by rule.
   - Dartmouth Castle from six metres: dressings that stand proud at the openings, the loops and the gunports.
     File 6's and File 8's perches and rooms are here: drawing only, and nothing over a doorway a gull walks
     through.
   - The College's windows near to: glazing bars in the near level.
7. If time is left: what you yourself see as the next worst building when you fly both banks at a gull's height
   on Smooth, said first in your report before you build it.

## Rules for every commit

- **A new solid thing is tested where it stands.** For each of parts 1 to 5 add to a test of your own
  (`tests/gull/bays.test.ts`): nobody of the crowd stands in it and no walker's route passes within reach on both
  presets (the pattern is `tests/gull/monuments.test.ts`); it is off every road and pavement as drawn; the tank's
  sweep clears it; it keeps the trains' and the jets' and the helicopters' rules where they apply; nothing of it
  hangs in the air or stands in the ground by more than 0.15 m (`footAt` under each corner).
- **No building is renumbered, none becomes or stops being a shop, and no height changes but by the bays, gables
  and new things named here.** `tests/gull/listed.test.ts`, `tests/fabric/facadeAudit.test.ts` (say which of its
  figures moved and why), `tests/fabric/streets67.test.ts`, `tests/gull/townsfolk.test.ts`,
  `tests/gull/streams.test.ts`, `tests/gull/solids.test.ts`, `tests/gull/fronts.test.ts`,
  `tests/gull/landmarks67.test.ts` (its caps on triangles: raise none without saying what it buys).
- **The low preset has almost no room before the title**: 7.67 M vertices of a 7.73 M cap and 55 programs of 56
  (`gate` suite). Add no material and no program; what you add near the camera goes in the near level, which is
  made when the camera comes to it. Run `npm run e2e -- --only budget` and `-- --only gate` before you hand back
  and give their figures before and after; raise no cap.
- **Look after every change**, from the street and from a gull's height, on Balanced and on Smooth
  (`performance`), and once on Ultra and once at night: `tools/fronts/shots.cjs` with an eyes file
  (`npx tsx tools/fronts/eyes.ts`) is the landmarks' picture tool; add your new things to its eyes.
- What is a record and what is a guess is said in the file beside the thing and in your report. Sources are read
  for what each thing is; no text, plan or picture is copied. No lettering, no words for the player, no real
  person's name, no brand.
- No download, no install, no new dependency. If a command is refused, stop that line of work and say so in the
  hand-back; do not work round it.

## Verify and hand back

Type check (it reads the tests), lint, your tests and the ones above, each alone with its count; a build;
pictures before and after from the same eye, kept small in `docs/screenshots/bays/`. Commit and push after every
checked step: the machine has been restarted three times today. Report in `reports/agents/bays.md`: each part as
done, changed or left and why; for each solid part where the bake will change, what stands near and how far;
the figures of the budget and the gate before and after; the tests run with their counts; what is a guess; rows
D362 to D366 in `reports/backlog.md` for anything the owner must decide (built as you recommend, recorded as
open); what you still see as a model; every `// handoff:`; and a paragraph for `CLAUDE.md` at the foot of the
report (the lead adds it).
