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

## 1. The Boat Float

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
