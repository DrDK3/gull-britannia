# Agent green3: the hills, the woods and the pines (U-13, T-5)

Branch `agent/green3`, from `lead/next`, with `origin/main` merged in (look3's work) before the last checks.

## What changed

**1. The pines.** The "umbrella pines above Kingswear" in `k06` and `c26` were not the woods' pines at all: they were the
Yacht Club's four hand-drawn pines (`buildRdycPines`, `src/render/rdyc.ts`), a cylinder under five flat spheres each.
Both they and the woods' pines are now one shape (`coniferShape`, `src/render/green/treeShapes.ts`):

- a trunk grey-brown below and red-brown in its upper third, with three short dead stubs of lower limbs;
- a crown of flattened clumps in four tiers (3, 3, 2, 2 clumps and a head), each clump on a limb of its own,
  stretched out along its limb, flat beneath and domed above, dark blue-green (`0x2a4433`);
- per tree, from its place (`crownShape` in `treeKinds.ts`, handed to the shader as the instance attribute `aShape`):
  where the first live limb is (the crown is the top 35 to 47 per cent), a lean of up to 6 per cent of the height,
  a heavy side, and one tier missing in two trees of three (its clumps closed up under the tier above, sky between).
  Each clump is also turned and sized a little by itself (`aPad`, the clump's centre and tier, on the geometry).
- The Yacht Club's four keep their places, heights and long bare trunks (from the owner's photographs), and are now
  shaped once on the CPU (`pineMorph`, the same rules) so that the bake, which draws them without the trees' shader,
  sees them as drawn. They stay inside the old crowns' reach (5.3 m) and height (tested).

`crownShape` uses a new well-mixed hash (`mixedHash`): `placeHash` gives neighbours on the 8.5 m planting grid nearly the
same values (206 neighbouring pairs of 10,800 had near-identical crowns with it; none now).

**2. How many pines.** Aerofilms' air photographs of September 1928 (Britain from Above EPW024180, EPW024189,
EPW024212, EPW024214) show Kingswear's hill and the castle's side as gardens and closed broadleaf woods of round
crowns, with a dark pine or cypress here and there; the plan had 109 pines in the box round Kingswear
(e −100…600, n −500…300), 53 of them garden "pines" of 5 to 10 m: the parasols seen across the river. The rule that
picks the kind (`treeKind`) now draws a woods' planned conifer as a pine three times in ten (`PINE_SHARE`), otherwise
as a drawn-up sycamore in a wood or a tall elm in a hedge, and a garden's conifer as a yew or cypress (eight in ten)
or a small garden tree, never a pine. The plan's places and sizes are untouched (the plan's `conifer` flag still
sets the bake's crown). Counts, measured in the page:

| box | pines before | pines after | yews after |
| --- | --- | --- | --- |
| Kingswear (e −100…600, n −500…300) | 109 | 15 | 147 |
| the castle and Gallants Bower (e −300…600, n −1100…−400) | 334 | 74 | 161 |
| the whole plan | 9,126 | 2,072 | 4,547 (3,545 before) |

The yew and cypress column is now drawn with the broadleaf's clumps squeezed (it needs no tiers), so the pines' mesh
holds pines only and the tiered shape costs only where there are pines. It reads as a dark column in a garden
(`after_c26_*`, left of the church).

**3. The woods as a canopy.** Drawing only:

- a wood's broadleaves (picture density 0.3 and over) are drawn 18 per cent wider than planned, so crowns close over;
  a planned conifer drawn as a sycamore in a wood takes a crown 1.7 times its plan's (its neighbours' size), and one
  drawn as a hedge elm 1.35 times. Width only: nothing is drawn taller than planned. The bake's crown is the plan's,
  so the outer leaves of a wood's trees are not solid (they were not before either: the bake's radius was 0.38 of the
  crown, the drawn about 0.47);
- each broadleaf's head has a heavy side and a small lean from `aShape`, so a wood's edge against the sky is ragged;
- several greens: the oaks a yellower olive (`0x46562a`), the sycamores and ash cooler and bluer (`0x3b5531`); and a
  stand's tint (`standTint`, smooth over about 60 m, ±12 per cent light, a little warmer or cooler) over each tree's;
- the floor under a wood (`green/ground.ts`) a little lighter and greener, so a gap in the canopy reads as shade, not
  a black hole.

The slope's facets: the terrain's normals are already per vertex from central differences (`dart.ts`); the hard
facets in `t41` are the coast's rocks (`src/sim/env/coastRocks.ts`, vendored), not the ground. Not changed.

**4. The College's lawn and the castle's wood.** The castle's wood takes everything in item 3. A map of the plan round
the castle shows trees down to the rock everywhere the picture allows; the one open patch by the castle is its own
ground (no change: landmarks3's). For the College I tried keeping the picture's trees off the mown lawns and measured
it: it removed nothing (the 24 trees on the front lawn are all the grounds agent's avenues and clumps), so it is
not in the branch. See "what is left".

**5. Hedgerow elms.** Only what item 2 gives: a planned conifer in the fields is now an elm (tall, narrow, billowing).

## Pictures (`docs/screenshots/green3/`)

`before_<view>_<preset>.jpg` and `after_<view>_<preset>.jpg`, 960×540, presets `performance` (the default) and
`balanced` (`?quality=high`). Views: `k06` (the pines over the Royal Dart), `t40` (the College), `t41` (the castle),
`c26` (St Thomas, Kingswear, from the air), and mine: `g1_kingswear_from_embankment` (from (−285, 200) at 20 m),
`g2_kingswear_midriver` (from (−140, 160) at 40 m), `g3_pine_close` (a free camera 35 m from the Yacht Club's
tallest pine at its crown's height), `g4_rdyc_pines` (the club's hill at a gull's height).

As a stranger: in `k06` and `c26` the pines now read as Scots pines, dark tiered crowns on long trunks, not parasols.
`g3` shows the tiers and gaps; close to, the clumps are still rounded lumps more than plates of needles, and the
upper trunk's red-brown hardly shows at that light. `t41`'s wood is greener, less gappy and more of one mass, but
it is still a wood of big soft balls, not a fine canopy. `g1` and `g2` change little: at 400 m the trees are a few
pixels each. `t40` barely changes.

## Checks

- `npm run typecheck`: passed. `npm run lint`: passed.
- `npm test`: 140 files, 1,234 tests passed before the merge; after the merge and with the trial bake in place,
  140 files, 1,236 tests passed (no scripted flight moved); on the final commit (real grids), typecheck, lint and
  140 files, 1,236 tests passed.
- New and changed tests in `tests/green/treeKinds.test.ts`: the share of pines among planned conifers (0.25 to 0.35),
  none in gardens, the rest sycamore or elm; no two neighbouring crowns alike over 10,800 neighbouring pairs; the
  Yacht Club's pines inside their old reach and height with the crown the top 33 to 50 per cent.
  `tests/green/treeShapes.test.ts`: the pine's near shape is 318 triangles (from 122) and its far shape 68 (from 22);
  the note there says why.
- Shaders: every picture run was checked for "program not valid" (none), and the pictures show the trees.

### The trial bake

Build, `npm run bake:collision`, `npm run bake:diff`, build, `npm test`, then `git checkout -- public/geo`:

```
collision-town.i16z: 0 cells of 0.5 m changed
collision-north.i16z: 0 cells of 0.5 m changed
collision-college.i16z: 0 cells of 0.5 m changed
collision-kingswear.i16z: 922 cells of 0.5 m changed, in 5 squares of 20 m
  (60, -40)  231 cells, up 17.30 m, down -22.94 m
  (40, -20)  226 cells, up 0.00 m, down -20.86 m
  (40, -40)  222 cells, up 0.00 m, down -18.24 m
  (60, -20)  182 cells, up 9.11 m, down -20.80 m
  (40, 0)  61 cells, up 0.00 m, down -17.52 m
collision-castle.i16z: 0 cells of 0.5 m changed
collision-harbour.i16z: 78 cells of 2 m changed, in 5 squares of 20 m (the same five squares)
1000 cells changed in all.
```

Only the Yacht Club's four pines moved in the grids: their crowns now cover less ground (the old ones were five
spheres of 2.4 to 3.6 m on 2.8 m arms) and lie a little differently. No planned tree was moved, added or removed.

### The budget suite (`npm run e2e -- --only budget`, after the merge): all 24 checks passed

| preset, view | calls (cap) | triangles (cap) |
| --- | --- | --- |
| performance s05_town_roofs_oblique | 405 (435) | 3.58 M (3.65 M) |
| performance s08_lower_ferry | 676 (730) | 4.02 M (4.15 M) |
| performance m1_opening | 566 (595) | 3.96 M (4.20 M) |
| performance m6_opening | 466 (520) | 3.84 M (4.05 M) |
| balanced s05_town_roofs_oblique | 883 (1000) | 8.21 M (8.80 M) |
| balanced s08_lower_ferry | 1250 (1370) | 8.10 M (8.75 M) |
| balanced m1_opening | 1607 (1750) | 11.12 M (11.65 M) |
| balanced m6_opening | 1751 (1990) | 13.55 M (13.90 M) |

No cap raised. The whole plan draws 6,600 conifer-shaped or yew trees where it drew 12,700 conifer shapes; the
pines are dearer each and far fewer.

## Research: what I could and could not read

- Read: Britain from Above (the four Aerofilms pictures above, 1928, and their captions).
- Refused by the proxy (403): `www.francisfrith.com`, `dartmouth-history.org.uk`. Not looked for elsewhere. So
  nothing from the 1960s themselves: the 1928 pictures are the evidence for the kind rule, 39 years early.

## What is left

- **`t40`, the College.** The dotted look is mostly outside the estate (the slope east of e −455 above Sandquay),
  where the picture is half wooded and the plan keeps each 8.5 m point by an independent draw, so trees stand singly
  on grass. Making that clumped (groves and glades) means changing which planned trees exist across all the
  half-wooded country: a large bake change, so not done. The owner decides (below).
- The pine close to: the clumps could be flatter plates with a lighter top; the red-brown upper trunk barely shows.
- The far broadleaf (850 m and over) is unchanged (three octahedra); from the river most of both hillsides is
  under 850 m and drawn near.
- Hedgerow elms beyond what the kind rule gives were not started.

## For the owner

- **A clumped wood edge.** Planting the half-wooded ground in groves (a smooth noise in place of the plan's
  per-point draw) would answer `t40` and the "dotted" edge of every wood, but it moves trees, and trees are solid:
  every grid outside the towns would change, and File 6's sight lines with them (the grounds agent's note). Worth
  doing with the missions' sight lines re-checked, not as a drawing change.
- **The share of pines** (`PINE_SHARE`, 0.3) rests on photographs of 1928. A photograph of the 1960s from the river
  would settle it.
