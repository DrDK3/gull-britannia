# Brief: the ordinary houses to their streets (agent storeys)

Branch `agent/storeys`, preview port 4383, decisions D341 to D345. Read `CLAUDE.md` and
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds) first,
then `docs/1967/buildings-record.md` (the agent `record`'s, 25 December: rows R-5 to R-10, R-18 to R-21, R-34 to
R-37 and R-69 to R-71, its §2 "The ordinary streets" and §3 "The low houses, by number" are your work), the two
houses' sittings' reports (`reports/agents/houses.md`, `reports/agents/houses2.md`) and `docs/1967/fabric.md`. The
paragraphs of `CLAUDE.md` that begin "A listed house is one line in a table", "A house's storeys are counted from
its street", "A house on a hillside stands on a shelf cut for it" and "A building's look is seeded by its number"
are the rules you work inside.

- Your ground: `src/render/fabric/` (`streetFit.ts`, `facade.ts`, `listed.ts`, `rows.ts`, `terrace.ts` and new
  files of your own), the town builder in `src/render/dart.ts` only where it reads the fit and the walling (mark
  every change there `// Gull Britannia: (storeys)`), the tests' real town where it must build what the game
  builds (`tests/fabric/realData.ts`, `tests/fabric/facadeAudit.ts`), tests of your own in `tests/fabric/` and
  `tests/gull/`, `tools/houses/`.
- Not yours: the landmarks and every building with a file of its own (agent `fronts` is in
  `src/render/landmarks67/`, `src/render/landmarks.ts`, `station.ts`, `bayards.ts`, `rdyc.ts`, `royalDart.ts`,
  `noss.ts`, `src/render/sandquay67/`: rows R-1 to R-4 are its), the shops' trades and lettering (`shops.ts`,
  `docs/signs.md`), the ground and the roads, the people, the buildings that were something else in 1967 (R-11
  to R-13, R-15, R-16, R-27 to R-30, R-42 to R-47, R-54, R-55, R-61 to R-67: agent `was67`).

## Why

The owner, 25 December, in their own words: "Please maxise graphic fidelity and accuracy of all buildings in the
game." (O-104.) Two sittings have given every wall depth, courses and its small real things. The record then
found the largest fault still standing, and it is not in the drawing but in the heights: **the houses nobody
listed are a storey or two too low.** The data gives most of them 6.9 m from base to top, which is a default and
not a measurement, and on these slopes that leaves the eaves 3 to 4.5 m over the pavement: one row of windows,
between listed neighbours of three storeys. 33 of 56 in Newcomen Road and Lower Street, 5 of 5 in Foss Street,
40 of 64 in Above Town. From a gull's height the old town reads as a mouthful of broken teeth, and it is the
first thing a stranger from Dartmouth would see. The second fault is that every street gets the same walling by
the same odds, where the record gives each street its own (brick on upper Victoria Road, hung slate in the old
streets).

That the unlisted houses had the storeys of their neighbours is **inferred** (the listed houses on both sides,
and the conservation area appraisal's words for each street); no source gives any one of them. The lead builds it
as the record recommends (D336) and says so to the owner.

## What to do, in this order

1. **Measure first.** A table, committed before any change (`docs/1967/storeys.md`): for every street of the
   record's §2, the unlisted houses, each one's eaves over its street as built today and the rows of windows it
   shows, and the same for its listed neighbours; with a picture of each street from a gull's eye (20 to 30 m
   up, looking along it) on Balanced. `tools/houses/shots.cjs` has the camera work. This is the "before".
2. **Drawing first, nothing solid** (each commit says "bake: none"):
   - **R-21** hung slate by street: weights by street in `facadeFor`; a shop may take slate above its shopfront;
     exposed gables slate-hung in the old streets. **R-37** slate missing from lines already in `listed.ts`.
   - **R-20** brick on upper Victoria Road and its side streets (brick 45, painted brick 20, render 35), with
     stone or yellow-brick heads.
   - **R-7** Duke Street's north side as three plain fronts of the 1950s (where the bombs fell): brick or flat
     render, wide metal casements, a flat parapet; heights as they are.
   - **R-69** Lake Street's south row, **R-71** the back lanes' thick rubble cottages (small deep windows, a
     black plinth, no quoins or strings), **R-34** to **R-36**.
   One table keyed by street is the home for all of it (the record's §2 gives the last column for each street),
   read by `facadeFor`; a house's look stays seeded by its number, so a street's new odds change only that
   street. No shop is made or unmade, no building renumbered, no trade moves (`facadeAudit` counts the trades).
3. **Then the storeys** (solid: each commit says "bake: <which streets>"):
   - **R-5** a least number of storeys by street, in the same table, read where the street fit lifts the eaves
     (`fitBuilding`, `src/render/fabric/streetFit.ts`): an unlisted house on such a street has its eaves raised
     to hold that many storeys over its street, to the height the street's listed houses have (the record's
     figures: Foss Street 7.0 to 7.9 m, Lower Street and Newcomen Road 8.0 to 9.0 m, Victoria Road 8.0 to
     8.1 m, Duke Street's south side about 9.5 m, Fairfax Place three storeys, Church Close two and a half, the
     two-storey streets 5.6 m). Vary it by the house's number within the street's range, so that a row is not
     one ruled line, and step it down a falling street as its listed neighbours step.
   - **R-26** the unlisted row south of the Harbour Office on the South Embankment and **R-31** the three low
     houses on Mayor's Avenue are heights by this same rule: yours.
   - Leave as they are: landmarks, every line of `listed.ts`, houses under a perch (`PERCHED`), garages, sheds
     and stores (a low outline that is plainly not a house: small, or behind a row), and Kingswear (its level
     rows have their own rule: `kingswear4`).
   - **Houses the rule cannot do well** take a line in `listed.ts` instead (a line may be given to a house that
     is not on the list): the record's §3 has them by number.
   - A house's floors must meet its neighbours': `tests/fabric/facadeAudit.test.ts` counts the pairs out of
     line (23 of 25 on streets and 204 of 210 in all today) and neither may fall. A raised house takes a pitched
     roof of its row's kind and a stack; nothing of it may overhang the street or stand through a neighbour's
     wall.
4. **After**: the same table and the same pictures again, side by side with the first, on Balanced and Smooth,
   and a count: how many unlisted houses show one row of windows on a three-storey street before and after.

## What must not move, and what will

This sitting changes roofs, so it is a bake, and the lead bakes (you bake nothing: say "bake: <where>" in each
commit that needs one, and keep solid changes in commits of their own, after the drawing). Before you raise a
house, know what looks over it or stands on it:

- **File 3.** Sgt Sorokin reads the Boat Float from St Saviour's tower over Nos 8 and 9 the Quay (eaves 12.7 m):
  nothing between the tower and the float, and nothing between the bank's roof (the nest, `BANK_FLAT`) and the
  float, may rise into his line or the nest's. R-10's house 2978 on Church Close is under that line: keep it and
  its neighbours under 12.7 m with a metre to spare, and prove it with a test of your own that casts the two
  lines over the houses as built. `tests/gull/m3pilot.ts`, `camera.test.ts`, `listed.test.ts` hold today's.
- **File 1** plays before Nos 5 and 6 Bayard's Cove, the two Custom Houses and the fort, with a windowsill on
  Morocco House's front; Newcomen Road's 3299 and 3293 are over it. Raise nothing that stands over a perch, a
  lamp, the gutter or the sentry's table, and nothing that shuts the view from the nest to the first perch or
  from the fort's wall to the table.
- **Files 1 and 2** perch on St Saviour's roof at (-396, 346) and start from the station's flat (-277, 372).
- **Every perch on a roof** follows the baked roof (`PERCHED`, `src/render/fabric/streetFit.ts`): list every
  perch, survey station and scripted landing within 30 m of a house you raise, in your report, with the house's
  number and how much it rose.
- **The hill's cut** reads a house's eaves as built (`housesToCut`, `src/render/layout67/hillCutSkips.ts`): a
  house raised shows more wall, so its shelf may be cut less, and the ground moves. Decide it on purpose: the
  shelf is cut for the house's eaves **as they were** (so that no ground moves with this sitting) unless you can
  show the ground is better for moving. Say which in the report. `tests/fabric/hillCut.test.ts` holds the rule.
- **`tests/fabric/housesSame.test.ts`** holds every wall and roof vertex to the last bake: your solid commits
  change it on purpose and record their own figures with a line saying why; your drawing commits must not.
- **What hangs on a wall**: boards, signs, lamps, the dressing's wall pieces (`WALL_ANCHORS`), the small real
  things of the second sitting (gutters, pipes: they must follow the new eaves), inn boards (`boardFoot` finds
  the blank band between two rows of windows: check it still does). `tests/gull/signsFit.test.ts` and the
  dressing's tests hold them; look at a picture of each street's boards.
- **The dressing's and the people's plans read the data as it was** (they have their own copy of the shop
  rule): a raised house must not make or unmake a shop, move a bench or a person. `tests/gull/townsfolk.test.ts`
  and `streams.test.ts` hold the solid street; they must pass unchanged.
- **The tank and the traffic** read roads, not houses; nothing here should touch them. If a test of theirs
  fails, you have moved something you did not mean to.

## What it may cost

A taller wall is no more triangles (the openings are drawn in the wall's shader), so the frame should not move:
show it (`tools/budget.cjs` at `s05_town_roofs_oblique` and one street view, both presets, before and after).
Load time within 0.3 s. No new texture.

## Tests of your own

- The table is the test's source: every unlisted house on a street with a least number of storeys shows that
  many rows of windows on its street wall, or is named in a short list of exceptions with a reason each.
- No house the rule raised stands over a file's sight line (File 3's two lines; File 1's from nest to perch).
- The walling by street: over the real town, each street's shares are within a few points of its line.
- No building renumbered, no shop made or unmade, no trade moved (compare with the town as it was).

Run before every push: `npm run typecheck`, `npm run lint`, your own tests, `tests/fabric/` whole,
`tests/gull/listed.test.ts`, `signsFit.test.ts`, `townsfolk.test.ts`, `streams.test.ts`, `camera.test.ts`,
`sandquay67.test.ts`. The scripted flights (`m1*`, `m3*`, `strangerFinishes*`, `firststarts*`) are the lead's to
run after the bake; if you can show one fails for a reason of yours before a bake, say so.

## Pictures and the hand-back

Pictures in `docs/screenshots/storeys/`: each street before and after from the same eye, on Balanced and Smooth,
and three from a file's own camera (File 1's nest, File 3's nest, File 1's first perch) before and after. Look at
every one yourself and say what you saw, faults included.

Hand back with `reports/agents/storeys.md`: what changed street by street (how many houses, by how much), every
perch and sight line near a raised house, what is inferred and what guessed, the figures (the audit's pairs, the
count of one-row houses before and after, the frame, the load), the list "bake: <where>" by commit, what is left,
and D341 to D345 as rows in `reports/backlog.md` (open, built as you recommend). Put a paragraph for
`CLAUDE.md` at the foot of your report (the table by street, who reads it, what a new street's line needs,
which tests hold it): the lead adds it. Say plainly if any command of yours was refused by a permission or safety check, and do not
retry it or work round it: tell the lead.
