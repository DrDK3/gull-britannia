# limewash: a town painted in different years, and the ground at its feet

Agent `limewash`, 29 and 30 December 2026, branch `agent/limewash`, begun at `cf39409`, `lead/b10` merged at `c0c567e` (the new
clouds). Drawing only: nothing solid moved, nothing was baked, no texture and no program was added.

## 1. Looked at, measured, ranked (before a source line changed: `7cab392`)

The tools: `tools/limewash/frames.json` (the eyes), `fronts.js` (a switch in the houses' shader: the picture, which front or roof a
pixel is, its paint with no light on it) and `spread.py` (the figures). `FRONTS=1 SWAP=tools/limewash/fronts.js node
tools/cinema/frames.cjs …`, then `python3 -I tools/limewash/spread.py <dir>`.

| Rank | What | The figure or the sight |
| --- | --- | --- |
| 1 | From above the town is one grey (O-128, the owner) | roofs are 48 to 68 % of the built part of the frame; 63 to 69 % of them have a chroma under 5; two roofs taken at random are 3.0 to 3.4 apart in hue |
| 2 | Its fronts were all painted in one year | from the water off the Cove 81 % of the paints lay within a tenth of the mean lightness (L* sd 5.9), 3 % were cool or pink |
| 3 | Every lawn mown in 3.5 m stripes along one line of the map, gone from the ground at 15 m | frame 13, `l7` |
| 4 | The damp at a door's foot stood in hard fingers; the step was a plain box | `n02` |
| 5 | Moss lay on the wall in clouds that ignored the stones | `n07` |
| 6 | The shore is one wetness from the water to the wall | `l6`, `n05` |
| 7 | The platform's slabs are two shades turn about | `n08` |

Three of the review's findings are not what they looked like:

- **The drain that "hangs clear of the wall" (`n07`)** hangs on its own wall. The eye of that frame, (81, 7.6), is inside building 3501
  at Kingswear: its walls are not drawn from within, and its rainwater pipe, rightly placed on the outside, is all that shows. Nothing to mend; the frame wants another eye.
- **The "confetti at the tide line" (09)** is the water's own line of foam where it meets a wall or a beach (`src/render/water.ts`,
  the foam's "thin broken line"). It is whiter against the dark bed than anything on the ground. Water is not mine: left, D616.
- **"No shade under the canopy" (`n08`, item 14)**: on Balanced, on this base, the platform under the canopy *is* in shade: its slabs are
  as dark as the wall's shaded side, the coping beyond the roof's edge is bright. On Smooth the one shadow map reaches 10 to 14 m from the eye by design
  (`src/render/sunlight.ts`, `update`). Not taken further.

## 2. What was built

**Roofs** (after the lead's message of 16.19: from above first). `ROOFS` in `src/render/fabric/facade.ts` was eight greys a shade apart. It
is twelve quarries: blue-grey (three), plum and heather (two), green-grey, bleached and lichened (two), and the neutral ones of before. The
clay ridges (`roofscape.ts`) are grey-brown on half, the county's red on three in ten and near black on the rest. Red tile is on one outline in
twenty-two where it was one in forty (`docs/1967/fabric.md`: "fewer than one in twenty"). Slate-hung fronts and rubble take a quarry of their own by the house.
A roof's shape, number and covering are as they were.

**The town's paint.** One age a front (`coatAge`), from the house's number, the same near and far: a quarter painted within a year or
two, a fifth not since before the war, the rest between. Next-door numbers fall far apart, so a row has all three kinds. The age scales every stain,
flake and patch that was there, and now the paint's own lightness, strength and tint too (`COAT_YEARS`), which is what tells from the river. The creams and
the four washes of `WALLS` hold a little more of their earth. No shares moved, no stain is on a shop's floor, a listed house keeps its line's colour.
**No paint is paler than the palette it replaces** (the gull must be seen against it): a new coat is the palette's own, an old one down to 0.64 of it; the mean of the Cove's paints went from L* 70.7 to about 67.

**Lawns** (`src/render/green/lawns.ts`): each mown along its own longest side, 1.5 m in the Gardens and 2.2 m in the park and at the College, the
line wandering a hand, each pass a little its own; the stripes last as far as a pixel across them can show them. The Gardens' path corners and ends are walked bare. A churchyard is
scythed: no stripes.

**The shore** (`src/render/dart.ts`): dark, smooth and shining by its height above the water *there now*, drying paler up the bank, last of all in the
rills; a second, narrower line of wrack for the last tide. The sheen on Smooth keeps `MUD_SHEEN_LOW`, so O-110's blue mud cannot return.

**At a door's foot**: damp fades upward by the broad cloud; a plinth is painted to a level line and stepped by 0.6 m where the street climbs;
the step has a dirty riser, a trodden tread and a dark joint at the wall, the same block. **Kingswear**: five shades of slab in no order, joints 14 mm for 20,
bloom and damp; the churchyard's moss goes by joint, ledge and stone.

**Taken out again**: a new coat *paler* than the palette (1.17 of it: the lead's message about the gull); plum slates that read violet under a blue
sky; a light blue wash that was too blue at two metres; an ochre with a chroma of 46.

## 3. Less grey, as figures
