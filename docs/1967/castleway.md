# Castleway: the way to the castle (16 December 2026)

What agent castleway found in the record for the country from Warfleet to Dartmouth Castle, and what was drawn.
Positions are the game's metres (e east, n north of the Royal Dart Yacht Club), heights m ODN. **E**: seen in a source
of about the date; **A**: inferred. Decision numbers D98 on.

## Sources read

| Source | Where | What it gave |
| --- | --- | --- |
| List entry 1297086, the church of St Petrox | britishlistedbuildings.co.uk (read for what the building is; no text copied) | The plan (nave and chancel with full-length aisles, west tower, a small lean-to vestry at the west end of the south aisle); the main doorway in the west end of the north aisle; **two raking buttresses on the north side**; three windows in the south side to the right of the vestry (**E**) |
| OS 25-inch County Series, Devon, second edition, about 1904 | NLS tiles (`25_inch/devon2nd`, zoom 18) through `tools/kingswear/sheet.py`, shifted (−6, −8) m by eye to lay the church's hatching on its outline | "Grave Yd" lettered along the south side of the church, the bank above it hachured, a wall along its foot (**E**, for 1904); at Warfleet: "Boat House", "Slips", a second "Boat House" and "Old Limekiln" at the head of the creek, misregistered there by some 10 m (**E** that they were there in 1904; not placed) |
| OS six-inch National Grid sheet, about 1960 | NLS tiles (`os/britain10knatgrid`, zoom 16) | Warfleet's roads as today; the slope west of Castle Road (D87) as before: open ground where today's data has about fifteen outlines |
| Aerofilms, EAW007576, "Dartmouth Harbour, Dartmouth, from the south-east, 1947" | britainfromabove.org.uk (the 580-pixel picture only: the larger ones are served from the `www` host) | The castle's headland wooded to the water; too small to count houses on the slope west of Castle Road (**not settled**) |
| The survey's own ground (the 4 m town grid, before the roads cut it) | `public/geo` | The ground about St Petrox: 9.4 to 10.5 m 2 to 4 m off the north aisle, 11.6 to 12 m at the north aisle's west door and beyond the chancel's south-east corner, 13.5 to 15.4 m at the tower's west corners, 15 to 17 m 3 m off the south aisle, and 7.6 m under the north-east corner (the data's base) |

## 1. St Petrox on its yard (E-28; D98)

**What was wrong.** The data's base for the whole church is 7.6 m, the ground at its north-east corner over the castle,
and it was drawn from there with its eaves at 12.4 m; the survey's ground ran straight through it. So the tower showed
8 to 10 m on its west and less over the yard, the west end's main door was under the turf, the south aisle's windows were
behind a bank that came to 0.8 m under the eaves, and the footpath round the west end went over a hump of 16 m at the
tower's south-west corner and dropped 8 m to the castle.

**What the record says.** The survey's own ground puts the path at about 11.6 m at the north aisle's west door and
again beyond the chancel's south-east corner, with the north side falling away under that level to the castle (**E**,
the survey); the entry has raking buttresses on the north side, which is what a wall standing over falling ground has
(**E**), and windows in the south side (**E**: so the yard is clear of them); the 1904 sheet letters the graveyard along
the south side under a hachured bank with a wall at its foot (**E**, 1904).

**What is drawn** (`src/render/layout67/petroxYard.ts`, `src/render/landmarks.ts`, `src/render/landmarks67/churches.ts`):

| | Drawn | Sure |
| --- | --- | --- |
| The floor | `PETROX_FLOOR`, 11.6 m: the level of the doors | **A** (from the survey's ground at the doors) |
| The yard | `PETROX_YARD`: the church's outline with 5.5 m beyond the tower's west face, 6 to 9 m beyond the south aisle and 3 m beyond the north aisle's west end, cut to the floor wherever it stood higher (32 points of the 4 m grid, the deepest 7.5 m, at the south-west); nothing east of the chancel, which stands over the castle | **A** |
| Its back | The cut's face, up to 7.5 m high, painted as a rubble retaining wall by the shelves' rule (`src/render/ground67/shelves.ts`, told of the yard) | **E** for a wall at the foot of the bank (1904); its height **A** |
| The walls | From the data's base (7.6 m) to eaves at 16.0 m, 4.4 m over the floor (it was 12.4 m: 4.8 m over the base); roofs as before on the higher eaves; the tower's top (23.3 m, battlements 24.85 m) unchanged | **A** |
| Doors and windows | Set from the floor (`ChurchOpts.floor`), not from the ground under each: on the north side the windows stand 2 to 3 m over the falling ground, with the plinth and the buttresses going down to it | **A** |
| The tower's west window and buttress | Set from the yard (`PETROX_TOWER.ground`), not from the turf they had been cleared of | **A** |
| The footpath | The map's path from the castle's gate round the west end and along the south side, laid on the yard at 11.6 m (it read its level from the cut ground, as the fort's does): no hump | as the map |

The trees' plan reads the hillside as it was (`withoutPetroxYard`, into `DartScene.streetGroundAt`), so no tree comes
or goes with the yard. File 6's perch on the tower and its height are unchanged; the nave's ridge is about 3.6 m higher
than it was, 2 m and more under every line from the tower's parapet.

## 2. The bridge of 1863 at Warfleet: not drawn (D99)

*(Drawn since, by agent `warfleet`: `docs/1967/warfleet-bridge.md`. What follows is as it stood on 16 December.)*

**What the road data has.** Two roads that cross at one level: Castle Road (`u`, 1070) runs from the foot of Weeke
Hill (−41.4, −586.4) south-east to (0.3, −638.4), and Warfleet Creek Road (`r`, 997, a driven road) starts at
(−12.1, −615.8) and runs south-west; their lines cross at about (−19.7, −620.7), where both are laid at about 6 m. A
flight of steps (`x`, 1053) runs from the lower road at (−23.5, −623.1) up to Castle Road at (−27.9, −610.5): the
steps down from the bridge's south-west end of the list entry. The survey's ground is bare earth with the bridge taken
out, so Castle Road dips from 14.5 m at Weeke Hill to 6.2 m at the crossing and climbs again to 10 m, down to the creek
road's level and across it; the arch and the road under it are not there.

**What drawing it needs** (left for the next pass, in this order): Castle Road's profile held at its own grade over the
crossing (about 12 m, a straight fall from 14.5 m to 10 m); its corridor kept out of the span in `carve`, so the creek
road keeps its ground under the arch; the road's faces left out across the span; the arch, spandrels, parapets,
pilaster buttresses and abutments as a model, its solid parts as a scenery list tagged `roof` (the deck seen from
under as its underside, as Kingswear's shed is), and the deck's strip of the roads' mesh named for the bake's `SKIP`;
the walkers on Castle Road over the span given the deck's level (the bake's `footAt` there would be the lower road).
That is a change to the roads (every grid, the traffic and the parked cars re-dealt), to the bake's lists and to the
people's feet: more than this pass had room to do and verify. **Recommended:** draw it next, as above.

## 3. Footpaths that meet (the hairpin at (−348, −351))

`RoadNetwork` eased a footpath's end to a road's level only. Where two footpaths met, each kept the level it read off
its own line; `carve` lays the lower of two paths' levels where their strips share the ground, so the other's end was
left in the air: 0.6 to 0.9 m at the hairpin on the hill at (−348, −351) and in the castle's woods. Now a path's end
that meets another path (within its strip, and not on a road) is eased to that path's level over its last 12 m, as an
end on a road was. The audit (`tests/fabric/roadAudit.test.ts`): floating 215 → 209 m (the hairpin's and St Petrox's
out), buried 796 → 787 m. Samples of carved paths on Dartmouth's side more than 0.3 m over the ground at their middle:
330 → 319.

Found and not mended: a footpath beside Warfleet Road from (−50, −468) to (−145, −415) (profile 967) stands 1.5 to
3 m over the ground at its middle for about 100 m, because it lies inside the road's own corridor and `carve` gives
the road the ground there. It has faces drawn down (the audit does not count it). The foot of Castle Steps, which
`CLAUDE.md` still names, is drawn: the roads' flights (815, 892, 904, 913) meet Newcomen Road and Bayard's Cove.

## 4. Warfleet's head of the creek: not drawn

The 1904 sheet letters "Old Limekiln" east of the creek's head with the kiln's round mark, and two boat houses with
slips on the creek's west side; at zoom 18 the sheet lies some 10 m off today's outlines here and cannot be registered
on any building that stood in both years nearer than the houses of Warfleet Road. With the list entry's own point
(1208281) 70 m from any outline, no footprint can be placed for the east kiln or its 30 m quay without guessing it
whole. Nothing shows whether the boat houses stood in 1967. **Left**, as landmarks4 left it.

## 5. D87, the later houses west of Castle Road: not settled

No second dated source was found: the one Aerofilms view of the harbour's mouth of the 1940s that answers (1947, from
the south-east) is too small to count houses on that slope, and its larger copies are on a host this machine does not
reach. **Left as they are**; the recommendation stands as landmarks4 wrote it.
