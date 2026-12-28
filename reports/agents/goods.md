# Kingswear's goods yard at work (agent `goods`, 28 December 2026)

**Bake wanted** before one test can pass: `tests/gull/solids.test.ts` "as the bake has them, are the ones the plans
park" (the coal merchant's lorry is parked and not yet in the baked `cars` list). What to expect of it is below.

The owner: "Please make Kingswear station a working yard."

## The record, and the decision

The yard and its wharf were real and busy: goods from 1866, coal from ships to trains for the gas works until the wharf
closed to freight on 4 May 1964, ordinary goods withdrawn on 14 June 1965. In June 1967 the real yard was idle. In the
game's June the garrison has a cruiser, a submarine, a tank and a Kommandatura to supply, so it had the railway open the
yard again, worked by the railway's own men with the stock of 1964. The garrison counts the wagons. What is verified,
what is second-hand and what is a guess is marked line by line in `docs/1967/kingswear-yard.md`; no source reached names
any engine, wagon or crane at Kingswear in the 1960s, so every type and every place here is an assumption.

## The plan as built

`W` is the wharf's line from the end of its setts (s, metres along; c, metres to its river side).

| What | Where | Solid how |
| --- | --- | --- |
| Shunter, train engine, eight wagons, brake van | W, the wharf-side siding, the lead over Waterhead bridge, the running line | Movers (`goods-yard`), measured into `moverShapes.json` |
| Eleven wagons stored on the turntable's spokes | As before, redrawn from the new models | Cells (their shapes changed a little) |
| Crane on its own 9 m of road | W s 134, c 6.3: (133.6, 189.4) | The bake's new list `goods-plant` |
| Loading gauge | W s 214, c 3.1: (189.2, 246.3) | A post (5.3 m, 0.13 m); arm and iron drawing only |
| Shunters' cabin (2.4 × 3.4 × 2.3 m), stove smoking | W s 98, c −6.6: (115.7, 155.4) | Cells |
| Lamp hut (1.6 × 1.9 × 2.1 m) | W s 88, c −6.4: (107.0, 149.7) | Cells |
| Weighbridge office (2.2 × 2.6 × 2.4 m); its plate | W s 62, c −9.4 and −6.2: (85.9, 133.7) | Cells; the plate drawing only |
| Platelayers' trolley | W s 172, c −5: (167.8, 209.4) | Cells |
| Coal merchant's lorry (the street's own coal lorry) | W s 204.6, c 6.9: (180.6, 241.2) | The bake's `cars` list |
| Notice `order-goods`, a low sign | (107.7, 155.2) | Drawing only |
| Sacks and scales, parcels and a sack truck by the shed, three point levers, the crane's rails, the light of the five yard lamps | Beside W | Drawing only |
| Thirteen men | 3.4 m or more from every centre line | The street's people |

The men: shunter, goods guard, checker with his board, two porters, the coal merchant's man, crane driver, lampman,
ganger and mate, a man with a mug; a garrison clerk counting wagons and a sentry who has found the tea. A fixed plan on
a stream of its own, the last of the street's standing people, the same on both presets (`GOODS_HANDS`,
`src/render/layout67/goodsPlan.ts`). The signalman is left out: his box's window is painted, and he would not be seen.

The jetty is left alone: submarine chaser 138 and two crabbers lie at its head already (`src/gull/game/flotilla.ts`).

## The stock

| Kind | Length | What | Solid shape |
| --- | --- | --- | --- |
| `shunter` | 7.9 m | Green diesel shunter, red coupling rods, striped ends | 29 boxes |
| `mineral`, `open`, `sheeted` | 6.2 m | Steel mineral wagon with coal; plank-sided open with crates; the same under a roped sheet | 41, 35, 38 |
| `goods-van`, `container` | 6.4 m | Planked van; a box container on a flat | 23, 14 |
| `tank`, `bolster` | 6.6 m, 8.2 m | Tank wagon; bolster wagon with timber | 48, 51 |
| `brake` | 8.4 m | Brake van with a veranda and a stove pipe | 30 |

The goods train's engine is the through train's `loco`. All drawn here, with no maker, number or emblem.

## The shunt

A round is one round of the passenger timetable (two units and the through train, about 49 minutes). A goods train comes
out of the tunnel behind the first unit into the wharf-side siding, its van at the tail. The shunter takes the wagons
over to the wharf and the van back; the wagons go back on to it, so that the van is at the tail for home; the engine
runs round light by Hoodown, backs on, draws up to Hoodown and goes out behind the through train's arrival. Between
trains the shunter works two wagons of the yard's own between the shed's end and the wharf, off the lead altogether.

The yard reads the timetable and never writes to it. Before any move over the lead it works out the soonest a passenger
engine could want it, and goes only if it can be done with a minute to lose to a gull and 25 seconds besides. The one
hook in the trains (`Trains.alsoShut`) can only hold Britannia Crossing's gates shut for longer. Moves are given by the
shunter's whistle; the discs do not turn, and the goods train's way passes no arm of the station's.

It works in free flight and Files 1, 3 and 4. In Files 2, 5, 6, 7, 8 and 9 the same vehicles stand still: those files
have the station, the night or the last train as their own ground.

| Held (`tests/gull/goodsYard.test.ts`) | Figure |
| --- | --- |
| Passenger legs for an hour, with the yard and without, five files, three seeds | The same to the step |
| An hour on each of twenty seeds: nearest a goods centre line came to a passenger one | 3.11 m (neighbouring roads; the sides 0.5 m apart) |
| The same: any two rakes of the yard's own | Never nearer than coupled |
| The same: least time in hand when the lead was given up | 129 s |
| Vehicles off the rails as drawn; coupled buffers apart | Under 0.25 m; under 0.2 m (curves) |
| A gull on its feet on the rails | The rake whistles, stops and waits nine seconds, then comes on at a walk, as the trains do |
| A gull on the van of the train that leaves | Put off, inside the play area, before the tunnel |
| Anything solid within 2.5 m, or anyone of the whole street within 2.6 m, of the yard's roads | None |
| A walker's way within 2.4 m of the wharf's line, either preset | None |

One thing the pictures showed and no test had: today's footpath from Waterhead bridge runs down the wharf's line, between
the rails, and the two walkers dealt to it met the wagons there. They keep to its north end now (`WHARF_PATH`, applied after
the draw: no other walker moves).

The wharf's track used to meet the rails in its setts with a step of 0.3 m, and the release road met Waterhead bridge with
one of 0.38 m, which no wagon could take: both are eased over 24 m (`easeToSetts`, `src/render/railway.ts`).

## Read and heard

- The notice: "ВНИМАНИЕ. KINGSWEAR GOODS · TRANSPORT SECTION. 1. Forms, blank, travel in open wagons. 2. Forms, completed,
  travel sheeted. 3. A wagon marked RETURN EMPTY will be returned. 4. It will be counted first. It counts as one. For the
  Commandant: the Transport Section".
- Mother, once a free flight, within 45 m: "Kingswear goods yard, Scrumpy. A wagon of blank forms in, a wagon of completed
  forms out. It is the same wagon."
- The survey's station in the yard: "The goods yard. By the book it closed in 1965. The garrison reopened it for the
  paperwork, which comes by the wagon."
- Sounds: `buffers_clank` ("Wagons run together") and `wagon_brake` ("Wagon brake"), modelled in
  `src/gull/app/sound/fx/defs/machines.ts`; the shunter's whistle and the engine's horn and brakes are the trains'.

## What the lead must bake

1. **Cells.** Gone: the stored wagons on the wharf's line between about (103, 155) and (150, 198), and those in the setts
   between (30, 107) and (100, 153). New: the cabin, the hut, the weighbridge office, the trolley. Changed by a hand or so:
   the eleven stored wagons on the spokes, about (225 to 262, 255 to 300). `bake:diff` should show nothing outside
   Kingswear's yard.
2. **Posts.** One more: the loading gauge at (189.2, 246.3).
3. **Lists.** `cars`: one more. A new list, `goods-plant`: the crane.

Until the bake the moving wagons pass through what was baked of the old ones.

## What it costs

| View, preset | Calls | Triangles | Programs |
| --- | --- | --- | --- |
| `s06_kingswear_station`, Balanced | 805 → 828 | 5.59 M → 5.62 M | 120 → 120 |
| `g2_kingswear_yard`, Balanced | 766 → 781 | 5.65 M → 5.71 M | 124 → 124 |
| `s06_kingswear_station`, Smooth | 417 → 427 | 2.75 M → 2.77 M | 68 → 68 |
| `g2_kingswear_yard`, Smooth | 423 → 425 | 2.66 M → 2.67 M | 73 → 73 |

The yard's step is 3 microseconds (the trains' is 6), sixty times a second, the same on both presets. At the title on
Smooth: 7,505,791 → 7,538,271 vertices (the cap is 7,730,000), 53 programs of 56, as before. The near models are made
after the title (`later`): about 5,500 triangles each, drawn within 55 m; the plain ones 390 to 680.

Load to the title, median of three (`tools/measure-load.cjs`): 49.6 s before, 24.8 s after. The two are not to be compared:
the first was taken with other agents' work and my own tests running beside it, the second on a quiet machine. The yard
adds nothing to the title but the plain models and 32,000 vertices.

## How it was verified

- Browser suites. Before (the branch's base, here): `gate`, `budget`, `settings`, `launch` and `a11y` each passed. After: not
  run here; on CI, all of them and the three other accessibility suites passed on `d16cbe6` (run 52280512374). What came
  after that commit is checked by the last commit's own run.
- Unit files run alone, each exit 0: `goodsYard` (11 tests), `trains`, `trainsPilot`, `trainShed`, `carriage`, `moverShapes`,
  `layout67`, `platformFolk`, `kingswear`, `kingswear3` to `5`, `kingswear7`, `kingswearHall`, `permits`, `lookouts`, `folkBand`,
  `kommandatura`, `noss2`, `peopleTown`, `people`, `townsfolk`, `tankPatrol`, `streams`, `motors`, `ferryQueues`, `newGround`,
  `monuments`, `survey`, `places`, `story`, `text`, `sound`, `soundPlaces`, `stage`, `stagePlaces`, `signsFit`, `battery`, `flotilla`,
  `ensigns`, `additions`, `additionsStreet`, `inns`, `m1take`, `m5pilot`, `dressing/plan`, `dressing/texts`, `fabric/terrace`.
  `solids` fails on the one test named at the head, until the bake.
- Type check, lint and build: exit 0.

Pictures: `docs/screenshots/goods/`. Before and after from the wharf, the gull's height, the footbridge and the platform's
end on Balanced and Smooth; dawn (File 5) and dusk (File 6); the stock, the cabin, the crane and the coal near to on Ultra;
the filmstrip of one shunt (`shunt.jpg`); a yard lamp's pool of light at dusk (`balanced-dusk-lamp.jpg`). No picture was
taken at full dark: File 6's opening is the darkest seen. The shed-end picture has no "before".

## Changes outside this ground (`handoff: (goods)`)

- `src/gull/game/trains.ts`: `alsoShut`, `TrainsInput.yard`, `RailPath.even`. `src/gull/view/trainPlan.ts`: the yard's lines.
- `src/gull/view/trainsView.ts`: `stockMaterial` is exported. `src/gull/view/moverShapes.ts`: the yard's stock.
- `src/gull/app/game.ts`: the driver, its reset after the trains' and its view.
- `src/gull/view/heightCapture.ts`: the gauge's post and the crane's list.
- `src/render/railway.ts` and `layout67/index.ts`: `easeToSetts`. `src/render/population.ts`: the men, the lorry and the two walkers.
- `src/render/dart.ts`: a lamp's power goes by its height, so that the yard's taller lamps are as strong at the ground as the platform's.
  `src/render/landmarks67/kingswear.ts`: the five are lit, each pool laid
  on the highest ground under it (laid at the lamp's foot it was half under the cinders).
- `src/gull/app/sound/recipes.ts` and `fx/defs/machines.ts`: two sounds. `free.ts`, `survey.ts`, `places.ts`, `texts.ts`, `plan.ts`: words.
- Five tests that count the street's people from the end of the list now leave these thirteen out.

`tools/movers-shapes.ts` does not run (`import.meta.env` is undefined under tsx in `src/render/photo/load.ts`, reached through
`tests/fabric/realData.ts`): it was so before this work. The shapes were measured by the same function under Vitest.

## Left, in the order a player would notice

1. Nobody moves his arms at the work. Acts wanted: a coupling pole swung, a brake pinned down, a flag shown, a lamp held
   up, a sack carried on the back. The men stand, talk, hold a board or a mug.
2. The crane does not turn, and nothing is lifted: a jib that moves wants a mover, as the tank's gun is.
3. No engine note under the shunter, no crane's ratchet, no coal falling: only the two sounds above.
4. The ground discs do not turn for a move, and the hand points are not thrown.
5. The goods shed's doors are shut behind the porters' parcels.
6. The strip of that old footpath is still drawn beside and across the wharf's line. To take it out is a change to the roads,
   which are read by the ground's cut and by every seeded walker.
7. No words chalked on the wagons beyond a painted panel.

## Decisions for the owner

| No. | Question | As built |
| --- | --- | --- |
| D559 | The yard works in June 1967, though the real one closed in 1964 and 1965 | It works, for the garrison, with the railway's men |
| D560 | Which files have it at work | Free flight and Files 1, 3 and 4; still in the rest |
| D561 | A goods train once a round of the timetable (about 49 minutes), and small moves between | So |
| D562 | The train's engine is the maroon main-line one of the through train | So: no second engine was drawn |
| D563 | The types of wagon, engine and crane, none recorded here | The common ones of the time |
| D564 | The jetty's berth stays the submarine chaser's; no coaster | So |
| D565 | A crane that turns and lifts, as the next piece of work | Open |
| D566 | New acts for men at work (list above) | Open |

## For `CLAUDE.md`

- **Kingswear's goods yard works beside the timetable, and must never write to it.** `GoodsYard` (`src/gull/game/goodsYard.ts`,
  the 'goods' driver, added after `Trains` and reset after it) shunts a goods train a round and two wagons of its own
  between, in free flight and Files 1, 3 and 4 (`YARD_WORKS`; still elsewhere). It reads the trains' leg and works out the
  soonest their engine could want the release road (`soonest`): a move over the lead starts only if it can be done with a
  minute to lose. A change to `TIMES` or to a leg of `trains.ts` is a change to `soonest`. Its one hook is `Trains.alsoShut`,
  which holds the crossing's gates shut. The stock is drawn by `src/gull/view/goodsModels.ts` (a plain model, which is
  measured into `moverShapes.json`, and a near one made after the title), as movers and, for the eleven wagons stored on the
  spokes, as fixed scenery (a bake). What stands in the yard and its thirteen men are one plan, `src/render/layout67/goodsPlan.ts`
  (metres along the wharf's line and to its left): the men are the last of the street's standing people, so a new list
  goes after them and the tests that count from the end leave both out. The crane is the bake's list `goods-plant`. The
  dressing is within ten triangles of its cap of 60,000. `tests/gull/goodsYard.test.ts` holds the timetable to the step, an hour on twenty
  seeds clear, the envelope and the men.
