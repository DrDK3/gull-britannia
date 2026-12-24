# The music of Gull Britannia

Agent maestro, 22 December 2026. The owner: "The soundtrack is irritating and may put people off playing the game." The old score was one band of synthesiser voices playing a loop under the whole of every file. This one is written, short, and played on instruments modelled in code, and most of a file has no music at all.

## How much music, and when (D149)

- **The title**: the theme once (87 s), then two minutes' rest, then again.
- **A file**: its own tune once as it opens (40 to 60 s), then nothing but the harbour. Music comes back only as punctuation:
  - **trouble**: while the alert ladder is up, the file's trouble figure, eight bars round, in the file's key gone minor, coming in on a bar line (the tune, if still playing, finishes the bar it is in). Rung 1 is double bass and brushes; rung 2 adds the file's worried instrument (a clarinet, a flute, a celesta) and the vibraphone; rung 3 adds strings and timpani. The rung is read at each bar. Two seconds after the ladder comes down the figure ends at its bar line and a two-bar cadence (dominant to tonic) closes it.
  - **stings**: an order done, a delivery, an award, a file done, a file lost, in the file's key, on the next beat of whatever is playing (or at once). They go through the music's bus, so with the music turned off the effect recipe of the same name is heard instead (foley's).
- **A band in the scene** plays as long as it is there: File 2's parade (the garrison's march, round and round, louder near it, all but the bass drum stopping in a falter) and the bandstand's balalaikas (four rounds, each faster: 88, 108, 132, 160 a minute; their own clock; the file's music gives way as the gull nears; the caption "A balalaika band, getting faster"). The bandstand's band is not mixed as the score is (O-82): beside the stand it is the loudest thing in the park, `FOLK_DB` (13 dB) over the cue's own samples at the music's full volume through a soft knee on its own stream (`FOLK_KNEE`, `kneeCurve`: the plucked peaks stand 20 dB over the level, and the knee takes 5 dB off them for a fifth of a dB of loudness), and the world and the people step back 5 dB behind it (`bandDuck`, `fx/mix.ts`). At the default volumes: the band alone -24 LUFS beside the stand where it was -46, and 8 dB over the quay where it was 19 under; with every volume at full its peaks meet the limiter by about 2 dB. The players move by the same clock (`folkMoment`, `score.ts`; `bandPlay.ts`), so the strumming seen is the strumming heard at each tempo.
- **The end sheets**: the sting, then the review's ending once (22 s; compromised 20 s); after File 6, seven seconds of river and the epilogue (60 s).

`score.ts` `barSounds` is the rule in one function; `tests/gull/sound.test.ts` holds it.

## The palette (D148)

A small session band of 1967 and two bands of the garrison's, every instrument a model in `src/gull/app/sound/music/instruments.ts`. No samples, no outside audio, no new dependency.

| Model | Instruments | How |
| --- | --- | --- |
| Modal (struck bars and bells) | vibraphone (motor tremolo), celesta, glockenspiel, tubular bell, timpani | a sum of decaying partials at the instrument's own ratios, each by a phasor recurrence; the mallet's hardness sets which partials are struck |
| Plucked string (Karplus–Strong) | double bass pizzicato, harp, nylon guitar, balalaika, contrabass balalaika | a delay line with a fractional all-pass and a one-pole loss; the pluck's position and brightness from the touch; a body resonance |
| Wind | clarinet, flute, flugelhorn, cornet, euphonium, tuba, bayan | two band-limited wavetables (soft and loud spectra; the clarinet's odd harmonics) crossfaded by breath at a control rate of 1/16, breath noise through a band-pass, a slow vibrato that comes in late |
| Bowed string section | strings | five players a little apart in tune and time, each a band-limited saw through a moving body filter, bow noise |
| Noise | brushes (a sweep and a tap), snare, bass drum, tambourine | filtered noise with shaped envelopes; the snare's wires, the bass drum's pitch drop |
| Pure tone | the bleep (the garrison's radio) | a sine with a click-free gate |

Every note starts and ends at exactly zero, louder is brighter as well as louder, and the same note with the same seed is the same sample for sample. A bar is mixed to stereo in a Web Worker from a note cache (6 MB, least recently used), then played as one buffer on its bar line; humanising is seeded (±6 ms, ±6 per cent of touch).

## The two motifs

Every tune is made of these, so the game sounds like one score.

- **Section G's**: 1 5 6 2 · 1, three quick notes and a lean on the second that falls home. In B-flat: `Bb4:e F4:e G4:e C5:q. Bb4:h`.
- **The garrison's**: 1 5 4 ♭6 5, mock-solemn and fond. In D minor: `D4:h A4:q. G4:e Bb4:h A4:h`. File 2's band has it in the major; File 4's low clarinet and File 6's cellos have it as written.

## The cues

| Cue | Key | Tempo | Bars | Instruments | Form |
| --- | --- | ---: | --- | --- | --- |
| Title: the theme (`title`) | Bb major | 100 | 36 (87 s) | flugel, clarinet, celesta, bass, vibes, strings, brush, tap, bleep | intro 2, A 8 (flugelhorn), A′ 8, B 8 (clarinet, strings), A″ 8 (flugelhorn and celesta), tag 2 (the bleep has the last word) |
| File 1: morning on the quay (`m1`) | F major | 104 | 20 (47 s) | clarinet, vibes, guitar, bass, strings, brush, tap | intro 2 (guitar), A 8 (clarinet), A′ 8 (strings join), tag 2 (vibraphone) |
| File 2: the garrison’s band on parade (`m2`) | G major | 112 | 16 (34 s), round | cornet, euph, tuba, snare, bassdrum | a march of 16 bars, round and round while the band stands in the scene: the garrison’s motif in the major, on cornets |
| File 3: noon on the mud (`m3`) | D minor | 72 | 16 (54 s) | flute, vibes, strings, harp, bass, bleep | A 8 (flute over vibraphone and strings), A′ 6 (harp), tag 2 (the bleeps) |
| File 4: a submarine at night (`m4`) | C minor | 76 | 16 (51 s) | clarinet, celesta, bass, strings, timp | two bars of sonar, A 6 (low clarinet: the garrison’s motif), A′ 5 (an octave up), four bars of night |
| File 5: dawn in the mist (`m5`) | Eb major | 80 | 16 (49 s) | flugel, celesta, harp, strings, bass | two bars of harp and celesta, A 6 (flugelhorn over strings), A′ 8 (the mist lifts: A-flat minor), the motif to end |
| File 6: the gale and the last ferry (`m6`) | D minor | 108 | 24 (54 s) | flugel, bass, strings, brush, tap, timp | A 8 (flugelhorn over a driving bass), A′ 8, B 8 (the garrison’s motif in the cellos, Section G’s answers) |
| File 7: the Range, and a ship’s band (`m7`) | Ab major | 116 | 20 (41 s) | clarinet, flute, glock, bass, guitar, vibes, brush, tap | A 8 (clarinet: a hornpipe’s bounce), A′ 8 (the flute joins in unison, a little late), tag 4 (the band loses its place and finds it) |
| File 8: an afternoon in the archive (`m8`) | G minor | 84 | 16 (47 s) | clarinet, celesta, guitar, bass, strings, bell | the clock, two bars of guitar, A 6 (low clarinet, the celesta answering), B 8 (strings under), the clock again |
| Free flight (`free`) | Bb major | 92 | 16 (42 s) | vibes, guitar, bass, brush, tap, bleep | A 8 (vibraphone over guitar, walking bass), A′ 8 (the motif turned, a wink from next door) |
| The review: an order well done (`results`) | F major | 92 | 8 (22 s) | flugel, vibes, bass, strings, brush, tap | the motif twice, a rise and a cadence; once, and stop |
| The review: compromised (`results_lost`) | D minor | 76 | 6 (20 s) | clarinet, vibes, bass, timp | the garrison’s motif on a low clarinet, and a shrug home; once, and stop |
| Epilogue (`epilogue`) | Bb major | 66 | 16 (60 s) | flugel, strings, bass, harp, celesta | a chorale: A 8 (flugelhorn over strings), A′ 8 (harp, a borrowed minor chord), the celesta’s motif last |
| The bandstand: a balalaika band, getting faster (`folk`) | D minor | 88 | 36 (77 s), round | bala, balabass, tamb, bayan | eight bars four times round, faster each time (88, 108, 132, 160), a last chord, three bars to get their breath |
| Trouble, in F major (`tension:m1`) | F minor | 104 | 8 (18 s), round | bass, brush, tap, clarinet, vibes, strings, timp | eight bars round: bass and brushes; the worried lead; strings and timpani |

Each file's trouble figure is the one in `tension()` (written in D minor and moved to the file's key: a bass ostinato, brushes, the worrier's falling figure, strings on the top rung); its cadence is `cadence()`; the stings are `STING_C` (objective two bars, delivery one, award two with glockenspiel, file done two with the strings, file lost two in the minor).

## The rules the score is held to

`tests/gull/music.test.ts`:

- the lead between C4 and C6 (a sting may dip to B-flat 3), the bass between E1 and G3, nothing sustained with its fundamental above 2 kHz;
- every tune note on a strong beat (1 and 3) is a chord tone, or steps to one;
- no tune note held a beat and a quarter a semitone from a note held under it;
- a calm cue under 2.5 tune notes a second (they are 0.5 to 1.7), and no bar of the tune twice running;
- each rung of trouble adds notes and takes none away, and is no quieter than the one below;
- calm cues between 10 and 20 LU under a typical effect (−25 dB through the engine at 0 dB), at the score's trim through the music's bus;
- above 500 Hz the spectrum falls by more than 3 dB an octave, and the 2 to 5 kHz band holds under a fifth of the energy;
- every instrument plays the pitch asked for (within 12 cents by autocorrelation; the bell 60, its hum leads), starts and ends at zero without a click, is louder with a firmer touch, and is the same every time.

## Measured

`npx tsx tools/music/measure.ts` (`MD=1` for this table). "Own" is the cue's samples with a short room (`room.ts`, wet −14 dB); "at default" is as heard at the default settings (master 0.8, music 0.6, the score's trim −7 dB, the bus's 0.5 and the master chain), before foley's hall. Slope is dB an octave from 500 Hz to 8 kHz. First repeat is the time before any bar of all the parts is played again.

| Cue | Rung | Length (s) | LUFS (own) | LUFS at default | True peak (dBTP) | Crest (dB) | Slope >500 Hz (dB/oct) | 2–5 kHz share | Tune notes/s | Notes/s | Compass | First repeat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| title | 0 | 87.3 | -22.0 | -48.9 | -7.1 | 17.6 | -6.0 | 1.0 % | 0.87 | 7.8 | A1–G6 | 24.0 s |
| m1 | 0 | 46.8 | -23.5 | -50.4 | -8.6 | 17.8 | -6.1 | 2.1 % | 1.28 | 7.9 | A1–G5 | never |
| m2 | 0 | 68.6 | -21.9 | -48.8 | -9.5 | 13.3 | -7.7 | 0.8 % | 1.43 | 7.5 | G1–G5 | 17.1 s |
| m3 | 0 | 54.3 | -23.5 | -50.4 | -8.3 | 17.7 | -10.1 | 0.8 % | 0.63 | 3.9 | A1–E6 | never |
| m4 | 0 | 51.2 | -23.5 | -50.4 | -7.8 | 18.1 | -9.7 | 1.5 % | 0.49 | 2.0 | G1–Ab5 | never |
| m5 | 0 | 48.9 | -23.5 | -50.4 | -10.7 | 15.7 | -9.9 | 1.5 % | 0.70 | 4.6 | G1–Eb6 | never |
| m6 | 0 | 53.8 | -23.0 | -49.9 | -9.2 | 16.3 | -5.9 | 1.0 % | 1.15 | 8.3 | Bb1–Bb5 | never |
| m7 | 0 | 41.4 | -23.5 | -50.4 | -9.3 | 17.2 | -5.9 | 2.5 % | 1.69 | 8.6 | Ab1–Bb5 | never |
| m8 | 0 | 46.6 | -23.5 | -50.4 | -9.4 | 17.4 | -10.1 | 2.0 % | 0.82 | 4.6 | G1–Bb5 | never |
| free | 0 | 42.3 | -23.5 | -50.4 | -6.2 | 20.0 | -5.7 | 1.3 % | 1.04 | 7.2 | Bb1–C6 | never |
| results | 0 | 22.2 | -22.6 | -49.5 | -7.4 | 18.0 | -6.8 | 0.8 % | 1.03 | 6.8 | A1–A5 | never |
| results_lost | 0 | 20.4 | -23.5 | -50.4 | -7.3 | 19.0 | -10.9 | 1.0 % | 0.59 | 1.9 | D2–D5 | never |
| epilogue | 0 | 59.8 | -22.5 | -49.4 | -10.0 | 15.1 | -9.5 | 1.2 % | 0.53 | 2.8 | G1–C6 | never |
| folk | 0 | 77.1 | -22.0 | -48.9 | -5.4 | 20.2 | -6.9 | 7.7 % | 9.54 | 13.0 | A1–A5 | never |
| tension:m1 | 1 | 36.9 | -28.9 | -55.8 | -14.1 | 18.3 | -5.1 | 0.5 % | 0.00 | 4.1 | C2–Ab2 | 9.2 s |
| tension:m1 | 2 | 36.9 | -28.1 | -55.0 | -12.4 | 18.3 | -5.7 | 1.0 % | 0.70 | 5.4 | C2–G5 | 18.5 s |
| tension:m1 | 3 | 36.9 | -26.5 | -53.4 | -12.0 | 17.0 | -6.0 | 1.1 % | 0.70 | 6.8 | C2–G5 | 18.5 s |
| cadence:m1 | 0 | 5.1 | -26.0 | -52.9 | -8.5 | 22.1 | -9.9 | 3.7 % | 0.39 | 2.2 | C2–G5 | never |
| sting:objective:m1 | 0 | 4.6 | -22.5 | -49.4 | -8.4 | 23.0 | -13.5 | 0.1 % | 1.52 | 1.7 | F2–G5 | never |
| sting:deliver:m1 | 0 | 2.3 | -22.0 | -48.9 | -7.0 | 22.2 | -14.9 | 0.1 % | 1.73 | 2.2 | F2–F5 | never |
| sting:medal:m1 | 0 | 4.6 | -22.5 | -49.4 | -13.1 | 13.5 | -9.6 | 2.1 % | 1.08 | 3.0 | F2–A6 | never |
| sting:complete:m1 | 0 | 4.6 | -22.5 | -49.4 | -8.2 | 18.5 | -10.5 | 1.7 % | 1.08 | 6.7 | G2–G6 | never |
| sting:lost:m1 | 0 | 4.6 | -22.4 | -49.3 | -7.1 | 18.8 | -10.8 | 2.8 % | 1.08 | 3.7 | C3–F5 | never |

In the browser (`tools/measure-sound.cjs`, four bars of each through the music's bus at full volume): music RMS −36.7 to −43.3 dBFS against −24.3 for the delivery and −26.0 for the objective; the loudest music peak −19.6 dBFS; worst-case mix −4.1 dBFS. The old score sat at about −35.5 RMS by the same measure.

Cost: the whole score renders at 1 to 2 per cent of real time in Node. In the browser the longest bar in the worker was 93 ms (the first, with a cold cache; 11 to 31 ms warm), against at least 1.2 s of lead; the longest piece of work on the main thread is the copy of a bar into its buffer, 1.1 ms. Memory: the worker's note cache (6 MB) plus the bars scheduled and ringing plus the three in-play stings kept ready; at most 21.6 MB at once on the sound board while a burst of every sound was played (the budget is 24 MB). Nothing is computed before a gesture unlocks the sound, so nothing on the loading screen or before the title.

**For foley's hall**: the Node renders use their own short room at −14 dB wet. The music should go to the hall at about **−14 dB** against its dry level (a small room, not a hall: the band is in the same room as the listener; the bands in the scene can have more, −10 dB, being out of doors).

As heard (`tools/measure-sound.cjs`, the rows of kind `heard`: through the effects' trim and compressor, the master and the limiter at the default volumes; O-82): a jet passing the Embankment, the four seconds about its nearest, -14.1 LUFS, three -13.4, five -13.7 (peaks -4.3 to -4.6 dBFS; O-95); a helicopter's wash, for scale, -19.5; the band beside the bandstand -21.1 by this meter (peak -9.1 dBFS), and -15.2 with every volume at full (peak -4.2). The worst-case mix peaks at -3.3 dBFS.

## Listening

    tools/music/audition.sh <outdir>

writes one WAV and MP3 a cue (calm, and every file's trouble at rungs 1 to 3), the cadence and the five stings in File 1's key, and `reel.wav`/`.mp3`, a reel of 142 s: the title's first sixteen bars, File 1's first twelve, trouble rising through rung 1, 2 and 3 and down again, the cadence, an order done, a file done and the review. Every file is at the game's balance at the default settings raised by 27 dB alike (`LISTEN_DB`), so about −20 LUFS. It takes about a minute and a quarter. One cue: `npx tsx tools/music/render.ts <outdir> m4 tension:m4 --rung 3`.

## The first sixteen bars

Chords, and the tune's notes with their lengths in beats as played (a note marked short is shorter). `npx tsx tools/music/print.ts 16`.

#### Title: the theme (`title`): Bb major, 100 a minute, 4/4

```
 1 | Bb6            | rest
 2 | Cm7 F7         | rest
 3 | Bb6            | Bb4:0.47 F4:0.47 G4:0.47 C5:1.41
 4 | Gm7            | Bb4:2.82
 5 | F6/C           | C5:0.47 G4:0.47 A4:0.47 D5:1.41
 6 | F7             | C5:0.94 A4:0.94 F4:0.94
 7 | Bb6            | Bb4:0.47 F4:0.47 G4:0.47 C5:0.47 D5:0.47 Eb5:0.47
 8 | Eb             | G5:2.82 F5:0.94
 9 | Cm7 F7         | Eb5:0.94 D5:0.94 C5:0.94 A4:0.94
10 | Bb             | Bb4:1.88
11 | Bb6            | Bb4:0.47 F4:0.47 G4:0.47 C5:1.41
12 | Gm7            | Bb4:2.82
13 | F6/C           | C5:0.47 G4:0.47 A4:0.47 D5:1.41
14 | F7             | C5:0.94 A4:0.94 F4:0.94
15 | Bb7            | Bb4:0.47 F4:0.47 G4:0.47 Ab4:1.41
16 | Eb             | G4:1.88 G4:0.47 Bb4:0.47 Eb5:0.47
```

#### File 1: morning on the quay (`m1`): F major, 104 a minute, 4/4

```
 1 | F              | rest
 2 | Dm7            | rest
 3 | F6             | F4:0.47 C4:0.47 D4:0.47 G4:1.41
 4 | Dm7            | F4:0.94 A4:0.47 C5:0.47 D5:0.94 C5:0.94
 5 | Gm7            | Bb4:1.41 A4:0.47 G4:0.94 D4:0.94
 6 | C7             | E4:0.94 G4:0.94 Bb4:1.88
 7 | F              | A4:1.41 G4:0.47 F4:0.47 C4:0.47 D4:0.47 F4:0.47
 8 | Bb             | D5:2.82 C5:0.94
 9 | Gm7 C7         | Bb4:0.94 A4:0.47 G4:0.47 E4:0.94 C5:0.94
10 | F              | F4:1.88
11 | F6             | F4:0.47 C4:0.47 D4:0.47 G4:1.41
12 | Dm7            | F4:0.94 A4:0.47 C5:0.47 D5:0.94 C5:0.94
13 | Gm7            | Bb4:1.41 A4:0.47 G4:0.94 Bb4:0.94
14 | A7             | C#5:1.41 A4:0.47 E4:1.88
15 | Dm             | F4:1.41 E4:0.47 D4:0.47 F4:0.47 A4:0.47 D5:0.47
16 | Bb             | F5:2.82 D5:0.94
```

#### File 2: the garrison’s band on parade (`m2`): G major, 112 a minute, 4/4

```
 1 | G              | G4:0.94 D5:1.41 C5:0.47 E5:0.94
 2 | D              | D5:2.82
 3 | C              | E5:1.41 D5:0.47 C5:0.94 G4:0.94
 4 | D7             | A4:1.88 F#4:0.94
 5 | G              | B4:1.41 C5:0.47 D5:0.94 G5:0.94
 6 | Em             | G5:1.41 F#5:0.47 E5:0.94 B4:0.94
 7 | Am7 D7         | C5:0.94 E5:0.94 D5:0.94 F#5:0.94
 8 | G              | G5:1.88 G4:1.88
 9 | G              | G4:0.94 D5:1.41 C5:0.47 E5:0.94
10 | D              | D5:2.82
11 | C              | E5:1.41 F#5:0.47 G5:0.94 E5:0.94
12 | A7             | C#5:1.88 A4:0.94
13 | G/D            | D5:0.94 B4:0.94 G4:0.94 B4:0.94
14 | C              | C5:0.94 E5:0.94 G5:1.88
15 | D7             | F#5:1.41 E5:0.47 D5:0.94 C5:0.94
16 | G              | B4:0.94 G4:0.94
```

#### File 3: noon on the mud (`m3`): D minor, 72 a minute, 4/4

```
 1 | Dm             | D5:0.94 A4:0.47 Bb4:0.47 E5:0.94
 2 | Bbmaj7         | D5:3.76
 3 | Gm7            | Bb4:0.94 A4:0.47 G4:0.47 F4:0.94
 4 | A7sus4 A7      | E4:2.82
 5 | Dm             | D5:0.94 A4:0.47 Bb4:0.47 G5:0.94
 6 | Bbmaj7         | F5:1.88 D5:1.88
 7 | Gm7 A7         | C5:0.94 Bb4:0.94 A4:0.94 C#5:0.94
 8 | Dm             | D5:3.76
 9 | Bbmaj7         | F5:0.94 E5:0.47 D5:0.47 C5:0.94
10 | Am7            | C5:2.82
11 | Gm7            | Bb4:0.94 D5:0.94 G5:0.94
12 | Eb             | G5:1.88 F5:1.88
13 | A7             | E5:1.88 C#5:1.88
14 | Dm             | D5:3.76
15 | Dm             | rest
16 | Dm             | rest
```

#### File 4: a submarine at night (`m4`): C minor, 76 a minute, 4/4

```
 1 | Cm             | rest
 2 | Cm             | rest
 3 | Cm             | C4:1.88 G4:1.41 F4:0.47
 4 | Ab G7          | Ab4:1.88 G4:1.88
 5 | Cm             | Eb4:0.94 D4:0.94 C4:0.94
 6 | Db             | F4:2.82 Ab4:0.94
 7 | G7             | G4:1.88 D4:1.88
 8 | Cm             | C4:3.76
 9 | Cm             | C5:1.88 G5:1.41 F5:0.47
10 | Ab G7          | Ab5:1.88 G5:1.88
11 | Fm             | Ab4:0.94 C5:0.94 F5:0.94
12 | Dm7b5 G7       | F5:1.88 D5:0.94 B4:0.94
13 | Cm             | C5:2.82
14 | Ab             | rest
15 | G7sus4 G7      | rest
16 | Cm             | rest
```

#### File 5: dawn in the mist (`m5`): Eb major, 80 a minute, 4/4

```
 1 | Eb             | rest
 2 | Ab/Eb          | rest
 3 | Eb6            | Eb5:0.47 Bb4:0.47 C5:0.47 F5:1.41
 4 | Cm7            | Eb5:3.76
 5 | Abmaj7         | C5:0.94 Eb5:0.94 G5:0.94
 6 | Bb7sus4 Bb7    | F5:2.82 Eb5:0.47 D5:0.47
 7 | Gm7            | D5:1.88 Bb4:1.88
 8 | Cm7            | C5:3.76
 9 | Fm7            | Ab4:0.94 C5:0.94 Eb5:0.94
10 | Bb7            | D5:2.82 F4:0.94
11 | Eb/G           | G4:1.41 Bb4:0.47 Eb5:0.94 G5:0.94
12 | Ab             | Ab5:1.88 Eb5:0.94 F5:0.94
13 | Abm6           | Eb5:1.88 B4:1.88
14 | Eb/Bb          | Bb4:2.82
15 | Bb9            | Eb5:0.47 Bb4:0.47 C5:0.47 F5:1.41
16 | Eb             | Eb5:3.76
```

#### File 6: the gale and the last ferry (`m6`): D minor, 108 a minute, 4/4

```
 1 | Dm6            | D5:0.47 A4:0.47 B4:0.47 E5:1.41
 2 | Bb             | D5:1.88
 3 | Gm6            | G4:0.47 D4:0.47 E4:0.47 A4:1.41
 4 | A7             | A4:1.41 C#5:0.47 E5:1.88
 5 | Dm             | F5:1.41 E5:0.47 D5:0.94 A4:0.94
 6 | Bb             | Bb4:0.94 D5:0.94 F5:0.94 Bb5:0.94
 7 | Gm6 A7         | G5:0.94 E5:0.94 E5:0.94 C#5:0.94
 8 | Dm             | D5:1.88
 9 | Dm6            | D5:0.47 A4:0.47 B4:0.47 E5:1.41
10 | Bb             | D5:1.88
11 | Gm6            | G4:0.47 D4:0.47 E4:0.47 A4:1.41
12 | A7             | A4:1.41 C#5:0.47 E5:1.88
13 | F              | A5:1.41 G5:0.47 F5:0.94 C5:0.94
14 | C/E            | E5:1.41 D5:0.47 C5:0.94 G4:0.94
15 | Bb A7          | F5:1.88 E5:1.88
16 | Dm             | D5:0.94
```

#### File 7: the Range, and a ship’s band (`m7`): Ab major, 116 a minute, 4/4

```
 1 | Ab6            | Ab4:0.47 Eb4:0.47 F4:0.47 Bb4:1.41
 2 | Ab             | Ab4:0.7 C5:0.23 Eb5:0.7 C5:0.23 Ab4:0.94
 3 | Db6            | C#5:0.47 Ab4:0.47 Bb4:0.47 Eb5:1.41
 4 | Eb7            | C#5:0.7 Bb4:0.23 G4:0.7 Eb4:0.23 Bb4:0.94
 5 | Ab             | C5:0.7 Eb5:0.23 Ab5:0.7 Eb5:0.23 C5:0.7 Ab4:0.23 Eb4:0.94
 6 | Fm             | F5:0.7 C5:0.23 Ab4:0.7 F4:0.23 C5:1.88
 7 | Bbm7 Eb7       | C#5:0.94 Bb4:0.94 G4:0.94 Bb4:0.94
 8 | Ab             | Ab4:1.88
 9 | Ab6            | Ab4:0.47 Eb4:0.47 F4:0.47 Bb4:1.41
10 | Ab             | Ab4:0.7 C5:0.23 Eb5:0.7 C5:0.23 Ab4:0.94
11 | Db6            | C#5:0.47 Ab4:0.47 Bb4:0.47 Eb5:1.41
12 | Eb7            | C#5:0.7 Bb4:0.23 G4:0.7 Eb4:0.23 Bb4:0.94
13 | Ab7            | C5:0.7 Eb5:0.23 F#5:0.7 Eb5:0.23 C5:0.94 Ab4:0.94
14 | Db             | F5:1.41 Eb5:0.47 C#5:1.88
15 | Ab/Eb Eb7      | C5:0.94 Ab4:0.94 Bb4:0.7 G4:0.23 Eb4:0.94
16 | Ab             | Ab4:0.94
```

#### File 8: an afternoon in the archive (`m8`): G minor, 84 a minute, 4/4

```
 1 | Gm             | rest
 2 | Gm             | rest
 3 | Gm6            | G4:0.47 D4:0.47 E4:0.47 A4:1.41
 4 | D7             | A4:0.94 F#4:0.94 D4:1.88
 5 | Gm             | Bb4:0.47 F4:0.47 G4:0.47 C5:1.41
 6 | Cm             | Eb5:1.41 D5:0.47 C5:1.88
 7 | Am7b5 D7       | C5:0.94 Eb5:0.94 D5:0.94 F#4:0.94
 8 | Gm             | G4:3.76
 9 | Eb             | G4:0.94 Bb4:0.94 Eb5:0.94
10 | Cm             | D5:1.88 C5:1.88
11 | F7             | A4:1.41 C5:0.47 Eb5:1.88
12 | Bb             | D5:3.76
13 | Eb6            | Eb5:0.47 Bb4:0.47 C5:0.47 F5:1.41
14 | Cm D7          | Eb5:1.88 D5:0.94 C5:0.94
15 | Gm/D D7        | Bb4:1.88 A4:1.88
16 | Gm             | G4:3.76
```

#### Free flight (`free`): Bb major, 92 a minute, 4/4

```
 1 | Bb6            | Bb4:0.47 F4:0.47 G4:0.47 C5:1.41
 2 | Ebmaj7         | Bb4:2.82
 3 | Dm6            | D5:0.47 A4:0.47 B4:0.47 E5:1.41
 4 | Gm7            | D5:2.82
 5 | Cm7            | Eb5:1.41 D5:0.47 C5:0.94 G4:0.94
 6 | F7             | A4:0.94 C5:0.94 Eb5:0.94 D5:0.94
 7 | Bbmaj7         | D5:2.82 C5:0.47 Bb4:0.47
 8 | C7             | Bb4:1.41 G4:0.47 E4:1.88
 9 | Cm6            | C5:0.47 G4:0.47 A4:0.47 D5:1.41
10 | F7             | C5:2.82
11 | Dm7            | F5:0.94 E5:0.47 D5:0.47 C5:0.94
12 | G7             | B4:2.82 D5:0.94
13 | Cm7            | Eb5:0.94 D5:0.94 C5:0.94 Bb4:0.94
14 | F7             | A4:1.88 C5:1.88
15 | Bb6            | D5:2.82 C5:0.94
16 | Bb             | Bb4:3.76
```

#### The review: an order well done (`results`): F major, 92 a minute, 4/4

```
 1 | F6             | F4:0.47 C4:0.47 D4:0.47 G4:1.41
 2 | Dm7            | F4:1.88 A4:1.88
 3 | Bb6            | Bb4:0.47 F4:0.47 G4:0.47 C5:1.41
 4 | Gm7 C7         | Bb4:1.88 G4:0.94 E4:0.94
 5 | Am7            | C5:1.41 E5:0.47 A5:1.88
 6 | Dm7            | F5:2.82 E5:0.47 D5:0.47
 7 | Bb/C C7        | C5:1.88 Bb4:1.41 G4:0.47
 8 | F69            | F4:3.76
```

#### The review: compromised (`results_lost`): D minor, 76 a minute, 4/4

```
 1 | Dm             | D5:1.88 A4:1.41 G4:0.47
 2 | Gm A7          | Bb4:1.88 A4:1.88
 3 | Dm             | F4:0.94 E4:0.94 D4:0.94
 4 | Gm6            | E4:2.82
 5 | A7             | C#4:1.88 E4:1.88
 6 | Dm             | D4:3.76
```

#### Epilogue (`epilogue`): Bb major, 66 a minute, 4/4

```
 1 | Bb6            | Bb4:1.41 F4:0.47 G4:1.88
 2 | Cm7            | C5:2.82 Bb4:0.94
 3 | F7             | A4:2.82 F4:0.94
 4 | Bb             | Bb4:3.76
 5 | Gm             | D5:1.41 C5:0.47 Bb4:1.88
 6 | Eb             | G5:2.82 F5:0.94
 7 | Cm7            | Eb5:0.94 D5:0.94 C5:0.94 Bb4:0.94
 8 | F7             | A4:3.76
 9 | Bb6            | Bb4:1.41 F4:0.47 G4:1.88
10 | Cm7            | C5:2.82 D5:0.94
11 | Eb6            | Eb5:1.88 G5:1.88
12 | Ebm6           | F5:1.88 Eb5:1.88
13 | Bb/D           | D5:2.82 C5:0.94
14 | Cm7 F7         | Bb4:1.88 A4:1.88
15 | Bb             | Bb4:3.76
16 | Bb             | rest
```

#### The bandstand: a balalaika band, getting faster (`folk`): D minor, 88 a minute, 4/4

```
 1 | Dm             | D5:0.47 D5:0.47 F5:0.47 E5:0.47 D5:0.47 C#5:0.47 D5:0.47 A4:0.47
 2 | Dm             | A4:0.47 Bb4:0.47 A4:0.47 G4:0.47 A4:0.22 A4:0.22 A4:0.22 D5:0.22 D5:0.22 D5:0.22
 3 | Gm             | G5:0.47 G5:0.47 F5:0.47 E5:0.47 D5:0.22 D5:0.22 D5:0.22 Bb4:0.22 Bb4:0.22 Bb4:0.22
 4 | Dm             | D5:0.47 C#5:0.47 D5:0.47 E5:0.47 A4:0.22 A4:0.22 A4:0.22 A4:0.22 A4:0.22 A4:0.22 A4:0.22
 5 | A7             | E5:0.47 E5:0.47 G5:0.47 F5:0.47 E5:0.47 D5:0.47 C#5:0.47 E5:0.47
 6 | A7             | A5:0.22 A5:0.22 A5:0.22 A5:0.22 A5:0.22 G5:0.47 E5:0.47 F5:0.47 E5:0.22 E5:0.22 E5:0.22
 7 | Dm             | D5:0.47 F5:0.47 A5:0.47 F5:0.47 D5:0.47 C#5:0.47 D5:0.47 E5:0.47
 8 | Dm             | D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22
 9 | Dm             | D5:0.47 D5:0.47 F5:0.47 E5:0.47 D5:0.47 C#5:0.47 D5:0.47 A4:0.47
10 | Dm             | A4:0.47 Bb4:0.47 A4:0.47 G4:0.47 A4:0.22 A4:0.22 A4:0.22 D5:0.22 D5:0.22 D5:0.22
11 | Gm             | G5:0.47 G5:0.47 F5:0.47 E5:0.47 D5:0.22 D5:0.22 D5:0.22 Bb4:0.22 Bb4:0.22 Bb4:0.22
12 | Dm             | D5:0.47 C#5:0.47 D5:0.47 E5:0.47 A4:0.22 A4:0.22 A4:0.22 A4:0.22 A4:0.22 A4:0.22 A4:0.22
13 | A7             | E5:0.47 E5:0.47 G5:0.47 F5:0.47 E5:0.47 D5:0.47 C#5:0.47 E5:0.47
14 | A7             | A5:0.22 A5:0.22 A5:0.22 A5:0.22 A5:0.22 G5:0.47 E5:0.47 F5:0.47 E5:0.22 E5:0.22 E5:0.22
15 | Dm             | D5:0.47 F5:0.47 A5:0.47 F5:0.47 D5:0.47 C#5:0.47 D5:0.47 E5:0.47
16 | Dm             | D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22 D5:0.22
```

#### Trouble, in F major (`tension:m1`): F minor, 104 a minute, 4/4

```
 1 | Dm             | rest
 2 | Bb/C           | F5:0.47 C5:0.47 C#5:1.41
 3 | Bb             | rest
 4 | A7             | E5:0.47 C5:0.47 C#5:1.88
 5 | Dm             | C5:3.76
 6 | Bb/C           | F5:0.47 C5:0.47 C#5:1.41
 7 | Bb             | rest
 8 | A7             | G5:0.47 E5:0.47 G5:1.88
```

## Next

- Nobody here has heard any of it. The first thing to do is to listen to the reel and to `m1`, `m4` and `tension-m1-rung3`: the balance between instruments, the winds' tone and the room were set by measurement only.
- The levels follow the brief's rule (10 LU under a typical effect). If the music is too shy in play, raise `SCORE_TRIM_DB` in `music/player.ts` (one number), not the default volume (D150).
- File 2's band and the balalaikas are not yet placed in space (they are panned, not positioned); foley's hall could carry them.
- More variants: each file has one tune; a second, heard on a second sitting, would keep the files from sounding the same each time.
- The film (O-77) was cut to the old score (`tools/promo/README.md`).
