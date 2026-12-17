# Agent platforms: sunken houses, earth on the tar, leaning lanes (second round on the owner's 16 December requests)

Branch `agent/platforms`, from `lead/round3-start` (d1837cd), with `origin/main` merged to a09d878. The owner asked:
"Please check for 'sunken houses' and correct" and "Please check every road in the game for graphic fidelity".
Decisions D134 to D136 are at the foot. **The ground changes: this needs a bake** (trial table below; the collision
files are not committed).

## What changed

### 1. Sunken houses (D134)

- **The audit was partly measuring itself** (`tests/fabric/sunkenAudit.ts`, `facadeAudit.ts`). It now does three
  things differently, and on the start (d1837cd) it counts 763 houses where it counted 991:
  - it reads each quad's own ground (a merged wall run's profile is not straight between its ends);
  - turf against a blank wall is no sill under the ground;
  - a door is read at the door's own bay (`baysFor`), at three points 0.5 m out.
- **A house the shelf cannot free is raised onto its hill** (`src/render/layout67/hillLift.ts`, used in
  `src/render/dart.ts`).
  - The shelf cut (`cutBehindHouses`) works only inside the towns' 4 m grid. Beyond it, and where the cut fell short
    inside it, a house stood with turf at its eaves.
  - `hillLift` reads the highest drawn ground 0.5 m out along every wall and raises the house until 2.6 m of wall
    shows (`HILL_LIFT.show`, as `HILL_CUT`): at most 6 m beyond the grid and 3.5 m inside it.
  - Outlines that touch (within 0.5 m) rise together (`groupLifts`), so a row stays a row.
  - A group with a landmark, a perched house or a listed house in it does not rise at all, so no listed line's
    storeys move. The lift goes on the datum too, so the floors stay in line.
  - Era 1967 only. No house is renumbered, no shop is made or unmade, and no terrace is made or unmade: those rules
    read `streetGroundAt`, which is unchanged.
- **Windows keep clear of the ground as drawn.** A sill now reads the higher of the grid's sample and the drawn ground
  (`townDrawing`), at the wall and, at its highest, 0.35 m round it (`drawnNear`: on the drawn ground's plane, the middle plus the radius times its slope, from three reads). Beyond the grid the walls now
  read the terrain's own 8 m triangles (`farGround`), which is what is drawn there.
- **A door off a street keeps a 5 cm step over the ground** (`doorBaysOn`'s `step`, `src/render/fabric/bays.ts`). On
  a street the old rule stands (−5 cm), so a door on a pavement keeps its place.

| Sunken audit (houses) | start, d1837cd | now |
| --- | ---: | ---: |
| houses | 763 | 144 |
| a door under the ground | 11 | 4 |
| turf over what is drawn clear of it (sill) | 473 | 54 |
| under 1.8 m of wall showing | 406 | 90 |
| turf 1 m or more over it | 49 | 2 |

By kind (the same classification probe on both):

| kind | start | now |
| --- | ---: | ---: |
| at the grid's edge or beyond (edge) | 250 | 26 |
| no shelf cut at all (uncut) | 220 | 40 |
| shelf cut, but short (cutShort) | 171 | 40 |
| a terrace's cut house (terracePiece) | 71 | 20 |
| a road or path within 5 m (road) | 51 | 21 |

Facades audit, walls facing the hill with under 1.8 m showing (now read against the drawn ground): 622 m becomes
143 m, and 78 m with nothing showing becomes 40.4 m. Rows out of line: 201, where the limit was 220 (it is now 201).

### 2. Earth on the tar at Kingswear (D135)

- I took the lead's `clearTar` from `lead/tar16` into `src/render/roads.ts`, called in `dart.ts` and `realData.ts`
  after the shelves.
- It works only at the two named places, `TAR_PLACES` (r 30 m): Fore Street above the station at (140, 130) and the
  Brixham Road junction at (225, 186).
- A point well inside an upper road's own carriageway, and on no lower road's tar, keeps the upper road's level
  (`CLEAR_TAR_HOLD_M`). Without that, Lower Contour Road's foot stood 1.8 m over the cleared ground.

Buried and buried-edge tar within 30 m of each place, by the ways audit:

| place | before | now | cost |
| --- | ---: | ---: | --- |
| Fore Street | 43.5 m | 0 | 4.5 m more edge over the lowered ground |
| the junction | 73 m | 13.5 m | 22 m more edge over the lowered ground |

### 3. Leaning lanes (D136)

A lane draped beyond the grid tilted with its hill: at (-1310, -80) a parked Land Rover leaned about 15°. Now:

- **The top across is a bench**, falling at most 1 in 12 (`DRAPE_CROSS_MAX`), set so that neither edge is under the
  ground (`tilt`). Beyond the grid the 8 m terrain cannot be cut, so the bench is fill.
- **A fall gentler than 1 in 8 is not benched** (`DRAPE_LEAN_OK`): the lane lies on its ground as before. The bench
  comes in fully at 1 in 4.
- **Where benching is turned off:**
  - over a lane's last 3 m to 12 m (`DRAPE_EASE_M`);
  - beside another road's end (the mouth of a lane);
  - where the lane comes into the grid;
  - on Kingswear's two contour roads, which agent contour laid on their hill.
- **The low side is a battered bank of 1 in 1.5** (`DRAPE_BATTER`), drawn by `face` out to the drawn ground and 0.3 m
  into it (`DRAPE_SINK`). It is drawn wherever the edge stands 3 cm over the ground (`DRAPE_FACE_M`). An upright face
  here stood 9 km of country lanes on green walls up to 3.4 m high.
- **Paths** still lie on the ground as drawn.
- The steepest fall across a benched lane is now 0.143 (1 in 7), at (-1514, -84). The lane in the brief is at 1 in 12.
- The ways audit reads a bank's foot running into the turf as meant, not as buried tar (`wayAudit.ts`). The roads
  audit's mirror of the face rule follows the mesh (`roadAudit.ts`).

### Not done (items 3 and 5 of the brief)

- **The hairpin at (-348, -351) and the country junction seams.** I did not reach them. Their ways-audit figures are
  unchanged: 17.6 m high at the hairpin, gap 470 m.
- **The Floating Bridge's bar, k 3174.** It is listed, so `hillLift` leaves it alone. Its sill is now clear (3 cm
  over), but its wall still shows only 1.15 m at (-274.1, 965.5). The `joinery` in `INN_SIGNS` stays; it can come out
  once the house is given its ground by its own listed line.

## Pictures

`docs/screenshots/platforms/`: 960×540, default and high presets, before (d1837cd) and after.

| file | place | views |
| --- | --- | --- |
| 01 | a house beyond the grid, (-1136, 210) | road and air |
| 04 | an in-grid lift, (333, -74) | air |
| 07 | Fore Street | road |
| 08 | the Brixham Road junction | air (its road eye is inside a hedge in both builds) |
| 10 | the lane, (-1310, -80) | road and air |

What they show:

- **01:** before, a roof on the turf; after, the house on its hill with its windows.
- **07:** the wedge of earth across the lower road is gone; a stone face stands down the upper road's edge.
- **08:** the island of turf over the junction's tar is gone.
- **10:** the road is level across and the van upright. From the air a pale bank runs down its low side; in the
  high preset it reads as gravel, and it wants an earth or grass colour (what is left, below).

## Verification

RESULTS

## What is left

- **The bench's bank colour.** It takes `BANK` (0x5d5a47), which reads pale from the air on the high preset; a turf
  tone would hide it.
- **A battered bank's open ends.** Where a pavement stops (a gate, a mouth) the bank ends with no cap; this is most of
  the ways audit's new "high" (about 95 m, mostly under 0.6 m).
- **The hairpin, the junction seams, and the Floating Bridge's ground** (above).
- **In-grid lifts near the files.** Sandquay's 3016 rises 3.15 m and the old town's houses by (-290, -60) up to 3.5 m.
  The pilots on the trial bake are the check; see Verification.

## Handoffs

None. Every change outside the brief's files is in vendored code and marked `// Gull Britannia:`.

## Decisions for the owner and the lead

- **D134: raise a house onto its hill where its shelf cannot be cut.** Recommendation: take it. It is the bulk of the
  fix (763 sunken houses to 144), it renumbers nothing, and it leaves listed houses and landmarks alone. It is a bake
  (every grid changes; table above).
- **D135: clear the tar only at the two named places, and keep an upper road's own strip.** Recommendation: take it.
  The cost is 26 m more edge over the lowered ground, and Lower Contour Road's last 15 m standing on its wall
  (`tests/gull/contour.test.ts` now allows 15, from 2). Taking the junction out of `TAR_PLACES` gives the 15 m back
  and the 73 m of earth on the tar with them.
- **D136: bench the steep lanes beyond the grid at 1 in 12, with a battered bank below.** Recommendation: take it.
  - It breaks the rule that an audit's count never rises: the ways audit's high goes 4006 to 4150 m, step 225 to
    245 m, high over 1 m 409 to 460 m. With the tar these are the only rises. Buried edge goes 2516 to 2415, buried
    1425 to 1344 and gap 526 to 470.
  - The bench alone accounts for about 95 m of the high and 16 m of the step. The rest is the tar (D135).
  - Setting `DRAPE_LEAN_OK` to `Infinity` in `src/render/roads.ts` lays every lane back on its ground (high about
    4056, step 229).
  - It is a bake: the cars list changes, 19 of 308 parked cars.
