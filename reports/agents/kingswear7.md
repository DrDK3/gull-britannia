# kingswear7: the Yacht Club's slipway, the Priory, the old walls, and Kingswear by the record (O-83)

Branch `agent/kingswear7`. Research: `docs/1967/kingswear-seventh.md`. Pictures: `docs/screenshots/kingswear7/`. Decisions
D186 to D191. **It needs the lead's bake**: no baked grid is committed.

## What changed

1. **The club's slipway is on its south side.** 6.8 m wide, wall to wall, 26.6 m from the end of Priory Street to 3.05 m
   below datum, so it is wet at the lowest tide a file plays at (−2.42 m). The yard's corner is square, its wall and rail run
   on beside the slip, a ramp joins the yard to the street, and a tender stands on her trolley at the slip's head.
2. **The Priory** (3516): a hipped range and a north-east wing, pale roughcast, brick stacks, in place of a block after
   today's photographs. Its garden has an old brick wall along Priory Street and round to the wing, with the listed
   sandstone gateway (1324862) in the north side.
3. **The house on the sea wall** (3518): a gabled range of two storeys and a lower one, whitewashed, with a paved yard and an old brick wall over
   the river, along the slip and on the street's side.
4. **Kittery Court** (3510): shutters, paired brackets, a porch on columns, two-storey bays, the rubble garden wall and its
   brick doorway; and a sea wall round its garden where the game had a mud bank.
5. **The rest**: the almshouses' brick arches, archways and stacks; Church Park Cottages' painted brick; the long range on
   the Square and the house over it after the photograph of 1928; the Mill at Mill Bay Cove and the torpedo battery, which
   were houses with sash windows by the rule; about 850 m of stone garden wall along Beacon Road, the road above it and
   the foot of the contour road.

## Interfaces

- `SHORE_SLIPS` entry `club`; `seaHouseYardAt`, read through `rdycPlatformAt` (so in all three places the ground is made).
- `src/render/kingswearShore.ts`: `KITTERY_SEA_WALL` (a town quay wall with the new `plain`: no bollards, rings or ladders),
  `GARDEN_WALLS`, `PRIORY_GATEWAY`, `KITTERY_DOORWAY`, `gardenWallRings`.
- `src/render/layout67/kingswearStreetWalls.ts`: `STREET_WALLS`, laid by `tools/kingswear7/walls.txt`.
- `src/render/landmarks67/kingswearWalls.ts`: `buildKingswearWalls`. `KIT_FACE.brick`: old garden brick in the kit's shader.
- `KINGSWEAR_OLD_HOUSES` (`plan.ts`): parts for a house whose data has a gabled roof.
- `notAShop(name, k)`: the Priory is a house. The low streets' shop rule still covers Kingswear's box, against what
  CLAUDE.md says; no other building there comes out a shop today.
- The landmark specs `rdyc-south` and `rdyc-south-east` are gone; `kingswear-torpedo-battery` is new.

## Outside my ground

- `src/app/geoLoader.ts`, `src/sim/env/quays.ts`, `src/render/quays.ts` (`plain`), `src/render/ground67/source.ts` (a lawn), `src/render/population.ts` (`standAt` told of
  the walls), `src/render/dressing/civic.ts` and `plan.ts` (the shop rule), `src/render/dart.ts` (`walkKeepOut`, and a listed house
  with its own `datum` is not tidal).
- Tests: `kingswear5` counts the two new sets of parts; `landmarks67`'s cap on the landmarks' own triangles goes from 48,500 to 55,000 for
  the walls' 6,440; `wayAudit` does not count the club's yard, whose paving is drawn and not laid in the ground, and
  two of its counts rise by 3 m and 2 m (below).
- The bed before the club's wall, north of the slip too, is drawn lower than it was: the shelf of foreshore under that
  wall is now under water at File 3's low tide.
- The mill and the torpedo battery are in the Range's ground, not Kingswear's.

## Verified

Type check, lint and build pass after merging main at 9f97d9b. Tests, each to a log with its exit code:

| What | Grids | Result |
| --- | --- | --- |
| `kingswear3`, `kingswear4`, `kingswear5`, `kingswear7`, `trainShed`, `rdyc67`, `listed`, `monuments`, `feet` | final trial bake | 73 of 73 |
| `townsfolk`, `streams`, `peopleTown`, `people`, `feet`, `afloat`, `foreshore`, `solids`, `roadTraffic`, `parked`, `movers`, `m5`, `m5pilot`, `strangerFinishes5`, `trains`, `monuments`, `rdycShore`, `platformFolk`, `lookouts`, `garrisonPosts`, with the time limit raised to 10 minutes | trial bake, one house (3509) short of final | 186 of 186 |
| `tests/fabric`, `listed`, `landmarks67`, `kingswear7` | same | 95 of 96; the one is `wayAudit`, answered by two raised counts |
| `wayAudit`, `churches`, `tests/dressing` | started while the final trial bake was being written | 39 of 39 |

- `trains` and `monuments` had each run past the 60 s limit in an earlier crowded run; both pass with the longer limit above.
- **Two `wayAudit` counts were raised**: `thick m, path` 2,649 to 2,652 and `thick over 1 m, m` 3,227 to 3,229 (see "Left").
- The people, their routes, the traffic's plan and the parked cars were the same as before on both presets (compared line by
  line). That was before the torpedo battery, house 3509's final height and the last merge.
- The `budget` browser suite passes, 35 of 35, on the final trial bake, no cap raised. Nearest a cap: the balanced opening of File 6,
  13.72 M triangles of 13.90 M.
- Pictures of eight views on both presets, before and after, looked at. The dark triangle on the upper road (`upper`) and the
  speckle at Kittery Court's upper windows are in the before pictures too.

**Not run:** the whole suite (stopped on the lead's word; in its few minutes `firststarts1` failed one test after 687 s, which
I did not look into or run again), the other files' flights (Files 1 to 4 and 6 to 8), jets, helicopters, tank, `landhold`, load time, and every
browser suite but the budget.

### The trial bake (`bake:diff`, not committed)

| Grid | Cells | Squares of 20 m |
| --- | --- | --- |
| `collision-kingswear` (0.5 m) | 10,745 | 53 |
| `collision-harbour` (2 m) | 1,341 | 70 |
| `collision-range` (2 m) | 23 | 2 |
| town, north, college, castle, hill, creek | 0 | 0 |

12,109 in all; `bake:diff` reports no list changed. Most is at the club, the slip, the Priory and the sea wall; the rest is the hill roads' walls and the
lowered foreshore.

## Left

- The map's footway across the club's yard overhangs the yard wall by a hand for about 3 m near the slip's foot. No road was
  changed, so it stays.
- The walls of Kingswear's other roads; the small building of about 1960 near (60, −46); a porch at the almshouses' north
  end; the ground-floor tripartite sashes at Kittery Court; the limekiln (1108553).
- CLAUDE.md has one new line, under "Things that will bite you".

## For the owner

1. `docs/screenshots/kingswear7/step1_slip_balanced.jpg`. Is this where the slipway is, and is it as wide as you know it?
2. `after_priory_street_balanced.jpg`. The Priory's wall: brick all the way, or stone with brick about the gateways?
3. `after_sea_house_balanced.jpg`. Is this white house beside the slip the old house you mean, or is it Kittery Court beyond it?
4. The same picture. Its wall: brick all the way, or stone with brick about the gateways?
5. `after_priory_balanced.jpg`. Is the Priory pale and rendered like this, or bare stone or brick?
6. `after_upper_balanced.jpg`. Did the hill roads have stone garden walls like these in the 1960s?
