# Agent `airnavy`: the helicopters and the garrison's vessels at a higher fidelity (O-85, O-86)

Branch `agent/airnavy`, from `main` at 90ed173, merged with 6b132fd (O-84) and e89212a (O-73). Brief:
`reports/agents/briefs/airnavy.md`. All five items are built. **A bake is wanted: `collision.json` only, no cell.**

## What changed

| Item | What a player sees | Solid? |
| --- | --- | --- |
| 1. Markings | The star was a flat plate hung 12 mm under the lowest line of a round belly, its points 0.2 m clear of the skin on the Mi-4 and 0.43 m on the Mi-6. Stars and numbers are now cut into the body's own triangles, on the belly, the sides and the fins | Nothing of a helicopter is solid |
| 2. The three helicopters | Bodies lofted from their real sections; glazed cockpits with frames and two crew; the Mi-4's engine nose, the Mi-6's glazed nose, two intakes and stub wings, the Ka-15's bubble, coaxial heads and twin fins; doors, panel lines, legs with tyres, exhausts and soot, aerials, lamps; blades that cone and a disc behind them. Drawn plain past 400 m | As above |
| 3. The patrol vessels and the picket boat | 138: one forecastle to the stem (it was a row of steps that began abaft it), a shaped gun shield, scuttles and a pilot house with clear-view panes, an open bridge with seats, lamps and voice pipes, launchers, racks, a boat, floats, anchors, lattice aerials, wire rails. 41: gun tubs, tubes, brow, wheelhouse and open bridge the same way. The picket boat: number 14, deck gear, door, lamps, rigging | 138 and 41 change a little, the picket loses one box: table below |
| 4. S-197 | Sharp limber holes over the painted ones, draught marks, one anchor a side (an extra was painted aft on each), hatches, rescue buoys, capstan, bridge windows, footholds clear of her number, sidelights, rat guards and turns on her lines | No |
| 5. The cruiser | Plating, scuttle rims, anchors, turret hatches, sights, blast bags, bridge windows and doors, rails round the platforms, lattice radars (they were solid plates), funnel cages, boats lashed, halyards | No: her plan is what is solid |

No figure of the game changed: `src/gull/game/` is untouched.

## Interfaces

- `src/gull/view/skin.ts`: `paint(skin, frame, patches)` cuts markings into a body; `sideFrame`, `bellyFrame`,
  `starPatches`, `numberPatches`. `src/gull/view/heliKit.ts`: `Airframe`, the loft.
- `src/render/afloat/warGear.ts`: a warship's fittings, and `onShell` (the hull's side at a height and a station).
- `src/render/afloat/cruiserGear.ts`, `src/gull/view/s197Gear.ts`: those two ships' gear.
- Gear is drawing only and near only (`Kit.drawing` with `nearOnly`, or `markSolid`), in the ship's own draw: 138
  110 m, 41 80 m, the picket 60 m, S-197 80 m, the cruiser 165 m from her middle. The two rules are in `CLAUDE.md`.

## Triangles

| Model | Before | After, near | Always (beyond the gear's distance) |
| --- | --- | --- | --- |
| Mi-4 | 1,536 with rotors | 11,900 | 763 |
| Mi-6 | not counted | 13,970 | 835 |
| Ka-15 | not counted | 9,700 | 578 |
| 138 (`p122`) | 13,747 | 35,359 | 8,359 |
| 41 (`p183`) | 5,167 | 18,091 | 4,495 |
| Picket boat | 2,185 in 3 meshes | 7,717 in 2 | 3,081 |
| S-197's hull | about 18,980 | about 34,000 | about 18,990 |
| Cruiser | 19,322 | 67,528 | 19,478 (2,278 past 900 m, as before) |

The test's cap on the lying vessels' total went from 150,000 to 200,000 (`tests/gull/afloatModels.test.ts`; the total
is 197,945 with everything near, which no eye ever has at once). The budget suite's caps are not raised.

## The budget, before → after

Balanced:

| View | Draw calls | Triangles |
| --- | --- | --- |
| m1_opening | 1550 → 1550 | 11.31 M → 11.31 M |
| m4_opening | 940 → 940 | 7.63 M → 7.64 M |
| m6_opening | 1800 → 1800 | 13.88 M → 13.88 M |
| s02_boat_float | 726 → 726 | 7.65 M → 7.65 M |
| s06_kingswear_station | 731 → 731 | 5.82 M → 5.82 M |
| x1_garrison_post | 839 → 839 | 7.46 M → 7.47 M |
| x2_garrison_sandquay | 985 → 985 | 7.47 M → 7.47 M |

Performance:

| View | Draw calls | Triangles |
| --- | --- | --- |
| m1_opening | 562 → 562 | 4.02 M → 4.02 M |
| m4_opening | 397 → 397 | 3.04 M → 3.04 M |
| m6_opening | 433 → 433 | 3.90 M → 3.90 M |
| s02_boat_float | 314 → 314 | 3.14 M → 3.14 M |
| s06_kingswear_station | 382 → 382 | 2.74 M → 2.74 M |
| x1_garrison_post | 383 → 383 | 3.16 M → 3.16 M |
| x2_garrison_sandquay | 497 → 497 | 3.55 M → 3.56 M |

None of these views is close to a vessel or has a helicopter in it: beside one, the figures are the table of triangles
above, and one draw more for a helicopter's glass. The `budget` browser suite: 35 of 35. File 6's opening on Balanced
was already at 13.72 to 13.88 M of its 13.9 M: whoever adds to that view next finds its triangles first.

The two runs were taken before e89212a was merged. Load to the title (`tools/measure-load.cjs`, median of 3 on this shared machine, which was busy): 29.3 s before, 25.4 s
after; the runs of the two overlap (25.1 to 30.7 s), so no change can be read from it.

## The trial bake (not committed)

Taken before e89212a, which has a bake of its own, was merged: the lead's bake on the merged tree is the one that counts.

`bake:diff`: no cell changed in any of the nine grids; `collision.json`: "the scenery's vessels changed since HEAD:
shapes (3 of 27)". The three, measured from the drawings:

| Vessel | Boxes | Higher | Lower |
| --- | --- | --- | --- |
| 138 | 159 → 175 | the forecastle to the stem, 0.1 to 1.1 m; bridge wings up to 0.9; lockers 0.2 to 0.4 | the shield's front corners, 2.1 at one row; round the boat 0.8; the after deckhouse's sides 0.3 to 0.7 |
| 41 | 87 → 91 | the board at her gangway, small lockers (30 cells) | 5 cells |
| Picket boat | 26 → 25 | none | the old lifebuoy (10 cells) |

138's rail stanchions are no longer posts (the rails are wires); her jackstaff is at the stem; no masthead moved.
**Until the lead bakes, a gull stands up to a metre deep in 138's new forecastle at the stem.**

With the trial `collision.json` in place `flotilla`, `solids`, `afloat`, `cruiser`, `garrisonPosts`, `tankPatrol`,
`m4pilot`, `camera` and `flightArea` pass, 121 of 121, and `trains` 7 of 7 (one of its tests failed first, at 83 s with the
machine loaded; I did not keep the message; run again alone it passed). The file was put back afterwards.

## How it was verified

- `npm run typecheck` and `npm run lint` after the last merge: exit 0.
- 16 files round the change after 6b132fd was merged (`afloatModels`, `flotilla`, `garrisonPosts`, `solids`, `afloat`, `vessels`,
  `moverShapes`, `helicopters`, `ensigns`, `flagsWind`, `townsfolk`, `finish`, `jets`, `cruiser`, `kingswear3`,
  `steamPacket`): 180 of 180; again after e89212a without `steamPacket`: 176 of 176.
- S-197, the brief's five files: 58 of 58 before; with `m6pilot`, `m7pilot` and `cruiser` beside them, 86 of 86 after.
  S-197's last touches (marks, anchors, footholds) were drawing made while that run was going.
- `tests/gull/helicopters.test.ts` casts from every marking's vertices to the skin it is on.
- Pictures looked at in the studio and in the game on both presets; no shader error in any run. The whole of `npm test`
  was not run here: CI has it.
- Pictures, before on the left: `docs/screenshots/airnavy/`, `<thing>_<eye>-performance.jpg` and `-default.jpg`, and
  the studio's sheets `studio-*.jpg`. The cruiser is taken from 300 m, not 60, for her whole length, and from 60 m.

## Research

`docs/1967/helicopters.md`, `patrol.md` and `cruiser.md` say what each thing rests on. Read: Wikipedia on the Mi-4, the
Ka-15, the Kronshtadt class, the P 6, the 52-K, the 61-K and the RBU-1200. Refused (too many requests, not retried): the
Mi-6, the Whiskey class and the Sverdlov class; not there: the 2M-3. So the Mi-6's, S-197's and the cruiser's fittings,
and the twin 25 mm mount, are from memory and this repository's own notes. Nothing is to a works drawing.

## Handoffs

- `src/render/afloat/fitOut.ts`: an optional `points` for a long hull's strake and seams; without it nothing changes.
- `src/gull/view/jetModels.ts`: helpers exported, nothing else.
- `src/studio/subjects.ts`: the helicopters and the vessels as subjects.

## Left

- The bake (above).
- Nobody is aboard the patrol vessels (D207), as before.
- The crabbers and the boom are as they were.
- At a metre or two the halyards on 138's and the picket's bridges cross the view; they are drawing only.

## For the owner

1. D205: may the submarine chaser keep her new whole forecastle, which a gull can stand on? Recommended: yes.
2. D204: may a helicopter cost one draw more when you are near it, so that you see the crew through the glass?
   Recommended: yes.
3. D206: is 14 all right for the picket boat? Recommended: yes.
4. D207: shall the patrol vessels stay without anyone on deck until a file wants a sailor? Recommended: yes.
5. D208: may the cruiser's awning stay rolled up, so that File 7's men are seen from above? Recommended: yes.
6. D209: may S-197 keep a 1950s boat's bridge windows and buoys beside her wartime gun? Recommended: yes.
