# The plan of 1967: what stood where in June 1967

Work of the layout agent (branch `agent/layout`). The town is drawn from today's OpenStreetMap and LiDAR, so its
plan is today's. This file says, place by place, what stood there in June 1967, how sure we are, and what the game
now draws. Positions are the game's local metres (e east, n north of the Royal Dart Yacht Club).

## The evidence, and how it was read

**The main new source is a map.** The National Library of Scotland's georeferenced tiles are served from a public
bucket (`mapseries-tilesets.s3.amazonaws.com`) that answers from here even though the NLS viewer does not. Three
layers cover Dartmouth:

| Layer | What it is | Date for Dartmouth (as read) |
| --- | --- | --- |
| `os/britain10knatgrid` | Ordnance Survey 1:10,560 ("six-inch"), National Grid sheets, 1940s–1970 | **About 1960.** It shows Mayflower Close, Victory Road, Townstal Crescent and Townstal Pathfields (absent from the 1:25,000 below) and Philip & Son's shipyard sheds still standing at Sandquay (cleared for the marina between 1958 and 1965); it does not show College Way (1969). The sheet's printed edition date is not on the tiles. |
| `os/25000` | OS 1:25,000 Provisional Edition, 1937–61 | 1950s: Britannia Avenue's estate is there, most of today's northern and western Townstal is not |
| `25_inch/devon2nd` | OS 1:2,500 County Series, second edition | About 1904; useful for the Kingswear yard's structure (turntable, signal box, station jetty) but misregistered by tens of metres here |

The tiles were resampled into the game's frame with a linear fit to the twelve reference landmarks in
`public/geo/features.json` (residual 0.15 m); roads and buildings drawn on the old sheet then line up with today's
data to within a few metres. Each of today's 2,600 buildings in the area was scored by how much of its footprint is
inked on the c. 1960 sheet: 449 lie on blank ground. **A building missing from the c. 1960 sheet is not proof that it
is later than June 1967**: the years 1960–67 were busy ones for council housing. Removal therefore needs a second,
dated source as well (below). Nothing from the maps is copied into the repository; they were read for positions.

**Dated sources.** The verified research in `reports/Dartmouth and the Dart in 1967.md` (DHRG's *Up the Hill to
Townstal*, the shop and pub spreadsheets, Wikipedia, listings); the Devon Historic Coastal and Market Towns Survey
(read in full for this work: [PDF](https://dartmouthplan.org/wp-content/uploads/2021/07/J3-Devon-Historic-Coastal-and-Market-Towns-Survey.pdf));
and construction age bands from Energy Performance Certificates, seen as search-result summaries of
housemetric.co.uk pages (the site itself is outside this session's network). EPC bands break at 1966/1967 exactly
("1950–1966", "1967–1975"), but each is an assessor's estimate: one band is weak evidence, several on a street agree.

**Not reached.** The DHRG site now answers with a bot challenge to every request, the Wayback Machine, Britain from
Above, Historic England, Francis Frith, Geograph, Kingswear Historians and Wikimedia Commons were blocked or
challenged, and no 1960s aerial photograph of the town was seen.

## 1. Kingswear: the railway's ground (backlog E-8)

*Confidence: high that it was railway ground with idle sidings in June 1967; medium for the track plan (a c. 1960
map, sidings not proven in place in 1967); low for wagons.*

- **What the c. 1960 sheet shows.** The running line hugs the river from the station north-north-east to Waterhead
  viaduct. East of it, between the station and Waterhead Creek, a fan of sidings runs north-east from about
  (140, 165) to a **turntable at about (233, 246)**, about 12 m across, with carriage sidings beyond it towards the
  creek (about n 330). West of the running line, from the station to about n 230, the river edge is a straight wharf
  with sidings along it; north of that the shore is a beach with groynes. Today's car park lanes lie on the sidings'
  alignments, and today's shore is the 1960 shore: the marina's pontoons are all in the water.
- **Dates.** Wharf closed to freight 4 May 1964; goods traffic withdrawn 14 June 1965; land sold for a marina after
  the Dart Valley Railway's purchase on 30 December 1972; Darthaven Marina Ltd incorporated 11 September 1975
  ([Wikipedia: Kingswear station](https://en.wikipedia.org/wiki/Kingswear_railway_station);
  [Wikipedia: Dartmouth Steam Railway](https://en.wikipedia.org/wiki/Dartmouth_Steam_Railway)). A pilot who began in
  1967: "that lovely jetty was not finished yet" (DHRG, *River Dart Pilotage*, via the verified report).
- **Assumed.** That the sidings and turntable were still laid in June 1967 (two years after goods traffic ended;
  lifting dates not found), rusty and weedy; a few idle wagons; yard lamps of the usual Western Region kind.
- **As built** (`src/render/layout67/plan.ts`, `index.ts`, `ground.ts`). Today's LiDAR puts the yard's level ground at
  3.5–4 m ODN, in a band 30–70 m wide under the bank below Lower Contour Road, so the sidings stay on that band
  (the sheet's ink is coarser than the tracks' spacing; the number of roads and their exact lines are assumed):
  a wharf siding (118, 160) to (190, 252) with a buffer stop; a turntable road to a 65 ft (19.8 m) pit at (232, 244);
  three carriage and yard sidings fanning north-north-east to about (288, 306), each with a buffer stop; three idle
  opens and a van; five lamps. About 330 m of siding in one merged mesh (one draw call). The area `kingswear-yard`
  removes the 10 marina-era footprints whose centres lie inside it (sheds, the office, the boatyard buildings), and
  its minor service roads, and repaints the drape as cinders. Garden trees are no longer planted on it. Kept: the
  station, its terrace, the Lower Contour Road terraces, the landmarks agent's signal box and DMU, OpenStreetMap's
  running line and platform road.
- **Pictures** (`docs/screenshots/1967/layout/k1–k3_*`, 640 × 360, before / after / after at `?quality=high`).
  Draw calls after, default preset: 406, 449 and 401 at the three views (before: 421 and 444 at the first two; the
  counters move by a few calls between runs as the shadow cascades and culling settle, so the yard's single mesh is
  within the noise). `?quality=high`: 1156, 1200, 1151.

## 2. Mayor's Avenue and the North Embankment (E-11, E-12, E-7)

*Confidence: medium-high for the uses (DHRG via the verified report, the Devon survey); medium for footprints (traced
from the c. 1960 sheet).*

- **The c. 1960 sheet** shows: open ground marked "New Ground" (the car park) north-east of the Royal Avenue Gardens;
  a large building on the Marks & Spencer plot (about −400 to −360, 540–585) where DHRG has the bus depot's ground
  (its building lost in the 1940s; parking until 1995–96); a building at Zion Place where the clinic of 1990 stands
  (the cinema, demolished 1987); and buildings on the North Embankment where today's flats stand: a large block at
  about (−290 to −260, 680–720) (the paint works of 1930–61, Vavasour House's site), a group at about (−295 to −255,
  615–665) (the old gasworks site, the Boatel in the 1960s), a long narrow building against the Embankment at about
  (−262, 560–600) and another at about (−285 to −265, 520–545).
- **The bus park.** The Devon survey: "In 1995 an archaeological excavation of the site of the former bus depot was
  undertaken prior to its redevelopment as a supermarket and flats". The wheels agent's buses stand on that plot.
- **As built** (`BUILDINGS_1967` and `AREAS` in `src/render/layout67/plan.ts`; the buildings go into the 1967 data as
  ordinary footprints, so the town's renderer draws them and the collision bake reads them):
  - **The Cinema** on the clinic's footprint (the clinic is removed by name): gabled along 315°, eaves 9.5 m, ridge
    13 m ODN (assumed; a plain auditorium). Confidence medium.
  - **The bus park**: the Marks & Spencer plot repainted as tarmac; the buses are the wheels agent's. Medium.
  - **The North Embankment**: the paint works as two gabled blocks (−273 to −258, 678–706; −288 to −257, 706–714),
    the corner where a building the data keeps stands (−278, 684) left out; a flat-roofed two-storey building on
    Lee Court's footprint for the Boatel (form assumed, low confidence); a flat-roofed shed on Mayflower Court's
    footprint; a long gabled store on the community greenhouse's footprint. The yards between are tarmac (area
    `north-embankment-works`), and no garden trees are planted on them. Medium.
  - **Left out for want of evidence**: the building the sheet shows at about (−289 to −268, 529–554), where the
    toilet block and the pumping station are today (both removed by name; the ground stays as it is); Kings Quay
    House's site (−309, 641), which may have held a small building on the sheet; E-7 (not attempted).
  - The gazetteer (`src/gull/game/places.ts`) gains *The bus park*, *The Cinema* and, at Kingswear, *The goods yard*.
- **Pictures** `m1_embankment`, `m2_mayors`, `m3_cinema` (before / after / after high). Draw calls after vs before at
  the default preset: 363 vs 379, 335 vs 343, 331 vs 345. The new buildings join the town's merged tiles, so they
  add no draw calls; the triangles are within ±5% (3.15M vs 3.16M; 3.22M vs 3.38M; 3.11M vs 3.11M).

## 3. Sandquay and the Higher Ferry (E-10)

Not built in this pass (the lead's order put the roads and housing first). What is known: the Dart Marina hotel of
1965 (cream, three storeys, red roof) stood by the Higher Ferry's Dartmouth slip; the boatyard sheds at Sandquay were
pink and yellow, with a chimney. The File 4 ground at Sandquay (KEEP_CLEAR, r 40 m round (−280, 1160)) must not move.

## 4. Roads built after June 1967 (E-6)

*Confidence: high for College Way's line across the valley (absent from the c. 1960 sheet; opened 1969); medium for
the estate roads (absent from the sheet; EPC age bands).*

- **College Way**: the 695 m line from Townstal Road (−1170, 584) across the valley to (−495, 729) goes (by name,
  where every point lies west of e −490). Its east end, past Coronation Park to the North Embankment, is drawn on
  the sheet as an older road and stays.
- **Mount Boone Way** and **Redwalls Meadow** go by name.
- How: `MODERN_ROADS` in `plan.ts`, applied by `modernRoad` in `src/gull/view/era1967.ts`. The road network carves
  the town's ground from the roads at load, so a removed road leaves no cut in the drawn ground; the 8 m terrain
  model is today's survey, so a deep cutting or embankment of the road would still show in the hills (none is
  visible from the air at Townstal). Street furniture is placed beside named roads, so none stands beside these.
- **Not removed** (no date found): Townstal Pathfields, Britannia Avenue, Nelson Road, Ivatt Road, Seymour Drive,
  Churchfields, Hermitage Road, Mill Crescent, Archway Drive (EPC bands 1976–82 and 1991–95 on parts, but the
  sheet's coverage of its north end is unclear).

## 5. Housing built after June 1967

- **The Mount Boone estate** (area `mount-boone`, field ground, medium confidence): 53 footprints between Townstal
  Road's older houses and College Way's line, e −1135 to −762, n 527 to 602. The c. 1960 sheet has fields there
  (Townstal Farm); EPC bands for Mount Boone Way and Redwalls Meadow are 1967–75 and 1976–82. The ground is
  repainted as June grazing, with Devon hedgebanks round the area and three between fields (the internal lines are
  assumed). No garden trees on it. Kept beside it: Townstal Road's older houses (−1161, 522), (−1088, 511),
  (−1019, 503), (−953, 511), (−780, 515) and the farm at (−1164, 615) (tested).
- **Taken out by place** (agent `roofs12`, H-7; `LATER_AT`, `LATER_GROUNDS` in `src/gull/view/era1967.ts`): the seven sheds of
  the industrial estate on Collingwood Road (its land sold for industry in 1972) and the six buildings of the schools on
  Milton Lane (the first opened 1974). The sheet of about 1960 has allotment gardens and an open field on the first ground
  and a playing field, lettered twice, on the second, and none of the thirteen outlines. The dates are read; that these outlines
  are those buildings is inferred from the place. Their yards are grassed over in the picture as drawn. Still in, undated:
  k 875 (−1818, −269; not on the sheet) and the sports centre k 1061 (−1991, −93; another building there on the sheet).
- **Left for want of evidence**: (agent `roofs12`, December:
  the industrial estate and the Milton Lane schools are now out, above) Archway Drive, Seymour Drive, Churchfields, Hermitage Road and Mill
  Crescent, Ivatt Road; the houses west of e −1135 and south of n 528 next to the estate, where the sheet's ink is
  mixed.
- **Pictures** `t1_mountboone`, `t2_valley`. Draw calls after vs before: 391 vs 405, 262 vs 260. Triangles 3.38M vs
  3.37M, 3.31M vs 3.30M (the hedgebanks are inside the layout's one mesh; a test caps that mesh at 60,000 triangles).

## 6. Noss (E-9)

Not attempted here. Done since: the sandquay agent drew the yard at work (`docs/1967/sandquay.md`), and the lead set
the works where the sheet has it and took out today's buildings when the flight area reached it (`docs/1967/creek.md`).
