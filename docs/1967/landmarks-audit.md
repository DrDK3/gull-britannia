# The landmark old buildings, checked against what is written about them

Begun on 12 December 2026 for the owner's request of that day:

> All landmark old buildings in Dartmouth and Kingswear need to be more accurate - for example, and not limited to, Bayards Cove
> Fort, The Ship Inn and old buildings around the lower ferry.

**The method.** For each building: what its list entry and other sources say it is (read for what the building is; no text, plan
or picture is copied here or anywhere in the repository), what the game drew, what was wrong, what is drawn now, and what is
still a guess. The index of all 294 list entries in the two parishes, matched to the game's buildings, is
`docs/1967/listed-index.md`. A grid reference is a point somewhere in a building, 3 to 6 m out, so each match is checked against
the entry's own words (its street, its neighbours, its frontage).

**What counts as done.** A stranger who knows the building would know it: its plan, its height, its walling, its roof, what
opens through it and where. Not every stone.

## 1. Bayard's Cove Fort (done, 12 December)

| | |
| --- | --- |
| Sources | The list entry (Grade I, 1208168, "Bearscove Castle"); Wikipedia, *Bayard's Cove Fort*; the map's own paths |
| Drawn before | A round drum 13 m across and 9 m tall at the quay's end, with eleven round-headed ports painted on it all round and a door on its landward side. Judged from photographs of the river front alone |
| What it is | A platform cut out of the cliff at the south end of the town quay, enclosed by a thick curving wall of limestone rubble that stands out into the estuary; never roofed. About 17.7 by 21.3 m outside and 16 by 15.5 m inside; the river wall 1.8 m thick and 4.6 m high. Eleven gunports close to the water, splayed inside and rebated outside for shutters; one made into an entrance, one blocked. A plain doorway from the quay on the north under an uneven two-centred arch with a hood mould. A wall-walk whose parapet has mostly fallen, its lowest courses on small corbels; putlog holes; the remains of steps to the wall-walk; sockets in the cliff for the timbers of lean-to buildings that have gone |
| Drawn now | `src/render/bayards.ts`. A wall 1.8 m thick in twelve stretches from the cliff along the north side, round the river side and back to the cliff: 18.3 m from east to west and 19.3 m from north to south outside, its head 3.4 m above the yard with up to 1.2 m of parapet left on it and a stretch where none is left. The doorway from the quay (1.9 m wide, a pointed arch, a hood mould) and the way out to Castle Steps (a square-headed opening: the port that was made an entrance) are where the map's footpath goes through, 16.5 m apart; people walk through both. Nine open gunports with rebates outside and splays inside, which can be seen through from the yard to the river and back; the blocked port in the south wall. Corbels under the parapet, putlog holes in two rows, the weed the tide leaves at the wall's foot. The yard at the quay's level; the cliff at its back as bare rock with five sockets, a shelf of turf over it; seven steps left of the flight to the wall-walk |
| The quay's end | The quay's setts are carried on past the last house to the fort's wall and the foot of the steps (`bayards-cove-quay`, `src/render/ground67/areas.ts`: the ring stopped at n 24 and left a wedge of bare green before the doorway). Across the yard the map's footpath is drawn as the floor trodden a shade paler, not as the town's flags (`PATH_WORN`, `src/render/roads.ts`). The cliff is drawn as the rock itself, in thin beds dipping south with joints and seeps (as plain facets it read as cast concrete) |
| The ground | The town grid's five cells under the yard's landward end are cut down to the quay's level before the roads read the ground (`layFortYard`): the 4 m grid had the hillside running 5 m into the yard |
| In play | The gull's perch and the survey's station are on the wall's head where the parapet has gone, over the river (`M1.fortParapet`). The harbour's light stands on the wall-walk at the north-east corner, not in the yard |
| Estimated | The curve's exact line; which nine ports are where; the parapet's height stretch by stretch; the place of the steps and of the sockets; that the way out to Castle Steps is the port that was made an entrance; the doorway's size. That there was a light here in 1967 is the sailing simulator's, not checked |
| Checked by | `tests/gull/bayards.test.ts`: the size against the sources, the path through both ways, every face looked at from the side it is seen from, every port seen through, the wall-walk and the flat head |

## 2. Bayard's Cove, the row (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-row-before-after.jpg`.

**How.** Each house is one line in `src/render/fabric/listed.ts`, by its own number, with what its entry says: the walling
of its fronts and of its sides, its storeys counted from the street, its roof, and the one or two things that make it
itself. The town's builder (`src/render/dart.ts`) draws it by the rule it draws every house by, with those in place of the
rule's draw. Nothing is renumbered, no shop is made or unmade, and the dressing's and the people's plans read the data as
before. `tests/gull/listed.test.ts` holds every line to the house as built.

**A correction.** The first pass of this table matched several entries to the wrong outlines (a grid reference is a point
3 to 6 m out). Each was matched again from a plan of the outlines against the entry's own words (which way the front faces,
how many windows wide, what it adjoins): The Cobbles are two outlines of their own and Holset House a third.

From the fort northwards; every front faces the quay (about 070°).

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1297053 | No. 12 | 3266 | About 1839, built against the fort; its gable to the river; plastered below and slate-hung above; a canted bay through the first and second floors; plastered rubble sides | Pale paint all round, a rubble back | The front plastered at the ground floor and slate-hung above, a canted bay through two floors, bargeboards on the gable; three storeys counted to the eaves |
| 1197573 | No. 11 | 3265 | A three-window front; plastered ground floor with quoins, slate-hung first floor; the roof with the quay, a gabled dormer in its middle | Paint | Plaster and quoins below, slate above, the dormer |
| 1208147 | The Cobbles, Nos 9 and 10 | 3284, 3283 | A seventeenth-century pair behind plaster lined as ashlar, with quoins; first-floor canted bays; a double-gabled front with bargeboards | Two boxes with their roofs along the quay | Each with its gable to the quay, bargeboards and a finial, a first-floor bay, quoins |
| 1297052 | Holset House, No. 8 | 3280 | Seventeenth-century behind an early nineteenth-century plastered front; three storeys; a first-floor canted bay; the top window under a gable with bargeboards; rubble sides | Roof along the quay, rubble all round | Its gable to the quay with bargeboards, the bay, a plastered front and rubble sides, three storeys |
| 1208113 | Port View House, No. 7 | 3292 | Four storeys, two windows; roughcast over a timber-framed front; rubble sides; hipped | Bare rubble, gabled | Roughcast front, rubble sides, a hipped roof, four storeys |
| 1197572 | No. 6 | 3300 | Plaster lined as ashlar; twelve-pane sashes; a cast-iron balcony on the first floor; hipped. Once the Seamen's Mission | Paint, gabled | Lined plaster, small panes, the balcony (ironwork, drawing only), hipped |
| 1293310 | Morocco House, No. 5 | 3298 | About 1820 to 1830; plaster lined as ashlar; a full-width cast-iron balcony on the first floor; deep eaves, hipped | Paint, gabled | Lined plaster, the balcony, hipped. File 1's windowsill is on its ground floor: nothing solid is added there |
| 1197571, 1208079 | The Old Custom House, the Custom House | 3304, 3306 | Drawn as themselves in an earlier pass (`details.ts`) | - | - |
| 1297051 | Sabine House, No. 2 | 3308 | One window wide; plastered ground floor, slate-hung above; a plastered return; hipped | Slate above by the luck of its number, a lopsided gable | Slate above by its entry, the return plastered, hipped |
| 1208052 | No. 1 | 3336 | A small seventeenth-century house, plastered, under tile; its top window in a large tile-hung half dormer | Brick | Plastered, a tile roof, the tile-hung dormer |

Estimated: every colour; the bays' and dormers' sizes and places along each front; the bargeboards' colour; that the row's
heights are the data's (kept: they hold the storeys the entries count). The Cobbles' and Holset House's ridges are turned to
run back from the quay, as "gable to the front" requires; the data had them along it.

## 3. The lower ferry (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-ferry-before-after.jpg`.

**What was wrong.** The data has these houses' eaves three to five metres above the street, and they were drawn so: a row of
one-storey sheds under large roofs, where every entry counts three storeys. Each now has eaves and a ridge for the storeys its
entry counts, at about 2.6 m a storey from the street's level at its front (estimates: no measured height was found).

| Entry | House | Building | What the entry says it is | Drawn now |
| --- | --- | --- | --- | --- |
| 1197495 | The Dartmouth Arms | 3338 | A plastered public house of the mid or late nineteenth century; three storeys; a narrow front to the cove, a long side, a broad corner to Lower Street; the roof hipped to the street | Three storeys (eaves 11.4 m, top 14.0), cream paint, hipped; its name board as before |
| 1209713 | Agincourt House | 3341 | Drawn as itself (`agincourt-house`): timber-framed, three storeys and attics | Its heights raised to hold them (eaves 11.3, top 14.5) |
| 1209678 | 21 and 22 Lower Street | 3302 | A shop with a house over on the Ferry Slip's corner; three storeys; plaster lined as ashlar; twelve-pane sashes | Three storeys (eaves 11.2), lined plaster, small panes; the shop it already was |
| 1297073 | 23 and 24 Lower Street | 3301 | A shop with a house over; three storeys; roughcast | Three storeys, roughcast; the shop it already was |
| 1292522 | Island House, 25 and 25A | 3288 | Two houses, plastered, three storeys; the long entrance front to the south, the east end over the river | Three storeys (eaves 10.6), the ridge turned along its length, doors on the south front |
| 1197523 | The Running Tide, 1 Ferry Slip | 3286 | One room wide to the slip, plaster lined as ashlar; the long river side slate-hung above the ground floor with two first-floor canted bays | Three storeys, the river side slate-hung above with its two bays |
| 1208930 | 3 and 5 Ferry Slip | 3289, 3290 | A pair, each one room wide; three storeys; plaster lined as ashlar; twelve-pane sashes | Three storeys, lined plaster, small panes, one white and one cream |
| 1197583 | 1 and 2 Sunderland Terrace | 3287 | Sixteenth or seventeenth-century in origin; three storeys; a plastered front to the south, rubble behind | Three storeys, plaster to the south and west, rubble to the north |
| 1292222 | Hope Cottage, No. 3 | 3264 | Three storeys, a plastered front of three windows, rubble behind | The same |
| 1197584 | No. 4 and Tippers Quay | 3255 | A warehouse, probably eighteenth-century; two storeys and attics; plastered front, rubble behind; two gabled dormers front and back | Two storeys (eaves 7.9), the four dormers |

Estimated: every height in this table; every colour; that the Sunderland Terrace houses front south. Not drawn: the Running
Tide's jetty over the slip, the Dartmouth Arms's ground-floor bar front, Island House's hipped corner.

## 4. Kingswear: the Ship Inn (drawn as an estimate; the owner is asked which building it is)

Before and after: `docs/screenshots/dec12/listed-ship-inn-before-after.jpg`.

The Ship Inn (Higher Street, beside the church) has no list entry in the parish's list as fetched, and no source within
reach describes it or says which outline it is (Wikipedia's *Kingswear* names no inn; Frith's site refuses automated readers;
the 25-inch sheet of 1904 shows small buildings north-east of the church with no "Inn" or "P.H." in the piece read). The game
has its board on `k` 3499, an outline of 10.3 by 6 m south of Higher Street at the church's north-east corner (base 13.7,
eaves 18.5, top 22.2 m), next to 3497; the long terrace across the street (3494) is not taken as the inn, though from the
Square it hides it.

Drawn before: 3499 with its floor a metre above the pavement and no door on the street; 3497 in bare rubble. Drawn now
(`listed.ts`, both marked as estimates): both white-painted with dark joinery, 3499's two storeys counted from the street with
its door on it, the board on the blank band between its windows as before. The heights are the data's.

**Open, for the owner:** which building the Ship Inn is, and anything of how it looked in 1967 (a photograph would settle
it). Until then this is a village inn's plain front on the outline the board was already on.

Also to check against their entries: Sarah Roope's Almshouses (1108542, by rule), Kittery Court (1308826, by rule), the
lychgate and the Priory's gateway (not drawn), Church Park Cottages (1146576), the Royal Dart Hotel and the station (drawn as
themselves in earlier passes: `docs/1967/kingswear.md` and its four sequels).

## 5. Dartmouth's centre (to do)

Fifty-four entries fall on a building already drawn as a landmark and 206 on one drawn by rule (`docs/1967/listed-index.md`).
The Butterwalk, the Royal Castle, the churches, the castle, the market and the Guildhall were each checked in earlier passes
(`docs/1967/landmarks.md`, `landmarks2.md`, `oldtown.md`, `castle.md`, `churches.md`). Next in order of how much a stranger sees
them: the Quay's listed fronts (Nos 4, 12 and 13), Fairfax Place, Duke Street beyond the Butterwalk, Higher Street's houses
beside the Cherub, Smith Street, Foss Street.
