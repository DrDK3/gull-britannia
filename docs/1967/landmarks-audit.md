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

## 5. Dartmouth's centre: the Quay, Fairfax Place, Higher Street (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-quay-before-after.jpg`, `listed-fairfax-before-after.jpg`,
`listed-higher-before-after.jpg`.

**What was wrong.** The same fault as round the lower ferry, in the middle of the town: the data has the Quay's west side,
Fairfax Place and Higher Street a storey or a storey and a half high (eaves 5.5 to 9 m over a street at 2.5 to 7.5 m), where
every entry counts three or four storeys. Nos 12 and 13 the Quay, two merchants' houses of 1639 beside the Royal Castle, were
a lean-to and a slate-hung shed. The three timber-framed shops of 1880 at the head of Fairfax Place were one-storey shops
under grey roofs. Tudor House's front on Higher Street was a wall a metre high.

**A correction to the index.** On the west side of Fairfax Place the entries' points fall about 8 m west of the fronts, on
the outlines behind, so `docs/1967/listed-index.md` has Nos 1 to 3 on the wrong buildings. Each house below was matched
again from a plan of the outlines against the entry's own words (which street, which corner, how wide, what it adjoins).
The index's number is not to be trusted where an entry's point is near an outline's edge.

**How.** As sections 2 and 3: one line a house in `src/render/fabric/listed.ts`. New for this batch: a front named by the
way it faces is a shop's front too, with the door on it (the Quay's west side is not a street wall by the road's line);
a line may give a shop its trade (`shop`: the bank) and show its framing above the shop (`timber`: a shop by rule only);
a listed house is never cut into houses by the terrace rule; jetties, cornices and porches join the kit. Heights are
estimates from the entries' storeys at about 2.8 m a storey; no measured height was found.

### The Quay's west side, from Duke Street south

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1292142, 1197514 | No. 13, with 1 Duke Street | 2943 | A merchant's house of about 1639, end on to the Quay with its side to Duke Street: plastered timber framing between stone party walls, each upper floor jettied, a plain tall gable | Eaves 6.0 m: one storey, slate-hung, its roof along the Quay | Three storeys and an attic (eaves 11.2, top 14.8), its gable to the Quay with bargeboards, jetties at both upper floors, cream; the shop it already was, now with its front and door on the Quay |
| 1197587, 1197515 | No. 12, with 3 Duke Street | 2944 | The pair to No. 13, of 1639: three storeys and attics, jettied, two canted bays on the first floor, a plain tall gable to the Quay; 3 Duke Street is the same outline's gabled front on Duke Street | Eaves 5.5 m: a lean-to | Three storeys (eaves 11.1), a gable over each front, the two bays on the Quay and one on Duke Street, jetties, white |
| 1297057 | No. 10 | 2942 | A narrow shop and house of the 1870s, end on to the Quay: painted brick, three storeys and attics, a canted bay through the first and second floors, hipped to the front with a gabled dormer | Eaves 5.9 m | Three storeys (eaves 11.4), the bay through two floors, the dormer, buff |
| 1218051 | No. 9 | 2974 | Painted brick of the 1870s, four storeys to a parapet, a stuccoed canted bay through the first and second floors | Three low storeys | Four storeys (eaves 12.7: see File 3, below), the bay, a cornice |
| 1197586 | No. 8 | 2977 | Painted brick of about 1900, four storeys to a parapet, a broad bay window across the first floor | Three low storeys | Four storeys (eaves 12.7), the broad bay, a cornice |
| 1292174 | No. 5 | 2981 | Red brick with painted dressings, probably late eighteenth-century: three storeys and attics, a band at the second floor, hipped to the Quay with a gabled dormer | Pale paint | Red brick with bands, three storeys (eaves 11.4), the dormer |

The Royal Castle Hotel (No. 11) between them is a landmark of its own (`docs/1967/landmarks2.md`). Nos 6 and 7 (2980, 2978)
are not listed and are drawn by rule.

### The Quay's south side, and Fairfax Place's east side behind it

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1297056 | No. 4 the Quay | 3057 | A merchant's house of 1664 on the corner of Fairfax Place: timber-framed on its two shown sides, jettied, oriels on the gabled front to Fairfax Place, three gabled dormers on the long side to the Quay; three storeys and attics | One storey of shops under a large grey roof | Three storeys (eaves 11.4, top 14.8) with its framing shown over the shops, jetties, the oriel on the gabled front, the three dormers |
| 1292198 | No. 2 the Quay, the bank | 3084 | A bank of 1911: red brick with Portland stone dressings over a rusticated ground floor, three tall storeys and attics, four dormers in a steep roof hipped at each end | One storey of shops by rule | Red brick with quoins and bands, three storeys (eaves 12.2, ridge 15.0), four dormers, a cornice; its front says BANK; a lead flat on its ridge (the game's own: see File 3, below) |
| 1208895 | 29 Fairfax Place, the Stamp Office | 3059 | A merchant's house refronted in 1901 in an Elizabethan manner: framed panels and an oriel on the first floor, slate-hanging above, three storeys and an attic | Paint | Framing shown over the shop, the oriel, jetties, a dormer |
| 1297106 | 28 Fairfax Place | 3060 | A merchant's house of about 1660, end on to the street: a narrow stuccoed front lined as ashlar, one sash to a floor, three storeys and an attic dormer in a hipped roof | Low | Three storeys (eaves 11.7), lined stucco, small panes, the dormer |
| 1208881 | 16 and 17 Fairfax Place | 3048, 3056 | A pair of the mid or late eighteenth century: painted brick fronts of three storeys with a band at the second floor | Low | Three storeys (eaves 11.7), buff, bands, small panes |

### Fairfax Place's west side, from Church Close south

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1297104 | No. 1 | 2995, and 2997 behind | One of three shops built in 1880 in an elaborate timber-framed manner: every floor jettied, three storeys and an attic, the middle of the front carried up into a gable; turns the corner into Church Close; the back part grey limestone with brick dressings | One storey of shops under a hipped grey roof | Three storeys (eaves 11.8, top 14.4), framing over the shop on both streets, jetties, a framed gable over the middle of the front; the back part in rubble |
| 1197520 | No. 2 | 2996 | The middle one of the three, built as a chemist: jettied, gabled, an oriel on the first floor, between stone party walls | The same | The same, with the oriel |
| 1197521 | No. 3 | 2987 | The third, turning the corner into Smith Street: jettied and framed like the others, its middle bay gabled | The same | The same, framed to Smith Street too |
| 1208829 | Fairfax House, Nos 5 and 6 | 2985 | A large stuccoed corner building of the mid nineteenth century in a modest Italianate manner: three storeys and attics, fronts to Fairfax Place and Smith Street | Low | Three storeys (eaves 12.0), stucco with quoins and bands, hipped |
| 1297105 | No. 7 | 2986 | Stucco of the mid nineteenth century: three storeys, four windows wide, a moulded eaves cornice, hipped at each end | Low | Three storeys (eaves 11.6), the cornice |
| 1208855 | No. 9 | 2984 | A seventeenth-century merchant's house end on to the street: a plastered, jettied front one window wide, three storeys, hipped to the front | Low | Three storeys, jetties, cream |
| 1208871 | No. 10, with 2 Hornhill | 2982 | A merchant's house raised to four storeys: plastered, the second floor jettied, hipped to the street, a painted rubble side to Hornhill | Low | Four storeys (eaves 14.0), white, its side to Hornhill a front too |
| 1197522 | Nos 11 and 12 | 2983 | Two shops of about 1864 made one: plastered, three storeys, two sixteen-pane sashes to a floor, a timber eaves cornice, hipped | Low | Three storeys (eaves 11.5), small panes, the cornice |

### Higher Street, Smith Street, Church Close, Lower Street

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1209616 | Tudor House, 5 Higher Street | 2963 (`tudor-house`) | About 1635: a one-bay timber front, jettied, with oriels and a slate-hung attic under a gable | Its eaves (7.6 m) half a metre over Higher Street's pavement: a wall a metre high under a gable | Three storeys and the attic gable on Higher Street (eaves 15.4, top 18.2), its floors counted from the street |
| 1292572 | The Shambles, 1 Higher Street | 2949 (`the-shambles`) | Early or mid seventeenth-century: a jettied shopfront between corbelled side walls, close studding on the second floor | Eaves 2.3 m over the pavement | Three storeys on Higher Street (eaves 15.0, top 17.4) |
| 1197530 | 7 and 9 Higher Street | 2961, 2950 | Two houses over shops, probably late eighteenth-century: roughcast, three storeys and attics, hipped to the street | One storey | Three storeys (eaves 15.8), roughcast, hipped |
| 1197531 | 15 Higher Street | 2953 | Probably early nineteenth-century, next above the Cherub: a plastered front over roughcast rubble, three storeys, a timber eaves cornice | Low | Three storeys (eaves 16.0), the cornice |
| 1197510 | 6 Smith Street | 2926 | A small seventeenth-century house end on to the street: a roughcast front one window wide, three storeys, hipped to the front under pantiles | Low, slate | Three storeys (eaves 15.2), roughcast, a tile roof |
| 1197544 | Rose Cottage, 5 Church Close | 2927 | A small house of the early or mid seventeenth century facing the church: a smooth rendered front, three storeys, a canted bay through the first and second floors | Low | Three storeys, the bay |
| 1293190 | 7 Church Close | 2947 | The house next to it, of the same age: jettied at every floor, its framing shown, canted bays, a full-width gable to the street over a jettied attic | Low, paint | Three storeys (eaves 14.8, top 17.3), framing over the shop, jetties, the bay, its gable to the street |
| 1209670, 1297093 | 1 Lower Street, with 1 Mansion House Street | 3033 | The front and back blocks of a seventeenth-century merchant's house: plastered and lined as ashlar, three storeys and attics, hipped to Lower Street | Low | Three storeys (eaves 11.6), lined stucco, hipped |

Estimated in this section: every height and every colour; the places of bays, dormers and gables along each front; that
No. 4 the Quay showed its framing in 1967 (it was repaired in 1979 to 1983, and how much showed before is not known); that
Tudor House and the Shambles go back at one height to their backs down the hill. Not drawn: Nos 8 and 9 the Quay's ground
floors as shops (their fronts are not on a street by the road's line, and they were not shops by rule: they stay houses);
carved brackets, pargeting and the oriels' glazing patterns; the Seven Stars and the Cherub are drawn as themselves
(`docs/1967/oldtown.md`).

## 6. Kingswear's other old buildings (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-kingswear-before-after.jpg`.

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1108542 | Sarah Roope's Almshouses | 3504 | Five almshouses and a schoolroom of 1840 on the island between the two roads above the church: slate rubble, three storeys to the lower road, slate-hung at its south end, a hipped roof | Cut into four painted houses stepping down the hill, in white and pale green | One building in slate rubble, three storeys from the lower road (eaves 24.6, top 26.2), slate-hung ends, hipped |
| 1146576 | Church Park Cottages | 3820 | Six coastguard cottages of 1866 above Waterhead Creek: stone rubble with dressed quoins, slate-hung ends, a steep slate roof with a gable over each first-floor window, four gabled porches | A plain rubble block standing 2.4 m above the bank at its front | Let down to a few steps above the bank (eaves 19.0, top 22.2); six gables over the first-floor windows, four porches, quoins |
| 1308826 | Kittery Court | 3510 | A stuccoed house on the edge of the river, three storeys, with an older and lower wing to the north | Its ranges already drawn (`KINGSWEAR_HOUSES`), in paint | The same ranges in cream stucco |

Not drawn: the church's lychgate and the Priory's gateway (two small listed structures with no outline in the data);
Ashleigh Flat (one house inside a terrace the rule cuts). The Royal Dart Hotel and the station are drawn as themselves
(`docs/1967/kingswear.md` and its four sequels).

### What the Quay's true heights did to File 3

File 3 was laid out over the town as the data had it, and two of its sight lines ran over houses that were drawn too low.

- **The sergeant's glass.** Sgt Sorokin reads the Boat Float from St Saviour's tower over the roofs of Nos 8 and 9 the
  Quay, sixty metres from him. At four full storeys (eaves 13.9 and 14.0, a stack on each ridge) they hid the middle of
  the float from him by a metre and a half and the feeding gulls beside the Dorothy May altogether: the glass passed
  over nothing, and the file's "in company" play was gone. They are drawn at four storeys of 2.5 m (eaves 12.7, ridge
  13.6, no stack), which gives his line to the float's middle the half metre it had before. A real four-storey house of
  the 1870s is nearer twelve metres to its parapet than ten: this is the game's compromise, and the estimate to change
  first if the tower's own height is ever looked at.
- **The nest.** The nest was on a flat roof above the South Embankment, and the file's first sight was the Boat Float
  from it, over a bank that the data drew as one storey of shops (ridge 9.4). Over the bank at its true three storeys
  and attics (ridge 15.0) that roof cannot see the float from any height under twelve metres, so the bank keeps its
  height and **the nest is on the bank's roof**: on a boxed lead flat 3.4 m by 1.7 m on its ridge (`BANK_FLAT`,
  `src/render/fabric/listed.ts`; `M3.nest`), twenty-five metres from the float's south wall and ten degrees from the
  nearest place the glass stops. A flat on the roof of a bank of 1911 is common enough; that this bank had one is the
  game's own. The bank's one stack stands at the east end of its ridge (`stackFar`) so that the tower is in plain view
  from the nest. The squabbling gulls keep the old roof (`M3.squabble`). The file's first sight from there:
  `docs/screenshots/dec12/file3-first-sight.jpg`.

## 7. Found on the way: every gable and dormer in the town

The kit's gable (`buildExtra`, `src/render/landmarks.ts`: used for every dormer and for the gables of York House, the
South Embankment's yellow and pink houses, the Yacht Club and Tudor House) drew its roof as one closed block that reached
0.4 m out over the gable's face, and the block's end hid the face: a white gable was a triangle of slate inside its
bargeboards, and York House's framed gables had no framing. The roof's end now stops behind the face and the verge is
carried over it as two slabs. And a listed front under its own gable (Holset House, No. 13 the Quay) had the wall
shader's eaves board across the gable's foot as a dark band: such a front now has none (`FLAG.noBoard`).

## 8. Foss Street, Market Street, Charles Street (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-foss-before-after.jpg`, `listed-market-before-after.jpg`,
`listed-charles-before-after.jpg`.

**What was wrong.** Foss Street was a street of one-storey shops under tall roofs: the data has nearly every house there
6.9 m from its base to its top, which is a default and not a measurement, with eaves three to four and a half metres over
the pavement. Every entry in the street counts three storeys. Market Street's inns and town houses were the same, and
Charles Street's pairs of small houses of the 1830s (two storeys and attics) were bungalows.

**The list's map points are offset, and the index with them.** Set against the outlines here, the entries' points lie
about four metres west and two metres north of the houses they belong to (measured on the 54 houses of sections 2 to 6,
which were matched by plan: with the points moved 4 m east and 2 m south, 43 fall inside their own outline; as given,
30). A house in a terrace is five metres wide, so along a street that runs north and south `docs/1967/listed-index.md`
is one house out about half the time. In Foss Street it had the Little Clock House one house north of the corner it
stands on, No. 11 away from the corner of Union Street its entry describes, and Nos 22 and 24 (a pair, three windows
wide between them) both in one outline 5.6 m wide. Each house below was matched by its place in the row, by the corners
and widths its entry gives, and by the moved point: all three agree. Four houses are two outlines in the data (Nos 15, 17 and 19 Foss Street, and No. 4 Market Street), and each outline has a line.

**Heights.** One house in the street has a measured height in the data: No. 19, 7.3 m from the pavement to its eaves and
10.4 m to its ridge, on three storeys. The others are given about that (7.0 to 7.9 m to the eaves by what each entry says:
an attic, a roof "between taller buildings"), not the 2.8 m a storey of the earlier sections. Charles Street's houses are
given 5.0 to 5.2 m to the eaves on two storeys.

### Foss Street's west side, from Victoria Road north

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1218164 | The Little Clock House, with 2 Victoria Road | 2802 | The corner shop of about 1825: plastered timber framing lined as ashlar, three storeys, the first floor jettied over the shop on both streets, hipped | A one-storey roughcast shop (eaves 3.9 m over the street) | Three storeys (eaves 10.2), lined stucco, the jetty on both streets, hipped |
| 1208977 | 1 Foss Street | 2752 | Late eighteenth-century: a plastered front lined as ashlar, three storeys, plain eaves, the roof along the street | One storey (eaves 3 m over the street) | Three storeys (eaves 10.2) |
| 1297108 | 3 Foss Street | 2750 | Eighteenth-century: three storeys and an attic, a timber cornice with a modillion frieze, a gabled dormer | One storey | Three storeys (eaves 10.4), the cornice, the dormer |
| 1025282 | 5 Foss Street | 2751 | Late eighteenth-century: a plastered front, three storeys, its roof between taller neighbours | A storey and a half | Three low storeys (eaves 9.7) |
| 1297109 | 11 Foss Street | 2723 | The corner of Union Street, of the 1820s: plastered fronts to both streets, the shop carried round the corner, a moulded timber cornice, hipped | A one-storey shop with a gable 8.5 m high at one end | Three storeys (eaves 10.1), a front to each street, the cornice, hipped |
| 1209003 | 13 Foss Street | 2726 | About 1800, one window wide: a plastered front over a shop, three storeys, a modillion cornice | A storey and a half, slate-hung sides | Three storeys (eaves 10.3), the cornice |
| 1197527 | 15 Foss Street | 2728, 2734 | Early nineteenth-century: a plastered front of sixteen-pane sashes, three storeys and an attic, the gable end and the back slate-hung | Two shops a storey and a half high | Three storeys (eaves 10.6), small panes, slate-hung behind |
| 1209015 | 17 Foss Street | 2700, 2699 | About 1800: a timber-framed front hung with slate over the shop, twelve-pane sashes, slate-hung behind; its roof between taller buildings | A storey and a half, painted | Three low storeys (eaves 9.7), slate-hung over a plastered shop floor |
| 1197528 | 19 Foss Street | 2697, 2668 | The corner on Broadstone, about 1800: plastered timber framing lined as ashlar, three storeys with a band at each floor, a front to each street, hipped towards Broadstone | Its true height (the data has it), roughcast | The same height, lined stucco with bands, a front to each street, hipped |

### Foss Street's east side

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1355046 | 6 Foss Street | 2827 | Probably eighteenth-century, the back rebuilt after the bombing: a plastered timber-framed front over a wide shop, three storeys, plain eaves | A storey and a half, gabled to the street | Three storeys (eaves 10.1), the roof along the street |
| 1197526 | 8 Foss Street | 2800 | Of the 1830s: three storeys and an attic, a bowed oriel on the first floor over the fascia, a modillion cornice, a gabled dormer | A storey and a half | Three storeys (eaves 10.4), the oriel (drawn canted), the cornice, the dormer |
| 1208994 | 10 Foss Street | 2799 | Dated 1839, once a hotel, on the corner of Flavel Street: plastered fronts, three storeys, a shop and a carriage way | A storey and a half | Three storeys (eaves 10.1), lined stucco, hipped |
| 1209498 | 20 Foss Street | 2722 | A seventeenth-century house behind a late nineteenth-century front: plastered, three storeys, a canted oriel over the shop, hipped | One storey, roughcast | Three storeys (eaves 10.4), the oriel, hipped |
| 1297070, 1209507 | 22 and 24 Foss Street | 2725, 2727 | A pair of the mid nineteenth century, a game dealer's and a baker's by their fronts: plastered timber framing between rubble side walls, three storeys, one roof hipped at each end | A storey and a half; No. 22 brick | Three storeys (eaves 10.3), lined stucco; one roof with a gable at each end (a hip over two outlines cannot be drawn) |

### Market Street's east side, Charles Street, Browns Hill

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1197498 | The Market House Inn, 1 Market Street | 2719 | Mid nineteenth-century: stucco on rubble, a square three-storey block, a timber box cornice and a parapet before low hipped roofs | Two storeys under a tall gabled roof | Three storeys (eaves 9.6), a low hipped roof, the cornice; its board (MARKET INN) between the upper windows |
| 1297095 | 3 Market Street | 2698 | A shop and house: a plastered front, three storeys and attics, deep eaves, a gabled dormer | One storey | Three storeys (eaves 10.1), the dormer |
| 1197499 | 4 Market Street | 2695, 2701 | A small elegant block on the corner of Union Street: stucco lined as ashlar, bowed between pilaster strips, three storeys, tall first-floor sashes, very deep eaves, hipped | Two cottages a storey and a half high | Three storeys (eaves 10.3), lined stucco, hipped (the bow, the pilasters and the little balconies are not drawn) |
| 1197500 | The Royal Union Inn, 5 Market Street | 2694 | About 1830: a ground floor fronted in pale and dark green glazed tile late in the nineteenth century, slate-hung above, hipped | One storey, gabled | Three storeys (eaves 10.1), pale green below and slate-hung above, hipped; its board between the upper windows |
| 1292484 | 6 Market Street | 2671 | A town house: a plastered ground floor and slate-hanging above, three storeys and an attic, French windows on a cast-iron balcony, deep eaves, a gabled dormer | A storey and a half, stucco | Three storeys (eaves 10.4), slate-hung above, the balcony, the dormer |
| 1297096 | 7 Market Street | 2672 | Its pair: roughcast over a plastered ground floor, the same balcony | A storey and a half | Three storeys (eaves 10.4), roughcast, the balcony |
| 1293211 | 1 and 2 Charles Street | 2589 | A pair of small houses of the 1830s: plastered rubble lined as ashlar, two storeys and an attic, two gabled dormers | One storey (eaves under 3 m over the street) | Two storeys (eaves 6.5), the two dormers |
| 1197543 | 3 and 4 Charles Street | 2585 | The next pair: lined plaster, two storeys and attics, pilasters with moulded strings, a gabled dormer to No. 3 | One storey | Two storeys (eaves 6.7), the dormer |
| 1208304 | 5 Charles Street | 2567 | One window wide: plastered rubble that has lost its stucco detail, two storeys and attics, a gabled dormer | A storey and a half, slate-hung | Two storeys (eaves 6.9), plastered, the dormer |
| 1297076 | 6 Charles Street | 2563 | Two small houses made one: plastered rubble, two storeys, a plain two-window front | One storey | Two storeys (eaves 6.9) |
| 1197537 | Grants Cottage, 6 Browns Hill | 2665 | Early eighteenth-century, done up in 1886: rubble with a stucco front lined as ashlar, three storeys, three windows, deep eaves, gabled | Two storeys, rubble | Three storeys (eaves 10.7), a stucco front to the hill |

Estimated in this section: every colour; every height but No. 19's; the places of oriels and dormers along each front;
that No. 6 Foss Street is the whole of outline 2827. Not drawn: shopfronts on Nos 3, 5 and 22 Foss Street and on No. 4
Market Street's front (the data has no name for those outlines, so the rule makes them houses, and a line makes no
shop); Nos 7 and 9 Foss Street and the houses between the listed ones (no entry: they stay as the data has them, a
storey and a half); the bow of No. 4 Market Street and of No. 8's oriel; carved brackets, tiled stallboards, lamps;
the brewery's panel on the Royal Union Inn (no trade names). Broadstone House (1197535) and the Sail Loft (1197529) are
one flat outline in the data (2747) and are not drawn apart: the index has Broadstone House on 2735, the next house up
the street, which is wrong.

## 9. Anzac Street, Smith Street, Collaford Lane, Higher Street, Above Town, Newcomen Road, Southtown (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-centre2-before-after.jpg`, `listed-newcomen-before-after.jpg`,
`listed-southtown-before-after.jpg`.

**What was wrong.** The same as Foss Street's: round St Saviour's the data's default height had the old houses a storey
or a storey and a half high (Victoria Road's corner had eaves 3 m over the pavement), where every entry counts three
storeys. On the hill the data is better, since a house built into a slope has a measured height more often, and
Newcomen Road and Southtown were mostly right in height and wrong in everything else: roughcast, painted or bare rubble
fronts where the entries have stucco lined as ashlar, no bay windows, no cornices, gables where the entries have hips.

**Matching.** By the rule of section 8: each entry's point moved 4 m east and 2 m south, then the house's place in its
row and the entry's words. Where that differs from the index: Nos 1 and 3 Victoria Road are outlines 2792 and 2804 (the
index has that pair and No. 2 Anzac Street all on 2804); No. 2 Anzac Street is 2793; Nos 1, 3 (the workshop) and 5 Anzac
Street are 2821, 2838 and 2841, each one outline along the street from the index's; Nos 14 and 16 Smith Street are 2858
and 2849, one outline east of the index's, each of them two houses back to back between Smith Street and Church Close; Cherub Cottage is 2920; No. 12 Higher Street is
2923 and Cairn House 2910 behind it; on Newcomen Road Nos 21, 22, 26 and 27 are 3385, 3383, 3384 and 3386 (the index
has two of them on 3390, which is a house in the court behind); the Old Chapel is 3413; Fairholme is 3314.

**A line with its own storeys leaves its row.** A house given `storeys` or a `datum` takes its own floor lines, and the
rule that lines a row's windows up along a street (`src/render/fabric/rows.ts`) no longer reaches it. So its floors are
set by hand to meet its neighbours' (Nos 14 and 16 Smith Street, Nos 10 and 12 to 14 Above Town, Fairholme, No. 25
Southtown), and where the data's heights were already right the line gives no storeys at all and keeps the rule's
lines (Whiteknights and No. 17 Southtown). `tests/fabric/facadeAudit.test.ts` counts the pairs of neighbours out of
line: 24 on streets (its cap is 25) and 208 in all (under 210).

**Found on the way: a bay through no floors.** `bay` takes the floor it starts on and the floor it stops under, so a
first-floor oriel is `1, 2` and a bay through the first and second floors `1, 3`. Written `1, 1` it drew nothing, and
said nothing: fourteen bays of this section were so written, and so were the oriels of Nos 8 and 20 Foss Street in
section 8, which that section's table already called drawn. All are drawn now (seen in the close pictures of this
section), and `bay` refuses an empty range.

### Victoria Road's corner and Anzac Street

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1297059 | 1 and 3 Victoria Road | 2792, 2804 | A pair of shops with houses over, about 1825: a timber-framed front hung with slate between plastered side walls, three storeys and attics, roofs hipped to the front | Two one-storey shops (eaves 3 m over the street) | Three storeys (eaves 10.2), slate-hung over the shops, hipped, a dormer each; No. 1's side to Anzac Street plastered |
| 1207986 | 2 Anzac Street | 2793 | An eighteenth-century house: plastered rubble lined as ashlar, three storeys, two windows, a moulded eaves cornice, hipped | A one-storey shop | Three storeys (eaves 10.5), lined stucco, the cornice, hipped |
| 1279474 | 1 Anzac Street | 2821 | Once a shop with a house over: roughcast over the shop, a slate-hung canted bay through the first and second floors, a modillion cornice | A storey and a half, painted | Three storeys (eaves 10.2), roughcast, the bay, the cornice |
| 1197569 | William Henley's workshop, 3 Anzac Street | 2838 | A small late nineteenth-century workshop of painted rubble, two storeys, its roof between taller neighbours | A storey and a half | Two storeys (eaves 7.6), painted, low between its neighbours |
| 1208039 | 5 Anzac Street | 2841 | Seventeenth-century, a shop with a house over: plastered timber framing, three storeys, one window wide, the upper floor jettied | A storey and a half | Three storeys (eaves 10.3), stucco, the top floor jettied |
| 1297050 | 7 and 9 Anzac Street | 2839, 2843 | A pair of shops with houses over, probably eighteenth-century: plastered timber framing, three storeys, small-paned sashes to No. 7 | A storey and a half each | Three storeys (eaves 10.5 and 10.8, stepping up the street), stucco; No. 7 small-paned |

### Smith Street, Church Close and Collaford Lane

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1292314 | 7 Smith Street | 2906 | A shop and house rebuilt about 1800 against an ancient side wall: plaster lined as ashlar with rusticated quoins, three storeys, hipped; the east end roughcast | One storey (eaves 3.9 m over the street), roughcast | Three storeys (eaves 17.5), lined stucco with quoins, roughcast sides, hipped |
| 1292318 | 9 Smith Street | 2852 | About 1800: a plastered front lined as ashlar, three storeys, two twelve-pane sashes a floor, a drip course at the first floor | One storey, brick | Three storeys (eaves 18.8), lined stucco, small panes, the band |
| 1210147 | 11 Smith Street | 2835 | Earlier nineteenth-century: a roughcast front over timber framing, two storeys, one twelve-pane sash over a shop, hipped | Two storeys, painted | The same height, roughcast, small panes |
| 1197511 | 14 Smith Street | 2858 | Two small houses back to back made one, of the seventeenth century by their look: plastered timber framing, three storeys to Smith Street and four to Church Close below, jettied | A storey and a half to Smith Street | Four storeys from Church Close (eaves 19.2), three on Smith Street, stucco, small panes, the upper floors jettied to Smith Street |
| 1210155 | 16 Smith Street | 2849 | Its neighbour, the same: three storeys to Smith Street, four behind, the gable end hung with slate | A storey and a half, slate-hung all over | Four storeys from Church Close (eaves 19.9), stucco fronts, slate-hung sides |
| 1197545 | Town Cottage, 9 Church Close | 2837 | A small house of about 1800: painted rubble, two storeys and an attic, three windows, an attic window under a little pediment, hipped at both ends | Two storeys, bare rubble, gabled | Painted, small panes, hipped, the attic window as a dormer over the door |
| 1197551 | Collaford House, 3 Collaford Lane | 2794 | A merchant's house leased in 1548 and remade in the seventeenth century: thick rubble side walls, a plastered timber front one window wide, two storeys over a basement that opens on the falling lane, the first floor jettied | A blind block with no front (the lane is no street in the data), a storey and a half | A front to the lane: three floors from its low end (eaves 14.6), stucco, the top floor jettied with a window bay, a gable to the lane with bargeboards |
| 1208590 | Charity House, 2 Collaford Lane | 2795 | Its neighbour, mid seventeenth-century: rubble side walls, a timber-framed front, three storeys over a cellar, jettied at the first floor, framing exposed below | The same blind block | A front to the lane: three storeys (eaves 17.2), stucco, the first floor jettied with an oak bay, a gable with oak bargeboards |

### Higher Street at Hornhill, and Above Town

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1292539 | Cherub Cottage, 10 Higher Street | 2920 | Eighteenth-century or a little later: stucco lined as ashlar, two storeys and an attic, three windows, a bow each side of the door, hipped | Two storeys, gabled | Two storeys (eaves 12.8), lined stucco, small panes, hipped |
| 1297071 | 12 Higher Street | 2923 | A house over a shop, of 1904 against a much older side wall: slate-hung timber framing over a stucco shop on the corner, three storeys, a gable to the street with plain bargeboards | Two storeys, bare rubble | Three storeys (eaves 15.1), slate-hung over the shop on both streets, the gable and its bargeboards |
| 1297072 | Cairn House, 3 Hornhill | 2910 | A house of 1632 rebuilt and raised a storey in 1904: stucco lined as ashlar, the top storey slate-hung, three storeys | A blind block (Hornhill's steps are no street in the data) | Fronts to the steps and to Higher Street: three storeys (eaves 16.0), slate-hung over stucco, hipped |
| 1197567 | 10 Above Town | 2717 | About 1800: rubble painted on the front, three storeys, three windows, the top floor's a little shorter | Two storeys and a half (eaves 6.4 m over the street) | Three storeys (eaves 35.8), painted |
| 1297089 | 12 and 14 Above Town | 2715 | A pair, probably of about 1800: plastered, No. 14's front lined as ashlar, three storeys | Two storeys | Three storeys (eaves 35.8, level with No. 10), lined stucco, small panes, a cornice, hipped |
| 1297088 | 5 Above Town | 2773 | Earlier nineteenth-century: plastered rubble, two storeys over a half basement in front and three behind, twelve-pane sashes | A storey and a half on the street | Two storeys on the street (eaves 33.4), lined stucco, small panes, hipped |

### Newcomen Road

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1297075 | The Old Chapel, Chapel Lane | 3413 | A Baptist chapel of 1824, enlarged in 1878: limestone rubble with a stucco front, tall round-headed windows, a hipped roof | A one-storey shed with a gable (eaves 2.7 m over its base) | Two tall storeys (eaves 20.8), rubble, hipped |
| 1297097 | 20 Newcomen Road (the priest's house) | 3392 | Of 1868 to 1869 in the shell of almshouses of about 1630: coursed limestone rubble, a three-storey gable end to the road | Painted, a storey and a half at the road | Rubble, three storeys at the road (eaves 17.4), the gable to the road |
| 1209857 | 21 Newcomen Road | 3385 | Earlier eighteenth-century, end on to the road: a plastered timber front lined as ashlar, three storeys, two windows, a square flat-roofed bay on the first floor, hipped | A storey and a half (eaves 3.9 m over the road), painted | Three storeys (eaves 17.4), lined stucco, small panes, a bay on the first floor, hipped |
| 1197502 | 22 Newcomen Road | 3383 | Probably of 1792, the date on its conduit: plastered, three storeys and attics, the ground floor channelled | Its true height, bare rubble | The same height, stucco with a channelled ground floor, hipped, a dormer |
| 1209867 | 26 Newcomen Road | 3384 | A shop with rooms over, earlier nineteenth-century: a roughcast two-window front, three storeys | Its true height, painted | The same height, roughcast, hipped, a cornice |
| 1197503 | Harbour View, 27 Newcomen Road | 3386 | A merchant's house of about 1640 refronted in the nineteenth century: plaster lined as ashlar, three storeys, a canted bay on the first floor, modillion cornices, hipped | Its true height, painted | Lined stucco, the bay, the cornice, hipped |
| 1209915 | 32 Newcomen Road | 3366 | Earlier nineteenth-century: a timber front, rusticated stucco below and slate-hanging above, three storeys and attics, a canted bay through the first and second floors, the open side wall pebble-dashed, hipped | Its true height, painted, gabled | Slate-hung over a channelled ground floor, the bay through two floors, roughcast sides, the cornice, hipped |
| 1197504 | 35 and 36 Newcomen Road | 3355, 3356 | A pair of the mid nineteenth century: a plastered three-window front, three storeys and attics, a canted bay each on the first floor, deep eaves, hipped; the north side slate-hung | Two storeys, one stucco and one bare rubble | Three storeys (eaves 20.5), lined stucco, small panes, a bay each; No. 35's side slate-hung |
| 1292387 | 37 Newcomen Road | 3346 | Probably eighteenth-century: stucco lined as ashlar, three storeys, three windows, bands at the floors, a canted bay at each end of the first floor, a modillion cornice, gabled | Two storeys and a half, roughcast | Three storeys (eaves 21.0), lined stucco with bands, the two bays, the cornice |

### Southtown

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1197578 | Fairholme, 6 Southtown | 3314 | Probably mid nineteenth-century: stucco below and slate-hung timber framing above, three storeys, two flat-roofed canted bays through the first and second floors | Two storeys (eaves 5 m over the road), roughcast | Three storeys (eaves 24.7), slate-hung over stucco, the two bays, a cornice |
| 1197579 | The Manor House, 14 Southtown | 3318 | A large late eighteenth-century house: stucco lined as ashlar, three storeys and attics, five windows, a band at the first floor, two large canted bays on the first floor, a modillion cornice | Four storeys by its height (eaves 11.2 m over the road), painted | Three tall storeys (eaves 29.2), lined stucco with bands, the two bays, the cornice |
| 1217885 | Whiteknights, 16 Southtown | 3324 | Probably late eighteenth-century: stucco lined as ashlar, three storeys, three windows | Its true height, painted | Lined stucco, small panes, a cornice |
| 1197580 | 17 Southtown | 3323 | About 1800: lined stucco, three storeys and attics, three twelve-pane sashes a floor | Its true height, painted | Lined stucco, small panes, a cornice |
| 1197581 | 20 and 21 Southtown | 3273, 3275 | A pair of small houses of about 1820: lined stucco, three storeys, five bays between them | Two storeys and a half, one roughcast, one painted | Three storeys (eaves 29.8), lined stucco with bands, small panes |
| 1292235 | 22 Southtown | 3276 | Late eighteenth-century: plaster lined as ashlar, three storeys, three windows, slate-hanging behind | Two storeys and a half, slate-hung over paint | Three storeys (eaves 29.9), lined stucco, slate-hung behind, a cornice |
| 1197582 | 23 Southtown | 3268 | About 1800: lined stucco, canted bays through the first and second floors, a cornice at the ground floor's head and a modillion cornice at the eaves | Two storeys and a half, bare rubble | Three storeys (eaves 30.8), lined stucco with a band, the two bays, the cornice |
| 1292240 | 24 Southtown | 3246 | About 1800: a roughcast front, slate-hung to the south end, three storeys, two large bow windows on the first floor, a modillion cornice, hipped | Its true height, painted | Roughcast, small panes, slate-hung sides, two bays on the first floor, the cornice |
| 1292204 | 25 Southtown | 3247 | About 1800: plaster lined as ashlar, three storeys, three bays, two large bow windows on the first floor, a modillion cornice, hipped | Two storeys and a half, gabled | Three storeys (eaves 35.3, level with No. 24), lined stucco, the two bays, the cornice, hipped |

Estimated in this section: every colour; every height not marked as the data's own (round St Saviour's the eaves are
three to five metres over the data's); the places of bays and dormers along each front. Collaford House is drawn with
three floors from the lane's low end, which is its basement and two storeys. Not drawn: bow windows as bows (Cherub
Cottage's two are left out, Southtown's are drawn canted); Charity House's exposed framing; the Old Chapel's round-headed
windows and its east side (it stands against the next outline there); doorcases, hoods, fanlights, railings, the
conduits at Nos 22 Newcomen Road and Fairholme; Cairn House's slate is drawn from the first floor up, not on the top
storey alone. Shops stay as the rule has them, since a line makes no shop: Nos 7, 9 and 11 Smith Street, Nos 26 and 27
Newcomen Road and No. 1 Anzac Street have none, and the workshop at No. 3 keeps the shop its name gave it. No. 20
Newcomen Road is one long range into the hill, not the priest's house and its link to the church apart. The houses
between the listed ones have no entry and stay as the data has them. The Old Manse (Nos 49 and 50 Newcomen Road with
36 and 37 Lower Street) is four outlines on two streets and is not yet matched.

## 10. Victoria Road, Clarence Street, Ridge Hill, Coombe Road, Clarence Hill and Browns Hill (done, 12 December)

Before and after: `docs/screenshots/dec12/listed-victoria-before-after.jpg`, `listed-clarence-before-after.jpg`,
`listed-north-before-after.jpg`.

**What was wrong.** Victoria Road was laid out about 1830 over the mill pool, and its south side is a street of
three-storey houses of 1830 to 1860; the data had them three to four and a half metres to the eaves, so the street was
a row of cottages with shop windows. Clarence Street's north end was the same (a three-storey Georgian row at four and
a half metres), and Nos 41 and 43, which stand between Clarence Street and Undercliff a floor and a half below it, had
their eaves at Clarence Street's pavement: from the street the house was a roof lying on the ground. Coombe Road's
three villas of about 1850 were one storey high, and Summerland on Browns Hill was 2.9 m to the eaves on three storeys
and attics.

**Matching.** By the rule of section 8. Where it differs from the index: No. 15 Victoria Road is 2674 (the corner of
Lake Street, where its entry has the old house door) and No. 17 is 2633, each one outline east of the index's; Nos 25
and 27 are 2611 (a pair three windows wide in 7 m; the index's 2590 is the hotel that the entry says took over No. 27's
shop); No. 35 is 2549, the corner with three windows to its return (the index's 2546 is the house round the corner);
Nos 37 and 39 are 2533 and 2517. On Clarence Street Nos 32 and 30 are 3001 and 3028 (fronts of 6.8 and 9.0 m: three
windows and four, the smaller the higher number, as the entry has them; the index's 3006 is the L-shaped house next up
the street); Southfleet House is 3087, the end of its row with the bare end wall of its entry (the index has 3021, the
next house in); the Captains House is 3093, end on to the street and 5.7 m wide, and No. 16 is 3136 beside it, three
windows wide (the index has both on 3090, a building in the yard behind). Nos 41 and 43 Clarence Street are two
outlines, 2896 on the street and 2891 on Undercliff, which is the entry's No. 5 Undercliff.

**Heights.** Victoria Road's south side has one house the data has measured (No. 35: 6.6 m to the eaves, 10.4 m to the
ridge). The row is drawn 7.8 m to the eaves on three storeys from one datum, end to end, so that its floors run
through: at 7.2 m its floors were out of line with the unlisted houses round its two corners, which keep the rule's
2.8 m storeys. Clarence Street's row is drawn 7.6 m. The facade audit is at 24 pairs out of line on streets and 207 in
all (it was 24 and 208).

### Victoria Road

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1218200 | 15 Victoria Road | 2674 | A shop with a house over, about 1830, on Lake Street's corner: a plastered timber front two windows wide, a low parapet, hipped to the corner (the entry counts two storeys and describes a second floor) | A storey and a half over the shop | Three storeys (eaves 9.3), stucco, small panes, hipped |
| 1197590 | 17 Victoria Road | 2633 | Its pair: a roughcast timber front two windows wide over a shop, three storeys, gabled to the west | A storey and a bit, painted | Three storeys, roughcast, rubble sides (no shop: the rule makes none) |
| 1218211 | The Windjammer (the Commercial Hotel), 23 Victoria Road | 2608 | A public house of about 1830: a plastered front three windows wide with rusticated quoins, three storeys, deep eaves, a roof taller than its neighbours with two slate-hung dormers | One storey under a tall roof | Three storeys, lined stucco with quoins, the eaves cornice, two slate-hung dormers, the tallest roof of its row |
| 1297060 | 25 and 27 Victoria Road | 2611 | A pair of narrow houses with shops put in: a plastered timber front lined as ashlar, three windows wide between the two, three storeys and attics, a low parapet | A one-storey shop | Three storeys over the shop, lined stucco, rubble sides |
| 1292086 | 35 Victoria Road | 2549 | Mid nineteenth-century, on a corner: a plastered front three windows wide, three storeys, hipped to the corner, three windows to the return | Its measured height, painted, gabled | Three storeys (eaves 9.3, 1.2 m over the measurement), stucco, small panes, hipped |
| 1197591 | 37 and 39 Victoria Road | 2533, 2517 | A pair, each the mirror of the other: a roughcast front three windows wide between them, three storeys and attics, shops put in | A storey and a half each, one a shop | Three storeys, roughcast; No. 37 keeps its shop, No. 39 has none |
| 1218252 | 41 Victoria Road | 2521 | Mid nineteenth-century: roughcast, three windows wide, strings and bands at each floor, three storeys and attics behind a parapet, hipped | A storey and a half, painted, gabled | Three storeys, roughcast with the bands, hipped |
| 1218186 | 12 Victoria Road | 2539 | A house of about 1830 (the Municipal Offices when listed): a plastered front three windows wide between end pilasters, two storeys, hipped at both ends, the west end slate-hung | One storey (eaves 3.2 m over the street) | Two tall storeys (eaves 7.2), stucco, small panes, the west end slate-hung |
| 1197589 | The club, 8 Victoria Road | 2598 | Two or three houses of about 1830 made one: lined stucco between end pilasters, two storeys, small-paned sashes under hoodmoulds, a moulded cornice and parapet round to Charles Street | One storey (eaves 3 m) | Two tall storeys (eaves 7.2), lined stucco, the cornice on both streets, hipped |

### Clarence Street

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1293077 | Southernhay, 48 Clarence Street | 2870 | About 1800: plastered rubble, the front lined as ashlar, three windows wide, three storeys and attic, two dormers | The right height, bare rubble | Lined stucco, small panes, two dormers |
| 1293072 | Colbourne House, 40 Clarence Street | 2889 | Later eighteenth-century: bare red brick, two windows wide, bands at each floor, three storeys, a gabled dormer | The right height, stucco | Red brick with the bands, small panes, the dormer |
| 1197550 | 41 and 43 Clarence Street with 5 Undercliff | 2896, 2891 | Early nineteenth-century: plastered rubble, two windows wide, three storeys and attic to Clarence Street with iron balconies at the first floor and a bracketed cornice, five storeys behind, hipped | Eaves at Clarence Street's pavement; one storey to Undercliff | Three storeys to Clarence Street (eaves 16.5), five to Undercliff, stucco, the balcony and cornice, a hipped roof on each half |
| 1297080 | 30 and 32 Clarence Street | 3028, 3001 | A pair of the earlier eighteenth century: plastered rubble lined as ashlar, seven windows between them (four and three), three storeys and attics, gable-ended | A storey and a half; one painted, one brick | Three storeys (eaves 14.5), lined stucco, small panes |
| 1208563 | Southfleet House, 24 Clarence Street | 3087 | About 1800: rubble with brick dressings, its stucco front since removed, three windows wide, three storeys, a bare end wall | A storey and a half, bare rubble | Three storeys (eaves 13.4), a stucco front (as it would have been in 1967), rubble sides |
| 1197549 | The Captains House, 18 Clarence Street | 3093 | The 1730s, end on to the street: a painted brick front three windows wide with bands, rubble sides, one slate-hung above, three storeys, hipped, a gabled dormer | A storey and a half, bare rubble | Three storeys (eaves 13.2), painted with the bands, hipped, the dormer, the south side slate-hung above |
| 1208548 | 16 Clarence Street | 3136 | Earlier nineteenth-century: plaster lined as ashlar with rusticated quoins, three windows wide, three storeys, gable-ended, the north end bare rubble | A storey and a half, roughcast | Three storeys (eaves 12.9), lined stucco with quoins, rubble sides |

### Ridge Hill and Coombe Road

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1197507 | The Old Bakery, 2 Clarence Street | 3134 | Earlier eighteenth-century, a shop and bakehouse below from the nineteenth: a plastered front two windows wide, three storeys, deep bracketed eaves, hipped to the street, bare rubble to the north | The right height, painted, gabled | Stucco front, rubble sides, the eaves cornice, hipped |
| 1210024 | The Ship in Dock Inn, 1 and 1A Ridge Hill | 3139 | Rebuilt in 1871 on a house of 1656: plastered rubble lined as ashlar, four windows wide, three storeys, gabled up the hill and hipped round the corner in a curve | Two storeys, no front (no street under a wall) | Three storeys (eaves 13.3), stucco fronts to Ridge Hill and round the corner, hipped |
| 1297101 | Newcomen Cottage, 4 Ridge Hill | 2939 | Built in 1866 in the manner of the seventeenth-century merchants' houses, with old oriels and framing reused: sandstone and rubble below, framing and slate-hanging above, two storeys and attics, slate-hung gables | A plain painted block, hipped | Slate-hung above a plastered ground floor on its east and south fronts, a slate-hung gable and an oak oriel on each, rubble elsewhere |
| 1208684, 1197553, 1208691 | Dartbank, 23 Coombe Road and Primrose House | 3014, 3015, 3152 | Three villas of about 1850 in a row: stucco lined as ashlar with rusticated quoins, two storeys, two windows wide over a verandah (six bays, five, six), hipped | One storey each (eaves 3 to 4 m), painted or bare rubble | Two tall storeys (eaves 12.8, 12.8, 12.2), stucco with quoins, each with its verandah, hipped |

### Clarence Hill and Browns Hill

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1197548 | 34 Clarence Hill | 2472 | Later eighteenth-century, one room deep: a rendered front three windows wide with rusticated quoins, three storeys, hipped, the east end slate-hung above | Two storeys, painted, gabled | Three storeys (eaves 32.5), stucco with quoins, slate-hung ends, hipped |
| 1197538 | Summerland, 17 Browns Hill | 2518 | About 1830: plastered rubble three windows wide, three storeys and attic, a canted bay through two floors, an iron balcony across the first floor, two dormers, hipped | One storey (eaves 2.9 m) | Three storeys (eaves 25.9), stucco, the bay, the balcony, two dormers, hipped |
| 1197541 | Mount Flagon House, 28 Browns Hill | 2562 | About 1800: plastered rubble lined as ashlar, three storeys, two bow windows on the first floor, hipped | Two and a half storeys, painted, slate-hung ends | Three storeys (eaves 24.2), stucco, two bays on the first floor (canted), hipped |

**Estimates, and what is not drawn.** Every eaves, datum and colour; the storey heights (7.8 m on Victoria Road, 7.6 m
on Clarence Street, 3 m a storey for the villas). No. 15 Victoria Road is drawn three storeys against its entry's count
of two, because the entry goes on to describe its second floor and its pair has three. Southfleet House is drawn with
the stucco its entry says has been removed, on the guess that it was stripped after 1967. Newcomen Cottage is an
impression: two gables and two oriels where the entry describes two main fronts of salvaged work, and its timber
first floor is drawn slate-hung with the gables. The Ship in Dock's gable up the hill is not drawn (a hipped roof takes
its curved corner), nor its date plaque. Verandahs are drawing only, like the balconies: a gull passes through them.
Shops stay as the rule has them: Nos 17 and 39 Victoria Road and the Old Bakery have none. The club's name is not
drawn (rule 3). Not drawn: pilasters, hoodmoulds, doorcases, fanlights, parapets as parapets, the flat-roofed dormers
of Nos 41 and 43 Clarence Street.

**Left to the rule, because one outline in the data is several houses.** A line is never cut into houses by the terrace
rule, so a line on one of these would undo its houses: Nos 3 to 13 Ridge Hill (3020), Nos 13 to 21 Coombe Road and
Coombe Villa (2881), Nos 27 to 33 Clarence Hill with No. 30 Browns Hill (2515), Alma and Alma Cottage (2482), Bay Tree
Cottage (2550), Newport Street and Bells Court (2584), the Floating Bridge Inn (3177), No. 16 Clarence Hill (the front
of 2645, whose entry is otherwise delisted). They need the table to take a house of a terrace, which is a piece of
work of its own.

## 11. Victoria Road's west end and Ford, the Old Manse, the warehouses, Warfleet and Weeke Hill (done, 13 December)

Before and after: `docs/screenshots/dec12/listed-ford-before-after.jpg`, `listed-manse-before-after.jpg`,
`listed-warfleet-before-after.jpg`.

**What was wrong.** West of the Market the data's default height had flattened every house on a slope: Nos 1 to 4 Ford
were 2.4 m to the eaves, Ford House 3.2 m over its road, Nos 91 and 93 Victoria Road had their eaves at the ground
behind them. The Old Manse, which stands two storeys to Newcomen Road and four to Lower Street beside the lower ferry's
approach, was four outlines each a storey high. At Warfleet the old brewery, Warfleet House and Gunfield were
flat-topped blocks, and Gunfield's floor was at the road behind it, so its garden front was a wall with one row of
windows at the top.

**Matching.** By the rule of section 8. The terrace of ten on Victoria Road (Nos 63 to 81) is ten outlines, one a
house, from 2356 at the east end to 2303 at the west: the index has the eight between on one of them (2330). The
outline east of No. 63 (2366) and the short one west of No. 81 (2301) are not of the terrace. The Old Manse is four
outlines, two on each street (2990 and 2989 above, 3034 and 3035 below); the index has it on 2990 alone. Not matched:
Cherub Cottage, which the index has on 2908, is 2920 and already had its line; Nos 31 and 33 Crowthers Hill fall on
2627, an outline 3.7 m by 2.8 m, which is not a pair of houses, and stay with the rule.

**Heights.** The terrace stands back from Victoria Road behind its gardens with Lake Street behind it, so the road's
line puts a street under its back walls and none under its fronts: each front is named, and the row is drawn from one
datum (3.5 m) with storeys of 2.8 m, two on the eight houses and three on the end ones, which keeps the unlisted house
at its east end in line with it. The Old Manse is drawn 14.3 m to the eaves on all four outlines: 2.7 m storeys on Lower
Street, where its floors meet the next shop's, and two tall storeys above Newcomen Road. Gunfield's road is 3 m above
its garden: its floor is put at the garden's level and its eaves a storey above the road. The facade audit is at 24
pairs out of line on streets and 203 in all (it was 24 and 207).

### Victoria Road's west end and Ford

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1292066, 1218271 | 63 and 81 Victoria Road | 2356, 2303 | The two ends of a terrace of ten of the middle of the nineteenth century: plastered rubble two windows wide with a band at the first floor, three storeys, hipped, taller than the houses between | No. 63 cut into three stepped pieces by the terrace rule; No. 81 the height of its neighbours | Three storeys (eaves 11.9), lined stucco with the band, hipped, a floor over the row |
| 1197592 | 65 to 79 Victoria Road | 2353, 2342, 2339, 2334, 2332, 2330, 2309, 2307 | Eight houses between them: plastered fronts with the band, a round-headed door and two windows each, two storeys and attics, a continuous mansard with two gabled dormers to a house | Two storeys and a strip of blank wall, painted or roughcast by the rule, no dormers | Two storeys (eaves 9.1) in four colours of stucco, the band, two dormers each under one long roof |
| 1197636 | 91 and 93 Victoria Road | 2191 | About 1840, terraced into the slope: plaster lined as ashlar, three windows to the road and to each side, two storeys over a cellar at the upper end and three at the lower, a curved bay upstairs, deep eaves, hipped | A storey and a half, its eaves at the ground behind | Three storeys from the road (eaves 14.2), stucco, the bay at the upper floor (canted), hipped |
| 1197593 | Mariners' Homes, 85 to 89 Victoria Road | 2198 | Homes for poor mariners, rebuilt 1810, restored 1962: painted rubble, the upper floors of the front slate-hung, three storeys, a canted bay the whole height at each end of the main block | Two storeys, painted | Three storeys (eaves 13.7), slate-hung above a painted ground floor to the north, two bays the whole height |
| 1218293 | 99 and 99A Victoria Road | 2159 | A pair of the middle of the century, now one: plaster lined as ashlar with pilasters, two storeys, the west end slate-hung, the east end with a canted bay upstairs and wavy bargeboards | The right height, bare rubble | Stucco, the west end slate-hung, the bay and the bargeboards on the east end |
| 1297061 | Ford House, 44 Victoria Road | 2145 | About 1840: plastered rubble, two storeys over a basement that shows to the garden, French windows on an iron balcony there, a gabled dormer, hipped | One storey to the road (3.2 m), bare rubble | Two storeys to the road (eaves 17.8), three to the garden with the balcony and the dormer, stucco, hipped |
| 1197525 | 27 and 27A Ford | 2129 | About 1840: plastered rubble lined as ashlar, two storeys with attics, French windows under a verandah, hipped at both ends | A storey and three quarters, painted | Two storeys (eaves 18.0), stucco, a verandah of five bays, hipped |
| 1208943, 1197524, 1208959 | 1 to 4 Ford | 2192 | Three cottages in a row under one roof, roughcast and pebbledashed: canted bays the whole height, dormers | One storey (2.4 m to the eaves) | Two storeys (eaves 9.9), roughcast, three bays and three dormers |

### Above the town, and the Old Manse

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1390879 | Captain Jago's House, 17 South Ford Road | 2580 | About 1860: stuccoed rubble, two storeys and attic, an east front of three bays with a portico and a gabled storey over it, hipped | The right height, bare rubble, gabled | Stucco to the road and the east, hipped, a gabled porch on the east front |
| 1207960 | Balmoral House, 26 and 28 Above Town | 2705 | Early nineteenth-century, one room wide: plastered framing over painted rubble, three storeys, a front of one window with a curved bay at the first floor, the entrance front of four bays to the south, hipped | Two storeys, painted | Three storeys (eaves 37.7), stucco on both fronts, the bay (canted), hipped |
| 1297099 | The Old Manse, 49 and 50 Newcomen Road with 36 and 37 Lower Street | 2990, 2989, 3034, 3035 | A pair of houses of about 1864 over a pair with shops: plaster on a limestone plinth and two storeys under gables to Newcomen Road; squared limestone and four storeys to Lower Street, with stone shop fronts and a jettied gabled bay | Four outlines each one storey: a shop and a shed on Lower Street, a low wall with a roof on Newcomen Road | Eaves 14.3 on all four: two storeys under three gables above, four storeys of stone below with the jettied gable; No. 37 keeps its shop |

### The warehouses and Ridge Hill

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1253862 | The western warehouse behind Mayors Avenue | 3008 | A warehouse end on to the street, rebuilt in the nineteenth century over a vaulted basement far older: rubble with stone piers, hipped front and back | 2.4 m to the eaves, roughcast | Rubble, 5.6 m to the eaves, hipped |
| 1209781 | The sail loft warehouse, 12 Mayors Avenue | 3024 | A long warehouse of about 1800: rubble with stone piers the whole height, the upper floors boarded, three storeys | Two storeys, painted | Three storeys (eaves 11.5), rubble |
| 1292327 | Combecote and Hill House, 31 Ridge Hill | 2606 | A large house of the eighteenth century, lengthened about 1860: a plastered garden front of five windows and three, a band, hoodmoulds and a cornice, a canted bay at the newer end, two storeys with attics | One storey (2.4 m) | Two storeys (eaves 40.2), stucco with the band and cornice to the garden, the bay |

### Warfleet and Weeke Hill

| Entry | House | Building | What the entry says it is | Drawn before | Drawn now |
| --- | --- | --- | --- | --- | --- |
| 1197637 | The pottery at Warfleet (the brewery of 1819) | 3541 | Rubble with low arched openings, built down the slope: four storeys and attics, the middle of its long front under a gable, deep eaves, gable-ended | A flat-topped block 10 m high, painted | Four storeys of rubble (eaves 20.2), a gabled roof, the gable on the west front |
| 1218349 | Warfleet House | 3538 | About 1870, Victorian Gothic: painted rubble with stone windows, two storeys with attics on a broken plan, gabled wings | A flat-topped block, slate-hung above | Painted, a hipped roof from 29.9 to 33.3 m, a gable to the river and one to the north |
| 1297044 | Warfleet Lodge | 3535 | Its ballroom and billiard room, castellated Tudor: plastered rubble, two tall storeys, three windows with a canted bay, string courses, battlements hiding the roof | One storey under a pitched roof | Two storeys (eaves 31.6), grey stucco with the strings, battlements, the bay |
| 1208259 | Gunfield, Castle Road | 3753 | About 1840, a hotel by 1967: plaster lined as ashlar, two storeys with attics to the garden, a canted bay the whole height, gables over the upper windows | A flat-topped block, its windows counted from the road behind | Its floor at the garden (14.2), eaves 20.0, stucco, hipped, the bay and five gabled dormers to the river |
| 1197638 | Rock Cottage, Weeke Hill | 3197 | The 1820s: rubble with brick dressings, the street front slate-hung, the garden front stripped to stone, two storeys | A storey and three quarters, painted | Two storeys (eaves 41.9), slate-hung to the south, rubble elsewhere, its roof turned to put the eaves over the front |
| 1218363 | Woodlands, Weeke Hill | 3198 | The 1820s: plaster lined as ashlar, a garden front of three windows behind a verandah of five bays, two storeys with attics, two dormers | The right height, painted | Stucco to the garden, the verandah, two dormers |
| 1218355 | Gothic Cottage, Weeke Hill | 2265 | The 1840s, Tudor Gothic: painted rubble, a canted bay each side below and a gable over each window above, zig-zag bargeboards, one end slate-hung above | A storey and a half, painted | Two storeys (eaves 74.6), the two bays, two gables on the eaves, bargeboards, the south-west end slate-hung above |

**Estimates, and what is not drawn.** Every eaves, datum and colour. Which side of the Mariners' Homes is the front is
taken from its address (Victoria Road, to its north); which wall of Rock Cottage is its street front is worked out
from the entry's "right (east) garden front"; which wall of Warfleet House is its front is not known, and its two
gables are an impression of a house of gabled wings. The terrace's mansard is a plain pitch. Curved bays are canted.
Ford House's street front is all but blind in its entry and has the rule's windows here. Not drawn: the verandah of
Nos 91 and 93 (the ground climbs a storey along that wall) and the end bay of No. 27 Ford; the boarded upper floors and
hoists of the sail loft; the pottery's bridge to Weeke Hill and its arched openings; Warfleet House's porch, traceried
bays and crested ridge; Gothic Cottage's porch; the stone shop front of No. 36 Lower Street, where the rule has no
shop. The pottery is named for what it was in 1967 and its name is not drawn (rule 3). Battlements and verandahs are
drawing only.

**Left to the rule.** Ashleigh Flat on Kingswear's Fore Street (3637) is an outline of several houses, like those at
the foot of section 10.

## 12. Outlines that are more than one house, Paradise Point and The Keep (done, 13 December)

**What was wrong.** Where the data has several houses as one outline, the table could not take them: a line stopped the
terrace rule cutting the outline, and one line cannot be two houses of different heights. So the worst of them were
left: Ridge Hill's row stood a storey and a half high (its eaves 3.5 m over its own doorsteps); the terrace on Clarence
Hill had its eaves *below* its own pavement; Alma, one house with a cottage at its end, was cut into five fronts a
storey high; Coombe Road's terrace of ten, the Sail Loft with Broadstone House, and the Floating Bridge Inn were
flat-topped blocks; Paradise Point at Warfleet was cut into four small houses; The Keep was a storey and a half of
paint.

**Three ways in, by what the outline is.**

- **A row that steps with its street** keeps the terrace rule's houses and takes its line as a row (`row: true`,
  `src/render/fabric/listed.ts`): every house has the line's walling, its fronts painted in turn from `paints`, and is
  `storeys` high at its own step of the street (`TerraceOptions.storeys`, `src/render/fabric/terrace.ts`: the count is
  the entry's, not what the data's eaves would hold, and the staircase is not let down to the data's eaves). The houses
  line up with their neighbours as any terrace's do. A row has no `datum`, `eaves`, `top` or `roof`: each house has its
  own.
- **A pair, or a terrace on the level under one roof,** is one plain line, which also stops the terrace rule cutting it
  (Alma with Alma Cottage, Clarence Hill's terrace, Coombe Road's, Paradise Point).
- **A flat-topped block round a yard** is drawn as the ranges its entry describes (`TOWN_BLOCKS`,
  `src/render/layout67/plan.ts`, by the mechanism made for Kingswear's wide houses), with `parts: true` on its line for
  the walling; `extras` is told which range it is asked about. A block drawn as ranges no longer hides its neighbours'
  walls (the inn's neighbour had two holes in its side until it was told).

| House (number) | Entry | What the entry says | Drawn now | Estimated |
| --- | --- | --- | --- | --- |
| Nos 3 to 13, Ridge Hill (3020) | 1210034, 1292356, 1197508, 1297102 | three small plastered houses of the mid nineteenth century stepping up the hill, two storeys and two windows each; above them an older house of painted brick, two storeys with attics | a row of six fronts in stucco, each two storeys at its own step, painted in turn | six fronts for four houses (the rule's even widths); the brick house as two fronts; its attics and its third storey at the top end not drawn |
| Nos 11 and 12, Newport Street, and Bells Court (2584) | 1209982, 1210003 | a pair rebuilt in 1897 and a former public house with a carriageway: three storeys, stucco lined as ashlar on rubble | a row of twelve fronts in stucco at three storeys (0.6 m taller than the data's eaves let the rule make them) | the whole row takes the line, the unlisted houses up the street with it; the carriageway not drawn |
| Nos 27 to 33, Clarence Hill, and No. 30, Browns Hill (2515) | 1208498, 1297079, 1208512, 1293093, 1208253 | a terrace of the 1840s: stucco in a plain Tudor manner, two storeys and attics to the hill, a basement more behind, roughcast at the back | one range: stucco with string courses to the hill, roughcast behind, two storeys from the pavement (eaves 30.5 m; the data had 23.6 m under a pavement at 25) | the pavement's level; one range for five houses; the dormers (of this century) not drawn |
| Alma and Alma Cottage, Browns Hill (2482) | 1197539, 1197540 | Alma: early nineteenth century, plastered and lined as ashlar with quoins, three storeys and attic, a garden front of four windows with a verandah, balconies and two first-floor bays, hipped; Alma Cottage at its end: three storeys, front to Browns Hill, a flat roof behind a parapet | one hipped range of three storeys in stucco with quoins, fronts to the garden and to Browns Hill, two first-floor bays to the garden | which end is the cottage (by its blind return to Clarence Hill); the heights; verandah, balconies and the cottage's flat roof not drawn |
| No. 16, Clarence Hill, with Mount Galpine (2645) | 1208484, 1197547 | the entrance wing of Mount Galpine, made late in the nineteenth century of timbers from a house of 1629: a tall narrow framed front of three storeys, two jetties, a carved gable. (Mount Galpine's own entry describes nothing: rebuilt since listing) | a framed gable and two jetties on the west end of the street front; the house behind as the data has it | that the west of the three pieces of the front is No. 16 (it is 5.9 m wide, and the list's point falls on that end) |
| Coombe Villa and Nos 13 to 21, Coombe Road (2881) | 1208669, 1293043, 1197552 | a terrace of the 1850s: a villa at each end and four pairs between, two storeys, stucco lined as ashlar, slate roof hipped at each end, the south villa behind a verandah | one range of two storeys in stucco under a hipped roof, a verandah of two bays at the south end | one range for ten houses (the rule does not cut a terrace on level ground outside Kingswear); round-headed doors and windows not drawn |
| The Sail Loft, Foss Street, and Broadstone House (2747) | 1197529, 1197535 | a warehouse of limestone rubble on an east and west line, three storeys cut to two after bomb damage, coped gable to the west; behind it a late eighteenth-century house with a red brick front of three storeys to its garden, a full-height canted bay each side of the door, its side wall of rubble on the street; the house's later wing joins the two | three ranges: the warehouse (two storeys, rubble, gabled), the house (three storeys, hipped, brick to the garden with two full-height bays, rubble to the street) and a lower wing between | where each range stands in the triangle (the notch in its west side read as the house's garden, which the entries put beside both); depths; the wing's height |
| The Floating Bridge Inn and Nos 25 and 25A, Coombe Road (3177) | 1297083 | two houses and the public house: painted rubble, two storeys, the first floor slate-hung, a canted bay to the first floor at the inn end; the extensions behind are of this century | one range 35 m long along the road, two storeys, slate-hung above, gabled, a first-floor bay at the inn end; the yard behind open | the range's depth (7.5 m); that none of the extensions stood in 1967 |
| Paradise Point and Oriel House, Warfleet (3520) | 1292025 | a large house of about 1855 with a billiard room block of about 1900: yellow brick, two storeys with attics, many gables with pierced bargeboards, a verandah and balcony round the north corner, a slate-hung service end | one house of two storeys in yellow brick, a gable to the river, one to the west and one over the entrance | which side the entrance is on (taken as the south-west, from the road); verandah, balcony and the slate-hung end not drawn |
| The Keep, Mount Boone (2185) | 1197501 | a house of 1850 in a castle manner: brown rubble with brick dressings, two storeys with attics, battlements, three drum turrets of three storeys | rubble, two storeys, battlements all round | which wall is the front (the south-east, over the town); the drum turrets and pointed windows not drawn |

Pictures (top row before, bottom row after): `docs/screenshots/dec12/listed-rows-before-after.jpg` (Ridge Hill; Newport
Street; Alma with Clarence Hill's terrace beside it), `listed-blocks-before-after.jpg` (Broadstone House and the Sail
Loft; the Floating Bridge Inn; Coombe Road's terrace) and `listed-houses-before-after.jpg` (No. 16 Clarence Hill;
Paradise Point; The Keep).

**The audit of rows** (`tests/fabric/facadeAudit.test.ts`) stands at 24 street pairs out of line of 25 allowed and 205
in all of 210: two more than before this batch, where a house made taller now meets a neighbour it did not line up with.

## 13. Rows on level streets, and one house that differs from its row (done, 13 December)

**What was wrong.** Three rows the last batch could not take. Newport Street's south-east side, sixty metres of it one
outline, stood a storey and a half over its street as one unbroken range: the terrace rule cuts only a row that falls
along its street, and this street is level. Roseville Street's north side was cut, but stepped by the lane that climbs
behind it, so that on the street it fronts every house's windows began three to four metres up a blank wall. And a line
could not say that one house of a row is not like the rest: Bay Tree Cottage is four storeys at the end of a row of two,
Ashleigh Flat is slate-hung among rubble cottages.

**What a row's line can now say** (`src/render/fabric/listed.ts`; the terrace's plan in `src/render/fabric/terrace.ts`).

- `level`: the level of the street the row fronts. The rule then cuts the row whatever the ground about it does
  (`TerraceOptions.levelAt`), every house stands at that level, and a road along the row's back no longer lifts its
  eaves (the street's fit keeps the heights of a row given its level).
- `houses`: the houses that differ, by their place in the row: their own walling, and `tall`, their own storeys, which
  the terrace's plan takes (`TerraceOptions.storeysOf`), so the party walls and stacks between a tall house and a low
  one come out as between any two.
- A row need not give `storeys`: without them the rule's own count stands and no height changes but a `tall` house's.
- Only a piece hung on a row's own wall keeps it whole now (3 m, not 25 m: the regatta's poster on Foss Street is 22 m
  from Newport Street's row).

| House (number) | Entry | What the entry says | Drawn now | Estimated |
| --- | --- | --- | --- | --- |
| Nos 8 and 10, Newport Street, and Newlands (2607) | 1209972, 1197505 | three small houses of the early or mid nineteenth century, each one room wide and one deep: three storeys, two windows, stucco and roughcast on rubble, gable-ended roof | a row of ten fronts at three storeys (eaves 11.4 m; the data had 7.2 m over a street at 3 m), stucco to the street painted in turn, roughcast behind | which three of the ten they are (not needed: all ten are drawn alike); that the unlisted houses of the row are three storeys too; the street's level |
| Bay Tree Cottage and its row, Roseville Street (2550) | 1197509 | a house of about 1830 to 1840, No. 8 on the north side: four storeys and one window wide, plastered below and roughcast above, a cast-iron balcony at the first floor, a canted bay at the second, its roof hipped at the left and gabled at the right | the row of five on Roseville Street's level, two storeys (eaves 7.8 m, as the data has them), with the cottage at its west end four storeys (13.4 m) in roughcast, its bay and balcony to the street | that the cottage is the west end house (the list's point is on it, and a hip at its left puts it at the row's left end seen from the street); every colour; its single-storey extension and the hip are not drawn |
| Ashleigh Flat and its terrace, Fore Street, Kingswear (3637) | 1146653 | a house of about 1800 with terraced houses adjoining, once a shop: three storeys, three windows, the ground floor plastered, the two floors over it slate-hung, a hipped roof with an eaves cornice | the two middle fronts of the terrace's seven (9.3 m of frontage, where the outline turns) slate-hung over a white ground floor at three full storeys (25.6 m; the cottages either side 24.4 m), a cornice under the eaves; the other five fronts rubble as before | that it is those two fronts (the list's point is on the line between them; three windows want more than one front's 5 m); its height; the hip and the shop windows are not drawn |
| The hospital of the Britannia Royal Naval College (2032) | 1297082 | the sanatorium of 1899 to 1905 by the College's own architect: three parallel ward wings and an administrative block joined by corridors, red brick with stone dressings, slate roofs | red brick with bands and quoins, on the data's plan and at the data's heights | nothing new; its pitched slate roofs, balconies and water tower are not drawn (the data has it flat-topped) |

Pictures (top row before, bottom row after): `docs/screenshots/dec12/listed-level-rows-before-after.jpg`.

**The audit of rows** stands at 24 street pairs of 25 allowed and 204 in all of 210. Ashleigh Flat was first drawn with
three storeys in the terrace's own height (storeys of 2.4 m beside its neighbours' 2.8 m), which put it out of line with
the cottage beside it; it is a metre taller instead, on its neighbours' floor lines.

## 14. The houses drawn as landmarks, against their own entries (done, 13 December)

**What was wrong.** The old houses that are landmarks by name keep the town's builder for their walls and roofs, and
until now took their fronts from the wall's shader: one painted pattern for every "dark-timbered front", one for every
sash. Read again against their entries, two stood at the wrong height under the wrong roof, and none of the five had the
front its entry describes.

- The Mansion House stood two storeys under a gable (eaves 8.8 m over a street at 3 m). The entry has three storeys
  and a roof hipped at both ends.
- The Old Post Office stood two and a half storeys with a gable to the Embankment. The entry has three storeys and a
  roof along the street between gable ends, behind a cornice and a parapet. Its outline is 13.0 m by 12.5 m, and the
  builder took the longer side for the ridge.
- Tudor House, the Shambles and Agincourt House each had the same painted framing and sashes.
- The Shambles is two outlines. Its back part on Smith Street (2967) stood a storey and a half high behind a
  three-storey front.

**What a landmark's look can now say** (`src/render/landmarks.ts`; the builder in `src/render/dart.ts`).

- `shape: 'h'`: a hipped roof on the builder's own walls, at the look's `heights`.
- `ridgeDeg`: for a gabled roof, the ridge's bearing, where the outline's longer side is not the roof's.
- An extra of kind `kit` that draws the front after the entry: `src/render/landmarks67/oldHouses.ts`. Plaster, framing,
  lights, sashes, bands and cornices lie a hand proud of the wall and are drawing only; an oriel's body and a dormer
  are solid. A front drawn so has its painted windows off (`WIN.none`), or covers them floor by floor above a shop
  that is still the wall's own.

| House (number) | Entry | What the entry says | Drawn now | Estimated, and not drawn |
| --- | --- | --- | --- | --- |
| The Mansion House (3053) | 1197496 | a town house of 1736: three storeys, a symmetrical front of five windows in plaster lined out as ashlar, a round-headed doorway between side lights, round-headed ground-floor sashes with keystones, a plat band at the first floor, tall first-floor sashes (the left two blind), short second-floor sashes, plain eaves, a roof hipped at both ends | three storeys of 3.0 m (eaves 12.0 m, ridge 14.4 m) under a hipped roof; the front in geometry: plinth, plat band, eaves board, the plaster's lines, five bays of sashes as the entry has them, the doorway with its fanlight and side lights | every height and every size of an opening; the colour; its rear and its interior are not drawn |
| The Old Post Office, No. 9 South Embankment (3117) | 1197576 | about 1890: a three-storey Italianate front of four windows, red brick on a limestone base with Bath stone dressings, round heads on the ground and second floors, a doorway at one end, a deep cornice and a low parapet, a slate roof along the street between gable ends, the south side rendered | three storeys of 3.0 m (eaves 11.9 m, ridge 14.9 m), the ridge north and south; the front in geometry: base, strings, quoins, cornice, brick parapet and coping, four bays with the doorway at the left, hoods on the first floor; the south side rendered, with two sashes | every height and size; that the doorway is at the left end; the entry's second, blocked doorway is not drawn |
| Tudor House, No. 5 Higher Street (2963) | 1209616 | about 1635: a one-bay timber front of three storeys and an attic, jettied at each floor between corbelled side walls, a wide first-floor oriel in a continuous range of lights, two oriels above, a slate-hung attic under a gable carried forward on carved brackets; a twentieth-century shopfront | the heights as before (three storeys on Higher Street, eaves 15.4 m); the front in geometry over a shop by rule: small-panel framing on two floors, jetties and corbels, the oriel of ten lights on five brackets with a light either side, two oriels under a slate lean-to, a three-light casement in the slate-hung gable | every size; the carving; the entry's middle part is two storeys and its rear one, and the outline is drawn three storeys throughout |
| The Shambles, No. 1 Higher Street (2949, and 2967 behind it) | 1292572 | an early seventeenth-century merchant's house: three storeys, jettied between corbelled side walls, a six-light first-floor oriel, close studding on the second floor, a hipped roof | the front in geometry over a shop by rule: small-panel framing each side of the six-light oriel, close studding and two casements above, jetties and corbels; the side to Smith Street blind render; the back part four storeys to Smith Street, which is two metres lower (eaves 15.0 m, the front's), in render with sashes over its shop | every size; the roof is the data's gable, not the entry's hip; that the back outline is part of the house (the list's point is on the front one) |
| Agincourt House, No. 27 Lower Street (3341) | 1209713 | medieval, rebuilt in the mid seventeenth century and restored in 1930 to 1940: a timber-framed front jettied on the corbelled ends of stone side walls, a slate-hung second floor with oriels, small shops below | half a metre taller (eaves 11.8 m); the front in geometry over shops by rule: a deep jetty over a crossbeam on two posts, framing and two mullioned and transomed windows on the first floor, the second floor hung with slate with two oriels, a flat-roofed dormer | every size; the dormer; its courtyard and galleries behind are not drawn |

Pictures (top row before, bottom row after): `docs/screenshots/dec12/landmark-fronts-before-after.jpg`.

**Read and left as drawn.** York House with No. 1 the Quay is one outline (3112): the entry's No. 1 is a lower
three-storey bay under a flat roof, and the whole is drawn as York House, after the owner's photographs. The South
Embankment row (3113 to 3116) is drawn after the same photographs; which of its outlines is No. 4 and which Raleigh
Court is not settled (the entry's Raleigh Court is three rooms wide, and each outline is 6.3 m). The Royal Castle Hotel
and the Butterwalk were looked at again in pictures and left. So were the Seven Stars and the Cherub, St Saviour's, St
Petrox, the Flavel church, St John's, the Guildhall, the market, Dartmouth station, the castle and the Old Battery,
the College, the Royal Dart Hotel, Kingswear's Square, and Kingswear Castle from the river: each has its own research
(`docs/1967/oldtown.md`, `churches.md`, `castle.md`, the Kingswear notes), and nothing was seen in them that an entry
contradicts at a glance. That is a look from one or two sides, not a second audit of each; St Barnabas was seen only
through a gap between houses.

**The bake** changed 2,111 cells in nine 20 m squares, all at these five houses, and no list. **The audit of rows**
stands at 23 street pairs of 25 allowed and 204 in all of 210.

## 15. The list's small monuments (done, 13 December)

The list has 71 entries that are not houses. Most are drawn already (the six telephone kiosks, the bandstand, the Boat
Float and its lamps, the quay walls) or lie beyond play. Five more are now drawn, each where its entry's grid reference
falls, moved to open ground clear of the street's people (`src/render/landmarks67/monuments.ts`,
`tests/gull/monuments.test.ts`):

| Entry | What it is | How it is drawn | Estimated |
| --- | --- | --- | --- |
| 1449537 | The Dartmouth war memorial cross in Royal Avenue Gardens: granite, a plain Latin cross about 5 m on a slightly shouldered square pedestal on two octagonal steps | At (-341.5, 450.5), 36 m west of the bandstand, its front to the path. Steps and pedestal solid; the cross drawing only, with a post for its shaft; a wreath on the upper step. **Its faces are plain: the names on it are real people's, and no inscription is drawn** | Every size but the 5 m; the place within the gardens (the reference falls 4 m from it, among the people standing on the lawn) |
| 1324861 | Kingswear's lychgate of about 1847, south of St Thomas of Canterbury: two rubble side walls with coped gables and kneelers, a slate roof on posts with curved braces inside the walls, a small lancet in the west gable | On the churchyard path at (61.6, 28.2), between its two trees: the ridge runs from wall to wall across the path, and one walks in under the eaves. Walls, roof, floor and steps solid; the oak and the lancet drawing only | Every size; that it stands 8 m up the path from Church Hill rather than at the road's edge |
| 1208308 | The horse trough of 1898 west of the Pannier Market: granite, on two squared blocks, its projecting end rounded, the north end raised in curves with a small basin on its outer side, bollards against the feet on the street side | On the pavement against the market's west wall at (-511.1, 396.0), solid. Its lettering names a real person and is not drawn | Every size; the ogee curves are a round head |
| 1108545 | The milepost of the early 19th century on the lower ferry's slip, south of the Royal Dart Hotel: a rectangular granite post | Against the hotel's south wall at (19.65, 45.9): drawing only, and a post. Its distances are too small to draw | Its size |
| 1297077 | The cross shaft, probably of the 15th century, east of St Saviour's vestry: one piece of granite about 1.25 m high, tapering a little, its corners chamfered | By the church's east wall at (-375.8, 343.0): drawing only, and a post | Which part of the east end is the vestry |

**The churchyard path at Kingswear.** The footpath from Church Hill to the church is drawn as a level strip at 16.0 m
while the ground under its first ten metres falls away to the road: the strip began a metre in the air at (61, 25.5), and
whoever walked it stepped up a metre at once. The lychgate stands there on a stone floor at the strip's level, with the
path carried on stone 1.6 m to the head of four steps down to the ground by the road; `tests/gull/monuments.test.ts`
walks the path from the road to the church and holds every step under 0.4 m (it was 1.0 m).

**The bake**: 128 cells in five squares (the memorial 52 of the town's half-metre cells, the trough 4 beside the
market's eaves, the lychgate 64 of Kingswear's, and 8 of the harbour's 2 m cells under the memorial and the gate), and
three posts more (180). Nothing else moved. Seen on both presets; before and after in
`docs/screenshots/dec12/monuments-before-after.jpg` (the lychgate from the south and the west, the memorial, the trough).

**Found, and put right the same day (§17): the footpath at St Petrox ran through the tower.** The map's path from the
castle's car park to the church passes the west end at (497.1, -646.4), and the tower drawn at (500, -645), 5 m square,
stood on 1.3 m of it: the strip went in at the tower's north face and came out at its west, and the walkers' route with
it. The path was right and the tower was not.

## 16. Still to do

Nos 31 and 33 Crowthers Hill: the outline at the list's point is 3.7 m by 2.8 m, which no pair of houses is, and it is
drawn as a narrow two-storey house between its neighbours until someone can say where the pair stands. Townstal
Farmhouse and Kingswear's torpedo battery of 1940, both beyond play. St Petrox's church in its slope (§17, E-28).
Kingswear's Priory gateway (its point falls on a road junction), the gateway to Speedwell House on Lower Street (the
3.8 m front at (-344, 201) is a guess, and a shop by rule), the lime kilns and the bridge at Warfleet, the conduits, the
lamp posts and the fortalice's walls: a list entry's point is three to six metres out, which is the whole of a gateway;
each needs its place from a map before it is drawn. The churches, the castle, the market, the Guildhall, the Royal
Castle Hotel, York House, the two stations and the Royal Dart Hotel were read against their entries again on 13 December
from the pictures in hand: St Petrox's tower was the one thing out of place (§17); the Guildhall's buttresses and taller
left bay, and the blocked doorway in the north side of St Petrox's tower, are in their entries and not drawn. Each match
of a house is still to be made by plan: move
the entry's point 4 m east and 2 m south first, then check the row and the entry's words; and give a house its own
storeys only where the data's height is wrong, lining its floors up with its neighbours' by hand.

## 17. St Petrox's tower on the church's own outline (done, 13 December)

**What was wrong.** The church's outline in the data (building 3809) has a projection at its west end 5.6 m along the
church's axis and 7.1 m across it: the tower, 5.6 m square, with the strip its stair turret stands on along its south
side. The tower was drawn as a thing of its own, 5 m square, centred on (500, -645): 4.8 m north-west of that square,
half off the outline, on the footpath (§15), and across the west end of the north aisle, where the entry (1297086) puts
the church's main doorway under its plaque. Nobody on the path could see that door.

**What is drawn now** (`PETROX_TOWER`, `src/render/landmarks.ts`; `tests/gull/monuments.test.ts`,
`tests/gull/churches.test.ts`):

| The entry says | Drawn |
| --- | --- |
| A tower of two stages | The outline's own square: centre (502.8, -648.9), 5.6 m, its faces at 75 degrees with the church's axis. Its top is where it was (23.3 m, battlements to 24.85 m) |
| A stair tower projecting from the south side to the embattled parapet | On the south face, to 0.9 m over the tower's top, with the vane |
| Low offset buttresses | One at the north-west corner, where the turf is 13.5 m; the south-west corner is in the bank (15.4 m) and has none |
| A four-light west window | In the west face, its sill 1.4 m over the turf at the face's south end (the ground rises 1.9 m along the face; it had been half in the turf) |
| The main doorway in the west end of the north aisle, under a weathered plaque | Was drawn already at (504.15, -643.45), behind the tower; it is in plain view from the path now |
| A blocked doorway in the tower's north side | Not drawn |

**The cross shaft** (entry 1197564: granite, about 1.4 m, its corners chamfered, its top reduced, in a socket stone on a
later plinth, about 0.3 m west of the tower; a late medieval cross shaft or the pedestal of a sundial) stands at
(499.27, -648.19), 0.43 m from the west face and 1.2 m along it from the north corner, 1.07 m from the path's centre
line. Drawing only, and a post (`PETROX_SHAFT`, `buildPetroxShaft`, `src/render/landmarks67/monuments.ts`). Where along
the face it stands is a guess.

**The footpath** is as the map has it, and nothing of the ground was changed. Its centre line passes 1.76 m from the
tower's north-west corner and 0.48 m from its south-west, so the strip runs along the foot of the west face as the real
path does; the walkers' routes keep outside the tower's square on both presets (the test asks 0.35 m).

**File 6.** `M6.petrox` (`src/gull/game/m6route.ts`) is the tower's centre and the perch is the highest thing within
4 m of it, as before: a merlon of the west parapet, now at (499.55, -648.19, h 24.85), 4.5 m from where it was
(497.23, -644.27) and at the same height. No scripted flight lands on it; the view from it down the river's mouth is as
it was.

**The bake**: 275 cells of the castle's half-metre grid and 21 of the harbour's 2 m cells, all in the two 20 m squares
round the tower, and one post more (181). Seen on both presets; before and after in
`docs/screenshots/dec12/petrox-before-after.jpg` (top: the west end from the path, before and after; bottom: the
shaft by the west face, and the tower from the south-west).

**Found and not put right: the church stands in the hillside as the terrain has it (E-28).** The data's base for the
whole church is 7.6 m, the level of its east end over the castle, and the terrain climbs to 13.5 m at the tower's
north-west corner and 15.4 m at its south-west without the shelf the real church stands on. So the tower shows 8 to
10 m of its height on its west side, the west doorway's sill is where the turf happens to cross it, and the south
aisle's windows are behind the bank. The footpath's strip floats about 0.75 m over that ground beside the tower (the
open matter of paths on steep ground). A cut platform for the church and its yard would mend all three: a change to the
ground under File 6's opening, a bake, and File 6's flights in hand.

## 18. The Boat Float (done, 14 December)

The owner, 14 December: "The boat float is not drawn correctly - please ensure this is historically accurate."

**What was wrong.** The basin was the survey's ground: a 4 m grid that runs every wall out into a bank, so its corners
were round. The quay rule (a wall along the waterline's contour where houses stand near) found walls on parts of it,
and the rest were added on a rectangle up to 8 m off the true corners. The roads' corridors and the quays' fill stood
on the banks: the south quay reached 4 m into the basin, and a second wall inside the north and east walls cut the
north-east strip off as a trench full of water, which is where the slip is. The bridge to the river was painted as a
round stone arch. Nine cars were planned on the false south bank, most of them half over its edge and so not drawn.

**The sources.** The 1:2,500 sheet of about 1904 and the six-inch sheet of about 1960 (National Library of Scotland,
resampled into the game's frame at 5 px/m: the station's outline on the old sheet lies on today's within a metre),
the list entry for the basin's walls (read for what the thing is; no text, plan or picture copied), the list entry for
the lamp post beside the steps, and the survey's own ground read before the roads and the fill change it.

| The record | Drawn (`src/render/boatfloatPlan.ts`, `src/render/boatfloat.ts`) |
| --- | --- |
| Both sheets: four straight walls of a trapezoid, wider at its north end | `BOATFLOAT_RIM`: north-west (-347.3, 415.0), north-east (-288.2, 425.8), south-east (-292.9, 363.1), south-west (-332.2, 360.1). 60.1 m along the north wall, 39.4 m along the south, 62.9 m and 56.9 m down the east and west |
| The entry: coursed limestone with some granite | The town's quay walls (`src/render/quays.ts`), weedy below high water, with their coping |
| The 1904 sheet letters "Slip" inside the north-east corner along the east wall; the entry has a ramp down the east side | `BOATFLOAT_SLIP`: a stone ramp 3.2 m wide against the east wall, from the north quay's level at the corner to the mud 20 m south, with ribs across it for the feet |
| The 1904 sheet marks steps on the west wall at about n 386 to 393; the entry has a flight of steps on the west side; another entry has a lamp post a metre west of the steps | `BOATFLOAT_STEPS`: a landing at the quay and a flight of 17 risers falling south along the wall to the mud; the listed lamp at (-342.1, 391.0) is 1.4 m behind the wall at the landing |
| The entry: the road crosses the channel to the river on a pair of cast-iron girders, a flat segmental arch below | `BOATFLOAT_BRIDGE`: on the basin's east wall and on the river wall, a dark opening 4.6 m wide under a flat arc, the iron web and its flanges over it, a dressed stone pier each side. Nothing goes through: the channel under the road is not modelled |

**How the corners were found.** Each wall's bank in the survey's 4 m ground crosses half its height along a straight
line; the four lines meet at (-347.4, 415.6), (-288.1, 427.5), (-292.9, 363.1) and (-332.2, 360.1), within a metre or
two of the old sheet's corners with no shift. The north wall is drawn 1.3 m south of that, so that the footpath the
map has along it lies on the quay and not in the water. The survey's river wall is notched at n 402, where the channel
comes out; the bridge's opening is drawn there and the slip ends 1.2 m short of it.

**The ground.** The walls are four of the town's quay walls (`townQuays`, `src/app/geoLoader.ts`), and the contour's
rule is kept 9 m off the rim. Before the roads read the ground the quays round the basin are made level and the basin
is filled to its walls' tops (`levelBoatFloat`): a road or a path along the rim read its own level half way down the
bank, and the walk along the north wall dipped a metre. After the roads the basin is cut to the mud (`layBoatFloat`:
-0.4 m at the walls' feet, the survey's own floor where that is lower, -1.45 m in the middle, which is File 3's mud).
A cell whose centre is within 0.75 m inside a face stays at the quay's level, and the four corners are drawn square
(`squareBoatFloatCorners`): both mend what the drawn triangles did at a wall that lies askew of the grid (a pit in the
quay behind the face, a bank of earth across each corner). The same steps are in the tests' real town
(`tests/fabric/realData.ts`) and the physics' ground (`physicsGround`).

**Estimates (E).** The quays' levels (2.9 m; 3.1 m on the Embankment's side); the mud's level at the walls; the slip's
width, length and gradient (about 1 in 6); the steps' width, the number of risers and that they fall southward; the
bridge's span and the depth of its girders; the black railings round the rim and the iron ladders (what stood on the
rim in 1967 is not known: today's railings are kept); how many small boats lay there and of what kinds.

**The cars.** The nine bays of the south side are on The Quay's west rail now (`FLOAT_BAYS`, `src/render/period/
street.ts`), noses to the basin, south of the steps: the south quay as built is a pavement's width, with the road
against it. The draws are as they were, so no other car in the town changed. A car there stands on the ground as it is
drawn (`Placement.quay`). That cars parked at that rail in 1967 is assumed.

**File 3.** Lt Voronova's post, her bollard, the lamp and the edge she calls from are on the Embankment's quay as
before, 1.0 to 2.8 m behind the east wall's face, and the twelve boats of Annex A are on the survey's mud as before.
Her place was called "the Boat Float steps", and there are none on that side: the briefing now has her "at the Boat
Float's rail, on the Embankment side", the perch is "Boat Float lamp" (its id is still `steps`), the tower's sweep
names "the Boat Float, east" and Pte Borovsky's stop "the Boat Float rail".

**Not done.** The channel under the road (a gull cannot fly through to the river); the listed lamp post south of the
basin is the street's own model; the granite among the limestone.

## 19. The Britannia Royal Naval College (done, 14 December)

The owner, 14 December: "Please ensure BRNC is historically accurate; this is an important historic landmark."

**What was wrong.** The College is one outline of 118 corners in the data, with one base (55 m) and one top (73 m).
It was drawn as that outline pushed up: a single flat-topped block with slopes round its edge, courts and all under
one lid, and a balustrade round it. Its walls had the town's storeys of 2.8 m and bays of 3 m, so the river front was
five floors of small windows, fifty to the row. The chapel has an outline of its own inside the College's, which the
builder hides as a building inside a taller one, so there was no chapel. The bank before the front was bare turf:
no terrace, no wall, no stair. The Kommandatura's banners hung over the entrance.

**The sources.** The building's list entry (read for what the building is; no text, plan or picture copied), the
data's own outline and the chapel's, the survey's ground before the front, and the map's ways there: three short
ways of steps and two paths between them, which are the stair's three flights. The College's grounds (the parade
ground, the mast, the avenues) were drawn earlier from the same entry (`src/render/green/grounds.ts`).

| The record | Drawn (`COLLEGE` in `src/render/layout67/plan.ts`, `src/render/landmarks67/college.ts`) |
| --- | --- |
| Brick in Flemish bond with Portland stone dressings, under slate | Thirty ranges to the outline, each with its own pitched slate roof (hipped or gabled), in the landmark's brick. The courts between them are open. 95 per cent of the outline is covered and 2 per cent of the ranges lies outside it |
| A main range of 37 bays facing the river: an entrance block of five bays between wings | The front is three ranges in one line, 150 m: a wing of 16 bays, the entrance block of five (22 m, standing 0.6 m forward) and a wing of 16. The walls of this style have a bay of 4.05 m (`BAY_WIDE`, `src/render/fabric/bays.ts`), which gives the entry's count, and three storeys of 4.7 m |
| The ground floor of stone, channelled | A plinth, piers between the wall's own windows with five channels across each, a keystone over each window and a band at the first floor, on the twelve walls that face the river (`collegeFronts`). String courses and a cornice above |
| The entrance block: engaged porticos in two tiers, a balustraded parapet | Stone piers at the bay lines, a podium course, two tiers of engaged columns (in pairs at the ends and either side of the middle bay), an entablature to each tier, a balustraded parapet, a pediment before the tower and a round-headed door up three steps |
| A large stone cupola with a clock over the entrance; a tower on each pavilion | The landmark's three towers as before (the clock tower is free flight's survey station and is not moved); the two end towers 4 m taller |
| A pavilion at each end: the wardroom's to the south-west, the Captain's house to the north-east with the chapel beside it | The south-west pavilion with a gabled bay to the river and a hall behind; the north-east pavilion; the chapel as a nave and a transept on its own outline (which the builder cannot draw itself: it is inside the College's) |
| Tall brick stacks | Eight on the front range's ridge, two on each pavilion |
| A terrace before the front on a wall with round-headed arches, and a stair up from the parade ground to the entrance | The level before the front carried out 20 m to a retaining wall that stands 3.1 m and more over the parade ground, with a blind arch every 4.4 m, pilasters and a parapet; two flights down from the terrace either side of a balcony to a landing, and one broad flight of twelve steps from the landing to the tar |

**The ground.** No ground is cut. The survey has a bank where the wall should stand: level to 9 or 10 m before the
front, falling to the parade ground at 20 m. The wall is drawn at the bank's foot, 8 m before its head, and the
terrace is a filled deck over the bank. The terrace is within 0.3 m of the turf at its back. The stair lies where the
map's ways are (roads 738, 753, 755 and 757 of the tests' town), so people walking them stand on its treads.

**The Kommandatura's dressing.** The long banner, the two "tea" banners and the Premier's portrait hang under the
cornice clear of the entrance block; the two flagpoles stand on the front range's ridge; the saluting base is on the
tar beside the stair's foot. The parade ground's mast is a post now (it was drawing only).

**Solid.** Roofs, walls, stacks, the terrace, its parapets, the balcony and the stair; the entrance's piers,
entablatures, parapet and pediment. Drawing only: the stone facing (0.14 m proud), bands, keystones, channels,
columns and the arches' recesses.

**Estimates (E).** Every height: the eaves of each range over its own ground (14 m on the front, 7 to 13.5 m
behind), every roof's pitch (34 to 50 degrees) and whether it is hipped or gabled; which parts of the outline behind
the front are ranges and which are courts (read from the outline's own shape, not from a plan of the College); the
storey's height; the windows' size (1.5 by 2.3 m); the columns' number and spacing; the terrace's length (118 m),
its distance from the front and the height of its wall; the arches' spacing; the stair's widths, its landing and
the number of its steps; the stacks' places. The wings are drawn 16 bays each where the entry has 13 and the ends
apart: the three end bays of each wing are not drawn as a block of their own.

**Not done.** The great hall behind the entrance is a plain gabled range with the wall's own windows. The chapel has
the brick walls' windows, not traceried ones, and no bellcote. No dormers on the front's roof. The gymnasium, the
hospital's grounds and the later blocks up the hill are as the data and the listed table have them. The curving
drives up to the terrace's ends are today's road as mapped. The College's boat sheds at Sandquay still stand in the
water as drawn.
