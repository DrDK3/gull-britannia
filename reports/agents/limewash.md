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
**No wall's paint is paler than the palette it replaces** (the gull must be seen against it; for roofs see section 3): a new coat is the palette's own, an old one down to 0.64 of it; the mean of the Cove's paints went from L* 70.7 to about 67.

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

Same eyes, same new sky (`c0c567e`), 1280 × 720 for the measure. *Hue* is the spread of a* and b* together over the built part of
the frame (no sky, water or green); *apart* is how far two places taken at random stand from one another in hue; *grey* is the share with a chroma under 5.

| Eye | Preset | Hue, all built | Apart | Grey | Roofs: hue, apart, grey | Walls: hue |
| --- | --- | --- | --- | --- | --- | --- |
| a1 old town, noon | Balanced | 5.4 → 6.2 | 4.4 → 5.4 | 63 → 59 % | 4.5 → 5.6, 3.4 → 5.0, 63 → 61 % | 6.6 → 7.1 |
| a2 lower town, noon | Balanced | 4.5 → 5.3 | 4.1 → 5.1 | 68 → 60 % | 4.0 → 5.5, 3.0 → 5.1, 69 → 54 % | 4.9 → 5.3 |
| a3 straight down, noon | Balanced | 4.6 → 6.8 | 3.8 → 5.7 | 62 → 51 % | 4.4 → 7.1, 3.3 → 5.6, 66 → 50 % | 5.5 → 6.4 |
| a4 over Newcomen Road, noon | Balanced | 5.1 → 6.2 | 4.1 → 5.6 | 66 → 59 % | 5.1 → 6.5, 3.4 → 5.8, 66 → 56 % | 5.5 → 6.2 |
| a1c old town, overcast | Balanced | 4.5 → 5.2 | 3.5 → 4.5 | 77 → 71 % | 3.3 → 4.1, 2.4 → 3.4, 96 → 87 % | 5.2 → 5.8 |
| a3c straight down, overcast | Balanced | 3.9 → 5.4 | 2.8 → 4.4 | 84 → 75 % | 3.1 → 5.1, 2.1 → 3.9, 96 → 82 % | 4.7 → 5.5 |
| a1 old town, noon | Smooth | 5.3 → 6.0 | 4.4 → 5.4 | 63 → 59 % | 4.5 → 5.7, 3.5 → 5.0, 63 → 60 % | 6.3 → 6.8 |
| a1c the same, overcast | Smooth | 4.5 → 5.2 | 3.6 → 4.5 | 77 → 71 % | 3.3 → 4.1, 2.4 → 3.5, 96 → 87 % | 5.2 → 5.8 |
| a3 straight down, noon | Smooth | 4.6 → 6.7 | 3.7 → 5.7 | 62 → 50 % | 4.3 → 7.1, 3.2 → 5.7, 66 → 50 % | 5.5 → 6.4 |

**What did not move: brightness.** Its spread over the built part is as it was (a1 12.4 → 12.4, a2 12.5 → 12.8, a3 10.4 → 10.7 of L*;
overcast 11.3 → 10.6, a little *less*). The town is less grey, not more contrasted. Two more views (a5 Victoria Road, a6 Kingswear) were taken
after only, under the new sky, and are not in the table.

**What the walls' paint can do from above: little.** Walls are a third to a half of the built part from over the town, most of that in shade or edge on, and
their hue moved by 0.4 to 0.9 where the roofs' moved by 0.8 to 2.8 (and the walls' own figure takes in listed fronts, brick and stone, which no paint touches). Under cloud the roofs are still 82 to 87 % grey: slate is grey, and a truthful Devon
town under cloud will be. What would do more, in files that are not mine or that would be a bake: yards and gardens between the houses, and chimney stacks in brick rather than in the
roof's own tone.

**From the river** the paints themselves spread (first draft, old sky: L* sd 5.9 → 7.3, within a tenth of the mean 81 → 69 %), but in the
picture that is modest: at mid-river at noon the Cove's fronts are in shade and most wear their listed colours. In `l1` at evening, in cloud, wet, mist and night
(`weather_balanced.jpg`) a stranger would have to be shown the difference. The brief's first aim, a front that plainly reads as painted in different years from
mid-river, is met in the figures and only faintly in the picture.

**Pale things and the gull.** No wall is paler: the fronts' mean lightness as seen fell by 1.5 to 3 of L* in every frame, the Embankment, the Quay and the Cove among them.
**The roofs are a shade paler**: their mean rose by 0.5 to 1.9 of L* (a1 53.1 → 53.7, a2 51.2 → 52.3, a3 50.7 → 52.6), from the two bleached quarries (`0x676862`, `0x6d6a5f`).
They are far darker than the gull, but whoever has the camera should know (D614).

## 4. Pictures (`docs/screenshots/limewash/`, before on the left, all under the new sky)

`above_balanced.jpg`, `above_cloud_balanced.jpg`, `above_smooth.jpg` (from over the town), `near_balanced.jpg` (gardens, park, door, churchyard, platform, foreshore, the Cove),
`weather_balanced.jpg` (evening, wet, cloud, low water, File 5's mist, night), `smooth.jpg`, `ultra.jpg` (the Cove, the park, the door, the quay at low water).
On Ultra those four frames are all that were looked at. The door's plinth in `smooth.jpg` still has a step beside the frame: that was mended after it was taken, and `ultra.jpg` has it as it is.

## 5. What it costs

`tools/proof/times.cjs`, the base (`c0c567e`) against mine, 960 × 540, the two builds turn about. **No cost was found on either preset, and this method cannot see one under about 5 %.**

| Preset | Frames, readings | Others' share of the machine | Now over before |
| --- | --- | --- | --- |
| Smooth | the twenty and my six, 4 | 38 % | 0.996 (single frames 0.87 to 1.10) |
| Smooth | the five slowest again, 10 | 72 % | Gardens 0.96, park 0.99, old town 1.03, river noon 1.04, river evening 1.06 |
| Smooth | from above, builds loaded in the other order, 16 | 56 % | old town 1.01, straight down 1.03 |
| Smooth | from above, 14 | **0 %** | old town 0.98 (0.94 to 1.04), straight down 1.04 (1.01 to 1.10) |
| Smooth | **control: the base against itself**, 14 | 27 % | old town 0.96, straight down 0.95 |
| Balanced | the twenty, 4 | **0 %** | with my six 0.994 (0.91 to 1.07) |
| Balanced | my six, 4 | 31 % | 0.990 (0.91 to 1.06) |

The views from above leaned dearer often enough (1.03, 1.01, 0.98; straight down 1.03, 1.04) that the control was taken: two copies of one build come 4 to 5 % apart on
the same two frames. So the 3 % ceiling is met as far as can be read, and a cost of 1 to 3 % looking straight down on Smooth is not ruled out. If a better method shows one, the first
thing to give back is the front's years in the wall's shader (`yearsOf`): they are one value a house and could be multiplied into its colour on the processor.
**What each step cost by itself was not measured**, as the brief asks: this method could not have told them apart. Ultra was not timed.

- **At the title**, before and after alike: 1,358 made, 7,552,089 vertices, 54 textures, 53 programs, 344.5 MB.
- **Load to the title**, three runs each: median 36.2 s before, 34.8 s after (runs 35.0 to 38.3 and 33.9 to 40.8): no change.
- **The water's shimmer** (`steps.cjs day`, Balanced): 1.29, 0.35 and 0.49 at the three eyes, before and after alike.

These builds are of the tree before the two last merges of `lead/b10` (`a6a97fa`, `586d646`); the pictures too. On the last merged build the door, the churchyard and the platform
were looked at again on Smooth and are as they should be.

## 6. Tests

New: `tests/fabric/limewash.test.ts` (7: the ages' shares, next doors apart, no paint paler than the palette, listed houses' hues held, few washes and none strong, the roofs' quarries and tiles) and
`tests/green/lawns.test.ts` (4). Changed: `tests/fabric/terrace.test.ts` lists the off-whites by their colour, and one has changed (0xd9d3c6 to 0xcfc3ab).
On the merged tree: type check and lint clean, and 16 files with 136 tests pass, `facadeAudit`, `listed`, `monuments` and `shelves` among them. The whole of `npm test` was left to CI.

## 7. Left, ranked

1. From the river the paint's years are faint in the picture (section 3). Stronger ones would want either the owner's leave to alter listed houses' colours (D613) or paler new paint, which the gull forbids.
2. The foam at the tide line (D616). 3. Yards, garden walls and stacks, for what is still grey from above (D615).
4. `n07`'s eye is inside a house: move it. 5. **Item 14's shade on Smooth**, and **the black ground between lamps in frame 19: not begun.**

## 8. Decisions taken, open for the owner

| No. | What was done | The other way |
| --- | --- | --- |
| D613 | Listed houses keep their line's colour and take only its age | let the paint's year alter them as much as any other |
| D614 | Bleached, lichened slate on two quarries in twelve, so roofs are 0.5 to 1.9 of L* paler from above | drop the two: a little more even, and darker behind the gull |
| D615 | Red tile on one outline in twenty-two (was one in forty), red clay ridges on three roofs in ten | none beyond what was: greyer |
| D616 | The white broken line at the water's edge left as the water's agent made it | thinner over mud |
| D617 | Stripes along each lawn's longest side, seen from the air; none in a churchyard | no stripes from above |
| D618 | Plinths level and stepped by 0.6 m | following the pavement, as before |

No `// handoff:` was made. No command was refused. The sky was not read by any file of mine. `points.json`, which the launch text names, was not in the scratch directory; the eyes are in `tools/limewash/frames.json`.
On CI, `onboarding` failed once on my first push (10.3 s against a limit of 10, before any change to the picture) and has passed since.

## 9. For CLAUDE.md

- **A house's paint has a year, and its roof a quarry, both by its number.** `coatAge` and `COAT_YEARS` (`src/render/fabric/facade.ts`) give each front the years since it was painted (a quarter fresh, a fifth not since before the war), and every stain, flake and the paint's own lightness go by it; no paint may come out paler than its entry in `WALLS`, because a white gull is seen against it. `ROOFS` is twelve quarries, each with red under 1.4 times blue (over 1.5 is tile). A hex may be changed freely; a change to the *number* of entries or to a weight in `WALLS` re-deals every house. From above, roofs do the work and walls little: judge by `tools/limewash/spread.py` (its header; needs `FRONTS=1 SWAP=tools/limewash/fronts.js`). A lawn's stripes follow its own longest side (`src/render/green/lawns.ts`), and mud's wetness its height above the water there now (`aboveTide`, `src/render/dart.ts`). `tests/fabric/limewash.test.ts`, `tests/green/lawns.test.ts`.
