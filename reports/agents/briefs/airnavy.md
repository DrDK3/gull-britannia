# Brief: the helicopters and the garrison's vessels at a higher fidelity (agent airnavy)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `reports/agents/helicopters.md`, `flotilla.md`, `vessels.md`, `craft.md` and `coachwork.md` (how
the machines and the vessels were made, how the lofted bodies of the last rounds were made, and the studio that
takes a model's sheet: copy the shape), then the research: `docs/1967/helicopters.md`, `docs/1967/patrol.md`,
`docs/1967/cruiser.md`.

- Branch: `agent/airnavy`. Preview port: 4339. Scratch: the path the lead gives you.
- Your ground: the helicopters as drawn (`src/gull/view/heliModels.ts`, `helicoptersView.ts`; `Builder` in
  `src/gull/view/jetModels.ts` by adding to it, never by changing what the jets get from it), the garrison's vessels
  as drawn (`src/render/afloat/patrol1967.ts`; `picket1967` and `boom1967` in `src/render/afloat/lying1967.ts`;
  S-197 in `src/gull/view/m4props.ts` and `m6props.ts`, drawing only; `src/render/afloat/cruiser1967.ts`, drawing
  only), the studio's subjects (`src/studio/subjects.ts`) and the tests of all of them. The play, the prompts and
  the cameras are agent `ninth`'s; the ground's and the woods' paint are agent `shade`'s.
- Decision numbers: yours are D204 to D209.

## Why

The owner, 23 December (O-85, O-86), word for word:

> Please improve the fidelity of the helicopter (note that the star beneath it appears to be floating) and of the
> Russian military ships on the river.

The helicopters are "a handful of shapes (bodies of revolution, flat panels, boxes), flat-shaded" (the file's own
header), under 6,000 triangles each. The star's fault is already found: `stars()` hangs a flat star 12 mm under the
lowest line of a round belly, so its points are clear of the skin by about 0.2 m on the Mi-4 (a star of 0.55 m
under a cabin 1.0 m in radius) and about 0.43 m on the Mi-6 (0.95 m under 1.6 m). From below, which is where a gull
is, it floats.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Before and after pictures of
every item from the same eyes, on both presets.

1. **Every marking lies on the skin (the star).** The belly star, the side stars and the numbers follow the body's
   surface: no vertex of a marking more than 2 cm off the skin under it and none inside it, held by a test that
   casts from each marking's vertices to the body (`tests/gull/helicopters.test.ts`). Push this alone first: it is
   the fault the owner named.
2. **The three machines as themselves.** Research first (allowed hosts only, `en.wikipedia.org` in the main; read
   for what each thing is, copy no text, plan or picture; say what is from memory): the Mi-4, the Mi-6 and the
   Ka-15 as `docs/1967/helicopters.md` has them. Then, for each: the body's real sections along its length (the
   Mi-4's deep slab-sided cabin with its engine in the nose, the cockpit over it and the clamshell doors aft; the
   Mi-6's glazed nose with its frames, two turbines and their exhausts, stub wings, the long boom; the Ka-15's
   glazed two-seat cabin, the two rotors on one mast and the twin fins) with smooth normals where the skin is
   curved and hard edges where it is not; glazing with its frames and the two crew as plain dark figures behind
   it; doors, hatches and panel lines as drawn lines on the skin; the rotor head (hub, blade roots, the swash
   plate's rods) and blades with a root, a chord and a tip, drooping at rest and coned in the hover; the tail
   rotor's hub; the undercarriage with oleo legs and wheels that are round; exhausts and their soot; aerials, a
   pitot, the landing lamp. Keep the paint (dark green; the Navy's grey), the red stars outlined in white, the
   yellow number: no unit's badge, no slogan, nothing of a real unit.
   - **Nothing of a helicopter is solid and nothing of the game moves.** `HELI_TYPES`
     (`src/gull/game/helicopters.ts`) is what the play measures a strike by: change a figure there only where the
     research shows it wrong, with `tests/gull/helicopters.test.ts` and `helicoptersPlay`'s tests in hand, and say
     so. The drawn machine must stay inside the game's figures as the test has it (nose, tail, wheels, half width,
     blades over the body).
   - **The view** (`helicoptersView.ts`): the turning rotor as blades one can see near to and a disc far off, the
     wash on the water, the lights after dark. Under reduced motion the blades stand still under the disc, as now.
   - **The cost.** One machine is about at a time. A near model of up to 14,000 triangles and a plain one beyond
     about 400 m (a `THREE.LOD`, as the cruiser has); raise the test's cap to what you build and no further. One
     draw for the body and one for each rotor, as now, or say why more.
3. **The patrol vessels and the picket boat.** `p122` (the large submarine chaser), `p183` (the torpedo boat) and
   `picket1967`: research the types' profiles first, then draw them as a gull standing on the bridge would see
   them: the hull's sheer, flare and knuckle, the boot topping and draught marks, hawse pipes and anchors, bollards,
   fairleads and a capstan, the bridge with its windows, wind deflector and signal lamp, the funnel's cap and
   whistle, the gun mounts as mounts (shield, cradle, barrels, sights, the ready-use lockers beside them), the
   depth-charge racks and throwers, the torpedo tubes, masts with yards, halyards and aerials, the navigation
   lights' screens, life rafts and a boat in its chocks, ventilators, hatches with their coamings and dogs,
   portholes with their rims, rails with stanchions that are round, canvas dodgers, the white number on the bows.
   - **Their solid shape is measured from the drawn model** (`src/gull/view/solidShapes.ts`; the file's header in
     `patrol1967.ts` says what is kept). A change to a hull, a deckhouse, a funnel, a mount or a mast changes the
     bake's `vessels` list. Keep the hulls' length, beam, draught and mast tops (`P122`, `P183`,
     `src/gull/game/flotilla.ts`; `tests/gull/flotilla.test.ts` holds them under the mast ceiling, clear of the
     jets' line and the helicopters' stations) and say exactly what the measured shapes gain or lose. Run a trial
     bake and `npm run bake:diff`, do not commit it, and give the table: expect the lists and no cell.
   - No figure of a person on a deck unless it is named in `notSolid` (`src/gull/view/heightCapture.ts`) and
     `tests/gull/townsfolk.test.ts` still passes: the bake takes everything drawn in the fixed scenery as solid.
   - A flag is flown, not built into a model: the ensign stays the pivot named 'ensign' that `Lying1967` flies.
   - The plain shape beyond `FLOTILLA_FAR_M` keeps its silhouette with the new near one.
   - Raise `tests/gull/afloatModels.test.ts`'s cap for `lying` only by what you add, and run the `budget` suite
     before and after on both presets with both tables in your report: no cap of that suite is raised (File 6's
     opening on Balanced is at 98.4 per cent of its triangles, and the Kingswear group lies in that view).
4. **S-197, drawing only.** `buildSubmarine` (`src/gull/view/m4props.ts`; File 6 draws her in `m6props.ts`): File 4
   is played on and in her, and what is solid of her is File 4's own (`src/gull/game/m4.ts`). Add what is thinner
   than a gull can stand on or be stopped by, and nothing else: limber holes along the casing, the planking's
   seams, draught marks and her number, the sail's windows, lamps and rungs, the jackstaff, the periscopes' and
   masts' heads as drawn, rust and weed at the waterline, mooring lines to the jetty. Nothing solid moves, the
   hatch, the pipes and every perch stay where they are, and `tests/gull/m4pilot.test.ts`, `wayout4.test.ts`,
   `strangerFinishes34.test.ts`, `planprompt34.test.ts` and `camera.test.ts` pass before and after (D130 left her
   for a round with those in hand: this is that round).
5. **If time is left: the cruiser, drawing only.** Her plan (`src/gull/game/cruiser.ts`) is what is solid and is not
   yours; her drawing may gain plating lines, portholes, anchors and cables, the boats' thwarts and covers, the
   directors' and the radars' aerials, awnings, signal halyards. The far shape and File 7's flights
   (`tests/gull/m7pilot.test.ts`, `cruiser.test.ts`) in hand.

## What must not be broken

- The budget suite's caps, the shader rule (look at a picture after any shader edit; the browser suites fail on
  "program not valid"), matt surfaces (`tests/gull/finish.test.ts`: naval grey and green paint are matt, glass and
  brass are not), `tests/gull/afloat.test.ts`, `solids.test.ts`, `moverShapes.test.ts`, `jets.test.ts`,
  `helicopters.test.ts`, `flotilla.test.ts`, `flagsWind.test.ts`.
- No real ship's name, no real unit's badge, no real person, no brand. The satire is of bureaucracy, never of
  Russians as people: the gangway's board keeps its forms.
- No new dependency.

## Hand back

As `dec14.md` says: `reports/agents/airnavy.md` (what changed, interfaces, how verified with numbers, the triangle
counts before and after, the budget's two tables, the trial bake's table, what is left, and "For the owner" with
one plain question each), the rows O-85 and O-86 in `reports/backlog.md` brought up to date (four columns), your
decisions D204 to D209, before-and-after pictures in `docs/screenshots/airnavy/` on both presets (each machine
from below, from the side at 30 m and from 10 m; each vessel from 60 m, from 15 m and from a gull standing on her
bridge; the studio's sheets), and CLAUDE.md notes for any rule the next agent must know. Do not commit a bake.
Merge `origin/main` before handing back, push, and hand back without waiting for CI.
