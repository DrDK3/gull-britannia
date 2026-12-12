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

## 2. Bayard's Cove, the row (to do)

What each entry says the house is, in a few words, and what the game draws. All are drawn by the town's rule today except the
two Custom Houses.

| Entry | House | Building | What the entry says it is | To do |
| --- | --- | --- | --- | --- |
| 1297053 | No. 12 | 3266 | Three storeys, timber-framed front slate-hung above the first floor, plastered rubble sides, slate roof, brick stacks | Slate-hang the front above the first floor |
| 1197573 | No. 11 | 3265 | As No. 12, its neighbour | The same |
| 1208147, 1297052 | The Cobbles, Holset House | 3280 (both) | Seventeenth-century houses, plastered timber-framed fronts | One outline for two houses: draw two fronts |
| 1208113 | Port View House | 3292 | Roughcast on a timber-framed front | Roughcast, no shop |
| 1197572 | No. 6 | 3300 | Three storeys and attic, two windows wide, plastered rubble | Attic dormer |
| 1293310 | Morocco House | 3298 | About 1820 to 1830, plaster lined out as ashlar, three storeys, two windows | Lined render, a parapet or eaves cornice |
| 1197571 | The Old Custom House | 3304 | Drawn as itself (`old-custom-house`) | - |
| 1208079 | Custom House | 3306 | Drawn as itself (`custom-house`) | - |
| 1297051 | Sabine House | 3308 | Plastered and slate-hung, hipped slate roof, one window wide | Hipped roof, slate-hung flank |
| 1208052 | No. 1 | 3336 | A small seventeenth-century house, three storeys, tile roof | Tile roof |

## 3. The lower ferry (to do)

| Entry | House | Building | What the entry says it is | To do |
| --- | --- | --- | --- | --- |
| 1197495, 1209713 | The Dartmouth Arms, Agincourt House | 3341 (both) | Drawn as `agincourt-house`: one landmark for two buildings | Give the Dartmouth Arms its own front on Lower Street's corner |
| 1209678, 1297073 | 21 to 24 Lower Street | 3302 | Shops with houses over, roughcast and plaster on rubble with timber framing above | Two pairs of fronts |
| 1292522 | 25 and 25A (Island House) | 3288 | - | Read the entry |
| 1197523 | The Running Tide | 3289 | Three storeys and attic, its east side slate-hung | Slate-hung east side |
| 1208930 | 3 and 5 Ferry Slip | 3290 | A pair, three storeys, plaster lined out as ashlar | Lined render, a pair of doors |
| 1197583, 1292222 | 1 to 3 Sunderland Terrace | 3287 | Sixteenth or seventeenth-century in origin, rubble, the timber-framed upper parts slate-hung and raised at the back | Rubble below, slate-hung above |
| 1197584 | No. 4, Tippers Quay | 3255 | A former warehouse, rubble, two storeys | Rubble warehouse: loading doors, no shop |

## 4. Kingswear (to do)

The Ship Inn (Higher Street, beside the church) has no list entry in the parish's list as fetched, and no source within
reach describes it (Wikipedia's *Kingswear* names no inn; Frith's site refuses automated readers). Its building is `k` 3499,
an outline of 10.3 by 6 m south of Higher Street at the church's north-east corner (base 13.7, eaves 18.5, top 22.2 m), next
to 3497; the long terrace across the street (3494) is not the inn, though from the Square it hides it. The game hangs the
inn's board on 3499's north-west end (`INNS`, `src/render/landmarks67/index.ts`). To do: look at it as drawn from Higher
Street, and give it an inn's front (a painted front, a door on the street, its name on the wall), marked as estimated.

Also to check against their entries: Sarah Roope's Almshouses (1108542, by rule), Kittery Court (1308826, by rule), the
lychgate and the Priory's gateway (not drawn), Church Park Cottages (1146576), the Royal Dart Hotel and the station (drawn as
themselves in earlier passes: `docs/1967/kingswear.md` and its four sequels).

## 5. Dartmouth's centre (to do)

Fifty-four entries fall on a building already drawn as a landmark and 206 on one drawn by rule (`docs/1967/listed-index.md`).
The Butterwalk, the Royal Castle, the churches, the castle, the market and the Guildhall were each checked in earlier passes
(`docs/1967/landmarks.md`, `landmarks2.md`, `oldtown.md`, `castle.md`, `churches.md`). Next in order of how much a stranger sees
them: the Quay's listed fronts (Nos 4, 12 and 13), Fairfax Place, Duke Street beyond the Butterwalk, Higher Street's houses
beside the Cherub, Smith Street, Foss Street.
