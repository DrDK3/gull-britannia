# noss2: Noss as it was in June 1967

**For the owner.** Noss was drawn from today's marina with a shipyard put on top. It is now the yard of the Ordnance
Survey's sheet of about 1960, the nearest dated source there is: its quay, its sheds, its creek and its way in, each on
the sheet's lines to 2 or 3 m. Nobody has a photograph of the yard in the 1960s, so heights, colours and doors are plain
guesses, and marked so in `docs/1967/noss.md`. The pictures are in `docs/screenshots/noss2/`, before and after from the
same eyes.

## Three questions, each yes or no from the pictures

1. **The brick hall is gone** (the long one that stands there today). The sheet of about 1960 has open ground there.
   Look at `n3_over`: was the yard you remember, or were told of, open at that end? *Built: yes, open.*
2. **Ships were built on one open slip that ran out between the jetty and the north yard**, not straight in front of the
   sheds. Look at `m2_jetty`: is the slip in the right place? *Built: yes.*
3. **Cranes.** A tall guyed derrick by the slip, a crane on legs on the quay, a small steam crane on the railway line and
   a pair of leaning legs on the point. Look at `n1_river`: is that too many for 1967? *Built: no, all four.*

## What Noss was in June 1967, and how sure

1. The river's shipyard, at work: certain (the ships' register has a yacht built "at Noss" in 1966 and launched in 1967).
2. Its last big ships were behind it: a 40.6 m lightvessel in 1963, two ferry tugs in 1965 and 1966. Certain.
3. A works of gabled sheds side by side with their ends to the river, 50 m deep: outline sure to 3 m, gables from a
   photograph of 1928.
4. Two more sheds running north from it, on ground reclaimed from the creek: outline sure to 3 m.
5. A long shed in three steps by the bay to the south: the same.
6. Eight smaller buildings up the bank, some of black boards: places sure, uses guessed.
7. A straight stone quay with mud below it, 25 m inside today's: sure to 3 m.
8. A 9 m wide jetty on the point and one open building berth beside it: the jetty sure, the berth the best reading.
9. A railway siding of 1929 round the bay and along the quay: certain that it was there, its course sure to 3 m.
10. Noss Creek open and tidal up to the yard's bank, and a bridge over the railway for the way in: both on the sheet.

## The buildings

| | |
| --- | --- |
| **Right, kept** | the works' north-west corner (3189); the south-east end of the offices (3601); the stores on the bank and the shed by the creek, moved 2 to 4 m |
| **Changed** | the works' front, bays and north arm; the south shed (three ranges for two); the hut on the point; the bank's shop, with its four open pens; the two sheds by the railway |
| **In** | the rest of the offices' L, a brick store on the bank, the store at Lower Noss |
| **Out** (D517) | the brick hall (3190), the shed at its foot (3173), 3172, 3605, 3606, 3619, 3622: today's outlines where the sheet has open ground, a siding or mud. 3606 and 3622 are redrawn as the buildings the sheet has there |

**The roofs were upside down.** Every shed's two roof slabs sloped inwards, a valley where the ridge should be, before
this work too. One sign; `noss2.test.ts` now holds each ridge.

Evidence, line by line: `docs/1967/noss.md`. No firm's name, no person's and nothing of the war is drawn or written.

## Round them, in the brief's order

1. **The shore: done.** The quay's wall is on the sheet's line with mud before it (D519). Noss lies beyond the towns' 4 m
   ground, on an 8 m grid that cannot hold a wall, so it has a patch of 4 m ground of its own
   (`src/render/layout67/nossShore.ts`).
2. **Slips and berths: done.** One berth (D518), nine narrow slips at Lower Noss, the jetty.
3. **Noss Creek: done** (D521). Its south 80 m, made ground of today, is mud again and the tide comes up it.
4. **The railway's side: done.** The siding's whole line and its curve into the works. No rail of the branch moved
   (its level compared every 2 m, to the millimetre). The hillside's grass lay over the near rail there; the ground is now
   drawn down to the track along the yard.
5. **The way in: done** (D522). A bridge over the railway, the track down, an open gate. No guard is posted: there was no
   reason from the story.
6. **Woods and fields: left as they were in the main.** They match the sheet. 91 of 51,769 trees and bushes go and 24
   come, all within 350 m of the works: under the new sheds, the track and the creek, and along hedges that followed the
   marina's lanes. 80 more stand on ground up to 1.5 m higher or lower. The picture of the ground was not repainted.
7. **A vessel alongside: done** (D524). A 49 m coaster at the jetty, with no name on her.
8. **Men at work: done** (D523). Ten.

## Decisions, each built as recommended and still open

| | Built | The other way |
| --- | --- | --- |
| D517 | The brick hall and its shed are out | Back in: two lines out of `LATER_AT`, and the berth moves |
| D518 | One berth, on the sheet's two parallel lines | Before the works, as before: it cuts the siding |
| D519 | The shore cut back to the sheet, up to 25 m | Today's shore |
| D520 | The works as 22 sheds after the sheet, corrugated and brick | Fewer, plainer |
| D521 | Noss Creek open to the yard's bank | Today's made ground |
| D522 | A bridge and an open gate, nobody on guard | One of the garrison's posts |
| D523 | Ten men, on a fixed plan | Nobody |
| D524 | A coaster at the jetty, landing timber | An empty jetty |

## Nothing else moved

- **Numbers:** no building is renumbered; seven outlines leave gaps.
- **People, vehicles, parked cars, benches, dressing, furniture, moorings:** compared line by line with the base on both
  presets (13,382 lines). The only differences are the seven buildings, the plant's list (139 parts, now 141), the
  bridge's three boxes and the ten men, who are last in the list.
- **Walkers:** taking the marina's walkways out re-dealt two walkers in the middle of Dartmouth, so two bits of footway
  keep their place in the draw (`WALK_GHOSTS`, `src/render/population.ts`). Nobody is dealt to them.
- **Roads driven:** the same list. Eleven of the marina's lanes and walkways at Noss are out (`MODERN_ROADS_AT`); the
  traffic never went there.
- **Houses:** beyond Noss every triangle of the walls (113,010), stacks (392,672) and details (111,076) is where it was.

## What the bake will change

167 squares of 20 m, all in e -300 to 0, n 1740 to 2220, on the 2 m grid 'creek', by our reckoning from the plans. The nearest thing of any file is over 400 m
off (no file has a point north of n 1500 and east of e -500). Top of the ground and sheds, new less old:

- the river strip before the quay, (-280 to -180, 1980 to 2080): down 3 to 6 m;
- the old hall and its shed, (-260 to -160, 2080 to 2140): down 7 m; the works' bays and north arm, (-220 to -120,
  2000 to 2140): down 13 to up 13 m as sheds change place;
- the creek, (-120 to -20, 2080 to 2170): down 2 to 4 m;
- the bank, (-120 to -20, 1960 to 2060): down 8 to up 7 m; the south shed, (-140 to -60, 1880 to 1960): down 9 to up 9 m;
- the bridge's ramps, (-60 to -20, 1920 to 1960): up 1 to 5 m; Lower Noss's store, (-220, 1740): up 6 m;
- every shed's roof, its ridge up and its eaves down by 2 to 5 m; the ground along the branch, up to 0.5 m down.

The lists change too: `plant` (141 parts), `bridges` (three more), `vessels` (the coaster), and the trees named above.
Until the bake the gull meets the old sheds there. `nossPlant.test.ts` flies with the plan's plant until then.

## How it was checked

| | Before | After | Cap |
| --- | --- | --- | --- |
| `gate`, title on Smooth: programs | 53 | 53 | 56 |
| `gate`, title on Smooth: vertices | 7,338,994 | 7,508,506 | 7,730,000 |
| `gate`, title on Smooth: geometries | 1,326 | 1,328 | 1,726 |
| `budget`, File 1's opening on Smooth: calls, triangles | 581, 3.83 M | 584, 3.87 M | 595, 4.20 M |
| `budget`, File 1's opening on Balanced | 1,568, 10.46 M | 1,575, 10.55 M | 1,750, 11.65 M |
| `budget`, File 6's opening on Smooth | 459, 3.73 M | 462, 3.78 M | 520, 4.05 M |
| `budget`, File 6's opening on Balanced | 1,599, 12.03 M | 1,605, 12.11 M | 1,990, 13.90 M |
| The quay (`n2`), Balanced | 507, 4.58 M | 515, 4.65 M | |
| The jetty, near (`u1`), Ultra | 1,390, 10.22 M | 1,280, 10.37 M | |

No cap was raised. The title has 221,000 vertices left where it had 391,000: half of what went is the coaster (86,000 in
the model as she already was), the rest the yard's rails, windows and planks. `budget` passed 35 of 35 before and after.
`gate` passed 31 of 31 after; before, on the untouched build, 30 of 31 ("Keyboard only starts the mission at once"), on
a busy machine. Both were run before the last small change to the way in's bank and its ground, which adds no mesh,
and before the last merge of `lead/b10` (new ground textures and water); CI ran both again on the merge (008f4e7) and passed.

Run one file at a time, all exit 0 (tests of each in brackets): noss2 (13), creek67 (5),
nossPlant (6), sandquay67 (11), blocks (4), era1967 (5), jets (49), jetsFiles (16), helicopters (19), afloat (11),
solids (24), trains (7), trainsPilot (3), flightArea (4), wildlife (17), wildlifeGround (1), tideMask (6), landmarks67
(6), vessels (10), looseCraft (11), moverShapes (2), cruiser (15), contour (3), kingswear3 (12), streams (4), people (17),
peopleTown (6), townsfolk (10), platformFolk (4), permits (7), lookouts (4), folkBand (8), kommandatura (6), additions
(10), additionsStreet (10), story (16), text (6), ensigns (8), and all 25 files of `tests/fabric` (housesSame, facadeAudit and the
road audits among them); treeKinds (6). Type check, lint and build are clean.

`housesSame` has new figures (492 vertices of walls and 426 of stacks fewer, all Noss). `blocks` lost its test of D372,
which D517 replaces. `streets67` counts seven houses fewer, and only the
seven (compared number by number). The two road audits read the ground beyond the towns' grid from the 8 m terrain;
they now read Noss's patch where it is what is drawn, and no count of theirs is above the base's.
`creek67`, `nossPlant`, `sandquay67`, `era1967` and `peopleTown` were changed to the yard as it is
now; six tests that count the street's people take the ten men off. The whole of `npm test` was not run here: CI has it.

## Changed outside the yard's own files

No `// handoff:` was needed; each edit below is marked `(noss2)`.

- `src/app/geoLoader.ts`: the shore laid into the 8 m ground at load, and the two walls among the quays.
- `src/render/dart.ts`: Noss's patch of ground, drawn and stood on; the bridge's boxes; the tide's mask.
- `src/render/population.ts`: the ten men, last; `WALK_GHOSTS`.
- `src/render/landmarks.ts`, `landmarks67/sheds.ts`: three old outlines out.
- `tests/fabric/realData.ts`, `tests/gull/realtown.ts`, `riverData.ts`, `sceneryPlans.ts`: the same ground for the tests.

## Refused

- `www.britainfromabove.org.uk`: the proxy refused it ("CONNECT tunnel failed, response 403"). Stopped there; nothing
  else was tried for the photograph.
- `en.wikipedia.org`, the firm's page: 429 twice. Not chased.
- One early map command was killed for want of memory after its files were written.
- A slip of mine: a test script given two names with no file ran the whole of Vitest twice for some minutes. Stopped by
  process id, and the script mended.

- The first full CI run (e542118) failed two jobs: a unit part (`streets67` and the ways audit, both mended since) and
  `padmenus`, a controller menu's suite that nothing here touches. The next full run (008f4e7, with `lead/b10` merged) passed every job.

## The pictures

`docs/screenshots/noss2/`, 960 x 540, `-before` and `-after` from the eyes in `tools/noss2/frames.json`: `n` and `m` on
Balanced, `u` on Ultra (near, hazy evening, dusk), two more on Smooth. `n1`, `n2`, `n3`, `m2` and `m4` after are of the merged
build. `n6`, `n7`, `m1`, `m3`, the Ultra and the Smooth ones were taken just before the merge, so the river in them is the old
colour. `n4`, `n5` and `n8` show little or no change and are not kept.

## Left, in order of worth

1. One dated photograph from the river, 1960 to 1970: it would settle the hall, the slip and the cranes.
2. The ground's picture is still today's on the bank; a repaint can move trees.
3. The coaster touches mud at the lowest springs. She does not list.
4. The way in is drawn as a made road; it was probably earth. The roads' paint is another agent's.
5. The creek beyond the railway has no culvert or bridge drawn under the line.

## A paragraph for CLAUDE.md

- **Noss has its own patch of ground, on the shore of about 1960.** The towns' 4 m grid stops at n 1700, so
  `src/render/layout67/nossShore.ts` lays the shore into the 8 m grid at load (`layNossShore`, in `src/app/geoLoader.ts` and
  the tests' towns) and again into a 4 m patch (`nossPatch`: drawn as `terrain-noss`, read by `groundAt`, its points drawn up
  to `NOSS_QUAY` and `NOSS_NORTH_WALL`). Within 6 m of the branch (`NOSS_TRACK`) `at` gives the survey's own ground, because
  the rails' level is read from it, and only the drawn ground is cut. The sheds are `NOSS_SHEDS`
  (`src/render/sandquay67/plan.ts`), all solid; seven of today's outlines are out by `LATER_AT` and keep their numbers. The
  bridge's span is a box with air under it (`nossSpanBoxes`, the bake's `bridges`). A footway taken out of the map
  re-deals the walkers unless it stays in the draw (`WALK_GHOSTS`, `src/render/population.ts`). The ten hands are
  `YARD_HANDS`, the last standing people. A change here is a bake. `tests/gull/noss2.test.ts`; `docs/1967/noss.md`.
