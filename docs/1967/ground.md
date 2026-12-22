# The ground of 1967: quays, squares, forecourts, yards and slips

Work of the ground agent (branch `agent/ground`). Everything in the two towns that is not a road, a building, a garden,
a field, a park or the foreshore used to be the 10 m satellite picture of 2025, regraded: an olive or grey smear.
This file says what the game now paints there, why, and how sure we are. Positions are the game's local metres
(e east, n north of the Royal Dart Yacht Club). Code: `src/render/ground67/`.

## What the sources say

- **No source says which streets and quays were setts and which tar in 1967.** The verified research says so
  outright ("No source gives a 1967 facade palette or says which streets were setts and which tarmac"; "No source was
  found for … parking on the Embankment": `reports/Dartmouth and the Dart in 1967.md`). The rules below are therefore
  the usual practice of a small English harbour town of the period, marked **(E)**.
- **The level ground along the river existed in full by 1967**: the South Embankment of 1882–85, the Boat Float
  enclosed about 1889, the North Embankment of 1928–32 (DHRG timeline; Wikipedia, Dartmouth railway station; Devon
  Historic Coastal and Market Towns Survey; all via the verified report). It was made ground behind quay walls, so a
  hard surface to the coping is right; the Embankment was up to 6 m narrower than today's (not changed here: that is
  the quay walls, not the paint).
- **Bayard's Cove** is the "old cobbled quayside" (fabric agent's research, `docs/1967/fabric.md`): granite setts.
  High confidence.
- **The Pannier Market court** is a listed court (British Listed Buildings, The Market Court, via the verified
  report); setts there and in the Market Square are an assumption (low).
- **Kingswear's wharf.** "The wharf was closed to freight traffic on 4 May 1964"; goods traffic ended 14 June 1965;
  "the goods shed … was situated on the river side of the main station train shed"; "more sidings were laid on land
  reclaimed from the river north of the station"; "the old goods yard between the station and the waterfront is now a
  car park and boat storage" ([Wikipedia, Kingswear railway station](https://en.wikipedia.org/wiki/Kingswear_railway_station)).
  The wharf was built for coal: bunkering ships in the harbour and coal from ships to trains for the Torquay gas works
  ([Wikipedia, Dartmouth and Torbay Railway](https://www.Wikipedia.com/wiki/Dartmouth_and_Torbay_Railway), search
  summary), shipping resuming in 1951 and running into the 1960s (RMweb forum citing Atkins, search summary). So in
  June 1967 the frontage between the train shed and the river was idle railway ground: cinders and coal dust, with a
  wharf road. **No source found describes a crane on the wharf**, so none is drawn. Whether the goods shed still stood
  in 1967 is not known; it is not drawn.
- **The "New Ground"**: the layout agent read the c. 1960 Ordnance Survey six-inch sheet as labelling the open ground
  north-west of the Royal Avenue Gardens "New Ground", the car park (`docs/1967/layout.md`). Medium.
- **Ferry slips** of the period were concrete or stone, ribbed across for grip, weed-dark below high water (E).
- Not reached: Francis Frith (403), South Hams newspapers (outside this session's network), Britain from Above and
  the Dartmouth Museum's catalogue (no 1960s ground photographs among the captions seen).

## What is painted where

The mask (`src/render/ground67/mask.ts`) holds, per 2 m cell over both towns, Sandquay and the Higher Ferry's
Kingswear slip, a signed distance (m) to the edge of each of four surfaces. The shader cuts each edge where the
distance crosses zero, so the line follows the outline to a fraction of a cell at any range, and draws an edging
(granite or concrete) where paving meets earth, and a dark joint where two pavings meet.

| Rule (in order; later wins) | Surface | Confidence |
| --- | --- | --- |
| Within 2.2 m of a quay wall's face (the coping covers the first 0.9 m), above 2.4 m ODN, level | Granite setts | Low (E) |
| Within 16 m of a quay wall, above 2.4 m ODN, no steeper than about 1 in 3 (the made ground falls to the coping or rises to a raised road), not a lawn | Tar and chippings | Medium (made ground behind quays was surfaced) |
| The low old town (below 8 m ODN), within 6 m of a house or 4 m of a road's edge, level, not a lawn (whatever the picture's colour: 2025's street trees and planters are not 1967's) | Tar and chippings; paving flags within 2.2 m of a house front | Medium (E for the materials) |
| Elsewhere in the towns, within 4 m of a house, level, where the picture is not green (a garden keeps its colours) | Yards: flags or tar by 12 m plot (the fabric agent's rule, `src/render/fabric/yards.ts`, now built into the mask) | As fabric |
| Hand-drawn places (`src/render/ground67/areas.ts`), painted down to 1 m ODN (their quay walls hide the bank below) | See below | See below |

Hand-drawn places:

| Place | Surface | Confidence |
| --- | --- | --- |
| The New Ground (Mayor's Avenue car park), about (−400 to −289, 474–566) | Rolled gravel with grass at its edges (tar until 22 December: `docs/1967/groundeye.md`) | Low |
| The Boat Float, all round the basin to the streets about it, short of the Royal Avenue Gardens' lawn | Tar (setts along the walls where the quay rule finds them) | Medium |
| Bayard's Cove, between the street and the quay wall | Setts | High |
| The Market Square and the Pannier Market court, (−501 to −459, 389–425) | Setts | Low |
| Kingswear wharf, from the train shed's river side to the goods yard | Cinders, with a 4.5 m band of setts along the wharf edge and a 3.4 m band of setts round the wharf road's rails | Medium (railway ground), low (the layout of the road and the setts) |
| The four ferry slips (Lower and Higher, both banks), along each crossing from 16–18 m up the shore to 14–16 m into the water, 8–9 m wide | The drawn slips of the Lower Ferry are pitched stone (`docs/1967/groundeye.md`); the mask's strip under them is concrete, ribbed, weed-dark below 2 m ODN | Low |

**Kingswear's wharf wall.** Today's shore there is a sloping bank (the marina's); the wharf of the six-inch sheet was
"a straight wharf with sidings along it" (`docs/1967/layout.md`). A quay wall now stands along today's shore at about
1 m ODN (a metre out into the water), from (147, 211) to (12, 111), top 4.0 m ODN, added to the town's quay walls
(`src/app/geoLoader.ts`, `townQuays`), so it is drawn like the others (rubble, coping, bollards, rings, ladders) and
the ground is filled level to its top for 8 m behind. Its line follows today's shore, not the old sheet (low
confidence in the exact line; medium that there was a wall).

**Kingswear's wharf** is also a layout area (`src/render/layout67/plan.ts`, `kingswear-wharf`): today's car park lanes,
small buildings and garden trees go, and the picture under it is repainted as cinders. One line of rails is set flush
in the quay along the wharf road, from beside the train shed (30, 107) to the start of the goods yard's wharf siding
(118, 160) (assumed: the six-inch sheet shows sidings along the wharf; the line is drawn so as to join the layout
agent's siding).

## How each surface looks (E)

- **Tar and chippings**: mid grey with a warm cast (albedo about 0.07), the chippings visible within a few metres,
  mottled; rectangular patches of newer (darker) and older (paler) tar; oil where cars stand; iron gully gratings
  every 17 m or so; paler where traffic wears it.
- **Granite setts**: about 240 by 140 mm in staggered courses along their own quay wall, street or house front (see
  "The streets round" below), each stone its own grey, some warmer, domed (a bump), dark joints.
- **Paving flags**: 900 by 600 mm concrete flags in staggered courses, an odd one replaced in tar; matching the road
  meshes' pavements (`src/render/roads.ts`).
- **Concrete slip**: pale, ribbed across the slope every 0.3 m, dark green-black with weed below 2 m ODN.
- **Loose ground**: gravel on the Dartmouth side, cinders and ash with rust-red specks and dark wet patches on the
  Kingswear side.

The fine pattern used to be compiled only at the 'high' scenery detail; since the streets round it is drawn on every
preset and fades by distance instead (below).

## Stepped path edges (fixed at the cause)

Footpaths (`class f` in `public/geo/roads.json`) were drawn at the ground's smoothed long profile but were not cut into
the 4 m town ground as the roads are, so wherever a grid point stood higher than the path's smoothed surface the
ground's triangles rose through it, and the path's edges came out as 4 m zig-zags. Now a footpath is never smoothed
below the ground at its middle, and the town ground within 2.6 m of its edges is lowered to just under it
(`RoadNetwork.carve`, `src/render/roads.ts`). This changes the drawn ground by a few centimetres to a few decimetres
beside footpaths (the collision bake will follow).

## The streets round (agent streets, December 2026)

The third fresh-eyes review (T-3) found every street, quay and forecourt "one flat grey" at a walking gull's eye. Most
of that was the default preset, where the ground's pattern was compiled out. What changed, all of it drawing only (no
height moved; nothing solid; no bake):

- **One shader for both presets, in two tiers** (`src/render/ground67/paint.ts`). The mid tier (each surface's tone at
  a metre and more: tar patches, oil, gratings, puddles, ash, the ghosts of lifted sidings) is cheap and fades by the
  pixel's size. The fine tier (chippings, cracks, each sett and flag and its joints, the bump) is worked out only within
  26 m of the eye, in a branch, fading from 16 m; each joint fades by its own axis's footprint, so the joints running
  away from a walking gull stay when those across its view have gone to their mean.
- **Courses the right way round** (backlog E-20). A second field built with the mask (`buildCourseField`,
  `src/render/ground67/mask.ts`; 2 m cells, in the same worker) holds, per cell, the direction of the nearest quay face
  (counted at half its distance), road or house front within 14 m, smoothed over 10 m. Setts and flags are laid in
  courses along it, in panels of 7.5 degrees where it bends (a pattern turned smoothly about a far origin shears).
  Where nothing is within 14 m the old rule stands. A test holds the courses along every long straight quay wall.
- **Kingswear's yard and forecourt**: cinders with ash and wet patches, the ghosts of lifted sidings along the wharf
  (a band of sleeper marks every 0.75 m, oil down its middle where engines stood) on about half of 4.6 m bands, and
  puddles, darker and glossy (`gWet` lowers the roughness, so they take the sky and, at night, the lamps).
- **The streets themselves** (`src/render/roads.ts`): tar with its aggregate at three sizes and a pale or rust-brown
  stone here and there (near to only), mottled; a crown (the middle paler, the channel side darker); cracks along the
  wheel tracks; patches with a dark seam; a trench's scar with its seams; water standing in the channel's low spots and
  polished wheel tracks, both glossier. Pavements: the first 0.3 m is the kerb's granite top, speckled, in 1.05 m stones
  with joints; flags of 900 by 600 mm behind it, an odd one cracked; coal-hole plates (0.35 m, cast iron) by the house
  side and an odd rectangular cover. The kerb's 0.12 m face is now drawn on the default preset too.
- **Assumed about 1967** (E): the old town's streets were tarred wall to wall with setts only in the channels, as
  `docs/1967/fabric.md` has it ("Tarmac, older and more patched than today, with exposed chippings"; "gutters of setts
  on the older streets"); setts at Bayard's Cove (high), Lower Street and the Market (low), as before. The steep stepped
  lanes (The Cobbles) are not roads in the data and are not drawn by this round. Coal-hole plates were ordinary in
  any Victorian town street with cellars; where they were in Dartmouth is not known.
- **The quay walls' rubble** (`src/render/quays.ts`; review T-13): straight bed and end joints, each stone its own
  height and length in 0.17 m courses, its end joints leaning a little; the sine wobble that read as melted crazy
  paving at the Boat Float's waterline is gone. The walls already ran from 4 m below datum to the coping on every side.
