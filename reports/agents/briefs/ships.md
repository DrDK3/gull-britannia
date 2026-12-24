# Brief: the larger ships on the river (agent ships)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds). Then `reports/agents/vessels.md`, `reports/agents/airnavy.md` and `reports/agents/craft3.md`: the three
rounds before yours on the river, whose kits you will use and whose standard (the patrol craft's and the
helicopters', as the owner last approved them) you are to reach. Then `docs/1967/vessels.md` and
`docs/1967/afloat.md`: what each ship is.

- Branch: `agent/ships`. Preview port: 4369. Scratch: the path the lead gives you.
- Your ground: the larger vessels as drawn: `src/render/afloat/lying1967.ts` (`paddler1967`, `coaster1967`,
  `tanker1967`), `src/render/afloat/ferries1967.ts` (`rds1967`: the river boats; `float1967` and `tug1967`: the
  Lower Ferry; `bridge1967`: the Higher Ferry; `gilbert1967`), `buildSteamer` in `src/gull/view/m5props.ts` (PS Duke
  of Devonshire), the kit in `src/render/vessels.ts`, `fitOut.ts` and `deckGear.ts`, their studio subjects
  (`src/studio/subjects.ts`, `river:<name>`) and their tests. The patrol craft, S-197, the cruiser and the picket
  boat were agent `airnavy`'s on 23 December and the moored fleet agent `craft3`'s this morning: look at them beside
  yours, and touch them only where a fault shows.
- Decision numbers: yours are D258 to D261.

## Why

The owner, 24 December, in their own words:

> Please improve graphic fidelity of larger ships on the river.

This is the fourth time in a week the owner has asked for more fidelity of one kind of thing (O-68 "all boats,
ships, cars and lorries", O-85 and O-86 the helicopters and "the Russian military ships", O-87 the dog). Each time
the thing was redrawn and the owner then asked for the next. The larger ships have had two rounds (`vessels`, and
loose parts by `craft3`), and the tenth review's audit called the ferries, the paddler and the river boats "at" the
standard at 9,546 to 38,765 triangles: **the owner, who flies past them, does not agree.** So do not start from the
triangle counts. Start from what a player sees.

In the same message the owner asked for the river's water to be less of a mirror and less shimmery; the lead is
doing that now (`src/render/water.ts`: not yours). A ship is seen against that water and reflected in it, so take
your last pictures after merging the lead's branch.

## What to do, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **Look first, and write down what is wrong.** Every vessel of 20 m and more that a player meets, each from three
   eyes in play on Balanced and on Smooth (free flight, a breeze): a gull passing at 40 m and 15 m up; a gull
   standing on her; a gull on the nearest quay or 150 m off across the river. The list: PS Duke of Devonshire
   (`FIXED_AFLOAT_1967`'s `duke` and File 5's and free flight's prop: one ship, `steamerSolids`), PS Totnes Castle
   in her sheds and PS Kingswear Castle laid up in Old Mill Creek, the coaster on the buoys (49 m), the coastal
   tanker at Sandquay (40 m), MV Dartmouth Castle and MV Berry Castle at the quay and the two river boats under way
   (`cardiff`, `greenway`), the Higher Ferry (the floating bridge on her wires, with her cars), the Lower Ferry's
   float and tug, and, for comparison only, the two patrol craft, S-197 and the cruiser. Make one sheet a ship
   (`docs/screenshots/ships/before_<ship>.jpg`) and one paragraph a ship in your report: what reads as a model
   and not as a ship. Things to ask of each: is the hull a ship's hull (sheer, flare, tumblehome, a stem and a
   counter or cruiser stern; plating lines, a boot-topping, draught marks, rust streaks under the hawse and the
   scuppers), or a box with a pointed end? Are the superstructure's windows and doors openings with frames, or
   paint? Is there a bridge one can see into? Masts with stays and derricks with their gear, or bare poles? Rails
   with stanchions, or slabs? Boats under davits, ventilators, winches, hatch covers with their battens, an anchor
   in a hawse pipe, a funnel with a rim, a pipe and a band? Paddle boxes with their slats and the name on the fan;
   paddle wheels that are wheels with floats? Does anything shine that should not, or sit flat that should shine
   (`src/gull/view/finish.ts`)? Is the far model (beyond its LOD distance) a different colour or shape from the
   near one, so that she pops as one flies in? Does she sit in the water or on it (a waterline, a wake when under
   way, the reflection)?
2. **Redraw the worst first**, to the patrol craft's standard: the lead expects the coaster, the tanker and the
   paddle steamers to be the worst, since a gull lands on them and they are the largest things on the river after
   the cruiser. Use the hull loft and the kit (`Kit` in `src/render/vessels.ts`: `k.as('measure', …)` and
   `k.as('draw', …)`, `Kit.drawing`), as `airnavy` did.
   - **The measured shape must not move.** A lying vessel is solid through her measured shape, which is in the
     bake's `scenery` lists (`sceneryLists`); a mover's is in `src/gull/game/moverShapes.json`
     (`tools/movers-shapes.ts`; `tests/gull/moverShapes.test.ts`); the Duke's is `steamerSolids`
     (`src/gull/game/m5.ts`: not yours) with File 5's perch on her box tops and the survey's station on her saloon
     roof at 3.9 m. Keep each old outline as the measured set and draw the new one, so that no deck a gull stands
     on moves and nothing is baked. If a ship cannot be made right without moving a deck, a mast or a funnel, stop
     there for that ship, write down exactly what would move and by how much, and go on to the next: the lead does
     that change and the bake with the scripted flights in hand.
   - Nothing hangs in the air: `looseClusters` (`tests/gull/looseParts.ts`) finds none on any of yours.
   - A flag is flown, not built in (CLAUDE.md, "A flag is flown"): keep each ensign's hoist where it is.
   - Names: the game's own only (the ones `FIXED_AFLOAT_1967` and the ferries' list already carry). No real
     company's name, house flag or funnel mark; an invented one in the game's manner is welcome (say what it is).
3. **Under way.** The Higher Ferry, the Lower Ferry and the river boats move: paddles that turn with her speed
   (`VesselState`), a bow wave and a wake that fit her (read `src/render/boatWater.ts` before touching it: the
   lead is in `water.ts`, so keep to the vessels' side and say what you changed), smoke from a funnel that is in
   steam (honour reduced motion: standing smoke), the floating bridge's wires rising wet from the water ahead and
   falling astern, the Lower Ferry's tug lashed alongside with her fenders. People aboard are the people's
   business (agent `faces`'s shapes): place them, do not redraw them.
4. **Far off.** Each ship's far model keeps her colours and her outline, so that nothing pops between the two.
   Give the distances and a picture either side of each change-over.

## What binds you

- Nothing of the game moves: no solid, no measured shape, no deck's height, no perch. `src/gull/game/` is not
  yours, nor `public/geo/` (the lead bakes; a trial bake by the lead must change nothing).
- **The cost.** Read `docs/perf/budget-after.md`. The room is small: about 40,000 triangles at the Lower Ferry's
  view on Performance and 150,000 at File 6's opening on Balanced; the `budget` suite's caps are not raised
  without the lead. Run it on both presets at the start and at the end and give both tables. Detail a gull sees
  only within 60 m belongs in a near model; the draw calls of a view do not rise.
- "A matt surface takes no mirror of the sky": weathered paint, canvas, rope and timber at 0.85 or more; glass,
  brass and varnish under 0.55. Look on Smooth, on Balanced and, once, on Ultra.
- The shader rule: look at a picture after any shader edit.
- One browser at a time, the fair wait as `dec14.md` gives it; iterate in the studio (`studio.html?show=river:…`,
  the dev server on your port), then prove it in play.
- No real person, no brand, nothing aimed at Russians as people.

## Hand back

As `dec14.md` says: `reports/agents/ships.md` (the look's findings ship by ship, what was redrawn, the triangles
before and after for each near and far model, the budget's two tables, how each measured shape was shown not to
have moved, what is left and what would need a bake, and "For the owner" with one plain question each), a row for
this round in `reports/backlog.md` (the lead will number it; four columns), your decisions D258 to D261,
before-and-after pictures in `docs/screenshots/ships/` from the same eyes on both presets, and CLAUDE.md notes for
any rule the next agent must know. Merge `origin/main` before handing back, push, and hand back without waiting
for CI.
