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

