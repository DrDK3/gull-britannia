# The twelfth fresh-eyes review: the buildings, and nothing else (26 December 2026, agent critic12)

Branch `agent/critic12`, from `lead/b10` (9e1c418), built once into this worktree and served at the root on port 4365. No game code was changed. Pictures are in `docs/screenshots/review-12/` (960×540, JPEG, SwiftShader), on **Balanced** but where a line says otherwise. Tools are in `tools/review12/`.

**In a line: the riverside is Dartmouth and most of the rest is houses. What is copied from a source is good from any distance. What a rule draws is good from the pavement and thin from the air. What only a number draws (three buildings in five) is one long shed with a chimney at one end, on a bare hill.**

## How the numbers and pictures were got

- **Seen**: in a picture I took and looked at. **Built**: read from the town as the game's own builder makes it (`tests/fabric/facadeAudit.ts` `buildTown`, through `tools/review12/census.ts`). **Read**: the code or a document. **Inferred**: said where it is so.
- 27 places at three distances, 29 buildings near to, and what the sittings' lists named. A place's three views are one eye each: a fault out of that eye's sight is not in this review.
- **"In play"** is the gull's own play area. **"The two towns"** are Dartmouth from the river to e = −720 and Kingswear's town.
- **What it was played on.** Every picture and every figure is of 9e1c418. `lead/b10` moved while I worked (the bays merge, and the brief for agent `blocks`); I merged it at the end, read both, and did not build or picture the town again. Where `blocks` has a thing in hand I say so.
- **What I cannot judge from a still on a software renderer:** shimmer, how things come and go as the gull moves, a real graphics card, a telephone. What any one unlisted house looked like in 1967 I cannot say either: where I call something wrong, the source is named or it is a question for the town.

## 1. First impressions

Taken from five pictures (`first_*`) before I read any report.

Good:

1. From the water it is Dartmouth and could be nowhere else: the timbered fronts, the hotel, the tower, the College on its hill (`first_boat`, `first_float_air`).
2. The valley is dense, and its roofs are not one grey (`first_hill`).
3. The Quay round the Boat Float is the best street in the game (`quay_perch`).
4. Painted fronts, slate-hung fronts and bare stone stand side by side, as they should (`bayards_perch`).
5. The timbered houses hold up as near as I could get.

Bad:

6. In the middle of the finest row on the river stands **a blank grey slab four storeys high** (`first_boat`, `look_slab`; building 3083). I saw it in the first second, and in each river picture that takes in that stretch.
7. The hill is houses put down on a dark green cloth: no walls, no yards, no gardens (`first_hill`).
8. The higher and farther I look, the more the houses are one house: cream, a grey lid, one stack (`first_to_kw`).
9. Large flat roofs lie in the valley like car parks (`first_hill`, `t_low`).
10. A few big square blocks above Victoria Road stand up like flats. They are flats.

## 2. The census

`tools/review12/census.ts` builds the town and writes a row for every building as built: number, place, how its look was decided, storeys, eaves over the street, roof, walling, metres of street front, doors, stacks. 5,963 buildings in all, 2,821 in play. "How decided" is the first of these that is true: a landmark's own drawing; a line of `listed.ts`; a block drawn as its ranges; a building added for 1967; a shop whose trade the record names; a street's rule; a shop by rule; nothing but its number.

### The three shares

| Where | Buildings | Street front | From a source | By a street's rule | By its number alone |
| --- | --- | --- | --- | --- | --- |
| **The two towns** | 1,231 | 7,935 m | **35 %** of the front (308 buildings) | **52 %** (589) | **13 %** (334) |
| Dartmouth | 1,010 | 6,751 m | 36 % (268) | 55 % (528) | 10 % (214) |
| Kingswear | 221 | 1,184 m | 35 % (40) | 34 % (61) | 31 % (120) |
| **All in play** | 2,821 | 11,374 m | **29 %** (399) | **41 %** (699) | **30 %** (1,723: 61 % of the buildings) |

So in the towns, seven metres in eight of what a walker passes was thought about. Of all the houses a gull sees, three in five were not.

| Decided by | Buildings in play | Share of the street front |
| --- | --- | --- |
| Landmark | 95 | 5.4 % |
| Listed line | 265 | 19.6 % |
| Block as ranges | 18 | 0.9 % |
| Added for 1967 | 7 | 1.7 % |
| Shop with a trade from the record | 14 | 1.2 % |
| Street's rule | 694 | 40.9 % |
| Shop by rule only | 5 | 0.3 % |
| Number alone | 1,723 | 30.1 % |

### Where the "number alone" ones stand

866 of them are at Townstal and on the hill west of e = −1000, 176 in upper Dartmouth (e −1000 to −720), 214 in Dartmouth, 120 in Kingswear, 127 at Warfleet and the castle, 123 about Kingswear's edges and Noss, 97 about Sandquay and Old Mill. In the two towns, by 100 m square (the south-west corner named; 30 m² and over):

| n \ e | −800 | −700 | −600 | −500 | −400 | −300 |
| --- | --- | --- | --- | --- | --- | --- |
| 900 | · | · | · | · | 3 | 3 |
| 800 | · | · | 1 | 3 | · | · |
| 700 | · | · | 2 | 3 | 2 | 1 |
| 600 | 1 | 2 | 4 | **18** | 6 | 2 |
| 500 | 1 | 9 | 10 | **11** | · | · |
| 400 | 3 | 5 | 5 | 1 | · | · |
| 300 | 1 | 3 | 4 | 2 | 1 | · |
| 200 | · | 2 | 4 | **11** | 5 | · |
| 100 | · | 1 | **11** | **11** | 5 | · |
| 0 | 1 | · | 1 | **11** | 5 | · |

| Kingswear, n \ e | −100 | 0 | 100 | 200 | 300 |
| --- | --- | --- | --- | --- | --- |
| 300 | · | · | · | 1 | · |
| 200 | · | · | · | · | 6 |
| 100 | · | · | 5 | **11** | 7 |
| 0 | · | 2 | **12** | **16** | 6 |
| −100 | · | 8 | **12** | 3 | 4 |
| −200 | · | · | 3 | 1 | 1 |

The three to do first, if a street at a time: above Clarence Hill (−500 to −400, 500 to 700), Above Town's upper side (−600 to −400, 0 to 200), Kingswear's hill (100 to 300, −100 to 100).

### Roofs, doors, storeys, feet

| Measure (built) | Count |
| --- | --- |
| Roofs in play | 2,032 gabled, 632 hipped, 157 flat |
| **Flat-topped outlines left**, no landmark | 147: 51 are garages. By size: 29 under 30 m², 22 of 30 to 60, 12 of 60 to 120, 8 of 120 to 200, 40 of 200 to 400, 36 over 400 m². In the two towns 19 that are no garage; the largest 2478 (568 m²), 3082 (461), 2907 (453), 2892 (438), 2436 (405), 2888 (378), 3083 (345), 2646 (332), 2644 (328), 2418 (305) |
| Buildings with a wall on a street (3 m or more) and **no door on it** | **133 of 1,057**: Dartmouth 54, Kingswear 36, elsewhere 43; 23 of them listed |
| Buildings of 40 m² and over with **no door on any wall** | **1,091 of 2,012**: Townstal 458 of 650, Dartmouth 200 of 691, Kingswear 88 of 156 (D217 knows of these; this is the count) |
| Storeys in Dartmouth | one 140, two 484, three 359, four 25, five 2 |
| **One row of windows under eaves 4 m or more over the floor** (room for two rows of a low storey) | **202**; 33 in the two towns |
| Houses whose floors our own data counts as two, drawn with one row | 38, nearly all at Townstal |
| **Wall's foot wrong** (the sunken audit's own figures) | 139: 4 with a door under the ground, 51 with turf over what is drawn clear, 88 showing under 1.8 m of wall. Kingswear 27, Warfleet 24, Townstal 21, Kingswear's edges 19, Dartmouth 19, upper Dartmouth 18, the north 11 |
| **Long outlines on level ground drawn as one house** | **268, 6,050 m** (`tools/review12/level.ts`): section 9 |
| **Hipped roofs that break at an inner corner** | **81**: 34 with a slope open to the sky from the yard, 73 with a slope nearly upright, 2 m² or more of either (`tools/review12/holes.ts`; H-5) |
| Stacks on the towns' pitched houses of 40 m² and over | one on 603 of 828, two on 187, none on 37 |

## 3. The towns, place by place

At most three faults a place, the worst first. **[a]** which a resident would call wrong; **[m]** still reads as a model. How known in brackets; size last.

| Place | What is good | What is wrong first |
| --- | --- | --- |
| **The Butterwalk and Duke Street** | The Butterwalk and the hotel beside it (`butterwalk_perch`) | 1. **[m]** The white corner house k2898 (−398, 401) is one coat, one roof, one window eleven times (seen), S. 2. **[a]** The arcade beside the Butterwalk, k2857 (−414, 381): a flat box 29 m long (R-47; seen, `c_hall`), S and a bake. Nothing third |
| **The Quay and the Boat Float** | The best street in the game (`quay_perch`) | 1. **[m]** Three stacks to be seen on ten houses of coal fires (seen; H-11), M, a bake. 2. **[m]** k2980 and k2978 (−362, 356 and 364): our data counts three floors, two are drawn (built), S |
| **Fairfax Place, Lower and Higher Street** | Every shop its own front; slate and paint mixed (`oldtown_foot`, `oldtown_perch`) | 1. **[a]** k3083's 48 m wall (H-3). 2. **[a]** k3082 (−320, 291), 461 m² of flat roof in the oldest streets (R-28; seen, built). D96 keeps it for now |
| **Bayard's Cove** | The best row for truth: every house different, every difference from a source (`bayards_perch`, `c_listed_a`) | Nothing that a resident would name first. **[m]** The hill houses straight behind are plain boxes and show it up (seen; H-2) |
| **Foss Street, the Pannier Market, Market Street** | The market, stone and court (`foss_perch`) | 1. **[m]** Yards behind Foss Street are one grey floor: no wall between two houses (seen; H-2), M. 2. **[a]** The Market Inn, k2719 (−459, 402), has no front door (built), S |
| **Anzac Street, Smith Street, St Saviour's** | The church from any side (`smith_perch`) | 1. **[m]** k2911 (−394, 301): a gable of slate from ridge to pavement, six small sashes in rows (`smith_foot`; seen). Our own note has slate on upper floors (`docs/1967/fabric.md`), S |
| **The South Embankment, café to Lower Ferry** | The timbered houses, the red bank-like front, the café | 1. **[a] [m]** **k3083 (−320, 300)**: the blank slab, 13.3 m high, one small window (`look_slab`, `sembank_perch`; seen, built), S (the walls only: D96 keeps its roof). 2. **[m]** k3082's front beside it is flat, with a plank for a door (`look_slab`), S |
| **Mayor's Avenue, the North Embankment, Coronation Park** | The red store k3092, the gabled stores k3000, k3024 on the corner | 1. **[a]** **The works of 1967 are cottages**: 5317 to 5321 (−273, 583 to 710) have cream paint, sashes, front doors and a chimney (`nembank_perch`; H-9), S. 2. **[a]** Flats k2892 (−395, 739) and k2888 (−395, 679), flat, 40 m (R-44), M, a bake |
| **Victoria Road, market to Ford** | The ruled terraces: doors, stacks and paint house by house (`victoria_perch`) | 1. **[a]** **Three great flat roofs** on the north side, k2478 (−592, 392; 568 m²), k2436 (−613, 356; 405), k2502 (−576, 372; three storeys) (`t_low`, `victoria_perch`; R-44, R-45), M, a bake. 2. **[m]** The Seale Arms, k2569 (−543, 380): an inn with three house doors (`c_street_a`; H-10), S. 3. **[m]** Behind the terraces, one lawn (H-2) |
| **Clarence Street, Clarence Hill, Mount Boone** | The street's own fall; the glass-roofed works (`clarence_perch`) | 1. **[a]** **k2646 (−498, 516), five storeys and flat, with k2644 beside it**: the tallest block in the valley (R-44; `foss_perch`; in hand, `blocks`), a bake. 2. **[m]** The hill between the houses is bare, with grey teeth where shelves were cut (H-2, H-12). 3. **[m]** k2656 (−467, 570): a slateless facet in its roof (`look_hip_a`; H-5) |
| **Above Town, Crowthers Hill, the upper rows** | The stepped terraces, a coat each (`look_crowther`) | 1. **[m]** **The slope below them, some 100 by 60 m, has nothing on it** but trees and one washing line (`s_southford`, `look_crowther`; H-2), M. 2. **[a]** The run of ten all white and all alike in a row that is otherwise painted (`look_crowther`), S |
| **Newcomen Road, Southtown** | Newcomen Road from the pavement | 1. **[m]** **Three storeys of slate with four small sashes, twice**, at (−302, −70) and (−302, −63), k3278 and k3279 (`newcomen_perch`; seen, built), S. 2. **[m]** k3278's hip has a crease at its corner (seen) |
| **Warfleet** | The cove from the water; the house and walls on the point | 1. **[m]** Houses on the road, k3595 and k3600 (−129 and −120, −433 and −440): three storeys over the road and no door on it (built; `warfleet_perch`), S. 2. **[m]** 24 houses short of wall at the foot (O-71) |
| **The castle and St Petrox** | One of the five best (`castle_perch`) | Nothing to add to what is in hand (E-28) |
| **Sandquay, the Higher Ferry, the Floating Bridge** | The yard at work | 1. **[m]** k3150 (−323, 988) and k3019 (−333, 1041) over it: long sheds with sashes, 32 m, no door (`sandquay_perch`; H-1). The inn is in hand (R-38) |
| **The College** | The front, from the river to 100 m (`college_perch`) | 1. **[m]** At the terrace's foot the arches are pads of grey plaster, and the ashlar is drawn lines (`college_foot`; the windows are in hand), S |
| **Noss, Old Mill Creek** | The slip, crane and hull | The sheds' blank boxes are in hand (`noss_perch`, `mill_perch`). 2. **[m]** The creek's black sheds have flat lids with a stray ridge tile, S |
| **Kingswear: the Square, Fore Street** | The hotel and its lantern; the post office's corner (`kwsquare_perch`) | 1. **[m]** The hotel's foot on the river side is **bright oval pebbles** (`kwstation_foot`; H-13), S. 2. **[m]** k3509 (48, 17): three pediments on a house with no door on it and a slateless facet in its roof (built, H-5; seen from the front only), M |
| **Kingswear station** | The goods shed, platforms, wall and yard | Nothing first; the terrace over it is one height for 80 m (`kwstation_perch`), and may be right |
| **The Yacht Club and the Priory** | **The Priory's walls and stacks are what the rest of the town wants** (`priory_foot`, `priory_perch`) | Nothing |
| **The Contour Roads** | The painted terrace on its wall (`contour_perch`) | 1. **[m]** The terrace k3646 (255 to 312, 199 to 252): **13 houses of four storeys, 4 front doors** (built), S. 2. **[m]** A stone slab of a house alone on the grass over the road, no path to it (seen; H-2) |
| **Spittis Park** | **The only houses in the game with bays, porches, paths, steps and a front wall each**, and it is the best new street (`spittis_perch`) | 1. **[m]** The front walls and steps are plain grey card near to (`spittis_foot`; H-16), S |
| **The church and the hill above it** | Walls along the road and plots in rows (`kwhill_perch`) | 1. **[m]** k3490 (107, −35) and its like: one row of five sashes, no door (seen, built; H-4, H-8), S. 2. **[a]** The almshouses' brick heads over nothing (`look_hip_f`; H-17), S |
| **Upper Dartmouth (to e = −1000)** | The two long terraces at Ford's head | 1. **[a]** k2095 (−922, 331), four storeys, flat, stone (`upper_perch`), M. 2. **[m]** Long hipped sheds with one stack (H-1) |
| **Townstal** | The lie of the roads | 1. **[a] [m]** **An estate of family houses reads as a barracks** (`estate_perch`, `townstal_perch`; H-1, H-4, H-8), L. 2. **[a]** An industrial estate and a school of the 1970s (`look_industry`, `look_schools`; H-7), S, a bake |

**The side walls (the newest sitting), as a stranger:** they convince. I did not notice them, which is right. The one that fails is the largest: three small openings in k3083's 48 m do not make a wall of it (`first_boat`).

## 4. Every class of building, near to

| Class | A good one | A poor one | What separates them |
| --- | --- | --- | --- |
| Listed town house | k3283, Bayard's Cove (`c_listed_a`) | k2482, Victoria Road: five equal sashes and no door | The good one has a thing of its own on it (a bay, a gable, two doors in a pair) |
| Unlisted, a ruled street | The row behind the Seale Arms (`c_street_a`) | k2446: two rows of square windows, no door in sight | A door |
| By its number | k2360 (−677, 430) is the common case: six sashes high on a wall of two storeys, one stray below (`c_number_b`) | k1300, Townstal (`c_council_b`): **eight small windows at the grass and three metres of blank wall over them** | Nothing was decided |
| Shop by rule | k3064 (`c_shoprule`): stall risers, blinds, the name over the door | The arcade, k2857 (`c_hall`): one shop four times | Width |
| Shop with a record trade | k2721, radio and television | k2702's side: twelve equal sashes to a yard | The side has no shop in it |
| Inn | The Ship in Dock (`c_inn_b`) from the corner: a good house | **The same, as an inn**: no door on it anywhere (built); the Seale Arms has three | A board is all that makes an inn |
| Church, chapel | The Flavel church, k2932 (`c_church`): **the best near building in the game that is not timbered** | The Foss Street chapel, k2749: two round windows in a rendered wall | Depth: buttress, reveal, coping |
| Warehouse | The gabled stores k3000 (−350, 580) with their hoist doors (`t_garages`) | The paint works of 1967, k5317 and k5318: cottages (H-9) | Its doors |
| Sheet-iron shed | The glass-roofed works, Clarence Street | k2882 (`c_shed`, `t_yard`): mint green, no door, no gutter | Known |
| Garage | The recast ones on Mayor's Avenue | Those by the number: a box, a lid | – |
| Villa | Spittis Park | **k2327 (−718, 570)**: sky through its roof (`c_villa`) | H-5 |
| Terrace on a slope | Above Town (`look_crowther`) | k2541's back (`c_terrace`): good too | The step |
| Terrace on the level | Victoria Road's | Townstal's (H-1) | The rule asks for a fall of 1.8 m |
| House at the tide | Southtown's river walls (`warfleet_perch`) | My eye on k3237 fell under the ground; not judged | – |
| House on a cut shelf | k3412 (`c_shelf`): sits well on its road | Those under Spittis Park: grey teeth behind (`spittis_perch`; H-12) | A wall at the cut |
| School | Not judged near: my eye for k2447 landed behind a wall | k726 (−1695, −119): a flat stone box of house windows (`look_schools`) | – |
| Hotel | The Royal Castle (`butterwalk_perch`) | The Royal Dart's foot (H-13) | – |
| The garrison's own | The watchtower at the station (`look_garrison`): braced, roofed, read at once | None found | – |

**Parts, town-wide**

| Part | Verdict |
| --- | --- |
| Chimneys | Good shafts, pots and aerials; **too few, and always at one end** (H-11) |
| Dormers | Good where a listed line asks; no unlisted house has one. `fabric.md` guesses one in ten of the tall fronts |
| Bays, porches | The same: on listed lines and Spittis Park. The ruled streets have flat fronts |
| Eaves, gutters, pipes | Good near to, everywhere |
| Wall meeting ground | Good on streets (a plinth, a pavement). On a hill a hard green edge (known) |
| Roofs meeting | **No valley on any unlisted house**: an L is one ridge or a folded hip (H-5) |
| Garden walls, back yards | Kingswear's roads and Spittis Park. **Dartmouth has none by rule** (H-2) |
| Outbuildings | A few sheds. No wash-house, privy or lean-to behind a terrace |

**The same places on Smooth and on Ultra.** Six places at three distances on Smooth, six perches on Ultra. The buildings are the same buildings on all three: nothing I rank below is better or worse for the preset. Smooth loses some gutters, pots and roof tones with distance and keeps the shapes (`smooth_foss_perch`); from the air its hills are the same pale boxes (`smooth_victoria_far`, `smooth_clarence_far`). Ultra adds shade, not buildings (`ultra_foss_perch`, `ultra_victoria_perch`).

## 5. By evening and by night

Six places, on foot and from a perch, at File 4's hour (`eve_*`) and File 6's (`night_*`). My eye for Bayard's Cove on foot landed on a roof and is not used.

| What | Evening | Night |
| --- | --- | --- |
| Lit windows | Good: warm, about one in three, bars showing (`eve_victoria_perch`) | **One flat near-white pane, every one alike**: no curtain, no lamp, no yellow one and no dim one (`night_victoria_perch`, `night_butterwalk_foot`). The Royal Dart's panes are amber, and look like rooms (`night_kwsquare_perch`) |
| Roofs against the sky | Very good: aerials and stacks on the skyline | Good on the skyline. Inside the town roofs and ground are one black |
| Shop glass | Dark, or lit through (`eve_butterwalk_perch`) | The fishmonger's is a solid white slab with nothing in it (`night_butterwalk_foot`); its neighbours are black with their goods just showing |
| Landmarks | The hotel, the Cove and the College read | The Royal Castle reads by its bays. **The Butterwalk and the Pannier Market are black boxes** (`night_butterwalk_perch`): the two best buildings of the old town have no light on or in them |
| The river | – | Bayard's Cove with its lamps in the water is the best night picture in the game (`night_bayards_perch`) |

## 6. The sittings' own lists, with a verdict on each

| Thing | Where | Who said so | Verdict |
| --- | --- | --- | --- |
| Goods in shop windows are bright flat tiles | Foss Street's corner, the arcade | houses, houses2 | **Worth doing now** (drawing): halve their colour. It is the loudest thing in Foss Street (`c_hall`) |
| A big plain gable in Southtown | k3279 (−302, −63) | houses | **Now** (drawing): paint or rubble, slate on the upper floor only |
| The Pannier Market's roof is plain | (−474, 396) | houses | Leave. It is right as it is (`foss_perch`) |
| Dotted seam on rubble, Clarence Street | – | houses | Mended; not seen |
| Lawns meet a wall's foot in a hard edge | The hill, everywhere | houses2 | In hand in part (`blocks`); H-2's wall or bed at the foot is the lasting cure |
| Pavement stops short, loose kerbs | The market's corner (−480, 385), the Flavel church, Clarence Street | houses2 | **Now** (drawing): slabs lie alone on the ground in seven of my pictures (`c_church`, `c_hall`) |
| Bins and railings walked through | – | houses2 (D320) | Leave (open) |
| Blank side walls | Fairfax Place, k3083 | storeys, sides | **Now**, the walls only (H-3) |
| Flat grey roofs of sheds and garages | Victoria Road | storeys | Better since `sides`; the shapes are the fault now (H-6) |
| No front door on No. 1 Market Street | k2719 (−459, 402) | storeys | **Now** (H-8, H-10) |
| Shop doors moved a bay | – | storeys | Leave: `sides` looked, nothing to mend |
| Shelves cut for old eaves | The hill | storeys (D342) | Leave; H-12 is what shows |
| Guessed forms R-11, 12, 13, 15, 54 | Mayor's Avenue, Higher Street, Flavel Street, Warfleet | was67 | They read well: the red store and the gabled garage are the best things on Mayor's Avenue. Leave till the town answers |
| Mint-green sheds | k2882, k2883 | sides | In hand (`blocks`). It is the brightest roof in the game (`t_yard`) |
| Grey facets in the timbered fronts' valleys | South Embankment | sides | In hand (`blocks`); seen only from above |
| 48 m of one render | k3083 | sides | H-3 |
| Long pale rows of one paint | Above Town's west end (`look_crowther`) | sides | In hand (`blocks`) |
| Moss on paved yards | (−354, 580), Mayor's Avenue | sides | In hand (`blocks`; `t_garages`) |
| One end wall slate all the way | Clarence Hill's first terrace | sides | **Now**, with k2911 and k3279 (H-14) |
| Pitched roofs for flat blocks | k3083, 3082, 3077, 2646, 2644, 2478 | sides | 3077, 2646, 2644, 2478: in hand (`blocks`). **3083 and 3082: leave** (D96) |
| Sheds and boathouses without openings; hotel, club, school, chapel; the castle at 6 m; the College's windows | – | fronts | In hand (`bays`); not judged |
| Which house had which trade | – | trades (D352 to D355) | For the town |
| Retaining walls with steps, South Ford Road | (−860 to −480, 255 to 300) | the record, R-70 | **With a bake**, as the first length of H-2 |
| The old workshop's Gothic door; a members' plate on the Cherub | Beside k2821 (−427, 391); Higher Street | the record, R-34, R-60 | **Now**, small (drawing). I did not look at either near to |
| The castle's ruined curtain wall | (489, −685) | the record, R-68 | Leave: solid, and beyond where File 6 looks (D124) |
| No. 36 Newcomen Road's side; slate on listed lines | k3356 and others | the record, R-36, R-37 | Built by `storeys` where it could be |
| Kingswear houses not on the sheet of 1960 | k3761, 3763, 3757, 3781, 3774, 3480 and ten uphill | the record, R-61, R-62 | Leave till D338's answer is carried out |

### The record's guessed rows: one question each, to be answered from memory

| Row | The question |
| --- | --- |
| R-27, Dartmouth Court | "On Lower Street by the ferry, where Dartmouth Court is: was that a works, a garage or houses when you were young?" |
| R-28, the supermarket | "What stood behind the Quay before the supermarket: shops, a yard, or houses?" |
| R-42, Nos 31 and 33 Crowthers Hill | "Is there a pair of houses on Crowthers Hill with the upstairs held up on posts? Above or below the bend?" |
| R-43, the big building on Crowthers Hill | "Were there flats on Crowthers Hill in the 1960s, or cottages all the way up?" |
| R-44, the flats | "Which of these was not there in 1967: the tall flats above Victoria Road, the ones at Roseville Street, the ones on Higher Street?" |
| R-45, the laundry | "Where on Victoria Road was the steam laundry, and did it have a chimney?" |
| R-46, the old Grammar School | "Where did the Grammar School stand before the landslip, and could you see it from the river?" |
| R-47, the arcade | "What was next to the Butterwalk where the arcade is now?" |
| R-55, Warfleet | "Which houses at Warfleet are new since you were a child?" |
| R-64, two blocks in Kingswear | "Coming up from Kingswear station, were the big flat-roofed buildings there in 1967?" (k3787, k3782 at (189, 115), (208, 93)) |
| R-66, Townstal | "Do you remember the toll cottage on Townstal Road, and which side it was?" |

And three this review adds:

1. "The tall plain building on the Embankment, across the side street from the timbered houses (k3083): what was it in 1967, and had its end wall windows?" (H-3)
2. "Which roads at Townstal were built by 1967?" (H-7)
3. "Behind the houses on Above Town, was the slope gardens, allotments or rough grass?" (H-2)

## 7. How it runs

**I did not get a budget run of my own.** `tools/budget.cjs` waited its turn for the machine's one browser for half an hour, started once and gave way. The totals below are agent `bays`' of 25 December (`reports/agents/bays.md`), taken after its merge; the shares are worked from the last run kept by scene group (`docs/perf/tilebox-after-*.json`, 12 December), before the last sittings, so they are a little low.

| View | Smooth, M triangles / cap | Free | Buildings' share | Balanced / cap | Free | Buildings' share |
| --- | --- | --- | --- | --- | --- | --- |
| The town's roofs | 3.55 / 3.65 | 0.10 | 14 % | 8.59 / 8.80 | 0.21 | 17 % |
| The Lower Ferry | 4.05 / 4.15 | 0.10 | 14 % | 8.49 / 8.75 | 0.26 | 17 % |
| File 1's opening | 4.03 / 4.20 | 0.17 | 12 % | 11.47 / 11.65 | 0.18 | 14 % |
| File 6's opening | 3.93 / 4.05 | 0.12 | 14 % | 13.70 / 13.90 | 0.20 | 13 % |

- "Buildings" here is `buildings` (walls), `roofscape`, the landmarks' meshes, the station and the two clubs, over all passes. **Of every seven triangles drawn, one is a building's**, and half of those are roofs, stacks and pots.
- **The tightest cap is not a view's but the title's on Smooth** (`gate`): 7,683,944 vertices of 7,730,000, so **46,000 free**, and 55 programs of 56. The landmarks' mesh is a few dozen triangles under its 55,000.

**What my findings would cost** (inferred, from the pieces an unlisted house has; nobody has built them):

| Finding | Cost |
| --- | --- |
| H-3, H-4, H-8 (painted doors), H-9, H-12 (colour), H-13, H-14, H-15, H-16, H-17 | Next to nothing: the wall's shader or a paint, no new program. A door near to has a few near pieces |
| H-6, H-7 | Saves a little |
| H-5 | Two to four slopes a house: about 1,000 triangles in all |
| H-11 | About 40 to 80 triangles a stack; 500 stacks are 20,000 to 40,000, so 60,000 to 120,000 vertices. **Over the title's cap on Smooth**, unless the far pots are left out there |
| **H-1** | 851 more houses at 150 to 200 triangles: 0.13 to 0.17 M triangles, 0.3 to 0.5 M vertices. **It does not fit the title's cap on Smooth as that stands** (4 to 6 per cent over the whole). Little of it is in the four views, since two thirds of the houses are at Townstal. Either the cap is raised on purpose, or the Townstal houses are built plain on Smooth (no pots, gutters or party walls), which I would try first |
| H-2 | Paint: nothing. Walls: about 12 triangles a length; a kilometre of them is small beside a tree |

## 8. The findings, ranked

By how many buildings each touches, how soon it is seen, and what it costs. **D** drawing only, **B** wants a bake.

| # | Finding | Which question | How known | D or B | Size |
| --- | --- | --- | --- | --- | --- |
| **H-1** | **A terrace on level ground is drawn as one long house.** 268 outlines, 6,050 m, that would be 1,119 houses: 177 at Townstal, 26 in upper Dartmouth, 65 nearer. One roof, one stack, often no door (`townstal_perch`, `estate_perch`, `sandquay_perch`). The rule that cuts a terrace into houses asks for a fall of 1.8 m along it (`MIN_FALL_M`, `src/render/fabric/terrace.ts`), except at Kingswear, which is given `level` (`src/render/dart.ts`, `terraceOf`). To do: give `level` everywhere, first where the town's grids do not matter | 2, 3 | Seen, built (`level.ts`) | B | M |
| **H-2** | **Dartmouth's houses have no yards, walls or gardens.** Behind Victoria Road, Foss Street and Clarence Hill, and all the slope under Above Town, is one dark green or brown cloth (`above_perch`, `s_southford`, `clarence_perch`). Kingswear has walls along three roads and plots in rows, and looks lived in for it (`kwhill_perch`, `priory_foot`). Our own note has walled yards and terraced gardens (`docs/1967/fabric.md`). To do: Kingswear's garden paint on Dartmouth's slopes; then a wall between two houses of a row, from the back wall outward, by rule | 2 | Seen, read | D for the paint; B for walls | L (M for the paint) |
| **H-3** | **A blank slab in the middle of the waterfront**: k3083 (−320, 300), 48 by 7 m and 13.3 m high. Its river end (7.4 m wide, about 100 m²) and one whole long side are bare rubble with a few small openings: 55 m of wall as blank as any in the two towns (`look_slab`, `first_boat`, `sembank_perch`). **Its shape and flat roof are decided and stay**: File 1's nest is on that roof and the first picture of the game is taken behind it (D96, the owner, 23 December). To do, on the walls only: coat the river end as the front is, with sashes and a string at each floor; and ask what it was | 1, 2 | Seen, built | D | S |
| **H-4** | **Two-storey houses with one row of windows.** 202 houses stand 4 m or more from floor to eaves and have one row, because a second row wants about 5.1 m at the default storey of 2.8 m (`rowsUnder`, `src/render/fabric/streetFit.ts`). The windows then sit at the grass under blank wall (`c_council_b`, `c_number_b`). Our own data counts two floors on 38 houses drawn with one. To do: for a house with no street's rule, let the storey go down to 2.4 m when that makes two; use the data's count where it has one | 2, 1 | Seen, built | D | S |
| **H-5** | **Roofs that break at an inner corner.** A hipped outline with an inner corner is given one straight ridge (`hipRidge`, `src/render/dart.ts`). Two things follow. (a) On **34 houses** (26 of them east of e = −720; 11 with 10 m² or more) a slope leans out over the yard: from above the roof looks whole, from the yard its back is not drawn and **the sky shows through** (`c_villa`, k2327 (−718, 570)). The largest by the builder: k3024 (−338, 588) on Mayor's Avenue, 54 m²; k2939 (−370, 714); k3506 (51, −493); k3262 (−288, −72); k2263 (−473, 128). (b) On **73 houses** a slope stands nearly upright and has no slates, a smooth dark facet (`look_hip_a`, k2656; `look_hip_e`, k1965). 81 houses have one or the other. Also 126 houses of L or T plan are one ridge with no valley. **One of the open roofs has been seen so (k2327) and two of the facets; the rest are the builder's figures, to be looked at from the yard before anything is done.** To do: cut an L into its two ranges before the roof is chosen (the parts of `KINGSWEAR_HOUSES`, by rule) | 2 | Seen on three (one open, two facets); the counts built (`holes.ts`) | B | M |
| **H-6** | **Today's flats stand over the old town**: k2646 (−498, 516), five storeys, 14 m, flat, with k2644; k2418 (−621, 322), four, 14 m; k2907 (−405, 183); k2892 (−395, 739); k2888 (−395, 679); and the great flat roofs k2478, k2436, k2502 on Victoria Road (`foss_perch`, `t_low`, `victoria_perch`). R-44 has most of them, undated. **Agent `blocks` has 3077, 2646, 2644 and 2478 in hand** (date first, then pitched ranges). To do: the same for the five it was not given, 2418 first; and if 2646 proves later than 1967, open ground serves the skyline better than a pitched roof on five storeys | 1 | Seen, built; the dates inferred | B | M |
| **H-7** | **An industrial estate and schools of the 1970s stand at Townstal**: k1308 (−1667, 404; 2,743 m²), k1340 (−1600, 427; 1,119), k1322, and k1507 (−1559, −183; 3,793), k726 (−1695, −119; 645): house windows in rows on sheds 60 m long (`look_industry`, `look_schools`). `docs/1967/layout.md` dates the estate "1972 and later" and the Milton Lane schools 1974, and leaves both in because they were not traced. Which outline is which, I inferred from the place. To do: take the five out, to field | 1 | Seen, built, read; the match inferred | B | S |
| **H-8** | **Most houses have no way in.** 1,091 of 2,012 buildings of 40 m² or more have no door on any wall; 133 of the 1,057 with a wall on a street have none on it, and 23 of those are listed. D217 left this out for want of somebody to look. To do: every house without a door gets one, on the wall nearest a road or path, where the ground allows | 2 | Built; seen (`contour_perch`, `c_inn_b`) | D | M |
| **H-9** | **1967's own works are drawn as cottages.** The paint works, the works shed and the long store on the North Embankment (k5317, 5318, 5320, 5321; (−273, 583 to 710)) have cream paint or hung slate, sashes, front doors on three and a stack on three (`nembank_perch`). To do: brick or sheet, wide doors, metal lights, no stack (the kit of `was67` has all of it) | 1, 2 | Seen, built, read (`BUILDINGS_1967`) | D; B for the stacks | S |
| **H-10** | **An inn is a house with a board.** The Market Inn, k2719, and the Ship in Dock, k3139 (−303, 710), have no door; the Seale Arms, k2569 (−543, 380), has three front doors in a row (`c_street_a`, `c_inn_b`). To do: one front for an inn: a wide door, a lamp, two broad windows with frosted lower panes; for the eight on `INN_BOARDS` | 1, 2 | Seen, built | D | S |
| **H-11** | **Too few chimneys.** Of 828 pitched houses in the towns, 603 have one stack at one end and 37 none. Our own table has a stack on each party wall and on gable ends, "almost every house". It shows most on the Quay (`quay_perch`). To do: a stack at both ends of a ridge over 7 m, and one on the listed houses that have none (22 lines, some of them garages and halls) | 1, 2 | Built, seen, read (`docs/1967/fabric.md`) | B | M |
| **H-12** | **Grey teeth on the hills**: where the ground was cut for a house, the cut is a row of sharp grey facets (`spittis_perch`, `clarence_perch`, `kwhill_perch`). To do: the hill's own earth and grass on them, or a rubble wall along the shelf's back | 2 | Seen | D for the colour | S; M for the wall |
| **H-13** | **The Royal Dart Hotel stands on oval pebbles**: yellow, brown and blue ellipses on dark mortar, at its foot on the river side (`kwstation_foot`). They are `stoneTex()` in `src/render/rdyc.ts`, 256 by 128, which draws every stone as an ellipse; the Yacht Club's stonework has the same picture. To do: squared blocks with a joint, in that one function (no new material) | 2 | Seen, read | D | S |
| **H-14** | **Slate from ridge to pavement**: k2911 (−394, 301), k3278 and k3279 (−302, −70 and −63), the end of Clarence Hill's first terrace (`smith_foot`, `newcomen_perch`). Our note hangs slate on upper floors. To do: a wholly slate side is slate above the ground floor, by rule | 1, 2 | Seen, read | D | S |
| **H-15** | **Every lit window at night is one flat near-white pane**, and a lit shop is a white slab (`night_victoria_perch`, `night_butterwalk_foot`). File 6 is played under it. To do: by the window's own number, one in three drawn curtains in a colour, one in four dimmer, the rest the Royal Dart's amber; goods as shapes against a shop's light; a lamp under the Butterwalk's arcade | 2 | Seen | D | S |
| **H-16** | **Spittis Park's front walls, gateposts and steps are plain grey** near to (`spittis_foot`), on the best new street in the game. To do: a rendered or rubble face and a coping line | 2 | Seen | D | S |

| **H-17** | **Brick window heads with no window under them**: Sarah Roope's Almshouses, k3504 (61, 5), Kingswear, on the upper road's side: five red strips on bare wall, two of them cut off by the road (`look_hip_f`). `brickHeads` (`src/render/fabric/listed.ts`) lays a head at every bay of every storey and does not ask where the road is, or whether the wall has the window. One other line uses it (its front only). To do: ask the wall which windows it drew | 1, 2 | Seen, read | D | S |

### My five to do first

1. **H-3**, the slab: walls only, no bake, and it stands in the middle of the river front.
2. **H-4**, the missing row of windows: one rule, 202 houses, no bake.
3. **H-9 with H-10**, the works and the inns: a dozen named buildings that a resident knows, no bake but for three stacks.
4. **One bake for H-7 and H-5**, beside `blocks`: take out the five of the 1970s, and mend the 81 roofs.
5. **H-1**, the level terraces.

H-2 is the larger prize and the larger job. Its first step, Kingswear's garden paint on the slope under Above Town, could go beside any of these.

## 9. The one systematic change

**Cut a long outline into its houses on level ground as on a slope.** One word in one place: `level`, which `terraceOf` in `src/render/dart.ts` gives to Kingswear alone, given to the whole play area.

- **What it touches** (`tools/review12/level.ts` asks the game's own `planTerrace`): **268 outlines become 1,119 houses.** That is 851 more houses than are drawn there today, each with its own roof, stack, walling and coat of paint. 164 of the outlines are among those with a single row of windows, and 24 are flat-topped.

| Where | Outlines | Length | Houses made |
| --- | --- | --- | --- |
| Townstal and the hill, e < −1000 | 177 | 4,194 m | 773 |
| Upper Dartmouth, −1000 to −720 | 26 | 534 m | 99 |
| Everywhere nearer | 65 | 1,322 m | 247 |

- **What it does not do by itself:** give a house a second row of windows (H-4) or a door where there is no street (H-8). The three together turn the barracks into an estate.
- **What it wants:** a bake (each roof has its own height and stack), Files 1, 2, 4 and 6 flown again, and a look at the 24 flat-topped ones, some of which are flats and should stay whole. Start with e < −1000, where no file plays (inferred: I did not fly them).
- **What it costs:** more vertices than Smooth has free at the title (section 7). That is the price to settle before it is begun: plain houses for Townstal on Smooth, or a higher cap. The bake takes the same houses either way.

## 10. The five best buildings in the game

1. **Dartmouth Castle**: the red stone at the corners, the battlements, the turret and the church behind it (`castle_perch`).
2. **The Royal Naval College**, from the river to the parade ground (`college_perch`).
3. **The Flavel church**, k2932: buttresses, tracery, crested ridge (`c_church`).
4. **Bayard's Cove's row**, k3283 and its neighbours: six houses, six characters, each from its entry (`c_listed_a`).
5. **The Butterwalk**, with the Royal Castle Hotel beside it (`butterwalk_perch`).

A sixth, because it shows the way for houses with no list entry: **Spittis Park** (`spittis_perch`).
