# Agent roads: the streets of 1967 (R-11)

Branch `agent/roads`, from `97fd08c`. Files: `src/render/roads.ts`, `src/render/ground67/index.ts` and `paint.ts`;
tools in `tools/roads/`; pictures in `docs/screenshots/roads/{before,after}/`. `src/render/population.ts` is not
touched (not even `ROAD_WIDTH`), so it merges cleanly with townsfolk. Nothing under `public/geo/` is committed: the lead
bakes at the merge.

## What drew the Higher Ferry approach's arrows and hatching

Road meshes, not the aerial drape and not paint: with the `roads` group hidden they vanish
(`tools/roads/probe.json`). They were the pale pavements (1.8 m of `PAVING`, kerbed) of today's several lines at the
approach, which lie a few metres apart and overlap: two Coombe Road lines (a one-way pair), an unnamed primary,
Sandquay Road, a Coombe Road service spur. Each road's pavement was drawn across the others' carriageways, giving
white bars, chevrons and V-shaped islands. The same thing, more mildly, at other junctions with close lines (Mayor's
Avenue, the Quay), and the map's footway "crossings" were drawn as pale path strips across the tar, which read as
modern painted crossings.

## What changed

All in `src/render/roads.ts` unless said.

1. **Tone.** The carriageway is weathered tar and chippings at about 0.10 linear (`ASPHALT` `0x58564f`, was
   `0x36342f`, 0.037). The ground's painted tar (`ground67/paint.ts`, `tarC`) goes from 0.275 to 0.355, which times the
   terrain material's colour (0x8a8a8a, 0.254 linear) is about 0.09: a quay or yard with a road across it is now one
   family of grey. Note for the lead: the brief compared 0.037 with 0.275, but the paint is multiplied by the
   material's colour, so the painted tar was really about 0.07; the carriageway now sits a touch above it.
   The surface: fine aggregate with a pale chip here and there (faded below a pixel), mottling at two scales,
   rectangular patches of newer (darker) and older (paler) tar, a trench reinstated across the road now and then, and
   in each lane two polished wheel tracks either side of a darker strip of dripped oil. Paint never crosses a patch.
2. **Paint, 1967 only.**
   - Broken white centre line (100 mm, 3 m of line to 6 m of gap, patchy wear) only on the through roads
     (`THROUGH_STREETS`: Victoria Road, South and North Embankment, Townstal Road, Brixham Road) and on main roads
     out of town. None on Newcomen Road, Lower Street, Fairfax Place, Duke Street, the Quay, Coombe Road, the ferry
     approaches or Bayard's Cove. Before, every primary and secondary road had one, in town too.
   - No edge lines anywhere (before: on every main road out of town).
   - Yellow lines: single, on the Quay, Duke Street and the bottom of Victoria Road (east of e −520) only; before,
     double, on five streets including Fairfax Place and Hauley Road.
   - One zebra crossing over the Quay by the Boat Float, where the wheels agent's two Belisha beacons stand
     (`ZEBRAS`): white bars 0.6 m wide, worn, a line of studs along each side, no zigzags. It is a quad in the same
     tile mesh (no draw call of its own).
   - No arrows, hatching, box junctions, cycle marks or coloured surfacing (there were none painted before either:
     see above). No SLOW: no source puts one anywhere.
3. **Widths** (`STREET_WIDTH`, `roadWidth()`; also used by the ground mask in `ground67/index.ts`). Carriageway, town
   only; pavements unchanged:

   | Street | Class | Was | Now | Why that far and no further |
   | --- | --- | --- | --- | --- |
   | Duke Street | t | 5.5 m | 4.8 m | street life drives 1.375 m off the middle of a class-t road; 4.8 keeps a car's wheels off the kerb |
   | Fairfax Place | s | 6.0 m | 4.8 m | class s drives 1.5 m off the middle (+0.85 m half a car = 2.35 m < 2.4 m) |
   | Lower Street (its class-s part, from the Lower Ferry to Fairfax Place) | s | 6.0 m | 4.8 m | as Fairfax Place |
   | Coombe Road (class p) | p | 6.5 m | 5.0 m | widened by 7 ft in 1969 for the Higher Ferry queue (DHRG, cited in `reports/Dartmouth and the Dart in 1967.md`), so about 4.4 m in 1967; class p drives 1.6 m off the middle and the queue stands 1.5 m off it, so 5.0 is as far as is safe without changing `population.ts` |

   Walkers keep to the pavements: `population.ts` walks them `ROAD_WIDTH/2 + 0.7` m off the middle, which for each of
   these is still on the narrower street's pavement (e.g. Fairfax Place 3.7 m, pavement 2.4 to 4.2 m).
   **Not narrowed, and why:** the South Embankment (the brief); the Quay and Hauley Road (File 2 and File 3 ground at
   the Boat Float); Newcomen Road (a through road, and its course runs along the edge of File 1's ground); Mayor's
   Avenue (a 1920s avenue, really wide); Victoria Road (the through road up the valley); Kingswear's Fore Street (tried
   at 4.8 m: it runs on a ledge above the station, and the narrower cut left the ledge's edge up to 5.3 m lower in 25
   two-metre cells by the station, Files 5 and 6 ground, so it was put back); the class-u streets (Higher Street,
   Smith Street), because cars park on them at a distance fixed by `ROAD_WIDTH` and narrowing would put them on the
   pavement.
4. **The Higher Ferry approach** (`PLAIN`): every road wholly inside e −300 to −215, n 895 to 985 has no kerbs or
   pavements; the approach is one plain tar surface down to the slip, the wheels agent's queue of five cars on it.
   Anywhere else, a pavement is not drawn where it would lie on another road's carriageway, or on an island less than
   1.2 m wide between two roads; a footway is not drawn where it crosses a carriageway. The Lower Ferry slip kept its
   kerbs along the houses; it had no lane paint to remove beyond Lower Street's centre line, now gone.
5. **Lanes and quays.** The road's setts (Bayard's Cove, the old part of Lower Street) now use the ground's sett colour
   (`SETT_C`, 0.122 linear, as `settsC` times the material) and the same wavering, staggered courses, so the lane meets
   the painted setts of the quay without a change of tone. In the towns the gutter is a channel of two setts along
   the kerb ("gutters of setts on the older streets", `docs/1967/fabric.md`, E) with the cast-iron gratings kept.
   Manhole covers are round, 0.6 m (fabric notes). Pavement flags are 0.9 × 0.6 m (2 × 3 ft, fabric notes), and their
   joints and tones fade to the mean well before a pixel, so a pavement seen from the air is even, not shimmering.

## Where the period claims come from

- Tar "older and more patched than today, with exposed chippings", no coloured surfacing; kerbs; flags 2 × 3 ft;
  round covers; centre lines on through roads only (Victoria Road, the Embankment road, Townstal Road); yellow lines on
  a few busy stretches (the Quay, Duke Street, Victoria Road's bottom); setts at Bayard's Cove and gutters of setts:
  `docs/1967/fabric.md`, "Streets" (its confidence column: medium, low for which streets). The yellow-line dates rest
  on Hansard 1967 as cited there; I did not re-read it.
- Zebra crossings had beacons and studs, zigzags only from 1971: `docs/1967/fabric.md` ("What would be wrong") and
  `docs/1967/wheels.md` (Belisha row). Its place by the Boat Float is the wheels agent's assumption, unsourced.
- Coombe Road widened by 7 ft in March 1969 for the Higher Ferry queue: `reports/Dartmouth and the Dart in 1967.md`
  (DHRG, "Up the Hill to Townstal"). I did not re-read the DHRG page.
- The narrower widths of Duke Street, Fairfax Place and Lower Street are my estimate (E) from the game's own house
  fronts, not a survey.
- No edge lines: my judgement (E); no source either way.

## The bake (in my worktree, not committed)

`npm run build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test`, then
`git checkout -- public/geo`. Final figures (BAKE_FIGURES).

## How it was verified

(VERIFIED)

## What still looks wrong or modern

(LEFT)

## For the owner or the lead to decide

(DECIDE)
