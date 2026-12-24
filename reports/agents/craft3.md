# craft3: the last of the fleet (B-22, B-14, B-20, and the craft in B-7)

Brief: `reports/agents/briefs/craft3.md` with `loose.md`. Branch `agent/craft3`, from `lead/b10` (ea463e6).
All four items are drawn. Everything is drawing: no measured shape, solid, perch or deck height moved, and there is no bake.

## What changed

1. **The four plain vehicles** (B-22; `src/render/period/utility.ts`). A Land Rover with a canvas tilt, spare wheel and
   galvanised cappings; a milk float with crates of bottles and a charge plate; a scooter; a combination with a sidecar.
   No maker's name on any. Sources: `docs/1967/wheels.md` §12. `Kit.wheelForm`, `Kit.pairAt` and an `x` for
   `Kit.plate` in `geom.ts`.
2. **The moored fleet's decks** (B-14; `src/render/afloat/moorDecks.ts`). All 21 types have the gear of their trade
   within 45 m: coamings, soles, companions, skylights, lockers, crab pots and a hauler, oars and thwarts, the
   garrison's benches. Strakes and the garrison's red band follow the sheer instead of being straight bars.
3. **Inside a carriage and the cabs** (B-20; `src/gull/view/trainInside.ts`). Within 45 m: sprung seats with a roll
   and antimacassars, racks, lamps, window frames, a communication cord, linings to the doors; desks, dials and seats
   in the cabs.
4. **Loose pieces** (B-7, `loose.md`: `river:*`, `heli:*`). The river cruisers' benches stand on cast ends and their
   awnings' posts on the deck; fairleads sit on the rail; ensign staffs have a post; the paddler's and the coaster's
   lifebuoys hang on stands; patrol boat 183's bitts and gangway board are seated; the picket's boat hook has
   crutches; the helicopters' steps reach the cabin.

## Triangles, before and after

| Model | Before | Near | Far or measured |
| --- | --- | --- | --- |
| Land Rover | 1,560 | 6,708 | 528, unchanged |
| Milk float | 1,548 | 6,293 | 476, unchanged |
| Scooter | 632 | 3,904 | 236, unchanged |
| Combination | 964 | 6,150 | 304, unchanged |
| Unit, motor car / trailer | 2,256 | 13,240 / 14,078 | 2,256 |
| Coach, maroon / the other | 2,328 / 2,232 | 14,370 / 14,274 | unchanged |
| Engine | 1,268 | 4,244 | 1,268 |
| Deck gear: cutters, yawl, ketch | 0 | 3,336 (3,926 with a tender) | not drawn |
| sloops / requisitioned | 0 | 2,686 (3,276) / 2,862 | not drawn |
| launches / motor-sailer | 0 | 2,112 (2,702) / 2,214 | not drawn |
| crabbers / dinghies / dayboat | 0 | 3,922 / 1,788 / 2,008 | not drawn |
| pinnace / garrison launch | 0 | 2,266 / 2,330 | not drawn |

## The budget (`tools/budget.cjs`, calls / triangles)

BUDGETTABLE

Decks and insides are drawn only within 45 m, at no more than ten boats at once anywhere in the harbour, and none is in
either opening. A train near the camera costs one draw more (the doors' linings); the decks cost none.

## What hangs in the air (`looseClusters`, 5 cm)

| Model | Before | After |
| --- | --- | --- |
| Combination | the sidecar | none |
| Cardiff Castle, Greenway boat | awning and benches, two fairleads, the ensign | none |
| Paddler / coaster | two lifebuoys / two lifebuoys and the ensign | none |
| Tanker | the ensign | none |
| Picket boat | boat hook, ensign | none |
| Patrol 183 | two pairs of bitts, the gangway board | none |
| Mi-4 / Ka-15 | one step / two steps | none |
| 21 moored types, six kinds of stock near to | the strakes of four types | none |

`tests/gull/craft.test.ts` and the new `tests/gull/looseCraft.test.ts` hold it.

## Interfaces

- `Variant1967.make(drawn)`: `true` for what the fleet draws; without it, the boat as measured and baked.
- `userData.deck` (`MooredDeck`) on a drawn boat: the near gear, made when first wanted. `DECK_NEAR_M`.
- `stockNearGeometry(kind)` beside `stockGeometry(kind)` (measured, far). `TrainsView.sync(…, eye)`.
- `buoyStand` (`deckGear.ts`): what a lifebuoy hangs on where there is no rail.
- Studio: `moored:<type>` and `train:<kind>` show the near model; the pose `plain` the measured one.

## Handoffs left

- `src/gull/app/game.ts`: the two `trainsView.sync` calls pass the camera's position.
- `src/render/traffic.ts` (vendored, marked `// Gull Britannia:`): the ensign staff's post, for every vessel with an `ensign`.

## How verified

CHECKS

Pictures: `docs/screenshots/craft3/`. The studio sheets have the review's own eyes; their "before" is
`docs/screenshots/review-10/s_22` to `s_33`. PICS

## What is left

- Boats on Sandquay's hard and the crabbers beside the patrol vessels have no deck gear: they are baked, or stand in
  File 4's ground, as measured.
- The deck gear is not solid: a gull on a deck walks through a coaming that is now drawn (D239).
- The Land Rover is 6,708 triangles, over the brief's 6,400 and under the test's 7,000 for a car.
- The cabs have no driver.
- Commit 7d49b43 carries the wrong model name in its trailer; it was pushed, and history is not rewritten.

## For the owner

- **D238.** Should a boat's deck gear and a carriage's inside appear only within 45 m? Recommended, and built: yes;
  beyond that they are smaller than a few pixels. Open.
- **D239.** Should coamings and pot stacks be solid, so that the gull hops over them? They were not drawn before; now a gull walks through them. Built: no. Recommended: leave it;
  every boat is a perch and a bake would move them all. Open.
- **D240.** Should the boats ashore at Sandquay have deck gear too? Built: no, they are part of the baked scenery.
  Recommended: with the next bake that touches the yard. Open.
- **D241.** Green cloth in the unit and maroon in the through train are our choice, not a record. Keep them?
  Recommended, and built: yes; it tells the two trains apart from inside. Open.
