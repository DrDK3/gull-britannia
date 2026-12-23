# Kingswear in June 1967: the railway, the station and the village

Work of agent kingswear (branch `agent/kingswear`). Positions are the game's metres east (e) and north (n) of the Royal
Dart Yacht Club; heights m ODN. Marks: **(V)** verified in a source named, **(A)** assumed (the likeliest reading where
sources are silent or disagree), **(E)** estimated (a size or colour judged, not read).

## The evidence, and how it was read

- **Maps.** The National Library of Scotland's georeferenced tiles in the public bucket answer from here (the
  NLS viewer, RMweb, teignrail, the OSM wiki and most local-history sites do not). Three layers cover Kingswear:
  - `25_inch/devon2nd`, the OS 1:2,500 County Series second edition, **about 1904** (zoom 18, about 0.4 m a pixel);
  - `os/6inchsecond`, the six-inch County Series, a revision **before 1928** (the small turntable, the jetty by the
    station, the "Pontoon Landing Stage (G.W.R.)");
  - `os/britain10knatgrid`, the six-inch National Grid sheet of **about 1960** (zoom 16 only).
  No post-war 1:2,500 or 1:1,250 National Grid plan answers for Devon (the `os/1250_*` and `os/2500_*` layers are
  Scotland's). `tools/kingswear/sheet.py` resamples a layer into the game's frame with today's footprints, roads and
  rails over it; `tools/kingswear/register.py` correlates the sheet's ink with today's footprints over ±45 m of shift.
  All three register within 2 m of today's data here (best shifts: 1904 (−1, −2), pre-1928 (−2, −2), c. 1960 (+1, +1)),
  so the earlier note that the 1904 sheet is "misregistered by tens of metres" does not hold at Kingswear. Nothing from
  a map is kept in the repository; the maps were read for positions.
- **Text.** Wikipedia, *Kingswear railway station* (read in full here): the shed "about 100 feet (30 m)"; the
  platform extended in 1929 to 850 ft (259 m); new sidings and the signal box in 1894; more sidings on reclaimed land
  north of the station and the footbridge in 1895; the Hoodown (Waterhead) viaduct replaced by a double-track steel
  structure and a larger turntable in 1928; the box's new frame in 1960; the wharf closed to freight 4 May 1964; goods
  withdrawn 14 June 1965; the box closed 20 October 1968; "the second track was reinstated in 1976" (so it had been
  lifted between 1968 and 1976); "a long footbridge at the north end carries a footpath to the waterfront"; the
  turntable and carriage sidings' site now a car park. Search extracts (not full pages): the engine shed demolished in
  1929; the deviation of 1923 built to double-track width but never doubled; Britannia Halt removed in 1988; a 1961
  box diagram (Signalling Record Society S918) with a "Platform No. 2" and a signal on it reading to the turntable
  and carriage sidings; the *Great Western Railway Journal* No. 25's plan showing "one island platform"; the box's
  frame of 37 levers. The diagram itself, R. H. Clarke's and R. A. Cooke's layout books and C. R. Potts's history were
  not reached.
- **Inns.** Pub-history directories (pubwiki, via search) list the Ship Inn and the Steam Packet Inn among Kingswear's
  houses, the Ship on Higher Street by the church (licensees from 1830), the Steam Packet at 3 Fore Street. The Food
  Standards Agency's geocode for the Ship Inn is 50.34864 N, 3.57241 W, which is (70, 70) here (a postcode's point).
- **Where the Steam Packet is (23 December 2026; the owner: "the steampacket in Kingswear is in the wrong place").**
  The board first hung on the corner house at the foot of Fore Street, (41, 50.5), from the address "3 Fore Street"
  alone. Three positions found by search, read for what each is and nothing copied: a pub guide's 50.348834 N,
  3.572116 W and a travel guide's 50.34883 N, 3.57213 W, both (90.7, 91.7) here; the open map's own point for the
  inn, 50.34886 N, 3.57198 W, which is (100.4, 94.6). Two others are a postcode's point and lie further up the hill
  ((159, 131) and (155, 119)). The same pages describe it as "above Kingswear railway station", 50 metres from the
  station, with a terrace looking over the station and the river. The two close points fall 10 m apart in the long
  terrace on the hill side of Fore Street that faces the station, about 60 m up from the Square; the 25-inch sheet
  of about 1904 and the six-inch of about 1960 both show that row standing (neither has "Inn" or "P.H." lettered
  where it can be read). The inn is drawn as the one house of that row between the two points. **E**: which house
  to within one, since the row is cut into houses by rule and not by its real party walls; that it was the inn in
  1967 rests on the directories' long run of licensees at 3 Fore Street.

## 1. The track plan

The plan of the c. 1960 sheet and today's OpenStreetMap lines agree at the station within the sheet's resolution (an
island platform with a road each side and a release road beside platform 1; the running line double from the platform
to Waterhead Creek, single beyond). The game therefore keeps today's lines there and adds what 1967 had and today
lacks (the yard, the wharf siding, the box, the footbridge, the signals). Drawn as `docs/1967/kingswear-plan.svg`
(made by `npx tsx tools/kingswear/plan-svg.ts` from the game's own data).

| No. | Road | From → to (e, n) | Drawn by | Mark |
| --- | --- | --- | --- | --- |
| 1 | Platform 1 road, the island's west face, under the shed; buffers at the booking office | (21, 72) → (230, 353) | OSM line 6 (the trains' path) | V (shed, island: Wikipedia, GWRJ via search); line A |
| 2 | Platform 2 road, the island's east face | (55, 82) → (230, 353) | OSM line 4 | V (a Platform No. 2 in 1961); lifted after 1968, back in 1976 |
| 3 | Release road (run-round) beside road 1, from the buffers to the bridge | (12, 70) → (227, 362) | OSM line 3 (the trains' loop) | A |
| 4 | Crossover, release road to road 1 | (69, 104) → (104, 131) | OSM line 2 | A |
| 5 | Wharf road on the river side | (82, 121) → (196, 229) | OSM line 5 | A (the sheets show roads along the wall) |
| 6 | Back siding east of platform 2 | (136, 139) → (199, 187) | OSM line 7 | A |
| 7 | Wharf siding along the river wall, buffer stop | (118, 160) → (190, 252) | layout67 `wharf` | A (c. 1960 sheet) |
| 8 | Turntable road to the 65 ft turntable at (232, 244) | (198, 207) → (225, 237) | layout67 | V turntable (1928, both sheets); road A |
| 9–11 | Carriage sidings 1 and 2, yard siding, buffer stops | fan to (288, 306) | layout67 | V that there were carriage sidings on reclaimed land; number and lines A |
| 12 | The single running line north, over Waterhead Creek, past Hoodown to Britannia Crossing (the halt at (31, 1314)) and the map's edge | (230, 353) → | OSM line 1 | V single (never doubled) |
| 13 | The second road over the bridge | (227, 362) → (225, 423) | OSM line 10 | A (the 1928 bridge was double) |
| 14 | Hoodown siding north of the creek | (230, 390) → (226, 564) | OSM line 9 (and today's 8, 11, 12) | A (the 1904 sheet has roads there; the c. 1960 sheet a parallel pair) |

- **Points.** Where two lines meet the game draws them overlapping (no blades or crossings modelled) (E).
- **Stored wagons** (agent grounds' 21 in rakes): no source places them; the yard was idle two years and lifted only
  later, so wagons stored there are plausible but **not evidenced** (A). Left as they were.
- **The bridge over Waterhead Creek** (`WATERHEAD_BRIDGE` in `src/render/railway.ts`): the c. 1960 sheet's "Waterhead
  Viaduct", replaced in 1928 by a double-track steel structure (V). Drawn as stone abutments at n 358 and n 396, a
  pier in the channel, a steel deck and plate girders either side of each road (E: spans, sizes, the pier). The track
  over it now lies on the deck at the yard's level (formation 3.95 m) instead of sagging into the creek with the
  ground, and the trains run over it.
- **Signals** (A: the 1961 diagram was not read; placed as a terminus of this plan is signalled; Western Region lower
  quadrant: white posts, red arms with a white stripe, at danger):
  - the home, a bracket of three arms (platform 1, platform 2, the yard) on the running line at (234, 334);
  - platform 1's starter at (201.3, 235.5) and platform 2's at (213.4, 244.5), at the island's north end;
  - ground discs at the points: (106.5, 128.5), (130.5, 151), (186, 213.5), (198.5, 208).
- **The signal box** (V: 1894; new frame 1960; manned until October 1968): where the 1904 sheet writes "S.B.", in the
  vee between roads 1 and 2 north of the island, opposite the turntable, at (216.8, 257), its long side along the
  lines (bearing 22°). Brick base, boarded operating floor glazed all round, hipped slate roof, KINGSWEAR nameboards
  both sides (E: size 7.0 × 3.6 m, colours). It was at the platform's country end beyond the loop (A) before.

## 2. The station

| Part | What is drawn | Mark |
| --- | --- | --- |
| Booking office | Single storey, boarded, hipped asbestos roof, the entrance canopy with its zigzag fascia (landmarks round) | V (list entry 1308783); colours A |
| Train shed | Timber trusses with iron ties, boarded sides, glazed ridge, over road 1 and the platform, **31 m** from the buffers (was 46 m) | V length ("about 100 ft"); details V (list entry); colours E |
| Canopy | On lattice piers over the platform from 31 m to 100 m | V that there is one; length E |
| Platform | The island, 259 m (OSM's ring, 1929's 850 ft) | V |
| Running-in boards | KINGSWEAR, two | A |
| Platform furniture | Seven lamps down the platform beyond the canopy (Western Region pattern), five seats, two barrows, a water crane at the north end | E (none placed by a source) |
| Footbridge | From the foot of Fore Street (206.5, 181), deck 9.6 m, over roads 1–7 on two trestles in the gaps between the tracks (a 30 m middle span: File 6's last train runs between roads 1 and 2 there), to the shore at (171, 232); a stair down to (165.4, 223.6) | V (1895; its line on the 1904 sheet and today's path and steps); form, height and trestles E |
| The railway's ferry pontoon and its bridge | Already drawn by `src/gull/view/river1967.ts` (the covered pontoon on its girder bridge) | V (afloat round) |
| The unit at the platform | The Class 116 from File 5 | V (DMU shuttle from April 1966) |
| Not drawn | Gates, fences and lamp posts of the yard's road entrance; a water tank; wharf cranes (the 1904 sheet has two on the station jetty; whether they stood in 1967 is unknown) | — |

## 3. The village

The houses are the town's generic fronts on today's footprints (agent facades is setting out fronts); this round
changed only the buildings named here.

| Building | What changed | Mark |
| --- | --- | --- |
| St Thomas of Canterbury | Drawn as itself (a landmark entry): nave and chancel of 1847 in limestone rubble under slate (ridge 21.3 m, eaves 17.3 m), and the short medieval tower of slate rubble at the west end, embattled, 13.5 m, where the 1904 sheet hatches it; arched windows along the nave. Was: a flat-topped block 10 m high. | V materials and tower (list entry 1108544 via the verified research); tower's place V (1904 sheet); heights, parapet, windows E |
| Ship Inn, Higher Street | A plain painted board, SHIP INN, on the footprint at (76, 56) beside the church, facing Higher Street | V the inn and its street; the footprint A |
| Steam Packet Inn, Fore Street | A plain painted board, STEAM PACKET INN, with its hanging sign and lamp, on one house of the row on the hill side of Fore Street facing the station, at about (95, 93) (`STEAM_PACKET`, `src/render/landmarks67/inns.ts`) | V the inn and its street; the house E (three map positions, above) |
| Royal Dart Hotel, the yacht club, the Lower Ferry slip | Unchanged (earlier rounds) | V |
| The chapel, the school, the smithy | On the pre-1928 sheet: a chapel at about (290, 200), a school at about (350, 240) and a smithy at about (200, 175). Not drawn as themselves (time); their footprints are today's houses' | A |
| Later buildings | The marina's buildings, Marina View Apartments and the Hoodown depot were already taken out (layout and earlier rounds). No other post-1967 building was found at Kingswear's centre | V/A |

## 4. What was not done, and what to check

- The signalling diagram of 1961 (SRS S918) would settle the signals, the points and the box's frame; GWRJ No. 25
  and Clarke's *GWR station layouts* vol. 2 the roads. None was reachable.
- Whether the yard's sidings and the wharf siding were still laid in June 1967 (lifting dates not found).
- The inns' footprints, the church's heights, the footbridge's form and height: someone who knows the place.

## 5. The second round (agent kingswear2, 10 December)

The audit, thing by thing, is `docs/1967/kingswear-audit.md`. What it changed here:

- **The track plan is data**: `src/render/layout67/kingswearTrack.ts` (`kingswearTrackPlan`) reads the roads above from
  the map's lines and the yard's sidings (it copies nothing), and gives each road's id, name, line, whether it was laid
  in June 1967 (all were, as far as any source says), the ground under it, the points and what each joins, the buffer
  stops, the island's two faces, the run-round (crossover, release road, the second road over the bridge, the Hoodown
  road, the single line), the signals with what each governs, the box, the footbridge, Britannia Crossing's level
  crossing (Bridge Road, (20.6, 1332.8)) and the places kept clear for the garrison. `kingswearYard.ts` draws the box,
  the footbridge, the signals and the discs from it. Two discs that stood in the four-foot were moved beside their roads.
  Ids against the table in §1: 1 `platform-1`, 2 `platform-2`, 3 `release`, 4 `crossover`, 5 `wharf-side`,
  6 `back-siding`, 7 `wharf`, 8 `turntable-road`, 9–11 `carriage-1`, `carriage-2`, `yard-1`, 12 `running`,
  13 `over-bridge`, 14 `hoodown`; the wharf road's flush rails `wharf-road`.
- **The station** (§2): the shed in matt corrugated asbestos with a narrow grimy glazed ridge, boarded from the ballast
  on its outer side, a boarded north gable, light stone boards and dark brown framing (it read as glass); a sawtooth
  valance on the canopy (A); the booking office's two rendered stacks (V); a bus stop on Fore Street (A).
- **The village** (§3): 38 later houses out (`KINGSWEAR_LATER`, keeping their numbers), the terrace end under Marina
  View put back (`BUILDINGS_1967`), the Wesleyan chapel (3735) and the school (3756) re-typed
  (`src/render/landmarks67/kingswearPlan.ts`).
