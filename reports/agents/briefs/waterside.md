# Brief: the water's edge (agent waterside)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify, how a trial bake is
done and how to hand back: all of it binds), then in `reports/backlog.md` the rows O-41, X-17, O-25, O-23 and E-21 and
the decisions D85, D86, D87, D98, D99 and D168, then `docs/1967/rdyc.md` (the Yacht Club's research: its table's rows
"The slips", "The boat house on the shore" and "The telephone kiosk" are yours), `docs/1967/landmarks-audit.md` §18
(the Boat Float: the worked example of ground that is made in three places) and `reports/agents/groundeye.md` (the
Lower Ferry's slips as pitched stone, the quays' paint: what a slip looks like here today).

- Branch: `agent/waterside`. Preview port: 4319. Scratch: the path the lead gives you.
- Your ground: Kingswear's quay from the Yacht Club to the Square (`src/render/rdyc.ts`, the quay walls in
  `src/app/geoLoader.ts`, `src/render/layout67/`, the dressing's plan for one kiosk), and Dartmouth's foreshore
  under the South Embankment from the Boat Float's bridge to the Lower Ferry's slip (`src/render/pontoons.ts`,
  `src/render/station.ts`'s jetty, the ground's rules in `src/render/dart.ts`, `physicsGround` and
  `tests/fabric/realData.ts`). No play, no radio line, no file's rules are yours. Agent `sitting` is at work on Files
  1, 3 and 4 and on the title's cabinet: keep out of `src/gull/game/m*.ts`, `operations.ts`, `awards.ts`,
  `progress.ts` and `src/gull/ui/`. If a file's own figure must move with your ground (a perch's height, a guard's
  feet), make the smallest change, mark it `// handoff:` and list it.
- Decision numbers: yours are D178 to D181.

## Why

The owner asked twice for the Yacht Club and what stands round it to be right for 1967 ("Please ensure RDYC and
surrounding buildings are historically accurate"; "RDYC is not historically accurate … this is a landmark area in
Kingswear"). The clubhouse and its terrace are done; three things the research found were left because each wants
the ground cut or a new small landmark. And one thing every player of File 3 sees: at that file's low water the
railway's covered pontoon at Dartmouth stands on bare mud, and the banks under the Embankment end in the straight
edges of the 4 m ground with pools between them (X-17). Both are the water's edge, both are a change to the ground,
and so both are one bake.

Judge each by a picture from where a gull is: on the club's terrace rail and low over the water off it; on the
Embankment's rail and on the pontoon's roof at File 3's tide.

## What to build, in this order

Finish one whole, with its pictures and its tests, before the next is begun. A thing half done at three places is
worth less than one place done.

### 1. The Yacht Club's slips, the boat house and the kiosk (O-41's remainder)

1. **The slips.** The sheet of about 1904 letters slips through the quay wall at the club's north-west corner and
   between the two houses (`docs/1967/rdyc.md`; read the sheet again through `tools/kingswear/sheet.py` and say
   what you measured: the place, the width and the direction of each). Draw each as a stone ramp from the quay's
   level down through the wall to the foreshore, pitched and weedy below high water as the Lower Ferry's are now.
   The quay wall is one of the town's quay walls and the ground behind it is level: a slip is a cut in both, made
   before the roads read the ground and in all three places the ground is made (the game's, the physics' and the
   tests' real town), as the Boat Float's is. Say which rule you added and where. Nothing of the terrace's 1967
   furniture (the three dinghies, the starting gun, the tables) may be left hanging over a slip: move what must
   move and say so.
2. **The boat house** on the shore at about (95, −100): lettered in 1904 with its own slip, a building still there
   about 1960, and drawn today as a house by rule with a door and sash windows. Make it a boat house: one storey to
   the eaves, a gable to the water with doors the width of a boat, its slip before it, and no shop, no chimney
   and no garden by rule. Do not renumber a building (`keepNumbers`, or the mechanism of `KINGSWEAR_HOUSES`).
   Its size, its walling and its roof are estimates: say each.
3. **The telephone kiosk** by the Square (list entry 1108508, a K6: standing in 1967). Find where the list puts it
   (move the list's point 4 m east and 2 m south, as `CLAUDE.md` says of every list entry here), and draw one
   cast-iron kiosk of that pattern in its red: the domed roof, the glazing in eight rows of three, TELEPHONE on
   the head. No crown is drawn and no maker's name (D178: what, if anything, the garrison has done to it; the
   lead's recommendation is a small bilingual card in the glass and nothing else, in the voice of the notices of
   O-55, and it must be readable only from close to). It is a thin solid thing: say whether it is a post or a
   box of the scenery's solids and why, keep it off every pavement's walking line and out of the tank's reach
   (`TankPatrol.sweep`), and hold nobody of the crowd standing in it.

Tests: a new `tests/gull/rdycShore.test.ts` on the real town holds each slip's fall from the quay to the foreshore
with no step over 0.4 m and no ground left above it, the terrace's furniture on the level, the boat house as built
(one storey, no shop, the same number) and the kiosk clear of the roads, the people and the tank. `tests/gull/`'s
Kingswear files, `facadeAudit`, `peopleTown`, `townsfolk`, `streams` and the trains' and the ferries' tests must
pass as they do today (run them before you change anything and keep the figures).

### 2. Dartmouth's foreshore at File 3's tide (X-17's remainder)

First measure, on the real town, at the lowest water any file plays at (find it: File 3's springs; say the level):
where the bed is above the water under and beside the railway's covered pontoon, the jetty and the passenger
ferry's berth, and along the Embankment's wall from the Boat Float's bridge to the Lower Ferry; how far the "banks"
stand out, and where the pools are. Pictures of it from the Embankment's rail and from the pontoon's roof, before.

Then cure it by the ground, in the three places it is made:

1. **The berth is dredged.** Under the pontoon, off its river face where the ferry lies and along the jetty's
   outer end, the bed is cut so that the pontoon floats and the ferry lies afloat with water under her at that
   tide, falling away to the channel with no step. A pontoon afloat at low water is what the stage was for.
2. **The banks are a foreshore, not a staircase.** Between the wall's foot and the water the mud falls evenly, with
   no straight 4 m edges and no pool cut off from the river. Do it by the ground's rule, not by paint: the paint
   (paler mud under the weed line) is there already and stays.
3. Nothing a file stands on may move: File 3's rows of boats and its mud in the Boat Float, Lt Voronova's post at
   the rail, the "Boat Float lamp" perch, File 1's and File 2's perch on the station's roof, File 6's queue on the
   pontoon, the Lower Ferry's slips. The Boat Float's own basin is not yours. The moored boats' plan must not
   change (a boat that grounded before and floats now is the cure; a boat that moves is a re-deal: run
   `tests/gull/afloat.test.ts`).

Tests: a new `tests/gull/foreshore.test.ts` holds water under the pontoon and under the ferry at her berth at that
tide, the bed's fall from the wall with no step over 0.6 m in 4 m and no pool, and the things in 3 where they were.
File 3's flights and pilots (`tests/gull/m3.test.ts`, `m3pilot*.test.ts`, `planprompt34.test.ts`,
`strangerFinishes34.test.ts`, `camera.test.ts`), File 6's (`m6*.test.ts`) and `boatfloat.test.ts` in hand before
and after.

### 3. Only if 1 and 2 are done and seen: Warfleet's creek head (O-25's remainder)

The creek's head and the boat house there, by the sheets (`docs/1967/landmarks4.md`, `castleway.md`). Not the
bridge of 1863 (D99: it would re-deal the whole town's traffic) and not the later houses west of Castle Road
(D87). If you do not reach it, say so in one line; do not begin it to leave it half made.

## What this must not cost

- **The budget.** The lower preset is close to its caps at the Lower Ferry and at File 6's opening
  (`tests/e2e/budget.e2e.cjs`, `docs/perf/budget-after.md`). A slip is a few dozen triangles; a kiosk a few
  hundred near to and a box far off. Run the `budget` suite before and after and give both tables. Since this
  round it loads the Balanced preset from the first frame and fails on any draw the graphics library refuses.
- **The roads' draws.** Do not add, remove or move a road, a kerb's parked car, a ferry's queue or a bench: each
  re-deals the traffic or the people over the whole town. If a slip crosses a pavement the map has, cut the
  ground and leave the pavement's line.
- **The trains' rule at Kingswear** (nothing solid within 2.5 m of a running road, `reports/agents/trains.md`): the
  quay you work on is beside the yard.

## Hand back

As `dec14.md` says: commit small, push after each verified step, a trial bake that is not committed, `bake:diff`'s
table for each of the two places, pictures before and after on both presets in `docs/screenshots/waterside/` (the
same eye for each pair), the report in `reports/agents/waterside.md` (what was measured first, what changed, the
interfaces, every estimate, what was run with its numbers, what is left, D178 to D181), and the backlog's rows
brought up to date.
