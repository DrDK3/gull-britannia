# What hangs in the air, by measure (24 December)

The tenth review's own tool (`tools/review10/loose.ts` on `agent/critic10`; the same measure is `looseClusters` in
`tests/gull/looseParts.ts`) run by the lead on `lead/b10` after the vehicles were mended: each model's triangles are
welded into pieces, pieces within 5 cm of each other are one cluster, and so is the ground; every cluster but the
largest is listed, with its triangles, its middle and its size in metres (the model's own frame, as the studio shows
it). It does not know what a thing hangs by: a flag on a halyard and a lifebuoy on a hook are in the list too, so look
before mending. Models too big for the tool at this gap (the Floating Bridge, the gunboat, the cruiser, the Mi-6,
S-197, the batteries) are not in it.

Every vehicle is clear but the motorcycle combination (`car:combo`), which is to be redrawn whole
(`tests/gull/craft.test.ts` holds the rest).

```
car:combo: 964t, 35 pieces; LOOSE 1: ? 24t at (-0.42,1.05,0.2) size 0.5x0.25x0.71
moored:motor-sailer: 1760t, 33 pieces; LOOSE 1: motor-sailer-1967-body 16t at (0,1.59,4.82) size 0.03x1.01x0.28
moored:crabber-blue: 1746t, 32 pieces; LOOSE 1: crabber-1967-body 40t at (0.9,1.49,-0.5) size 0.2x0.42x0.44
moored:crabber-red: 1746t, 32 pieces; LOOSE 1: crabber-1967-body 40t at (0.9,1.49,-0.5) size 0.2x0.42x0.44
moored:crabber-green: 1746t, 32 pieces; LOOSE 1: crabber-1967-body 40t at (0.9,1.49,-0.5) size 0.2x0.42x0.44
moored:dinghy-varnish: 1062t, 23 pieces; LOOSE 3: dinghy-1967-body 68t at (0,1.11,0.15) size 3.57x0.27x7.3 | dinghy-1967-body 12t at (-2.21,0.47,0) size 0.03x0.04x8 | dinghy-1967-body 12t at (2.21,0.47,0) size 0.03x0.04x8
moored:dinghy-white: 1062t, 23 pieces; LOOSE 3: dinghy-1967-body 68t at (0,1.11,0.15) size 3.57x0.27x7.3 | dinghy-1967-body 12t at (-2.21,0.47,0) size 0.03x0.04x8 | dinghy-1967-body 12t at (2.21,0.47,0) size 0.03x0.04x8
moored:dayboat-blue: 1220t, 27 pieces; LOOSE 1: dayboat-1967-body 16t at (0,1.77,4.93) size 0.03x1.01x0.28
moored:pinnace-grey: 1632t, 37 pieces; LOOSE 1: pinnace-1967-body 16t at (0,1.55,4.78) size 0.03x1.01x0.28
moored:garrison-launch: 1912t, 52 pieces; LOOSE 1: garrison-launch-1967-body 16t at (0,1.95,4.88) size 0.05x1.81x0.5
moored:requisitioned: 2180t, 56 pieces; LOOSE 1: sloop-1967-body 84t at (1.24,2.05,1.25) size 0.42x0.79x4.7
river:gilbert: 23477t, 455 pieces; LOOSE 1: ensign-flag 26t at (0,1.89,8.91) size 0.03x1.31x1.06
river:cardiff: 37301t, 733 pieces; LOOSE 4: river-cruiser-body 220t at (0,2.07,5.74) size 3.52x1.53x16.34 | river-cruiser-body 36t at (-1.77,1.54,14.35) size 0.1x0.14x0.3 | river-cruiser-body 36t at (1.77,1.54,14.35) size 0.1x0.14x0.3 | ensign-flag 26t at (0,2.14,15.36) size 0.03x1.31x1.06
river:greenway: 17156t, 291 pieces; LOOSE 4: river-boat-body 220t at (0,1.86,2.77) size 2.94x1.51x5.78 | river-boat-body 36t at (-1.44,1.32,6.1) size 0.1x0.14x0.3 | river-boat-body 36t at (1.44,1.32,6.1) size 0.1x0.14x0.3 | ensign-flag 26t at (0,1.93,7.11) size 0.03x1.31x1.06
river:paddler: 7270t, 104 pieces; LOOSE 2: kingswear-castle-body 320t at (-2.24,1.71,-1.73) size 0.15x0.75x0.75 | kingswear-castle-body 320t at (2.24,1.71,-1.73) size 0.15x0.75x0.75
river:coaster: 4932t, 83 pieces; LOOSE 3: coaster-body 320t at (-3.4,4.1,15.19) size 0.15x0.75x0.75 | coaster-body 320t at (3.4,4.1,15.19) size 0.15x0.75x0.75 | ensign-flag 26t at (0,2.82,24.51) size 0.03x1.31x1.06
river:tanker: 4812t, 89 pieces; LOOSE 1: ensign-flag 26t at (0,2.03,20.01) size 0.03x1.31x1.06
river:p183: 18142t, 640 pieces; LOOSE 3: patrol-183-body 140t at (-2.52,1.64,1) size 0.26x0.38x0.68 | patrol-183-body 140t at (2.52,1.64,1) size 0.26x0.38x0.68 | patrol-183-body 52t at (2.85,2.12,3.6) size 0.07x1.33x1.16
river:picket: 7708t, 180 pieces; LOOSE 2: ensign-flag 26t at (0,1.68,5.61) size 0.03x1.31x1.06 | picket-body 20t at (-1.23,1.03,1.23) size 0.04x0.04x3.58
heli:mi4: 13480t, 248 pieces; LOOSE 1: helicopters 18t at (-1.06,28.44,0.8) size 0.14x0.3x0.71
heli:ka15: 12232t, 180 pieces; LOOSE 2: helicopters 18t at (0.74,28.94,-1) size 0.1x0.13x0.31 | helicopters 18t at (-0.74,28.94,-1) size 0.09x0.13x0.32
prop:lectern: 312t, 11 pieces; LOOSE 1: lectern 80t at (0,0.55,-0.23) size 0.56x0.6x0.05
prop:ledge: 260t, 15 pieces; LOOSE 1: ledge 80t at (-1.1,1.95,0) size 0.04x0.27x0.28
boat:wendy: 6912t, 74 pieces; LOOSE 2: boat 24t at (1.46,2.07,-3) size 0.14x0.73x1.4 | boat 24t at (1.81,1.83,2.2) size 0.14x0.73x1.4
set:paddle_steamer: 9260t, 367 pieces; LOOSE 3: steamer 32t at (-1.4,5.38,-0.5) size 0.24x0.16x0.24 | steamer 8t at (-1.7,3.35,-3.88) size 0.6x0.6x0 | steamer 8t at (1.7,3.35,-3.88) size 0.6x0.6x0
set:halt: 1708t, 138 pieces; LOOSE 4: halt 12t at (0.6,0.73,-8.45) size 1.1x0.06x0.3 | halt 12t at (0.6,0.51,-8.75) size 1.1x0.06x0.3 | halt 12t at (0.6,0.29,-9.05) size 1.1x0.06x0.3 | halt 12t at (0.6,0.07,-9.35) size 1.1x0.06x0.3
set:pavilion: 9682t, 309 pieces; LOOSE 2: inside 64t at (4.3,5,1.2) size 0.28x0.03x0.28 | inside 32t at (4.7,5.04,1.15) size 0.07x0.12x0.07
set:boat_boom: 252t, 12 pieces; LOOSE 1: ? 96t at (0,5.54,0) size 9.02x2.56x14.03
set:whaler: 676t, 8 pieces; LOOSE 2: ? 12t at (0,0.92,-0.8) size 1.98x0.05x0.26 | ? 12t at (0,0.92,0.8) size 1.98x0.05x0.26
```

Whose it is: `moored:*`, `river:*`, `heli:*` and `car:combo` are for the next round on craft (not begun);
`prop:*`, `boat:wendy`, `set:halt`, `set:pavilion`, `set:paddle_steamer`, `set:boat_boom` and `set:whaler` are the
small things' (agent `things`, where its brief already has the file).
