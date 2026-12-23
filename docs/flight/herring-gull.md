# The herring gull, as a flying machine

What a herring gull (*Larus argentatus*) is and does in the air, with the source of each figure and how sure it is.
Every figure in the game's flight (`src/gull/game/gull.ts`, `src/gull/game/flight/aero.ts`) traces to a line here; the
game's measured figure for each row is in `reports/agents/flight2.md` and is pinned by `tests/gull/herringgull.test.ts`.

Written by agent flight2, 10 December 2026, for the owner's decision O-8: "The gull should replicate real flight
characteristics and physics of a Herring Gull".

**How the sources were reached.** Web search only. The full texts could not be opened from this machine (the hosts
that serve them are outside its network), so each figure below was read from the search engine's extract of the paper
or its table, and the extract is quoted where it matters. Where a table row was extracted from a PDF, the column order
was checked against a second copy of the same table where one was found. Where no measurement of a herring gull was
found, the row says so and gives what was used instead (a measurement of a comparable bird, or a calculation by
Pennycuick's method), marked **derived** or **chosen**.

Sureness: **A** measured on herring gulls, more than one source agreeing; **B** measured on herring gulls, one source,
or on gulls of the same size (lesser black-backed gull); **C** measured on comparable birds or calculated from the
gull's measured shape; **D** an estimate where nothing better was found.

## Sources

| Key | Source | What it gave |
| --- | --- | --- |
| P13 | Pennycuick, C.J., Åkesson, S. & Hedenström, A. (2013) Air speeds of migrating birds observed by ornithodolite and compared with predictions from flight theory. *J. R. Soc. Interface* 10: 20130419 | Herring gull: mass 0.705 kg, span 1.35 m, wing area 0.200 m², air speed 13.4 ± 1.37 m/s, n = 47 (autumn migration, east coast of Sweden; the mass is the table's, which is light for the species) |
| P01 | Pennycuick, C.J. (2001) Speeds and wingbeat frequencies of migrating birds compared with calculated benchmarks. *J. Exp. Biol.* 204: 3283–3294 | Herring gull: mass 0.925 kg, span 1.35 m, area 0.200 m², equivalent air speed 11.8 ± 2.07 m/s, wingbeat frequency about 3.1 Hz |
| P87 | Pennycuick, C.J. (1987) Flight of auks (Alcidae) and other northern seabirds compared with southern Procellariiformes: ornithodolite observations. *J. Exp. Biol.* 128: 335–347 | Herring gull among the species; minimum-power and maximum-range speeds calculated by Pennycuick's 1975 method (the values themselves were not reached) |
| H98 | Hedenström, A. (1998), on the flight speeds of Arctic gulls, *Arctic* (title not confirmed from the extract) | With the revised body drag coefficient for gulls (0.08), Sabine's gull's calculated minimum-power speed is 9.3 m/s and maximum-range 16.3 m/s: calculated speeds for gulls run well above the flown ones |
| BTO | BTO BirdFacts, Herring Gull (British Trust for Ornithology) | Adult mass mean 971 g (757–1260 g, n = 974); wing length 414.5 ± 19.7 mm |
| ADW | Animal Diversity Web, *Larus argentatus* | Span 137–146 cm; males 1050–1250 g, females 800–980 g |
| C48 | *The Condor* 50(4), 1948, article 2 (wingbeat rates of birds in the field; author not confirmed from the extract) | Herring gull wingbeats 2.5 ± 0.33 per second (n = 83), and from an earlier study 2.3 ± 0.3 (n = 37); rate least upwind, greatest downwind; "a few quick flaps just as it lands" |
| W40 | Woodcock, A.H. (1940) Observations on herring gull soaring. *The Auk* 57: 219–224 | Soaring on air deflected upwards by ships, the sea surface and land; soaring to windward and "rising rapidly"; thermals over the sea when it is warmer than the air; "invariably laboured" flight when the air is as warm as the sea, except near obstructions |
| W75 | Woodcock, A.H. (1975) Thermals over the sea and gull flight behaviour. *Boundary-Layer Meteorology* 9 | Thermal soaring over the sea at winds of about 5–13 m/s when the sea is warmer than the air |
| S16 | Shepard, E.L.C., Williamson, C. & Windsor, S.P. (2016) Fine-scale flight strategies of gulls in urban airflows indicate risk and reward in city living. *Phil. Trans. R. Soc. B* 371: 20150394 | Herring and lesser black-backed gulls along Swansea's built-up seafront: they move their tracks with the wind to use updraughts over "features as small as a row of low-rise buildings" when the wind is onshore; the largest updraught estimated was 2.5 m/s; climb rates while gliding along the front were low (0.12 ± 0.36 m/s); they pick a narrow band of updraught, not the strongest; air speed rises with headwind and crosswind |
| M16 | McLaren, J.D., Shamoun-Baranes, J., Camphuysen, C.J. & Bouten, W. (2016) Directed flight and optimal airspeeds: homeward-bound gulls react flexibly to wind yet fly slower than predicted. *J. Avian Biol.* 47 | GPS-tracked lesser black-backed gulls: air speed rises with headwind as theory says, but stays about 30% below the calculated optimum speeds |
| SB16 | Shamoun-Baranes, J. et al. (2016) Flap or soar? How a flight generalist responds to its aerial environment. *Phil. Trans. R. Soc. B* 371: 20150395 | Lesser black-backed gulls flap more often than they soar, though soaring is cheaper; they soar where the air allows |
| HA92 | Hedenström, A. & Alerstam, T. (1992) Climbing performance of migrating birds as a basis for estimating limits for fuel-carrying capacity and muscle work. *J. Exp. Biol.* 164: 19–38 | Sustained climb rates of 15 species by radar, falling with body mass; up to about 2 m/s in small waders; no gull row was reached |
| A07 | Alerstam, T. et al. (2007) Flight speeds among bird species: allometric and phylogenetic effects. *PLoS Biol.* 5: e197 | Gulls in the slower part of the 8–23 m/s range of cruising speeds |
| T09 | Tennekes, H. (2009) *The Simple Science of Flight*, as quoted in the lift-to-drag list of Wikipedia's "Lift-to-drag ratio" | Herring gull best glide about 10 to 1 (a round figure, secondary) |
| RH01 | Rosén, M. & Hedenström, A. (2001) Gliding flight in a jackdaw: a wind tunnel study. *J. Exp. Biol.* 204 | Jackdaw: best glide 12.6 at 8.5 m/s, slowest sink 0.62 m/s |
| TH90 | Tucker, V.A. & Heine, C. (1990) Aerodynamics of gliding flight in a Harris' hawk. *J. Exp. Biol.* 149 | Best glide 10.9, slowest sink 0.81 m/s |
| HH11 | Henningsson, P. & Hedenström, A. (2011) Aerodynamics of gliding flight in common swifts. *J. Exp. Biol.* 214: 382–393 | Best glide 12.5 at 9.5 m/s |
| PG94 | Pierotti, R.J. & Good, T.P. (1994) Herring Gull. *The Birds of North America* 124 | Runs to take off |
| PM08 | Pennycuick, C.J. (2008) *Modelling the Flying Bird*, and the program Flight | The method used here to calculate what was not measured: induced drag factor 1.1–1.2, body drag coefficient 0.08–0.10, profile drag coefficient 0.014–0.02 |

## The bird

| # | Quantity | The bird | Source, sureness | Chosen for the game, and why |
| --- | --- | --- | --- | --- |
| 1 | Mass | 0.97 kg mean (0.76–1.26); males 1.05–1.25, females 0.80–0.98 | BTO, ADW; P01 0.925; A | 0.97 kg (the game uses accelerations, so mass appears only through wing loading) |
| 2 | Span | 1.35–1.46 m | P13, P01 1.35; ADW 1.37–1.46; A | 1.40 m |
| 3 | Wing area | 0.200 m² | P13, P01; B (one measured value, used twice) | 0.200 m² |
| 4 | Aspect ratio | 9.1–9.8 (span² / area) | derived from 2 and 3; B | 9.8 |
| 5 | Wing loading | 46–48 N/m² (0.97 kg × 9.81 / 0.200) | derived; B | 48 N/m² |
| 6 | Stall speed (straight, wings spread) | 6.2 m/s at a maximum lift coefficient of 2.0, 7.0 m/s at 1.6 | derived from 5 (V = √(2W / ρSC<sub>L</sub>)); the lift coefficient is not measured for this gull: wind-tunnel birds glide down to about 1.5–1.6 and flap past it; C | **6.6 m/s** (C<sub>L</sub> 1.8: a gull spreads its tail and alula to land, so a little past the gliding figure) |
| 7 | Minimum-power speed | about 9–10 m/s (calculated); gulls fly slower than calculated by about a third (M16) | P87, H98, PM08; C | best glide at 10 m/s, slowest sink at 7.6 m/s |
| 8 | Cruising (maximum-range) speed, flown | 11.8 ± 2.1 m/s (P01), 13.4 ± 1.4 m/s (P13, on migration); commuting gulls about 30% below the calculated optimum (M16) | A | **12 m/s**, the assist's cruise (it was 11.5) |
| 9 | Top level speed, flapping | not measured; the flown speeds' spread reaches 16–17 m/s, and into a headwind gulls fly faster (S16, M16) | P01, P13 (mean + 2 SD); C | sustained power gives about 17 m/s level; 18 with a burst (row 15); more into a headwind (the old `HEADWIND_HELP`, kept) |
| 10 | Top speed, diving | not found | D | 32 m/s with the wings folded (unchanged) |
| 11 | Best glide ratio | about 10 (T09); measured birds of this size and shape 10.9–12.6 (RH01, TH90, HH11); calculated for this gull 16–20 (PM08, an ideal wing; birds fall short of the calculation) | C | **11 to 1 at 10 m/s** (it was 11.5 at 9.5) |
| 12 | Glide ratio at speed | calculated 10 at 20 m/s for an ideal wing; measured birds fall off faster | PM08; C | 7 to 1 at 20 m/s (kept from the correction of 9 December) |
| 13 | Slowest sink | 0.62 (jackdaw), 0.81 (Harris' hawk); calculated 0.5 for this gull's ideal wing | RH01, TH90, PM08; C | **0.80 m/s at 7.6 m/s** (follows from row 11) |
| 14 | Sustained climb, flapping | not measured for gulls; radar climbs of migrants fall with mass, about 1 m/s for birds of a kilogram (HA92); calculated from a herring gull's flight muscle (about a sixth of its mass) the spare power at cruise lifts it 0.8–1.2 m/s | HA92, PM08; C | **about 1 m/s** at cruise (sustained power 20 W/kg; it was 4 m/s for ever) |
| 15 | Burst climb (take-off, a scramble) | not measured; a bird's muscle gives about twice its sustained power for some seconds | PM08; D | **about 3 m/s for some seconds**: burst power 40 W/kg, from a store of breath that lasts about 12 s of hard work and comes back in about 15 s of easy flying |
| 16 | Wingbeat, cruise | 2.3–2.5 Hz (C48, two field studies); 3.1 Hz (P01) | A | **2.8 Hz** cruising (its own beat), shallow |
| 17 | Wingbeat, climb and take-off | not measured; faster and fuller than in cruise (the general rule of PM08: frequency rises with the power asked) | D | **3.8 Hz** working hard, **4.2 Hz** in the take-off's first second, full strokes |
| 18 | Wingbeat, out of breath | (the bird slows its beat as it tires; not measured) | D | falls back to the cruise beat when the breath is spent |
| 19 | Load in a turn (lift in g) | not measured for gulls; the wing can give (V / V<sub>stall</sub>)² | aerodynamics; C | at most **3 g**, and never more than (V / 6.6)² |
| 20 | Bank in ordinary turns / tight turns | not measured; 30–45° is what film of gulls shows in a lazy turn, up to about 70° in a tight one | D (observation, no study found) | up to **70°** (3 g); the hands-off help no longer banks to 72° at 3.4 g |
| 21 | Turn radius | follows from 19: r = V² / (g √(n² − 1)). At 12 m/s and 3 g, 5.2 m; at 8 m/s and its lift limit (1.5 g), 5.8 m; at 20 m/s and 3 g, 14 m | derived; C | the same; the "pivot on the tail" now only when slower than flying speed (it gave a 17 m radius at 28 m/s, half the bird's) |
| 22 | Take-off from the ground, still air | runs a few steps and beats hard (PG94; universal in field guides); lifts off at about its stall speed | PG94; B | a leap at 3 m/s and full, quick beats for the first second (burst power); it is flying after about a second, 1.5–2.5 m up |
| 23 | Take-off into wind | the wind gives the airspeed: in a fresh breeze a gull simply opens its wings and rises | W40 (soaring to windward, rising); B | the leap is relative to the ground, so a headwind is airspeed at once: it rises nearly straight up in a breeze |
| 24 | Take-off from a perch or a roof edge | drops off and falls into flying speed | common observation; B | as now: off an edge it falls into its glide |
| 25 | Take-off from water | runs across the surface, feet pattering, several beats | common observation; B | as from the ground (the water's slower leap is kept) |
| 26 | Landing | approaches slow, spreads tail and wings, brings the feet forward, "a few quick flaps just as it lands" (C48), stalls on to the spot | C48; B | the brake is a flare: speed into a little height, tail fanned, feet down; slower than it can glide it lets itself down with quick, quiet, shallow beats (2.2 m/s down; they cost breath, and out of breath it drops at 3.5 m/s) |
| 27 | Hovering | only briefly, in a head wind or with hard beats (a gull picking food off the water hangs for a second or two) | observation; C | below flying speed in still air, the brake hovers by flapping (it is heard and it costs breath); out of breath it comes down in a parachute at 3 m/s |
| 28 | Hanging in a head wind (kiting) | over a cliff or a sea wall in a wind at least its slowest flying speed, with the updraught at least its slowest sink | W40, S16; B | a head wind of at least **7 m/s** (was 5) |
| 29 | Slope and building lift | updraughts up to 2.5 m/s over a seafront of buildings in an onshore wind; gulls choose a narrow band, not the strongest | S16; B | the town's wind (`flight/wind.ts`) gives about half the wind speed as updraught at a face: 2–3 m/s in File 1's breeze (unchanged) |
| 30 | Thermals | over the sea when it is warmer than the air; in winds up to about 13 m/s | W75; B | none modelled (a June afternoon over a cold river: Woodcock's "laboured" case) |
| 31 | Flap-gliding | flaps more than it soars in still air; glides where the air carries it (SB16) | SB16; B | the hands-off help flaps in bouts at its cruise and stops when rising air holds it |
| 32 | Walking | about 0.5–1 m/s; runs at about 2–3 m/s | observation, no study found; D | unchanged (walking is outside this round) |
| 33 | Swimming | paddles at about 0.5–1 m/s | observation; D | unchanged |
| 34 | What tires it | flapping: a gull flaps in bouts and glides or soars where it can (SB16, W40's "laboured" flight) | SB16, W40; B | the burst store (row 15). Running out is never a fall: it drops to its sustained power and the wingbeat slows |

## The polar used

Drag as a fraction of weight (`flight/aero.ts`): D/W = a V² s(V) + b n² / V², with a and b set by the best glide (11 at
10 m/s) and s(V) the wing swept back at speed (a third less parasitic drag by 20 m/s). Glide ratio and sink, straight:

| Air speed (m/s) | 6.6 | 7.6 | 10 | 12 | 14 | 16 | 20 | 24 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Glide ratio | 8.1 | 9.5 | 11.0 | 10.4 | 9.6 | 9.1 | 7.7 | 5.6 |
| Sink (m/s) | 0.82 | 0.80 | 0.91 | 1.15 | 1.46 | 1.77 | 2.59 | 4.27 |

(Calculated by the formula; the test measures it by flying. The power to fly level, drag × speed, is 8.9 W/kg at 10 m/s, 11.3 at 12, 17.3 at 16, 18.8 at 17 and 25 at 20.)

## Power

The bird's power is modelled as two figures per kilogram, both mechanical (what the wings put into the air):

- **Sustained, 20 W/kg.** Power needed to fly level is drag × speed: 8.9 W/kg at 10 m/s, 11 W/kg at 12 m/s, about 20 W/kg at
  17.5 m/s. So the sustained figure is what lets it cruise all day, climb about 1 m/s at cruise and reach about
  17 m/s flat out: the three things the sources do support (rows 8, 9, 14).
- **Burst, 40 W/kg**, for as long as its breath lasts (about 12 s of the hardest work), then back to sustained. The
  breath comes back while it glides or cruises easily, and while it stands or floats (all of it in about 15 s).
- **A gale allowance (a game rule, not the bird's).** Flapping hard into a headwind of 8 m/s or more, the burst does
  not run out: all of it from 12 m/s. A real herring gull sits a gale out; File 6's gale (22 rising to 34 knots) asks the
  player to work up the valley against it, and at sustained power alone the bird stood still at the College and the
  Harbour Office. At height in a gale it still stands still or slips back; low down and in the lee it makes ground.
  In calm air and in the files' breezes it changes nothing (`GALE_FROM`, `GALE_SPAN` in `src/gull/game/gull.ts`).

Thrust from a wingbeat is that power divided by the air speed, and no more than a full stroke can give at a standstill
(6.5 m/s², the old figure for a hard flap). This is chosen (D), argued from the shape of the problem rather than a
measurement of a herring gull: no study was found that measured one's power.
