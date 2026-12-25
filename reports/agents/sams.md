# Agent `sams`: the missile batteries drawn again (O-102)

The owner, 25 December 2026: "please improve graphic fidelity of SAM sights and Dartmouth buildings". This is the first
half. Branch `agent/sams`, off `lead/b10` 0245ec7. Brief: `reports/agents/briefs/sams.md`.

**Every numbered item of the brief is built (1 to 6). No figure of the plan changed, so nothing solid did and there is
nothing to bake.** `src/gull/game/battery.ts` is untouched.

## Each piece, before and after

Pictures: `docs/screenshots/sams/` (`before.jpg` and `after.jpg` are the contact sheets, from the same eyes;
`levels.jpg` the frame pairs across each switch; `laid.jpg` the launchers laid and a round leaving).

| Piece | Before | Now |
| --- | --- | --- |
| Missiles (V-750, V-600) | four cylinders and twelve flat plates of one thickness | a lofted body on 16 to 25 sections, an ogive nose with the fuze's bands and a probe, strip aerials, ducts, lugs, a conical joint, a booster with an open nozzle; fins with a section, an edge at the tip, swept and cropped, control surfaces as separate panels; a stock number cut into the skin; the practice round's three red bands are the skin's own |
| Launchers (SM-63, 5P71) | boxes and one stretched ram | a hatched and treaded base, I-section outriggers on screw jacks, a bolted ring, cheeks on a trunnion, traversing motor, oil tank, hand wheel, hoses, a girder beam with lightening holes, its rail, shoes and stop, a ram of a barrel and a bright rod (neither stretches), a junction box with its cables, a step; a blast plate behind the SM-63 |
| SNR-75 | open boxes; drawn the wrong way about | ribbed parabolic troughs with frames, stays and scanner boxes, three real dishes with horns, a lattice carrying beam, wave guides, a fork that turns while the aerials nod |
| P-12 | a flat frame, eighteen sticks | a three-legged lattice mast with guys, a trussed array of twelve Yagis, six over six as the record has it, each with its reflector, fed element and directors |
| SNR-125 | boxes | a deep dish on stays, two troughs as the strokes of a V, a command aerial, a camera with glass |
| P-15 | two solid discs | two open-frame reflectors drawn as their bars (the sky shows through), a horn on a boom to each |
| Cabins, vans, generators | boxes on discs | shells with ribs, gutters and battened roofs, two-axle trailers on springs, legs, chocks and a drawbar, wheels with shouldered tyres, hubs and nuts, doors with handles, panes, steps and rails, ladders, propped shutters, louvres, cable panels with their plugs, ventilators; the generators' radiator, dials, stack, drums and samovar |
| Transloaders | a box and a missile | a planked semi-trailer on twin wheels, cradles and straps, the missile under a canvas drawn back from its nose |
| Banks | a flat-sided ring | rounded, turfed, worn at the mouth and where the crew climb it, with a step half way up (the solid is two boxes) |
| Sandbags | a flat ring | bags laid in bond in five courses, sagging, an odd one split |
| Track, cables | flat ribbons | ruts, a grown crown, ragged edges; two slack cables to each launcher, under boards where the track crosses |
| Wire and gate | straight posts, three straight strands, a pole | cranked concrete posts with stays, sagging strands, a coil, a counterweighted pole, a striped sentry's box |
| New | | duckboards, a fire point, water drums, a net on poles over two of the hill's cabins |

The tractor and the box body the plan stands by the transloaders are the garrison's motors
(`src/render/period/vehicles.ts`), not drawn here and not touched.

## Read, and from memory

Read once each, nothing copied: the English Wikipedia's "S-75 Dvina", "P-15 radar", "P-12 radar" and "S-125
Neva/Pechora". From them: which aerial is on which side of the SNR-75, the four sets of fins and the control surfaces
in the booster's, where the strip aerials are, the P-15's two open frames with a feed each, the P-12's twelve Yagis.
**Everything else (every size, the launchers' works, the vehicles, the SNR-125's look, the V-600's fins) is from memory
and marked A in `docs/1967/sam.md`, "The drawing".**

## Triangles

| | Hill, Balanced and Ultra | Hill, Smooth | Park, Balanced and Ultra | Park, Smooth | Before (15 December) |
| --- | --- | --- | --- | --- | --- |
| Near (what throws a shadow) | 91,624 | 34,300 | 70,318 | 24,400 | |
| Near (small work, no shadow) | 45,836 | 12,300 | 19,550 | 5,300 | |
| **Near, all** | **137,460** of 140,000 | **46,600** of 46,700 | **89,868** of 90,000 | **29,700** of 30,000 | 15,700 and 10,100 |
| Middle | 15,300 (a ninth) | the same | 9,632 (a ninth) | the same | none |
| Far | 864 | 864 | 416 | 416 | about the same |

Near is to 165 m from the hill's middle and 125 m from the park's (about 90 m beyond each wire: `NEAR_M`); the middle to
520 m (`FAR_M`, as it was). The caps in `tests/gull/battery.test.ts` are what is built and a tenth, and the brief's own
limits beside them. The near level is made after the title is up (`src/render/later.ts`): the `gate` suite's counts
before the title are 1,576 geometries of 1,726 and 7.45 M vertices of 7.73 M.

## The `budget` suite, both presets

Both columns are CI's own run of the suite: before, `lead/b10` at 9fb63b2 (the last run before this branch began; the
branch began a merge later, at 0245ec7, so a part of each difference is that merge's); after, this branch. No cap is
raised.

| View | Preset | Calls before → after (cap) | Triangles before → after (cap), M |
| --- | --- | --- | --- |
| s05_town_roofs_oblique | Smooth | 397 → 397 (435) | 3.54 → 3.54 (3.65) |
| s08_lower_ferry | Smooth | 641 → 652 (730) | 4.04 → **4.11 (4.15): the nearest its cap** |
| m1_opening | Smooth | 554 → 553 (595) | 4.03 → 4.07 (4.20) |
| m6_opening | Smooth | 427 → 425 (520) | 3.92 → 3.92 (4.05) |
| s05_town_roofs_oblique | Balanced | 889 → 901 (1000) | 8.56 → 8.61 (8.80) |
| s08_lower_ferry | Balanced | 1214 → 1260 (1370) | 8.39 → 8.59 (8.75) |
| m1_opening | Balanced | 1528 → 1529 (1750) | 11.38 → 11.51 (11.65) |
| m6_opening | Balanced | 1648 → 1646 (1990) | 13.60 → 13.61 (13.90) |

The two views of the town and the ferry, and File 6's opening, stand more than 520 m from both batteries, so what they
draw of one is its far level, as before. File 1 opens 510 m from the park, which drew its near level there before
(10,100 triangles, to 520 m) and draws the middle one now (9,632). So the rises come from the merge, not from this work.
