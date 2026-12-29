# The sound audit

Written 29 December 2026, before a sound was changed. Nobody who made this can hear: every line is a measurement or a count, and says of what.

**How it was measured.** Every take of every effect as it is baked (`npx tsx tools/foley/audit.ts --md`): its loudest 400 ms (BS.1770, LUFS), true peak, length, attack (from its first sound to nine-tenths of the strike it opens with), thirds of an octave from 50 Hz to 10 kHz, and how alike its takes are. **How it was counted.** The literal stranger (`tests/gull/stranger.ts`, the player's own inputs only) played File 1 to its end (97 s, the review's first start) and ten minutes of free flight on the real town, with the sound's own watcher, the beds' scattered sounds and the message bus stepped beside it, and every sound asked for was written down with its time. One start of each: a count here is an order of magnitude, not a statistic.

## What is there

166 one-shots (163 baked from code, 3 of the score's stings), 45 beds and the score. **The interface has none.** Nothing under `src/gull/ui/` asks for a sound: no focus, press, sheet, switch or slider. Nor has a line of Mother's, a toast, a banner, a warning plate, a photograph or the pause. In File 1's 97 seconds that is 15 radio lines, 20 toasts, 2 banners and 27 changes of prompt, in silence.

## What is wrong, by measure

1. **The rewards are quieter than anyone asked for.** A struck sound meets the bake's peak limit (−3 dBFS) before it reaches its loudness, so 26 effects fall 3 dB or more short: the delivery's stamp is asked for −16 LUFS and gives −21 to −24, an order's tick −20 and gives −21 to −24, the tag's shutter −18 and gives −21 to −25, a splat −18 and gives −25 to −28, a bonk −18 and gives −22 to −25. They are a hard first crack and no body after it.
2. **And uneven.** Eighteen effects have takes 2 dB or more apart, by how the crack happened to fall: the same delivery is 2.6 dB louder one time than the next, a tag 4.2 dB.
3. **A wingbeat is asked for up to 30 times a second.** The game says "flap" each time the wings begin again, so a hand that taps the key (the stranger's) had 3,503 beats in ten minutes, 1,466 of them within 50 ms of the last. At most four or five can be told apart. Kept 0.17 s apart they are 1,650, about the bird's own beat.
4. **Boots and voices are the harbour's commonest sound after wings:** a passer-by's boot 205 times in ten minutes of free flight and 128 times in File 1, up to seven in a second, with a third at 3.2 kHz that stands 10 dB proud: a tick, not a boot.
5. **Harsh:** 21 effects have a third between 2 and 5 kHz more than 6 dB proud that are not one note by nature. The gull's own call is among them (7 dB at 3.2 kHz), the beak (21 dB at 4 kHz), the shutter (15 dB at 5 kHz), the steps on stone and slate (9 to 10 dB).
6. **Few takes:** 49 effects have three. Heard rarely, that does no harm (a tank's gun); an award, every rung of the ladder and an order's stamp are among them.
7. **Two are thin** (a thing with weight and under 5 per cent of its power below 250 Hz): the tumble (5) and the ladder's top (2). The splat and the bonk are the other way: 70 and 91 per cent below 250 Hz, a thud with nothing on top that a telephone's loudspeaker (nothing under 350 Hz) would not give at all.
8. **No clicks.** No take begins or ends on a step (the bake ramps both).
9. **The same sound twice running** does not happen: a take is never one of the last half (`TakeBag`). But two deliveries' takes are 0.81 alike and two bonks 0.87.

## How often

| | File 1 (97 s) | Free flight (600 s) | Most in a second |
| --- | ---: | ---: | ---: |
| `flap` | 476 (218 kept 0.17 s apart) | 3,503 (1,650) | 30 |
| `boot` (passers-by) | 128 | 205 | 7 |
| a prompt, silent | 27 | 20 | 4 |
| `gull_far` | 10 | 90 | 3 |
| a radio line, silent | 15 | 33 | 2 |
| `lap` | 38 | 43 | 2 |
| `track_squeal` (the tank) | 13 | 53 | 1 |
| `voice_far` | 26 | 41 | 2 |
| `jackdaw` | 5 | 52 | 3 |
| `wave` | 0 | 50 | 2 |
| a toast, silent | 20 | 18 | 2 |
| `wind_gust` | 5 | 28 | 1 |
| `land` | 7 | 24 | 1 |
| `step_quay` | 2 | 22 | 5 |
| `takeoff` | 7 | 21 | 1 |
| `objective` | 7 | 16 | 1 |
| a banner, silent | 2 | 16 | 2 |
| `kittiwake` | 0 | 20 | 1 |
| `door_far` | 7 | 13 | 1 |
| `dog_far` | 5 | 12 | 3 |
| `car_far` | 4 | 10 | 1 |
| `gull_mew` | 3 | 7 | 1 |
| `tell` | 8 | 0 | 2 |
| `step_roof`, `step_wood`, `step_mud` | 5 | 7 | 1 |
| `whistle` | 3 | 3 | 1 |
| `grab` | 4 | 0 | 2 |
| `oi` | 2 | 2 | 1 |
| `deliver` | 1 | 2 | 1 |
| `bonk`, `tumble` | 1 | 4 | 1 |
| `gulp` | 2 | 0 | 1 |

The first `objective` is at half a second into File 1 and seven are heard in the file. The interface is not in these counts: a stranger presses at least three controls before the first of them.

Two of one name within 50 ms: `flap` (1,615 times in both), `boot` (17), `lap` (2), `grab` (once: the beak and the errand's cue at once).

## The order of work

**The interface's family first** (there is none), then the thirty a stranger meets most, in the order they count for him: what the hand does, what it earns, what warns it.

1. `flap`, and its rule (one beat in 0.17 s). 2. `objective`. 3. `deliver`. 4. `tag`. 5. `grab`. 6. `land`. 7. `takeoff`. 8. `step_quay`. 9. `step_roof`. 10. `step_wood`. 11. `boot`. 12. the radio opening. 13. the radio closing. 14. a toast. 15. a banner. 16. `squawk`. 17. `long_call`. 18. `gull_far`. 19. `poop`. 20. `splat`. 21. `bonk`. 22. `tumble`. 23. `gulp`. 24. `rung_up_1`. 25. `rung_up_2`. 26. `rung_up_3` and `rung_top`. 27. `rung_down_2`, `1`, `0`. 28. `alert` and `spotted`. 29. `lost`. 30. `orderstamp`, `medal`, and a photograph.

**The worst by measure**, whoever hears them: `splat` (10 dB short), `bonk` (7 dB short, two takes 0.87 alike), `gulp` (9.5 dB short, 7 dB between takes, a click at 3.2 kHz), `deliver` (8 dB short), `tag` (7 dB short and 15 dB proud), `grab` (21 dB proud), `rung_up_1` (6.5 dB short), `torpedo_away`, `crate_land` (6 dB between takes), `chalk_puff`, `jet_strike`, `stomp`.

## The mix as it stood

The states of the mix at the default volumes, at the output (`tools/measure-stage.cjs states`):

| State | LUFS | Loudest 400 ms | True peak (dBTP) |
| --- | ---: | ---: | ---: |
| title | −46.6 | −42.8 | −32.3 |
| briefing | −21.4 | −18.6 | −4.0 |
| calm | −23.0 | −13.6 | −6.8 |
| street | −20.5 | −19.3 | −5.9 |
| afloat | −25.5 | −20.0 | −9.1 |
| inside | −17.7 | −14.8 | −4.2 |
| carrying | −24.1 | −20.1 | −3.0 |
| watched1 | −20.4 | −17.4 | −4.1 |
| watched2 | −20.1 | −13.2 | −3.9 |
| watched3 | −19.9 | −12.2 | −4.1 |
| seen | −19.6 | −11.4 | −4.0 |
| warning | −18.9 | −13.5 | −5.9 |
| pass | −19.0 | −12.8 | −4.2 |
| gun | −20.9 | −18.9 | −4.3 |
| end | −15.9 | −13.7 | −4.9 |
| paused | −57.4 | −54.1 | −43.2 |

The end of the chain is a compressor (20:1 over −6 dBFS, 2 ms), not a limiter: it holds nothing that rises faster than its attack. It has held −3 dBTP at worst only because nothing before it was loud. The title and the pause are the score alone, 25 LU under the rest.

The worst there can be (24 voices, 12 beds, five jets) takes 924 ms of rendering a second on speakers and 771 on headphones on this machine as it was that morning, with four other agents on it (`cost`; the difference between the two is the machine's, so a comparison is made side by side, never with these).

## The harbour and the weather, by place

What SoundWatch reads at twenty-one places of the real town and the beds that makes, each at its level at the ear before the effects and master volumes (dB RMS, reckoned as `tests/gull/soundPlaces.test.ts` does; the loudest five over −56). The day, dusk and night are three darknesses; 34 knots is a full gale.

| Place | By day, 6 kn | At dusk, 9 kn | At night, 6 kn | By day in a gale, 34 kn |
| --- | --- | --- | --- | --- |
| The Embankment’s rail | town −28, water −36, wind −42, post:station −43, gulls −44 | town −30, water −35, wind −41, post:station −43, gulls −47 | town −34, water −36, wind −42, post:station −43, quay −54 | gale −25, town −28, wind −28, water −30, rigging −31 |
| Bayard’s Cove’s quay | wind −42, water −43, gulls −44, quay −56 | wind −41, water −42, gulls −47, quay −56 | wind −42, water −43, gulls −54, quay −56 | gale −25, wind −28, rigging −31, water −37, gulls −44 |
| The Boat Float’s mud, low water | town −28, water −42, wind −42, post:station −48, gulls −49 | town −30, wind −41, water −42, post:station −48, gulls −53 | town −34, water −42, wind −42, post:station −48, quay −56 | gale −25, town −28, wind −28, rigging −33, water −36 |
| The Boat Float’s rail, high water | town −28, wind −42, gulls −48, jackdaws:saviours −52, water −52 | town −30, wind −41, gulls −51, water −52, post:station −53 | town −34, wind −42, water −52, post:station −53 | gale −25, town −28, wind −28, rigging −37, water −46 |
| Foss Street | town −32, wind −42, gulls −52, jackdaws:saviours −53, roofs −53 | town −34, wind −41, gulls −55 | town −38, wind −42 | gale −25, wind −28, town −32, gulls −52, jackdaws:saviours −53 |
| The market | wind −42, gardens −44, town −45, gulls −52, roofs −53 | wind −41, town −47, gardens −49, gulls −55 | wind −42, town −51, night −54 | gale −25, wind −28, gardens −44, town −45, gulls −52 |
| St Saviour’s roof | gardens −39, jackdaws:saviours −42, wind −42, gulls −52, roofs −53 | wind −41, gardens −44, jackdaws:saviours −47, gulls −55 | wind −42, night −54 | gale −25, wind −28, gardens −39, jackdaws:saviours −42, gulls −52 |
| A lane on the hill | gardens −40, wind −42, gulls −52, roofs −53 | wind −41, gardens −44, gulls −55 | wind −42, night −54 | gale −25, wind −28, gardens −40, gulls −52, roofs −53 |
| Townstal | gardens −38, wind −42, roofs −53 | wind −41, gardens −43 | wind −42, night −54 | gale −25, wind −28, gardens −38, roofs −53 |
| The College’s terrace | gardens −38, jackdaws:college −42, wind −42, roofs −53, gulls −54 | wind −41, gardens −43, jackdaws:college −47 | wind −42, night −54 | gale −25, wind −28, gardens −38, jackdaws:college −42, roofs −53 |
| Sandquay’s yard | yard −42, wind −42, post:sandquay −47, gardens −48, gulls −52 | wind −41, yard −42, post:sandquay −47, gardens −53, gulls −55 | wind −42, post:sandquay −47 | gale −25, wind −28, rigging −41, yard −42, post:sandquay −47 |
| Mid-river off the station, 3 m | wind −42, gulls −44, reach −51, river −55 | wind −41, gulls −47, river −51, reach −54 | wind −42, gulls −54, river −55 | gale −25, wind −28, rigging −31, river −40, gulls −44 |
| Mid-river, 60 m up | wind −42, gulls −44, reach −51 | wind −41, gulls −47, reach −54 | wind −42, gulls −55 | gale −25, wind −28, rigging −34, gulls −44, reach −51 |
| Off the Embankment, afloat | wind −42, gulls −44, reach −51, river −55 | wind −41, gulls −47, river −51, reach −54 | wind −42, gulls −54, river −55 | gale −25, wind −28, rigging −31, river −40, gulls −44 |
| Kingswear station | town −28, station −41, jackdaws:thomas −42, post:kingswear −42, wind −42 | town −30, wind −41, station −41, post:kingswear −42, jackdaws:thomas −47 | town −34, station −41, post:kingswear −42, wind −42 | gale −25, town −28, wind −28, station −41, rigging −41 |
| The wood above Kingswear | wood −39, wind −42, trees −45 | wind −41, trees −41, wood −44 | wind −42, night −45, trees −45 | gale −25, wind −28, trees −30, wood −39 |
| Gallants Bower | wood −39, wind −42, trees −45, gulls −52, surf −56 | wind −41, trees −41, wood −44, gulls −55, surf −56 | wind −42, night −45, trees −45, surf −56 | gale −25, wind −28, trees −30, wood −39, gulls −52 |
| The hill’s top | fields −38, wind −42 | fields −40, wind −41 | wind −42, fields −47, night −53 | gale −25, wind −28, fields −32 |
| Old Mill Creek, low water | creek −38, wind −42, gulls −51 | wind −41, creek −41, gulls −54 | wind −42, creek −46 | gale −25, wind −28, rigging −34, creek −38, water −51 |
| The rocks under the Old Battery | surf −33, wood −39, wind −42, trees −45, gulls −47 | surf −33, wind −41, trees −41, wood −44, gulls −50 | surf −33, wind −42, night −45, trees −45, swell −52 | gale −25, wind −28, trees −30, rigging −33, surf −33 |
| The Range | swell −35, wind −42, gulls −44, river −55 | swell −35, wind −41, gulls −47, river −51 | swell −35, wind −42, gulls −54, river −55 | gale −25, wind −28, rigging −31, swell −32, river −40 |

- **What is the same everywhere**: the wind (−42 dB in a light air), by design, and in a gale the gale itself (−25), which stands 3 dB or more over everything but the crowd. The wind and the gull’s own rush are the only beds in every place.
- **O-80 holds**: water leads nowhere; it is second on the Embankment and at Bayard’s Cove, 8 dB under the town at the first and level with the wind at the second. No bell is in any bed but the boom’s buoy.
- **What was wrong**: a gale blew in the rigging (−41 dB) at Townstal, on the hill’s top and in the woods, a mile from the nearest mast. It now needs water or a shore about (`soundscape.ts`, a description only: no guard hears a bed).
- **What is thin**: a hill street at night is the wind and an owl twelve decibels under it. A town asleep is nearly that; it is left, and written down here in case the owner finds it empty.

## After (agent mixdown)

The same measure over the same 163 effects and the 14 new ones: harsh 21 → 9, short 26 → 7, uneven 18 → 6, too few takes 49 → 31, alike 6 → 3. The birds of "tone" are birds and are left. 39 sounds were made again:

| Sound | Takes | LUFS | Centroid | Faults | Takes now | LUFS now | Centroid now | Faults now |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- |
| `squawk` | 10 | −16.0 | 2163 | harsh | 10 | −16.0 | 1500 | none |
| `long_call` | 5 | −16.0 | 2042 | harsh | 7 | −16.0 | 1465 | none |
| `flock` | 4 | −16.0 | 1671 | none | 4 | −16.0 | 1613 | harsh |
| `gull_far` | 14 | −24.0 | 1921 | harsh | 14 | −24.0 | 1545 | none |
| `takeoff` | 10 | −21.6 | 1249 | short, uneven | 10 | −21.0 | 970 | none |
| `land` | 8 | −22.0 | 1066 | none | 8 | −21.0 | 842 | none |
| `bonk` | 4 | −22.4 | 172 | dull, alike, short, uneven | 6 | −18.0 | 881 | none |
| `tumble` | 3 | −18.0 | 1298 | thin, few | 5 | −18.0 | 1284 | none |
| `grab` | 4 | −23.4 | 3809 | harsh, short, uneven | 6 | −23.0 | 1592 | none |
| `gulp` | 3 | −22.6 | 962 | harsh, few, short, uneven | 5 | −21.0 | 584 | none |
| `poop` | 4 | −26.0 | 1641 | none | 6 | −26.0 | 1478 | none |
| `splat` | 5 | −25.2 | 630 | short, uneven | 8 | −19.0 | 1151 | none |
| `step_roof` | 10 | −30.0 | 2492 | harsh, alike | 12 | −30.0 | 1334 | none |
| `step_quay` | 10 | −31.0 | 1449 | harsh | 12 | −31.0 | 864 | alike |
| `step_wood` | 10 | −30.0 | 323 | dull, alike | 12 | −30.0 | 326 | dull |
| `step_steel` | 10 | −30.0 | 1473 | none | 12 | −30.0 | 1457 | none |
| `boot` | 12 | −26.1 | 1499 | harsh, short, uneven | 12 | −24.0 | 607 | none |
| `stomp` | 4 | −27.0 | 1522 | harsh, short | 4 | −21.1 | 576 | none |
| `jet_strike` | 3 | −16.7 | 826 | harsh, few, short, uneven | 4 | −15.1 | 757 | none |
| `tank_gun` | 3 | −21.3 | 195 | few, short | 4 | −13.7 | 616 | none |
| `sam_launch` | 3 | −20.6 | 387 | few, short | 4 | −14.3 | 444 | none |
| `sam_pass` | 3 | −17.2 | 2821 | few, short | 4 | −15.0 | 2784 | none |
| `trolley` | 3 | −26.0 | 510 | few | 3 | −26.0 | 428 | few |
| `cart_far` | 6 | −30.0 | 345 | none | 6 | −30.0 | 365 | none |
| `spotted` | 3 | −21.2 | 2364 | harsh, few, short | 4 | −17.1 | 395 | none |
| `deliver` | 4 | −21.2 | 229 | dull, alike, short, uneven | 5 | −16.6 | 580 | none |
| `objective` | 5 | −21.1 | 503 | slow, short, uneven | 7 | −19.1 | 1036 | slow |
| `tag` | 4 | −21.0 | 3271 | harsh, short, uneven | 6 | −18.1 | 1228 | none |
| `orderstamp` | 3 | −19.5 | 317 | dull, few, short | 4 | −16.2 | 583 | none |
| `medal` | 3 | −17.0 | 3013 | tone, few | 4 | −17.0 | 1399 | none |
| `alert` | 3 | −14.0 | 1290 | few | 4 | −14.0 | 1296 | none |
| `lost` | 3 | −21.2 | 707 | few, short | 4 | −18.1 | 605 | none |
| `rung_up_1` | 3 | −18.9 | 860 | few, short, uneven | 4 | −16.1 | 857 | none |
| `rung_up_2` | 3 | −19.0 | 1242 | harsh, few, short | 4 | −15.1 | 886 | none |
| `rung_up_3` | 3 | −14.0 | 1113 | few | 4 | −14.0 | 1089 | none |
| `rung_top` | 3 | −13.0 | 1180 | thin, few | 4 | −13.0 | 1193 | thin |
| `rung_down_2` | 3 | −19.0 | 687 | few | 4 | −19.0 | 546 | none |
| `rung_down_1` | 3 | −19.0 | 470 | dull, few | 4 | −19.1 | 434 | dull |
| `rung_down_0` | 3 | −19.0 | 494 | dull, few, uneven | 4 | −19.0 | 407 | dull |

## Every effect, as it was

"Asked" is the loudness the effect was asked for and "reached" what its takes came to. The faults are `tools/foley/audit.ts`'s: **thin**, **harsh**, **dull** and **slow** (a struck thing with its centre under 500 Hz, or over 10 ms to its strike), **alike** (two takes over 0.8), **few** (under four takes), **short** (3 dB or more under what was asked), **uneven** (2 dB or more between takes), and **tone**, which is no fault: one note by nature.

| Sound | Takes | Asked (LUFS) | Reached (LUFS) | Peak (dBTP) | Length (s) | Attack (ms) | Centre (Hz) | Under 250 Hz | Proudest third, 2 to 5 kHz | Most alike | Faults |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| squawk | 10 | -16 | -16.0 | -5.7 | 1.11 | 30.6 | 2163 | 0% | 7.2 dB at 3175 | 0.13 | harsh |
| long_call | 5 | -16 | -16.0 | -5.9 | 2.66 | 43.6 | 2042 | 0% | 7.3 dB at 3175 | 0.05 | harsh |
| gull_mew | 8 | -18 | -18.0 | -9.2 | 0.61 | 49.0 | 1488 | 0% | 10.3 dB at 2000 | 0.35 | tone |
| gull_alarm | 4 | -17 | -17.5 to -17.0 | -2.9 | 0.81 | 11.3 | 1435 | 0% | 4.6 dB at 2520 | 0.16 |  |
| gull_beg | 3 | -22 | -22.0 | -15.7 | 1.00 | 26.5 | 2955 | 0% | 30.7 dB at 2520 | 0.16 | tone, few |
| flock | 4 | -16 | -16.0 | -3.9 | 1.70 | 22.6 | 1671 | 0% | 6.0 dB at 3175 | 0.06 |  |
| gull_far | 14 | -24 | -24.0 | -10.0 | 1.24 | 36.2 | 1921 | 0% | 7.1 dB at 3175 | 0.17 | harsh |
| flap | 16 | -24 | -24.0 | -3.3 | 0.29 | 41.9 | 1110 | 16% | 0.4 dB at 2000 | 0.24 |  |
| takeoff | 10 | -20 | -26.2 to -21.6 | -2.9 | 0.93 | 3.5 | 1249 | 10% |  | 0.34 | short, uneven |
| land | 8 | -22 | -22.0 | -3.7 | 0.42 | 47.3 | 1066 | 34% | 1.0 dB at 4000 | 0.35 |  |
| bonk | 4 | -18 | -25.5 to -22.4 | -3.0 | 0.22 | 3.2 | 172 | 91% |  | 0.87 | dull, alike, short, uneven |
| tumble | 3 | -18 | -18.0 | -3.5 | 1.06 | 38.2 | 1298 | 5% | 2.5 dB at 2520 | 0.05 | thin, few |
| feathers | 3 | -20 | -20.0 | -2.8 | 0.81 | 37.4 | 1838 | 0% | 1.1 dB at 2000 | 0.24 | few |
| grab | 4 | -22 | -26.9 to -23.4 | -2.3 | 0.15 | 1.0 | 3809 | 0% | 21.3 dB at 4000 | 0.54 | harsh, short, uneven |
| gulp | 3 | -20 | -29.5 to -22.6 | -2.7 | 0.46 | 43.8 | 962 | 41% | 20.3 dB at 3175 | 0.53 | harsh, few, short, uneven |
| poop | 4 | -26 | -26.0 | -4.8 | 0.13 | 10.3 | 1641 | 0% | 0.2 dB at 2000 | 0.30 |  |
| splat | 5 | -18 | -28.5 to -25.2 | -2.9 | 0.11 | 4.5 | 630 | 70% |  | 0.55 | short, uneven |
| step_roof | 10 | -30 | -30.0 | -5.0 | 0.09 | 3.4 | 2492 | 0% | 9.8 dB at 2520 | 0.81 | harsh, alike |
| step_quay | 10 | -31 | -31.0 | -4.4 | 0.04 | 2.6 | 1449 | 1% | 9.4 dB at 3175 | 0.75 | harsh |
| step_wood | 10 | -30 | -30.0 | -6.1 | 0.16 | 5.3 | 323 | 53% |  | 0.82 | dull, alike |
| step_steel | 10 | -30 | -30.0 | -16.5 | 0.40 | 9.5 | 1473 | 0% | 3.6 dB at 2520 | 0.52 |  |
| step_mud | 6 | -30 | -30.0 | -11.8 | 0.24 | 20.3 | 562 | 0% |  | 0.48 |  |
| splash | 4 | -16 | -22.0 to -17.7 | -3.0 | 0.98 | 8.4 | 1042 | 44% |  | 0.27 | short, uneven |
| float_touch | 3 | -17 | -18.1 to -17.0 | -3.0 | 2.54 | 10.4 | 2060 | 41% | 2.2 dB at 2000 | 0.11 | few |
| plop | 5 | -22 | -23.7 to -22.6 | -3.0 | 0.29 | 10.4 | 1189 | 0% |  | 0.81 | alike |
| paddle | 6 | -28 | -28.0 | -9.0 | 0.24 | 35.2 | 884 | 19% |  | 0.20 |  |
| skim | 4 | -22 | -22.0 | -8.4 | 0.51 | 40.5 | 3191 | 0% |  | 0.07 |  |
| lap | 14 | -26 | -26.0 | -7.5 | 1.08 | 51.2 | 292 | 41% |  | 0.46 |  |
| lap_hull | 10 | -26 | -26.0 | -7.8 | 1.08 | 51.9 | 178 | 94% |  | 0.69 |  |
| drip | 8 | -26 | -26.0 | -3.4 | 0.05 | 2.7 | 1863 | 0% | 10.4 dB at 2000 | 0.88 | tone, alike |
| mud_pop | 10 | -28 | -28.0 | -9.4 | 0.15 | 4.2 | 879 | 0% |  | 0.77 |  |
| oi | 5 | -16 | -16.0 | -4.2 | 0.35 | 49.7 | 727 | 2% |  | 0.47 |  |
| shoo | 5 | -17 | -17.0 | -5.0 | 0.49 | 32.3 | 2225 | 8% | 5.2 dB at 2520 | 0.15 |  |
| huh | 5 | -20 | -20.0 | -5.9 | 0.32 | 29.7 | 798 | 4% |  | 0.75 |  |
| gasp | 5 | -21 | -21.0 | -4.4 | 0.22 | 45.3 | 1226 | 0% |  | 0.24 |  |
| whoop | 4 | -18 | -18.0 | -6.8 | 0.46 | 54.5 | 574 | 0% |  | 0.70 |  |
| tell | 4 | -22 | -22.0 | -5.3 | 0.29 | 38.8 | 2042 | 3% | 3.8 dB at 4000 | 0.15 |  |
| voice_far | 14 | -26 | -26.0 | -7.4 | 0.91 | 29.1 | 969 | 4% |  | 0.36 |  |
| shout_far | 5 | -22 | -22.0 | -10.3 | 0.61 | 13.1 | 805 | 3% |  | 0.37 |  |
| wireless | 4 | -28 | -28.0 | -8.9 | 3.00 | 37.3 | 1507 | 0% | 7.8 dB at 2520 | 0.08 | tone |
| whistle | 5 | -18 | -18.0 | -14.4 | 0.69 | 23.1 | 2656 | 0% | 38.1 dB at 2520 | 0.19 | tone |
| whistle_far | 4 | -24 | -24.0 | -18.8 | 0.49 | 25.8 | 2537 | 0% | 38.3 dB at 2520 | 0.15 | tone |
| guard_whistle | 3 | -18 | -18.0 | -14.5 | 1.07 | 24.9 | 3039 | 0% | 34.2 dB at 2520 | 0.12 | tone, few |
| boot | 12 | -24 | -29.5 to -26.1 | -2.9 | 0.10 | 2.3 | 1499 | 3% | 10.3 dB at 3175 | 0.72 | harsh, short, uneven |
| boot_steel | 6 | -24 | -24.0 | -11.3 | 0.43 | 8.1 | 1268 | 0% |  | 0.55 |  |
| stomp | 4 | -20 | -28.4 to -27.0 | -2.9 | 0.11 | 3.2 | 1522 | 3% | 10.0 dB at 3175 | 0.60 | harsh, short |
| kick | 4 | -22 | -22.0 | -4.0 | 0.22 | 7.9 | 1444 | 1% | 0.5 dB at 3175 | 0.20 |  |
| throw | 4 | -21 | -23.7 to -21.0 | -2.9 | 0.38 | 16.3 | 1560 | 1% |  | 0.17 | uneven |
| bark | 4 | -17 | -19.2 to -17.4 | -2.7 | 0.27 | 15.3 | 1481 | 0% | 3.9 dB at 2520 | 0.39 |  |
| dog_far | 8 | -26 | -26.0 | -10.8 | 0.53 | 13.3 | 682 | 0% |  | 0.31 |  |
| tea | 4 | -22 | -22.0 | -7.7 | 0.91 | 1.7 | 2196 | 0% | 14.1 dB at 2000 | 0.28 | tone |
| samovar | 3 | -28 | -28.0 | -16.2 | 2.20 | 44.6 | 2238 | 18% | 29.2 dB at 3175 | 0.03 | tone, few |
| kettle | 3 | -30 | -30.0 | -26.6 | 2.60 | 42.9 | 1984 | 0% | 29.4 dB at 2000 | 0.04 | tone, few |
| car_horn | 4 | -16 | -16.0 | -6.2 | 0.52 | 12.2 | 1604 | 0% |  | 0.48 |  |
| jet_wash | 3 | -14 | -16.9 to -15.6 | -2.6 | 1.20 | 49.6 | 2378 | 18% | 1.4 dB at 5040 | 0.06 | few |
| prop_wash | 3 | -15 | -16.1 to -15.0 | -2.5 | 1.20 | 18.2 | 3649 | 16% | 1.4 dB at 5040 | 0.07 | few |
| heli_wash | 3 | -15 | -17.3 to -15.9 | -2.0 | 1.20 | 20.5 | 2788 | 25% | 1.5 dB at 5040 | 0.11 | few |
| jet_strike | 3 | -14 | -19.6 to -16.7 | -2.9 | 1.91 | 15.9 | 826 | 33% | 18.8 dB at 2520 | 0.28 | harsh, few, short, uneven |
| tank_turret | 3 | -20 | -20.0 | -7.1 | 1.50 | 2.4 | 862 | 16% |  | 0.12 | few |
| tank_gun | 3 | -10 | -22.0 to -21.3 | -2.3 | 2.80 | 6.3 | 195 | 90% |  | 0.28 | few, short |
| torpedo_away | 3 | -17 | -21.9 to -18.7 | -3.0 | 3.20 | 8.7 | 216 | 73% |  | 0.38 | few, short, uneven |
| lighter_burst | 3 | -10 | -21.6 to -19.9 | -3.0 | 4.72 | 32.7 | 248 | 59% |  | 0.11 | few, short |
| chalk_puff | 4 | -16 | -22.9 to -20.7 | -2.8 | 0.80 | 15.2 | 972 | 71% |  | 0.44 | short, uneven |
| sam_siren | 3 | -16 | -16.0 | -5.6 | 8.80 | 39.0 | 721 | 1% |  | 0.11 | few |
| sam_klaxon | 3 | -16 | -16.0 | -5.8 | 1.70 | 37.5 | 1424 | 0% | 9.0 dB at 2520 | 0.07 | tone, few |
| sam_traverse | 3 | -22 | -22.0 | -15.6 | 1.50 | 55.3 | 506 | 0% |  | 0.00 | few |
| sam_launch | 3 | -10 | -21.3 to -20.6 | -3.0 | 3.34 | 23.4 | 387 | 78% |  | 0.21 | few, short |
| sam_pass | 3 | -14 | -18.3 to -17.2 | -2.3 | 0.90 | 58.9 | 2821 | 0% | 4.0 dB at 2520 | 0.07 | few, short |
| steamer_astern | 3 | -16 | -16.0 | -3.5 | 2.01 | 33.3 | 755 | 0% |  | 0.08 | few |
| steamer_whistle | 3 | -16 | -16.0 | -4.4 | 2.50 | 56.0 | 766 | 0% |  | 0.01 | few |
| train_horn | 3 | -15 | -15.0 | -7.5 | 1.18 | 29.8 | 1112 | 0% |  | 0.01 | few |
| fog_signal | 3 | -22 | -22.0 | -10.6 | 2.40 | 59.1 | 335 | 23% |  | 0.23 | few |
| ferry_signal | 3 | -16 | -16.0 | -6.7 | 3.31 | 2.0 | 649 | 14% |  | 0.20 | few |
| doors_slam | 4 | -16 | -21.5 to -18.3 | -2.9 | 0.91 | 7.6 | 292 | 51% |  | 0.37 | short, uneven |
| rail_joints | 5 | -18 | -23.1 to -21.6 | -3.0 | 0.79 | 2.7 | 450 | 5% |  | 0.34 | short |
| buffers_clank | 5 | -17 | -18.4 to -17.0 | -3.0 | 1.34 | 3.6 | 380 | 61% |  | 0.26 |  |
| wagon_brake | 4 | -21 | -21.0 | -5.2 | 0.59 | 3.0 | 1062 | 1% |  | 0.42 |  |
| train_brakes | 3 | -20 | -20.0 | -11.5 | 1.76 | 56.6 | 4425 | 0% | 17.2 dB at 2520 | 0.02 | tone, few |
| station_bell | 3 | -18 | -18.0 | -6.5 | 2.00 | 3.2 | 1280 | 0% | 11.3 dB at 2000 | 0.13 | tone, few |
| trolley | 3 | -26 | -26.0 | -6.3 | 2.48 | 51.1 | 510 | 39% |  | 0.05 | few |
| halyard | 10 | -24 | -24.0 | -5.0 | 0.31 | 2.2 | 881 | 1% | 17.4 dB at 2520 | 0.68 | harsh |
| creak | 6 | -24 | -24.0 | -10.3 | 0.58 | 50.9 | 278 | 52% |  | 0.35 |  |
| rope_creak | 8 | -26 | -26.0 | -9.4 | 0.38 | 51.4 | 1050 | 1% |  | 0.22 |  |
| tap | 8 | -24 | -24.0 | -3.5 | 0.20 | 3.5 | 557 | 10% |  | 0.49 |  |
| yard_hammer | 4 | -24 | -24.0 | -5.4 | 1.01 | 2.8 | 555 | 1% |  | 0.27 |  |
| yard_saw | 3 | -28 | -28.0 | -13.6 | 2.01 | 52.8 | 2627 | 0% | 6.9 dB at 2000 | 0.04 | harsh, few |
| clank | 4 | -22 | -22.0 | -8.8 | 1.20 | 3.9 | 763 | 17% |  | 0.04 |  |
| door_far | 5 | -28 | -28.0 | -7.7 | 0.30 | 5.4 | 308 | 47% |  | 0.76 |  |
| cart_far | 6 | -30 | -30.0 | -9.8 | 2.49 | 43.9 | 345 | 49% |  | 0.07 |  |
| car_far | 6 | -28 | -28.0 | -16.0 | 3.00 | 32.6 | 119 | 94% |  | 0.11 |  |
| crate_land | 4 | -16 | -23.2 to -16.9 | -2.9 | 0.56 | 6.5 | 917 | 20% |  | 0.35 | short, uneven |
| winch | 4 | -20 | -20.0 | -5.7 | 0.76 | 3.1 | 2425 | 0% | 13.4 dB at 2000 | 0.16 | harsh |
| hatch | 3 | -14 | -14.3 to -14.1 | -3.0 | 1.49 | 8.3 | 393 | 36% |  | 0.07 | few |
| pump | 4 | -24 | -24.0 | -5.1 | 0.78 | 27.0 | 91 | 96% |  | 0.29 |  |
| chain | 4 | -20 | -20.0 | -3.8 | 0.70 | 2.1 | 2018 | 0% | 8.4 dB at 3175 | 0.07 | harsh |
| ramp | 3 | -16 | -18.2 to -16.8 | -2.9 | 0.81 | 14.3 | 829 | 35% |  | 0.15 | few |
| light_on | 3 | -20 | -21.6 to -20.0 | -2.7 | 0.40 | 1.4 | 2384 | 0% | 12.7 dB at 2000 | 0.23 | harsh, few |
| spotted | 3 | -15 | -21.9 to -21.2 | -2.8 | 0.60 | 1.6 | 2364 | 0% | 8.6 dB at 3175 | 0.33 | harsh, few, short |
| light_lost | 3 | -20 | -21.1 to -20.6 | -2.8 | 0.30 | 1.8 | 2165 | 2% | 15.1 dB at 2000 | 0.68 | harsh, few |
| bell_buoy | 4 | -20 | -20.0 | -8.1 | 1.60 | 9.3 | 643 | 0% |  | 0.06 |  |
| boom_chain | 4 | -18 | -19.1 to -18.0 | -2.8 | 1.34 | 2.4 | 2028 | 0% | 6.7 dB at 2000 | 0.03 | harsh |
| gust | 4 | -24 | -24.0 | -11.9 | 2.00 | 42.8 | 766 | 19% | 3.2 dB at 2520 | 0.05 |  |
| gale_rise | 3 | -20 | -20.0 | -7.7 | 3.19 | 47.7 | 691 | 6% |  | 0.05 | few |
| track_squeal | 4 | -24 | -24.0 | -12.3 | 0.44 | 56.0 | 2382 | 0% | 9.0 dB at 3175 | 0.10 | tone |
| morse_tin | 3 | -18 | -18.7 to -18.0 | -2.9 | 1.15 | 1.5 | 1792 | 0% |  | 0.05 | few |
| deliver | 4 | -16 | -23.8 to -21.2 | -3.0 | 0.29 | 4.6 | 229 | 83% |  | 0.81 | dull, alike, short, uneven |
| objective | 5 | -20 | -23.9 to -21.1 | -3.0 | 0.46 | 46.5 | 503 | 4% |  | 0.55 | slow, short, uneven |
| tag | 4 | -18 | -25.2 to -21.0 | -2.7 | 0.17 | 1.4 | 3271 | 0% | 15.0 dB at 5040 | 0.49 | harsh, short, uneven |
| orderstamp | 3 | -16 | -19.6 to -19.5 | -3.0 | 0.58 | 2.3 | 317 | 68% |  | 0.65 | dull, few, short |
| medal | 3 | -17 | -17.0 | -5.7 | 1.40 | 1.2 | 3013 | 0% | 27.6 dB at 2000 | 0.25 | tone, few |
| alert | 3 | -14 | -14.0 | -7.4 | 0.55 | 7.2 | 1290 | 0% |  | 0.16 | few |
| lost | 3 | -18 | -22.4 to -21.2 | -3.0 | 0.37 | 32.9 | 707 | 0% |  | 0.50 | few, short |
| rung_up_1 | 3 | -16 | -22.5 to -18.9 | -2.9 | 0.47 | 1.5 | 860 | 0% |  | 0.70 | few, short, uneven |
| rung_up_2 | 3 | -15 | -19.7 to -19.0 | -2.9 | 0.68 | 1.1 | 1242 | 0% | 16.9 dB at 2520 | 0.49 | harsh, few, short |
| rung_up_3 | 3 | -14 | -14.0 | -5.0 | 0.58 | 18.6 | 1113 | 13% |  | 0.07 | few |
| rung_top | 3 | -13 | -13.0 | -5.1 | 1.46 | 12.1 | 1180 | 2% |  | 0.36 | thin, few |
| rung_down_2 | 3 | -19 | -20.0 to -19.0 | -3.0 | 0.51 | 1.4 | 687 | 0% |  | 0.42 | few |
| rung_down_1 | 3 | -19 | -19.7 to -19.0 | -3.0 | 0.56 | 1.5 | 470 | 1% |  | 0.57 | dull, few |
| rung_down_0 | 3 | -19 | -21.1 to -19.0 | -3.0 | 0.86 | 1.8 | 494 | 1% |  | 0.34 | dull, few, uneven |
| band_resume | 3 | -20 | -21.1 to -20.0 | -3.0 | 0.41 | 0.8 | 1714 | 0% | 21.8 dB at 2000 | 0.35 | harsh, few |
| sparrow | 10 | -26 | -26.0 | -13.8 | 1.60 | 10.3 | 4448 | 0% | 23.0 dB at 4000 | 0.12 | tone |
| blackbird | 12 | -26 | -26.0 | -21.5 | 1.71 | 27.4 | 2050 | 0% | 28.6 dB at 2000 | 0.13 | tone |
| wood_pigeon | 8 | -27 | -27.0 | -19.4 | 2.04 | 47.2 | 508 | 0% |  | 0.43 |  |
| swifts | 6 | -27 | -27.0 | -18.5 | 2.82 | 54.0 | 5863 | 0% | 26.6 dB at 5040 | 0.06 | tone |
| jackdaw | 10 | -25 | -25.0 | -7.6 | 0.71 | 13.1 | 1971 | 0% | 4.5 dB at 3175 | 0.75 |  |
| rook | 8 | -26 | -26.0 | -11.8 | 0.94 | 30.6 | 1352 | 0% | 2.9 dB at 2000 | 0.28 |  |
| chiffchaff | 8 | -28 | -28.0 | -20.8 | 2.32 | 8.5 | 4990 | 0% | 26.3 dB at 4000 | 0.11 | tone |
| great_tit | 8 | -27 | -27.0 | -23.1 | 2.07 | 17.5 | 4059 | 0% | 35.1 dB at 4000 | 0.16 | tone |
| wren | 8 | -27 | -27.0 | -22.0 | 2.78 | 9.1 | 5227 | 0% | 22.4 dB at 4000 | 0.05 | tone |
| buzzard | 6 | -28 | -28.0 | -24.3 | 1.16 | 57.3 | 2555 | 0% | 22.9 dB at 2520 | 0.14 | tone |
| owl | 6 | -27 | -27.0 | -16.8 | 3.55 | 54.6 | 1147 | 0% |  | 0.36 |  |
| skylark | 8 | -29 | -29.0 | -23.2 | 6.10 | 40.6 | 3932 | 0% | 19.5 dB at 2520 | 0.02 | tone |
| curlew | 8 | -26 | -26.0 | -20.7 | 2.12 | 40.6 | 1754 | 0% | 12.9 dB at 2000 | 0.07 | tone |
| oystercatcher | 9 | -26 | -26.0 | -16.6 | 1.74 | 12.5 | 3119 | 0% | 33.8 dB at 2520 | 0.28 | tone |
| redshank | 8 | -26 | -26.0 | -20.6 | 0.67 | 29.7 | 3031 | 0% | 36.8 dB at 2520 | 0.62 | tone |
| heron | 4 | -26 | -26.0 | -11.8 | 0.60 | 30.3 | 1362 | 0% | 2.9 dB at 2000 | 0.29 |  |
| kittiwake | 8 | -26 | -26.0 | -16.2 | 1.31 | 5.8 | 1702 | 0% |  | 0.36 |  |
| tern | 8 | -26 | -26.0 | -14.9 | 0.54 | 38.3 | 3895 | 0% | 10.9 dB at 2000 | 0.24 | tone |
| sheep | 10 | -27 | -27.0 | -13.4 | 0.77 | 47.2 | 970 | 2% |  | 0.21 |  |
| cow | 5 | -28 | -28.0 | -16.5 | 2.10 | 51.9 | 455 | 19% |  | 0.09 |  |
| clatter | 5 | -28 | -28.0 | -6.3 | 0.94 | 1.5 | 2266 | 0% | 3.3 dB at 2000 | 0.14 |  |
| wave | 7 | -22 | -22.0 | -6.9 | 6.55 | 18.0 | 420 | 50% |  | 0.12 |  |
| swell_breath | 6 | -26 | -26.0 | -12.6 | 5.47 | 48.3 | 280 | 54% |  | 0.06 |  |
| dinghy_knock | 8 | -26 | -26.0 | -4.9 | 0.45 | 4.2 | 223 | 68% |  | 0.58 |  |
| fender_rub | 8 | -27 | -27.0 | -8.1 | 0.77 | 52.4 | 711 | 2% |  | 0.18 |  |
| boards | 8 | -28 | -28.0 | -6.4 | 2.08 | 3.9 | 244 | 66% |  | 0.42 |  |
| gate_far | 5 | -28 | -28.0 | -7.3 | 0.61 | 2.8 | 288 | 63% |  | 0.66 |  |
| launch_far | 5 | -28 | -28.0 | -10.0 | 7.87 | 0.5 | 154 | 97% |  | 0.10 |  |
| tractor_far | 5 | -28 | -28.0 | -10.8 | 8.86 | 0.2 | 116 | 98% |  | 0.07 |  |
| wind_gust | 6 | -24 | -24.0 | -12.0 | 3.61 | 47.6 | 501 | 22% |  | 0.07 |  |
| cat_hiss | 4 | -27 | -27.0 | -17.5 | 0.71 | 39.5 | 4397 | 0% | 3.8 dB at 3175 | 0.04 |  |
| swan_hiss | 4 | -28 | -28.0 | -18.4 | 1.01 | 56.5 | 2997 | 0% | 3.2 dB at 5040 | 0.04 |  |
| quack | 6 | -27 | -27.0 | -9.6 | 0.36 | 30.3 | 1481 | 0% | 1.4 dB at 2000 | 0.73 |  |
| pigeon_coo | 6 | -29 | -29.0 | -20.3 | 1.49 | 42.1 | 359 | 0% |  | 0.20 |  |
| wing_clap | 5 | -28 | -28.0 | -4.4 | 0.63 | 1.0 | 2018 | 1% | 3.0 dB at 2000 | 0.21 |  |
| kingfisher_whistle | 5 | -28 | -28.0 | -19.8 | 0.42 | 13.7 | 6324 | 0% |  | 0.67 |  |
| peregrine_scold | 5 | -27 | -27.0 | -14.5 | 1.29 | 10.6 | 2609 | 0% | 8.4 dB at 3175 | 0.09 | tone |
| seal_snort | 4 | -28 | -28.0 | -12.7 | 1.11 | 49.8 | 1525 | 1% | 2.1 dB at 3175 | 0.07 |  |
| porpoise_puff | 5 | -28 | -28.0 | -9.4 | 0.52 | 21.9 | 1889 | 0% | 2.3 dB at 3175 | 0.15 |  |
| hedgehog_snuffle | 5 | -31 | -31.0 | -14.9 | 1.55 | 22.9 | 2232 | 0% | 5.3 dB at 2000 | 0.05 |  |
| horse_snort | 4 | -27 | -27.0 | -12.4 | 1.03 | 54.7 | 1506 | 2% | 2.4 dB at 3175 | 0.05 |  |
| owl_screech | 4 | -28 | -28.0 | -17.4 | 1.33 | 52.1 | 3104 | 0% | 8.1 dB at 5040 | 0.07 | tone |
| dog_bark | 5 | -26 | -26.0 | -7.9 | 0.16 | 14.7 | 1130 | 0% |  | 0.61 |  |
