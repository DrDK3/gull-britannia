# The eleventh review's ground (agent `ground11`, 25 December 2026)

Brief: `briefs/ground11.md` (C-9, C-11, C-18, C-17, C-20, C-14). Branch `agent/ground11`, from 70622d3, with `lead/b10`
merged. All six items are built. No bake is committed. Pictures, before on the left and after on the right, on both presets:
`docs/screenshots/ground11/`.

## Item by item

| Item | What was wrong, and what it is now | Solid |
| --- | --- | --- |
| 1. The New Ground (C-9) | The gravel's area stopped 8 to 27 m short of the road, so the kvass stood on bare brown terrain that nothing paints. It now runs to the North Embankment and to King's Quay. By the ground's own lanes (`NEW_GROUND_LANES`): two wheel tracks, tracks curving into the bays, the bays worn pale, damp dull in the ruts, oil drips; grass at the edges only. The stones hold at 2 m and fade before they are a pixel. The shader reads no more textures. Fifteen cars in three loose rows (`NEW_GROUND_CARS`). | Cars: **bake** |
| 2. Before St Saviour's (C-11) | The yards' rule cut its flags and tar where the slope passed 1 in 8, with a kerb painted along every cut. One apron now lies at 5.96 m, the height its flight of steps comes up to, with a granite kerb whole round it on a face of rubble. Grass below it and round the churchyard; one pavement of flags along the street. | **Bake** |
| 3. The Royal Dart to the Square (C-18) | A dark green panelled door with step, pilasters, hood and light at the right of the front, and ROYAL DART HOTEL on a board between the floors. Nothing is more than 0.14 m proud. The queue's gaps, line, facing and talk vary on its own place's second stream. | No |
| 4. Upper Fore Street (C-17) | The roads' retaining walls have the squared stone of the wall under Fore Street and a coping, by the shader. The "corrugated iron" was the end of a pavement, drawn as a granite kerb 3 m high; it is wall now. Flags run to the wall's foot. | No |
| 5. The foot of Fore Street (C-20) | The corner's flags stopped at the pavement's back; they run on under the road's edge and up to the house. The black slot between the road's two walls there (0.64 m) is closed (`FORE_STREET_GAP`). No height changes near the gates. | No |
| 6. The castle's slope (C-14) | The shelves' rule (`src/render/ground67/shelves.ts`) laid a wall's courses on the back of St Petrox's yard, which stands at about 45 degrees. That bank is the hill's own turf now, with slate through it. No ground moves. | No |

Items 4 and 6 are rules, so they reach further than their places: **every road's retaining wall in both towns** has the new
stone and coping (D325). The bank's paint is St Petrox's yard alone.

## Commits that want a bake

One bake after merging covers them.

| Commit | Where to expect changes |
| --- | --- |
| "Fifteen cars on the New Ground…" | the `cars` list: fifteen more, none gone, about (-352 to -322, 505 to 545); no cell of the grids by itself |
| "One paved apron before St Saviour's…" and the later touch to its grass's edge (paint) | Dartmouth, about (-382 to -370, 334 to 356): the ground, the kerb; the foot of the church's own walls and south steps, 0.16 m lower |

Until the bake one test disagrees, as it should: `tests/gull/solids.test.ts`, "as the bake has them, are the ones the plans
park" (the fifteen cars). `tests/fabric/housesSame.test.ts` has new figures: 80 vertices of the walls and 737 of the
details, every one of them St Saviour's, whose walls reach down to the apron.

## Interfaces

- `newGroundCars()`, `NEW_GROUND_CARS`, `NEW_GROUND_FRAME` (`src/render/period/street.ts`); `StreetLife.newGroundParked`.
- `NEW_GROUND_LANES` (`src/render/ground67/grain.ts`): held to the data's lanes by `tests/ground/groundeye.test.ts`.
- `laySavioursApron` (`src/render/layout67/savioursApron.ts`), after the roads, in `src/render/dart.ts` and in
  `tests/fabric/realData.ts`; `buildSavioursApron` (`monuments.ts`).
- `setShelves(…, banks)`: grid points whose cut face is a bank and not a wall.
- A road's `KIND.wall` vertices carry in `aKind.y` how far they are under the wall's head (the coping).
- `LOOSE_QUEUE` (`src/render/population.ts`); `RD_DOOR`, `RD_BOARD` (`src/render/royalDart.ts`).
- `tools/ground11/`: the pictures' steps, the runs, the cost of a frame.

## Handoffs

- `tests/fabric/realData.ts`: one line, the apron's ground (marked `handoff: (ground11)`).
- `src/render/landmarks67/kingswearWalls.ts`: the hill roads' garden walls lose the top and the underside nobody sees under
  their coping. The town's landmarks were 40 triangles under their cap of 55,000 and the merge used those; this wins them back,
  and no cap is raised.

## Verified

`npm run typecheck`, `npm run lint` and `npm run build`: exit 0. Each file run alone, exit 0 (tests passed):

- `tests/gull`: tankPatrol 11, tankStarts 2, streams, figures2 7, townsfolk 10, landmarks67 6, kingswear7 7, oldtown and
  signsFit 12 on the last code; savioursApron 4, newGround 3, additions 10, additionsStreet 10, peopleTown 6, ferryQueues 4,
  motors 6, kingswear3 12, kingswear4 6, kingswear5 7, churches 7, monuments 8, petroxYard 4, steamPacket 4, inns 6, listed 12
  and trains 7 before the last touches to paint, the queue and the board. `solids`: 23 of 24, waiting for the bake.
- `tests/ground`: groundeye 11, mask 16, courses 11. `tests/fabric`: facadeAudit 14, hillCut 6, housesSame 1, wayAudit 7,
  roadAudit 2, sunken 2, parkedClear 2, streetFit 8, shelves 2.
- CI runs all of them again on the last code. Its first run found a fault of mine: the hotel's board stretched its letters
  by 1.25 (`signsFit`), and the board is now the letters' own shape.

All 22 views were looked at on Balanced and on Smooth; no shader error in any picture's log.

## What a frame costs

Before is the lead's own source at e7cea19, built in this worktree; after is this branch. Triangles of a whole frame, all passes
(`tools/budget.cjs`); no draw call is added anywhere.

| View | Balanced | Smooth |
| --- | --- | --- |
| `x3_new_ground` | 7.90 M to 7.93 M (764 calls) | 3.27 M to 3.29 M (346 calls) |
| `x4_new_ground_near` | 6.93 M to 7.02 M (896 calls) | 3.20 M to 3.22 M (463 calls) |
| `s05_town_roofs_oblique` | 8.82 M to 8.84 M (919 calls) | 3.65 M to 3.67 M (411 calls) |

A frame's time, median of five, 960×540 on the software renderer (ms):

| View | Balanced | Smooth |
| --- | --- | --- |
| The gravel from a gull's foot | 1883 to 1600 | 917 to 817 |
| The New Ground, low | 1950 to 1683 | 833 to 750 |
| The New Ground, high | 2150 to 2000 | 817 to 833 |
| Upper Fore Street's wall | 1833 to 1633 | 883 to 700 |

**These times do not show that anything got faster.** The machine was shared, runs of one build differ by as much (the wall on
this same build gave 1500 and 1633), and Smooth lowers its own resolution when frames are late. They show only that no cost
stands out of that noise.

## The tank and the queue

The queue at Kingswear stands by the Square's road, and drivers wait for anyone in their way. One such wait re-deals the whole
town's traffic, on both sides of the river. With the queue loosened to both sides of its line, `tankPatrol.test.ts` failed twice
over: once the tank was held 101 s on Mayor's Avenue at (-372, 537) behind a Victor that waited beside two walkers, and once a
Mini waited 144 s for a bus at (-362, 421). I did not touch the traffic. The queue now wanders to one side of its line only, away
from where the cars pass, and all eleven tests pass. But its stream's number was also changed once (11 to 12) after the first
failure, and other shapes of the queue failed on the way, so this is one good deal of the traffic and not a cure. **Those two jams are in the game
already** and another small change to the town can bring either back. They want an item of their own.

## What still reads wrong

- A car still stands with its wheels at the very edge of the wall in upper Fore Street. It is one of the kerbs' seeded cars;
  moving it is a bake and a rule for that kerb, and the brief kept draws as they are.
- Close to, a flagstone's grit makes rings (a moiré) in deep shade; it was there before and is now seen in two more places.
- The gravel's stones, from standing height, still read a little like cobbles in the foreground.
- In upper Fore Street the new flags end, uphill, against an old kerbed patch of tar about (138, 122), and the ground behind
  them is still bare brown terrain.
- On Smooth the slate in the castle's bank breaks into coarse squares from above.
- The bank behind St Petrox's yard is a plain slope: the wall along its foot on the 1904 sheet is not drawn (D326).
- The far wall of the Royal Dart's rear range is still blank to the hill; only the side to the Square was asked for.

## For the owner

| | Question |
| --- | --- |
| D322 | Did the Royal Dart have a door and its name on the side to the Square? Both are guesses; the list entry has only a doorway at the right of the road front. |
| D323 | Are fifteen cars, and gravel to the Embankment, right for the New Ground in June 1967? |
| D324 | What lay round St Saviour's: flags and grass, as drawn, or a wall and railings? A photograph would settle it. |
| D325 | May every road's retaining wall in both towns have the squared stone, or only Fore Street's? |
| D326 | Is a bank of turf and slate right behind St Petrox's yard, or should there be a real wall at its foot (a bake)? |

New words for the player: "ROYAL DART HOTEL" on the board, and nothing else.

## A paragraph for `CLAUDE.md`

- **The New Ground is a car park by a fixed plan, and the ground's areas must reach under the road.** Fifteen cars
  (`NEW_GROUND_CARS`, `src/render/period/street.ts`) stand on it by name and on no stream; they are solid, so a change is a
  bake (`cars`), and `tests/gull/newGround.test.ts` holds them clear of the tank, the additions, the people and the trees.
  Its wheel marks follow `NEW_GROUND_LANES` (`src/render/ground67/grain.ts`), which are the data's lanes written out. An area
  of `GROUND_AREAS` that stops at a pavement's back leaves a strip of unpainted terrain, which is nearly black in shade:
  carry it a metre or more under the road. St Saviour's stands behind one level apron (`laySavioursApron`,
  `src/render/layout67/savioursApron.ts`: after the roads, in `src/render/dart.ts` and in the tests' real town; solid). The
  roads' retaining walls are drawn by the road's shader (`KIND.wall`): their stone runs along the road and, on an end, across
  it, and `aKind.y` is the depth under the coping. A cut face that is a bank and not a wall is named to `setShelves`
  (`banks`). The queue in Kingswear's Square is loosened to one side only (`LOOSE_QUEUE`): a person nearer the cars' way holds
  a driver up, and one wait re-deals the traffic of the whole town, the tank's round with it.
