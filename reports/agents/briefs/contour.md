# Brief: Kingswear's waterfront and hillside: the Yacht Club and its neighbours, the church on Lower Contour Road, Spittis Park, Orchard Park, the contour roads (agent contour)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, sources, how to verify and hand
back: all of it binds and is not repeated here). Then what earlier passes found: `docs/1967/rdyc.md`,
`docs/1967/kingswear-audit.md`, `kingswear-third.md`, `kingswear-fourth.md`, `kingswear-fifth.md`,
`docs/1967/churches.md`, `docs/1967/landmarks-audit.md` (its Kingswear sections), and item 4 and "What will bite you
here" of `reports/agents/briefs/kingswear6.md`.

- Branch: `agent/contour`. Preview port: 4262. Scratch: the path the lead gives you.
- Your ground: Kingswear inside `KINGSWEAR_BOX` (`src/render/layout67/plan.ts`) **except the railway**: not the
  running lines, the yard, the platforms, the train shed, the station building, the goods shed or the trains. Those
  are a later agent's (`kingswear6`, items 1 to 3 of its brief), and you leave them as they are.

## The owner's words

15 December 2026:

> "RDYC is not historically accurate - this is an old building, please cross-reference with pictures and revise.
> Please ensure buildings around RDYC are also historically accurate (this is a landmark area in Kingswear)."
>
> "The church on lower contour road is not historically accurate."
>
> "Spittis Park and Orchard Park on lower contour road are not historically accurate."
>
> "every road needs to be checked for completion - some roads are incomplete and lack graphic fidelity. Some are
> broken, incomplete and have bushes growing in them."

14 December 2026:

> "Please ensure lower and higher contour roads in Kingswear are historically accurate in detail."

Take each as a flat statement of fact by someone who knows the place. The Yacht Club has been asked for twice: the
first pass changed only what stood on its terrace (`docs/1967/rdyc.md`) and kept the house as drawn from photographs
of 2026. The owner is telling you the house itself is wrong.

## The method: the record first

For each thing below, in your research file (`docs/1967/kingswear-sixth.md`) before you change a line of code: what
stood there in June 1967, with its source and V (read from a source), E (estimated) or A (assumed); then what the
game draws; then the differences, loudest first. Sources: the 25-inch sheets of about 1904 and 1936 and the six-inch
of about 1960 through `tools/kingswear/sheet.py` (fit them by your own control points on things that still stand);
any National Grid 1:2,500 sheet of the 1950s or 1960s that is scanned; the air photographs on
`britainfromabove.org.uk` (EPW024180, EPW024210, EPW024212, EPW024214, EAW007575, EAW007576 and any other of
Kingswear you find); the list entries on `britishlistedbuildings.co.uk` (the hotel, the Priory, Kittery Court, the
church, the houses of the Square and Priory Street: an entry's words are the best description of an old building you
will get); Wikipedia's articles. Look at the pictures you can reach and say what each shows. The owner's own
photographs are not in the repository and you cannot see them: say plainly in your report which things you could
only estimate, so the owner can send a picture of exactly those.

## The work, in this order

1. **The Royal Dart Yacht Club** (`src/render/rdyc.ts`; the frame's origin, so it does not move). It is an old
   building. Settle from the record: its date and its parts (what was the original house, what was added and when,
   and what of today's building is later than 1967); its walling, storeys, roofs, gables, bays, turret, chimneys,
   balcony and windows as they were; the quay before it, its slip or steps, its flagstaff and starting box; what
   the club kept on the hard. Then redraw the house to that, part by part, with the detail of a landmark (the
   churches' and the old houses' kits show the level: geometry for openings, not paint). Its four pines are fixed
   scenery shaped on the CPU (`buildRdycPines`): keep them unless the record says they were not there. Pictures
   before and after from the river, from the ferry slip and from above, on both presets.
2. **The buildings round it: the landmark area.** From the lower ferry's slip and the Square south along Priory
   Street to Kittery Court and beyond, and up to the church: the Royal Dart Hotel and its tower beside the station
   (the station itself is not yours), the Priory, Kittery Court, the houses and stores of Priory Street and the
   quay, the Ship Inn (which building it is has never been settled: `reports/backlog.md`, D57: settle it), the
   Steam Packet Inn, the slip and its walls. For each: is it the right building in the right place with the right
   storeys, walling and roof (`src/render/fabric/listed.ts`: a listed house is one line; `KINGSWEAR_HOUSES` for a
   wide house in ranges; `INN_BOARDS`), is something of today drawn that came later (out by its place, its number
   kept: `LATER_AT`, `KINGSWEAR_LATER`), is something of 1967 missing (`BUILDINGS_1967`).
3. **The church on Lower Contour Road.** First settle which church the owner means and what it was in June 1967
   (the sheets letter every church and chapel; the game draws a chapel with a front to Brixham Road in
   `src/render/landmarks67/kingswearPlan.ts`, and St Thomas's above the Square). Then draw it as it was with the
   churches' kit (`src/render/landmarks67/churches.ts`, `churchPlan.ts`; research in `docs/1967/churches.md`): its
   plan, walling, roof, windows, porch, bellcote or tower, its ground and its wall to the road.
4. **Spittis Park and Orchard Park.** Both are on Lower Contour Road (the owner, 15 December; neither name is in
   the game's data, so find them on the sheets and today's map by the road's line). What stood on each in June
   1967: the sheet of about 1960 and the air photographs will show whether each was houses, an orchard, a field or
   a building site, and which of today's outlines and roads are later. Then make the game agree: houses that were
   not there out by their place (numbers kept), roads that were not there out by a point (`MODERN_ROADS_AT`) with
   the stub trimmed to the last junction, the ground repainted for what it was (`AREAS`, `drape1967`; a repaint for
   looks alone in `drapeDrawn`), orchard trees or hedges where the sheet has them (a change to which trees exist
   is a bake), and the houses that did stand given their storeys and roofs.
5. **Lower and Higher Contour Roads, in detail**: item 4 of `reports/agents/briefs/kingswear6.md`, which is yours
   now, and with it **every road and path of Kingswear checked for completion** (the owner's first item of 15
   December). Agent `roads` is writing the audit for Dartmouth's side at the same time (a test on the real town
   that lists every strip inside a building, every end that is not a junction, every strip that floats or is
   buried, and every tree, bush or hedge of the plans standing in a drawn road or path): do the same four counts
   for the roads inside `KINGSWEAR_BOX` in a test of your own (`tests/gull/contour.test.ts`; do not edit theirs),
   before and after, and drive them down. A bush in a road is the woods' or the gardens' plan against the road as
   drawn: mend the rule that put it there, not the one bush.

## What will bite you here

- **The railway is not yours, and it runs through your ground.** Nothing solid within 2.5 m of a running road's
  centre line or 9.5 m of a crossing gate's hinge (`reports/agents/trains.md`); the formation is cut after the roads
  (`layKingswearFormation`); do not move a platform, a siding or the station building.
- **File 5 ends at Kingswear's slip and station, File 6 plays over the village, and the survey has stations here.**
  After your trial bake their flights and the guards' feet pass (`tests/gull/m5*.test.ts`, `m6*.test.ts`,
  `strangerFinishes5.test.ts`, `strangerFinishes6.test.ts`, `filesFeet.test.ts`, `photographs.test.ts`).
- **The ground is made in two places** (`src/render/dart.ts` and `tests/fabric/realData.ts`), houses on the hill
  stand on shelves cut after the roads (`cutBehindHouses`), and Kingswear's long outlines are houses on the level
  (`CLAUDE.md`). A road you move moves the shelves beside it.
- **A lookout stands on St Thomas's tower, the lychgate is on its churchyard path, a garrison post stands behind
  the Steam Packet Inn, and eleven people wait on the platform**: each is held by a test. Work round them or move
  them with their tests.
- **The driven roads feed the traffic, the kerb parking and the tank's round all over both towns**: a change to
  which roads are driven reshuffles the 58 vehicles and the parked cars everywhere (a bake of the `cars` list). Make
  such a change once, say what moved, and expect agent `roads` to be doing the same across the river: tell the lead
  in your report exactly which roads you opened, closed or moved.
- **No building is renumbered** (`keepNumbers`; `tests/gull/sandquay67.test.ts` pins the count), and a line in
  `listed.ts` never makes or unmakes a shop.
- **Names and faces.** A real person's name is never drawn; an inn's or a club's own name is the game's to draw.

## Verify and hand back

As `dec14.md` sets out. Your report is `reports/agents/contour.md`, and its first section is for the owner: thing by
thing, what it was in 1967 and how you know, what the game drew, what it draws now, with a before and an after
picture of each, and the short list of things you could only estimate and would mend at once from one photograph.
