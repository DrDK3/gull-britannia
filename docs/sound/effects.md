# The effects: how each family is made, what it measures, and the mix

Every effect, bed and room in Gull Britannia is a model of the thing that makes it, written in TypeScript in
`src/gull/app/sound/fx/` and baked into buffers after the first gesture by a worker (never on the loading screen). Two
small files of recordings (a typewriter, paper and a shutter: `fx/recorded.ts`, CC0, 186 KB) are layers in a dozen of them; nothing else is outside audio. The music is agent maestro's and is not described here.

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
dull and far), how many takes (3 to 16, the most for what is heard most), its loudness (the loudest 400 ms, LUFS), and a spread (each play's rate,
level and brightness vary). A take is made from a seed of its name and number, trimmed, its trailing silence cut, its
edges ramped (1.5 ms in, 6 ms out), and levelled to its loudness under a sample peak of −3 dBFS. No two takes of a
sound correlate above 0.9 (`tests/gull/foley.test.ts`), and a play is never one of the last few (half of the takes: `TakeBag`, `fx/strew.ts`).

**The store** (`fx/store.ts`) holds 64 MB at most and lets go of the longest unheard, but never of the set baked ahead (the
cues and the gull's own: `hold`, `tests/gull/soundStore.test.ts`). Five minutes about the places fills it in any file.

## The families

| Family | Made as | Checked against the world |
| --- | --- | --- |
| The gull's calls | kyow notes (a head-down note, then three or four kyows rising to a break and falling), the long call, mew, alarm (harsh, with subharmonics), begging, a flock in stereo, a far gull that is one of seven things a gull says (the air dulls it, not the model) | energy 1 to 4 kHz over 60 per cent of every take; a kyow 0.2 to 0.34 s |
| Wings and feet | a wingbeat as a push of air (low thump and a band of noise that sweeps with the stroke); take-off as a hop, scrabble and hard beats; feet as a pad and a claw on each surface's modes | slate's centroid 0.9 to 2.5 kHz (it was over 2 kHz, and harsh), planks' under three-quarters of it |
| Water | splash: a slap, a low thump first, a cavity's bubble, spray 20 to 35 ms later, a slosh and seventy bubbles; plop, paddle, skim, laps at a quay and a hull, drip, mud's pops | broadband, the first 30 ms lower in centroid than the rest |
| People | wordless voices through a man's or a woman's formants (D152); "Oi" a shout; talk too far for words; pea whistles with the pea's warble; boots, a kick, a throw; a dog; tea, a samovar, a kettle; the wireless as a band and a voice through a small speaker | a man's shout f0 140 to 260 Hz, energy 400 Hz to 3 kHz over 60 per cent |
| Machines | car horn (a buzzing diaphragm), a jet's wash and a strike (the jets themselves are loops flown past the ear: below); the tank's turret and gun (crack, blast, echoes off the hills); a hand siren; a missile's launch and pass; steam whistles; the diesel's two-tone horn; doors slammed along a train, rail joints, brakes; bells (a cast bell's partials, a handbell's); halyards, creaks, a yard's mallet, saw and plate; S-197's crate, winch, hatch, pump; chains, a ramp, the searchlight's arc | each by its own physics; see the table below |
| Cues | delivered: the desk's own stamp brought down with an arm behind it; an order done: a pencil's tick on paper and two taps of its end, the desk under the second; tagged: a camera's shutter, recorded, with the camera's body modelled behind it and the film wound on; award: medals pinned to a coat and a handbell; the ladder up: wood blocks rising, a drum under the klaxon, the klaxon twice; down: wood blocks falling, and at calm a shuffle of paper | none is in a key, so none fights the music; none that play repeats rings a bell (the lead, O-80: an order is done seven times in File 1's first 99 s), and `tests/gull/foley.test.ts` measures the ring after the strike |

## The interface: Section G's desk (`fx/defs/desk.ts`, `src/gull/ui/sounds.ts`, O-127)

| What happens | What is heard | Loudest 400 ms (LUFS) | Length (s) |
| --- | --- | ---: | ---: |
| The focus moves (keys, a pad) | `ui_move`: a card's edge | −44 | 0.05 |
| A button | `ui_press`: a typewriter's key | −34 | 0.10 |
| Back, or a sheet shut | `ui_back`: paper laid down | −35 | 0.12 |
| A sheet or a briefing opens | `ui_open`: a folder opened | −34 | 0.12 |
| A file begun | `ui_begin`: the stamp, then its drawer | −29 | 0.45 |
| A switch, or a slider's step | `ui_tick`: a pencil's tick, its pitch with the slider | −38 | 0.07 |
| A locked file | `ui_refuse`: a dry knock and no answer | −34 | 0.10 |
| Paused; flying again | `ui_pause`, `ui_resume`: a teacup down, and up | −34, −36 | 0.12 |

One listener at the root hears every press, focus and slider and gives one act one sound; a prompt says so where the rule
would guess wrong (`data-sound="begin"`, `"tick"`). Runs are thinned (`Run`), a pointer crossing a card says nothing, and
nothing sounds on the loading screen or before the browser allows it. The desk has a bus of its own beside the effects':
their volume, the mute, and heard in the pause menu, where the effects are not.

**What comes up on the glass in play** is the same desk's, very small, asked for by the same listener from the interface's
own state (`platesSaid`): `radio_open` and `radio_close` round a run of the radio's lines (not between two), `slip` for a
line in the feed (not when the mission's own cue came with it), `typed` for a headline that is no alarm, `photo` for a
print. Nothing steps back for them. −28 to −37 LUFS.

**One stamp** (`stamp(sr, r, size, k)`): 0.6 begins a file, 1 is Delivered, 1.5 an order of the day.

## Nothing is doubled (`Engine.twice`)

The same effect asked for again within 50 ms from within 4 m is played once; a wingbeat not within 160 ms (the audit
counted 1,615 of them within 50 ms of another in ten minutes). Sounds scattered by a bed are exempt.

## Beds (`fx/beds.ts`, `fx/strew.ts`)

A bed is layers of texture, each played as a **strand** of pieces that never comes round (below), through a
filter and a level that follow its tone, and one-shots scattered through it from the effects' takes. Nothing that an
ear could know again is baked into a loop: the `murmur` had snatches of talk in it, the same ones every 11 s, and they
are gone (`tests/gull/sound.test.ts` holds its level even). The rules of scattering are in one place, for the engine,
the offline schedule and the renderer:

- A thing that calls does so in **spells** (`spell`) with silences between. `greet` is how likely a spell is on as the
  gull arrives, so that a place is known for what it is.
- Through a spell it keeps its **bearing on the compass**: it goes round the gull's head as the gull turns. Where a
  spell is one creature's (`one`) it keeps its distance and its pitch too. The next spell is another, somewhere else.
- It is **far** (`far`): as likely 40 to 80 m off as 150 to 300, quieter by (near/d)^0.6 and duller by the air (`airAt`).
- No bell and no ringing metal in any bed but the boom's own buoy (the test goes by name).

### The kinds of place (`soundscape.ts` `habitats`)

| Bed | Where (the sense that asks for it) | What is in it |
| --- | --- | --- |
| `bed_gardens` | roofs without a crowd (`built`, `people`) | sparrows, a blackbird, a wood pigeon, a far dog, a gate |
| `bed_roofs` | over any roofs by day | swifts |
| `bed_towers` | the church towers, the castles, the College (`PLACES`, placed) | jackdaws |
| `bed_wood` (over `bed_trees`, the leaves) | crowns covering the ground (`trees`) | chiffchaff, great tit, wren, wood pigeon; rooks far; a buzzard, a pigeon's clatter, seldom |
| `bed_night` | woods, gardens and fields after dark | a tawny owl, seldom |
| `bed_fields` | open land 16 to 45 m and more over the river, neither roofs nor trees (`field`) | grass; a skylark up for a minute or two; sheep; a cow; a tractor, seldom |
| `bed_creek` | tidal flats about (`mud`), louder as they are bare (`bare`) | curlew, oystercatchers, redshank, a heron seldom, the mud ticking |
| `bed_quay` | a made edge at a quay's height (`quay` with `shore`) | a fender rubbing, a line taking up, a dinghy knocking, feet on boards |
| `bed_reach` | open river | a launch's engine a long way off, a tern |
| `bed_surf` | rock or beach south of the castles (`surf`), heard to 200 m | waves 8 to 12 s apart and a second set round the point; kittiwakes |
| `bed_swell` | the Range (`sea`) | the swell's breath |
| `bed_dawn` | File 5 | two blackbirds, a wren, a pigeon, 100 to 500 m off |

### The models

Everything here is **from memory** of the creature and of its sonogram; nothing was read off a recording. The notes are
made by `fx/song.ts` (a phase run along a pitch contour with a trill, a little second and third harmonic, and breath in
the note's own band); the harsh ones are voices through a throat (`fx/voice.ts`). A take is a phrase, and takes differ
in what is sung.

| Sound | The model |
| --- | --- |
| `sparrow` | one to three birds; four calls ("chirrup" in two humps, "cheep", "chissick" with its tick, a dipping note), 2.5 to 6 kHz, 0.05 to 0.18 s, each bird keeping mostly to one |
| `blackbird` | three to seven fluted notes sliding over a scale of seven between 1.55 and 2.8 kHz, then most times a quiet scribble at 4 to 7 kHz |
| `wood_pigeon` | five notes near 500 Hz, the second and third long, a slow flutter and the breath of a bottle |
| `swifts` | two to six birds, each scream trilled 105 to 150 a second round 4.7 to 6 kHz, dropping by a tenth in pitch as they cross from one side to the other |
| `jackdaw`, `rook` | a voice at 1.1 falling to 0.7 kHz, a tenth of a second; one at 0.5 kHz, rough, a third of a second |
| `chiffchaff` | two notes in no order, three a second, each a steep fall to about 5.2 or 4.2 kHz |
| `great_tit` | a high thin note and a lower full one, four to eight times; each take its own pair, one in four with three notes |
| `wren` | run, trill (17 to 24 a second), run, most times another trill: up to 4.6 s |
| `buzzard` | one note up to 2.7 kHz and falling for a second |
| `owl` | a hoot at 0.8 kHz, 2 to 3 s, a swallowed note and a long shaken one; one take in three the hen's "kewick" |
| `skylark` | six seconds of short figures, each two to eight times over, 8 to 14 notes a second, 2.3 to 6 kHz; takes overlap while the bird is up |
| `curlew` | "cour-lee", 1.15 to 2.3 kHz, or the bubbling song quickening into a trill |
| `oystercatcher`, `redshank` | "kleep" at 2.9 kHz, one bird's or a party's piping that quickens and slackens; "teu-hu-hu" falling from 3.2 kHz |
| `heron`, `kittiwake`, `tern` | a harsh bark at 0.35 kHz; two quick notes and a long nasal one; a dragged "kee-yaarr" or "kik-kik" |
| `sheep`, `cow` | a voice shaken 6.5 to 9 times a second, ewes near 200 Hz and lambs near 380; a voice at 0.1 kHz whose mouth opens |
| `wave` | seven seconds: brown noise whose band opens as the face steepens, a weight under 160 Hz and white water that loses its top first, spray, a thinning hiss and bubbles as it drains; one in three breaks twice |
| `swell_breath` | one low breath, 140 to 400 Hz, 4 to 6 s |
| `fender_rub`, `dinghy_knock`, `boards`, `gate_far` | stick and slip 26 to 48 times a second through 0.3 to 0.6 kHz; planks' modes at 145, 262, 455 and 910 Hz, nothing that rings |
| `launch_far`, `tractor_far` | separate firings (11 to 19 and 24 to 34 a second) through a pipe, cut at 1 to 1.4 kHz, brought and taken by the air |
| `wind_gust` | in stereo, reaching one ear a third of a second or so before the other, opening as it comes |

### (fauna2) The wildlife's own voices

A bed's call of a species the game has about (`CALL_OF`, `src/gull/app/sound/callers.ts`) comes from one of the four
nearest that are free to call, within the event's own distance: from its bearing, as dull as its distance, never louder
nor brighter than the bed would have had it, and it is seen to call. With none near, the bed scatters it as before. And
thirteen sounds are the creatures' own (`src/gull/game/wildlifeCalls.ts` says what asks for each,
`fx/defs/wildlife.ts` makes them); no species speaks oftener than once in 20 s, but for the cat, which hisses when it swipes.

| Sound | Made as |
| --- | --- |
| `cat_hiss`, `swan_hiss` | a spit and breath at 3 kHz; a longer breath at 1.8 kHz with a catch in the throat |
| `quack`, `dog_bark` | a voice at 250 Hz through a throat that opens and shuts, one to four; one bark at 360 Hz |
| `pigeon_coo`, `wing_clap` | four low notes at 320 Hz, two of them rolled 26 times a second; three or four hard claps and the beat after |
| `kingfisher_whistle`, `peregrine_scold` | "chee" at 6 kHz; six to ten "kek" at 1 kHz, harsh, six to the second |
| `seal_snort`, `horse_snort` | breath broken up 14 to 38 times a second by the nostril or the lips |
| `porpoise_puff`, `hedgehog_snuffle` | a quarter of a second's blow; a dozen sniffs, 50 to 100 ms each, and a grunt |
| `owl_screech` | 1.4 s of breath with a torn voice at 1.4 kHz under it, rising, cut off; after dark only |

### What was wrong with the most-heard sounds

| Sound | Before | Now |
| --- | --- | --- |
| `lap`, `lap_hull` | 22 kHz; 4 kHz octave 32 dB under the loudest and 8 kHz 40 under: a knock, not water; 8 takes | 32 kHz; the broken lip's hiss and falling drops; one in four doubled; 14 and 10 takes |
| `gull_far` | 16 kHz, cut at 3.2 kHz in the bake and again by the air; 6 takes of three calls | 32 kHz, dulled by the air alone; 14 takes of seven calls |
| the wind | both ears swelling at once (`moving`); nothing over 3 kHz | gusts 0.6 s later in the right ear, `wind_gust` one-shots from either side, `wind_top` over 3 kHz, `wind_hi` at 32 kHz |
| `voice_far` | 22 kHz, cut at 2.2 kHz and again by the air; 10 takes of one length | 32 kHz, 14 takes of 0.7 to 2 s |
| `squawk` | 5 takes of one phrase | 10 takes of five phrases, 32 kHz |
| `flap` | 6 takes within 13 per cent of each other in length | 16 takes, the stroke's length, depth, band and upstroke all free; heard about 330 times a minute on the wing |
| `takeoff` | 4 alike, heard 8 times a minute | 10, feet together or running, three beats or four |
| `leaves`, `wash`, `crackle` | 11 to 22 kHz | 32 kHz |

## The hall (`fx/hall.ts`)

Two convolvers at most, crossfaded over a second when the place changes; one that has died away is unplugged, and neither
is given another place's answer while it can still be heard. Each impulse is made from noise in three bands that die at
their own rates, with early reflections in front, the same way up on both sides (for one ear they would cancel). The
place is named by `roomOf` (`stage/place.ts`), from the soundscape's facts and the height over what is under the gull.
Measured by octave (Schroeder, −5 to −25 dB; `tests/gull/stagePlaces.test.ts`), 250 Hz / 1 kHz / 4 kHz:

| Place | Aim, and why | RT60 (s) | Send near, far |
| --- | --- | --- | --- |
| `open` | the harbour: quays across the water | 0.98 / 0.88 / 0.53 | 0.05, 0.30 |
| `street` | a short slap from fronts close either side | 0.88 / 0.91 / 0.47 | 0.14, 0.40 |
| `quay` | one plain answer 32 ms on, from the row behind | 1.10 / 1.01 / 0.52 | 0.08, 0.32 |
| `water` | nearly dry: what comes back comes from the far bank | 0.60 / 0.51 / 0.26 | 0.02, 0.12 |
| `shed` | Kingswear's train shed: iron and slate, bright and longish | 1.81 / 1.97 / 1.04 | 0.22, 0.50 |
| `carriage` | a small box of varnish and moquette | 0.36 / 0.33 / 0.18 | 0.20, 0.35 |
| `hull` | ringing steel below decks | 1.23 / 1.18 / 0.78 | 0.30, 0.55 |
| `stone` | a casemate, a passage: long and dark | 2.45 / 2.12 / 1.17 | 0.30, 0.60 |
| `high` | over 48 m: no answer at all (again under 40 m) | none | 0 |

What is loud and short (the long call, whistles, horns: `COMES_BACK`) also comes back off the far bank, a cliff or a row of
fronts 50 to 420 m away: `facesAbout` looks along sixteen bearings when the gull has gone thirty metres and takes the two
best. The answer is the same take, duller, −12 dB at 100 m and 4 dB less for each doubling, from where the face is, when
sound would bring it. Between the castles: 154 m at −18.8 dB after 0.90 s, and 350 m at −19.2 dB after 2.04 s.

## The stage (`stage/`, O-119)

**One listener, with an up** (`ear.ts` `earOf`). The ear is half of the way from the camera's eye to the gull, never more
than 4 m from the eye. It faces as the picture does, up and down too, and does not bank: a bird's head stays level in its
own turn, and so does the player's. Everything is placed in the head's own frame and the browser's listener is left
where it is made.

**Sources in three dimensions** (`placer.ts`). A `PannerNode` for each placed sound, with no falling away of its own
(`rolloffFactor` 0: the law is `fallOff`). Settings, Sound, "Listening on":

- **Speakers** (the default): equal power, and on the level exactly the left and right of the approved mix. What two
  speakers cannot say is said by rule: behind is 1.5 dB lower with a shelf of −6 dB over 4.5 kHz, overhead +4 dB there and
  in neither side, underfoot −3 dB.
- **Headphones**: the browser's head-related way (HRTF).
- **One ear**: everything in both sides, one channel from the master on, half a decibel up.

A browser with no `PannerNode` has the stereo pan, one without that the sound with no side; on a telephone six things are
placed the dear way and the rest the cheap one. A bed's large thing (`SIZE_M`: the steamer, the submarine, a train) is
its two ends, up to a third of the way round. A placed sound that lasts is followed as the head turns, and goes with the
thing that makes it if that moves (`movingAt`: a horn's car, with its Doppler). When every voice is taken the least heard
at the ear gives way, a cue last. Noise at 30 m as heard (`node tools/measure-stage.cjs walk`):

| From | Speakers: L, R (dB) | top over the rest, against ahead (dB) | Headphones: L, R (dB) | right ear later by (µs) | top, against ahead (dB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| ahead | −3.0, −3.0 | 0.0 | −6.5, −6.5 | 0 | 0.0 |
| 30° right | −6.5, −1.1 | 0.0 | −12.0, −2.2 | −271 | 0.5 |
| 60° | −11.3, −0.3 | 0.0 | −15.1, −4.2 | −500 | −0.0 |
| right | −14.2, −0.2 | 0.0 | −14.8, −2.8 | −750 | 3.4 |
| 120° | −14.3, −3.3 | −2.2 | −16.5, −5.5 | −521 | 2.6 |
| 150° | −12.2, −6.8 | −4.5 | −13.8, −7.5 | −250 | 0.0 |
| behind | −8.7, −8.7 | −4.5 | −10.4, −10.4 | 0 | −2.1 |
| left | −0.2, −14.2 | 0.0 | −2.8, −14.8 | 750 | 3.4 |
| 60° up, ahead | 0.2, 0.2 | 2.7 | −8.1, −8.1 | 0 | 2.0 |
| overhead | 0.4, 0.4 | 2.9 | −9.5, −9.5 | 0 | 1.9 |
| 60° down, ahead | −5.2, −5.2 | −2.1 | −7.7, −7.7 | 0 | 1.7 |
| 60° down, behind | −7.9, −7.9 | −4.4 | −13.3, −13.3 | 0 | −5.2 |

**What stands between** (`between.ts`). The way from the ear to a source is read on the drawn grids (`World.drawnTop`),
three of the nearest eight a tenth of a second and three more for sounds that begin: sixty a second at most, 1.7 µs each.
The loss is a barrier's (Maekawa) with a floor of −12 dB, what comes round by the streets; the low-pass goes down to
650 Hz, the hall's share up. The band from behind the houses 100 m west: −11.7 dB and 650 Hz; from the lawn or the air,
nothing. A guard's voice never loses more than 6 dB and a cue nothing. What is in the gull's own room is on the `near` bus,
clear; what is in another is 6 dB down at 900 Hz. A guard's own ears are the game's and know nothing of this.

**The mix follows the game** (`states.ts`). `stateOf` names the state from what the controller knows and `MIX` is each
one's whole balance over the levels below: every bus, the music, the world's low-pass, the hall, and how long it takes.
Trouble comes in within a third of a second and goes out over two and a half. **The ear closes**: aircraft, the tank's gun
and the missiles have a bus of their own (`loud`), metered; over −23 LUFS everything but the cues steps back 0.9 dB for each
dB, 10 at most, and is dulled, within 0.2 s, and comes back over two to three seconds (the music by half).

As heard, at the default volumes (`node tools/measure-stage.cjs states`; correlation is left against right, whole and the
worst 400 ms; the limiter's column is the most it takes off):

| State | LUFS | Loudest 400 ms | Peak (dBTP) | Crest (dB) | Correlation, worst | Limiter (dB) | On headphones (LUFS) | One ear (LUFS) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| title | −46.6 | −42.8 | −32.3 | 16.6 | 0.76, 0.62 | −0.9 | −46.6 | −46.6 |
| briefing | −21.4 | −18.6 | −4.0 | 32.3 | 0.99, 0.62 | −2.1 | −21.4 | −21.2 |
| calm flight | −23.0 | −13.6 | −6.8 | 19.7 | 0.63, 0.07 | −0.9 | −22.9 | −22.6 |
| a street, on foot | −20.5 | −19.3 | −5.9 | 16.4 | 0.52, 0.38 | −0.9 | −19.6 | −21.7 |
| afloat | −25.5 | −20.0 | −9.1 | 19.1 | 0.33, −0.03 | −0.9 | −25.1 | −25.1 |
| inside (S-197) | −17.7 | −14.8 | −4.2 | 13.7 | 0.47, 0.28 | −1.3 | −16.8 | −17.6 |
| carrying | −24.1 | −20.1 | −3.0 | 23.7 | 0.36, 0.03 | −5.2 | −24.3 | −23.9 |
| watched, rung 1 | −20.4 | −17.4 | −4.1 | 17.8 | 0.36, 0.20 | −1.3 | −19.7 | −20.8 |
| rung 2 | −20.1 | −13.2 | −3.9 | 18.2 | 0.38, 0.12 | −2.1 | −19.7 | −20.2 |
| rung 3 | −19.9 | −12.2 | −4.1 | 18.1 | 0.45, 0.15 | −1.6 | −19.5 | −19.0 |
| the moment of being seen | −19.6 | −11.4 | −4.0 | 17.8 | 0.49, 0.19 | −2.0 | −19.1 | −19.2 |
| a warning (the siren) | −18.9 | −13.5 | −5.9 | 15.0 | 0.36, −0.05 | −0.9 | −18.2 | −18.5 |
| five jets over | −19.0 | −12.8 | −4.2 | 17.6 | 0.36, 0.02 | −1.3 | −18.3 | −17.3 |
| the tank fires | −20.9 | −18.9 | −4.3 | 17.8 | 0.36, 0.25 | −1.2 | −20.0 | −21.7 |
| an end sheet | −15.9 | −13.7 | −4.9 | 26.3 | 0.99, 0.52 | −0.9 | −15.9 | −15.4 |
| paused | −57.4 | −54.1 | −43.2 | 16.6 | 0.97, 1.00 | −0.9 | −57.4 | −57.0 |

What must be heard, over the bed of a state (`overBed`; the most any third of an octave rises with it, dB, before → after the stage):

| Cue | calm | street | rung 3 | inside | the siren going |
| --- | ---: | ---: | ---: | ---: | ---: |
| `objective` | 22 → 19 | 25 → 18 | 13 → 17 | 34 → 30 | 17 → 18 |
| `tag` | 12 → 12 | 31 → 28 | 9 → 29 | 34 → 45 | 24 → 22 |
| `deliver` | 14 → 14 | 6 → 3 | 9 → 4 | 27 → 27 | 2 → 8 |
| `rung_up_1` | 27 → 24 | 28 → 25 | 20 → 28 | 41 → 34 | 26 → 25 |
| `rung_up_2` | 23 → 22 | 34 → 32 | 21 → 30 | 41 → 39 | 33 → 28 |
| `alert` | 28 → 27 | 36 → 28 | 29 → 33 | 44 → 43 | 28 → 30 |
| `whistle` | 28 → 31 | 41 → 39 | 34 → 43 | 27 → 33 | 39 → 39 |
| `oi` | 26 → 22 | 30 → 26 | 18 → 28 | 42 → 36 | 24 → 25 |
| `sam_siren` | 17 → 12 | 8 → 5 | 12 → 5 | 27 → 27 | 3 → 4 |

The least is the delivery's stamp, a low thump, in a street and at the third rung; with the music on, the score's sting is played in its place (not measured here).

### With the music at its new level (O-127)

The tables above are the stage's own, of December 2026 before O-127, with the score as quiet as it then was. With a stand-in at the new score's levels (the title −19 LUFS, a calm bed −26, −21 at the third rung), old mix and new:

| State | As found (LUFS, loudest 400 ms, dBTP) | Old mix, music at its new level | New mix | Telephone: old, new (LUFS) |
| --- | ---: | ---: | ---: | ---: |
| title | −46.6, −42.8, −32.3 | −19.0, −15.5, −5.1 | −19.0, −15.5, −5.0 | −21.7, −21.7 |
| briefing | −21.4, −18.6, −4.0 | −20.7, −17.1, −4.1 | −20.7, −16.0, −3.5 | −23.6, −23.4 |
| calm | −23.0, −13.6, −6.8 | −21.4, −13.2, −5.8 | −21.2, −12.6, −5.8 | −23.0, −22.7 |
| street | −20.5, −19.3, −5.9 | −19.9, −18.7, −5.7 | −19.9, −18.7, −5.1 | −28.0, −28.0 |
| afloat | −25.5, −20.0, −9.1 | −25.5, −20.0, −9.1 | −25.5, −20.0, −9.2 | −29.1, −29.1 |
| inside | −17.7, −14.8, −4.2 | −17.7, −14.8, −4.2 | −17.7, −14.9, −4.2 | −27.8, −27.7 |
| carrying | −24.1, −20.1, −3.0 | −21.5, −17.9, −3.0 | −21.3, −15.8, −3.3 | −24.2, −23.9 |
| watched1 | −20.4, −17.4, −4.1 | −18.8, −16.5, −4.1 | −18.7, −15.5, −4.1 | −28.1, −27.5 |
| watched2 | −20.1, −13.2, −3.9 | −17.9, −11.9, −4.5 | −17.9, −13.0, −4.1 | −22.5, −22.7 |
| watched3 | −19.9, −12.2, −4.1 | −16.8, −11.6, −3.9 | −17.2, −12.3, −3.9 | −20.4, −21.1 |
| seen | −19.6, −11.4, −4.0 | −16.8, −11.4, −4.0 | −16.6, −10.5, −4.1 | −20.2, −20.1 |
| warning | −18.9, −13.5, −5.9 | −18.6, −13.4, −5.7 | −18.7, −13.5, −5.7 | −23.1, −23.3 |
| pass | −19.0, −12.8, −4.2 | −18.9, −12.8, −4.2 | −18.9, −12.8, −4.2 | −22.0, −22.0 |
| gun | −20.9, −18.9, −4.3 | −20.9, −18.9, −4.3 | −20.4, −15.9, −3.9 | −32.4, −29.0 |
| end | −15.9, −13.7, −4.9 | −17.6, −13.0, −4.1 | −17.9, −13.9, −5.0 | −19.7, −20.2 |
| paused | −57.4, −54.1, −43.2 | −35.4, −32.0, −21.2 | −35.4, −32.0, −21.2 | −37.1, −37.1 |

What must be heard, old mix → new (dB):

| Cue | calm | street | afloat | inside | carrying | watched1 | watched2 | watched3 | Telephone, the least: old, new |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `objective` | 17.6 → 19.0 | 15.9 → 16.7 | 14.7 → 19.7 | 30.5 → 36.5 | 13.9 → 19.6 | 15.4 → 18.6 | 14.9 → 18.3 | 10.6 → 16.6 | 11.8, 17.4 |
| `tag` | 12.0 → 14.0 | 25.3 → 18.0 | 18.2 → 20.5 | 45.3 → 38.7 | 15.7 → 15.7 | 20.9 → 16.7 | 23.0 → 16.7 | 17.0 → 13.1 | 12.4, 13.5 |
| `deliver` | 13.4 → 11.7 | 2.9 → 14.7 | 7.3 → 17.7 | 27.0 → 34.7 | 5.8 → 13.9 | 1.3 → 12.8 | 3.4 → 17.7 | 3.4 → 14.0 | 3.4, 12.7 |
| `rung_up_1` | 22.6 → 25.5 | 23.1 → 26.1 | 21.4 → 29.8 | 34.1 → 26.4 | 22.8 → 24.1 | 21.7 → 31.1 | 21.4 → 26.4 | 16.8 → 22.5 | 18.0, 23.0 |
| `rung_up_2` | 21.7 → 18.2 | 29.3 → 25.4 | 25.2 → 25.6 | 38.6 → 42.3 | 21.2 → 21.2 | 22.6 → 21.1 | 22.1 → 20.5 | 17.8 → 17.2 | 19.1, 17.6 |
| `alert` | 23.5 → 23.5 | 23.4 → 26.5 | 27.7 → 27.7 | 43.3 → 44.9 | 25.4 → 25.5 | 29.5 → 30.4 | 27.9 → 25.2 | 20.3 → 20.3 | 20.7, 20.7 |
| `whistle` | 28.7 → 28.7 | 35.2 → 35.4 | 34.1 → 34.1 | 33.2 → 33.2 | 27.0 → 27.0 | 36.9 → 37.0 | 29.5 → 29.4 | 27.4 → 27.3 | 27.2, 27.2 |
| `oi` | 21.2 → 21.4 | 23.2 → 23.3 | 22.9 → 23.1 | 35.7 → 35.8 | 21.5 → 21.8 | 24.7 → 23.2 | 23.9 → 24.2 | 18.0 → 18.0 | 18.6, 18.6 |
| `sam_siren` | 18.1 → 18.1 | 20.7 → 20.7 | 22.0 → 22.1 | 35.5 → 35.7 | 18.2 → 18.1 | 25.1 → 25.0 | 16.3 → 16.2 | 14.7 → 14.8 | 17.5, 17.1 |
| `lost` | 21.7 | 18.2 | 20.5 | 26.8 | 21.1 | 16.8 | 19.5 | 16.1 |  , 16.9 |
| `spotted` | 13.8 | 7.0 | 12.3 | 26.9 | 11.2 | 11.1 | 9.9 | 5.9 |  , 6.3 |
| `tank_gun` | 14.5 | 23.8 | 19.1 | 23.9 | 13.2 | 16.3 | 19.6 | 14.7 |  , 12.4 |
| `radio_open` | 3.9 | 2.7 | 8.5 | 33.1 | 5.2 | 6.2 | 1.6 | 0.3 |  , 4.2 |
| `slip` | 8.8 | 7.2 | 14.8 | 26.9 | 7.6 | 12.1 | 3.8 | 6.7 |  , 7.8 |
| `typed` | 17.9 | 23.1 | 23.2 | 37.3 | 19.9 | 20.0 | 17.1 | 14.9 |  , 15.4 |
| `photo` | 13.1 | 27.0 | 20.9 | 47.6 | 15.3 | 22.5 | 20.6 | 16.5 |  , 13.5 |


**Even sound** (Settings, off by default): a soft three to one before the limiter. The three quietest and the three loudest as heard: title −46.6 to −35.9 LUFS, calm flight −23.0 to −21.9, afloat −25.5 to −22.8; loudest 400 ms at rung 3 −12.2 to −15.2, five jets −12.8 to −16.4, inside −14.8 to −18.7.

**Beds that never come round** (`strand.ts`). A layer's texture is played as pieces of 0.9 to 7.5 s, each from somewhere
else in it and laid over the end of the last at equal power, with a slow walk of ±1.5 dB and a quarter octave; the piece that sounds goes on round until
the next is laid. How much a bed comes round is the strongest peak of its loudness's autocorrelation from 0.5 to 30 s, and of
its spectrum's movement (`fx/periodic.ts`; `npx tsx tools/foley/loops.ts`, four minutes of each; 1.00 is a loop). The worst, before and after:

| Bed | Loudness before, at (s) | after | Spectrum before | after |
| --- | ---: | ---: | ---: | ---: |
| `src_motor` | 1.00, 3.7 | 0.11, 21.0 | 1.00 | 0.09 |
| `bed_trees` | 1.00, 9.3 | 0.14, 20.9 | 1.00 | 0.18 |
| `bed_stream` | 1.00, 6.9 | 0.16, 22.1 | 1.00 | 0.18 |
| `bed_air` | 1.00, 4.3 | 0.15, 29.9 | 1.00 | 0.05 |
| `src_diesel` | 1.00, 6.2 | 0.11, 1.0 | 1.00 | 0.05 |
| `src_road` | 1.00, 13.5 | 0.07, 0.9 | 0.93 | 0.07 |
| `src_launch` | 1.00, 23.0 | 0.11, 0.7 | 0.88 | 0.04 |
| `src_jet` | 1.00, 19.4 | 0.20, 20.3 | 0.98 | 0.17 |
| `bed_gale` | 0.98, 11.9 | 0.25, 22.5 | 0.91 | 0.23 |
| `src_heli` | 0.97, 28.9 | 0.11, 0.7 | 0.59 | 0.06 |
| `src_tank` | 0.97, 26.4 | 0.10, 0.9 | 0.71 | 0.11 |
| `src_seaplane` (new) | | 0.08, 1.9 | | 0.05 |
| `src_floats` (new) | | 0.09, 18.6 | | 0.08 |
| `bed_river` | 0.96, 20.1 | 0.30, 21.3 | 0.60 | 0.05 |
| `bed_wind` | 0.89, 25.4 | 0.28, 12.3 | 0.84 | 0.10 |
| `src_buoy` | 0.85, 13.8 | 0.18, 22.1 | 0.87 | 0.16 |
| `bed_mud` | 0.86, 23.7 | 0.07, 16.2 | 0.63 | 0.07 |
| `src_sub` | 0.83, 5.0 | 0.06, 16.0 | 0.70 | 0.07 |
| `bed_hull` | 0.76, 12.2 | 0.14, 1.0 | 0.44 | 0.08 |
| `src_paddles` | 0.73, 9.7 | 0.12, 1.1 | 0.56 | 0.15 |

What is left at the top is the thing itself: the swell breaks every eight seconds, boots go in step. `tests/gull/loops.test.ts`
holds the families. The jets' three loops are left: a pass is over before one comes round twice.

**Music in the world** has one door, `GameAudio.musicStand(key, at, { ref, falls })`: a node to connect a source to.
The bandstand, File 2's band and the wirelesses are heard through it, each as loud as its nearness says (docs/sound/music.md) and
within 1 dB beside it of what it was when it was placed nowhere (`besideMusic`; a wireless dead ahead on headphones is 2 dB under).

## The mix (`fx/mix.ts`, `fx/engine.ts`)

Buses by kind: the gull 0 dB, the room the gull is in (a hull) −1, the world −2, people −1, mission cues +1, the loud things −2 (the balance of calm flight: `MIX` moves it). The world
and the people step back 4 dB for 0.6 s under a mission cue. All of it is lifted 12 dB (`FX_TRIM_DB`) into a glue
compressor (2:1 from −20 dB), then the effects volume, the master volume and the master chain's limiter.

### The music makes room (`stage/room.ts`)

What tells the player something is heard over the music because the music gives way, not because the cue is louder. When a
cue, a guard's call or a siren begins, the score steps back within 25 ms and comes back over a third of a second once it is
over, and further in the band where cues live (two shallow dips, about 1.4 and 2.8 kHz): a cue −5 dB and −5 in the band for
0.7 s, a call −6 and −6 for 1.1 s, an alarm −8 and −6 for 1.6 s, the missiles' siren −8 and −6 for 6 s. One cue inside another never lets it
up early. The states' own share is `MIX`'s music column.

### The limiter (`limit/`)

The browser's compressor before the end lets the first 2 ms of a crack through. After it now stands a limiter that does
not: it looks 2 ms ahead, reads the true peak (four times oversampled) and turns down before the peak comes, so nothing
leaves over −1.3 dBTP; under that it is a 2 ms delay and nothing else. It is an AudioWorklet (1.8 KB, fetched with the
first gesture), so off the main thread; until it has come, and where a browser has none, a curve that bends under the same ceiling
stands in. `tests/gull/limiter.test.ts` gives it noise 12 dB over, a sine whose peaks fall between samples, one crack, a gun and
a square: none passes −1 dBTP.

Measured (`tools/foley/audition.sh`, the scene renderer mixing as the engine does, at the default volumes, before the
glue and limiter):

| Scene | LUFS | dBTP | Beds: dB RMS at the bus (scattered sounds in the minute) | Octaves from 63 Hz (dB) | Soonest a take came again |
| --- | ---: | ---: | --- | --- | --- |
| journey (180 s) | −29.6 | −10.0 | see below | −2/0/-0/-1/-4/-4/-4/-10 | lap, 9.1 s |
| quay | −25.6 | −3.0 | road:car -30 (0), bed_town -38 (55), bed_water -38 (43), bed_wind -42 (4), bed_gulls -44 (11), stream -53 (0), halyards -53 (24), bed_gardens -54 (22) | −9/0/-6/-13/-10/-12/-12/-25 | boot, 2.6 s |
| moorings | −33.5 | −10.5 | bed_wind -39 (3), bed_gulls -43 (11), halyards -46 (26), bed_river -49 (8), bed_air -52 (0) | −4/-1/0/-1/-2/-3/-4/-14 | lap, 7.6 s |
| river | −30.3 | −8.9 | bed_wind -38 (4), bed_gulls -44 (9), bed_air -48 (0), bed_reach -56 (2) | −7/-4/-2/-2/0/-3/-4/-13 | flap, 14.2 s |
| street | −29.8 | −13.6 | bed_town -34 (63), road:car -39 (0), bed_gardens -42 (15), bed_wind -43 (3), bed_gulls -52 (13) | −3/0/-1/-5/-10/-13/-13/-24 | boot, 3.4 s |
| gardens | −35.1 | −5.6 | bed_gardens -42 (12), bed_wind -42 (3), bed_gulls -50 (14), bed_roofs -53 (3), bed_wood -56 (15) | −6/-3/-2/0/-6/-8/-7/-14 | gull_far, 33.0 s |
| tower | −30.9 | −7.1 | bed_town -36 (44), bed_wind -41 (3), tower:saviours -41 (6), bed_gardens -46 (18), bed_gulls -48 (13), bed_roofs -48 (2) | −2/0/-1/-3/-6/-8/-9/-13 | boot, 4.5 s |
| wood | −31.1 | −16.8 | bed_wind -40 (4), bed_wood -40 (19), bed_trees -41 (0), bed_air -52 (0), bed_gulls -56 (9) | −7/-5/-3/0/-7/-8/-2/-5 | chiffchaff, 55.6 s |
| field | −31.4 | −14.5 | bed_fields -37 (15), bed_wind -39 (4), bed_air -54 (0), bed_gulls -61 (10) | −3/0/-2/-2/-3/-2/-1/-6 | tractor_far, 27.5 s |
| creek | −33.8 | −8.5 | bed_creek -40 (44), bed_wind -44 (0), bed_water -51 (43), bed_gulls -52 (16), bed_wood -52 (17), bed_trees -62 (0) | −5/-3/-2/-4/-3/0/-0/-8 | mud_pop, 7.8 s |
| cliff | −30.1 | −5.0 | bed_surf -34 (15), bed_wind -39 (4), bed_gulls -45 (9), tower:castle -45 (15), bed_water -50 (43), bed_swell -52 (7) | −0/0/-0/-1/-3/-7/-10/-18 | lap, 8.1 s |
| range | −32.0 | −15.4 | bed_swell -34 (8), bed_wind -39 (3), bed_gulls -43 (13), bed_river -48 (8) | 0/-1/-1/-2/-4/-7/-10/-19 | swell_breath, 39.7 s |
| dawn | −32.3 | −15.1 | bed_fog -35 (2), bed_dawn -40 (19), bed_wind -44 (0), bed_gulls -46 (9), bed_air -54 (0), bed_river -60 (0) | 0/-3/-3/-3/-8/-0/-10/-19 | none |
| night | −31.8 | −18.8 | bed_wind -38 (4), bed_trees -40 (0), bed_night -54 (1), bed_gulls -59 (13) | −4/-1/0/-1/-4/-5/-4/-3 | gull_far, 24.9 s |
| below | −22.7 | −2.6 | sub:s197 -28 (0), bed_hull -29 (39), bed_boots_steel -38 (104), bed_water -55 (47), bed_wind -59 (2) | 0/-3/-10/-14/-10/-12/-19/-45 | boot_steel, 2.1 s |

A take that comes again is never the same sound: its pitch, level, brightness, distance and side are drawn afresh each
time. A bed's textures hold nothing but noise, and are played in strands (see The stage).

The journey, by tens of seconds (the four loudest beds, dB RMS at the bus):

```
    0 s  the Embankment’s rail              -24.9 LUFS  bed_town -27, bed_water -35, bed_wind -39, post:station -43
   10 s  off over the moorings              -26.5 LUFS  bed_town -30, bed_water -38, bed_gulls -39, bed_wind -40
   20 s  low over the moorings              -36.7 LUFS  bed_wind -41, bed_air -50, bed_river -53, halyards -56
   30 s  mid-river, climbing                -28.4 LUFS  bed_town -34, bed_wind -39, bed_gardens -47, post:kingswear -48
   40 s  Kingswear’s roofs                  -33.6 LUFS  bed_wind -39, bed_fields -45, bed_trees -47, bed_wood -49
   50 s  the wood above Kingswear           -30.2 LUFS  bed_wind -39, bed_trees -40, bed_wood -43, bed_gulls -50
   60 s  back over the river, high          -32.6 LUFS  bed_wind -40, bed_trees -46, bed_air -50, bed_wood -50
   70 s  the gardens on the hill            -32.1 LUFS  bed_wind -40, bed_gardens -40, bed_air -50, bed_river -61
   80 s  the gardens on the hill            -30.3 LUFS  bed_wind -39, bed_gardens -41, bed_wood -42, bed_trees -48
   90 s  the hill’s fields                  -29.3 LUFS  bed_fields -38, bed_wind -39, bed_wood -40, bed_air -50
  100 s  the hill’s fields                  -29.1 LUFS  bed_fields -36, bed_wind -40, bed_air -50, bed_gulls -53
  110 s  down to the creek                  -31.4 LUFS  bed_wind -41, bed_fields -41, bed_gardens -46, bed_air -50
  120 s  Old Mill Creek at low water        -31.7 LUFS  bed_wind -40, bed_creek -42, bed_gulls -47, bed_water -47
  130 s  Old Mill Creek at low water        -32.3 LUFS  bed_wind -39, bed_wood -46, bed_water -46, bed_creek -47
  140 s  down river                         -29.6 LUFS  bed_town -38, bed_wind -39, bed_wood -42, bed_surf -46
  150 s  the castle’s rocks                 -28.1 LUFS  bed_surf -37, bed_wood -39, bed_wind -40, bed_trees -41
  160 s  out into the Range                 -30.2 LUFS  bed_swell -35, bed_surf -40, bed_wind -41, bed_wood -47
  170 s  the Range                          -29.6 LUFS  bed_swell -33, bed_wind -40, bed_gulls -41, bed_air -50
```

In the browser (`tools/measure-sound.cjs`): 260 sounds measured, none failed; loudest peaks one-shots −3.0, beds −2.7,
the worst-case mix −3.3 dBFS through the master chain. A bed whose creature calls seldom (the owl) is listened to for up
to four minutes before it is called silent.

What is left against the targets: every place has something in every octave to 8 kHz, but the streets, the quay, the cliff
and the Range are still weighted low there (18 to 25 dB under their loudest octave; woods, fields and the creek 5 to 8).

**The jets are heard from where they are (O-95).** Until December 2026 a pass was three recordings fired by the mission's clock: thirteen seconds of approach at one level and in one place wherever the gull was, then silence for eight seconds on the Embankment and twenty at the castle, then a roar 1.2 s after the aircraft, and three aircraft sounded exactly as one. Now each aircraft plays three loops of its own (`jet_rumble`, `jet_whine`, `jet_roar`, `fx/beds.ts`), and `hearJet` (`fx/jets.ts`, pure) sets them 25 times a second from the game's own poses (`Engine.setAircraft`, called every frame by `sound/driver.ts`, laid ahead by the aircraft's own way for as long as the last frame took):

- The sound left it when it was somewhere else (343 m/s against its 110), so it is heard from there: how loud, which side, which end of it is towards the ear.
- The rumble falls off slowly with distance (all there is at two kilometres), the whine and the roar fast; the air takes the top (a low-pass of about 600 Hz at two kilometres, open overhead); the whine is loudest ahead of the aircraft and the roar behind it.
- The pitch falls as it passes, by the same speed; the echo off the water sweeps (a delay of the two paths' difference); each type has its own note, each aircraft its own detune and its own place in the loops.
- More aircraft are louder by little (`crowdGain`: five are 1.4 dB over one at the same place) and last longer. The peak is where the owner approved it on 22 December (-11.6 to -12.2 LUFS over 400 ms at the default volumes): now -10.1 to -13.1 by place and by how many.

`npx tsx tools/foley/jets.ts <outdir|-> [shapes] [places] [river|sea]` renders and measures a pass at four places; `tests/gull/jetSound.test.ts` holds it.

## Every effect, measured

From `npx tsx tools/foley/measure.ts --md` (Node, this machine):

| Sound | Takes | Loudest 400 ms (LUFS) | True peak (dBTP) | Crest (dB) | Centroid (Hz) | Octaves 63/125/250/500/1000/2000/4000/8000 (dB) | Length (s) | Takes alike (max) | Bake (ms a take) |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| squawk | 10 | -16.0..-16.0 | -5.7 | 13.3 | 2186 | -59/-56/-48/-20/0/-3/-1/-14 | 1.10 | 0.13 | 16.3 |
| long_call | 5 | -16.0..-16.0 | -5.9 | 14.2 | 2053 | -60/-55/-46/-11/0/-3/-2/-15 | 2.65 | 0.05 | 24.1 |
| gull_mew | 8 | -18.0..-18.0 | -9.2 | 10.3 | 1485 | -60/-60/-50/-39/0/-1/-11/-26 | 0.60 | 0.35 | 5.0 |
| gull_alarm | 4 | -17.5..-17.0 | -2.9 | 15.2 | 1419 | -56/-46/-23/-3/0/-4/-9/-19 | 0.80 | 0.16 | 9.1 |
| gull_beg | 3 | -22.0..-22.0 | -15.7 | 9.2 | 2922 | -60/-60/-59/-49/-40/-3/0/-28 | 0.99 | 0.16 | 5.0 |
| flock | 4 | -16.0..-16.0 | -3.9 | 15.7 | 1663 | -59/-52/-38/-17/0/-2/-7/-23 | 1.69 | 0.06 | 21.0 |
| gull_far | 14 | -24.0..-24.0 | -10.0 | 11.4 | 1963 | -60/-60/-54/-30/-6/-3/-6/-21 | 1.23 | 0.17 | 11.5 |
| flap | 16 | -24.0..-24.0 | -3.3 | 17.6 | 1150 | -11/-5/-3/0/-1/-4/-7/-11 | 0.28 | 0.24 | 1.9 |
| takeoff | 10 | -26.2..-21.6 | -2.9 | 24.8 | 1198 | -11/-6/-4/-2/-2/-2/-7/-14 | 0.92 | 0.34 | 7.0 |
| land | 8 | -22.0..-22.0 | -3.7 | 16.7 | 848 | -1/-3/-5/-4/-2/-3/-7/-13 | 0.41 | 0.35 | 0.7 |
| bonk | 4 | -25.5..-22.4 | -3.0 | 16.3 | 149 | -25/0/-40/-35/-23/-35/-33/-43 | 0.21 | 0.87 | 3.1 |
| tumble | 3 | -18.0..-18.0 | -3.5 | 16.2 | 1310 | -16/-12/-8/-3/0/-4/-8/-15 | 1.05 | 0.05 | 6.9 |
| feathers | 3 | -20.0..-20.0 | -2.8 | 17.4 | 1855 | -46/-39/-30/-22/0/-4/-7/-13 | 0.80 | 0.24 | 3.8 |
| grab | 4 | -26.9..-23.4 | -2.3 | 21.3 | 3790 | -52/-46/-38/-29/-20/-13/0/-11 | 0.14 | 0.54 | 0.3 |
| snap | 4 | -27.8..-27.0 | -2.9 | 16.6 | 926 | -53/-56/-51/-1/-27/-9/-35/-59 | 0.05 | 0.74 | 8.9 |
| gulp | 3 | -29.5..-22.6 | -2.7 | 21.0 | 1244 | -27/-1/-4/-6/-15/-17/-2/-25 | 0.44 | 0.53 | 7.2 |
| poop | 4 | -26.0..-26.0 | -4.8 | 16.3 | 1925 | -40/-32/-23/-5/0/-1/-5/-10 | 0.13 | 0.30 | 0.6 |
| splat | 5 | -28.5..-25.2 | -2.9 | 16.6 | 728 | -2/-1/-3/-8/-10/-5/-7/-10 | 0.10 | 0.55 | 0.3 |
| step_roof | 10 | -30.0..-30.0 | -5.0 | 17.3 | 2481 | -55/-54/-52/-47/-30/0/-8/-30 | 0.07 | 0.81 | 1.4 |
| step_quay | 10 | -31.0..-31.0 | -4.4 | 16.4 | 1516 | -29/-30/-30/-21/-4/-3/-12/-25 | 0.03 | 0.75 | 1.4 |
| step_wood | 10 | -30.0..-30.0 | -6.1 | 16.1 | 296 | -36/-6/-2/-5/-13/-59/-60/-60 | 0.16 | 0.82 | 1.5 |
| step_steel | 10 | -30.0..-30.0 | -16.5 | 13.2 | 1475 | -60/-60/-56/-8/-3/-2/-14/-56 | 0.40 | 0.52 | 1.8 |
| step_mud | 6 | -30.0..-30.0 | -11.8 | 13.7 | 563 | -38/-29/-13/0/-8/-22/-35/-42 | 0.24 | 0.48 | 0.3 |
| splash | 4 | -22.0..-17.7 | -3.0 | 19.5 | 2189 | -6/-4/-1/-2/-8/-12/-9/-6 | 0.97 | 0.27 | 5.3 |
| plop | 5 | -23.7..-22.6 | -3.0 | 19.3 | 1812 | -51/-47/-39/-28/-5/-1/-15/-48 | 0.28 | 0.81 | 0.3 |
| paddle | 6 | -28.0..-28.0 | -9.0 | 15.9 | 945 | -10/-6/-5/-1/0/-5/-10/-16 | 0.23 | 0.20 | 0.6 |
| skim | 4 | -22.0..-22.0 | -8.4 | 15.9 | 4748 | -30/-23/-14/-4/0/-2/-3/-2 | 0.50 | 0.07 | 1.6 |
| lap | 14 | -26.0..-26.0 | -7.5 | 19.3 | 295 | -14/-8/0/-12/-18/-24/-26/-27 | 1.07 | 0.46 | 3.5 |
| lap_hull | 10 | -26.0..-26.0 | -7.8 | 19.5 | 175 | -15/-1/-11/-19/-25/-30/-31/-31 | 1.05 | 0.69 | 2.9 |
| drip | 8 | -26.0..-26.0 | -3.4 | 14.8 | 2625 | -57/-56/-52/-45/-26/-1/-12/-40 | 0.04 | 0.88 | 0.1 |
| mud_pop | 10 | -28.0..-28.0 | -9.4 | 13.1 | 1498 | -52/-46/-35/-16/-3/-4/-16/-41 | 0.14 | 0.77 | 0.2 |
| oi | 5 | -16.0..-16.0 | -4.2 | 10.7 | 732 | -54/-35/-13/0/-5/-13/-18/-31 | 0.35 | 0.47 | 4.3 |
| shoo | 5 | -17.0..-17.0 | -5.0 | 13.2 | 2206 | -47/-14/0/-4/-15/-5/-2/-6 | 0.48 | 0.15 | 9.5 |
| huh | 5 | -20.0..-20.0 | -5.9 | 11.9 | 742 | -45/-26/-7/0/-2/-12/-16/-25 | 0.31 | 0.75 | 3.2 |
| gasp | 5 | -21.0..-21.0 | -4.4 | 12.3 | 1217 | -38/-29/-19/-2/-2/-5/-9/-18 | 0.21 | 0.24 | 2.2 |
| whoop | 4 | -18.0..-18.0 | -6.8 | 10.7 | 578 | -60/-54/-35/0/-12/-27/-28/-44 | 0.45 | 0.70 | 4.4 |
| tell | 4 | -22.0..-22.0 | -5.3 | 15.5 | 1673 | -13/-13/-9/0/-5/-2/-3/-11 | 0.28 | 0.15 | 3.9 |
| voice_far | 14 | -26.0..-26.0 | -7.4 | 17.0 | 1005 | -51/-21/-6/0/-12/-11/-9/-19 | 0.90 | 0.36 | 9.0 |
| shout_far | 5 | -22.0..-22.0 | -10.3 | 11.0 | 809 | -60/-31/-12/-3/0/-17/-25/-43 | 0.60 | 0.37 | 5.5 |
| wireless | 4 | -28.0..-28.0 | -8.9 | 24.1 | 1527 | -44/-25/-13/0/-7/-1/-5/-23 | 3.00 | 0.08 | 18.8 |
| whistle | 5 | -18.0..-18.0 | -14.4 | 6.2 | 2770 | -60/-60/-60/-58/-48/0/-9/-30 | 0.68 | 0.19 | 4.5 |
| whistle_far | 4 | -24.0..-24.0 | -18.8 | 7.6 | 2513 | -60/-60/-60/-55/-45/0/-21/-48 | 0.48 | 0.15 | 1.8 |
| guard_whistle | 3 | -18.0..-18.0 | -14.5 | 6.4 | 2947 | -60/-60/-60/-58/-48/-4/0/-19 | 1.07 | 0.12 | 4.5 |
| boot | 12 | -29.5..-26.1 | -2.9 | 19.8 | 1381 | -21/-17/-12/-10/-2/-1/-10/-30 | 0.09 | 0.72 | 2.6 |
| boot_steel | 6 | -24.0..-24.0 | -11.3 | 12.7 | 1261 | -52/-51/-43/-8/-2/-4/-26/-56 | 0.42 | 0.55 | 0.9 |
| stomp | 4 | -28.4..-27.0 | -2.9 | 19.8 | 1432 | -25/-19/-15/-10/-3/-3/-12/-31 | 0.10 | 0.60 | 2.6 |
| kick | 4 | -22.0..-22.0 | -4.0 | 15.4 | 1255 | -25/-16/-6/0/-1/-4/-8/-12 | 0.21 | 0.20 | 0.7 |
| throw | 4 | -23.7..-21.0 | -2.9 | 19.7 | 1575 | -31/-20/-13/-4/0/-3/-7/-12 | 0.37 | 0.17 | 3.2 |
| bark | 4 | -19.2..-17.4 | -2.7 | 14.3 | 1469 | -56/-46/-30/-5/0/-4/-8/-20 | 0.26 | 0.39 | 1.4 |
| dog_far | 8 | -26.0..-26.0 | -10.8 | 11.8 | 681 | -53/-42/-21/0/-4/-9/-26/-41 | 0.52 | 0.31 | 3.0 |
| tea | 4 | -22.0..-22.0 | -7.7 | 18.6 | 2166 | -39/-36/-32/-15/-6/-1/-11/-27 | 0.90 | 0.28 | 5.4 |
| samovar | 3 | -28.0..-28.0 | -16.2 | 19.4 | 2087 | -9/-10/-14/-17/-24/-7/-10/-38 | 2.20 | 0.03 | 9.3 |
| kettle | 3 | -30.0..-30.0 | -26.6 | 7.5 | 1902 | -60/-56/-47/-38/-27/0/-25/-33 | 2.60 | 0.04 | 9.2 |
| car_horn | 4 | -16.0..-16.0 | -6.2 | 9.8 | 1584 | -52/-55/-50/-19/0/-7/-11/-18 | 0.51 | 0.48 | 7.2 |
| jet_wash | 3 | -16.9..-15.6 | -2.6 | 18.2 | 2084 | -9/-4/-1/0/-5/-8/-5/-2 | 1.20 | 0.06 | 5.7 |
| heli_wash | 3 | -17.3..-15.9 | -2.0 | 19.1 | 2528 | -8/-3/0/-2/-9/-8/-4/-1 | 1.20 | 0.11 | 4.8 |
| prop_wash | 3 | -16.1..-15.0 | -2.5 | 18.4 | 3280 | -10/-4/-2/-2/-8/-7/-3/0 | 1.20 | 0.07 | 5.4 |
| float_touch | 3 | -18.1..-17.0 | -3.0 | 20.0 | 2190 | -1/-4/-9/-9/-6/-1/0/-4 | 2.53 | 0.11 | 24.2 |
| jet_strike | 3 | -19.6..-16.7 | -2.9 | 20.1 | 695 | -4/-3/-3/-2/-6/-2/-20/-36 | 1.90 | 0.28 | 6.1 |
| tank_turret | 3 | -20.0..-20.0 | -7.1 | 17.4 | 786 | -12/-6/-8/-4/0/-7/-19/-46 | 1.50 | 0.12 | 16.3 |
| tank_gun | 3 | -22.0..-21.3 | -2.3 | 21.6 | 75 | 0/-4/-8/-13/-20/-28/-36/-42 | 2.79 | 0.28 | 5.4 |
| chalk_puff | 4 | -22.9..-20.7 | -2.8 | 19.9 | 1390 | 0/-2/-9/-15/-9/-2/-2/-7 | 0.80 | 0.44 | 1.7 |
| sam_siren | 3 | -16.0..-16.0 | -11.8 | 4.2 | 663 | -39/-36/-7/0/-14/-12/-21/-38 | 3.39 | 0.16 | 22.3 |
| sam_klaxon | 3 | -16.0..-16.0 | -12.2 | 4.2 | 270 | -42/-13/0/-10/-17/-21/-33/-47 | 1.13 | 0.07 | 5.7 |
| sam_traverse | 3 | -22.0..-22.0 | -15.6 | 6.5 | 517 | -60/-60/-17/0/-6/-26/-22/-32 | 1.48 | 0.00 | 7.2 |
| sam_launch | 3 | -21.3..-20.6 | -3.0 | 21.9 | 321 | 0/-2/-5/-7/-8/-10/-13/-15 | 3.32 | 0.21 | 19.2 |
| sam_pass | 3 | -18.3..-17.2 | -2.3 | 20.4 | 2847 | -37/-30/-22/-15/-5/0/-2/-9 | 0.89 | 0.07 | 4.5 |
| steamer_astern | 3 | -16.0..-16.0 | -3.5 | 13.8 | 729 | -46/-37/-4/0/-5/-9/-17/-26 | 2.00 | 0.08 | 12.8 |
| steamer_whistle | 3 | -16.0..-16.0 | -4.4 | 11.7 | 760 | -47/-37/-4/0/-5/-9/-17/-26 | 2.49 | 0.01 | 18.4 |
| train_horn | 3 | -15.0..-15.0 | -7.5 | 8.5 | 1100 | -58/-54/-49/-9/0/-7/-14/-23 | 1.17 | 0.01 | 9.0 |
| fog_signal | 3 | -22.0..-22.0 | -10.6 | 11.5 | 326 | -31/-10/0/-6/-14/-29/-43/-60 | 2.39 | 0.23 | 18.5 |
| ferry_signal | 3 | -16.0..-16.0 | -6.7 | 11.0 | 674 | -48/-44/-5/0/-3/-11/-18/-30 | 3.19 | 0.20 | 29.9 |
| doors_slam | 4 | -21.5..-18.3 | -2.9 | 18.3 | 264 | -13/0/-2/-8/-15/-24/-28/-39 | 0.89 | 0.37 | 7.2 |
| rail_joints | 5 | -23.1..-21.6 | -3.0 | 19.0 | 452 | -17/-15/0/-15/-7/-12/-32/-33 | 0.77 | 0.34 | 2.9 |
| train_brakes | 3 | -20.0..-20.0 | -11.5 | 14.5 | 4475 | -60/-60/-56/-42/-27/-2/-4/-3 | 1.75 | 0.02 | 8.9 |
| station_bell | 3 | -18.0..-18.0 | -6.5 | 14.7 | 1277 | -43/-40/-37/-32/0/-7/-12/-30 | 2.00 | 0.13 | 9.5 |
| trolley | 3 | -26.0..-26.0 | -6.3 | 20.6 | 505 | -8/-3/0/-4/-9/-7/-11/-25 | 2.46 | 0.05 | 8.9 |
| halyard | 10 | -24.0..-24.0 | -5.0 | 16.7 | 780 | -60/-60/-39/-5/-7/-12/-59/-60 | 0.30 | 0.68 | 2.2 |
| creak | 6 | -24.0..-24.0 | -10.3 | 13.6 | 282 | -17/0/-2/-5/-12/-27/-38/-44 | 0.56 | 0.35 | 2.0 |
| rope_creak | 8 | -26.0..-26.0 | -9.4 | 15.1 | 1060 | -29/-21/-19/-11/0/-5/-14/-32 | 0.36 | 0.22 | 0.4 |
| tap | 8 | -24.0..-24.0 | -3.5 | 15.6 | 475 | -59/-52/0/-20/-12/-19/-60/-60 | 0.20 | 0.49 | 1.8 |
| yard_hammer | 4 | -24.0..-24.0 | -5.4 | 19.6 | 534 | -28/-22/0/-7/-4/-18/-37/-39 | 1.00 | 0.27 | 2.3 |
| yard_saw | 3 | -28.0..-28.0 | -13.6 | 17.7 | 2623 | -46/-39/-31/-22/-10/0/-4/-13 | 2.00 | 0.04 | 6.1 |
| clank | 4 | -22.0..-22.0 | -8.8 | 16.1 | 722 | -32/-21/-16/0/-3/-8/-27/-60 | 1.20 | 0.04 | 3.4 |
| door_far | 5 | -28.0..-28.0 | -7.7 | 16.9 | 250 | -18/-3/-6/-12/-24/-33/-45/-60 | 0.26 | 0.76 | 1.7 |
| cart_far | 6 | -30.0..-30.0 | -9.8 | 19.4 | 341 | -6/-2/0/-4/-9/-11/-19/-31 | 2.46 | 0.07 | 3.7 |
| car_far | 6 | -28.0..-28.0 | -16.0 | 14.9 | 117 | -6/0/-11/-19/-29/-38/-48/-60 | 2.97 | 0.11 | 6.5 |
| crate_land | 4 | -23.2..-16.9 | -2.9 | 18.4 | 1111 | -17/-9/-17/-6/-5/-5/-16/-60 | 0.55 | 0.35 | 5.7 |
| winch | 4 | -20.0..-20.0 | -5.7 | 17.1 | 2385 | -36/-33/-30/-26/-9/0/-3/-30 | 0.75 | 0.16 | 2.2 |
| hatch | 3 | -14.3..-14.1 | -3.0 | 14.4 | 385 | -24/-1/-13/-2/-8/-12/-57/-59 | 1.47 | 0.07 | 5.7 |
| pump | 4 | -24.0..-24.0 | -5.1 | 14.1 | 61 | 0/-6/-12/-15/-23/-33/-42/-54 | 0.78 | 0.29 | 1.1 |
| chain | 4 | -20.0..-20.0 | -3.8 | 17.6 | 2036 | -35/-32/-29/-25/-8/0/-7/-33 | 0.69 | 0.07 | 2.0 |
| ramp | 3 | -18.2..-16.8 | -2.9 | 16.6 | 754 | -10/-6/-4/-3/-4/-2/-18/-51 | 0.80 | 0.15 | 2.6 |
| light_on | 3 | -21.6..-20.0 | -2.7 | 19.8 | 2310 | -55/-52/-49/-45/-10/0/-9/-17 | 0.39 | 0.23 | 2.2 |
| spotted | 3 | -21.9..-21.2 | -2.8 | 22.1 | 2786 | -51/-48/-45/-39/-5/-1/-6/-11 | 0.59 | 0.33 | 3.6 |
| light_lost | 3 | -21.1..-20.6 | -2.8 | 18.4 | 1733 | -14/-14/-17/-22/-7/0/-10/-48 | 0.29 | 0.68 | 0.4 |
| bell_buoy | 4 | -20.0..-20.0 | -8.1 | 13.8 | 646 | -58/-57/-1/-1/-4/-15/-56/-59 | 1.60 | 0.06 | 7.1 |
| boom_chain | 4 | -19.1..-18.0 | -2.8 | 18.8 | 2012 | -33/-30/-27/-22/-6/0/-7/-28 | 1.33 | 0.03 | 1.9 |
| gust | 4 | -24.0..-24.0 | -11.9 | 14.8 | 757 | -9/-5/-2/0/-2/-5/-10/-24 | 2.00 | 0.05 | 4.6 |
| gale_rise | 3 | -20.0..-20.0 | -7.7 | 13.7 | 688 | -16/-11/-6/0/0/-13/-24/-40 | 3.17 | 0.05 | 2.9 |
| track_squeal | 4 | -24.0..-24.0 | -12.3 | 12.3 | 2388 | -60/-56/-46/-34/-7/-1/-6/-22 | 0.43 | 0.10 | 3.0 |
| morse_tin | 3 | -18.7..-18.0 | -2.9 | 17.7 | 1724 | -47/-43/-38/-31/-13/0/-12/-41 | 1.12 | 0.05 | 6.5 |
| deliver | 4 | -23.8..-21.2 | -3.0 | 16.6 | 238 | -16/-2/-1/-8/-17/-35/-41/-43 | 0.27 | 0.81 | 1.2 |
| objective | 5 | -23.9..-21.1 | -3.0 | 19.1 | 522 | -20/-17/-3/-2/-6/-14/-26/-30 | 0.45 | 0.55 | 2.1 |
| tag | 4 | -25.2..-21.0 | -2.7 | 19.2 | 3215 | -34/-32/-28/-25/-17/-3/-1/-24 | 0.16 | 0.49 | 1.0 |
| medal | 3 | -17.0..-17.0 | -5.7 | 15.1 | 2844 | -56/-54/-50/-46/-38/-1/-6/-11 | 1.40 | 0.25 | 10.5 |
| alert | 3 | -14.0..-14.0 | -7.4 | 6.3 | 1241 | -48/-45/-30/-14/0/-7/-13/-18 | 0.55 | 0.16 | 4.7 |
| lost | 3 | -22.4..-21.2 | -3.0 | 18.0 | 724 | -29/-25/-18/0/-8/-12/-18/-23 | 0.35 | 0.50 | 2.7 |
| rung_up_1 | 3 | -22.5..-18.9 | -2.9 | 17.5 | 912 | -43/-40/-34/-15/0/-17/-30/-41 | 0.45 | 0.70 | 3.5 |
| rung_up_2 | 3 | -19.7..-19.0 | -2.9 | 19.0 | 1347 | -32/-30/-25/-8/-1/-8/-8/-27 | 0.66 | 0.49 | 5.9 |
| rung_up_3 | 3 | -14.0..-14.0 | -5.0 | 9.3 | 1086 | -11/-14/-24/-13/0/-7/-12/-18 | 0.57 | 0.07 | 4.0 |
| rung_top | 3 | -13.0..-13.0 | -5.1 | 8.7 | 1212 | -19/-24/-28/-14/0/-7/-12/-18 | 1.45 | 0.36 | 9.9 |
| rung_down_2 | 3 | -20.0..-19.0 | -3.0 | 16.7 | 599 | -29/-27/-22/0/-24/-15/-40/-40 | 0.49 | 0.42 | 2.6 |
| rung_down_1 | 3 | -19.7..-19.0 | -3.0 | 16.3 | 473 | -30/-27/-18/0/-19/-26/-43/-39 | 0.55 | 0.57 | 4.1 |
| rung_down_0 | 3 | -21.1..-19.0 | -3.0 | 18.3 | 486 | -26/-23/-8/0/-13/-26/-41/-41 | 0.85 | 0.34 | 5.6 |
| band_resume | 3 | -21.1..-20.0 | -3.0 | 18.4 | 1669 | -43/-36/-28/-17/-4/-2/-8/-36 | 0.40 | 0.35 | 1.6 |
| sparrow | 10 | -26.0..-26.0 | -13.8 | 14.2 | 4465 | -60/-60/-60/-57/-48/-30/0/-11 | 1.59 | 0.12 | 5.5 |
| blackbird | 12 | -26.0..-26.0 | -21.5 | 7.4 | 2077 | -60/-60/-60/-60/-47/0/-21/-28 | 1.70 | 0.13 | 6.7 |
| wood_pigeon | 8 | -27.0..-27.0 | -19.4 | 10.1 | 518 | -60/-55/-43/0/-18/-27/-49/-60 | 2.02 | 0.43 | 4.0 |
| swifts | 6 | -27.0..-27.0 | -18.5 | 15.5 | 5973 | -60/-60/-60/-56/-46/-36/-4/-1 | 2.77 | 0.06 | 41.4 |
| jackdaw | 10 | -25.0..-25.0 | -7.6 | 14.8 | 1970 | -58/-51/-40/-26/-1/-1/-4/-16 | 0.70 | 0.75 | 1.7 |
| rook | 8 | -26.0..-26.0 | -11.8 | 15.0 | 1379 | -53/-43/-24/-6/0/-3/-10/-21 | 0.92 | 0.28 | 3.7 |
| chiffchaff | 8 | -28.0..-28.0 | -20.8 | 11.6 | 4972 | -60/-60/-60/-60/-56/-45/0/-7 | 2.31 | 0.11 | 3.8 |
| great_tit | 8 | -27.0..-27.0 | -23.1 | 7.3 | 3925 | -60/-60/-60/-60/-56/-43/0/-25 | 2.05 | 0.16 | 6.7 |
| wren | 8 | -27.0..-27.0 | -22.0 | 9.1 | 5200 | -60/-60/-60/-60/-54/-44/0/-5 | 2.77 | 0.05 | 9.4 |
| buzzard | 6 | -28.0..-28.0 | -24.3 | 8.5 | 2582 | -60/-60/-56/-46/-35/0/-12/-25 | 1.13 | 0.14 | 4.2 |
| owl | 6 | -27.0..-27.0 | -16.8 | 11.8 | 1102 | -60/-58/-51/-37/0/-17/-35/-50 | 3.53 | 0.36 | 5.5 |
| skylark | 8 | -29.0..-29.0 | -23.2 | 11.6 | 3918 | -60/-60/-60/-60/-52/-6/0/-11 | 6.08 | 0.02 | 17.8 |
| curlew | 8 | -26.0..-26.0 | -20.7 | 8.1 | 1777 | -60/-60/-60/-53/-5/0/-18/-32 | 2.10 | 0.07 | 7.3 |
| oystercatcher | 9 | -26.0..-26.0 | -16.6 | 12.1 | 3058 | -60/-60/-60/-59/-49/-5/-1/-13 | 1.73 | 0.28 | 13.1 |
| redshank | 8 | -26.0..-26.0 | -20.6 | 8.4 | 3007 | -60/-60/-60/-60/-51/-5/0/-22 | 0.66 | 0.62 | 2.5 |
| heron | 4 | -26.0..-26.0 | -11.8 | 15.1 | 1358 | -48/-31/-17/-6/0/-4/-8/-19 | 0.59 | 0.29 | 5.0 |
| kittiwake | 8 | -26.0..-26.0 | -16.2 | 13.2 | 1730 | -60/-60/-52/-41/0/-8/-8/-20 | 1.29 | 0.36 | 11.2 |
| tern | 8 | -26.0..-26.0 | -14.9 | 11.6 | 3799 | -60/-60/-55/-48/-35/-17/-2/-11 | 0.52 | 0.24 | 4.0 |
| sheep | 10 | -27.0..-27.0 | -13.4 | 14.2 | 988 | -56/-42/-23/-6/0/-8/-15/-37 | 0.75 | 0.21 | 5.3 |
| cow | 5 | -28.0..-28.0 | -16.5 | 11.6 | 461 | -38/-6/-4/0/-9/-21/-33/-60 | 2.07 | 0.09 | 13.5 |
| cat_hiss | 4 | -27.0..-27.0 | -17.5 | 14.4 | 4491 | -50/-41/-33/-24/-14/-4/0/-3 | 0.69 | 0.04 | 6.4 |
| swan_hiss | 4 | -28.0..-28.0 | -18.4 | 13.7 | 2993 | -40/-30/-23/-14/-6/0/-1/-7 | 0.98 | 0.04 | 5.7 |
| quack | 6 | -27.0..-27.0 | -9.6 | 15.8 | 1501 | -55/-40/-16/-12/0/-3/-9/-22 | 0.34 | 0.73 | 2.5 |
| pigeon_coo | 6 | -29.0..-29.0 | -20.3 | 11.1 | 359 | -59/-48/-1/-2/-16/-46/-51/-60 | 1.47 | 0.20 | 4.1 |
| wing_clap | 5 | -28.0..-28.0 | -4.4 | 25.5 | 1975 | -29/-23/-13/-5/-2/0/-4/-11 | 0.62 | 0.21 | 1.5 |
| kingfisher_whistle | 5 | -28.0..-28.0 | -19.8 | 8.0 | 6168 | -60/-60/-60/-60/-57/-48/-22/0 | 0.41 | 0.67 | 1.9 |
| peregrine_scold | 5 | -27.0..-27.0 | -14.5 | 16.0 | 2619 | -60/-55/-47/-28/-6/0/-2/-16 | 1.28 | 0.09 | 6.6 |
| seal_snort | 4 | -28.0..-28.0 | -12.7 | 18.6 | 1517 | -27/-19/-10/-2/0/-1/-5/-17 | 1.09 | 0.07 | 4.8 |
| porpoise_puff | 5 | -28.0..-28.0 | -9.4 | 18.9 | 1902 | -33/-25/-15/-7/-1/0/-4/-15 | 0.51 | 0.15 | 1.6 |
| hedgehog_snuffle | 5 | -31.0..-31.0 | -14.9 | 18.5 | 2230 | -42/-25/-23/-15/-6/0/-5/-18 | 1.53 | 0.05 | 3.9 |
| horse_snort | 4 | -27.0..-27.0 | -12.4 | 16.6 | 1504 | -23/-14/-6/-1/0/-1/-4/-16 | 1.00 | 0.05 | 3.9 |
| owl_screech | 4 | -28.0..-28.0 | -17.4 | 14.1 | 3095 | -55/-47/-37/-28/-16/0/0/-10 | 1.32 | 0.07 | 9.0 |
| dog_bark | 5 | -26.0..-26.0 | -7.9 | 13.3 | 1199 | -53/-38/-19/-7/0/-3/-12/-24 | 0.15 | 0.61 | 2.4 |
| clatter | 5 | -28.0..-28.0 | -6.3 | 23.5 | 2267 | -37/-31/-23/-13/-4/0/-4/-12 | 0.93 | 0.14 | 2.4 |
| wave | 7 | -22.0..-22.0 | -6.9 | 21.9 | 370 | 0/-1/-1/-1/-5/-11/-15/-19 | 6.53 | 0.12 | 57.1 |
| swell_breath | 6 | -26.0..-26.0 | -12.6 | 15.3 | 267 | -3/-1/0/-2/-8/-17/-32/-60 | 5.32 | 0.06 | 4.4 |
| dinghy_knock | 8 | -26.0..-26.0 | -4.9 | 18.4 | 206 | -14/-2/-3/-18/-24/-44/-46/-50 | 0.42 | 0.58 | 2.7 |
| fender_rub | 8 | -27.0..-27.0 | -8.1 | 17.5 | 715 | -23/-18/-12/-1/-3/-14/-21/-27 | 0.76 | 0.18 | 3.4 |
| boards | 8 | -28.0..-28.0 | -6.4 | 22.0 | 245 | -6/-2/-1/-6/-16/-25/-36/-42 | 2.05 | 0.42 | 6.9 |
| gate_far | 5 | -28.0..-28.0 | -7.3 | 19.5 | 292 | -10/-7/-1/-3/-21/-21/-38/-42 | 0.57 | 0.66 | 2.4 |
| launch_far | 5 | -28.0..-28.0 | -10.0 | 21.0 | 153 | -13/0/-9/-17/-34/-48/-53/-60 | 7.78 | 0.10 | 5.7 |
| tractor_far | 5 | -28.0..-28.0 | -10.8 | 17.3 | 114 | -7/0/-15/-22/-38/-53/-59/-60 | 8.74 | 0.07 | 5.1 |
| wind_gust | 6 | -24.0..-24.0 | -12.0 | 15.7 | 498 | -10/-5/-1/0/-4/-12/-19/-24 | 3.41 | 0.07 | 39.9 |

Longest bake of one take: 57.1 ms (Node, this machine).

## How to add

- **An effect**: a function that returns a buffer (or two for stereo) from `(sr, r)` in the right file of
  `fx/defs/`, and a line in that file's table (`len`, `loud`, `takes`, `spread`); a line in `recipes.ts` with its
  group, note, length and caption, if it has one. `npx tsx tools/foley/measure.ts` and `render.ts <out> sound <name>`.
- **A bed**: its textures in `TEXTURES`, its layers and one-shots in `BED_DEFS`, a line in `recipes.ts` `LOOPS`, and
  where it is heard in `soundscape.ts` `bedsFor` (and `SCAPE_BEDS`).
- **A room**: a line in `ROOMS` (`fx/hall.ts`) and when it is the place in `roomOf` (`stage/place.ts`).
- **A state of the mix**: a line in `MIX`, its fact in `Facts` and its place in `stateOf` (`stage/states.ts`), a scene in
  `stage/scenes.ts`, and `tools/measure-stage.cjs states`.
