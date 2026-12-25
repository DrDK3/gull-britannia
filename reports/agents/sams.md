# Agent `sams`: the missile batteries drawn again (O-102)

The owner, 25 December 2026: "please improve graphic fidelity of SAM sights and Dartmouth buildings". This is the first
half. Branch `agent/sams`, off `lead/b10` 0245ec7, with 427ea36 merged. Brief: `reports/agents/briefs/sams.md`.

**Every numbered item of the brief is built (1 to 6). No figure of the plan changed, so nothing solid did and there is
nothing to bake.** `src/gull/game/battery.ts` is untouched.

## Each piece, before and after

Pictures: `docs/screenshots/sams/` (`before.jpg` and `after.jpg` are the contact sheets, from the same
eyes, and `before_smooth.jpg` and `after_smooth.jpg` Smooth's; the `_ultra_` pairs are the whole sites on Ultra;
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
| Near (what throws a shadow) | 91,624 | 33,966 | 70,318 | 24,366 | |
| Near (small work, no shadow) | 43,496 | 12,520 | 19,242 | 5,302 | |
| **Near, all** | **135,120** of 140,000 | **46,486** of 46,667 | **89,560** of 90,000 | **29,668** of 30,000 | 15,700 and 10,100 |
| Middle | 15,300 (a ninth) | the same | 9,632 (a ninth) | the same | none |
| Far | 988 | the same | 462 | the same | 864 and 416 |

Near is to 165 m from the hill's middle and 125 m from the park's (about 90 m beyond each wire: `NEAR_M`); the middle to
520 m (`FAR_M`, as it was). The caps in `tests/gull/battery.test.ts` are what is built and a tenth, and the brief's own
limits beside them. The near level is made after the title is up (`src/render/later.ts`): the `gate` suite's counts
before the title are 1,576 geometries of 1,726 and 7.45 M vertices of 7.73 M.

## The `budget` suite, both presets

Both columns are CI's own run of the suite: before, `lead/b10` at 9fb63b2 (run 51694101229); after, this branch with the
lead's 862df1c merged (run 51706667297). Between those two the lead's code differs only in the Duke's solid hull and the
colour of the Higher Ferry's wheel tracks, so the difference is this work. No cap is raised.

| View | Preset | Calls before → after (cap) | Triangles before → after (cap), M |
| --- | --- | --- | --- |
| s05_town_roofs_oblique | Smooth | 397 → 397 (435) | 3.54 → 3.54 (3.65) |
| s08_lower_ferry | Smooth | 641 → 641 (730) | 4.04 → 4.04 (4.15) |
| m1_opening | Smooth | 554 → 552 (595) | 4.03 → 4.03 (4.20) |
| m6_opening | Smooth | 427 → 425 (520) | 3.92 → 3.92 (4.05) |
| s05_town_roofs_oblique | Balanced | 889 → 889 (1000) | 8.56 → 8.56 (8.80) |
| s08_lower_ferry | Balanced | 1214 → 1214 (1370) | 8.39 → 8.39 (8.75) |
| m1_opening | Balanced | 1528 → 1524 (1750) | 11.38 → 11.38 (11.65) |
| m6_opening | Balanced | 1648 → 1646 (1990) | 13.60 → **13.61 (13.90): the nearest its cap, at 98 per cent** |

**What the suite does not see.** No capped view stands where a near level is drawn: from the park's middle they are 563 m
(s05), 801 m (s08), about 510 m (File 1's nest) and 430 m (File 6's nest), and the hill is farther. So the table says that
the town's views pay nothing; it does not say what a frame at the wire costs, which was not measured. There the near level
adds up to its own figure above in the view, and what throws a shadow again in each shadow map that holds it.

## What was run

On the final source, each alone, all exit 0: `npm run typecheck`; `npm run lint`; `npm run build`; `npx vitest run
tests/gull/<file>` for `batteryLook` (5 passed), `battery` (7), `samPractice` (20), `samWake` (13), `samCrew` (7),
`signsFit` (12), `finish` (8), `jets` (49), `helicopters` (19). The whole of `npm test` and the browser suites are CI's.
No picture's log has a shader warning. The pictures are of the branch with 862df1c merged; the last merge (427ea36) came
after them. The pairs in `levels.jpg` are of the final source; the rest were taken just before the middle and far levels'
colours were matched, and Smooth's wire posts were made slimmer and darker, in the same sitting.

## Plan figures, handoffs, rules

- **Plan figures changed: none.** Nothing to bake.
- **`// handoff:` marks: none.** No file of another agent's was changed. `BATTERY_PAINT` is no longer exported from
  `src/render/battery/index.ts` (nothing else read it).
- No word was added for the player, no dependency, no asset, no shader.

## Below the standard

- **Smooth's sandbags are a plain wall**, not bags: the bond is Balanced's and Ultra's.
- **The coil lies only by the gate** (40 m a side on the hill, 24 m in the park): all round it, the budget allowed only
  loops a yard apart, which read as hexagons on the grass in the first pictures.
- **At its highest lift a missile's tail meets the launcher's own outriggers (past about 38 degrees) and base (past
  44)**, as before the redrawing: the plan's free-lay table passes over a launcher's own base (D302). The test exempts
  those heights and no other.
- **The wire and the cabins' detail go at 520 m**, where the far level's boxes begin; the track and the banks' colour now
  carry across.
- **The bank has a step half way up it**, because its solid is two boxes (D303).
- **The net, the sentry's box and the drums can be flown through** (D300, D301).
- **Sizes are from memory** where the table above says so, the launchers' works and the SNR-125 most of all.

## For the owner

D300 to D304 in `reports/backlog.md`: whether the net, and the box and drums, become solid; the launchers' highest lift;
the bank's step; the search radar's speed. Each is built as recommended there.

## For `CLAUDE.md` (the lead pastes it, after the paragraph on the batteries' plan)

- **The missile batteries are drawn from the plan in three levels, and a piece is redrawn without moving its solid.** (O-102) `src/render/battery/` is the drawing of `src/gull/game/battery.ts`: `missile.ts`, `launcher.ts`, `radars.ts`, `vans.ts`, `ground.ts`, on the kit in `kit.ts`; `index.ts` puts them together and makes the levels (`NEAR_M`: near to 165 m from the hill's middle and 125 m from the park's, made after the title through `later`; the middle to `FAR_M`, 520 m; beyond it the plan's boxes). What a gull can stand on is the plan's: a drawn top keeps within 0.155 m of its solid, so a new shape is drawn to the box or the plan is changed and baked. What turns (a launcher's head and beam, the aerials) is instanced or a mesh of its own, laid by the game through `PracticeDrawn`; a ram is two pieces and neither stretches. The low preset draws fewer sides and plain boxes (`plainWork`). `tests/gull/batteryLook.test.ts` holds the tops, the fins, the launchers' sweep and the levels; `battery.test.ts` the triangles, whose park is within 1 per cent of its brief: take something out before adding to it. None of the `budget` suite's views stands near a battery. `tools/sams/pv.sh` draws a piece without a browser. Research and what is from memory: `docs/1967/sam.md`, "The drawing".
