# The music of Gull Britannia

Agent maestro, 22 December 2026. The owner: "The soundtrack is irritating and may put people off playing the game." The old score was one band of synthesiser voices playing a loop under the whole of every file. This one is written, short, and played by a small band, and most of a file has no music at all.

Agent score67, 27 December 2026 (O-119: "Capture the spirit of the late 60's without copying existing copyrighted soundtracks. Develop appropriate music for all aspects of the game. Avoid repetitive or obviously artificial sound loops."): a beat group, organs and brass of the year; music for the parts of the game that had none; and nothing heard the same twice running. Whose everything is: `ledger.md`.

## How much music, and when (D149)

- **The title**: the theme once (87 s), then two minutes' rest, then again in another take. From File 4 done it is `title2`, the same theme with a beat group and a strain of its own.
- **A file**: its own tune once as it opens (40 to 60 s), then nothing but the harbour. Music comes back only as punctuation:
  - **trouble**: while the alert ladder is up, the file's trouble figure, in the file's key gone minor, coming in on a bar line (the tune, if still playing, finishes the bar it is in). It is twelve choruses of eight bars on three sets of chords, four to five minutes, and comes in at another chorus each time (`TROUBLE`, `MusicPlayer.chorus`). Rung 1 is the bass and bongos with a foot on the hi-hat; rung 2 adds the file's worried instrument, an electric piano and a chopped guitar; rung 3 adds the ride and the stick across the rim, strings, trombones and timpani. The rung is read at each bar. Two seconds after the ladder comes down the figure ends at its bar line and a two-bar cadence (dominant to tonic) closes it.
  - **stings**: an order done, a delivery, an award, a file done, a file lost, in the file's key, on the next beat of whatever is playing (or at once). They go through the music's bus, so with the music turned off the effect recipe of the same name is heard instead (foley's).
  - **a turn** (`turn_m4` and so on, 15 to 23 s): once a file, in the first quiet moment within 40 s of the order that turns it (`TURNS`, `scoreWatch.ts`). File 2 has none: its band is on the lawn.
- **Free flight's places** (`place_*`, 30 to 49 s): the old town, Kingswear, the College, the castle, Old Mill Creek and the fields, the Range, the yards. Heard when the gull has been there four seconds; the same place not again for ten minutes, no two within two and a half; after dark, slower, on brushes, in softer hands (`evening`).
- **The least rest** before a turn or a place is 90 s without any of the score's music (`ENTRY_REST_S`), and neither is ever played with a lesson or its prompt, an aircraft's or a gun's warning, a turn still to be said, or the ladder up; if one of those comes, the entry finishes its bar and stops (`giveWay`). Trouble and stings are answers to the player and wait for nothing.
- **A wireless** (`setWireless`): four of them (`WIRELESSES`: the deckchairs in the Gardens when the band is not playing, the back room of the Dolphin, the guarded post at Kingswear, a boat's cabin), heard within 34 m through a small loudspeaker (340 to 3,100 Hz), on one programme of three whole numbers, each in another take the next time round. Each has its caption (`RADIO_CAPTIONS`).
- **Paper**: an order of the day, a badge, a page of the field book (once in five minutes at most), a keepsake, and a grade given, which has one more of the band in it for each of the eleven (`promotion`).
- **Silent, on purpose**: the briefing sheet (the file's own tune begins seconds after it, and would be the second piece running); File 2's turn; the menus over the title (the theme goes on under them, or its rest does).
- **A band in the scene** plays as long as it is there: File 2's parade (the garrison's march and its trio, round and round, a piccolo every other time, louder near it, all but the bass drum stopping in a falter) and the bandstand's balalaikas (three dances in turn, each four rounds, each round faster: 88, 108, 132, 160 a minute; their own clock; the file's music gives way as the gull nears; the caption "A balalaika band, getting faster"). The bandstand's band is not mixed as the score is (O-82): beside the stand it is the loudest thing in the park, `FOLK_DB` (13 dB) over the cue's own samples at the music's full volume through a soft knee on its own stream (`FOLK_KNEE`, `kneeCurve`: the plucked peaks stand 20 dB over the level, and the knee takes 5 dB off them for a fifth of a dB of loudness), and the world and the people step back 5 dB behind it (`bandDuck`, `fx/mix.ts`). At the default volumes: the band alone -24 LUFS beside the stand where it was -46, and 8 dB over the quay where it was 19 under; with every volume at full its peaks meet the limiter by about 2 dB. The players move by the same clock (`folkMoment`, `score.ts`; `bandPlay.ts`), so the strumming seen is the strumming heard at each tempo.
- **The end sheets**: the sting, then the review's ending once (22 s; compromised 20 s; File 9 brought home and a gull carried off by the train have their own, 21 s each); after File 6, seven seconds of river, the epilogue (60 s), eight seconds, and the credits (150 s). The credits play when they are opened from the title too, and the theme comes back half a minute after they are shut.
- **Nothing the same twice running**: a cue heard again in one sitting is another take of it, three before the first comes back (`retake`: the tune in another instrument's hands, everybody's timing their own).

`score.ts` `barSounds` is the rule in one function; `tests/gull/sound.test.ts` holds it.

## The palette (D148)

A small session band of 1967, a beat group, and two bands of the garrison's. The rule for a recording: a model where nobody could tell, a recording where a model would be heard as one. So the stick kit, the bongos, the electric guitar and bass, the trumpet, the trombone and the upright piano are played from recorded notes (CC0; `band67.ts`, `recorded.ts`), each with a model to stand in, and everything else is a model.

**The recorded notes** are six files in `public/music/` (1.66 MB), made by `tools/music/pack-notes.ts`: cut, made mono, levelled, tuned by measurement, ended at zero and coded as IMA ADPCM, which is four bits a sample and can be read from anywhere in the file. So they are kept in memory as they came (1.66 MB, where decoded they would be about 13), a note being unpacked in the worker when it is asked for; and they are the same samples in every browser and in Node, which `decodeAudioData` is not. The worker fetches them 1.5 s after sound is unlocked, at low priority, and not at all if the browser asks for data to be spared. The band plays on its models until then; a bar is worked out whole, so the change is on a bar line.

**The sound of the record**: the drums to the left, the guitar and organ to the right, the bass near the middle; the guitar through a spring and a slow tremolo; the organ through a turning loudspeaker; the game's own hall for a plate. The drummer and the bass player (`groove.ts`) choose their bars from written figures by a seeded chance, with fills at the end of a phrase and ghost notes, and never play a bar twice in a cue.

| Model | Instruments | How |
| --- | --- | --- |
| Modal (struck bars and bells) | vibraphone (motor tremolo), celesta, glockenspiel, tubular bell, timpani | a sum of decaying partials at the instrument's own ratios, each by a phasor recurrence; the mallet's hardness sets which partials are struck |
| Plucked string (Karplus–Strong) | double bass pizzicato, harp, nylon guitar, balalaika, contrabass balalaika | a delay line with a fractional all-pass and a one-pole loss; the pluck's position and brightness from the touch; a body resonance |
| Wind | clarinet, flute, flugelhorn, cornet, euphonium, tuba, bayan | two band-limited wavetables (soft and loud spectra; the clarinet's odd harmonics) crossfaded by breath at a control rate of 1/16, breath noise through a band-pass, a slow vibrato that comes in late |
| Bowed string section | strings | five players a little apart in tune and time, each a band-limited saw through a moving body filter, bow noise |
| Noise | brushes (a sweep and a tap), snare, bass drum, tambourine | filtered noise with shaped envelopes; the snare's wires, the bass drum's pitch drop |
| Circuits and their loudspeakers (`band67.ts`) | transistor organ, tonewheel organ, electric piano, harpsichord, cimbalom | added partials at the drawbars' or the pickup's ratios, the turning horn as a slow Doppler and tremolo; the last two are plucked and struck strings |
| Pure tone | the bleep (the garrison's radio) | a sine with a click-free gate |

Every note starts and ends at exactly zero, louder is brighter as well as louder, and the same note with the same seed is the same sample for sample. A bar is mixed to stereo in a Web Worker from a note cache (6 MB, least recently used), then played as one buffer on its bar line; humanising is seeded (±6 ms, ±6 per cent of touch).

## The two motifs

Every tune is made of these, so the game sounds like one score.

- **Section G's**: 1 5 6 2 · 1, three quick notes and a lean on the second that falls home. In B-flat: `Bb4:e F4:e G4:e C5:q. Bb4:h`.
- **The garrison's**: 1 5 4 ♭6 5, mock-solemn and fond. In D minor: `D4:h A4:q. G4:e Bb4:h A4:h`. File 2's band has it in the major; File 4's low clarinet and File 6's cellos have it as written.

## The cues

| Cue | Key | Tempo | Bars | Instruments | Form |
| --- | --- | ---: | --- | --- | --- |
| Title: the theme (`title`) | Bb major | 100 | 36 (87 s) | flugel, clarinet, celesta, bass, ebass, vibes, strings, brush, tap, hat, hato, kick, snr, ghost, tomhi, tomlo, egtr, bleep | intro 2, A 8 (flugelhorn), A′ 8, B 8 (clarinet, strings), A″ 8 (flugelhorn and celesta, the kit and the electric guitar in since the middle), tag 2 (the bleep has the last word) |
| File 1: morning on the quay (`m1`) | F major | 104 | 20 (47 s) | clarinet, vibes, guitar, bass, strings, brush, tap | intro 2 (guitar), A 8 (clarinet), A′ 8 (strings join), tag 2 (vibraphone) |
| File 2: the garrison’s band on parade (`m2`) | G major | 112 | 48 (103 s), round | cornet, euph, trombone, tuba, snare, bassdrum, flute | a march of 16 bars (the garrison’s motif in the major, on cornets), a trio of 16 in C, and the march again; round and round while the band stands in the scene, with a piccolo over it every other time |
| File 3: noon on the mud (`m3`) | D minor | 72 | 16 (54 s) | flute, vibes, strings, harp, bass, bleep | A 8 (flute over vibraphone and strings), A′ 6 (harp), tag 2 (the bleeps) |
| File 4: a submarine at night (`m4`) | C minor | 76 | 16 (51 s) | clarinet, celesta, bass, strings, timp | two bars of sonar, A 6 (low clarinet: the garrison’s motif), A′ 5 (an octave up), four bars of night |
| File 5: dawn in the mist (`m5`) | Eb major | 80 | 16 (49 s) | flugel, celesta, harp, strings, bass | two bars of harp and celesta, A 6 (flugelhorn over strings), A′ 8 (the mist lifts: A-flat minor), the motif to end |
| File 6: the gale and the last ferry (`m6`) | D minor | 108 | 24 (54 s) | flugel, ebass, strings, hat, kick, snr, hato, ghost, egtr, timp | A 8 (flugelhorn over a driving bass), A′ 8, B 8 (the garrison’s motif in the cellos, Section G’s answers) |
| File 7: the Range, and a ship’s band (`m7`) | Ab major | 116 | 20 (41 s) | clarinet, flute, glock, bass, guitar, vibes, brush, tap | A 8 (clarinet: a hornpipe’s bounce), A′ 8 (the flute joins in unison, a little late), tag 4 (the band loses its place and finds it) |
| File 8: an afternoon in the archive (`m8`) | G minor | 84 | 16 (47 s) | clarinet, celesta, guitar, bass, strings, bell | the clock, two bars of guitar, A 6 (low clarinet, the celesta answering), B 8 (strings under), the clock again |
| File 9: a periscope, at dusk (`m9`) | E minor | 80 | 18 (55 s) | flugel, bell, bass, clarinet, strings, brush, tap | the set, two bars (a bell and its echo over a low pulse), A 8 (flugelhorn), B 8 (strings join; the clarinet answers) |
| Free flight (`free`) | Bb major | 92 | 16 (42 s) | vibes, guitar, bass, hat, kick, xstick, ghost, hatp, snr, bleep | A 8 (vibraphone over guitar, walking bass), A′ 8 (the motif turned, a wink from next door) |
| The review: an order well done (`results`) | F major | 92 | 8 (22 s) | flugel, vibes, bass, strings, brush, tap | the motif twice, a rise and a cadence; once, and stop |
| The review: compromised (`results_lost`) | D minor | 76 | 6 (20 s) | clarinet, vibes, bass, timp | the garrison’s motif on a low clarinet, and a shrug home; once, and stop |
| Epilogue (`epilogue`) | Bb major | 66 | 16 (60 s) | flugel, strings, bass, harp, celesta | a chorale: A 8 (flugelhorn over strings), A′ 8 (harp, a borrowed minor chord), the celesta’s motif last |
| The bandstand: a balalaika band, getting faster (`folk`) | D minor | 88 | 36 (77 s), round | bala, balabass, tamb, bayan | eight bars four times round, faster each time (88, 108, 132, 160), a last chord, three bars to get their breath; and then another tune: there are three |
| Title: the theme, after File 4 (`title2`) | Bb major | 122 | 36 (71 s) | combo, twang, trumpet, hat, hato, kick, snr, ghost, tomhi, tomlo, crash, ride, jingle, ebass, egtr, epiano, trombone, bleep | the theme gone electric: intro 2, A 8 (transistor organ), A′ 8 (the guitar with its spring), a new strain 8 (trumpet), A″ 8 (all of them), tag 2 (the bleep still has the last word) |
| File 9: outward bound (`m9out`) | E minor | 144 | 64 (107 s) | twang, tone, trumpet, cimbalom, fuzz, ride, bongohi, bongolo, kick, xstick, ghost, snr, tomhi, tomlo, hat, crash, hatp, ebass, egtr, trombone, strings | intro 4 (bongos, a bass), the chase 8 (guitar), 8 (organ and brass), File 9’s own tune 8 (trumpet), 4 (the garrison’s motif, cimbalom), the climb 8 (organ), the chase 8 (fuzz), File 9’s tune 8 (everybody), and 8 to get clear |
| File 1, the turn: with the lunch away (`turn_m1`) | F major | 112 | 8 (17 s) | flute, hat, hatp, kick, xstick, ghost, ebass, guitar, epiano | eight bars: a flute over the stick across the rim |
| File 3, the turn: low water (`turn_m3`) | D minor | 84 | 8 (23 s) | mutetpt, brush, tap, bass, vibes | eight bars: a trumpet with a cup in it, brushes, and nobody about |
| File 4, the turn: inside the hull (`turn_m4`) | C minor | 92 | 8 (21 s) | harpsi, ride, bongohi, bongolo, kick, xstick, ghost, ebass, vibes, strings | eight bars: a harpsichord where no harpsichord should be |
| File 5, the turn: the exchange (`turn_m5`) | Eb major | 96 | 8 (20 s) | flugel, hat, hatp, kick, xstick, ghost, ebass, guitar, epiano | eight bars: an electric piano, and the mist going up the hill |
| File 6, the turn: the warrant away (`turn_m6`) | D minor | 120 | 8 (16 s) | twang, hat, kick, snr, hato, ghost, ebass, egtr, combo, trombone | eight bars: the guitar with its spring, and the brass getting under it |
| File 7, the turn: under way (`turn_m7`) | Ab major | 126 | 8 (15 s) | combo, hat, hato, jingle, kick, snr, ghost, ride, ebass, egtr | eight bars: the transistor organ, and no lifebelt |
| File 8, the turn: a drawer that opens (`turn_m8`) | G minor | 96 | 8 (20 s) | flute, guitar, bass, strings, harpsi | eight bars: a flute going down the archive’s steps in the bass’s company |
| File 9, the turn: aboard (`turn_m9`) | E minor | 104 | 8 (18 s) | cimbalom, ride, bongohi, bongolo, kick, xstick, ghost, ebass, vibes, trombone | eight bars: the garrison’s motif on a cimbalom, and somebody listening to it |
| The old town and Bayard’s Cove (`place_town`) | C major | 104 | 16 (37 s) | harpsi, flute, guitar, bass, strings, hat, kick, xstick, ghost, hatp | A 8 (harpsichord), A′ 8 (the flute with it): baroque, as the hit parade had just discovered |
| Kingswear and the station (`place_kingswear`) | G major | 126 | 16 (30 s) | twang, ghost, hatp, kick, snr, xstick, ebass, egtr, combo | sixteen bars: the guitar with its spring, over a snare that has a train to catch |
| The College, which is a Kommandatura (`place_college`) | Eb major | 100 | 16 (38 s) | mutetpt, brush, tap, bass, vibes, trombone, snare | sixteen bars: the garrison’s motif in a good light, on a muted trumpet, with a trombone standing to attention |
| The castle at the mouth (`place_castle`) | D minor | 80 | 16 (49 s) | mutetpt, guitar, bass, strings, trombone, timp, bell | sixteen bars: a trumpet a long way down a stone passage, harp and low brass |
| Old Mill Creek and the fields (`place_creek`) | D major | 80 | 16 (49 s) | flute, guitar, bass, strings, epiano | sixteen bars: a flute and a guitar, in a field with nobody’s name on it |
| The Range, and the cruiser in it (`place_range`) | A minor | 104 | 16 (37 s) | twang, hat, kick, snr, ghost, hato, tomhi, tomlo, crash, ebass, egtr, combo, trombone, strings | sixteen bars: the guitar with its spring, out over deep water, the trombones for the cruiser |
| Sandquay and Noss: the yards (`place_yard`) | F major | 108 | 16 (36 s) | tone, hat, hato, jingle, kick, snr, ghost, ride, crash, ebass, egtr, trombone | sixteen bars: the tonewheel organ on the night shift |
| The review: File 9, brought home (`results_m9`) | E major | 96 | 8 (21 s) | trumpet, hat, hato, kick, snr, ghost, ebass, tone, epiano, strings | four bars of the chase, got its breath back, and four in the major; once, and stop |
| The review: carried off by the 07.05 (`results_carried`) | C major | 112 | 10 (21 s) | clarinet, ghost, hatp, kick, snr, xstick, tomhi, tomlo, ebass, egtr | ten bars: a cheerful tune on a clarinet, which is no help, and a train that does not stop |
| The credits: everybody (`credits`) | Bb major | 116 | 72 (150 s) | twang, tone, trumpet, clarinet, combo, bayan, cimbalom, flugel, vibes, hat, hato, kick, snr, ghost, tomhi, tomlo, crash, ride, jingle, bongohi, bongolo, xstick, hatp, ebass, egtr, epiano, trombone, strings, bleep | drums 2 and riff 2, the theme 8 (guitar), 8 (organ), the strain of the second title 8 (trumpet), File 7’s hornpipe 8 (clarinet and combo), the garrison 8 (its motif, bayan and cimbalom), the middle 8 (flugelhorn and strings), the strain 8 (vibraphone, the band down), the theme 8 (everybody), a tag of 4 and the bleep |
| The wireless: a beat number, approved in error (`radio_beat`) | A major | 138 | 38 (66 s) | combo, twang, hat, jingle, kick, snr, ghost, hato, ride, tomhi, crash, tomlo, ebass, egtr | intro 4, a verse 8, a verse 8, the middle 8, a verse 8, and a chord that is held longer than was authorised |
| The wireless: “Tractors of the Dart Valley”, a polka (`radio_polka`) | G major | 116 | 32 (66 s) | bayan, trumpet, tuba, cimbalom, bala, snare, bassdrum | A 8 (bayan), B 8, a trio 8 (a trumpet, which is a soloist of merit), B 8: as approved, all of it |
| The wireless: for those at sea, an organ (`radio_late`) | Eb major | 88 | 26 (72 s) | tone, hat, kick, xstick, ghost, hatp, snr, ebass, guitar, epiano | A 8, A′ 8, B 8, and two bars going out with the tide |
| Trouble, in F major (`tension:m1`) | F minor | 104 | 96 (222 s), round | ebass, hatp, bongohi, bongolo, clarinet, epiano, egtr, ride, kick, xstick, ghost, snr, tomhi, tomlo, strings, trombone, timp | twelve choruses of eight bars on three sets of chords: bass and bongos; the worried lead, electric piano and guitar; the ride, strings, brass and timpani |

Each place has a late version (`place_castle:late`) made from it by `evening`. A file's trouble is `tension()` (written in D minor and moved to the file's key); its cadence is `cadence()`; the stings are `STING_C`; a grade is `promotion()`. The new pieces are in `cues67.ts`; tunes that two cues share are in `tunes.ts`.

## The rules the score is held to

`tests/gull/music.test.ts`:

- the lead between C4 and C6 (a sting may dip to B-flat 3), the bass between E1 and G3, nothing sustained with its fundamental above 2 kHz;
- every tune note on a strong beat (1 and 3) is a chord tone, or steps to one;
- no tune note held a beat and a quarter a semitone from a note held under it;
- a calm cue under 2.5 tune notes a second (they are 0.5 to 1.7), and no bar of the tune twice running;
- each rung of trouble adds notes and takes none away, and is no quieter than the one below;
- calm cues between 10 and 20 LU under a typical effect (−25 dB through the engine at 0 dB), at the score's trim through the music's bus;
- above 500 Hz the spectrum falls by more than 3 dB an octave, and the 2 to 5 kHz band holds under a fifth of the energy;
- (`music67.test.ts`) in anything that plays on (trouble at each rung in each file, the parade, the bandstand) no bar of the whole texture comes again within three minutes, across its join; the new pieces have no bar twice at all; three takes of a cue are three;
- (`audioLedger.test.ts`) nothing sounds that has no line in the ledger;
- every instrument plays the pitch asked for (within 12 cents by autocorrelation; the bell 60, its hum leads), starts and ends at zero without a click, is louder with a firmer touch, and is the same every time.

## Measured

`npx tsx tools/music/measure.ts` (`MD=1` for this table). "Own" is the cue's samples with a short room (`room.ts`, wet −14 dB); "at default" is as heard at the default settings (master 0.8, music 0.6, the score's trim −7 dB, the bus's 0.5 and the master chain), before foley's hall. Slope is dB an octave from 500 Hz to 8 kHz. First repeat is the time before any bar of all the parts is played again.

| Cue | Rung | Length (s) | LUFS (own) | LUFS at default | True peak (dBTP) | Crest (dB) | Slope >500 Hz (dB/oct) | 2–5 kHz share | Tune notes/s | Notes/s | Compass | First repeat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| title | 0 | 87.3 | -21.8 | -48.7 | -6.8 | 17.6 | -6.2 | 1.3 % | 0.87 | 10.9 | A1–G6 | 24.0 s |
| m1 | 0 | 46.8 | -23.5 | -50.4 | -8.6 | 17.8 | -6.1 | 2.1 % | 1.28 | 7.9 | A1–G5 | never |
| m2 | 0 | 205.7 | -21.8 | -48.7 | -9.7 | 13.0 | -7.5 | 0.8 % | 1.34 | 8.8 | G1–E6 | never |
| m3 | 0 | 54.3 | -23.5 | -50.4 | -8.3 | 17.7 | -10.1 | 0.8 % | 0.63 | 3.9 | A1–E6 | never |
| m4 | 0 | 51.2 | -23.5 | -50.4 | -7.8 | 18.1 | -9.7 | 1.5 % | 0.49 | 2.0 | G1–Ab5 | never |
| m5 | 0 | 48.9 | -23.5 | -50.4 | -10.7 | 15.7 | -9.9 | 1.5 % | 0.70 | 4.6 | G1–Eb6 | never |
| m6 | 0 | 53.8 | -23.3 | -50.2 | -9.3 | 16.5 | -6.7 | 1.6 % | 1.15 | 14.8 | Bb1–Bb5 | never |
| m7 | 0 | 41.4 | -23.5 | -50.4 | -9.3 | 17.2 | -5.9 | 2.5 % | 1.69 | 8.6 | Ab1–Bb5 | never |
| m8 | 0 | 46.6 | -23.5 | -50.4 | -9.4 | 17.4 | -10.1 | 2.0 % | 0.82 | 4.6 | G1–Bb5 | never |
| m9 | 0 | 54.7 | -23.7 | -50.6 | -9.5 | 16.9 | -6.8 | 0.5 % | 0.77 | 4.5 | G1–B5 | 18.0 s |
| free | 0 | 42.3 | -22.7 | -49.6 | -6.2 | 19.1 | -7.7 | 1.8 % | 1.04 | 11.3 | Bb1–C6 | never |
| results | 0 | 22.2 | -22.6 | -49.5 | -7.4 | 18.0 | -6.8 | 0.8 % | 1.03 | 6.8 | A1–A5 | never |
| results_lost | 0 | 20.4 | -23.5 | -50.4 | -7.3 | 19.0 | -10.9 | 1.0 % | 0.59 | 1.9 | D2–D5 | never |
| epilogue | 0 | 59.8 | -22.5 | -49.4 | -10.0 | 15.1 | -9.5 | 1.2 % | 0.53 | 2.8 | G1–C6 | never |
| folk | 0 | 231.2 | -22.0 | -48.9 | -5.0 | 20.6 | -6.8 | 8.1 % | 9.93 | 13.4 | A1–Bb5 | never |
| title2 | 0 | 71.4 | -23.2 | -50.1 | -7.5 | 18.3 | -5.2 | 4.1 % | 1.76 | 18.7 | E1–G6 | never |
| m9out | 0 | 106.7 | -22.5 | -49.4 | -8.1 | 17.0 | -5.8 | 3.8 % | 1.90 | 31.1 | E1–B5 | never |
| turn_m1 | 0 | 17.1 | -23.0 | -49.9 | -8.6 | 17.0 | -7.8 | 1.5 % | 1.63 | 18.4 | E1–A5 | never |
| turn_m3 | 0 | 22.9 | -23.3 | -50.2 | -9.6 | 16.8 | -6.2 | 1.4 % | 1.22 | 7.9 | C#2–A5 | never |
| turn_m4 | 0 | 20.9 | -23.5 | -50.4 | -8.8 | 17.1 | -5.0 | 1.6 % | 1.77 | 14.6 | F1–Ab5 | never |
| turn_m5 | 0 | 20.0 | -23.1 | -50.0 | -9.2 | 16.6 | -7.7 | 1.6 % | 1.40 | 15.8 | E1–Bb5 | never |
| turn_m6 | 0 | 16.0 | -22.7 | -49.6 | -8.3 | 17.2 | -6.0 | 3.9 % | 1.94 | 20.1 | F#1–A5 | never |
| turn_m7 | 0 | 15.2 | -23.2 | -50.1 | -8.8 | 17.5 | -5.0 | 3.5 % | 2.03 | 19.8 | Ab1–Ab5 | never |
| turn_m8 | 0 | 20.0 | -22.9 | -49.8 | -10.0 | 15.8 | -10.0 | 1.1 % | 1.45 | 9.3 | G1–Bb5 | never |
| turn_m9 | 0 | 18.5 | -23.5 | -50.4 | -7.7 | 18.2 | -6.3 | 1.1 % | 1.46 | 15.6 | E1–B5 | never |
| place_town | 0 | 37.4 | -23.4 | -50.3 | -7.7 | 18.5 | -7.6 | 1.8 % | 3.42 | 12.2 | G1–B5 | never |
| place_kingswear | 0 | 30.5 | -23.2 | -50.1 | -9.3 | 16.8 | -6.1 | 6.0 % | 1.94 | 21.1 | G1–B5 | never |
| place_college | 0 | 38.4 | -22.1 | -49.0 | -8.0 | 17.0 | -6.1 | 1.6 % | 1.20 | 11.2 | C2–Ab5 | never |
| place_castle | 0 | 48.7 | -22.4 | -49.3 | -8.9 | 16.9 | -10.3 | 2.1 % | 0.72 | 5.1 | G1–G5 | never |
| place_creek | 0 | 48.7 | -23.0 | -49.9 | -9.4 | 16.3 | -10.3 | 0.9 % | 0.84 | 6.0 | G1–A5 | never |
| place_range | 0 | 36.9 | -22.2 | -49.1 | -7.9 | 16.8 | -6.3 | 3.5 % | 1.60 | 16.5 | E1–A5 | never |
| place_yard | 0 | 35.6 | -23.4 | -50.3 | -8.2 | 17.7 | -5.0 | 3.5 % | 1.66 | 17.7 | E1–A5 | never |
| place_town:late | 0 | 47.1 | -23.3 | -50.2 | -9.2 | 16.9 | -6.9 | 1.6 % | 1.36 | 8.7 | G1–B5 | never |
| place_kingswear:late | 0 | 38.7 | -23.3 | -50.2 | -8.5 | 16.9 | -5.8 | 0.5 % | 1.52 | 5.4 | G1–B5 | never |
| place_college:late | 0 | 48.9 | -22.6 | -49.5 | -9.1 | 16.2 | -6.3 | 0.6 % | 0.94 | 9.6 | C2–Ab5 | never |
| place_castle:late | 0 | 61.1 | -22.9 | -49.8 | -8.7 | 17.1 | -10.6 | 1.3 % | 0.57 | 4.0 | G1–G5 | never |
| place_creek:late | 0 | 61.1 | -23.1 | -50.0 | -9.5 | 16.4 | -10.5 | 1.3 % | 0.67 | 4.7 | G1–A5 | never |
| place_range:late | 0 | 47.1 | -23.1 | -50.0 | -9.2 | 15.9 | -6.3 | 0.4 % | 1.25 | 6.6 | E1–A5 | never |
| place_yard:late | 0 | 45.5 | -22.9 | -49.8 | -8.3 | 16.7 | -6.7 | 0.2 % | 1.30 | 5.7 | E1–A5 | never |
| results_m9 | 0 | 21.3 | -22.2 | -49.1 | -9.1 | 16.0 | -5.8 | 3.0 % | 1.13 | 12.2 | E1–F#5 | never |
| results_carried | 0 | 21.4 | -23.3 | -50.2 | -9.4 | 16.5 | -6.4 | 3.1 % | 1.17 | 16.9 | G1–F5 | never |
| credits | 0 | 150.0 | -23.1 | -50.0 | -8.0 | 17.5 | -5.9 | 2.6 % | 1.57 | 19.7 | E1–C6 | never |
| radio_beat | 0 | 66.1 | -22.6 | -49.5 | -7.4 | 17.8 | -5.4 | 3.7 % | 1.91 | 20.1 | E1–B5 | never |
| radio_polka | 0 | 66.2 | -22.7 | -49.6 | -9.7 | 13.8 | -7.5 | 0.8 % | 1.96 | 12.1 | G1–B5 | never |
| radio_late | 0 | 71.7 | -23.3 | -50.2 | -8.6 | 17.5 | -7.1 | 2.3 % | 0.93 | 13.4 | E1–Ab5 | never |
| tension:m1 | 1 | 221.5 | -29.3 | -56.2 | -13.2 | 18.4 | -5.7 | 0.1 % | 0.00 | 5.2 | C2–C#3 | never |
| tension:m1 | 2 | 221.5 | -27.4 | -54.3 | -12.1 | 17.6 | -7.9 | 1.1 % | 1.57 | 10.3 | C2–Ab5 | never |
| tension:m1 | 3 | 221.5 | -24.9 | -51.8 | -8.7 | 18.5 | -7.2 | 1.5 % | 1.57 | 22.7 | C2–Ab5 | never |
| cadence:m1 | 0 | 5.1 | -26.0 | -52.9 | -8.5 | 22.1 | -9.9 | 3.7 % | 0.39 | 2.2 | C2–G5 | never |
| sting:objective:m1 | 0 | 4.6 | -22.5 | -49.4 | -8.4 | 23.0 | -13.5 | 0.1 % | 1.52 | 1.7 | F2–G5 | never |
| sting:deliver:m1 | 0 | 2.3 | -22.0 | -48.9 | -7.0 | 22.2 | -14.9 | 0.1 % | 1.73 | 2.2 | F2–F5 | never |
| sting:medal:m1 | 0 | 4.6 | -22.5 | -49.4 | -13.1 | 13.5 | -9.6 | 2.1 % | 1.08 | 3.0 | F2–A6 | never |
| sting:orders:m1 | 0 | 2.3 | -23.1 | -50.0 | -9.3 | 18.2 | -10.1 | 0.6 % | 3.03 | 4.8 | F2–Bb5 | never |
| sting:badge:m1 | 0 | 4.6 | -23.1 | -50.0 | -8.2 | 19.6 | -10.0 | 3.5 % | 1.08 | 2.8 | F2–Bb5 | never |
| sting:book:m1 | 0 | 2.3 | -23.2 | -50.1 | -9.1 | 23.0 | -4.2 | 11.2 % | 2.17 | 2.6 | F2–A5 | never |
| sting:keepsake:m1 | 0 | 6.9 | -22.9 | -49.8 | -8.1 | 19.4 | -10.9 | 2.1 % | 1.59 | 3.3 | F2–Bb5 | never |
| sting:complete:m1 | 0 | 4.6 | -22.5 | -49.4 | -8.2 | 18.5 | -10.5 | 1.7 % | 1.08 | 6.7 | G2–G6 | never |
| sting:lost:m1 | 0 | 4.6 | -22.4 | -49.3 | -7.1 | 18.8 | -10.8 | 2.8 % | 1.08 | 3.7 | C3–F5 | never |
| grade:1:m1 | 0 | 4.6 | -23.3 | -50.2 | -11.2 | 18.1 | -14.7 | 0.0 % | 1.52 | 1.5 | C5–G5 | never |
| grade:6:m1 | 0 | 6.9 | -23.2 | -50.1 | -6.2 | 20.1 | -6.0 | 2.5 % | 1.44 | 10.8 | F2–Bb5 | never |
| grade:11:m1 | 0 | 9.2 | -22.6 | -49.5 | -10.5 | 16.3 | -7.2 | 2.3 % | 1.41 | 16.8 | F2–G6 | never |

In the browser (`tools/measure-sound.cjs`, four bars of each through the music's bus at full volume): music RMS −36.7 to −43.3 dBFS against −24.3 for the delivery and −26.0 for the objective; the loudest music peak −19.6 dBFS; worst-case mix −4.1 dBFS. The old score sat at about −35.5 RMS by the same measure.

Cost: the whole score renders at 1 to 2 per cent of real time in Node. In the browser the longest bar in the worker was 93 ms (the first, with a cold cache; 11 to 31 ms warm), against at least 1.2 s of lead; the longest piece of work on the main thread is the copy of a bar into its buffer, 1.1 ms. Memory: the worker's note cache (6 MB) plus the bars scheduled and ringing plus the three in-play stings kept ready; at most 21.6 MB at once on the sound board while a burst of every sound was played (the budget is 24 MB). Nothing is computed before a gesture unlocks the sound, so nothing on the loading screen or before the title.

**For foley's hall**: the Node renders use their own short room at −14 dB wet. The music should go to the hall at about **−14 dB** against its dry level (a small room, not a hall: the band is in the same room as the listener; the bands in the scene can have more, −10 dB, being out of doors).

As heard (`tools/measure-sound.cjs`, the rows of kind `heard`: through the effects' trim and compressor, the master and the limiter at the default volumes; O-82): a jet passing the Embankment, the four seconds about its nearest, -14.1 LUFS, three -13.4, five -13.7 (peaks -4.3 to -4.6 dBFS; O-95); a helicopter's wash, for scale, -19.5; the band beside the bandstand -21.1 by this meter (peak -9.1 dBFS), and -15.2 with every volume at full (peak -4.2). The worst-case mix peaks at -3.3 dBFS.

## Listening

    tools/music/audition.sh <outdir>

writes one WAV and MP3 a cue (calm, and every file's trouble at rungs 1 to 3), the cadence, the stings and the eleven grades in File 1's key, and `reel.wav`/`.mp3`, a reel of 210 s: the title with the beat group, File 9's way out, trouble rising and resolving, the castle, a number from the wireless, the eleventh grade and the credits' close. Every file is at the game's balance at the default settings raised by 27 dB alike (`LISTEN_DB`), so about −20 LUFS. It takes about a minute and a quarter. One cue: `npx tsx tools/music/render.ts <outdir> m4 tension:m4 --rung 3`.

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

#### File 9: a periscope, at dusk (`m9`): E minor, 80 a minute, 4/4

```
 1 | Em             | rest
 2 | Em             | rest
 3 | Em             | E4:1.41 G4:0.47 B4:1.88
 4 | Am             | A4:1.41 G4:0.47 E4:1.88
 5 | C              | G4:1.41 A4:0.47 C5:0.94 B4:0.94
 6 | B7             | F#4:2.82
 7 | Em             | E4:1.41 G4:0.47 B4:1.88
 8 | D              | D5:1.41 C5:0.47 A4:1.88
 9 | G B7           | B4:0.94 G4:0.94 F#4:0.94 Eb4:0.94
10 | Em             | E4:2.82
11 | Am             | C5:1.88 B4:0.94 A4:0.94
12 | Em             | G4:1.88 E4:1.88
13 | F              | A4:1.41 B4:0.47 C5:0.94 D5:0.94
14 | B7             | B4:2.82
15 | C              | E5:1.88 D5:0.94 C5:0.94
16 | Am             | C5:1.88 A4:1.88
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

#### Title: the theme, after File 4 (`title2`): Bb major, 122 a minute, 4/4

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

#### File 9: outward bound (`m9out`): E minor, 144 a minute, 4/4

```
 1 | Em             | rest
 2 | Em             | rest
 3 | Em             | rest
 4 | Em             | rest
 5 | Em             | E5:0.47 B4:0.47 C5:0.47 F#5:1.41 E5:0.94
 6 | Em             | G5:0.47 F#5:0.47 E5:0.47 B4:1.88
 7 | G              | D5:0.47 B4:0.47 C5:0.47 E5:1.41 D5:0.94
 8 | G              | F#5:0.47 E5:0.47 D5:0.47 G4:1.88
 9 | C              | C5:0.47 G4:0.47 A4:0.47 D5:1.41 C5:0.94
10 | C              | E5:0.47 D5:0.47 C5:0.47 E5:1.88
11 | B7             | Eb5:1.41 F#5:0.47 A5:0.94 F#5:0.94
12 | B7             | B4:2.82
13 | Em             | E5:0.47 B4:0.47 C5:0.47 F#5:1.41 E5:0.94
14 | Em             | G5:0.47 F#5:0.47 E5:0.47 B4:1.88
15 | G              | D5:0.47 B4:0.47 C5:0.47 E5:1.41 D5:0.94
16 | G              | F#5:0.47 E5:0.47 D5:0.47 G4:1.88
```

#### File 1, the turn: with the lunch away (`turn_m1`): F major, 112 a minute, 4/4

```
 1 | F6             | C5:1.41 A4:0.47 D5:1.88
 2 | Gm7            | Bb4:0.47 D5:0.47 F5:0.47 D5:1.88
 3 | C7             | E5:1.41 D5:0.47 C5:0.47 Bb4:0.47 G4:0.94
 4 | Fmaj7          | A4:0.94 C5:2.82
 5 | Dm7            | F5:1.41 E5:0.47 D5:0.47 A4:0.47 C5:0.94
 6 | Gm7            | Bb4:0.47 D5:0.47 F5:0.47 A5:0.47 G5:1.88
 7 | Bbm6           | F5:0.94 C#5:0.94 G5:1.88
 8 | F69            | A5:2.82
```

#### File 3, the turn: low water (`turn_m3`): D minor, 84 a minute, 4/4

```
 1 | Dm             | A4:1.41 D5:0.47 F5:1.88
 2 | Dm             | E5:0.47 D5:0.47 A4:0.47 D5:1.88
 3 | Gm6            | E5:1.41 D5:0.47 Bb4:1.88
 4 | A7             | C#5:0.47 E5:0.47 G5:0.47 E5:0.47 C#5:1.88
 5 | Bbmaj7         | D5:1.41 F5:0.47 A5:1.88
 6 | Gm7            | G5:0.47 F5:0.47 D5:0.47 Bb4:0.47 D5:1.88
 7 | Em7b5 A7       | E5:0.94 Bb4:0.94 C#5:0.94 E5:0.94
 8 | Dm             | D5:1.88
```

#### File 4, the turn: inside the hull (`turn_m4`): C minor, 92 a minute, 4/4

```
 1 | Cm             | C5:0.47 Eb5:0.47 G5:0.47 Eb5:0.47 D5:0.94 C5:0.94
 2 | Cm             | Eb5:0.47 D5:0.47 C5:0.47 G4:0.47 C5:0.94
 3 | Fm             | Ab4:0.47 C5:0.47 F5:0.47 C5:0.47 Ab5:0.94 F5:0.94
 4 | G7             | D5:0.47 F5:0.47 G5:0.47 F5:0.47 D5:0.94 B4:0.94
 5 | Ab             | C5:0.47 Eb5:0.47 Ab5:0.47 Eb5:0.47 C5:0.94 Eb5:0.94
 6 | Fm             | F5:1.41 Ab5:0.47 C5:1.88
 7 | Dm7b5 G7       | D5:0.94 F5:0.94 B4:0.94 D5:0.94
 8 | Cm             | C5:1.88
```

#### File 5, the turn: the exchange (`turn_m5`): Eb major, 96 a minute, 4/4

```
 1 | Eb             | Bb4:1.41 Eb5:0.47 G5:1.88
 2 | Cm7            | F5:0.47 Eb5:0.47 C5:0.47 Eb5:1.88
 3 | Abmaj7         | C5:1.41 Eb5:0.47 Ab5:0.94 G5:0.94
 4 | Bb7            | F5:0.94 D5:0.94 Bb4:1.88
 5 | Gm7            | D5:1.41 F5:0.47 Bb5:1.88
 6 | Cm7            | G5:0.47 F5:0.47 Eb5:0.47 C5:0.47 G4:0.94 C5:0.94
 7 | Fm7 Bb7        | Ab4:0.94 C5:0.94 D5:0.94 F5:0.94
 8 | Eb6            | Eb5:1.88
```

#### File 6, the turn: the warrant away (`turn_m6`): D minor, 120 a minute, 4/4

```
 1 | Dm             | D5:1.41 A4:0.47 D5:0.47 E5:0.47 F5:0.94
 2 | F              | C5:1.41 A4:0.47 F5:1.88
 3 | C              | E5:1.41 D5:0.47 C5:0.47 G4:0.47 E5:0.94
 4 | Gm             | D5:0.94 Bb4:0.94 G4:1.88
 5 | Bb             | F5:1.41 D5:0.47 Bb4:0.47 D5:0.47 F5:0.94
 6 | F/A            | A5:1.41 G5:0.47 F5:0.47 C5:0.47 A4:0.94
 7 | Gm A7          | Bb4:0.94 D5:0.94 C#5:0.94 E5:0.94
 8 | Dm             | D5:1.88
```

#### File 7, the turn: under way (`turn_m7`): Ab major, 126 a minute, 4/4

```
 1 | Ab             | Ab4:0.47 C5:0.47 Eb5:0.47 C5:0.47 Eb5:0.94 Ab5:0.94
 2 | Ab7            | F#5:1.41 Eb5:0.47 C5:1.88
 3 | Db             | C#5:0.47 F5:0.47 Ab5:0.47 F5:0.47 Ab5:0.94 F5:0.94
 4 | Db             | C#5:1.41 Eb5:0.47 F5:1.88
 5 | Ab             | Eb5:0.47 C5:0.47 Ab4:0.47 C5:0.47 Eb5:1.88
 6 | Eb7            | C#5:1.41 Bb4:0.47 G4:1.88
 7 | Db Eb7         | F5:0.94 C#5:0.94 Eb5:0.94 G5:0.94
 8 | Ab             | Ab5:1.88
```

#### File 8, the turn: a drawer that opens (`turn_m8`): G minor, 96 a minute, 4/4

```
 1 | Gm             | D5:1.41 Bb4:0.47 G4:1.88
 2 | D7/F#          | F#4:0.47 A4:0.47 D5:0.47 A4:0.47 C5:1.88
 3 | Gm/F           | Bb4:1.41 D5:0.47 G5:1.88
 4 | C7/E           | E5:1.41 C5:0.47 Bb4:1.88
 5 | Eb             | Eb5:0.47 D5:0.47 Eb5:0.47 G5:0.47 Bb5:1.88
 6 | Cm             | G5:1.41 Eb5:0.47 C5:1.88
 7 | D7             | A4:0.47 C5:0.47 D5:0.47 F#5:0.47 A5:0.94 F#5:0.94
 8 | Gm             | G5:1.88
```

#### File 9, the turn: aboard (`turn_m9`): E minor, 104 a minute, 4/4

```
 1 | Em             | E5:1.88 B5:1.41 A5:0.47
 2 | Em/D           | G5:0.94 E5:0.94 B4:1.88
 3 | C              | C5:1.41 D5:0.47 E5:1.88
 4 | B7             | F#5:0.94 Eb5:0.94 B4:1.88
 5 | Am             | C5:0.47 E5:0.47 A5:0.47 E5:0.47 C5:1.88
 6 | Em/G           | B4:0.47 E5:0.47 G5:0.47 E5:0.47 B4:1.88
 7 | F#m7b5 B7      | A4:0.94 C5:0.94 Eb5:0.94 F#5:0.94
 8 | Em             | E5:1.88
```

#### The old town and Bayard’s Cove (`place_town`): C major, 104 a minute, 4/4

```
 1 | C              | G4:0.47 C5:0.47 E5:0.47 G5:1.41 E5:0.47
 2 | G/B            | D5:1.41 B4:0.47 G4:1.88
 3 | Am7            | A4:0.47 C5:0.47 E5:0.47 G5:1.41 E5:0.47
 4 | Em/G           | B4:1.41 E5:0.47 G4:1.88
 5 | F              | A4:0.47 C5:0.47 F5:0.47 C5:0.47 A5:0.94 F5:0.94
 6 | C/E            | G5:1.41 E5:0.47 C5:1.88
 7 | Dm7            | F5:0.47 E5:0.47 D5:0.47 C5:0.47 A4:0.94 D5:0.94
 8 | G7             | B4:2.82
 9 | C              | G4:0.47 C5:0.47 E5:0.47 C5:0.94 G5:0.94
10 | G/B            | B5:1.41 A5:0.47 G5:0.47 D5:0.47 B4:0.94
11 | Am7            | C5:0.47 E5:0.47 A5:0.47 E5:0.47 G5:1.88
12 | Em/G           | G5:0.47 F#5:0.47 E5:0.47 B4:0.47 G4:1.88
13 | F              | A4:0.94 C5:0.94 F5:0.94 A5:0.94
14 | Fm6            | Ab5:1.41 F5:0.47 D5:1.88
15 | C/G G7         | E5:0.94 C5:0.94 D5:0.94 B4:0.94
16 | C              | C5:3.76
```

#### Kingswear and the station (`place_kingswear`): G major, 126 a minute, 4/4

```
 1 | G              | B4:0.47 D5:0.47 G5:1.41 D5:0.47
 2 | G              | B4:0.94 D5:0.94 B4:1.88
 3 | C              | C5:1.41 E5:0.47 G5:1.88
 4 | G              | D5:1.41 B4:0.47 G4:1.88
 5 | Em             | B4:0.47 E5:0.47 G5:1.41 E5:0.47
 6 | Em             | B4:1.41 E5:0.47 B4:1.88
 7 | A7             | C#5:0.47 E5:0.47 A5:0.47 E5:0.47 G5:0.94 E5:0.94
 8 | D7             | F#5:0.94 D5:0.94 A4:1.88
 9 | G              | B4:0.47 D5:0.47 G5:1.41 A5:0.47
10 | G              | B5:1.41 A5:0.47 G5:0.47 D5:0.47 B4:0.94
11 | C              | E5:1.41 G5:0.47 C5:1.88
12 | Cm             | Eb5:1.41 G5:0.47 C5:1.88
13 | G/D            | D5:0.47 B4:0.47 D5:0.47 G5:0.47 B4:1.88
14 | D7             | C5:0.47 A4:0.47 C5:0.47 F#5:0.47 A4:1.88
15 | G              | G4:0.94 B4:0.94 D5:0.94 B4:0.94
16 | G              | G4:1.88
```

#### The College, which is a Kommandatura (`place_college`): Eb major, 100 a minute, 4/4

```
 1 | Eb             | Eb4:0.94 Bb4:1.41 Ab4:0.47 C5:0.94
 2 | Ab             | C5:1.88 Ab4:1.88
 3 | Bb7            | D5:1.41 C5:0.47 Bb4:0.94 F4:0.94
 4 | Eb             | G4:2.82
 5 | Cm             | G4:0.94 Eb5:1.41 D5:0.47 C5:0.94
 6 | F7             | A4:1.88 C5:1.88
 7 | Bb             | F5:1.41 Eb5:0.47 D5:0.94 Bb4:0.94
 8 | Bb7            | Ab4:1.88 F4:1.88
 9 | Eb             | Eb4:0.94 Bb4:1.41 Ab4:0.47 C5:0.94
10 | Ab             | Eb5:1.88 C5:1.88
11 | Gm7            | Bb4:1.41 C5:0.47 D5:0.94 F5:0.94
12 | Cm             | Eb5:1.88 G4:1.88
13 | Fm7            | Ab4:0.94 C5:0.94 Eb5:0.94 Ab5:0.94
14 | Bb7            | F5:1.41 D5:0.47 Bb4:1.88
15 | Eb             | G4:0.94 Bb4:0.94 Eb5:1.41
16 | Eb             | Eb5:0.94
```

#### The castle at the mouth (`place_castle`): D minor, 80 a minute, 4/4

```
 1 | Dm             | A4:1.88 D5:0.94 E5:0.94
 2 | C              | E5:1.88 C5:1.88
 3 | Bb             | D5:1.41 C5:0.47 Bb4:1.88
 4 | A7             | C#5:2.82
 5 | Dm             | F5:1.88 E5:0.94 D5:0.94
 6 | F              | C5:1.88 A4:1.88
 7 | Gm             | Bb4:1.41 D5:0.47 G5:1.88
 8 | A7             | E5:1.88 C#5:1.88
 9 | Bb             | D5:1.88 F5:1.88
10 | C              | G5:1.41 F5:0.47 E5:1.88
11 | F              | F5:0.94 C5:0.94 A4:1.88
12 | Dm             | D5:2.82
13 | Gm             | Bb4:0.94 D5:0.94 G5:0.94 F5:0.94
14 | A7sus4 A7      | D5:1.88 C#5:1.88
15 | Dm             | D5:3.76
16 | Dm             | rest
```

#### Old Mill Creek and the fields (`place_creek`): D major, 80 a minute, 4/4

```
 1 | D              | F#4:1.41 A4:0.47 D5:1.88
 2 | D              | E5:0.47 D5:0.47 A4:0.47 F#4:1.88
 3 | G              | G4:1.41 B4:0.47 D5:1.88
 4 | D              | A4:2.82
 5 | Bm7            | B4:1.41 D5:0.47 F#5:1.88
 6 | Em7            | E5:0.47 D5:0.47 B4:0.47 G4:0.47 B4:1.88
 7 | A7             | C#5:1.41 E5:0.47 A4:1.88
 8 | A7             | G4:2.82
 9 | D              | F#4:1.41 A4:0.47 D5:0.94 F#5:0.94
10 | D              | A5:1.88 F#5:1.88
11 | G              | G5:1.41 F#5:0.47 D5:1.88
12 | Gm6            | E5:1.41 D5:0.47 Bb4:1.88
13 | D/A            | A4:0.94 D5:0.94 F#5:1.88
14 | A7             | E5:1.88 C#5:1.88
15 | D              | D5:3.76
16 | D              | rest
```

#### The Range, and the cruiser in it (`place_range`): A minor, 104 a minute, 4/4

```
 1 | Am             | A4:1.41 E4:0.47 A4:0.47 C5:0.47 E5:0.94
 2 | Am             | D5:0.47 C5:0.47 A4:0.47 E5:1.88
 3 | G              | D5:1.41 B4:0.47 G4:0.47 B4:0.47 D5:0.94
 4 | G              | A4:0.47 B4:0.47 D5:0.47 G5:1.88
 5 | F              | F5:1.41 C5:0.47 A4:0.47 C5:0.47 F5:0.94
 6 | F              | A5:1.88 F5:1.88
 7 | E7             | E5:1.41 D5:0.47 B4:0.47 D5:0.47 E5:0.94
 8 | E7             | Ab4:2.82
 9 | Am             | E5:1.41 C5:0.47 A4:0.47 C5:0.47 E5:0.94
10 | C              | G5:1.88 E5:1.88
11 | G              | D5:1.41 B4:0.47 G5:1.88
12 | D              | F#5:1.41 D5:0.47 A5:1.88
13 | F              | C5:0.47 F5:0.47 A5:0.47 F5:0.47 C5:1.88
14 | E7             | B4:0.47 E5:0.47 Ab5:0.47 E5:0.47 B4:1.88
15 | Am             | A4:0.94 C5:0.94 E5:0.94 C5:0.94
16 | Am             | A4:1.88
```

#### Sandquay and Noss: the yards (`place_yard`): F major, 108 a minute, 4/4

```
 1 | F7             | C5:1.41 A4:0.47 F4:1.88
 2 | F7             | C5:0.47 Eb5:0.47 C5:0.47 A4:1.88
 3 | Bb7            | D5:1.41 Bb4:0.47 F5:0.94 D5:0.94
 4 | F7             | C5:0.47 A4:0.47 F4:0.47 A4:0.47 C5:1.88
 5 | F7             | F5:0.47 Eb5:0.47 C5:0.47 F5:1.88
 6 | Dm7            | D5:1.41 C5:0.47 A4:1.88
 7 | Gm7            | Bb4:0.47 D5:0.47 F5:0.47 D5:0.47 G5:1.88
 8 | C7             | E5:0.94 C5:0.94 G4:1.88
 9 | F7             | A4:0.47 C5:0.47 F5:0.47 C5:0.47 Eb5:1.88
10 | F7             | C5:1.41 A4:0.47 F4:1.88
11 | Bb7            | D5:0.47 F5:0.47 Ab5:0.47 F5:0.47 D5:1.88
12 | Bdim7          | D5:1.41 F5:0.47 Ab5:1.88
13 | F/C            | A5:1.41 F5:0.47 C5:1.88
14 | Gm7 C7         | Bb4:0.94 D5:0.94 E5:0.94 G5:0.94
15 | F7             | F5:0.47 Eb5:0.47 C5:0.47 A4:0.47 F4:1.88
16 | F7             | rest
```

#### The old town and Bayard’s Cove, late (`place_town:late`): C major, 83 a minute, 4/4

```
 1 | C              | G4:0.47 C5:0.47 E5:0.47 G5:1.41 E5:0.47
 2 | G/B            | D5:1.41 B4:0.47 G4:1.88
 3 | Am7            | A4:0.47 C5:0.47 E5:0.47 G5:1.41 E5:0.47
 4 | Em/G           | B4:1.41 E5:0.47 G4:1.88
 5 | F              | A4:0.47 C5:0.47 F5:0.47 C5:0.47 A5:0.94 F5:0.94
 6 | C/E            | G5:1.41 E5:0.47 C5:1.88
 7 | Dm7            | F5:0.47 E5:0.47 D5:0.47 C5:0.47 A4:0.94 D5:0.94
 8 | G7             | B4:2.82
 9 | C              | G4:0.47 C5:0.47 E5:0.47 C5:0.94 G5:0.94
10 | G/B            | B5:1.41 A5:0.47 G5:0.47 D5:0.47 B4:0.94
11 | Am7            | C5:0.47 E5:0.47 A5:0.47 E5:0.47 G5:1.88
12 | Em/G           | G5:0.47 F#5:0.47 E5:0.47 B4:0.47 G4:1.88
13 | F              | A4:0.94 C5:0.94 F5:0.94 A5:0.94
14 | Fm6            | Ab5:1.41 F5:0.47 D5:1.88
15 | C/G G7         | E5:0.94 C5:0.94 D5:0.94 B4:0.94
16 | C              | C5:3.76
```

#### Kingswear and the station, late (`place_kingswear:late`): G major, 101 a minute, 4/4

```
 1 | G              | B4:0.47 D5:0.47 G5:1.41 D5:0.47
 2 | G              | B4:0.94 D5:0.94 B4:1.88
 3 | C              | C5:1.41 E5:0.47 G5:1.88
 4 | G              | D5:1.41 B4:0.47 G4:1.88
 5 | Em             | B4:0.47 E5:0.47 G5:1.41 E5:0.47
 6 | Em             | B4:1.41 E5:0.47 B4:1.88
 7 | A7             | C#5:0.47 E5:0.47 A5:0.47 E5:0.47 G5:0.94 E5:0.94
 8 | D7             | F#5:0.94 D5:0.94 A4:1.88
 9 | G              | B4:0.47 D5:0.47 G5:1.41 A5:0.47
10 | G              | B5:1.41 A5:0.47 G5:0.47 D5:0.47 B4:0.94
11 | C              | E5:1.41 G5:0.47 C5:1.88
12 | Cm             | Eb5:1.41 G5:0.47 C5:1.88
13 | G/D            | D5:0.47 B4:0.47 D5:0.47 G5:0.47 B4:1.88
14 | D7             | C5:0.47 A4:0.47 C5:0.47 F#5:0.47 A4:1.88
15 | G              | G4:0.94 B4:0.94 D5:0.94 B4:0.94
16 | G              | G4:1.88
```

#### The College, which is a Kommandatura, late (`place_college:late`): Eb major, 80 a minute, 4/4

```
 1 | Eb             | Eb4:0.94 Bb4:1.41 Ab4:0.47 C5:0.94
 2 | Ab             | C5:1.88 Ab4:1.88
 3 | Bb7            | D5:1.41 C5:0.47 Bb4:0.94 F4:0.94
 4 | Eb             | G4:2.82
 5 | Cm             | G4:0.94 Eb5:1.41 D5:0.47 C5:0.94
 6 | F7             | A4:1.88 C5:1.88
 7 | Bb             | F5:1.41 Eb5:0.47 D5:0.94 Bb4:0.94
 8 | Bb7            | Ab4:1.88 F4:1.88
 9 | Eb             | Eb4:0.94 Bb4:1.41 Ab4:0.47 C5:0.94
10 | Ab             | Eb5:1.88 C5:1.88
11 | Gm7            | Bb4:1.41 C5:0.47 D5:0.94 F5:0.94
12 | Cm             | Eb5:1.88 G4:1.88
13 | Fm7            | Ab4:0.94 C5:0.94 Eb5:0.94 Ab5:0.94
14 | Bb7            | F5:1.41 D5:0.47 Bb4:1.88
15 | Eb             | G4:0.94 Bb4:0.94 Eb5:1.41
16 | Eb             | Eb5:0.94
```

#### The castle at the mouth, late (`place_castle:late`): D minor, 64 a minute, 4/4

```
 1 | Dm             | A4:1.88 D5:0.94 E5:0.94
 2 | C              | E5:1.88 C5:1.88
 3 | Bb             | D5:1.41 C5:0.47 Bb4:1.88
 4 | A7             | C#5:2.82
 5 | Dm             | F5:1.88 E5:0.94 D5:0.94
 6 | F              | C5:1.88 A4:1.88
 7 | Gm             | Bb4:1.41 D5:0.47 G5:1.88
 8 | A7             | E5:1.88 C#5:1.88
 9 | Bb             | D5:1.88 F5:1.88
10 | C              | G5:1.41 F5:0.47 E5:1.88
11 | F              | F5:0.94 C5:0.94 A4:1.88
12 | Dm             | D5:2.82
13 | Gm             | Bb4:0.94 D5:0.94 G5:0.94 F5:0.94
14 | A7sus4 A7      | D5:1.88 C#5:1.88
15 | Dm             | D5:3.76
16 | Dm             | rest
```

#### Old Mill Creek and the fields, late (`place_creek:late`): D major, 64 a minute, 4/4

```
 1 | D              | F#4:1.41 A4:0.47 D5:1.88
 2 | D              | E5:0.47 D5:0.47 A4:0.47 F#4:1.88
 3 | G              | G4:1.41 B4:0.47 D5:1.88
 4 | D              | A4:2.82
 5 | Bm7            | B4:1.41 D5:0.47 F#5:1.88
 6 | Em7            | E5:0.47 D5:0.47 B4:0.47 G4:0.47 B4:1.88
 7 | A7             | C#5:1.41 E5:0.47 A4:1.88
 8 | A7             | G4:2.82
 9 | D              | F#4:1.41 A4:0.47 D5:0.94 F#5:0.94
10 | D              | A5:1.88 F#5:1.88
11 | G              | G5:1.41 F#5:0.47 D5:1.88
12 | Gm6            | E5:1.41 D5:0.47 Bb4:1.88
13 | D/A            | A4:0.94 D5:0.94 F#5:1.88
14 | A7             | E5:1.88 C#5:1.88
15 | D              | D5:3.76
16 | D              | rest
```

#### The Range, and the cruiser in it, late (`place_range:late`): A minor, 83 a minute, 4/4

```
 1 | Am             | A4:1.41 E4:0.47 A4:0.47 C5:0.47 E5:0.94
 2 | Am             | D5:0.47 C5:0.47 A4:0.47 E5:1.88
 3 | G              | D5:1.41 B4:0.47 G4:0.47 B4:0.47 D5:0.94
 4 | G              | A4:0.47 B4:0.47 D5:0.47 G5:1.88
 5 | F              | F5:1.41 C5:0.47 A4:0.47 C5:0.47 F5:0.94
 6 | F              | A5:1.88 F5:1.88
 7 | E7             | E5:1.41 D5:0.47 B4:0.47 D5:0.47 E5:0.94
 8 | E7             | Ab4:2.82
 9 | Am             | E5:1.41 C5:0.47 A4:0.47 C5:0.47 E5:0.94
10 | C              | G5:1.88 E5:1.88
11 | G              | D5:1.41 B4:0.47 G5:1.88
12 | D              | F#5:1.41 D5:0.47 A5:1.88
13 | F              | C5:0.47 F5:0.47 A5:0.47 F5:0.47 C5:1.88
14 | E7             | B4:0.47 E5:0.47 Ab5:0.47 E5:0.47 B4:1.88
15 | Am             | A4:0.94 C5:0.94 E5:0.94 C5:0.94
16 | Am             | A4:1.88
```

#### Sandquay and Noss: the yards, late (`place_yard:late`): F major, 86 a minute, 4/4

```
 1 | F7             | C5:1.41 A4:0.47 F4:1.88
 2 | F7             | C5:0.47 Eb5:0.47 C5:0.47 A4:1.88
 3 | Bb7            | D5:1.41 Bb4:0.47 F5:0.94 D5:0.94
 4 | F7             | C5:0.47 A4:0.47 F4:0.47 A4:0.47 C5:1.88
 5 | F7             | F5:0.47 Eb5:0.47 C5:0.47 F5:1.88
 6 | Dm7            | D5:1.41 C5:0.47 A4:1.88
 7 | Gm7            | Bb4:0.47 D5:0.47 F5:0.47 D5:0.47 G5:1.88
 8 | C7             | E5:0.94 C5:0.94 G4:1.88
 9 | F7             | A4:0.47 C5:0.47 F5:0.47 C5:0.47 Eb5:1.88
10 | F7             | C5:1.41 A4:0.47 F4:1.88
11 | Bb7            | D5:0.47 F5:0.47 Ab5:0.47 F5:0.47 D5:1.88
12 | Bdim7          | D5:1.41 F5:0.47 Ab5:1.88
13 | F/C            | A5:1.41 F5:0.47 C5:1.88
14 | Gm7 C7         | Bb4:0.94 D5:0.94 E5:0.94 G5:0.94
15 | F7             | F5:0.47 Eb5:0.47 C5:0.47 A4:0.47 F4:1.88
16 | F7             | rest
```

#### The review: File 9, brought home (`results_m9`): E major, 96 a minute, 4/4

```
 1 | Em             | E4:0.94 B4:1.41 A4:0.47 G4:0.94
 2 | D              | F#4:0.94 A4:0.94 D5:1.88
 3 | C              | E5:1.41 D5:0.47 C5:1.88
 4 | B7             | B4:2.82 Eb5:0.94
 5 | E6             | E5:0.47 B4:0.47 C#5:0.47 F#5:1.41 E5:0.94
 6 | A6             | C#5:1.88 E5:1.88
 7 | F#m7 B7        | A4:0.94 C#5:0.94 Eb5:0.94 F#5:0.94
 8 | E69            | E5:3.76
```

#### The review: carried off by the 07.05 (`results_carried`): C major, 112 a minute, 4/4

```
 1 | C              | E4:1.41 G4:0.47 C5:1.88
 2 | C              | D5:0.47 C5:0.47 G4:0.47 E5:1.88
 3 | F              | F5:1.41 C5:0.47 A4:1.88
 4 | C              | G4:2.82
 5 | Am             | C5:1.41 E5:0.47 A4:1.88
 6 | D7             | F#4:0.94 A4:0.94 C5:1.88
 7 | G7             | B4:1.41 D5:0.47 G4:1.88
 8 | G7             | G4:0.94 B4:0.94 F5:1.88
 9 | C              | E5:1.88 C5:1.88
10 | C              | rest
```

#### The credits: everybody (`credits`): Bb major, 116 a minute, 4/4

```
 1 | Bb             | rest
 2 | Bb             | rest
 3 | Bb7            | rest
 4 | F7             | rest
 5 | Bb6            | Bb4:0.47 F4:0.47 G4:0.47 C5:1.41
 6 | Gm7            | Bb4:2.82
 7 | F6/C           | C5:0.47 G4:0.47 A4:0.47 D5:1.41
 8 | F7             | C5:0.94 A4:0.94 F4:0.94
 9 | Bb6            | Bb4:0.47 F4:0.47 G4:0.47 C5:0.47 D5:0.47 Eb5:0.47
10 | Eb             | G5:2.82 F5:0.94
11 | Cm7 F7         | Eb5:0.94 D5:0.94 C5:0.94 A4:0.94
12 | Bb             | Bb4:1.88
13 | Bb6            | Bb4:0.47 F4:0.47 G4:0.47 C5:1.41
14 | Gm7            | Bb4:2.82
15 | F6/C           | C5:0.47 G4:0.47 A4:0.47 D5:1.41
16 | F7             | C5:0.94 A4:0.94 F4:0.94
```

#### The wireless: a beat number, approved in error (`radio_beat`): A major, 138 a minute, 4/4

```
 1 | A              | A4:0.47 C#5:0.47 E5:0.47 C#5:0.47 A4:1.88
 2 | G              | G4:0.47 B4:0.47 D5:0.47 B4:0.47 G4:1.88
 3 | D              | D5:0.47 F#5:0.47 A5:0.47 F#5:0.47 D5:1.88
 4 | E7             | E5:0.94 D5:0.94 B4:1.88
 5 | A              | E5:1.41 E5:0.47 C#5:0.47 E5:0.47 A4:0.94
 6 | G              | D5:1.41 B4:0.47 G4:1.88
 7 | D              | F#5:1.41 E5:0.47 D5:0.47 A4:0.47 D5:0.94
 8 | A              | C#5:2.82
 9 | A              | E5:1.41 E5:0.47 C#5:0.47 E5:0.47 A5:0.94
10 | F#m            | A5:1.41 F#5:0.47 C#5:1.88
11 | D              | D5:0.47 F#5:0.47 A5:0.47 F#5:0.47 D5:1.88
12 | E7             | B4:0.94 D5:0.94 Ab4:1.88
13 | A              | E5:1.41 E5:0.47 C#5:0.47 E5:0.47 A4:0.94
14 | G              | D5:1.41 B4:0.47 G4:1.88
15 | D              | F#5:1.41 E5:0.47 D5:0.47 A4:0.47 D5:0.94
16 | A              | C#5:2.82
```

#### The wireless: “Tractors of the Dart Valley”, a polka (`radio_polka`): G major, 116 a minute, 4/4

```
 1 | G              | B4:0.47 D5:0.47 G5:0.47 D5:0.47 B4:0.94 D5:0.94
 2 | G              | G5:0.94 B4:0.94 D5:1.88
 3 | D7             | C5:0.47 D5:0.47 F#5:0.47 D5:0.47 C5:0.94 A4:0.94
 4 | D7             | F#5:0.94 A4:0.94 D5:1.88
 5 | D7             | A4:0.47 C5:0.47 D5:0.47 F#5:0.47 A5:0.94 F#5:0.94
 6 | D7             | C5:1.41 B4:0.47 A4:0.94 C5:0.94
 7 | G              | B4:0.47 D5:0.47 G5:0.47 D5:0.47 B4:1.88
 8 | G              | G4:1.88
 9 | G              | B4:0.47 C5:0.47 D5:0.47 E5:0.47 D5:0.94 B4:0.94
10 | G              | G5:1.41 F#5:0.47 D5:1.88
11 | C              | E5:0.47 G5:0.47 C5:0.47 E5:0.47 G5:0.94 E5:0.94
12 | C              | C5:0.94 E5:0.94 G4:1.88
13 | D7             | F#4:0.47 A4:0.47 D5:0.47 A4:0.47 C5:0.94 A4:0.94
14 | D7             | F#5:1.41 E5:0.47 D5:0.94 C5:0.94
15 | G              | B4:0.47 D5:0.47 G5:0.47 B5:0.47 D5:0.94 B4:0.94
16 | G              | G4:1.88
```

#### The wireless: for those at sea, an organ (`radio_late`): Eb major, 88 a minute, 4/4

```
 1 | Ebmaj7         | G4:1.41 Bb4:0.47 D5:1.88
 2 | Cm7            | Eb5:1.41 D5:0.47 C5:1.88
 3 | Fm7            | Ab4:1.41 C5:0.47 Eb5:1.88
 4 | Bb7            | D5:2.82
 5 | Gm7            | D5:1.41 F5:0.47 Bb4:1.88
 6 | Cm7            | C5:1.41 Eb5:0.47 G4:1.88
 7 | Fm7 Bb7        | Ab4:0.94 C5:0.94 D5:0.94 F5:0.94
 8 | Eb6            | Eb5:2.82
 9 | Ebmaj7         | G5:1.41 F5:0.47 D5:1.88
10 | Cm7            | Eb5:1.41 D5:0.47 C5:1.88
11 | Fm7            | C5:0.47 Eb5:0.47 Ab5:0.47 G5:0.47 F5:1.88
12 | Bb7            | D5:2.82
13 | Gm7            | Bb4:1.41 D5:0.47 F5:1.88
14 | Cm7            | G5:1.41 Eb5:0.47 C5:1.88
15 | Fm7 Bb7        | F5:0.94 Ab4:0.94 Bb4:0.94 D5:0.94
16 | Eb6            | Eb5:2.82
```

#### Trouble, in F major (`tension:m1`): F minor, 104 a minute, 4/4

```
 1 | Dm             | rest
 2 | Bb/C           | F5:0.47 C5:0.47 C#5:1.41
 3 | Bb             | rest
 4 | A7             | E5:0.47 C5:0.47 C#5:0.94 C5:0.94
 5 | Dm             | C5:3.76
 6 | Bb/C           | F5:0.47 C5:0.47 C#5:1.41
 7 | Bb             | rest
 8 | A7             | G5:0.47 E5:0.47 G5:1.88
 9 | Dm             | F5:0.47 C5:0.47 C#5:0.94 C5:0.94
10 | Gm6            | rest
11 | Dm/F           | Ab5:0.47 F5:0.47 C5:1.88
12 | A7             | G5:0.47 E5:0.47 C5:0.47 E5:0.47 G5:1.88
13 | Dm             | Ab5:1.41 G5:0.47 F5:1.88
14 | Gm6            | rest
15 | Eb             | F#5:0.47 F5:0.47 C#5:1.88
16 | A7             | E5:2.82
```

## Next

- Nobody here has heard any of it. The first thing to do is to listen to the reel, and then to `m9out`, `tension-m1-rung3` and `radio_beat`: the balance between instruments, the modelled organs and the room were set by measurement only.
- The levels follow the brief's rule (10 LU under a typical effect). If the music is too shy in play, raise `SCORE_TRIM_DB` in `music/player.ts` (one number), not the default volume (D150).
- File 2's band, the balalaikas and the wirelesses are placed in space by the sound's stage (`audio.ts` `placeMusic`; docs/sound/effects.md, "Music in the world"): how loud each is goes by its nearness here, and which way, what stands between and the hall by the stage.
- The wirelesses are heard and not drawn.
- The film (O-77) was cut to the old score (`tools/promo/README.md`).
