# Agent landmarks4: Dartmouth station's landing of 1967, and Warfleet's lime kiln

Branch `agent/landmarks4`, from main d86c698, merged with main fa154cc. Owner's words: "Please ensure the pontoon cafe is historically
accurate - this is a well known building" (O-23, the rest of it) and "Please ensure Warfleet and the area to the
castle is historically accurate" (O-25). Research and sources: `docs/1967/landmarks4.md`. Pictures:
`docs/screenshots/landmarks4/`.

## What changed

**The station's landing (D85).** Today's Town Jetty (an arm and a 108 m head, of 1986) is gone; in its place the
station's own jetty of 1967 runs out from the quay at the building's south end, a girder bridge goes down from it to
the covered timber pontoon (21.3 by 9.1 m) lying north and south, after the 25-inch sheet of about 1904, the six-inch
sheet of about 1960 and Wikipedia's figures.

- `src/gull/game/stationPier.ts` (new, DOM-free): the plan, read by the drawing and by File 6. `STATION_PIER.at`,
  `.jetty`, `.bridge`, `.pontoon`, `.lineN`, `.jettyDeck`; `STATION_DECK_OVER_WATER`.
- `src/gull/view/river1967.ts`: `MODERN_FIXED_NAMED` leaves Town Jetty out; `piers1967` adds the jetty (fixed, baked),
  the pontoon (floating, drawing only, roofed) and its gangway; the Kingswear ferry's route ends at the pontoon's river
  face; the Totnes boat lies at the Embankment's wall south of the station (`TOTNES_LANDING`); the company's two boats
  lie against the wall further down (n 209 to 235: by the station they cost File 1's opening view 26 draw calls).
- File 6 (`m6.ts`, `m6route.ts`): the queue on the jetty (`QUEUE_HEAD`), the gate at its end (`M6.gate`), the rest
  of the queue back along the jetty's root and up the quay beside the station, the ferry along the pontoon's river face
  (`FERRY_TRACK`), Borovsky through the gate, down the bridge and across the boards to board (`stageGround`), Voronova's
  22.38 post on the boards.
- File 3 (`m3.ts`): Grushkov and the photographer on the quay by the jetty.
- Survey: "The station jetty" on the jetty's south rail (between the rails the acceptance flight could not get up).
- Tests: `era1967.test.ts` (Town Jetty out, the jetty in), `m6pilot.ts` (`waitingRoof` at the station roof's north
  end; `landAt` comes in 10 m down the wind, not 22, which was the gate), `survey.test.ts` (the acceptance flight lands
  on the station's roof first, then down onto the jetty's rail).

**Warfleet's west lime kiln (D86).** `src/render/landmarks67/warfleet.ts` (new): the list's kiln (1197542) on the
data's outline, which was a hipped house with windows by rule; rubble mass, platform and parapet solid, the two
draw-holes to the creek, the arch rings, lintels and the pot's mouth drawing only. The outline keeps its number.

**Docs.** CLAUDE.md's station bullet (the landing is 1967's now) and monuments bullet (the kiln); the backlog's O-23,
O-25 and D85 to D87.

No `// handoff:` comments: everything is inside the brief's files or marked `// Gull Britannia: (landmarks4)`.

## Verification

- `npm run typecheck`: exit 0. `npm run lint`: exit 0.
- Targeted tests against the trial bake: m6 (32), m6pilot (6), m6end, m3, m3pilot, survey (41), afloat, era1967,
  ferryQueues, flotilla, landmarks67, monuments, oldtown, planprompt34, strangerFinishes34, solids: all pass. First run
  after the bake: 7 failed of 191 (the queue's last passenger under the covered approach's roof; Borovsky's walk to
  the old arm; the pilot's approach over the gate; the survey's rail); all mended as above.
- `npm test` (all files) against the first trial bake (before merging main): 5 failed of 1,739, in 4 of 199 files;
  all mended or explained: `feet.test.ts` (two people stood on the deck's level over the quay behind the jetty's
  root: `fixedDeckAt` now gives a line jetty square ends, as drawn, `src/render/dart.ts`); `camera.test.ts` (File 6's
  first sight now looks at the pontoon's roof: from the nest the station's roof hides the queue on the jetty);
  `m2samovar.test.ts` (the pilot's approach 1.3 m off the stand, not 1.0: the air there changed with the jetty's head
  gone and the bird stood on the canopy over the Order); `firststarts1.test.ts` (no throw in starts 1 to 10: the new
  landing changed the standing places there, which re-deals who answers how; the throw is still held by starts 11 to
  20, and firststarts1 now asks for fed, stolen and shooed).
- After merging main (65bd27c, then 8dfb9b4 and fa154cc) and a second trial bake: m6, m6pilot, m6end, m3, m3pilot,
  survey, camera, feet, m2samovar, landmarks67, monuments, afloat, era1967, ferryQueues, flotilla, solids,
  planprompt34, strangerFinishes34: 254 passed, exit 0. A second whole `npm test` was stopped by the session's
  30-minute limit with the two firststarts files over their 600 s limit (938 s and 955 s on a machine shared with
  other agents); they were run again alone (see the hand-back).
- Water (main's tide mask): on the real town, the pontoon, the bridge, the jetty's line and the company boats' berth
  are water and within the tide's reach; Warfleet's creek is water; the kiln and its face are ground. Nothing of this
  branch changes the ground or the shore.
- Budget (`tools/budget.cjs`, views m1_opening, m6_opening, x1_garrison_post), main d86c698 built and measured on the
  same machine against this branch:

  | Performance | main | branch |
  | --- | --- | --- |
  | m1_opening | 572 calls / 3.94 M | 567 / 3.92 M (cap 595) |
  | m6_opening | 475 / 3.87 M | 476 / 3.86 M (cap 520) |
  | x1_garrison_post | 449 / 3.41 M | 453 / 3.41 M |

  Balanced on the branch: m1_opening 1636 / 11.41 M (cap 1750), m6_opening 1839 / 13.66 M (cap 1990),
  x1_garrison_post 977 / 7.95 M. With the company's boats by the station, m1_opening on Performance was 598: over.
- Pictures, 960 by 540, both presets: before (main) and after of the station from the air, at gull height, from the
  river and from the road at 1.8 m; the kiln from above and from the creek. The high preset's "before" pictures were
  not taken (main's build was only up for the budget run). The "after" pictures of the station were taken before the company's two boats were
  moved down the wall: they show them by the station.

## Trial bake (not committed)

`npm run build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, then `git checkout -- public/geo`.
Done twice: before the merge, and after it on top of main's own bake (main's binary files taken as they are; the
lead bakes after the merge).

| Grid | Cells changed | Where |
| --- | --- | --- |
| collision-town (0.5 m) | 2,945 in 10 to 11 squares | (-260, 280) to (-240, 380): Town Jetty's arm and head gone (down 4.7 to 11.2 m); the jetty, its rails and the bridge's top (up 1.6 to 9.1 m at (-260, 360) and (-280, 340/360)) |
| collision-harbour (2 m) | 225 to 235 in 9 to 10 squares | the same; before the merge also (-20, -640), 10 cells down 3.0 m, the kiln under the old house's roof (after the merge the top plane there reads the same, and the kiln's platform, 9.0 m, and parapet, 9.8 m, are in the grid: probed on the real town) |
| all others | 0 | |

Lists: `vessels` changed (2 of 27: the company's two boats). The lead bakes.

## Still wrong, or not done

- D45: the pontoon's roof is pitched; the 1928 photograph shows a barrel roof.
- The pontoon floats and is not in the grids: a gull walks its boards only where a file stands something on it.
- Warfleet: the east kiln (no outline), the bridge of 1863 (wants a road cut under Castle Road's embankment), the
  boat house, and about fifteen later houses west of Castle Road (D87).
- E-28, St Petrox in its hillside: not started.

## For the owner

- **D85** (the landing): *recommended: keep.*
- **D86** (the kiln): *recommended: keep.*
- **D87** (later houses at Warfleet): *recommended: take them out as `LATER_AT` once a second dated source is found,
  or on the 1960 sheet alone if the owner accepts it.*

## The lead's pass (16 December)

Merged on `lead/landmarks4-merge`, read, baked twice, mended in four places. `npm run typecheck` 0 and
`npm run lint` 0 on the final source; `npm run build` 0.

**The first bake** (the landing and the kiln) matched the trial bake to the cell: town 2,945 cells in 11 squares, all
at the station's quay; harbour 235 cells in 10 squares, among them (-20, -640), 10 cells down 3.03 m (the kiln, a
house no longer); every other grid 0; the `vessels` list 2 of 27 (the company's boats); 208 posts.

**What the lead found and mended:**

1. **The Totnes boat went through the Embankment.** A probe of her solid hull against the baked ground: on the
   route as handed back she turned 94 degrees in one step on a corner 4 m off the wall, and her bow was 9 m into
   the quay (1.04 m of quay over the water under her hull at (-274.0, 258.2)). The timetable
   (`src/sim/env/traffic.ts`) turns a boat to each leg's bearing as she reaches it. Her route now rounds up off the
   wall on a circle of 30 m radius in 21 steps and closes the wall on six short legs (`TOTNES_TURN`,
   `TOTNES_LANDING`, `src/gull/view/river1967.ts`); she lies at (-270.2, 296), bow up-river, 0.75 m off.
   `tests/gull/riverTraffic.test.ts` scans her hull every second of a June day within 90 m of her berth: no part
   of it over the quay (worst 0.00 m), no turn over 7.6 degrees in a second. The same test fails on the route as
   handed back. The moored fleet is the same 137 boats to the digest, so the bake stood.
2. **File 2 was broken, and only the browser's suite saw it** (CI's `missions`: "m2: tags Voronova from the
   mooring pile"). At the review's hour she is berthed there, 3.7 m from File 2's mooring pile at (-266.5, 305),
   her saloon between the pile and the lectern; the files' unit tests fly without the river's boats. File 2 now
   lays her up (`hiddenVessels`, as File 6 does). A new test makes each of Files 1 to 6 with the river's boats at
   its own clock, holds every perch clear of every solid hull for a quarter of an hour, and tags the Adjutant from
   the pile as the browser's suite does; it fails without the mend.
3. **Town Jetty's footway was left on the river bed.** File 3's low water showed a pale strip on a causeway of mud
   from the quay's top out 28 m, beside the new jetty: the data's footway along the jetty's arm of 1986, which the
   roads' rule had laid a bench under. It is out of 1967's roads (`MODERN_ROADS_AT`; 1,659 roads). Checked first
   that nothing is re-dealt: the 312 walkers, the 58 vehicles and all nine of the scenery's lists (the parked cars,
   the benches) are the same; of the 1,024 standing people seven change, all on the station's quay and all inside
   the ground Files 3 and 6 clear (four by 1 to 3 cm of ground, one 3 m nearer the rail, two new with ice creams).
   **The second bake:** town 492 cells in two squares ((-280, 340) 300 cells, down 2.92 m; (-260, 340) 192 cells),
   harbour 30 cells in the same two; no list changed.
4. **Its other half stays, and the audit says so.** The 13 m of footway across the quay to the jetty now ends at
   the river wall. Taking it out re-deals 42 of the 312 walkers all over the town (a walker is dealt to it), so it
   is kept as a path to the wall, and `tests/fabric/roadAudit.test.ts` counts one more end where a road went
   (`end:stub` 11, was 10), with the reason beside the number.

**Tests on the second bake, each run's exit code read:** 41 files, 463 tests, all passing (the river, Files 2, 3
and 6 with their pilots and strangers, the survey, the cameras, the afloat and ferry tests, solids, the people's
town on both presets, the streams, the jets and helicopters, the Boat Float, Kingswear's lanes), and after the
last two edits the roads audit, the facade audit, Kingswear's lanes, the river and File 2 again (5 files, 37
tests). CI is the judge of the rest: the first push's run passed all three unit shards and 16 of 17 browser
suites, the seventeenth being item 2.

**The second push's run (49722303686):** every browser suite passed, `missions` among them, and two of the three
unit shards; the third failed in `firststarts2` ("kick: expected 0 to be greater than 0"). Nobody was lost: the same
four who kick stand within 35 m of the clerk's bench and the same eight by the station before and after the second
bake, and the one man the footway's going moved 3 m still kicks as his second answer. A kick is given only to a gull
on its feet beside a kicker, which the test's pilot seldom is: starts 11 to 20 gave two before and none after, while
starts 1 to 10 gave two after. The test asked each ten starts for a kick by luck. It now asks each ten for a kick or
a chase, and the plan for people of each answer standing by the bench (`ANSWERS_ON_FOOT`, `STAND_BY`,
`tests/gull/m1starts.ts`); both halves pass here (starts 1 to 10 and 11 to 20, each run alone on the second bake).

**Pictures (the lead's, the higher preset unless named):** `docs/screenshots/landmarks4/lead_*.jpg`: the quay and
the landing from the south at 1.8 m, from the river and from above; File 6's queue on the jetty by night and its
ferry at the pontoon; File 3 at low water before and after the footway went; File 2 from the mooring pile; the
kiln from the creek; the performance preset's quay and File 3.

**Still wrong, added by this pass:**

- The Totnes boat is turned end for end in one step where she lies when she sails: the timetable has a boat leave
  by the way she came. It wants a rule in `src/sim/env/traffic.ts` for a boat with no landing pose (leave astern,
  or round up on the way out as on the way in).
- In File 2 she is not there at all.
- At File 3's low water the pontoon lies on the mud and the bridge is steep; nobody has checked the tide's range
  against the ground there.
- The 13 m of footway across the quay (above).

