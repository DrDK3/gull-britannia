# Seaplanes, June 1967

What a harbour the size of Dartmouth could have seen alight on it in June 1967, and what the game's courier seaplane is
drawn as and why (`src/gull/game/seaplanes.ts`, `src/gull/view/floatModel.ts`; the owner, 28 December 2026). The game's
occupation is alternate history; the machines are the real ones of that month. No real unit, registration, maker's name
or badge is drawn.

Each figure is marked: **V** read in the source named at the foot, during this work; **M** from memory of the type's
published figures, not checked, and to be checked against a printed source; **E** worked out or judged for the game.

## Who still had them

| Machine | Whose | June 1967 | Could the Dart have seen one | Span × length (m) | On the water | Engines and note | Crew |
| --- | --- | --- | --- | --- | --- | --- | --- |
| An-2 on floats (An-2V; built in Poland as the An-2M or W) | Soviet civil and military | in service; the ordinary light transport of the whole bloc **V** | yes: it needs a few hundred metres | 18.2 × 12.4 **V** (the landplane's length; the floats' is not given) | twin floats on braced struts **V** | one nine-cylinder radial of about 1,000 hp, four blades **V**: a low, uneven rumble | 1 to 2 **V** |
| Be-12 | Soviet Naval Aviation | in service since the 1960s; built 1960 to 1973 **V** | lying to a buoy, yes (one does: `additions.md` A1); alighting, no: her run is of the order of a kilometre **M** | 29.84 × 30.11 **V** | a hull, tip floats | two turboprops **V** | 4 **V** |
| Be-6 | Soviet Naval Aviation | being replaced by the Be-12 **M** | no: larger still | 33 × 23.5 **M** | a hull, tip floats | two big radials **M** | 8 **M** |
| Sunderland and the Short boats | the RAF | gone: the last British squadron gave its up in 1957 and the Far East's in 1959 **M** | no, and it would be the anachronism a spotter noticed | 34.4 × 26 **M** | a hull | four radials | |
| Solent, Sandringham | British airlines | gone from British waters: the last flying-boat services from Southampton ended in 1958 **M** | no | 34.4 × 26 **M** | a hull | four radials | |
| Small American amphibians, a private British owner's | British civil | a handful at most **M** | possible, and rare enough to need a story | 12 to 15 × 10 to 12 **M** | a hull | two small radials or flat sixes | 1 |
| Light aeroplanes on floats | British civil | very few; almost none in the south-west **M** | possible | 10 to 11 × 8 **M** | twin floats | one flat six | 1 |

So: Britain had, for practical purposes, stopped. The Royal Air Force had no flying boats in 1967 and nor had any British
airline. An honest British seaplane on the Dart that summer would be one private owner's, and nobody's timetable. The
Soviet side still flew both kinds.

## The choice (D567)

**The garrison's courier: an An-2 on floats.** The Kommandatura lives on paper; the cruiser in the Range and the
submarine at Sandquay each send returns; the roads and the railway are British and go by the timetable. So the week's
forms come by air, and last week's go home corrected. She is the smallest and slowest real machine that would do it,
which is why she is the only one that fits the river. The big flying boat stays where she is, at her buoy above the
Lower Ferry (D274): she has nowhere to run. A Soviet type rather than a British one because the record has no British
one to draw.

She is called «Копия» ("Copy") and numbered 14, both the game's own. Naval grey over pale blue-grey, red stars as the
other machines wear them, the name in small letters below the cockpit.

## Her figures, and what was made of them

| | Record | The game (`FP`, `FLOAT_SPEED`) |
| --- | --- | --- |
| Upper span | 18.2 m **V** | 18.2 m |
| Lower span | 14.2 m **V** | 14.2 m |
| Length | 12.4 m **V** | 12.4 m, nose of the spinner to the rudder |
| Height | 4.1 m on wheels, tail down **V** | 5.75 m from the waterline to the fin's top, level on floats **E** |
| Gross weight | 5,440 kg **V** | floats sit 0.72 m deep **E** (two floats 9.5 m long and 1.04 m wide) |
| Propeller | four blades **V**; 3.6 m across **M** | 3.6 m |
| Stall | about 50 km/h **V** (the handbook gives none; the slats come out at about 64) | |
| Approach | 85 to 95 km/h **M** | 97 km/h over the threshold, 79 at the touch |
| Cruise | 190 km/h **V** | 151 km/h coming in **E** |
| Climb | 3.5 m/s **V** | 1 in 10: 2.5 m/s at the unstick, 3.8 at 137 km/h |
| Run to unstick, on water | not found; 200 to 350 m **M** | 330 m in still air |
| Run to stop, on water | not found | 214 to 238 m from the touch to a taxi **E** |
| Taxi | not found | 5 m/s, about 10 knots **E** |

## The water

Everything below was measured against the plans (`tests/gull/seaplanes.test.ts`), not chosen by eye. Wanted: a straight
run of 600 m or more at least 16 m clear of everything on either side, and a way in and out over water.

| Candidate | Longest straight water with 25 m each side | Verdict |
| --- | --- | --- |
| **The lower reach**: from off the Lower Ferry, bearing 123°, out between the castles to the sea | **over 2,000 m**, and 30 m each side | **used.** Nothing is moored in it, no timetabled boat crosses it below the Lower Ferry, the bed is 9 m below datum, and both ends of a flight are over the sea |
| Between the ferries, up the middle of the harbour (bearing about 3°) | 1,470 m | not used: both ferries, the passenger ferry and the Duke of Devonshire all cross or follow it, two of the helicopters' stations are on it, and the way out at either end is over a town |
| Above the Higher Ferry, off Noss (bearing 162 to 174°) | 1,200 to 1,400 m | not used: hills on both sides and at both ends, the Totnes boat down the middle, and a mile from most players |
| The Range | 1,000 to 1,600 m | not used for the run: a sea there, and out of sight of the town. It is where she turns when she is sent round |

She comes in and lands up the reach and takes off down it, so the open sea is under the whole of the approach and the
climb. The south-westerlies of the files are then on her beam both ways: 13 knots across in the breeze, and a tail wind
of 5 on the way out. That is within what so slow a machine is flown in **M**; a pilot with a choice would like it better
on the nose, and the hills do not give him one. She does not fly in a gale.

## Sources

Read for facts and figures; no text or picture copied.

- Antonov An-2, Wikipedia (figures of the landplane; the floatplane versions; the engine; the stall):
  https://en.wikipedia.org/wiki/Antonov_An-2
- Beriev Be-12, Wikipedia (figures, dates, crew): https://en.wikipedia.org/wiki/Beriev_Be-12
- The Be-6's article was asked for once and the site refused (too many requests); it was not asked again. Everything
  marked **M** above rests on no source read here.
