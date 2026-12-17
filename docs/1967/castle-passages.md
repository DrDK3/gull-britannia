# The Old Battery's passages, 1967 (agent passages, December 2026)

The owner asked (16 December 2026, O-67) for "a discoverable mission related to Dartmouth Castle passages: built for
coastal defence on the River Dart, the fortress incorporates underground passages and gun towers designed to support
artillery defence". This page says what the record has of the castle's insides, what the game draws, and what is
guessed. Read with `docs/1967/castle.md` (the gun tower, the platforms, the battery's outside). **(E)** marks an
estimate of a size made to build the thing; **(A)** an assumption. Frame: metres east (e) and north (n) of the Royal Dart
Yacht Club, heights m ODN; inside the battery, `u` along its seaward face from the south-west corner and `i` inland
(`src/gull/game/passages.ts`).

## Sources read

- **BLB 1297087**, *The Old Battery* (Grade II*), the list entry as reproduced on British Listed Buildings (read
  16 December 2026): an artillery battery of 1861 on the site of Lamberd's Bulwark (later Maiden Fort), incorporating
  some seventeenth- or eighteenth-century masonry; some earlier rubble to landward, mostly snecked limestone with granite
  ashlar dressings; **square in plan**; **casemates for three 64-pounder guns pointing south-eastwards to the sea, with
  magazines behind and some barrack accommodation**; on top, embrasures for two more guns, one restored on a replica
  traversing carriage, the other taken by the octagonal painted brick emplacement of 1940 with a castellated parapet.
- **W**: Wikipedia, *Dartmouth Castle* (read 16 December 2026, the article's source text). The Dartmouth Point Battery
  of 1861 rebuilt the Grand Battery of 1748 with shell-proof granite defences protecting three traversing gun
  emplacements looking out to sea and two heavier guns on the roof, with a small howitzer covering the harbour
  entrance; manned by three regular soldiers and some fifty-five volunteers. On the **north-east side of the complex is
  a guard room, which lay above the magazines**; the battery was protected from the landward side by **a ditch, rifle
  loops and murder holes**; the three casemates are **vaulted**. In the Second World War the castle was re-armed, NCOs
  quartered in the castle and other ranks in the nineteenth-century works. **In 1955 the castle went back to the
  Ministry of Works and the Old Battery was leased to the town as a restaurant.** The gun tower's basement held the
  first guns behind primitive gunports once closed by wooden shutters; three storeys, a round and a rectangular room on
  each level, gunloops round the basement, ground and first floors.

Nothing else was fetched: the brief's hosts that had refused earlier passes (Historic England, the Dartmouth History
Research Group, Francis Frith) were not tried again. No plan of the battery's inside was seen, so **every size of every
room below is an estimate (E)**, and the arrangement is the listing's and Wikipedia's words fitted into the data's
outline.

## What the game draws (`src/gull/game/passages.ts`, `src/render/landmarks67/passages.ts`)

The data's outline of the battery (building "Dartmouth Castle" at (544, −696), base 8.6 m, top 19.9 m) is kept, and its
seaward face, (545.3, −696.8) to (557.5, −687.3), 15.5 m on a bearing of 52°, faces 142°: south-east, as the listing
says. The top (19.9 m) and the parapet on it are as the town's builder drew them, so File 6's perch on the merlons
(found by `highestNear` at (540.35, −689.95), 21.45 m, on the old bake and the new) and Mrs Wimbush's stop (549, −687)
are where they were. The parapet along the seaward face is drawn the same, box for box, but is solid by the plan
(`seawardParapet`), not by the grids: a height grid makes each of its stones a column to the ground, which shut the
embrasures under it.

| Part | Source | Drawn (u, i in m; heights m ODN) |
| --- | --- | --- |
| Three casemates facing the sea | BLB, W (vaulted) | 3.2 by 3.2 m each, floor 15.9, crown of the vault 18.8 (E); piers 0.8 m between them (E) |
| Embrasures | BLB ("casemates for three guns") | 2.5 by 2.0 m (the brief's figure, E), sill 16.2, in a front wall 1.2 m thick (E), dressed with granite (BLB) round a segmental arch (A) |
| Magazines behind | BLB ("magazines behind"), W | one magazine off the passage's south-west end, 4.2 by 3.0 m (E), with a lamp in a recess beside its door (A: magazines of the period were lit from a lamp passage through glass, so that no flame came in; the recess is the game's shorthand for it) |
| The communication passage | A (the casemates must be served from behind, and the magazines are behind) | 1.7 m wide, 2.5 m high (E), along the back of the casemates, a doorway 1.2 m wide into each (E) |
| The stair to the roof's guns | A (two guns on the roof, BLB) | twelve steps of 0.33 m in a bay at the passage's north-east end, open to the sky, rising towards the face (E) |
| Barrack accommodation, guard room over the magazines | BLB, W | **not drawn**: the outline has no room for a second storey of rooms under the roof the perch needs; recorded here |
| Ditch, rifle loops, murder holes to landward | W | four rifle loops in the landward wall (E: how many); no ditch (the data's ground there is the lane's turning place) |
| A 64-pounder in the south-west casemate | BLB (64-pounders), W (traversing) | a rifled muzzle-loader on a sliding carriage and a traversing platform (A: the usual mounting of a casemate gun of the 1860s): the barrel turned with its breech coil, trunnion coil, chase and muzzle swell, a cascabel and a tompion; two iron cheeks, the slide's beams, four trucks on two racer arcs let into the floor about a pivot under the sill, a quoin under the breech; a rammer and a sponge on hooks on the south-west wall and a rack of five shells by the other (A). 2.0 m of barrel, its axis 0.77 m above the floor, where the real gun's is nearer 3 m and stands higher: the chase camera behind a gull must clear it in a room 2.9 m high (a game's liberty). Every dimension is an estimate; no drawing of the gun was copied. In 1967 the Ministry's exhibit (A) |
| The gun out of true | (the game's) | File 8's gull puts the gun out of true and the archivist squares it. Drawn as a traverse of 6 degrees about the pivot under the sill (the archivist's book says two: drawn three times that, so that it is seen from behind a gull), the breech 0.3 m along its racers (A: a traversing platform is turned by hand with tackles and handspikes; one gull could not, which is the joke); shoved out in 0.6 s and heaved back over nine. Drawing only |
| The casemates' vaults | W (vaulted) | a segmental barrel over each casemate from side wall to side wall, springing 2.15 m above the floor (E), its crown at the plan's ceiling; a lining under the flat soffit that is solid |
| The garrison's archive in the other casemates | the game's story (A) | box files on a rack, a clerk's table, crates of forms; the magazine's shelves hold ledgers |
| Whitewash, dark dado, flagstones, lamps | A (the usual finish of a Victorian casemate) | drawing only |

The floor is set over the survey's ground under every room (the highest ground under a room is 15.56 m, behind the
south-west casemate) so that **no ground is cut**: the casemates stand some 2 to 5 m above the rock outside their
embrasures, which is how a gull meets them from the water.

### What 1967 makes of it

In 1967 the battery was a restaurant on the town's lease (W). Under the occupation the game assumes the garrison has
taken the lease over for its paperwork (A): the casemates and the magazine are an archive, which is the file's ground.

## What is not built

- **The gun tower's basement and its seven gunports** (BLB 1197563; `docs/1967/castle.md`): the ports are 1.25 by
  0.85 m as drawn, too small to fly a gull through without precise flying indoors, and the basement is a room under
  three floors of the tower. Left for a later pass.
- **The guard room over the magazines and the barrack rooms**: see the table.
- **The fortalice's mural tower and its steps** (BLB 1197566): not placed (no plan read).
