# Kingswear and its station: the third round

Agent kingswear3, 11 December 2026. This round follows `docs/1967/kingswear-audit.md` (kingswear2), which remains the
thing-by-thing record of buildings, tracks, signals and dates; this note records only what this round changed and on
what evidence. Marks as there: **(V)** verified in a source read here, **(E)** estimated from a source (a form or a
position judged from a photograph or a map), **(A)** assumed. Positions are the game's frame: metres east (e) and north
(n) of the Royal Dart Yacht Club; heights m ODN.

## The sources read

| Source | Address | What it settles here |
| --- | --- | --- |
| Britain from Above EPW024180, "Kingswear, the railway station and the harbour", 1928 | britainfromabove.org.uk/image/EPW024180 | The wharf's timber jetty on piles with a broad head along the river, colliers alongside it with steam cranes, wagons along the quay; the station pontoon with its curved roof; the retaining wall under Fore Street behind the island platform (E: form only) |
| Britain from Above EPW024212, 1928, from the east | britainfromabove.org.uk/image/EPW024212 | The same jetty and its head from the other side; its length about that of two colliers' beam plus the head (E) |
| Britain from Above EAW007575 and EAW007576, 1947 | britainfromabove.org.uk/image/EAW007575, …576 | The harbour after the war: the yard small and pale, open ground; nothing on the wharf but the railway's (E) |
| kingswear2's audit and the maps it registered (OS 25-inch about 1904, six-inch about 1960) | docs/1967/kingswear-audit.md | The 1904 jetty and two cranes at about (100–115, 140–175); the c. 1960 fan of sidings; wharf closed 4 May 1964, goods ended 14 June 1965, box closed 20 October 1968, platform 2's road lifted after 1968 and relaid 1976 (V there) |
| Wikipedia, *Kingswear railway station* | en.wikipedia.org/wiki/Kingswear_railway_station | The dates above (V, via the audit) |

Nothing from a photograph or map is in the repository: they were read for forms and positions only. The National
Library of Scotland's tile server is not reachable from this machine, so no map was re-read this round; positions
come from the audit's registered readings.

## What changed, and how sure

| Thing | Before | Now | Confidence |
| --- | --- | --- | --- |
| Platform 2's road | Its ground climbed from 4 m to 7.5 m beside the island: the 4 m grid smeared the bank across it and Fore Street's carved corridor laid the street's level within a metre of the track, so the track ran up the bank and the island's east face was buried | The road and a strip each side cut to the formation, 4.1 m ODN (the station's other roads lie at 3.7–4.2) after the roads are carved (`src/render/layout67/kingswearFormation.ts`) | High that the formation is level (a terminus's roads are); E for the exact strip |
| The retaining wall under Fore Street | Absent (a grass slope) | Coursed grey rubble with a dressed coping, a footing course and a 1 m coped parapet along the street, from the shed's end to where the bank falls to the yard (s 152 m along the road); stood back behind the back siding where it draws away east, keeping the trains' 2.5 m envelope; a fill behind it holds Fore Street's edge (the game's 4 m ground grid would otherwise sag under the pavement) | E: the wall is in the 1928 photographs; its masonry is judged from the station's other walls (no close photograph of it was reached) |
| The wharf's jetty | Absent | A timber jetty on piles from the wharf at (53, 146), bearing 318°, 30 m by 4.2 m, with a head 32 m by 7 m along the river; deck 4.35 m ODN; pile bents every 3 m with cross-bracing, fender piles and four bollards; no crane | E for the form (1928 photographs, the 1904 sheet); A that it stood in 1967 (the wharf closed only in 1964, and nothing records the jetty's removal before then); A that the cranes had gone |
| A conifer on platform 1 at about (108, 124) | A garden tree from today's picture | No tree on the platforms, the forecourt or the island (`STATION_TREELESS`) | High |
| Today's car-park lanes on the wharf, (40, 102) and (4, 91) | Drawn as kerbed lanes | Gone (`MODERN_ROADS_AT`) | High: the wharf was the railway's |
| Darthaven Marina's four lanes across the goods yard | Drawn as kerbed lanes: from the air a car park's markings over the yard | Gone | High: the marina is of the 1970s (audit) |
| A third siding in the yard's fan, `yard-2`, with two opens and a sheeted open | Not drawn | Drawn from the c. 1960 fan | E |
| The turntable's coping | A pale ring, read from the air as a painted roundabout | Weathered granite grey | E |
| The platform lamps at dusk | Unlit | Each lantern glows and lays a pool of light on the platform as the town's windows light (File 6, free flight at dusk) | A: the station worked evening trains in summer 1967 |

## Left as it was, and why

- **Shops in the Square.** No source reached this round says which houses were shops in 1967; they stay houses
  (the audit says the same).
- **The creek's boathouses.** The 1904 sheet names boathouses at the creek; no source for 1967 was reached and their
  footprints are not in the data. Not drawn.
- **Yard gates and fences.** The lane down from Fore Street ('x', (210, 175) to (203, 185)) falls 9 m to the yard,
  and its foot is within 4 m of the footbridge's east stair and the back siding's buffer. No source places the gate;
  a gate there would be guesswork in a cramped corner. Not drawn.
- **Platform 1's face** (1.23 m from the rail at its north end; about 1.45 m is right): moving it moves the trains'
  envelope, which the trains' tests hold; left for the trains' owner.
- **People on the platform** (a porter, passengers): the street's people are planned on one random stream that also
  places the benches, so adding people moves solid things and needs a bake; left.
- **Bridge Road's traffic at Britannia Crossing**: the road traffic's routes are the traffic's owner's; left.
