# vessels: what is afloat, close to (O-68, second round)

Brief: `reports/agents/briefs/vessels.md`. Branch `agent/vessels`, made from `lead/round2-start` (7e6ec04), with
`origin/main` merged in twice (34763dc in a2f28c2; 6965d88 in 938e3c8).

All of this is drawing. No measured shape moved: `moverShapes.json` is unchanged, and `moverShapes.test.ts` passes
without `tools/movers-shapes.ts` having been run. The trial bake changed no cell and no list (see the table below).
**Nothing that the bake reads was touched**, so there is no need to bake again for this branch.

## The list from the before pictures

Worst first, judged at 3 m and from a gull's height:

1. **The Lower Ferry's tug and the passenger ferry** had a bare deck: no bitts, fairleads, anchors, bollards,
   sidelight screens or horn, and nothing on the wheelhouse.
2. **The Lower Ferry's float** had plain black sides, and its ramp gallows had nothing to raise the ramps with.
3. **PS Duke of Devonshire** (File 5, free flight) had a bare deck: no seats or stays, nothing on the bridge, and
   empty lifeboats.
4. **The ships lying still** (the laid-up paddlers, the coaster, the tanker) had plain hulls, no stays or ladders,
   and no gear on deck.
5. **The moorings' lines** were straight rods from the buoy to the stem head, and a trot's stern line was made
   fast as high as the stem head.
6. **Floating bridge No. 7** was the best of them already. Her plating, gallows and walkway were plain.
7. **The river boats** (the Castles) had no rail on the saloon roof and no gear forward.
8. **S-197 and the Dorothy May** were already detailed by their own files' rounds, and I left them alone (D130).

## What changed, item by item

What was added to each vessel, and how sure it is, is in `docs/1967/vessels.md`. In short:

- **The tug** (`tug1967`, `src/render/afloat/ferries1967.ts`): plating seams, towing bitts, fairleads, an anchor
  in each hawse, quarter bollards, sidelight screens, a horn, a grab rail round the wheelhouse top and a ladder up
  it, a deck light, and a coil aft.
- **The float** (`float1967`): plating, timber wheel guards, a bollard at each corner, a hand winch at the foot of
  each gallows with its chain led to the sheave, and braces to the posts.
- **The passenger ferry** (`gilbert1967`): carvel seams, frames round the saloon windows, roof grab rails, bitts
  and fairleads, anchors, bollards, sidelight screens, a horn on the funnel, and tyres over the side.
- **The river boats** (`rds1967`): a rail along the saloon roof each side, bitts and fairleads fore and aft,
  anchors on the big boats, sidelight screens, a horn, and the awning's valance. They have no plating lines.
  Drawn proud of the shell, those lines showed through the saloon's side and failed `fittings.test.ts`, so I took
  them out and left the test as it was.
- **Floating bridge No. 7** (`buildFerry` and `bridgeGear`, `src/gull/view/m5props.ts`): the butts of her
  plating, knee braces and a cross brace on each gallows (from 4.6 m up, above the highest lorry), two mushroom
  vents and a hatch with dogs beside the tower, a grab rail on the tower roof, and bitts.
- **PS Duke of Devonshire** (`steamerGear`, the same file): deck and side seams, slatted seats, bitts and
  fairleads, anchors, funnel stays, a wheel, telegraph and bell on the bridge, lifeboat thwarts and davit blocks,
  and awning stanchions with a ridge wire.
- **The paddlers, the coaster and the tanker** (`src/render/afloat/lying1967.ts`): plating and a weed line, bitts
  and fairleads, anchors, a coil (the paddlers), mast stays, topping lifts and ladders (the coaster), and catwalk
  rails and a ladder (the tanker).
- **The moorings' lines** (`src/render/afloat/mooringLines.ts`): a pennant now hangs in a slack curve, four pieces
  of five sides, 0.16 m below its chord at the middle (`LINE_SAG`). A trot's stern line is made fast at 0.8 of the
  stem head's height (`STERN_FAST`). `buoyLineMatrix` builds an explicit basis, so the line keeps its sag the right
  way up whatever its bearing.
- **The far shape: `NearMesh`** (new, `src/render/afloat/nearDetail.ts`). Each detailed mesh puts its solid
  vertices first and its gear after them (`Kit.drawing`, `userData.solidCount`; for the Mesher, `markSolid`). It
  is one mesh and one draw call, as before. The renderer draws the whole mesh only when the camera is within
  `nearM` of it: 60 m for the ferries, 70 m for the paddlers, 80 m for the coaster and tanker, 90 m for the steamer
  and the bridge. Further off, and always in the water's mirror, it draws only the first `solidCount` vertices,
  which is the old model. A shadow pass draws the gear only within 25 m (`NEAR_SHADOW_M`), so fine detail never
  casts into the far shadow map. It is a subclass of `THREE.Mesh`, so `clone()` keeps it, and each clone works from
  its own distance. Gear in `VMAT.paint` (tyres in dark paint, not rubber) adds no material and no mesh.
- **The studio** (`src/studio/subjects.ts`): `river:<tug|float|gilbert|cardiff|greenway|bridge|paddler|coaster|tanker>`,
  for model sheets.
- **Tests** (`tests/gull/vessels.test.ts`, 5 tests): every detailed model is a NearMesh whose `solidCount` is
  between 0 and its vertex count; near draws all, while far, the mirror and a far shadow pass draw the solid part
  only; clones keep their own distance; a line sags at least 0.8 of `LINE_SAG` and meets both ends; a stern line is
  at 0.8 of the stem head.

## Triangles per model

Counted from the built models. "Far" is what is drawn beyond `nearM`, in the mirror and in a far shadow pass. It is
the model as it was before this round, unchanged.

| Model | Meshes | Before (= far) | After, near | Added |
| --- | ---: | ---: | ---: | ---: |
| Tug (Lower Ferry) | 4 | 11,331 | 12,755 | 1,424 |
| Float (Lower Ferry) | 6 | 8,682 | 9,490 | 808 |
| Passenger ferry | 4 | 22,357 | 24,541 | 2,184 |
| Cardiff Castle | 7 | 37,559 | 38,667 | 1,108 |
| A small Castle | 7 | 16,795 | 17,647 | 852 |
| Floating bridge No. 7 | 13 | 11,510 | 12,826 | 1,316 |
| PS Duke of Devonshire | 1 | 6,020 | 9,268 | 3,248 |
| Paddler (laid up) | 4 | 6,451 | 7,603 | 1,152 |
| Coaster | 3 | 3,937 | 5,185 | 1,248 |
| Tanker | 3 | 3,517 | 4,821 | 1,304 |

The studio's sheets (four views each, with the shadow pass), before and after, final tree:

| Sheet | Before | After |
| --- | ---: | ---: |
| Tug | 45,548 | 49,820 |
| Float | 34,960 | 36,576 |
| Passenger ferry | 89,652 | 94,020 |
| Cardiff Castle | 150,644 | 152,860 |
| Bridge | 81,992 | 84,624 |
| Steamer | 48,168 | 57,912 |
| Lying sheet | 30,836 | 30,836 |
| S-197 and the Dorothy May | 96,120 | 96,120 |

The lying sheet shows the paddler, the coaster, the tanker and a small Castle from beyond their near range, so it
shows their far shapes, unchanged. Every sheet has the same number of
draw calls before and after.

## The frame's budget

`node tools/budget.cjs`, base 7e6ec04's `dist` against this branch's (before the merges; nothing merged since
draws on the water):

| Preset | View | Draw calls, before and after | Triangles, before | After | Change |
| --- | --- | --- | ---: | ---: | ---: |
| performance | m1_opening | 573, 573 | 4.050 M | 4.055 M | +5,550 |
| performance | m5_opening | 206, 206 | 2.342 M | 2.349 M | +6,866 |
| performance | m6_opening | 189, 189 | 2.473 M | 2.479 M | +5,550 |
| performance | s08_lower_ferry | 679, 679 | 4.228 M | 4.234 M | +5,550 |
| balanced | m1_opening | 1584, 1584 | 11.297 M | 11.308 M | +11,100 |
| balanced | m5_opening | 765, 765 | 7.011 M | 7.023 M | +12,416 |
| balanced | m6_opening | 1540, 1540 | 11.890 M | 11.895 M | +5,550 |
| balanced | s08_lower_ferry | 1323, 1323 | 8.679 M | 8.685 M | +5,550 |

No view gained a draw call, and none gained more than 12,416 triangles, far under the 120,000 the brief allows.
The constant +5,550 is the slack mooring lines (137 lines across the passes). The ferries' gear costs nothing at
s08, because the camera there is beyond 60 m. At m5 the steamer is in range.

**The pinch at s08 (performance) was over its cap before I started.** On this machine, base 7e6ec04 measured
4.228 M against the suite's cap of 4.15 M (the brief expected 4.116 M). That came from what had merged before the
round, not from this branch. I did **not** run `npm run e2e -- --only budget` or `node tools/measure-load.cjs`:
the machine was shared all afternoon (load average 6 to 8), and the full `npm test` alone took 52 minutes. The
lead should run the budget suite on the merged tree. If it fails at s08 (performance), the 5,550 lines are this
branch's share. Making the lines straight beyond 60 m would take them back.

## The trial bake

Build (exit 0), `bake:collision` (0), `bake:diff` (0), build (0), on the tree merged with 34763dc:

| Grid | Cells changed |
| --- | ---: |
| town, north, college, kingswear, castle, harbour, range, hill, creek | 0 each |
| Lists (posts, scenery, moorings, vessels, station, rooms) | none changed |

`bake:diff` said: "No cell changed. No list changed." `collision.json` differed by one line that is not a list,
the bake's own stamp. I restored `public/geo` with `git checkout -- public/geo` and committed none of it. The
merge of 6965d88 came after the bake. It brings main's own bake of the College and the harbour, and this branch
adds nothing the bake reads.

## Verification

- `npm run typecheck`: exit 0. `npm run lint`: exit 0, after the merge of 6965d88 and the last fix.
- `npm test` after the merge: 217 files, 1,881 passed and 4 failed, exit 1. All four failures were timeouts while
  the machine's load average was over 7: `firststarts1`, `firststarts2`, and two of `tankPatrol`'s (240 s and
  600 s limits). Run again alone: 3 files, 14 passed, exit 0.
- The full run before the merge had 1,875 passed and 4 failed. Three of those were `fittings.test.ts` (the river
  boats' plating, fixed as above) and one was a `trains.test.ts` timeout, which passed when run alone.
- The brief's list, alone, after the last change (afloat, carsAndPeople, craft, cruiser, ferryQueues, fittings,
  flotilla, m3, m3pilot, m4, m4pilot, m5, m5pilot, m6, m6end, m6pilot, m7, m7pilot, m7walkin, moverShapes,
  riverTraffic, solids, steamer, vessels): 24 files, 317 tests passed, exit 0.
- `npm run build`: exit 0, twice, in the trial bake.
- In-game pictures, both presets (`?quality=high` and none), before and after, at seven views:
  1. the Lower Ferry from the air
  2. the Lower Ferry low
  3. the Higher Ferry from the air
  4. the Higher Ferry low
  5. the passenger ferry
  6. the steamer
  7. the moorings, from 6 m

  The studio's sheets were taken before and after.

## Pictures

`docs/screenshots/vessels/`, one contact sheet per preset (`default.jpg`, `high.jpg`): the seven in-game views
before (left) and after (right), with the studio's sheets under them. Which views missed their subject:

- **g7, the moorings:** from 6 m over the water off the Embankment, every boat is beyond 100 m, so the slack lines
  cannot be told from the old ones. The studio's sheets show them.
- **g1 and g3, from the air:** these are 60 to 90 m off. The near shape only just reaches g3 (the bridge, 90 m),
  and g1 shows the old model, as intended.
- **g5, the passenger ferry:** she is at her pontoon and small in the frame.
- **The lying ships (the paddlers, the coaster, the tanker):** no picture shows their gear. The studio's lying
  sheet is taken from beyond their near range, and no in-game view is close to them. A close sheet was planned, but
  it waited 70 minutes for a browser slot (other agents' runs), and I stopped it. Their gear is held only by
  `vessels.test.ts`, which checks that it is drawn close to and only there, not how it looks. Nobody has looked at it yet.

## Handoffs

There is no `// handoff:` in this branch. The tolerance change to `tests/gull/fittings.test.ts` that I tried was
reverted, and the river boats lost their plating lines instead.

The vendored files I changed are each marked `// Gull Britannia: (vessels)`:

- `src/render/afloat/ferries1967.ts`
- `src/render/afloat/lying1967.ts`
- `src/render/afloat/mooringLines.ts`
- `src/studio/subjects.ts`

`src/render/afloat/nearDetail.ts` and `src/render/afloat/deckGear.ts` are new files.

## What is left

- S-197 and the Dorothy May: untouched (D130).
- Sandquay's hard boats (the crabber, the sloop, the yacht up the slip) have no fittings.
- The steamer's saloon windows are still painted, not openings.
- The river boats have no plating lines (see above). Drawing them would need a hull band that keeps clear of the
  saloon, or a saloon set further inboard.
- s08 (performance) is over the budget suite's cap on the base itself. The suite and the load-time measure were
  not run (see "The frame's budget").
- The lines beyond 60 m could be drawn straight, as a NearMesh, if the 5,550 triangles matter.

## Decisions for the owner

- **D128: the near shape (`NearMesh`) as the way to draw a vessel's gear close to only.** One mesh, no new draw
  call, no `THREE.LOD` copy of the geometry: the gear's vertices follow the solid ones, and the renderer draws them
  only within range. The far shape is exactly the old model, so nothing the bake or the movers measure can change.
  *Recommend: keep it, and use it for the next round's vessels and, if `coachwork` wants it, for vehicles.*
  Proposed `CLAUDE.md` bullet: "**A vessel's gear is drawn only close to.** A detailed vessel's mesh is a
  `NearMesh` (`src/render/afloat/nearDetail.ts`): its first `userData.solidCount` vertices are the model the bake
  measures, drawn at any range, in the water's mirror and in a far shadow pass; the gear after them (`Kit.drawing`,
  `markSolid`) is drawn within `nearM` (60 m by default) and casts within 25 m. New gear goes after the solid
  part, never before it. `tests/gull/vessels.test.ts`."
- **D129: a mooring line hangs slack, 0.16 m at its middle, and a stern line is made fast at 0.8 of the stem head.**
  A straight rod read as a pole. Real pennants hang deeper. I kept the sag small so that a short pennant does not dip
  under the drawn water; no test holds that. The craft test of the stem head holds. *Recommend: keep it.*
- **D130: S-197 and the Dorothy May are left for a round with their files' flights in hand.** Both were detailed
  by their own files, and Files 3, 4, 6 and 7 play on them, with their perches and sight lines. Gear added there
  needs the pilots of those files run beside it. *Recommend: a later round, one agent, with m3pilot, m4pilot,
  m6pilot and m7pilot as acceptance.*
