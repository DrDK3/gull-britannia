# The music of Gull Britannia

Agent overture, 29 December 2026 (O-127). The owner: "The current soundtrack feels dated, weak and underwhelming compared with the visual quality and overall polish of the game. I want the audio to feel like it belongs in a premium, modern game." The score was notes that the browser played on models of instruments. It is now composed and produced beforehand, from whole libraries of recorded instruments, and shipped as finished audio; the game plays it by sections and layers that follow the player.

Nobody who made it can hear. Everything said of its sound here is a measurement, and the owner's ear is the judge.

## The pieces

| Piece | Key | A minute | Long | What it is |
| --- | --- | ---: | --- | --- |
| The main theme (`theme`) | G minor to B-flat, then a tone up | 116, swung | 72 bars (2 min 29), round and round | Section G's motif three times, each reaching further; a long-breathed second strain; the garrison for a bridge, with the gull round its ears; home a tone higher. Electric guitar, double bass, kit, vibraphone, tenor and alto saxophones, trumpets (open, straight mute, harmon), trombones, horn, tuba, strings, flute, clarinet, piccolo, bassoon, piano, harp, glockenspiel, timpani |
| The day suite (`day`) | F and D minor | 100 | six sections of 16 bars (38 s each) | `amble` and `sidle` bare, without a tune; `errand`, `gossip`, `washing`, `lookout` with one. The theme glimpsed, never stated |
| The night suite (`night`) | D minor and G minor | five beats in the day's own bar | six of 16 bars (38 s each) | `lamps` and `watch` bare; `cat`, `tide`, `moon`, `ledger` with a tune. Bowed vibraphone, wine glasses, harpsichord, low winds, brushes |
| Trouble (`x1` to `y3`, `n1` to `m3`) | each suite's two sets of changes | the suite's | 16 bars each | three layers for either set: a pulse; bass, kit and guitar; brass, strings and timpani |
| The action (`action`) | D minor | 140, straight | 60 bars (1 min 43), round | the theme with the garrison behind it; may be left at the end of any four bars |
| The stings (`stings`) | the five notes F G A C D | 100 | thirteen, 1 to 5 s | an order done, a delivery, a tag, an order stamped, an award, seen, lost, a rung up (three) and down, a file done, a file compromised |
| The end sheets (`ends`) | B-flat; G minor | 116; 80 | 12 bars (25 s); 8 bars (24 s) | `won`: the theme's second strain and tail, once; `lost`: the garrison's motif alone, a form being filled in |

| The briefing sheet (`briefing`) | C minor | 92, swung | 32 bars (1 min 23), round | the office at half past eight: a typewriter, brushes, a bass, a clarinet reading out Section G's motif as item one. Every other bar of the tune is left for the reader |
| Each file (`m1` to `m9`): `open` | F, B-flat, D minor, D minor, G minor, G minor, F, D minor, B-flat | 112, 108, 86, 125 in five, 138 in three, 92, 132, 84, 80 | 12 or 16 bars (21 to 36 s) | a tune that is the file's and no other's, whole and in front. 1: guitar and clarinet, light-fingered. 2: a parade, and something overhead. 3: a tenor saxophone at low tide. 4: a bell under water and muted brass, in fives. 5: a waltz. 6: the gale, for strings. 7: a tea dance. 8: cellos and a drum in the wall. 9: a dance band across the water |
| The same: `own` | one of its suite's two sets of changes | the suite's | 16 bars (38 s) | the same tune as a section of the suite |
| Free flight (`free/open`) | F | 120 | 16 bars (32 s) | what it is to be a gull with nothing on its file: strings, horn, trumpet |
| Free flight's places (`places`) | F and D minor | 100 | seven sections of 16 bars (38 s) | below |
| The evening (`places/evening`) | F | 84 | 16 bars (46 s) | once, as the light goes and the day's suite gives way to the night's |
| The epilogue (`epilogue`) | B-flat | 72 | 22 bars (1 min 13) | an upright piano finds the theme's tune by itself; strings; the garrison's motif in the major on one horn, and a flute that answers it with Section G's |
| The credits (`credits`) | G minor, F, B-flat, D minor; a tone up | 116 | 96 bars (3 min 19) | everybody once more: the theme, the files' tunes handed round in the order they were met, the garrison with a gull about its ears, the shout, both motifs at once, and the office alone to put the file away |

**The places** are meant to be known with the eyes shut, within two bars: who leads, how high, and what keeps time.

| Place | Leads | Keeps time | Its first two bars: centre of the sound; attacks a second |
| --- | --- | --- | --- |
| The town and the cove | an upright piano in octaves, a clarinet answering | plucked strings, bongos | 355 Hz; 7.9 |
| Kingswear | an alto saxophone, later a horn | brushes as a train on its rails | 226 Hz; 6.7 |
| The College | one horn over trombones | a side drum, solemn | 403 Hz; 2.7 |
| The castle | cellos, low; an oboe far off | a drum in the wall | 198 Hz; 4.4 |
| The creek | a flute | a harp | 254 Hz; 4.6 |
| The Range | high violins, a horn below | a slow surge, kettledrums | 315 Hz; 2.9 |
| The yard | tenor saxophone and trombone by turns | a hammer and a mallet | 218 Hz; 6.7 |

None of the seven has a bell, a wireless or a voice in it: those are the scene's, and draw the player on. In each, what lies between 1 and 4 kHz, where such a sound is known, is 14 dB or more under the whole.

**The two motifs are kept**, so the game still sounds like one score. Section G's: 1 5 6 2 · 1, three quick notes and a lean on the second that falls home. The garrison's: 1 5 4 ♭6 5, mock-solemn and fond.

**How it is made.** `tools/score/`: the parts are written in note names (`pieces/`); each player has a seeded hand (where it sits against the beat, its touch, never the same recording twice running: `studio/player.py`); each note is a recording, tuned, trimmed and levelled by measurement (`library.py`); every player has a place in one modelled studio, with a plate, a hall and a guitar's spring (`rooms.py`); faders are set to a loudness written down, groups are compressed, and the master has a bus compressor and a limiter (`desk.py`). `tools/score/setup.md` has the sets and the one command.

## When music plays

It replaces "punctuation, not wallpaper" (O-78, D149, D502), at the owner's request. The rule is `score.ts`; `tests/gull/scorePlayer.test.ts` plays it through.

- **Play has a suite**, by the file's hour (`SUITE_OF`; free flight's by the hour it is, and it changes with it). A section of 38 s, then a rest of 5 to 9 bars (12 to 22 s); after every third, 15 to 19 bars (36 to 46 s). So there is music for 60 to 70 per cent of play, and never all of it. It begins after the briefing, on a bar.
- **No section is heard twice in six minutes while another is unheard**, and the next is on the other set of changes where it can be. A file's own section is the first with a tune, and then takes its turn. In free flight a place has a section of its own by day and one of the night suite's it would like after dark (`PLACE_WISH`), and it is the next to be heard.
- **A file opens with its own opening**, at its Ready slip, once (`MusicPlayer.opening`: not again within six minutes, for a file taken again; not at all if it has not come within 10 s). It is whole if nobody speaks. A lesson, a warning or the ladder sends it off by the end of the four bars it is in, faded over what is left of them and never over fewer than two.
- **Free flight's evening** is heard once, at the next rest after the hour turns late, by someone who has been flying for a minute.
- **A lesson's prompt, a warning or a turn still to be said** holds the tunes back: only the two bare sections may begin (`giveWay`). How far the music also steps down is the mix's (`MIX`, `stage/states.ts`).
- **The alert ladder** lays its layers over the section that is playing, or one that begins at once, in step to the sample; each comes in over a bar, and goes over two when the ladder has been down for 2 s. The rungs have a sting on the beat.
- **The action** takes over at the ladder's top in Files 6, 7 and 9 (`ACTION`) and is File 9's way out. It comes in at a bar line and leaves at the end of a phrase of four.
- **After a file's turn** (`TURNS`, `scoreWatch.ts`) the section ends and ten bars are left quiet.
- **The title**: the theme, twice round, then a minute's rest. **An end sheet**: the sting of how it went, then its own piece, whose first beat is the one after the sting's last bar; once, and then nothing. After the last file: seven seconds of river, the epilogue, and the credits, once round and then a minute's rest.
- **The briefing sheet** has its own piece, twice round and a minute's rest. What was playing goes on until it has come, so choosing a file never makes a hole. What the file will want is fetched behind it.
- **A band in the scene has the floor**: File 2's parade, the bandstand's balalaikas and the four wirelesses are still played live from written notes (`music/scene.ts`, `cues.ts`), because they stand somewhere, falter when the gull is among them, and are seen to play in time (`folkMoment`, `bandPlay.ts`). The score is faded out under them. The drums, guitar, bass and brass of those bands are recorded notes (1.1 MB, `tools/music/pack-notes.ts`).
- **With the music off** the stings are refused, and the effect of the same name is heard.

## The player

`music/player.ts` schedules, `shelf.ts` fetches and decodes, `manifest.ts` says what is where. Each piece is one file in Opus and one in MP3; within it each section is cut on bar lines into parts of four bars, coded separately, so that a part is decoded a few seconds before it is wanted and forgotten after.

- **Seamless by construction.** A coded file's length is not trusted. Every part begins with a mark, a 4 ms burst of 3 kHz that is never played; the player finds it in what was decoded and counts from it, so a coder's delay does not matter. Parts overlap by 12 ms, the fade out of one and the fade in of the next adding up to the music as it was. A loop is the same thing done again: the last bar's ringing is a tail that lies over the next beginning.
- **Everything is on the audio clock**, 2.5 s ahead (6 s from the first part that came late), at bar lines worked out from the beginning, so nothing drifts. A page too busy to ask in time joins a part late, at the right place in it, eased in.
- **Opus first, MP3 if it cannot be decoded.** The browser is asked first; if the first part will not decode, the piece is fetched again as MP3 and Opus is not tried again (`scorePlayer.test.ts` forces it).
- **Loading.** Nothing is asked for until sound is unlocked, after the title is up: by the player's first press anywhere with `mixdown`'s `ui/sounds.ts`, by the press on a file's briefing without it. Then the theme and the stings; on a briefing sheet its music, the file's own piece and its suite; once the file is entered its places (free flight), its action if it has one, and the end sheets; the epilogue with File 6, and the credits with the epilogue. A piece that has not come is not heard, and comes in on a bar when it has. **Where the browser asks for data to be spared** nothing of the score is fetched: the stings are the effects of the same name, and the bands in the scene play on their models.

## Measured

### The joins

`tools/score/seam.ts` plays the shipped files through the game's own player on a mixer in Node and compares what comes out with the master, bar for bar, over ten rounds of the theme (180 joins). (`PIECE=briefing`, `credits` for the others.) The difference is what a coder does to music, so what counts is whether a join has more of it than the middle of a part.

| | Theme, Opus | MP3 | Briefing, Opus | MP3 | Credits, Opus | MP3 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rounds; joins | 10; 180 | 10; 180 | 6; 48 | 6; 48 | 2; 48 | 2; 48 |
| Difference from the master under 1.5 kHz, worst join | -14.7 dB | -12.5 dB | -19.7 dB | -22.0 dB | -13.4 dB | -14.7 dB |
| The same, worst place inside a part | -9.9 dB | -18.8 dB | -12.4 dB | -17.6 dB | -11.5 dB | -18.2 dB |
| Level against the master at a join (low, middle, high band), at most | 0.9, 0.5, 1.7 dB | 0.6, 0.7, 2.8 dB | 0.3, 0.5, 0.8 dB | 0.5, 0.5, 0.7 dB | 0.5, 0.5, 1.4 dB | 0.6, 0.8, 4.1 dB |
| The same inside a part | 0.6, 0.7, 1.8 dB | 0.8, 0.7, 3.0 dB | 0.6, 0.8, 1.6 dB | 0.7, 0.8, 3.8 dB | 0.8, 0.5, 1.6 dB | 0.6, 1.0, 3.8 dB |
| Off its place, at most (samples) | 0.52 | 0.20 | 0.65 | 0.08 | 0.29 | 0.07 |

In Opus no join is as far from the master as the worst place inside a part. In the MP3 fallback, whose rate came down in stage 2, the theme's and the credits' worst joins are 3 to 6 dB further from it than the worst place inside, with the level still within 0.8 dB under 6 kHz.

Ten changes of section in the suites (`changes.py`), against 163 bar lines inside sections: the level moves by 4.6 dB across the line at the middle and 6.4 at most (inside 3.1 and 8.9); the sharpest bend between samples is 0.20 (inside 0.94), so there is no click; the quietest 20 ms about the line is 5.3 dB down at the middle and 10.2 at most (inside 5.2 and 12.2), so there is no hole.

### At the output

`PORT=5450 node tools/measure-sound.cjs`: the shipped files decoded by a browser, through the master chain at the default volumes (master 0.8, music 0.6), the mix calm, the music alone. `SCORE_TRIM_DB` is 8.2 and the bus has no share of its own (`MUSIC_BUS_SHARE` 1). Before, a file's tune came out near -41 LUFS.

| | Integrated | True peak | Asked |
| --- | ---: | ---: | --- |
| The theme, its first 100 s (its first 40 s, the quiet opening) | -19.9 (-21.4) LUFS | -4.5 dBTP | -19 ±1, under -3 |
| An end sheet, `won`; `lost` | -19.0; -18.9 | -4.7; -5.9 | -19 ±1, under -3 |
| The files' nine openings and free flight's, whole | -19.1 to -18.9 | at most -4.6 | -19 ±1, under -3 |
| The credits, whole | -19.0 | -4.4 | -19 ±1, under -3 |
| The epilogue, whole; the evening | -19.9; -20.9 | -6.5; -9.6 | |
| The briefing sheet, whole | -23.0 | -5.4 | |
| The files' own sections; the places | -26.1 to -25.9; -26.0 to -25.9 | at most -9.4 | -26 ±1.5, under -6 |
| A file's own section with all three | -21.1 to -21.0 | at most -4.7 | -21 ±1.5, under -4 |
| The day suite; the night suite, calm | -25.9; -26.2 | -11.5; -10.6 | -26 ±1.5, under -6 |
| With one layer of trouble, day; night | -25.1; -25.4 | -11.1; -10.9 | |
| With two | -22.7; -22.8 | -7.5; -6.4 | |
| With all three | -21.1; -21.1 | -5.8; -6.0 | -21 ±1.5, under -4 |
| The action | -20.1 | -4.7 | |
| The stings, loudest 400 ms, softest to loudest | -18.1 to -16.9 | at most -5.2 | -17 ±1.5, under -3 |
| File 2's band, beside it | -25.1 | -13.6 | |
| The band beside the bandstand (as it was: D162) | -21.1 | -9.1 | |

### The masters

`tools/score/measure.py`. A layer is measured alone, so what it is made of (a drum, a low string) stands out of any smooth curve; what is heard is a section with its layers, and the sections are the rows to read. "Step" is the sharpest step between two samples against the music round it (7 at the most, on a drum's stroke). Pictures of each are in `pictures/`.

| Master | Length (s) | LUFS | LRA (LU) | True peak (dBTP) | Loudest 0.4 s | Crest (dB) | Under 120 Hz | its sides (dB) | L with R, whole and worst | In one ear (LU) | 2–5 kHz (dB) | Step | Bands over the curve by 4 dB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| action | 107.1 | -17.0 | 4.2 | -1.9 | -14.1 | 18.1 | 14 % | -22 | 0.65, 0.31 | -1.0 | +0.6 | 7 | none |
| briefing | 87.7 | -20.0 | 2.2 | -2.5 | -17.2 | 20.1 | 27 % | -26 | 0.75, 0.26 | -0.7 | +1.2 | 3 | none |
| credits | 203.9 | -16.0 | 5.6 | -1.6 | -11.8 | 17.6 | 12 % | -22 | 0.56, -0.23 | -1.3 | +1.3 | 6 | none |
| day-amble | 42.2 | -23.0 | 1.1 | -7.0 | -20.6 | 18.3 | 53 % | -31 | 0.88, -0.22 | -0.4 | +1.4 | 2 | none |
| day-errand | 42.2 | -23.0 | 1.5 | -9.1 | -20.8 | 16.3 | 36 % | -25 | 0.80, 0.19 | -0.6 | -1.0 | 2 | 500 Hz +4.4 |
| day-gossip | 42.2 | -23.0 | 0.8 | -7.2 | -20.5 | 18.2 | 44 % | -26 | 0.76, 0.32 | -0.7 | +0.5 | 3 | 630 Hz +4.3 |
| day-lookout | 42.2 | -23.0 | 1.2 | -8.7 | -21.1 | 16.1 | 45 % | -29 | 0.77, 0.11 | -0.8 | +1.3 | 3 | none |
| day-sidle | 42.2 | -23.0 | 1.2 | -7.3 | -20.1 | 17.9 | 45 % | -27 | 0.81, -0.41 | -0.5 | -1.3 | 3 | 315 Hz +5.8 |
| day-washing | 42.2 | -23.0 | 1.3 | -9.8 | -20.7 | 16.2 | 32 % | -29 | 0.62, 0.08 | -1.2 | +3.0 | 3 | none |
| day-x1 | 42.2 | -28.5 | 1.9 | -13.2 | -24.8 | 18.1 | 15 % | -15 | 0.52, 0.08 | -1.4 | +1.5 | 2 | 50 Hz +5.1, 100 Hz +8.7, 125 Hz +5.6 |
| day-x2 | 42.2 | -23.5 | 0.9 | -6.9 | -19.8 | 18.9 | 37 % | -28 | 0.82, 0.65 | -0.6 | +3.2 | 3 | 80 Hz +4.4 |
| day-x3 | 42.2 | -23.0 | 3.8 | -7.5 | -16.5 | 19.2 | 4 % | -10 | 0.40, -0.10 | -1.7 | +1.3 | 6 | 80 Hz +9.0, 100 Hz +9.4, 125 Hz +9.0, 160 Hz +5.0 |
| day-y1 | 42.2 | -28.5 | 1.3 | -13.5 | -25.0 | 18.0 | 13 % | -14 | 0.51, -0.16 | -1.4 | +1.6 | 2 | 100 Hz +9.4, 125 Hz +5.7, 160 Hz +4.4, 315 Hz +4.5 |
| day-y2 | 42.2 | -23.5 | 0.9 | -6.9 | -20.4 | 18.9 | 36 % | -27 | 0.81, 0.53 | -0.6 | +3.0 | 2 | 80 Hz +4.3 |
| day-y3 | 42.2 | -23.0 | 3.5 | -7.5 | -16.6 | 18.9 | 1 % | -9 | 0.39, -0.33 | -1.7 | +1.1 | 6 | 80 Hz +7.8, 100 Hz +6.1, 125 Hz +6.7, 160 Hz +5.8, 200 Hz +4.6 |
| ends-lost | 29.2 | -16.0 | 2.3 | -2.0 | -13.7 | 17.1 | 4 % | -12 | 0.52, -0.06 | -1.2 | +1.5 | 2 | 100 Hz +4.4, 630 Hz +6.0, 10000 Hz +4.8 |
| ends-won | 30.1 | -16.0 | 3.7 | -1.6 | -13.6 | 18.2 | 14 % | -27 | 0.54, 0.06 | -1.4 | +3.0 | 6 | none |
| epilogue | 80.6 | -17.0 | 5.7 | -4.3 | -12.5 | 15.9 | 6 % | -15 | 0.34, -0.57 | -1.8 | +4.5 | 2 | 63 Hz +5.9 |
| free-evening | 51.0 | -18.0 | 2.0 | -6.2 | -15.1 | 14.9 | 6 % | -16 | 0.33, -0.27 | -1.8 | +1.7 | 2 | 63 Hz +4.5 |
| free-open | 37.2 | -16.0 | 1.5 | -1.7 | -14.2 | 17.9 | 14 % | -28 | 0.44, 0.03 | -1.7 | +3.0 | 2 | none |
| m1-open | 31.0 | -16.1 | 3.2 | -1.7 | -12.6 | 17.9 | 22 % | -31 | 0.71, 0.17 | -0.9 | +0.4 | 4 | none |
| m1-own | 42.2 | -23.0 | 1.6 | -8.2 | -21.1 | 17.2 | 44 % | -31 | 0.81, 0.61 | -0.6 | +0.6 | 4 | none |
| m2-open | 31.9 | -16.0 | 1.6 | -1.7 | -12.6 | 17.9 | 4 % | -13 | 0.64, 0.24 | -1.0 | -0.9 | 4 | 80 Hz +5.4, 125 Hz +5.4, 630 Hz +4.2 |
| m2-own | 42.2 | -23.0 | 1.7 | -8.6 | -20.9 | 17.5 | 13 % | -21 | 0.73, 0.07 | -0.7 | -3.8 | 3 | 630 Hz +4.6, 10000 Hz +4.9 |
| m3-open | 38.7 | -16.0 | 1.2 | -2.8 | -13.3 | 16.5 | 22 % | -26 | 0.58, -0.01 | -1.4 | +3.2 | 3 | none |
| m3-own | 42.2 | -23.0 | 1.7 | -9.0 | -20.8 | 16.6 | 41 % | -30 | 0.79, -0.01 | -0.6 | +1.4 | 2 | none |
| m4-open | 34.0 | -16.0 | 2.7 | -1.7 | -13.6 | 18.4 | 16 % | -21 | 0.59, -0.33 | -1.1 | +0.6 | 3 | 1250 Hz +4.7 |
| m4-own | 42.2 | -23.0 | 1.0 | -8.6 | -20.8 | 16.8 | 30 % | -24 | 0.75, 0.27 | -0.7 | -3.5 | 6 | 630 Hz +7.1, 800 Hz +6.8, 10000 Hz +5.1 |
| m5-open | 26.1 | -16.0 | 2.4 | -4.2 | -14.3 | 15.5 | 8 % | -18 | 0.51, 0.15 | -1.3 | +1.6 | 2 | none |
| m5-own | 42.2 | -23.0 | 1.7 | -8.2 | -20.0 | 17.2 | 32 % | -24 | 0.75, 0.15 | -0.7 | -1.8 | 2 | 500 Hz +4.3, 630 Hz +5.8, 10000 Hz +4.0 |
| m6-open | 36.6 | -16.0 | 4.2 | -4.0 | -13.1 | 15.5 | 5 % | -13 | 0.35, -0.25 | -1.8 | +3.7 | 3 | 63 Hz +6.9 |
| m6-own | 42.2 | -23.0 | 2.0 | -9.1 | -20.3 | 16.5 | 31 % | -26 | 0.63, 0.13 | -1.1 | +1.9 | 2 | none |
| m7-open | 34.3 | -16.1 | 3.0 | -1.7 | -13.7 | 18.2 | 17 % | -29 | 0.64, 0.16 | -1.1 | +0.0 | 5 | none |
| m7-own | 42.2 | -23.0 | 1.5 | -7.3 | -19.4 | 18.6 | 35 % | -30 | 0.82, -0.21 | -0.5 | -2.7 | 4 | none |
| m8-open | 39.5 | -16.0 | 1.8 | -3.7 | -13.6 | 15.4 | 15 % | -13 | 0.39, -0.27 | -1.7 | +3.0 | 3 | 80 Hz +4.4 |
| m8-own | 42.2 | -23.0 | 1.3 | -8.9 | -20.3 | 16.7 | 18 % | -15 | 0.50, -0.40 | -1.4 | -1.5 | 2 | 630 Hz +4.1, 10000 Hz +5.3 |
| m9-open | 41.2 | -16.0 | 3.1 | -2.0 | -13.3 | 17.3 | 17 % | -31 | 0.51, -0.20 | -1.4 | +1.7 | 3 | 630 Hz +5.0 |
| m9-own | 42.2 | -23.0 | 1.8 | -8.2 | -20.4 | 17.5 | 43 % | -32 | 0.76, 0.06 | -0.8 | +2.4 | 2 | 2500 Hz +4.0 |
| night-cat | 42.2 | -23.0 | 2.2 | -8.7 | -20.4 | 18.1 | 34 % | -24 | 0.79, -0.10 | -0.7 | +3.3 | 3 | 2500 Hz +4.6 |
| night-lamps | 42.2 | -23.0 | 1.2 | -7.5 | -19.8 | 17.8 | 47 % | -30 | 0.84, -0.21 | -0.4 | -0.1 | 2 | 630 Hz +4.1 |
| night-ledger | 42.2 | -23.0 | 1.8 | -7.7 | -20.1 | 17.7 | 35 % | -26 | 0.77, 0.10 | -0.6 | +0.9 | 3 | 500 Hz +4.9, 630 Hz +4.1 |
| night-m1 | 42.2 | -28.5 | 1.7 | -12.8 | -25.1 | 18.6 | 19 % | -16 | 0.52, 0.06 | -1.4 | +1.7 | 2 | 100 Hz +11.4, 125 Hz +4.2 |
| night-m2 | 42.2 | -23.5 | 0.9 | -6.7 | -20.8 | 19.1 | 35 % | -27 | 0.80, 0.64 | -0.6 | +3.1 | 3 | none |
| night-m3 | 42.2 | -23.0 | 4.0 | -6.8 | -17.9 | 19.9 | 3 % | -10 | 0.40, -0.13 | -1.7 | +1.4 | 6 | 80 Hz +6.3, 100 Hz +7.8, 125 Hz +9.6, 160 Hz +5.0, 200 Hz +4.7 |
| night-moon | 42.2 | -23.0 | 1.4 | -8.8 | -20.5 | 17.0 | 34 % | -25 | 0.65, 0.11 | -1.2 | +2.8 | 3 | none |
| night-n1 | 42.2 | -28.5 | 1.7 | -13.4 | -24.2 | 18.1 | 13 % | -14 | 0.49, 0.01 | -1.4 | +1.9 | 2 | 100 Hz +11.7, 125 Hz +5.5, 160 Hz +5.7, 315 Hz +5.2 |
| night-n2 | 42.2 | -23.5 | 1.2 | -7.0 | -20.0 | 18.9 | 34 % | -26 | 0.79, 0.49 | -0.7 | +3.2 | 3 | 80 Hz +4.2 |
| night-n3 | 42.2 | -23.0 | 4.1 | -6.9 | -18.2 | 19.4 | 3 % | -10 | 0.42, -0.16 | -1.6 | +1.5 | 4 | 100 Hz +9.5, 125 Hz +9.8, 160 Hz +7.3, 200 Hz +4.9 |
| night-tide | 42.2 | -23.0 | 1.4 | -9.5 | -20.7 | 16.5 | 29 % | -27 | 0.58, 0.08 | -1.3 | +3.2 | 2 | none |
| night-watch | 42.2 | -23.0 | 1.4 | -6.9 | -19.8 | 18.2 | 43 % | -22 | 0.79, -0.22 | -0.6 | -3.3 | 3 | 630 Hz +4.3, 10000 Hz +4.7 |
| places-castle | 42.2 | -23.0 | 2.0 | -8.9 | -20.7 | 17.0 | 26 % | -18 | 0.48, -0.51 | -1.5 | +5.0 | 2 | 80 Hz +6.2 |
| places-college | 42.2 | -23.0 | 1.1 | -11.0 | -20.9 | 14.8 | 4 % | -11 | 0.51, 0.04 | -1.3 | -0.9 | 2 | 630 Hz +4.8 |
| places-creek | 42.2 | -23.0 | 0.9 | -9.9 | -21.1 | 15.7 | 20 % | -22 | 0.52, 0.13 | -1.3 | +3.5 | 3 | 63 Hz +4.3 |
| places-kingswear | 42.2 | -23.0 | 1.3 | -8.1 | -20.7 | 17.5 | 40 % | -30 | 0.87, 0.33 | -0.3 | -0.6 | 3 | none |
| places-range | 42.2 | -23.0 | 1.6 | -11.8 | -20.7 | 14.7 | 19 % | -15 | 0.37, -0.26 | -1.9 | +5.1 | 2 | 63 Hz +4.0, 80 Hz +7.3, 3150 Hz +4.9 |
| places-town | 42.2 | -23.0 | 1.6 | -9.0 | -19.9 | 17.0 | 11 % | -19 | 0.27, -0.37 | -2.0 | +3.0 | 3 | 63 Hz +5.3 |
| places-yard | 42.2 | -23.0 | 1.1 | -7.7 | -19.9 | 17.9 | 37 % | -29 | 0.73, 0.47 | -0.9 | -0.2 | 3 | 315 Hz +4.4 |
| stings-alert | 5.7 | -19.7 | 22.8 | -2.6 | -14.2 | 24.5 | 17 % | -15 | 0.66, 0.19 | -0.8 | +3.0 | 2 | 80 Hz +11.3, 100 Hz +4.3 |
| stings-complete | 7.4 | -17.2 | 5.0 | -3.5 | -14.0 | 18.3 | 18 % | -24 | 0.74, 0.21 | -0.6 | +1.6 | 7 | 80 Hz +5.2 |
| stings-compromised | 8.7 | -18.0 | 13.4 | -4.3 | -14.0 | 18.2 | 11 % | -12 | 0.54, 0.21 | -1.2 | +2.4 | 3 | 80 Hz +8.7, 10000 Hz +5.0 |
| stings-deliver | 5.7 | -17.5 | 7.8 | -4.0 | -14.0 | 19.5 | 1 % | -10 | 0.58, 0.32 | -1.1 | +5.7 | 2 | 315 Hz +9.1, 400 Hz +5.1, 3150 Hz +4.3 |
| stings-down | 5.7 | -17.9 | 10.1 | -4.6 | -14.0 | 18.6 | 6 % | -18 | 0.63, 0.36 | -0.9 | -3.8 | 3 | 250 Hz +5.4, 315 Hz +11.5, 400 Hz +7.7, 500 Hz +8.3, 800 Hz +8.9, 10000 Hz +7.2 |
| stings-lost | 5.7 | -17.4 | 13.8 | -5.4 | -14.0 | 17.8 | 5 % | -25 | 0.67, 0.00 | -0.9 | -4.1 | 2 | 80 Hz +5.9, 250 Hz +13.9, 315 Hz +15.9, 400 Hz +12.4, 500 Hz +6.4, 8000 Hz +4.7, 10000 Hz +7.7 |
| stings-medal | 8.1 | -16.5 | 12.8 | -5.9 | -14.0 | 15.5 | 0 % | -10 | 0.55, -0.07 | -1.1 | -1.0 | 3 | 125 Hz +10.9, 160 Hz +7.5, 200 Hz +6.5, 250 Hz +4.9, 315 Hz +8.8, 400 Hz +4.1, 8000 Hz +5.2, 10000 Hz +7.0 |
| stings-objective | 5.7 | -16.9 | 17.6 | -3.9 | -14.0 | 20.2 | 7 % | -18 | 0.64, 0.47 | -0.8 | +1.9 | 2 | 80 Hz +12.4, 100 Hz +15.1, 125 Hz +5.2, 160 Hz +6.2, 630 Hz +4.3, 6300 Hz +5.7, 8000 Hz +4.5 |
| stings-orderstamp | 5.7 | -18.2 | 16.5 | -2.7 | -14.5 | 23.6 | 1 % | -10 | 0.61, -0.21 | -1.0 | +1.8 | 3 | 125 Hz +9.3, 160 Hz +9.0, 200 Hz +6.5 |
| stings-tag | 5.7 | -16.9 | 15.6 | -4.4 | -14.0 | 23.3 | 0 % | -11 | 0.14, -0.11 | -2.3 | +0.0 | 2 | 50 Hz +8.8, 250 Hz +10.1, 630 Hz +7.6, 800 Hz +4.4, 1250 Hz +5.5 |
| stings-up1 | 5.7 | -20.4 | 13.0 | -3.5 | -14.0 | 22.0 | 1 % | -10 | 0.49, -0.06 | -1.2 | -0.5 | 2 | 100 Hz +8.8, 125 Hz +8.7, 160 Hz +11.3, 200 Hz +14.5, 315 Hz +7.0, 800 Hz +5.5, 5000 Hz +4.1 |
| stings-up2 | 5.7 | -19.0 | 10.9 | -3.9 | -14.0 | 19.3 | 11 % | -11 | 0.54, 0.31 | -1.4 | -1.3 | 2 | 80 Hz +9.8, 100 Hz +4.6, 125 Hz +7.8, 160 Hz +5.4, 200 Hz +4.2, 800 Hz +6.2 |
| stings-up3 | 5.7 | -19.2 | 9.8 | -3.1 | -14.0 | 21.0 | 4 % | -21 | 0.63, 0.40 | -1.0 | +0.6 | 5 | 80 Hz +8.4, 160 Hz +4.4, 630 Hz +6.4, 800 Hz +4.3 |
| theme | 154.2 | -16.1 | 6.4 | -1.6 | -12.2 | 17.6 | 15 % | -24 | 0.59, 0.06 | -1.2 | +1.4 | 7 | none |

With all three layers in, a suite's master is -18.0 LUFS and its true peak at most -1.7 dBTP. **Tuning**: the median distance of a note from its pitch is 0.6 to 6 cents by piece, the most 56 (a saxophone's slide and the harp's low strings, which are not corrected further). **Time**: the median onset is 1.6 to 6.1 ms from its grid, the most 27 ms, all of it written into the players' hands.

### What it weighs

| MB | Opus | MP3 |
| --- | ---: | ---: |
| The theme | 1.44 | 2.17 |
| The briefing sheet | 0.60 | 0.96 |
| The day suite; the night suite | 2.36; 2.40 | 4.12; 4.05 |
| A file’s own (opening and section), Files 1 to 9 | 0.45 to 0.57 | 0.69 to 0.84 |
| Free flight’s opening; its places and evening | 0.29; 2.11 | 0.41; 3.40 |
| The action; the ends; the stings | 0.58; 0.51; 0.54 | 1.06; 0.69; 0.85 |
| The epilogue; the credits | 0.63; 1.72 | 0.85; 2.64 |
| Everything | 17.84 | 28.25 |

What a file waits for is its own piece and its suite: 2.65 to 2.97 MB, asked for while its briefing is read, and the suite only once for all the files that share it (another file of the same hour: about half a megabyte). The briefing sheet's own music comes before it, once. The ends, the action and the places come while the suite plays.

MP3 is for a browser that will not decode Opus. Its rates were lowered in stage 2 (the theme and the credits 112 and 104 kbit/s, the openings 88, a section 80, a layer 40 to 56): at stage 1's rates the whole would have been about a fifth more. There a file waits for 4.5 to 5.0 MB.

## The tools and their licences

None of them ships. Python 3 (PSF); numpy 2.5.5, scipy 1.18.1, soundfile 0.14.0 (BSD 3-clause; soundfile carries libsndfile, LGPL 2.1), pyloudnorm 0.2.0 (MIT), numba 0.68.1 and llvmlite 0.50.0 (BSD 2-clause; LLVM, Apache 2.0 with exception), cffi 2.1.1 (MIT-0), pycparser 3.12 (BSD 3-clause), typing-extensions 4.16.0 (PSF); for the pictures matplotlib 3.11.2 (its own, after the PSF's), contourpy, cycler, kiwisolver, python-dateutil (BSD 3-clause), fonttools, pyparsing (MIT), packaging (Apache 2.0 or BSD), pillow (MIT-CMU), six (MIT); ffmpeg with libopus (BSD) and libmp3lame (LGPL). All free and open source; a tool's licence does not reach what is made with it. The recordings' licences (all CC0) are in `ledger.md`.

## Listening

The sound board (`?soundboard`) plays every section, layer and sting alone and the player's changes on buttons. `WALK=suite npx tsx tools/score/seam.ts <masters> opus <out.wav>` writes what a player would hear.

## Next

New recordings of the bands in the scene, which are still recorded notes and models played live, if the owner wants them.
