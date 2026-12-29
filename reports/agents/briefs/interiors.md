# Brief: the interiors (agent interiors; O-131, the owner's Phase 4, part 5b)

The owner's message of 29 December is in `reports/agents/briefs/o128-owner.md`, word for word. Read all of it first.
Yours is **5b**. The owner's words:

> Interiors. Bring them to the standard of the town outside, in this order: submarine (m4props.ts), Colonel's office
> (m6props.ts), Old Battery, ferry deck.
> * Replace flat, even colour with real materials, wear, contact shadow and motivated light from lamps, hatches and
>   windows.
> * Let light lead to the route, the danger and the object that matters.
> * Tell the room's story with about a dozen well-chosen things at gull height.
> * Improve the stiffest people seen close to: weight shifts, glances, and hands that hold.
> * Leave File 4's sound rules, routes and sight lines unchanged.
> * Show me before and after from the player's camera, on Smooth and Balanced.

Not yours: the camera that stands inside people and curtains (5a: agent `nearlens`, to start after you; you will
both be in the same rooms, so leave `src/gull/view/chaseCam.ts` alone and say in your report where the camera was a
problem), and File 6's night sky (5c: the lead).

## The four rooms, and where they are

1. **The submarine, S-197 (File 4)**: `src/gull/view/m4props.ts` (1,894 lines) draws her; `src/gull/game/m4.ts`,
   `m4watch.ts` and the rooms it adds to the world (`W.addRoom`: the hull's enclosure, the loading hatch, the conning
   tower) are the game. `CLAUDE.md`, "Files 3 and 4 each have a middle" binds, word for word: Golubev at his set, the
   pipe over his desk (the `pipes:office` perch), the wheel on its spindle, the hatch, what is heard (`HEARD`), who
   sees what from where. **Nothing of that moves**: no solid added, moved or removed, no perch, no sight line, no
   route, no sound rule. What a guard can see is decided in the game, not by what you draw; what you draw must not
   make the player believe otherwise (a thing drawn across a sight line that the game sees through is a lie).
2. **The Colonel's office (File 6)**: `src/gull/view/m6props.ts` (952 lines); `src/gull/game/m6.ts` (the pavilion's
   rooms: `PAV.room('office', …)`), the warrant in the tray, the curtain the owner's camera ended up inside.
3. **The Old Battery**: the casemates at Dartmouth Castle, File 8 ("Casemate Closed", `src/gull/game/m8.ts`; found in
   free flight) and File 6's way in and out (`batteryWay`). Find where its inside is drawn (the castle's own file
   `src/render/landmarks67/castle.ts`, `batteryDetails`, is fixed scenery and **solid by being drawn: a change there
   is a bake, which you do not do**; File 8's own props are a view file of the mission). Do what can be done in the
   mission's props and in materials and light; list what would need the fixed scenery changed and leave it.
4. **The ferry deck (File 5)**: PS Duke of Devonshire, `src/gull/view/m5props.ts` (`buildSteamer`),
   `steamerView.ts`. `CLAUDE.md`, "PS Duke of Devonshire is one ship in two files" binds: her solids are one
   function and **her lying shape in the other files is measured from the drawn model, so a change to what
   `buildSteamer` builds changes the bake's `scenery` list**. Keep every solid part's shape as it is (materials,
   wear, light and things that are drawing only are free); if you must change a shape, say so loudly: it is a bake.

## What "the standard of the town outside" is

Read how the town was brought up, and use its means, not new ones: `CLAUDE.md`, "A matt surface takes no mirror of
the sky" (`src/gull/view/finish.ts`: a material's roughness says whether it shines), the walls' and the ground's
weather and wear (`reports/agents/patina.md`, `paving.md`, `swatch.md`: made layers and CC0 photographed grounds
already in the build), contact darkness at walls and under things, lamps that light (`src/gull/view/lamplight.ts`,
`reports/agents/cinema.md`: one table of light), people seen close to (`reports/agents/portrait.md`, `manner.md`:
cloth, faces, hands, a manner of standing and moving). The files' own people are drawn by
`src/gull/view/figures.ts` and `missionView.ts`: the stiffest of them seen close to in your four rooms (Golubev at
his set, the captain, the Colonel, the skipper and Krull on the deck, the men in the casemates) are yours to give a
shift of weight, a glance and hands that hold what they hold, **as drawing only**: where a man stands, which way he
faces for the game, what he sees and when he moves are the game's and do not change.

For each room, in this order of worth:

- **Light first.** Where does light come from in this room in the story (a hatch, a lamp over a desk, a scuttle, a
  window, the gunport's daylight)? Make that the light, let the rest fall off into a dark that still reads on Smooth
  and on a poor screen, and **use it to lead**: the way through is the lit way, the danger (a man's eye, his lamp)
  is seen before it sees you, and the thing the file is about (the wheel, the warrant, the lever, the dog's collar)
  sits in the best light in the room. Under reduced motion nothing flickers. A real light costs every material it
  touches on every frame: count before you add one (below), and prefer the town's means (the lamp table, baked or
  vertex-painted falloff, an emissive shade with a pool painted under it).
- **Materials and wear.** Steel that has been painted five times and chipped at every hatch coaming; a deck
  scrubbed pale where feet go and dark at the edges; a desk's leather, a carpet's worn path to the door; stone that
  is damp at the foot. One made texture set a room at most, shared where it can be; no flat even colour left at
  gull height. Check after any shader edit that nothing vanished (`CLAUDE.md`, "A shader that does not compile fails
  silently").
- **Contact.** Where a thing stands on a floor or against a wall, it darkens it.
- **A dozen things at gull height** that tell the room's story with no word needing to be read: who works here,
  what he is fond of, what he was doing when he left. Dry, humane, bureaucratic (the bible: guards are human, a bit
  bored, fond of tea). Drawing only, clear of every route and sight line, none hiding the thing that matters. Cyrillic
  only on a sign or a stencil and then correct; no real firm, brand or person; no real arms.
- **People**, as above.

## Proof

- **Before and after from the player's camera** (the chase camera in play, not a free camera), on Smooth and
  Balanced, for each room: the way in, the middle, the thing that matters, the way out; at 960 by 540; in
  `docs/screenshots/interiors/` as pairs. Take the befores first, all of them, before you change a line. Once on
  Ultra and once under reduced motion.
- **The game unchanged**: File 4's tests (`tests/gull/m4*.test.ts`, the pilot on its seeds, `planprompt34.test.ts`,
  `strangerFinishes34.test.ts`), File 6's (`m6.test.ts`, `m6pilot.test.ts`, `m6end.test.ts`), File 5's and File 8's,
  `camera.test.ts`, `photographs.test.ts` (a print must look at something), `moverShapes.test.ts` and
  `solids.test.ts`: each alone, before and after, with the same results.
- **What a frame costs**: `tools/budget.cjs` at each room's view (add a view to `tools/budget/views.cjs` for a room
  that has none), draw calls and triangles before and after; the `budget` and `gate` suites pass with no cap
  raised; the load to the title no slower (`tools/measure-load.cjs`, turn about).
- The lead runs a trial bake when you hand back, and it must change no cell and no list.

## Hand back

`reports/agents/interiors.md`: room by room, what was flat and what it is now, where the light comes from and what
it leads to, the dozen things and what each says, who moves how; the pairs; the tests before and after; the frame's
cost; what you left (and what in fixed scenery would need a bake); the decisions you took for the owner (D652 to
D657), each built as you recommend and recorded as open; a paragraph for `CLAUDE.md` at the foot. If time runs
short: the submarine finished and proved is worth more than four rooms begun.
