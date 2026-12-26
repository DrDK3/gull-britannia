# Side walls and flat roofs

Agent `sides`, branch `agent/sides`, from `lead/b10` at 6ec02cf, with `lead/b10` at 85da1d6 merged in. For O-104. Drawing only:
nothing solid, nothing to bake, no word for the player, no texture file, no cap raised. Brief: `reports/agents/briefs/sides.md`.

## Where each item stands

| Item | State |
| --- | --- |
| 1. Windows in the blank side walls | **Built**, by a rule, over the whole town and Kingswear. 170 of 2,646 blank walls have 247 openings; the rest stand against a neighbour or have no room. |
| 2. Roofs of sheds, garages and flat blocks | **Built.** Every ordinary flat roof is felt, lead, asphalt or chippings; the sheeted sheds have their own tones, bolts, rust and moss. |
| 3. The flat-topped blocks hung with slate | **Built, and they were not flat.** See below. |
| 4. Doors on Smooth | **Built.** Panels, letter plate, knob, the shade at the foot. |
| 5. The first sitting's noise | **Found and mended.** |
| 6. Shop doors a bay along | **Looked at; nothing to mend.** Seven, not a dozen. |
| 7. The next worst thing | **Named, not built** (below). |

## 1. A side wall's openings

`src/render/fabric/sideWalls.ts`. The data marks a wall as a party wall and the builder drew it blank, whether or not the neighbour
was as tall. When every house is up, `planSides` gives such a wall, by its house's number: a small sash, one to a floor (one to a floor in each 14 m
of a block's wall); or the stairs' lights in a column; a light in a gable's head; and about one in nine blocked up. Four at most. Each stands on the house's own
storey lines, 0.6 m or more from a corner, an eaves or verge and the roof before it, 1 m over the ground, and off a chimney breast and
a neighbour's stack. No wall under 3 m has one, and a party wall between two houses of one height stays blank.

- 120 sashes, 47 stair lights, 53 attic lights, 27 blocked. **A rule, not a record:** no source says what any side wall had.
- The openings travel in two numbers the wall already carried (`aFace.w`, `aGround.z`), so there is no new attribute.
- A blank wall now takes its house's own coat of paint and a breast only under a stack.
- **Fairfax Place:** the 48 m wall is No. 3083's. Only its top storey clears the next roof, so it has three openings in one line.
- `facadeAudit`: **no figure moved** (19,250 windowed pieces, 252 rows, 30 on streets, before and after). Its reader, which `sunken` uses too, now takes a blank wall as
  blank by the new code; `sunken` counted them as windowed until it did. No limit was changed.

## 2. Roofs

`src/render/fabric/roofs.ts`. `flatKind` picks the covering by number: felt in 0.9 m lapped strips with end laps; lead between rolls, on
blocks of 220 m² and under; asphalt in bays with a mended crack; chippings with bare patches. All have an upstand, a stain on the
side they fall to and a soft pond or two; all but lead have patches of new felt. They lie in the roof's own frame (`flatFrame`), along its longest wall. Flat
roofs no longer take a slate's or a tile's colour (No. 2478 was bright orange). Sheeted roofs: three tones of asbestos and four of iron, a
renewed or a clear sheet here and there, bolts at the purlins with rust run down, dirt held at the laps, more moss to the north.
The roof with GULLS KEEP OFF on it is newly tarred (`FLAT.tarred`), that one alone, so its white letters read.
Landmarks' roofs are as they were. The shares are estimates.

## 3. The slate towers

They are two pitched terraces of four houses on Clarence Hill, seen from below, where no roof shows: Nos 2559, 1163777, 1163778 and
1163779 (−525, 517), and 2421, 1154945, 1154946 and 1154947 (−630, 483) at the picture's left edge. Their **backs** were slate from eaves to ground. Two rules, no names:
a back with rows of windows is hung above its ground floor and plastered below; and a flat-topped block is never hung with slate.
Listed houses keep their entries. One end wall of the first terrace is still slate all the way down.

## 5. The specks

A house whose seed is 0 (its number a multiple of 97) carries a whole number to the shader. Where the interpolated value came out a
hair under it, that pixel was drawn in the style below with another seed: pale specks on nets, paint and the door. It is now rounded
with a little over (`facade.ts`, `wstyle`).

## 6. Shop doors

Against the commit before the storeys (a506dc4): 150 shops in both, no trade changed, seven doors moved: Nos 2564, 2732, 2825, 2844,
2859, 2993, 3036. From the street, each door has its step under it and, on the six whose board can be read, the name is centred over the shopfront
with the door. No. 2825's board is hidden by the market's gate from that eye.

## 7. The next worst thing seen

**The moss on the paved yards** (`s_mayors`, `t_garages`): hard-edged green blotches that read as camouflage, as my own first ponds did.
It is the ground's shader, not a wall's or a roof's, so I left it.

## Nothing solid moved

`housesSame.test.ts` hashes every position the buildings' builder makes, and passes unchanged; the triangles are 1,394,101
before and after; no file under `public/geo/` differs from `lead/b10`; `solids`, `camera`, `garrisonPosts` pass.

## Cost

| | Smooth | Balanced |
| --- | --- | --- |
| Frame, new material against old, by medians (four eyes, 12 frames each) | ×0.96 to ×0.99 | ×0.97 to ×1.02 |
| Triangles | the same | the same |

Within the noise: **no cost to a fragment could be measured**. The old material reads the new codes on blank walls wrongly, so it is
a fair guide and not an exact one. Load, Balanced's default page, three runs: 20.2 s to the title (median). **I took no load
"before" in the browser**; the last on record is 22.4 s (`houses2`), on another day's load. In Node the buildings' step went from
8.5 s to about 8.9 s (medians, a busy machine), of which planning measured 0.27 s, before an early exit was added for walls with no room.

`npm run e2e -- --only budget`: 35 of 35, exit 0, here and on CI. Triangles against caps (M): Smooth roofs 3.54/3.65, lower ferry 4.04/4.15,
File 1 4.02/4.20, File 6 3.92/4.05; Balanced 8.58/8.80, 8.47/8.75, 11.45/11.65, 13.69/13.90.

## Verified

`typecheck`, `lint`, `build`: exit 0. Each file alone, exit 0: all of `tests/fabric/`; `tests/gull/` `solids` (24), `listed` (12),
`camera` (27), `finish` (8), `shadowCull` (10), `landmarks67` (6), `garrisonPosts` (3). After the last merge with `lead/b10`, again: `sunken`,
`sideWalls` (8, new), `housesSame`, `facadeAudit`, `streets67`, `nearThings`; the rest were run before the merges, and CI runs every file.
I did not run the full `npm test` here.

Pictures: `docs/screenshots/sides/`, before on the left, the same eye and second. The three worst first: `1_fairfax_wall`,
`2_clarence_hill`, `3_flat_roofs`; then `4` to `8` (`7` is the lettered roof), the shop doors (`9`) and Ultra (`10`). The pictures, times and budget are from before the last merge (a bake of the landmarks). The "before" is from 6ec02cf, so the
landmarks in the "after" also have `fronts`' work. Views: `tools/houses/views.cjs` (`w_`, `t_`, `d_`).

Handoffs: none. No command was refused.

## For a later bake

- Pitched roofs for the big blocks the data has flat, which old streets would not have had: Nos 3083 and 3082 (Fairfax Place), 3077
  (−326, 230), 2646 (−498, 516), 2644, 2478 (−592, 392).

## What still reads as a model

- The two mint-green sheds at (−392, 1268), Nos 2882 and 2883: landmarks, so `fronts`' ground.
- The plain grey facets in the valleys of the timbered landmarks' roofs in Fairfax Place and Duke Street.
- The Fairfax wall is still 48 m of one render: three windows help, and a pitched roof would do more.
- The upper hill's terraces: long pale rows with one paint.

## For the owner

| | Question | Built, as I recommend |
| --- | --- | --- |
| D357 | May side walls have small windows no source records? | Yes, few and plain. Open. |
| D358 | Are the backs on Clarence Hill slate above and plaster below? | Yes. Open. |
| D359 | Flat roofs: felt 36, lead 20, asphalt 26, chippings 18 in the hundred on houses' blocks up to 220 m²; larger blocks and sheds have no lead? | Yes. Open. |
| D360 | One roof newly tarred so that the garrison's order reads? | Yes. Open. |

D361 is not used.

## A paragraph for `CLAUDE.md`

- **A blank side wall has its few openings by rule, and a flat roof its own covering.** `src/render/fabric/sideWalls.ts` gives a wall
  the data calls a party wall a small sash, stair lights, an attic light or a blocked window, by the house's number, only where it
  stands 0.6 m clear of every roof, stack and corner; it is worked after the last house is up (`planSides`, `RoofIndex`, in
  `src/render/dart.ts`). It goes to the shader as `aFace.w` and `aGround.z`, with `aWall.w` = seed / 200: under a half means no rows
  of windows, so anything that reads those attributes must first ask whether the wall is blank (`tests/fabric/facadeAudit.ts` does).
  An ordinary flat roof carries its place in its own frame and a covering (`FLAT`, `flatFrame`, `flatKind`, `src/render/fabric/roofs.ts`); a
  landmark's does not. A flat-topped block is never hung with slate, and an unlisted back with windows is hung only above its ground floor.
  A number a varying carries is rounded with a little over (`floor(x + 0.004)`), or a whole one comes out as the one below in single
  pixels. All drawing only: no bake. `tests/fabric/sideWalls.test.ts` holds it.
