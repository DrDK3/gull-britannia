# Ground7: the ugliest and most modern things a stranger meets (16 December 2026)

What agent ground7 found in the record for the seventh review's findings X-6 to X-9 and X-15, and for File 3's nets,
and what was drawn. Positions are the game's metres (e east, n north of the Royal Dart Yacht Club). **E**: seen in a
source of about the date; **A**: inferred. The sheets are the National Library of Scotland's georeferenced tiles,
read through `tools/kingswear/sheet.py` into a scratch folder for positions only: the OS 25-inch County Series, Devon,
second edition (about 1904, `25_inch/devon2nd`), and the six-inch National Grid sheet of about 1960
(`os/britain10knatgrid`, zoom 16: the tiles at 17 and 18 are empty). Nothing from them is in the repository.

## X-6. The shelves' faces behind hillside houses

- **Record.** The 25-inch sheet draws the terraces on both towns' hills with walls along their backs and the garden
  terraces' edges (E for walls being there; their stone and courses A). A cut of 2 to 7 m in a 4 m cell stands at 30 to
  60 degrees: earth does not stand at that (a bank of earth about 35 degrees, A).
- **Drawn (D95).** Drawing only: the terrain's shader paints every steep face beside a shelf that was cut 0.8 m or more
  (`SHELF_MIN_M`) as a retaining wall of coursed slate rubble with lime mortar, a dressed coping along its head where it
  is 1.2 m high or more, damp streaks, ivy and fern in patches and weeds at its foot (`src/render/ground67/shelves.ts`).
  Which faces: a texture over the town grid made once the ground is cut (`setShelves`, from `src/render/dart.ts`),
  read in the shader with the face's own slope from the derivatives (a wall from about 37 degrees, wholly one by 44).
  The stone's tones, the courses' depth (0.18 to 0.37 m, no two alike), stone lengths (0.28 to 0.58 m, with one joint in four left out for a long stone) and the coping (0.25 m) are A.
- **Why not geometry.** A retaining wall drawn as its own mesh along each face is truer and would let the face stand
  upright, but it moves the ground (a bake of every grid on both hills with every scripted flight) and needs a mesh of
  its own for some hundreds of short walls. The painted wall reads right from the road and from a gull's height in
  the pictures (`docs/screenshots/ground7/`); the face still leans at the 4 m grid's angle. Owner's decision (D95).

## X-7. Lower Contour Road at the school

- **Which building.** The building the review calls "the chapel" at (345.8, 210.1) is the one lettered "School" on the
  25-inch sheet and "Sch" on the six-inch (`kingswear-school`, docs/1967/kingswear-audit.md); the Wesleyan chapel is
  at (289, 198) and was mended by agent contour.
- **Drawn.** The school's walls as the chapel's are drawn (`churchDetails`): tall square-headed windows of three lights
  with a transom and a hood along the long sides, a great window of three lights and a door in the west gable towards
  the fork, freestone dressings, a date stone, copings (A: a board school's type; no photograph reached). Its copings
  and dressings are in `landmark-details`/`landmark-fine` as the chapel's: a bake (the harbour's 2 m grid there; the fine grids do not reach it).
- **The road.** Read on the tests' real town, Wood Lane (Lower Contour Road) at (323 to 346, 195 to 200) lies on its
  carved bench: the ground under its carriageway and pavements is within 0.3 m of the road for 5 m each side of its
  middle (the roads audit's floating rule finds nothing there). What shows is the stone face drawn down from the
  north pavement's back, 0.2 to 0.45 m, and the turf falling 1 to 3 m beyond it towards the school. Not changed: a
  verge raised to the pavement's back lifts the 4 m grid's triangles through the carriageway's edge (left, below).

## X-9. The South Embankment between Oxford Slip and Swaffin's Slip

| Outline (number) | Today's data | The sheets | Drawn (A unless said) |
| --- | --- | --- | --- |
| 3120, (-304, 211) | "Dartmouth Court", flats, four storeys, flat, 16.2 m | 1904: hatched, several buildings to the Embankment (E); 1960: the block built up (E) | a double pile: three storeys to the Embankment, two behind, gabled north and south, ridge 13.7 m |
| 3107, (-309, 232) | "hospital", three storeys, flat, 13.2 m | 1904: "Cottage Hospital" lettered beside these outlines (E: the label); built 1894 (docs/1967/oldtown.md, V) | its front block of three storeys under a hipped roof, a two-storey wing behind |
| 3103, (-310, 247) | "hospital", two storeys, flat | as above | a ward range of two storeys under a hipped roof |
| 3106, (-306.5, 254) | "hospital", two storeys, flat | as above | a north range of two storeys under a hipped roof |
| 3083, (-320, 300) | four storeys, flat, 16.3 m, its south wall blank over the Co-op's roof (the review's "long grey windowless block") | 1904: hatched as a strip of buildings along Swaffin's Slip (E) | **left** (D96): File 1's nest is on its flat roof at (-297, 303), and its Ready gate's camera stands over it (`tests/gull/camera.test.ts` failed when it was drawn as one gabled range of two storeys) |

The first four as `TOWN_BLOCKS` (`src/render/layout67/plan.ts`): no building renumbered, no shop made or unmade, the list of
buildings unchanged; the roofs and heights change, so it is a bake. The hospital's link (3108) is left flat: two
storeys, 3.9 m wide, too narrow for a roof the parts' rule allows. The cottage hospital's walling and windows are not
known (no photograph reached); they keep the town's rule.

## X-8. The New Ground by the George & Dragon

- **Record.** The 25-inch sheet of about 1904 letters the ground east of Mayor's Avenue "New Ground" and draws it open,
  crossed by curving walks with dashed edges (E); the six-inch of about 1960 letters "New Ground" over open ground with
  one curving path (E). No building stood on it; whether it was tarred, gravelled or grass in June 1967 is not on
  either sheet.
- **Drawn.** Nothing yet (see the report): the pale strips across it are the pavements of the two carriageways of
  Mayor's Avenue and its stubs in today's road data, driven roads whose removal re-deals the traffic and the parked cars
  town-wide; the "car park" surface is `new-ground` in `src/render/ground67/areas.ts`, already "open tarred ground used
  as the car park" (medium).

## X-15. The Embankment's tar

Drawing only, in the roads' shader (`src/render/roads.ts`): the centre line a dirty cream, flaking, one dash in three
nearly gone and its edge wavering; the tar laid half a width at a time in runs of 47 m, each run its own tone with a
seam where two meet, and a sealed joint 0.3 m off the middle (all A: the period's practice, not a survey).

## File 3's nets

Drawing only (`src/gull/view/missionView.ts`, `drapedNet`): a diamond net of about 10 cm mesh in weathered tarred
twine, with knots and only the faintest veil, laid over what the bake has under it and settled by relaxation, so it
lies on the slates and ridge and hangs over the eaves; a stake at each corner where it comes down. Before, a flat
gridded sheet with a 32 per cent dark veil, 0.3 m over the roof's highest point, with skirts: from the quay it read
as a glass canopy. The net's place and size are the game's (`m3.ts`) and do not move.
