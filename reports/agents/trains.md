# Round "trains": Kingswear's trains, June 1967

Branch `agent/trains`. The owner asked for "train movement for a provincial station". Kingswear now has a timetable
of trains on the movers' home: a three-car diesel unit and the summer through train behind a diesel-hydraulic, with
the engine running round; two moving signal arms, Britannia Crossing's gates, sound, a timetable board and a line from
Mother. Research: `docs/1967/kingswear-trains.md`.

## The envelope a train sweeps (for agent "garrison" and anyone dressing Kingswear)

Keep everything solid **2.5 m from the centre line** of these roads, from rail level to **4.2 m** above it (the stock
is 3.9 m; the exhaust rises above that but is not solid):

| Road | From | To |
| --- | --- | --- |
| Platform 1 road (the running line) | the buffers at (20.9, 72.3) | the edge of the file and on to Greenway tunnel |
| The crossover | (68.8, 104.4) | (103.7, 131.4) |
| The release road (platform 2's) | the crossover | its north end, where the second road over the bridge begins |
| The road over the bridge | (226.5, 361.8) | (225.1, 423.1) |
| The Hoodown siding | its junction with the running line | (220.4, 453.0), where the engine stops |

The body is 2.94 m wide (1.47 m each side); on the station's curves a 20.4 m vehicle's middle or ends throw a further
0.4 m, so the swept edge is about 1.9 m from the centre line; 2.5 m leaves room for a sentry's elbow. Platform 1's
**edge** is already the train's: nothing on the platform within 0.6 m of its face. A train stands at platform 1 from the
buffers to (74.3, 108.0) (the unit) or to (192.1, 214.2) (the through train, its coaches beyond the canopy), and the
engine waits at (51.1, 92.5) before running round.

**Britannia Crossing** (20.6, 1332.8): two gates 9.0 m long, hinged at (21.1, 1338.1) and (20.1, 1327.5), swing
through a quarter circle each: keep a 9.5 m circle round each hinge clear, and nothing on the road between the gates.
The road's traffic stops 6 m short of the crossing's middle while the gates are across it.

`KEEP_CLEAR` (src/render/layout67/kingswearTrack.ts) is unchanged.

## What the player sees
