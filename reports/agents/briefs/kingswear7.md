# Brief: the Yacht Club's neighbours, and Kingswear by the record (agent kingswear7)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify, how a trial bake is
done and how to hand back: all of it binds), then in `reports/backlog.md` the rows O-83, O-41, O-50, O-52, O-53, O-17
and O-62 and the decision D179, then the research already done, which is long and which you must not redo:
`docs/1967/rdyc.md`, `docs/1967/kingswear-audit.md`, `kingswear-third.md`, `kingswear-fourth.md`, `kingswear-fifth.md`,
`kingswear-sixth.md`, `kingswear6.md`, `contour.md`, and the reports `reports/agents/kingswear6.md`, `contour.md` and
`waterside.md`. Then the code you will work in: `src/render/shoreSlips.ts` (a slip is one entry of a plan that the
ground, the drawing and the bake already read), `src/render/rdyc.ts`, `src/render/landmarks67/boathouse.ts`,
`src/render/landmarks.ts` (`rdyc-north`, `rdyc-south`, `rdyc-south-east`), `src/render/fabric/listed.ts` (Kingswear's
lines), `KINGSWEAR_HOUSES` in `src/render/layout67/plan.ts` and `src/render/landmarks67/kingswearPlan.ts`.

- Branch: `agent/kingswear7`. Preview port: 4331. Scratch: the path the lead gives you.
- Your ground: Kingswear, the whole village, and nothing on the Dartmouth side. No play, no radio line and no file's
  rules are yours. File 5 plays at Kingswear's station, its pontoon and its gate: have its flights in hand
  (`tests/gull/m5*.test.ts`, `strangerFinishes5.test.ts`), because the wind reads the ground and the roofs.
- Decision numbers: yours are D186 to D191.

## Why

The owner, 23 December, on seeing pictures of the last round's work at the Yacht Club before it was published:

> There is no slipway to the left of RDYC. The slipway is to the right. Also, the houses behind and to the right of
> RDYC as you look at it are incorrect - for example, the house behind RDYC is the priory, which is surrounded by a
> brick wall. The house to the right as you look at it is again an old house with an old brick wall. Please
> investigate and correct this area, as well as the rest of Kingswear, for historical accuracy.

"As you look at it" is from the river: the club's front is to the river and the pictures were taken from there. So
**left is north** (towards the hotel and the ferry), **right is south** (towards Kittery Court and the castle), and
**behind is east**, across Priory Street and up the hill.

What had happened is the lesson of this brief. The last agent read "Slip" on the 25-inch sheet of about 1904 at the
club's north-west corner and before the house north of it, and cut a slip and two flights of steps through the quay
there. The owner knows the village and says there is none. The lead took both out before anything was published
(`src/render/shoreSlips.ts` says so at its head; `tests/gull/rdycShore.test.ts` holds that quay as one whole wall).

So, for everything you do here:

- **The owner outranks a sheet.** A sheet of 1904 is evidence of 1904. Where the owner has spoken, that is the record
  for 1967, marked **O** (the owner, with the date) in your research, above V, E and A.
- **A thing lettered in 1904 that the six-inch sheet of about 1960 is too coarse to show is "not known", not "to be
  built".** Do not add a thing to the village on the strength of 1904 alone. The model headers in `rdyc.ts` and
  `landmarks.ts` record what the owner's photographs of 2026 showed (north of the club: "behind a hedge and the sea
  wall"): read them as evidence of what was never there.
- **Say what you are not sure of, with a picture.** Where you cannot tell which house the owner means, or what one
  looked like, build your best reading, put a picture of it in your report under "For the owner", and ask one plain
  question beside it. The lead shows the owner.

The lead's pictures of the place as it is now, at File 3's low water on the lower preset, are in
`docs/screenshots/kingswear7/` (`before_k_front`, `before_k_south`, `before_k_area`): the club in red brick on a whole
quay, and behind it and to its right plain grey and white houses with no wall between them and the street. Take your
"after" pictures from the same eyes ([e, n, h] to [e, n, h]): front (−75, −12, 16) to (8, −12, 6); south
(−48, −52, 14) to (6, −22, 3); area (−70, −70, 60) to (22, −22, 4).

## What to build, in this order

### 1. The club's slipway, on its south side

The record so far: the sheet of 1904 letters "Slip" at the club's south side too, and the air photograph of 1928
(EPW024180) shows open ground there (`CLUB_1967` in `rdyc.ts`). The game draws a paved hard at the terrace's level
where today's south wing stands (`CLUB_1967.hard`: drawn, not laid in the ground) and no slipway at all.

Find where it ran and how wide: the two sheets through `tools/kingswear/sheet.py`, the 1928 photograph, any other
air photograph of the 1940s to 1960s that Britain from Above has of Kingswear's waterfront, and today's outline in
the data. Then build it as an entry of `SHORE_SLIPS` (id `club`): the ground is the plan's through `shoreSlipAt` and
`rdycPlatformAt`, `cutShoreSlips` lowers the grid's points under the cut in all three places the ground is made, and
`buildSlipways` in `src/render/dart.ts` draws its pitched top with the ferries'. The code that opened the club's own
wall for a slip and drew a cut's faces and a ramp's sides was written for the north side and removed with it: it is in
the history (`git show c190491:src/render/rdyc.ts`: `wallPieces`, `crossing`, `pavedTerrace`, `slipStone`) and is
yours to bring back for the south side, without the steps.

It must:

- reach the water at every tide a file plays at (the lowest is 2.42 m below datum), with no step a gull on its feet
  could not take (0.4 m), its foot on the bed as drawn and not in the air;
- leave the club's gangway and pontoon (`RDYC_GANGWAY`), every mooring's swing and the ferries' tracks clear;
- be kept off by the people's plan (`rdycKeepOut`) and re-deal no walker elsewhere (`tests/gull/peopleTown.test.ts`,
  `townsfolk.test.ts`, `streams.test.ts`): `RDYC_PLATFORM` is the ground's rule for both eras and widening it once
  re-dealt the town's walkers, which is why the hard is only drawn;
- have a dinghy on its trolley at its head if that reads right: it is where the club's boats were launched.

**Push your branch when this step is drawn**, with pictures from the river (20 m up, looking east, and from a boat's
height) on both presets under `docs/screenshots/kingswear7/step1_*.jpg`, and go on. The lead fetches them and shows
the owner while you work.

### 2. The Priory, behind the club, and its brick wall

Find it: which outline east of Priory Street behind the club is the Priory (the landmark `rdyc-south-east` at
(27, −16) may be it or part of it), what the two sheets draw of the house and of its ground's boundary, and what the
list says. The list has the gateway north of the Priory (entry 1324862, read in the fifth pass); find whether the
house and its walls have entries of their own. Read Kingswear's whole parish list on britishlistedbuildings.co.uk
once (it serves automated readers; historicengland.org.uk refuses them: do not retry it) and keep the index of it in
your research: number, grade, name, the game's building, and whether it is drawn to its entry.

What the lead has read so far (check it): the index (`docs/1967/listed-index.md`) puts the gateway's point at
(23, 23) in the game's frame, 3 m from building 3515 (23.7 by 14.2 m), so the Priory is that outline or the next one
south of it. The entry, in substance: a round-arched gateway of about the sixteenth century in sandstone, chamfered,
with a ball finial over it, in a short length of stone rubble wall at the entrance to the Priory's garden.

**Stone or brick.** The list's words for both houses' listed lengths of wall are stone rubble (with a brick arch at
Kittery Court); the owner's word for both walls is brick. Both can be true: the listed lengths are the oldest pieces
of longer boundaries. Build each listed piece as its entry has it, and the rest of each boundary in old brick as the
owner has it, and put a picture of each wall under "For the owner" with one question: brick all the way, or stone
with brick about the gateways?

Then draw the house after its record (walling, roof, storeys, chimneys: one line of `listed.ts` if the builder's
rule can carry it, a landmark of its own if it cannot), and **the wall round it**: old red brick, as the owner has
it, along Priory Street and round its ground on the lines the sheets draw, with its gateway where the entry puts it.
Give it a coping and the height its entry or a photograph gives (about 2 to 2.6 m if nothing does: E). Old brick is
not new brick: soft orange-red, uneven, lime-pointed, weathered dark at the foot and under the coping. Look at how
the wall's shader draws the College's brick and the kit's `KIT_FACE` before inventing a third brick.

A wall is solid: it is a bake (the lead's; you do a trial one). So it stands off the carriageway and off every
walker's lane (`RoadNetwork.surfaceAt`, `pathLane`), nobody of the crowd stands in it (`standAt` must be told of
anything solid the map has no outline for: see how the monuments and Kingswear's goods shed are), no route passes
through it, and a gateway that people would use is open and wide enough for a gull (0.9 m at the least, as the
carriage's gangway is).

### 3. The old house to the right of the club, and its old brick wall

South of the club the game has `rdyc-south` on the sea wall at (15, −39) ("white-rendered houses … behind its
pontoon", from photographs of 2026) and, 18 m further east, Kittery Court (building 3510, list entry 1308826, drawn
as its two ranges; the entry includes "wall and gateway adjoining north west": in substance a length of stone rubble
garden wall with an eighteenth-century round-arched doorway in brick, with a keystone and moulded stone imposts).
Work out from the sheets which of these stood in 1967, and which is "the house to the right …
an old house with an old brick wall": the first old house south of the slip. Kittery Court's entry is in the fifth
pass's research; check the game against every clause of it again, and against its boundary to the street and to the
river. If `rdyc-south`'s outline is not on the sheet of about 1960, it does not stand in 1967: take it out by its
place and keep every number (`LATER_AT`, `keepNumbers`). Then the wall, as in step 2.

### 4. The rest of Kingswear, by the record

Five passes have been here. Do not start again: start from their tables, and work the rows they left **A**
(assumed), **E** with no source, or **Open**, and every list entry in your index that is neither a line of
`listed.ts` nor a landmark. Go in the order a player sees the village: the waterfront from the Royal Dart to the
boat house and on south, then Fore Street and the Square, the church's hill, Lower and Higher Contour Road, Beacon
Road, Brixham Road. For each house you touch: its number, what the two sheets and the list say, what the game drew,
what you changed.

Kingswear's look from the river is its walls and terraces as much as its houses. Where the sheets draw a boundary
wall on a street a gull flies along, and the game has bare ground or a hedge, the wall is worth more than another
window. Stone where the record or the place says stone; brick only where the owner or an entry says brick.

Stop when what is left is guesswork, and say what would settle each thing (a photograph of the 1960s, the owner's
word).

## What must not be broken

- **Numbers.** No building is renumbered; a building taken out keeps its place in the list (`keepNumbers`).
- **The trains.** Nothing solid within 2.5 m of a running road's centre line to 4.2 m above the rail, nor inside a
  gate's circle (`reports/agents/trains.md`).
- **Kingswear's rules as they are**: houses on the level (`inKingswear`), the seven wide houses as ranges, the
  formation under Fore Street, the goods shed, the train shed's air, the garrison's post behind the Steam Packet at
  (57, 42), the lookout on St Thomas's, the platform's eleven people, the lychgate on the churchyard path, the
  permit barriers, the kiosk at (13.8, 38.8), the boat house and its slip. Each has a test named in `CLAUDE.md`.
- **The people and the traffic.** A change to a road re-deals walkers, vehicles and parked cars all over both
  towns: change no road. Show the vehicles' plan and the parked cars unchanged, or stop and say.
- **The budget.** `npm run e2e -- --only budget` before and after; read `docs/perf/budget-after.md` before thinking
  of a cap.
- **The audits.** `tests/fabric/facadeAudit.test.ts`, `sunken`, `roadAudit`, `wayAudit`: no count worse.

## Not yours

The railway's track, trains and station building; the cruiser; the ferries' slips; anything a file's rules read;
player-facing words (if a wall wants a notice, say so in your report and the lead writes it).

## Hand back

As `dec14.md` has it: `reports/agents/kingswear7.md` (what changed, the interfaces, how it was verified with
numbers, what is left, "For the owner" with a picture and one question each), `docs/1967/kingswear-seventh.md` (the
research: every statement marked O, V, E or A with its source; read for what each thing is, no text, plan or
picture copied), pictures before and after on both presets under `docs/screenshots/kingswear7/`, the backlog's row
O-83 brought up to date and your decisions D186 to D191 as rows of four columns. Merge `origin/main` before your
trial bake and again before you hand back. The bake that is committed is the lead's.
