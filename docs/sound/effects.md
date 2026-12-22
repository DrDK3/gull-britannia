# The effects: how each family is made, what it measures, and the mix

Every effect, bed and room in Gull Britannia is a model of the thing that makes it, written in TypeScript in
`src/gull/app/sound/fx/` and baked into buffers after the first gesture by a worker (never on the loading screen). No
samples, no outside audio, no dependency. The music is agent maestro's and is not described here.

Nobody building this can listen. Each sound was made by craft that is known to work, then measured against what the
real thing measures, and every family is rendered to files a person can play: `tools/foley/audition.sh <outdir>`.

## The kit (`fx/dsp.ts`, `fx/voice.ts`, `fx/physical.ts`, `fx/loudness.ts`)

- Noise (white, pink, brown, a slow random walk), a state-variable filter that can move, RBJ biquads, a one-pole, DC
  block, envelopes, edge ramps, delays and combs, saturation.
- Struck things are modal: a short contact burst (its length and grit from the material's hardness) rings a bank of
  resonators whose frequencies, decays and levels are the material's modes (`MATERIAL`: slate, stone, wood, steel,
  mud, tin, cloth; plate, links, timber, a mast in `defs/machines.ts`). A unit impulse rings each mode at unit
  amplitude, so a mode's level is its own.
- Water is bubbles: each a Minnaert resonance at the bubble's size with van den Doel's damping and its rising chirp.
- Voices (gulls, people, whistles, horns, sirens) are a band-limited harmonic source with jitter, shimmer and a
  subharmonic for roughness, through moving formants, plus breath.
- Engines are separate firings through an exhaust's resonance; aircraft are shaped noise with crackle, a Doppler-
  shifted turbine whine, and the comb of their echo off the water sweeping as they pass.
- The meter is BS.1770-4 (K-weighting, gating), with true peak by 4× oversampling, octave bands, centroid, and a
  take-likeness by normalised cross-correlation. The tests hold it to a sine at −23 and −20 LUFS.

## Takes and the bake (`fx/bake.ts`)

Each effect is an `FxDef`: how long it may be, its rate (24 kHz by default, 32 kHz for the bright ones, 16 kHz for the
dull and far), how many takes (3 to 10), its loudness (the loudest 400 ms, LUFS), and a spread (each play's rate,
level and brightness vary). A take is made from a seed of its name and number, trimmed, its trailing silence cut, its
edges ramped (1.5 ms in, 6 ms out), and levelled to its loudness under a sample peak of −3 dBFS. No two takes of a
sound correlate above 0.9 (`tests/gull/foley.test.ts`), and a play never repeats the take before it.

## The families

| Family | Made as | Checked against the world |
| --- | --- | --- |
| The gull's calls | kyow notes (a head-down note, then three or four kyows rising to a break and falling), the long call, mew, alarm (harsh, with subharmonics), begging, a flock in stereo, a far gull dulled | energy 1 to 4 kHz over 60 per cent of every take; a kyow 0.2 to 0.34 s |
| Wings and feet | a wingbeat as a push of air (low thump and a band of noise that sweeps with the stroke); take-off as a hop, scrabble and hard beats; feet as a pad and a claw on each surface's modes | slate's centroid over 2 kHz, planks' under 1 kHz |
| Water | splash: a slap, a low thump first, a cavity's bubble, spray 20 to 35 ms later, a slosh and seventy bubbles; plop, paddle, skim, laps at a quay and a hull, drip, mud's pops | broadband, the first 30 ms lower in centroid than the rest |
| People | wordless voices through a man's or a woman's formants (D152); "Oi" a shout; talk too far for words; pea whistles with the pea's warble; boots, a kick, a throw; a dog; tea, a samovar, a kettle; the wireless as a band and a voice through a small speaker | a man's shout f0 140 to 260 Hz, energy 400 Hz to 3 kHz over 60 per cent |
| Machines | car horn (a buzzing diaphragm), jets approaching, passing and away, their wash and a strike; the tank's turret and gun (crack, blast, echoes off the hills); a hand siren; a missile's launch and pass; steam whistles; the diesel's two-tone horn; doors slammed along a train, rail joints, brakes; bells (a cast bell's partials, a handbell's); halyards, creaks, a yard's mallet, saw and plate; S-197's crate, winch, hatch, pump; chains, a ramp, the searchlight's arc | each by its own physics; see the table below |
| Cues | delivered: a rubber stamp; an order done: a pencil's tick and a desk bell; tagged: a camera's shutter; award: medals and a handbell; the ladder up: handbell, two bells and a rattle, the alarm bell and a drum, the alarm bell and a klaxon; down: wood blocks falling, and at calm a shuffle of paper | none is in a key (struck wood, inharmonic bells, paper) so none fights the music |

## Beds (`fx/beds.ts`)

A bed is layers of texture, each a seamless loop (crossfaded end into start) baked once at a low rate, played from a
random point, through a filter and a level that follow its tone (and an engine's rate that follows its speed), and
one-shots scattered through it from the effects' takes, sometimes in bursts (boots in step, a dog barking twice, gulls
answering). A bed's layers have lengths with no common factor (9.7 s and 13.3 s for the water), every texture carries
its own slow wander, and the one-shots fall at random: no 10 s of a scene correlates with the next 10 s above 0.25.

New beds: `src_road` (a car or bus near the gull), `bed_halyards`, `bed_stream`, `bed_yard`, `bed_station`,
`bed_post`, and `bed_trees` (made, not yet asked for).

## The hall (`fx/hall.ts`)

One convolver at a time (two, crossfaded over most of a second when the place changes), its impulse made from noise in
three bands that die at their own rates, with early reflections in front: the open harbour (0.8 s, the quays across
the water), a street (0.8 s, the fronts close either side), below decks (1.1 s, ringing steel), a stone casemate
(1.9 s). The soundscape names the place (`placeOf`). A far sound sends more to the hall than a near one, and is duller
(the air's low-pass, `airAt`).

## The mix (`fx/mix.ts`, `fx/engine.ts`)

Buses by kind: the gull 0 dB, the room the gull is in (a hull) −1, the world −2, people −1, mission cues +1. The world
and the people step back 4 dB for 0.6 s under a mission cue. All of it is lifted 12 dB (`FX_TRIM_DB`) into a glue
compressor (2:1 from −20 dB), then the effects volume, the master volume and the master chain's limiter.

Measured (`tools/foley/audition.sh`, the scene renderer mixing as the engine does, at the default volumes, before the
glue and limiter):

| Scene, one minute | Integrated | Short-term max | True peak | 10 s against the next |
| --- | ---: | ---: | ---: | ---: |
| The Boat Float on a calm morning | −22.0 LUFS | −17.7 | −2.8 dBTP | 0.10 |
| High over the river in a breeze | −23.1 LUFS | −20.7 | −2.9 dBTP | 0.01 |
| Below decks in S-197 | −22.6 LUFS | −18.0 | −0.5 dBTP (the hatch; the limiter takes it) | 0.25 |

In the browser (`tools/measure-sound.cjs`): 163 sounds measured, none failed; loudest peaks one-shots −3.0, beds −4.1,
the worst-case mix −3.2 dBFS through the master chain.

What is left against the targets: the scenes are weighted low (the 4 and 8 kHz octaves 10 to 30 dB under the 125 Hz
one, where pink would have them level); the brief asked for something in every octave, which there is, but a brighter
wind and water would be nearer pink.

## Every effect, measured

From `npx tsx tools/foley/measure.ts --md` (Node, this machine):

| Sound | Takes | Loudest 400 ms (LUFS) | True peak (dBTP) | Crest (dB) | Centroid (Hz) | Octaves 63/125/250/500/1000/2000/4000/8000 (dB) | Length (s) | Takes alike (max) | Bake (ms a take) |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| squawk | 5 | -16.0..-16.0 | -5.3 | 13.1 | 2131 | -60/-55/-46/-18/0/-2/-1/-16 | 1.09 | 0.12 | 38.7 |
| long_call | 4 | -16.0..-16.0 | -6.0 | 14.1 | 1966 | -60/-55/-45/-10/0/-4/-3/-17 | 2.48 | 0.08 | 14.1 |
| gull_mew | 4 | -18.0..-18.0 | -9.1 | 10.7 | 1503 | -60/-59/-50/-38/-1/0/-12/-28 | 0.55 | 0.27 | 3.4 |
| gull_alarm | 4 | -18.2..-17.0 | -3.0 | 15.6 | 1399 | -55/-45/-23/-3/0/-4/-9/-20 | 0.82 | 0.20 | 9.7 |
| gull_beg | 3 | -22.0..-22.0 | -15.9 | 9.2 | 2955 | -60/-60/-58/-49/-39/-3/0/-29 | 1.01 | 0.16 | 3.1 |
| flock | 4 | -16.0..-16.0 | -3.9 | 15.7 | 1663 | -59/-52/-38/-17/0/-2/-7/-23 | 1.69 | 0.06 | 21.8 |
| gull_far | 6 | -24.0..-24.0 | -15.8 | 9.9 | 1562 | -60/-60/-57/-31/-1/-2/-10/-35 | 1.31 | 0.22 | 5.7 |
| flap | 6 | -24.0..-24.0 | -3.6 | 17.8 | 1109 | -10/-6/-3/0/-1/-4/-7/-12 | 0.28 | 0.21 | 5.8 |
| takeoff | 4 | -25.1..-22.9 | -2.9 | 24.7 | 1338 | -13/-9/-6/-3/-3/0/-8/-16 | 0.85 | 0.30 | 7.0 |
| land | 4 | -22.0..-22.0 | -3.9 | 17.0 | 831 | -1/-2/-5/-4/-2/-3/-7/-13 | 0.42 | 0.31 | 0.6 |
| bonk | 4 | -25.5..-22.4 | -3.0 | 16.3 | 149 | -25/0/-40/-35/-23/-35/-33/-43 | 0.21 | 0.87 | 8.4 |
| tumble | 3 | -18.3..-18.0 | -3.0 | 16.6 | 1273 | -15/-9/-7/-2/0/-4/-8/-15 | 1.14 | 0.05 | 7.6 |
| feathers | 3 | -20.0..-20.0 | -2.8 | 17.4 | 1855 | -46/-39/-30/-22/0/-4/-7/-13 | 0.80 | 0.24 | 3.8 |
| grab | 4 | -26.9..-23.4 | -2.3 | 21.3 | 3790 | -52/-46/-38/-29/-20/-13/0/-11 | 0.14 | 0.54 | 0.3 |
| gulp | 3 | -29.5..-22.6 | -2.7 | 21.0 | 1244 | -27/-1/-4/-6/-15/-17/-2/-25 | 0.44 | 0.53 | 13.4 |
| poop | 4 | -26.0..-26.0 | -4.8 | 16.3 | 1925 | -40/-32/-23/-5/0/-1/-5/-10 | 0.13 | 0.30 | 1.6 |
| splat | 5 | -28.5..-25.2 | -2.9 | 16.6 | 728 | -2/-1/-3/-8/-10/-5/-7/-10 | 0.10 | 0.55 | 0.4 |
| step_roof | 6 | -30.0..-30.0 | -7.7 | 16.6 | 2475 | -55/-54/-52/-46/-25/0/-8/-32 | 0.07 | 0.72 | 1.4 |
| step_quay | 6 | -31.0..-31.0 | -4.4 | 16.5 | 1508 | -29/-29/-28/-23/-4/-2/-12/-25 | 0.03 | 0.75 | 1.5 |
| step_wood | 6 | -30.0..-30.0 | -6.1 | 16.3 | 300 | -40/-6/-2/-4/-13/-59/-60/-60 | 0.16 | 0.82 | 2.4 |
| step_steel | 6 | -30.0..-30.0 | -16.5 | 13.3 | 1461 | -60/-60/-58/-10/-2/-3/-14/-55 | 0.40 | 0.31 | 1.8 |
| step_mud | 6 | -30.0..-30.0 | -11.8 | 13.7 | 563 | -38/-29/-13/0/-8/-22/-35/-42 | 0.24 | 0.48 | 0.3 |
| splash | 4 | -22.0..-17.7 | -3.0 | 19.5 | 2189 | -6/-4/-1/-2/-8/-12/-9/-6 | 0.97 | 0.27 | 5.1 |
| plop | 5 | -23.7..-22.6 | -3.0 | 19.3 | 1812 | -51/-47/-39/-28/-5/-1/-15/-48 | 0.28 | 0.81 | 0.3 |
| paddle | 6 | -28.0..-28.0 | -9.0 | 15.9 | 945 | -10/-6/-5/-1/0/-5/-10/-16 | 0.23 | 0.20 | 0.5 |
| skim | 4 | -22.0..-22.0 | -8.4 | 15.9 | 4748 | -30/-23/-14/-4/0/-2/-3/-2 | 0.50 | 0.07 | 1.6 |
| lap | 8 | -26.0..-26.0 | -7.8 | 19.4 | 256 | -14/-7/0/-12/-18/-25/-32/-40 | 1.04 | 0.66 | 3.3 |
| lap_hull | 6 | -26.0..-26.0 | -6.5 | 19.4 | 148 | -12/0/-10/-19/-24/-31/-39/-46 | 1.02 | 0.24 | 3.3 |
| drip | 5 | -26.0..-26.0 | -3.5 | 14.7 | 2530 | -57/-57/-52/-45/-26/-1/-12/-42 | 0.04 | 0.58 | 0.1 |
| mud_pop | 6 | -28.0..-28.0 | -9.4 | 12.8 | 1269 | -51/-44/-31/-11/-3/-6/-18/-43 | 0.14 | 0.42 | 0.2 |
| oi | 5 | -16.0..-16.0 | -4.2 | 10.7 | 732 | -54/-35/-13/0/-5/-13/-18/-31 | 0.35 | 0.47 | 4.3 |
| shoo | 5 | -17.0..-17.0 | -5.0 | 13.2 | 2206 | -47/-14/0/-4/-15/-5/-2/-6 | 0.48 | 0.15 | 16.6 |
| huh | 5 | -20.0..-20.0 | -5.9 | 11.9 | 742 | -45/-26/-7/0/-2/-12/-16/-25 | 0.31 | 0.75 | 5.3 |
| gasp | 5 | -21.0..-21.0 | -4.4 | 12.3 | 1217 | -38/-29/-19/-2/-2/-5/-9/-18 | 0.21 | 0.24 | 4.0 |
| whoop | 4 | -18.0..-18.0 | -6.8 | 10.7 | 578 | -60/-54/-35/0/-12/-27/-28/-44 | 0.45 | 0.70 | 14.1 |
| tell | 4 | -22.0..-22.0 | -5.3 | 15.5 | 1673 | -13/-13/-9/0/-5/-2/-3/-11 | 0.28 | 0.15 | 7.7 |
| voice_far | 10 | -26.0..-26.0 | -6.9 | 16.2 | 791 | -47/-21/-5/-1/-12/-12/-12/-25 | 0.97 | 0.15 | 8.8 |
| shout_far | 5 | -22.0..-22.0 | -10.3 | 11.0 | 809 | -60/-31/-12/-3/0/-17/-25/-43 | 0.60 | 0.37 | 4.9 |
| wireless | 4 | -28.0..-28.0 | -8.9 | 24.1 | 1527 | -44/-25/-13/0/-7/-1/-5/-23 | 3.00 | 0.08 | 21.9 |
| whistle | 5 | -18.0..-18.0 | -14.4 | 6.2 | 2770 | -60/-60/-60/-58/-48/0/-9/-30 | 0.68 | 0.19 | 4.5 |
| whistle_far | 4 | -24.0..-24.0 | -18.8 | 7.6 | 2513 | -60/-60/-60/-55/-45/0/-21/-48 | 0.48 | 0.15 | 2.4 |
| guard_whistle | 3 | -18.0..-18.0 | -14.5 | 6.4 | 2947 | -60/-60/-60/-58/-48/-4/0/-19 | 1.07 | 0.12 | 5.9 |
| boot | 8 | -29.5..-26.1 | -2.9 | 19.8 | 1419 | -19/-16/-12/-11/-3/-2/-10/-30 | 0.09 | 0.63 | 3.2 |
| boot_steel | 6 | -24.0..-24.0 | -11.3 | 12.7 | 1261 | -52/-51/-43/-8/-2/-4/-26/-56 | 0.42 | 0.55 | 1.2 |
| stomp | 4 | -28.4..-27.0 | -2.9 | 19.8 | 1432 | -25/-19/-15/-10/-3/-3/-12/-31 | 0.10 | 0.60 | 3.1 |
| kick | 4 | -22.0..-22.0 | -4.0 | 15.4 | 1255 | -25/-16/-6/0/-1/-4/-8/-12 | 0.21 | 0.20 | 0.9 |
| throw | 4 | -23.7..-21.0 | -2.9 | 19.7 | 1575 | -31/-20/-13/-4/0/-3/-7/-12 | 0.37 | 0.17 | 6.6 |
| bark | 4 | -19.2..-17.4 | -2.7 | 14.3 | 1469 | -56/-46/-30/-5/0/-4/-8/-20 | 0.26 | 0.39 | 2.0 |
| dog_far | 4 | -26.0..-26.0 | -11.0 | 12.1 | 683 | -53/-42/-21/0/-4/-9/-26/-41 | 0.57 | 0.20 | 4.2 |
| tea | 4 | -22.0..-22.0 | -7.7 | 18.6 | 2166 | -39/-36/-32/-15/-6/-1/-11/-27 | 0.90 | 0.28 | 8.1 |
| samovar | 3 | -28.0..-28.0 | -16.2 | 19.4 | 2087 | -9/-10/-14/-17/-24/-7/-10/-38 | 2.20 | 0.03 | 8.8 |
| kettle | 3 | -30.0..-30.0 | -26.6 | 7.5 | 1902 | -60/-56/-47/-38/-27/0/-25/-33 | 2.60 | 0.04 | 14.2 |
| car_horn | 4 | -16.0..-16.0 | -6.2 | 9.8 | 1584 | -52/-55/-50/-19/0/-7/-11/-18 | 0.51 | 0.48 | 15.1 |
| jet_approach | 3 | -25.4..-24.0 | -2.4 | 23.9 | 999 | -1/-5/0/-1/-1/-3/-4/-6 | 3.40 | 0.07 | 29.4 |
| jet_pass | 3 | -24.4..-22.5 | -2.5 | 26.3 | 945 | 0/-1/-1/-1/-1/-1/-4/-7 | 3.47 | 0.07 | 44.7 |
| jet_away | 3 | -27.7..-25.9 | -2.4 | 27.0 | 824 | -1/-1/0/0/-1/-3/-5/-8 | 3.40 | 0.06 | 9.9 |
| jet_wash | 3 | -16.9..-15.6 | -2.6 | 18.2 | 2084 | -9/-4/-1/0/-5/-8/-5/-2 | 1.20 | 0.06 | 5.2 |
| heli_wash | 3 | -17.3..-15.9 | -2.0 | 19.1 | 2528 | -8/-3/0/-2/-9/-8/-4/-1 | 1.20 | 0.11 | 8.6 |
| jet_strike | 3 | -19.6..-16.7 | -2.9 | 20.1 | 695 | -4/-3/-3/-2/-6/-2/-20/-36 | 1.90 | 0.28 | 4.3 |
| tank_turret | 3 | -20.0..-20.0 | -7.1 | 17.4 | 786 | -12/-6/-8/-4/0/-7/-19/-46 | 1.50 | 0.12 | 12.7 |
| tank_gun | 3 | -22.0..-21.3 | -2.3 | 21.6 | 75 | 0/-4/-8/-13/-20/-28/-36/-42 | 2.79 | 0.28 | 5.5 |
| chalk_puff | 4 | -22.9..-20.7 | -2.8 | 19.9 | 1390 | 0/-2/-9/-15/-9/-2/-2/-7 | 0.80 | 0.44 | 2.2 |
| sam_siren | 3 | -16.0..-16.0 | -11.8 | 4.2 | 663 | -39/-36/-7/0/-14/-12/-21/-38 | 3.39 | 0.16 | 18.3 |
| sam_launch | 3 | -21.3..-20.6 | -3.0 | 21.9 | 321 | 0/-2/-5/-7/-8/-10/-13/-15 | 3.32 | 0.21 | 21.5 |
| sam_pass | 3 | -18.3..-17.2 | -2.3 | 20.4 | 2847 | -37/-30/-22/-15/-5/0/-2/-9 | 0.89 | 0.07 | 3.0 |
| steamer_astern | 3 | -16.0..-16.0 | -3.5 | 13.8 | 729 | -46/-37/-4/0/-5/-9/-17/-26 | 2.00 | 0.08 | 9.2 |
| steamer_whistle | 3 | -16.0..-16.0 | -4.4 | 11.7 | 760 | -47/-37/-4/0/-5/-9/-17/-26 | 2.49 | 0.01 | 11.8 |
| train_horn | 3 | -15.0..-15.0 | -7.5 | 8.5 | 1100 | -58/-54/-49/-9/0/-7/-14/-23 | 1.17 | 0.01 | 6.1 |
| fog_signal | 3 | -22.0..-22.0 | -10.6 | 11.5 | 326 | -31/-10/0/-6/-14/-29/-43/-60 | 2.39 | 0.23 | 13.1 |
| ferry_signal | 3 | -16.0..-16.0 | -6.7 | 11.0 | 674 | -48/-44/-5/0/-3/-11/-18/-30 | 3.19 | 0.20 | 27.8 |
| doors_slam | 4 | -21.5..-18.3 | -2.9 | 18.3 | 264 | -13/0/-2/-8/-15/-24/-28/-39 | 0.89 | 0.37 | 12.5 |
| rail_joints | 5 | -23.1..-21.6 | -3.0 | 19.0 | 452 | -17/-15/0/-15/-7/-12/-32/-33 | 0.77 | 0.34 | 1.9 |
| train_brakes | 3 | -20.0..-20.0 | -11.5 | 14.5 | 4475 | -60/-60/-56/-42/-27/-2/-4/-3 | 1.75 | 0.02 | 6.2 |
| station_bell | 3 | -18.0..-18.0 | -6.5 | 14.7 | 1277 | -43/-40/-37/-32/0/-7/-12/-30 | 2.00 | 0.13 | 5.4 |
| trolley | 3 | -26.0..-26.0 | -6.3 | 20.6 | 505 | -8/-3/0/-4/-9/-7/-11/-25 | 2.46 | 0.05 | 8.3 |
| halyard | 10 | -24.0..-24.0 | -5.0 | 16.2 | 1719 | -56/-56/-42/-33/-8/-4/-19/-55 | 0.28 | 0.29 | 1.6 |
| creak | 6 | -24.0..-24.0 | -10.3 | 13.6 | 282 | -17/0/-2/-5/-12/-27/-38/-44 | 0.56 | 0.35 | 1.3 |
| rope_creak | 5 | -26.0..-26.0 | -9.4 | 15.6 | 1068 | -29/-21/-19/-11/0/-5/-14/-32 | 0.36 | 0.15 | 0.3 |
| tap | 5 | -24.0..-24.0 | -3.5 | 15.5 | 466 | -59/-54/0/-21/-7/-22/-60/-60 | 0.20 | 0.30 | 1.2 |
| yard_hammer | 4 | -24.0..-24.0 | -5.4 | 19.6 | 534 | -28/-22/0/-7/-4/-18/-37/-39 | 1.00 | 0.27 | 1.7 |
| yard_saw | 3 | -28.0..-28.0 | -13.6 | 17.7 | 2623 | -46/-39/-31/-22/-10/0/-4/-13 | 2.00 | 0.04 | 8.3 |
| clank | 4 | -22.0..-22.0 | -8.8 | 16.1 | 722 | -32/-21/-16/0/-3/-8/-27/-60 | 1.20 | 0.04 | 2.3 |
| door_far | 5 | -28.0..-28.0 | -7.7 | 16.9 | 250 | -18/-3/-6/-12/-24/-33/-45/-60 | 0.26 | 0.76 | 1.2 |
| cart_far | 3 | -30.0..-30.0 | -9.8 | 19.4 | 330 | -6/-2/0/-4/-9/-12/-19/-31 | 2.46 | 0.06 | 3.1 |
| car_far | 4 | -28.0..-28.0 | -16.0 | 14.9 | 118 | -5/0/-10/-18/-29/-37/-48/-60 | 2.97 | 0.11 | 5.6 |
| crate_land | 4 | -23.2..-16.9 | -2.9 | 18.4 | 1111 | -17/-9/-17/-6/-5/-5/-16/-60 | 0.55 | 0.35 | 4.9 |
| winch | 4 | -20.0..-20.0 | -5.7 | 17.1 | 2385 | -36/-33/-30/-26/-9/0/-3/-30 | 0.75 | 0.16 | 1.5 |
| hatch | 3 | -14.3..-14.1 | -3.0 | 14.4 | 385 | -24/-1/-13/-2/-8/-12/-57/-59 | 1.47 | 0.07 | 5.5 |
| pump | 4 | -24.0..-24.0 | -5.1 | 14.1 | 61 | 0/-6/-12/-15/-23/-33/-42/-54 | 0.78 | 0.29 | 1.1 |
| chain | 4 | -20.0..-20.0 | -3.8 | 17.6 | 2036 | -35/-32/-29/-25/-8/0/-7/-33 | 0.69 | 0.07 | 1.9 |
| ramp | 3 | -18.2..-16.8 | -2.9 | 16.6 | 754 | -10/-6/-4/-3/-4/-2/-18/-51 | 0.80 | 0.15 | 2.6 |
| light_on | 3 | -21.6..-20.0 | -2.7 | 19.8 | 2310 | -55/-52/-49/-45/-10/0/-9/-17 | 0.39 | 0.23 | 3.4 |
| spotted | 3 | -21.9..-21.2 | -2.8 | 22.1 | 2786 | -51/-48/-45/-39/-5/-1/-6/-11 | 0.59 | 0.33 | 3.5 |
| light_lost | 3 | -21.1..-20.6 | -2.8 | 18.4 | 1733 | -14/-14/-17/-22/-7/0/-10/-48 | 0.29 | 0.68 | 0.4 |
| bell_buoy | 4 | -20.0..-20.0 | -8.1 | 13.8 | 646 | -58/-57/-1/-1/-4/-15/-56/-59 | 1.60 | 0.06 | 10.7 |
| boom_chain | 4 | -19.1..-18.0 | -2.8 | 18.8 | 2012 | -33/-30/-27/-22/-6/0/-7/-28 | 1.33 | 0.03 | 3.8 |
| gust | 4 | -24.0..-24.0 | -11.9 | 14.8 | 757 | -9/-5/-2/0/-2/-5/-10/-24 | 2.00 | 0.05 | 4.9 |
| gale_rise | 3 | -20.0..-20.0 | -7.7 | 13.7 | 688 | -16/-11/-6/0/0/-13/-24/-40 | 3.17 | 0.05 | 3.5 |
| track_squeal | 4 | -24.0..-24.0 | -12.3 | 12.3 | 2388 | -60/-56/-46/-34/-7/-1/-6/-22 | 0.43 | 0.10 | 2.3 |
| morse_tin | 3 | -18.7..-18.0 | -2.9 | 17.7 | 1724 | -47/-43/-38/-31/-13/0/-12/-41 | 1.12 | 0.05 | 5.4 |
| deliver | 4 | -23.8..-21.2 | -3.0 | 16.6 | 238 | -16/-2/-1/-8/-17/-35/-41/-43 | 0.27 | 0.81 | 0.8 |
| objective | 3 | -17.0..-17.0 | -6.0 | 15.3 | 4139 | -46/-43/-40/-36/-29/-1/-7/-9 | 0.95 | 0.15 | 2.0 |
| tag | 4 | -25.2..-21.0 | -2.7 | 19.2 | 3215 | -34/-32/-28/-25/-17/-3/-1/-24 | 0.16 | 0.49 | 0.8 |
| medal | 3 | -17.0..-17.0 | -5.7 | 15.1 | 2844 | -56/-54/-50/-46/-38/-1/-6/-11 | 1.40 | 0.25 | 9.0 |
| alert | 3 | -14.0..-14.0 | -7.4 | 6.3 | 1241 | -48/-45/-30/-14/0/-7/-13/-18 | 0.55 | 0.16 | 3.8 |
| lost | 3 | -22.4..-21.2 | -3.0 | 18.0 | 724 | -29/-25/-18/0/-8/-12/-18/-23 | 0.35 | 0.50 | 3.8 |
| rung_up_1 | 3 | -21.8..-18.3 | -2.8 | 20.2 | 1719 | -60/-60/-58/-4/-6/-4/-10/-19 | 0.75 | 0.61 | 2.3 |
| rung_up_2 | 3 | -15.0..-15.0 | -4.9 | 14.5 | 2360 | -52/-48/-44/-38/-29/0/-7/-13 | 0.95 | 0.13 | 3.1 |
| rung_up_3 | 3 | -19.3..-16.7 | -2.9 | 16.8 | 1347 | -10/-13/-23/-32/0/-27/-7/-21 | 1.15 | 0.27 | 11.7 |
| rung_top | 3 | -13.0..-13.0 | -2.9 | 13.6 | 1347 | -46/-42/-32/-15/0/-9/-11/-19 | 1.60 | 0.13 | 22.0 |
| rung_down_2 | 3 | -20.0..-19.0 | -3.0 | 16.7 | 599 | -29/-27/-22/0/-24/-15/-40/-40 | 0.49 | 0.42 | 1.9 |
| rung_down_1 | 3 | -19.7..-19.0 | -3.0 | 16.3 | 473 | -30/-27/-18/0/-19/-26/-43/-39 | 0.55 | 0.57 | 3.1 |
| rung_down_0 | 3 | -21.1..-19.0 | -3.0 | 18.3 | 486 | -26/-23/-8/0/-13/-26/-41/-41 | 0.85 | 0.34 | 4.6 |
| band_resume | 3 | -21.1..-20.0 | -3.0 | 18.4 | 1669 | -43/-36/-28/-17/-4/-2/-8/-36 | 0.40 | 0.35 | 1.2 |

Longest bake of one take: 44.7 ms (Node, this machine).

## How to add

- **An effect**: a function that returns a buffer (or two for stereo) from `(sr, r)` in the right file of
  `fx/defs/`, and a line in that file's table (`len`, `loud`, `takes`, `spread`); a line in `recipes.ts` with its
  group, note, length and caption, if it has one. `npx tsx tools/foley/measure.ts` and `render.ts <out> sound <name>`.
- **A bed**: its textures in `TEXTURES`, its layers and one-shots in `BED_DEFS`, a line in `recipes.ts` `LOOPS`, and
  where it is heard in `soundscape.ts` `bedsFor` (and `SCAPE_BEDS`).
- **A room**: a line in `ROOMS` (`fx/hall.ts`) and when it is the place in `placeOf`.
