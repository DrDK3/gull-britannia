# Brief: the Boat Float, the College, the station on the Embankment, Warfleet and the castle (agent landmarks4)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the owner's list, the rules of the machine, sources, how to
hand back: all of it binds and is not repeated here), then `docs/1967/landmarks-audit.md` (its method, and §16 and
§17 on what is open), `docs/1967/castle.md`, `docs/1967/sandquay.md` and `reports/agents/landmarks3.md`.

- Branch: `agent/landmarks4`. Preview port: 4264. Scratch: the path the lead gives you.

## The owner's words

> "The boat float is not drawn correctly - please ensure this is historically accurate."
>
> "Please ensure BRNC is historically accurate; this is an important historic landmark."
>
> "Please ensure the pontoon cafe is historically accurate - this is a well known building."
>
> "Please ensure Warfleet and the area to the castle is historically accurate."

Four places, each known to everyone who knows the town. For each: your own pictures first, from the air, the river
and the street, on both presets; what a person who knew it in the 1960s would call wrong; the record; then the
mend, loudest first.

## What the lead found on 14 December (read before you start)

Measured from the 1:2,500 sheet of about 1904 and the six-inch sheet of about 1960, resampled into the game's frame
with `tools/kingswear/sheet.py` (`25_inch/devon2nd` at zoom 18 and `os/britain10knatgrid` at zoom 16, the box
-370 300 -190 460 at 5 px/m: the station's outline on the old sheet lies on today's within a metre, so no shift is
needed here), and from the bake's own ground (`World.footAt` over the same box).

- **The Boat Float is a trapezoid, and the game's edge is a rectangle.** The sheets and today's roads agree on its
  corners: north-west (-346, 414), north-east (-287, 427), south-east (-293, 364), south-west (-332, 360). The west
  wall slants, the north wall rises to the east, and the basin is 59 m wide at its north end and 39 m at its south.
  `BOATFLOAT_EDGE` (`src/render/boatfloat.ts`) has (-338, 421), (-292, 420), (-293, 367), (-340, 368): up to 8 m out
  at three corners. The terrain under it is the true shape, so the railings, the missing walls and the boats are
  laid on a line the ground does not follow.
- **The slip down the east side is walled off.** The list entry: "A flight of steps lead down to the water on the
  west side and there is a ramp down the east side." The 1904 sheet letters "Slip" inside the north-east corner, a
  strip along the east wall. In the baked ground it is there (a strip at e -290 to -288 from n 432 to n 400, 0.5 to
  2.5 m), but a wall is drawn between it and the basin at e -292, so it is a trench.
- **The bridge is iron, not an arch.** The entry: "the road bridges a channel connecting the float to the River
  Dart ... carried on a pair of large cast-iron girders fashioned with a flat segmental arch below." The game paints
  a round-headed stone arch on each wall face (`archMesh`).
- **Also in the entry:** limestone with some granite, coursed; the west wall of larger blocks, vertical to a
  projecting plinth; the other walls slightly battered with no plinth; a small blocked arch towards the west end of
  the north wall; a listed cast-iron lamp post a metre south of the float (octagonal pedestal, foliage, two fluted
  arms).
- **The long jetty at the station is today's.** The data's fixed pier "Town Jetty" is a 23 m arm from the quay and a
  head 108 m long. Wikipedia (Dartmouth railway station): in 1986 "the covered wooden pontoon was removed and
  replaced by a larger open concrete and steel pontoon". Both old sheets show only the station, a jetty about 25 m
  long from the building's south end, and the pontoon (21 by 9 m, lying north and south) at its end, its middle
  about 30 m from the building. The game keeps the whole Town Jetty (`pierStood1967`; `tests/gull/era1967.test.ts`
  expects it) and floats the covered pontoon beyond its head, 44 m out. For 1967 the head should go and the
  pontoon come in to the end of the jetty. **File 6's queue stands on that head** (`M6.pontoon`, `M6.gate`,
  `src/gull/game/m6route.ts`; the rail in `m6props.ts`), two of the Steamboat Company's boats lie against it
  (`src/render/afloat/lying1967.ts`), four ferry routes end on it (`ferries1967`, `src/sim/env/landings.ts`) and the
  street's people walk it: moving them is the work. It needs File 6's flights in hand and a bake.
- **The station building is the list's "Embankment Bistro / Former Dartmouth Station"** (the owner's "pontoon
  café"). The entry: timber-framed in large panels with middle rails, painted, on a brick plinth; one storey, a
  six-bay front; two original front doorways (the bay right of centre and the right end bay); a canopy with a timber
  valance across the front on cast-iron brackets, roofed with corrugated iron and glass; a timber box cornice; a
  hipped roof with a flat top for ventilators inside a cast-iron balustrade, each standard with a large star and
  taller finials at each end; at the south end a covered approach to the landing stage under a pitched
  corrugated-iron roof on a single iron upright. Wikipedia: it stood partly on oak piles over the river until the
  Embankment was moved outward in 1986. `src/render/station.ts` draws it in today's colours from the owner's
  photographs of 2026: for 1967 it wants the Western Region's paint, no restaurant's windows, and the two doors.
- Francis Frith's site refuses automated reading (403): do not try it.

## 1. The Boat Float

> **Done by the lead on 14 December** (`src/render/boatfloatPlan.ts`, `docs/1967/landmarks-audit.md` §18, `CLAUDE.md`):
> the four walls on the sheets' corners, the slip, the steps, the iron bridge, level quays and square corners, the cars
> at The Quay's rail. Do not redo it. What is left here for you: the channel under the road is not modelled (the
> opening is drawn on both wall faces); what stood on the rim in 1967 (railings, chains or nothing) is not known and
> today's railings are kept; the listed lamp posts are the street's own model. The rest of this section is as it was
> written before the work, for the sources.

The inner harbour between the Quay and the Embankment, entered under the Embankment's road by a bridge. Drawn by
`src/render/boatfloat.ts`, with its boats in the scenery's lists (the bake's `boatfloat`, 56 things) and the quay
walls by `src/render/quays.ts`. Settle from the sheets and photographs: its outline and corners; the walls (stone,
their height above the water at spring tides, their batter, the steps and slips down into it and where each is);
the bridge's opening (its width and headroom: only small boats pass under) and the road and railings over it; the
railings or chains round the rim and the lamp standards; what lay in it in 1967 (small open boats on running
moorings from the walls, not yachts) and how they lay at low water (it dries: File 3 is played on its mud, at
−2.42 m, with the Dorothy May on the hard); the roads and parking round its four sides; the station building at
its river corner; the gardens to its north. **File 3 plays here**: Sgt Sorokin reads the Float from St Saviour's
tower, the nest is on the bank's roof, Pte Osipov stands on the mud at the Dorothy May's quarter (`OSIPOV_AT`,
`src/gull/game/m3watch.ts`), and nothing may rise between the tower or the bank's roof and the Float. Every change
is made with File 3's flights in hand (`tests/gull/m3.test.ts`, `m3pilot.ts`, `planprompt34.test.ts`,
`strangerFinishes34.test.ts`, `camera.test.ts`), and a change to the boats is a bake of the lists.

## 2. The station on the Embankment (the owner's "pontoon café")

The Great Western's station at Dartmouth, that never had a train: the booking office on the Embankment by the Boat
Float, the bridge down to its floating stage, and the ferry to Kingswear's trains. It was a working station in
June 1967 (tickets, parcels, the ferry); the restaurant came later. Drawn by `src/render/station.ts` (and its
lettering in `src/render/landmarks67/index.ts`); the stage and bridge are piers of the map with a roof; the
garrison's post stands beside it (`GARRISON_POSTS`); the passenger ferry lies at the stage's river face
(`LANDINGS_CLEAR_1967`, `src/gull/view/river1967.ts`: the water kept clear for her, and no berth at the stage,
both of this week). Settle from the list entry, the photographs and the sheets: the building's plan and size, its
timber walls and their colours in British Railways' day, the roof and its cresting and finials, the canopy and its
valance and brackets, the windows and doors on each face, chimneys, the nameboard and notices of 1967, the covered
way and bridge to the stage, the stage's own shelter, the railings and lamps. D45 in the backlog (the stage's roof)
is yours to settle. Anything solid changed is a bake; a mast or a roof over the ferry's berth must clear her.

## 3. Britannia Royal Naval College

On the hill above Sandquay; in the game the garrison's banner hangs across its front (`BANNERS`,
`src/render/dressing/texts.ts`: leave the banner). Find how it is drawn now (the landmarks' list in
`src/render/landmarks.ts`, the grounds in `src/render/green/grounds.ts`, the fine collision area `college`) and set
it against the record (the list entry, Wikipedia, the sheets, the air photographs): the long front of 1905 in red
brick with stone dressings, its central block and clock tower, the end blocks, the chapel and the great hall
behind, the colonnades and terraces, the parade ground and its ramps and steps, the figurehead and the mast on the
parade ground, the later blocks behind as far as they stood in 1967, the hospital (a listed line already:
`src/render/fabric/listed.ts`), the gates and lodges, the playing fields, the drive down to the town and the steps
and path down to Sandquay. **The College's boat sheds at Sandquay stand in the water as drawn**, a roof at the
waterline (landmarks `sandquay-shed-1` and `-2`, k 2648 and 2875): mend them with the College (their floors on the
quay or on piles above high water, as they were), with File 4's flights in hand (`tests/gull/m4pilot.ts`: its
guards look from the yard's roofs to S-197's berth; `CLAUDE.md`, "Sandquay's yard is at work"). The front is seen
from the whole harbour: it must read at 600 m on the lower preset (a far front's windows fade: `farU`, `farV` in
the wall's shader). The landmarks' triangles are capped (`tests/gull/landmarks67.test.ts`, `oldtown.test.ts`).

## 4. Warfleet and the way to the castle

South of the town: Southtown and Warfleet Road, Warfleet Creek and its bridge, the brewery that became the pottery
(a pottery in 1967), the lime kilns, the boathouses and quays of the creek, Warfleet's houses (some are listed
lines already), Paradise Point, One Gun Point, the road and the path on to St Petrox and the castle, Gallants
Bower above, the cove and the tearooms. The castle, St Petrox and the Old Battery have their own files
(`src/render/landmarks67/castle.ts`; `CLAUDE.md` on each) and **File 6 stands beside them**: its perches are on the
Old Battery and St Petrox's tower, and E-28 (the church standing in the hillside, its doors under the turf) is open
and yours, with File 6's flights in hand (`tests/gull/m6pilot.ts`, `m6end.test.ts`). The houses whose walls reach
the tide now stand on a river wall (`CLAUDE.md`, "A house at the tide stands on a river wall": 21 buildings, most
of them along here); say from the record which of them truly stood at the water on a wall (boathouses, the
creek's stores) and which are today's outlines misplaced or later houses, and mend those by their cause. The roads
and paths here are agent `roads`'s to connect; tell the lead where a path's line must move for a thing you draw.

## Order

The Boat Float and the station first (every player starts in sight of them), then the College (seen from
everywhere), then Warfleet. A place done well is worth more than four begun.

## Since this brief was written (the lead, 14 December)

The lead has done the first two places while the agents' pool was spent: **the Boat Float** (O-14,
`src/render/boatfloatPlan.ts`, `docs/1967/landmarks-audit.md` §18) and **Dartmouth station's building** (O-23,
`src/render/station.ts`). Do not redo them. What is left of this brief, in order:

1. **The station's jetty and covered pontoon of 1967** (the rest of O-23; `reports/backlog.md`): today's 108 m
   pontoon is still drawn, and File 6's ferry queue stands on it (`src/gull/game/m6.ts`, `m6route.ts`). The research
   is in `docs/1967/afloat.md` (a fixed jetty 4.1 by 23.8 m, a steel bridge, a roofed timber pontoon 21.3 by 9.1 m).
2. **The College** (O-22). Its list entry is 1208626: read it for what the building is.
3. **Warfleet and the way to the castle** (O-25).

The standing crowd is planned place by place now (`CLAUDE.md`, "Every place of the people's plans"), so a landmark
changed moves only the people beside it.
