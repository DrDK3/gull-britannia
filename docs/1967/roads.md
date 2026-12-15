# The roads of 1967 on Dartmouth's side, and the top of the town

Agent roads, 15 December 2026 (backlog O-16; the owner, 14 and 15 December: "Some roads are not drawn correctly, with
buildings set in the road in places and roads left incomplete in others", "Victoria Road and the upper end of Dartmouth
are not historically accurate", "some roads ... have bushes growing in them").

Confidence: **E** (evidence: seen on a source named here), **A** (assumed: judged, not seen).

## Source

The Ordnance Survey's six-inch National Grid sheet of about 1960 (1:10,560), as the National Library of Scotland's
public tiles (`os/britain10knatgrid`, zoom 16; zoom 17 is not served for this layer and comes back 404), resampled into
the game's frame by `tools/kingswear/sheet.py` with the game's 1967 buildings and roads drawn over it. Nothing of the
sheet is kept in the repository. The sheet's houses fall on the data's outlines within a few metres all over the top of
the town, so no shift was applied. Its revision date is not printed on the tiles; "about 1960" is the library's. A house
built between its survey and June 1967 is on the ground in 1967 but not on the sheet: that is the risk in everything
below.

## Victoria Road

- **E** Its line is right. From the foot of the town (−437, 401) to Ford (−868, 248) the data's Victoria Road is a
  straight road, and the sheet has the same straight road between the same terraces (seen at 4 px/m between e −720 and
  −520: the double line runs between the rows where the data's line does). From Ford it climbs south of Ford Valley's
  terrace, turns at the school by Higher Broad Park (−1170, 100) and comes back north-east past the milestone the sheet
  marks "Dartmouth 1¼, Totnes 12" (about (−1000, 420)) to Townstal: on the sheet, all of it.
- **E** What was wrong at street level was the road's cross-section, not its line: drawn 5.5 m wide with a 1.6 m
  pavement each side by its class, its pavements ran into the house fronts along the terraces. Now each side's
  pavement and carriageway stop at the fronts (`RoadNetwork.fitToBuildings`).
- **E** The upper end of the town on Victoria Road's north side, the grounds of Thurlestone College (a school) and of
  Woodford, and the allotments between Fairview Road and Vicarage Hill, are open ground on the sheet; today's houses
  there (Thurlestone Gardens, The Keep Gardens, Town Close) are taken out.

## Townstal

The sheet has Townstal as the old village round St Clement's church and the farm, and the council estates of after the
war west of it: Mayflower Close, Townstal Crescent, Victory Road, Britannia Avenue, Raleigh Close, Faulkner Close, Davis
Road, Ivatt Road, Rock Park's close. Those stay. What the data has on the sheet's fields and allotments goes, as areas
of `src/render/layout67/plan.ts` marked `keepNumbers` (every other house keeps its front, shop and chimneys) and
`hedged: false` (a ring that only follows back gardens is not a field's hedge), and the estate roads go by name
(`MODERN_ROADS`):

| Area | Roads taken out | On the sheet | Confidence |
| --- | --- | --- | --- |
| `townstal-archway` | Archway Drive, Hermitage Road, Mill Crescent, Creek Road, Badger Close | fields, "Spring", boundary stones; the old road from Archway Cottage round to the College's recreation ground | E (fields); A (that none of it was built by June 1967) |
| `townstal-rock-park-east` | (Rock Park's arms east of its close) | a field inside the old road's curve | E / A |
| `townstal-churchfields` | Churchfields, Churchfields West | fields below the church, "Allot Gdns" by the Totnes road | E / A |
| `townstal-nelson` | Nelson Road, Lord Nelson Drive, Mashford Avenue, Collingwood Close | fields and allotments north of Britannia Avenue | E / A |
| `thurlestone-grounds` | Thurlestone Gardens, The Keep Gardens | "Thurlestone College", "Woodford" in their grounds | E / A |
| `town-close-allotments` | Town Close | "Allot Gdns" | E / A |

150 houses of today's data go. The rest of the top of the town was compared and left: Carey Road, Windsor Road and
Jubilee Close (the sheet has a chapel and a few houses there and the rest is unclear), Crossparks and the houses along
Yorke Road, Kingston Lane, and the single houses of infill along Fairview Road and Ford Valley that are not on the sheet
(a house here and there between 1960 and now; each could as well be of 1962 as of 1985). **A** All of it is the one
sheet's evidence: an owner's or a local history's date for any of these estates should overrule it.

Still wrong, and not mended here:

- **E** The old road round the north of Townstal (from Archway Cottage, by the boundary stones, to the College's
  recreation ground: a double line on the sheet) is not in the data at all, beyond the 100 m of it that Archway Drive
  followed. With Archway Drive gone it is not drawn. Drawing a road the data does not have is new road data, and
  changes the driven roads: left for the owner.
- **E** The roads into the estates taken out now end where the estates were: seven ends counted by the audit as stubs,
  each a short service road or the end of a longer road (Mount Boone's west end at (−914, 471)).
- **A** College Way's line across the valley was already out (1969). Its east end by Coronation Park stays, as before.

## Elsewhere on Dartmouth's side

- **E** Paths and steps: 46 ends of footpaths stopped at a flight of steps the map has (`x`) that was never drawn. The
  flights are now drawn (treads of 0.17 m rise and 0.2 m going or more, the stringer walls where a flight stands over
  the ground), 122 of them on Dartmouth's side and the hills; Kingswear's are agent contour's and are left out.
- **E** Trees, bushes and hedges: 189 trees, 71 bushes and 15 hedges stood in a road or path (the woods' plan reads
  today's satellite picture, in which a road under trees is green). None now.
- **E** Ends that stopped a few metres short of the line they meet (52 within 8 m) are joined in what is drawn (33
  left: each turns away from the line it is near, or is a close's turning head).
- **A** The widths are by class: a street the fronts leave less than 3.5 m (1.75 m each side of the line) stays that
  wide and still touches a front (37 places, mostly lanes and narrow streets of the old town, and Clarence Hill).
