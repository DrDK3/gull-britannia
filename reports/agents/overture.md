# overture: the recorded score

Branch `agent/overture`. Brief: `reports/agents/briefs/overture.md` (O-127). How it works, when music plays and every measurement: `docs/sound/music.md`. How it is made again: `tools/score/setup.md`. Whose it all is: `docs/sound/ledger.md`.

**Nobody who made this can hear it.** Every level, balance and tuning was set by measurement. The reels come first.

## What there is

This is stage 1; stage 2 has a section of its own below. Each piece is composed for this game, played from recordings of real instruments (eight CC0 sets) and mastered.

| Piece | Length | Key, tempo | Players |
| --- | --- | --- | --- |
| The main theme | 72 bars, 2 min 29 s, round | G minor to B-flat, then a tone up; 116, swung | electric guitar, double bass, kit, vibraphone, tenor and alto saxophones, trumpets open and muted, trombones, horn, tuba, strings, winds, bassoon, piano, harp, glockenspiel, timpani |
| The day suite | six sections of 38 s | F and D minor; 100 | the same studio, smaller: guitar, bass, brushes and kit, vibraphone, winds, strings |
| The night suite | six sections of 38 s | D and G minor; five beats in the day's own bar | bowed vibraphone, wine glasses, harpsichord, low winds, brushes, strings |
| Trouble, three rungs over either set of changes of either suite | twelve layers of 38 s | the suite's | a pulse; bass, kit, guitar; brass, strings, timpani |
| The action | 60 bars, 1 min 43 s, round | D minor; 140 | the full band |
| The stings | thirteen, 1 to 5 s | F G A C D, on the beat of what is playing | by sting |
| The end sheets | 25 s (done), 24 s (compromised) | B-flat, 116; G minor, 80 | a small band; bassoon, tuba and a flute |

The bandstand, File 2's band and the wirelesses are still played live, on purpose: they stand somewhere, falter, and are seen to play in time.

## How the player loops and changes

Everything is on the audio clock at bar lines counted from the beginning, 2.5 s ahead. A piece is coded in parts of four bars, each with a mark that is never played; the player finds the mark in the decoded sound and counts from it, so a coder's own delay does not matter, and the parts overlap by 12 ms. A loop is the last bar's ringing over the next beginning. The ladder's layers run in step with their section, in over a bar and out over two. Between sections there is a rest of 12 to 22 s, after every third 36 to 46 s. The action comes in on a bar line and goes out at the end of four bars. Opus first; MP3 when Opus will not decode (forced in a test, and in a browser).

- Ten rounds of the theme from the shipped files, 180 joins: against the master the worst join is -14.7 dB in Opus where the worst place inside a part is -9.8 (MP3 -18.4 and -20.1); within 0.52 of a sample of its place.
- Ten changes of section against 163 bar lines inside sections: no click (sharpest bend 0.20, inside 0.94), no hole (quietest 20 ms -5.3 dB at the middle, inside -5.2).
- A quarter of an hour of a file with nothing asked of it: music for 68 per cent of it.

## The brief's figures

At the output, default volumes, mix calm, the music alone (`PORT=5450 node tools/measure-sound.cjs`):

| | Asked | Measured |
| --- | --- | --- |
| Theme; end sheets | -19 ±1 LUFS, under -3 dBTP | -19.9 over its first 100 s, which has its quiet opening; -19.0 and -18.9; -4.5 at most |
| Suite, calm | -26 ±1.5, under -6 | day -25.9, night -26.2; -10.6 at most |
| With all three rungs | -21 ±1.5, under -4 | -21.1 both; -5.8 at most |
| Stings, loudest 400 ms | -17 ±1.5, under -3 | -18.1 to -16.9; -5.2 at most |
| Masters' true peak | under -1.5 | -1.6 at most |

`SCORE_TRIM_DB` 8.2, `MUSIC_BUS_SHARE` 1, `PARADE_DB` 8.5 (File 2's band beside it now -25.1 LUFS; it came out near -46). The bandstand's band is as it was, -21.1 (D162). These go through today's master chain: `mixdown`'s limiter comes after it and should not move them, but measure once after the merge.

| Budget | Asked | Is |
| --- | --- | --- |
| The soundtrack on the wire | under 18 MB | 7.8 MB in Opus; 15.4 for a browser that needs MP3 |
| The theme | under 1.5 MB | 1.44 (2.50 in MP3) |
| One file's music | under 3 MB | **not met whole**: the suite and the stings are 2.9 MB, and that is what a file waits for; with the end sheets 3.4, with the action 4.0 in Files 6 and 9. The suites are fetched once for all the files that share them |
| Decoded sound at once | under 40 MB; 24 on a small machine | 33.2 MB at most at 48 kHz; 22 on a small machine (32 kHz) |
| Main thread | no work over 2 ms in a frame | **nearly**: of 2,001 turns of the clock on the sound board (this machine, shared by five agents) the middle one is under 0.05 ms and 7 are over 2 ms, 5.2 at most; five of the seven are the browser's own `decodeAudioData` call (18 made, one a part), one the start. Finding a part's mark took 8.4 ms once, not explained |
| First load | must not grow | nothing of it is fetched before the first press, after the title is up |

The old score is gone: its cues, the piano's notes, the tension figures, their tools. 1.1 MB of recorded notes stays for the bands in the scene.

## Sets and tools

Sets, all CC0 with the licence file read and kept in `public/music/licences/`; commits in `tools/score/setup.md`: VSCO 2 Community Edition, Versilian Community Sample Library, Virtuosity Drums, Black And Green Guitars, Pastabass, Meatbass, Weresax, Swirly Drums. **To note:** Meatbass's readme says "Royalty-free for all commercial and non-commercial use. Copyright 2016" while its LICENSE file is CC0; either allows what is done here.

Tools (free, open source, none shipped): Python, numpy, scipy, soundfile, pyloudnorm, numba, llvmlite, cffi, pycparser, typing-extensions, matplotlib and what it needs, ffmpeg with libopus and libmp3lame. Licences by name and version: `docs/sound/music.md`.

## Tests that ask something new

| Test | Asked | Asks |
| --- | --- | --- |
| `sound.test.ts`, "the music" | a cue once as a file opens, then only punctuation (`barSounds`) | every track has a recorded piece or a scene's band; files have a suite; the title rests; music for more than half and less than three quarters |
| `music.test.ts`, the score | the written cues' levels, keys, bars, tension by rung | the shipped files by their manifest: weight, loudness, peaks, sections and layers that fit bar for bar, parts without a gap, every name the player asks for. The instruments' and tunes' tests stay, for the scene's bands |
| `music67.test.ts` | no bar twice in three minutes in anything that plays on, trouble, grades, turns and places as cues | the same for File 2's band, the bandstand and the wirelesses; turns and places by the plan (`TURNS`, `PLACE_WISH`), and the hour told in free flight. The grades', tension's and cadences' tests went with them |
| `scorePlayer.test.ts` (new, 23) | | what is chosen and when; joins, loops and layers to the sample; rests; the action; ends; stings; pause, mute, late pieces, the fallback, spared data, memory |
| `folkBand.test.ts`, `bandPlay.test.ts` | the bandstand's bars from the old track table | the same from `cues.ts` |
| `audioLedger.test.ts` | one source a shipped file | a file made from several sets names them all |

## `// handoff:` in others' files

`src/gull/app/audio.ts` (the score no longer goes to the place's hall; the header), `sound/measure.ts` and `sound/stage/bench.ts`, `scenes.ts` (the recorded score in place of cues; true peak, layers and stings measured), `sound/board.tsx` (the score's buttons), `sound/fx/engine.ts` (one comment), `src/gull/ui/Credits.tsx` (four sets). Shared, without a mark: `ledger.ts`, `tools/music/ledger.ts`, `tools/notices.cjs`, `SOURCES.md`, `audioLedger.test.ts`, `sound.test.ts`, `tools/promo/sound.cjs` and its README.

**At the merge with `mixdown`** both change `ledger.ts`, `audioLedger.test.ts`, `tools/music/ledger.ts`, `tools/notices.cjs`, `Credits.tsx`, `SOURCES.md`, `audio.ts`, `bench.ts` and `board.tsx`: keep both sides, then run `npx tsx tools/music/ledger.ts` and `node tools/notices.cjs`. **The theme is heard on the title only with their `ui/sounds.ts`**, which turns the sound on at the first press anywhere: on this branch alone, as on `main`, sound begins with the press that opens a briefing. In `audio.ts` their line `this.room.out.connect(toHall)…` goes with the send it belongs to: the recorded score has its own hall.

## For the owner (open)

- **D597, how loud the music is** (replaces D502). Built: the figures above, about 15 LU over what it was, 3 LU under calm flight's sounds. *Recommend: as built, judged on the reel.*
- **D598, how much of play has music.** Built: 60 to 70 per cent, in sections of 38 s with rests between (replaces D149, D504). *Recommend: as built; the rests are two numbers (`REST_BARS`).*
- **D599, the two motifs stay.** Built: Section G's and the garrison's, as they were, in new music. *Recommend: keep.*
- **D600, where data is to be spared.** Built: none of the score is fetched; the effects answer in place of the stings. *Recommend: as built.*
- **D601, the briefing sheet.** Built: nothing of its own; the title's theme goes on under it and gives way as the file starts. *Recommend: a piece of its own in stage 2.*
- **D602, the download.** Built: up to 7.8 MB over a whole campaign, 1.4 at the title and 2.9 at a first file, none of it before the first press; a file's whole music is 3.4 to 4.0 MB against the 3 asked. *Recommend: accept; the alternative is lower rates.*
- **D603, the bands in the scene stay live.** *Recommend: yes, and new recordings of them in stage 2 if the reel is liked.*
- **D604, the theme no longer changes its dress after File 4** (replaces D506). *Recommend: as built, until stage 2.*

## Reels

In `/tmp/claude-0/s/115872963749/scratchpad/agents/overture/reels/`: `00-hand-back-reel.mp3` (10 min 13 s: the theme; the day suite with the ladder up and down and stings; the night suite into the action and back; a file done; a file compromised), and the five by themselves, `01` to `05`. All but the theme are the game's own player playing the shipped files.

## Verified

- **CI** on `b27d1b8` (every suite, the unit tests in eight parts, type check, lint, build): all jobs passed, `gate`, `budget`, `layout`, `touch` and `sound` among them. What followed is this report and `docs/sound/music.md`.
- **Here, each alone, exit 0:** `scorePlayer` 23, `music` 13, `music67` 14, `sound` 37, `folkBand` 8, `bandPlay` 13, `audioLedger` 7, `ownership` 6, `story` 16, `text` 6, `playbill` 5, `stage` 20, `stagePlaces` 9, `soundPlaces` 4, `soundStore` 1, `foley` 14, `jetSound` 10; `npm run typecheck`, `npm run lint`, `npm run build`.
- **In a browser, the real page:** nothing of the music is asked for before sound is unlocked; then the theme and the stings, and on choosing File 9 the night suite, the action and the ends. The theme plays on the title; in File 9 a section, two rungs over it bar for bar, the action at the third rung, and the suite again as the ladder came down. With Opus made to fail and `deviceMemory` 4: the theme and the stings were asked for in Opus once, then everything in MP3, and the same walk played at 11.9 MB at most. With data to be spared: no request at all.
- On this machine, where the town is drawn at about a frame a second, 5 parts in 66 s joined late (each at its right place). On the sound board's page, without the town, none did.

Nothing was refused by a permission or safety check.

## Stage 2

**What there is.** Every item of the lead's order is composed, played from the same eight sets, mastered, shipped and played by the game: the briefing sheet; an opening and a section of its own for each of the nine files; free flight's opening, its seven places and its evening; the epilogue; the credits (3 min 19 s, the showpiece). The table is in `docs/sound/music.md`, "The pieces".

| Where | What the player hears now |
| --- | --- |
| A file chosen | the title's theme goes on until the briefing's music has come, then that, twice round and a rest. The file's own piece and its suite are fetched behind it |
| The Ready slip | the file's opening, once, whole if nobody speaks. A lesson, a warning or the ladder sends it off by the end of the four bars it is in, faded over what is left and never over fewer than two. Not again within six minutes for a file taken again; let go if it has not come in 10 s |
| Play | the suite as before, with the file's own section the first that has a tune. The ladder's rungs lie over it to the sample |
| Free flight | an opening; by day the place's own section is the next to be heard once the gull is there; the evening once, as the light goes; by night the night suite |
| After the last file | the river, the epilogue, the credits once round, a rest |

**The places told apart** (the owner's "sound as geography", as you passed it on). Measured, three of the seven were too near one another (town, yard and Kingswear shared a walking bass, a kit and a chopping guitar). They were written again: each has its own leader, height and timekeeper from the first bar, and the table of them is in `music.md`. None has a bell, a wireless or a voice, and what each has between 1 and 4 kHz is 14 dB or more under its whole, so a sound that draws the player on has that band. The list asks that the cove be the quietest open place: the town's piece has no kit and is lighter below than the others, at the same loudness.

### The `sound` suite's reload that did not go through

**It is not the score, nor memory. It is the picture.** A document does not leave until the graphics process has drawn the frames it was given, and on CI's software renderer the frames of a file just begun take one and a half minutes to draw. The reload had 120 s.

- **Seen in the act.** The suite's reload was made to say, after 40 s, what each of the browser's threads was doing, and the job was run again on CI until it failed (f479c93, six runs). Every one of the six was still waiting at 40 s; five went through after 85, 99, 97, 104 and 113 s, and the sixth ran past 120 and failed as yours did. In all six the four drawing threads of the graphics process were at work (60 to 97 per cent of a processor each in five) while the page's own thread, its workers and its sound were idle.
- **It was there before the score.** From the end of the pause's check to the title again after the reload took 150 s on `mixdown`'s 8443a06, before my score was joined, and 78 to 177 s on the runs since. The limit was always a few seconds off.
- **Memory.** At the reload the page is 1.7 to 1.9 GB, of a CI machine's 16 with 12 free; over 15 reloads here it touched 3.5 GB with the old page and the new together, and never died. The effects hold 26 to 45 MB decoded, **the music 7 at most** (four bars of what is playing and what is next, never a whole piece) and 4 to 5 MB still coded. Closing the sound on `pagehide` was not built: nothing measured asks for it.
- **Here** it never failed: 15 reloads from inside File 1, and 2 of the whole suite, before the mend.
- **The mend** (`tests/e2e/lib.cjs`): before the reload the suite puts a fence behind the frames already asked for and waits for it, with a limit of its own (five minutes), then reloads with the same 120 s as before. So the reload is now a check of the page alone: its scripts, workers and sound letting go. It no longer tries three times, since the second and third never could go through, and one that hangs says what the browser was doing. **With it:** on CI every run of the suite since has gone through (six), the reload itself in 0.13 to 0.15 s after 50 to 171 s for the frames; the three over 120 s would have failed before. Here, ten times running from inside File 1 with the music on: 0.12 to 0.18 s each. (An earlier try at the ten ended at its second round: the machine's shared memory ran out, with three towns open in it at once, and the kernel's log has the browser killed at that second. Not at a reload.)

**A player could meet it**, but only without a graphics card: leaving or reloading in the first moments of a file is slow by as many frames as the browser has let the page queue. The mend for that is in the frame loop (ask for no frame until the last but one is drawn), which is the picture's and not mine.

### For `earshot`: the music in the lower town

Against `docs/design/sound-geography.md`:

1. **Where and how loud.** Music by place is free flight's alone. `place_town` covers Bayard's Cove, the fort, the Lower Ferry's slip, Newcomen Road, Higher Street, the Cherub and St Saviour's; the Embankment, the Boat Float, the Quay and Dartmouth station have no wish of their own. It is a wish, not a place's loudspeaker: four seconds in any of them, by day, asks for `places/town` (upright piano, plucked strings, clarinet) as the next section, 38 s, at most once in ten minutes, and it plays on wherever the gull goes. Otherwise the suite plays there as everywhere, 60 to 70 per cent of the time. **So a piece of mine does play in the cove**, at the calm level: **-26 LUFS** at the output, its octaves from 1 to 4 kHz 15 and 28 dB under its whole. A caller must stand over that; in the rests (12 to 22 s, every third 36 to 46) it has the air to itself, and the player's `stats().playing` is empty then.
2. **What to tune to.** By day F major and D minor in turn, after dark D minor and G minor; free flight's opening and evening F. Worked out over every bar of the four sets of changes, the opening and the evening, a strike on **D, G, C or A** is a note of the chord for most of the time, and a semitone from one that is sounding for 0 to 31 per cent of it; F for 16 to 44. **D is safest everywhere** (5 to 19 per cent), then C and G. B-flat and E are doubtful (25 to 84); A-flat, D-flat, G-flat, E-flat and B are sour nearly always. So: St Saviour's quarters on D, C, A, G and the hour on a low D or G; the bugle's natural notes in F or in C (at the College the day's changes are the D minor ones: G, D, C, A); the pipe at the cruiser from A to D (also D minor by day). Concert A is 440.
3. **The step back.** Nothing here changed it: `STEPS_BACK` and `room.ts` are `mixdown`'s and untouched, the new pieces go through the same room, and none is louder in play than the suite it stands in, but for an opening and the evening (-19 and -21), which are 5 to 7 dB nearer a cue and step back by the same 5 to 8. An opening is over the Ready slip and leaves at the first thing said. `tell` in `MUST_HEAR` is no trouble to the music.

### Levels, at the output (default volumes, mix calm, music alone)

| | Asked | Measured |
| --- | --- | --- |
| The ten openings, whole | -19 ±1 LUFS, under -3 dBTP | -19.1 to -18.9; -4.6 at most |
| The credits, whole | the same | -19.0; -4.4 |
| The theme, a whole round; the end sheets | the same | -19.9; -19.0 and -18.9; -4.5 at most |
| The epilogue; the evening | mine, a little under | -19.9; -20.9 |
| The briefing sheet | mine, under reading | -23.0; -5.4 |
| The files' own sections; the places | -26 ±1.5, under -6 | -26.1 to -25.9; -9.4 at most |
| An own section with all three rungs | -21 ±1.5, under -4 | -21.1 to -21.0; -4.7 at most |
| Stings, loudest 400 ms | -17 ±1.5, under -3 | -18.1 to -16.9; -5.2 at most (untouched) |
| Masters' true peak | under -1.5 | -1.6 at most |

314 sounds measured, none failed.

### Budgets

| | Asked | Is |
| --- | --- | --- |
| The whole soundtrack | under 18 MB in Opus | **17.8**; 28.3 in the MP3 fallback, whose rates were lowered (at stage 1's rates about a fifth more). Lower still would be heard: a section is at 80 kbit/s |
| What a file makes a player wait for | under 3 MB | **2.65 to 2.97**: its own piece (0.29 to 0.57) and its suite (2.4). Another file of the same hour waits for its own alone |
| Decoded at once | under 40 MB; 24 on a small machine | 18.1 at most in a walk of the title, four briefings and files, the credits and File 9 with its action, in a browser; the worst case (three rungs and a change of section) is stage 1's 33.2, and 22 on a small machine, since an own section takes a section's place and no more |
| Before the first press | nothing | nothing of the music |

What the browser asked for, in order (Opus, MB): **at the first press** the theme 1.44 and the stings 0.54; **on File 1's briefing** its music 0.60, `m1` 0.48, `day` 2.36; **in File 1** the ends 0.51; **on File 3's briefing** `m3` 0.54; **on File 6's** `m6` 0.50 and `night` 2.40, then in play the action 0.58 and the epilogue 0.63; **free flight** 0.29, then in play its places 2.11; **the credits** 1.72. (A piece let go is asked for again; the browser has it.)

### Seams

Theme ten rounds, briefing six, credits two, Opus: the worst join is -14.7, -19.7 and -13.4 dB from the master, the worst place inside a part -9.9, -12.4 and -11.5: no join stands out. In the MP3 fallback the theme's and the credits' worst joins (-12.5, -14.7) are now 3 to 6 dB further from the master than the worst place inside a part, the price of the lower rate; the level stays within 0.8 dB under 6 kHz. All within 0.65 of a sample of their place.

### The 8.4 ms, and a part that comes late

The copy of the decoded sound that the page took was of the whole part (2 MB as a rule, 5 for the longest); it is of its first 95 ms now. Timed apart in a browser over 22 parts: the copy 0.1 ms at most; the search, some ten thousand multiplications, under 1.3 ms for all but two, and 6.2 and 2.8 for those. So little work cannot take 6 ms of itself: what is left is the code's first run and the thread waiting for a processor on this machine, which I infer and have not proved. Of 2,455 turns of the player's clock 13 were over 2 ms, the worst 17.6 with five agents at work, and the browser's own `decodeAudioData` call accounts for the largest (17.0 and 14.2).

**What a player hears when a part joins late.** A section is parts of four bars. If a part is not decoded by its bar line, the music stops there, at a bar line, with the last bar's sound cut by a 12 ms fade; it comes back on the next beat after the part is ready, at the right place in it, eased in over 20 ms. So it is a hole of a beat or more, not a click and not a slip in time. If less than 0.6 s of the part is left it waits for the next. From the first late part on, every part is now asked for 6 s ahead and not 2.5, so a machine that draws a frame a second should have one or two such holes and then none. On the sound board's page, without the town, no part was late in the walk above. **Not measured again with the town drawn**: your six in File 1 were with 2.5 s ahead, and the same play of yours on this branch is what would prove the change.

### Stings against their effects (D612)

The effect answers at once; the sting comes on the next beat (up to 0.6 s later at 100 a minute), stepped back by 5 dB (8 for the alarm). Effects by their own loudness, stings by their loudest 400 ms, so the comparison is severe on the effect:

| | Effect, LUFS (long) | Sting, stepped back | |
| --- | ---: | ---: | --- |
| `deliver`, `orderstamp`, `rung_up_1`, `rung_up_2` | -16.4 to -17.2 | -21.9 to -23.1 | clear by 4.7 dB or more |
| `alert`, `rung_up_3`, `rung_top` | -14.2 to -14.8 | -24.9 to -26.0 | clear by 10 dB |
| `objective` | -19.0 (0.46 s) | -22.0 | clear by 3 |
| `rung_down_*` | -19.7 to -21.0 (0.5 to 0.85 s) | -21.9 | clear by 1 to 2 only |
| `medal` | -20.0 (1.8 s) | -21.9, and -16.9 once the step back is over at 0.7 s | **crowded**: the sting is 3 dB over the handbell's last second |

`tag` and `lost` are too short for a figure. *Proposed, not done* (it is under the brief's -17 ±1.5): the `medal` sting down 4 dB and `down` down 3. Nothing is masked before it has been heard; it is a matter of which has the last word (D624).

### Tests

| Test | New |
| --- | --- |
| `scorePlayer.test.ts` 29 (was 23) | the briefing takes over only when it has come, and not after the player has gone back; an opening whole, sent off, not repeated, let go; an own section first, and the ladder over it; a place, the evening once; epilogue and credits |
| `music.test.ts` 14 (was 13) | a file's wait under 3 MB, the whole under 18 (29); every new piece's level, and that an own section or a place is of its suite's tempo, length and changes |

Changed in what they ask: `sound.test.ts` (the epilogue is its own piece), `scorePlayer.test.ts` (seven sections in a file, not six; the epilogue and credits by their new names).

Each alone, exit 0: `scorePlayer` 29, `music` 14, `music67` 14, `sound` 37, `audioLedger` 7, `ownership` 6, `folkBand` 8, `bandPlay` 13, `story` 16, `text` 6, `playbill` 5, `stage` 20, `stagePlaces` 9, `soundPlaces` 4, `soundStore` 1, `foley` 14, `jetSound` 10; `npm run typecheck`, `npm run lint`, `npm run build`.

**CI.** `ab8c9dc`, with `lead/b10` merged in: every job passed, `sound`, `gate`, `budget`, `layout` and `fold` among them. What follows it is this report. Before the mend f479c93 also failed `padmenus` once ("holding B binds B"); it passed on the next run and nothing of mine is near it.

### `// handoff:` in others' files

`src/gull/app/audio.ts` (two doors: `briefing`, `opening`), `src/gull/app/game.ts` (one line in `showBriefing`, one in `startOperation`), `src/gull/app/sound/measure.ts` (rows for the new pieces), `tests/e2e/lib.cjs` (the reload). Shared: `ledger.ts`, `sound.test.ts`. No new set, no new tool, no new licence. Nothing was refused by a permission or safety check.

### For the owner (stage 2; D601 and D604 are answered by it)

- **D619, the briefing sheet has its own music.** *Recommend: as built; -23 LUFS is one number if it is too much under reading.*
- **D620, every file opens in front, over the Ready slip, and gives way to the first lesson.** *Recommend: as built.*
- **D621, a retry within six minutes has no opening.** *Recommend: as built, or it is the first thing to tire.*
- **D622, free flight's places are known by their music** by day; after dark they share the night suite. *Recommend: as built; places by night would be about 1.7 MB more, past the 18.*
- **D623, the download.** 17.8 MB for the whole game in Opus, 28.3 in the MP3 fallback, whose rates were lowered. *Recommend: accept.*
- **D624, two stings a little lower** (`medal` 4 dB, `down` 3). *Recommend: yes, if the reel agrees.*

D603 stands: the bands in the scene stay live. **For the ear above all**: the credits' tunes run into one another by design and nobody has heard the joins; File 9's dance band is meant to be good, not funny.

### Reels, stage 2

In the same directory: `reel-stage2.mp3` (14 min 35 s, every new piece from its master, briefing and places cut to a few bars; times in `REEL-READY.txt`), `08-title-to-File-1-as-the-game-plays-it.mp3`, `09-free-flight-round-three-places-into-the-evening.mp3` (the game's own player on the shipped files).

## For `CLAUDE.md` (in place of "Music is punctuation, not wallpaper, and it is written down")

- **The score is recorded, and the game plays it by sections and layers.** `tools/score/` makes it by one command from parts in note names (`pieces/`) and eight CC0 sets of recordings that are not in the repository (`setup.md`), and `public/music/score/` ships it: one Opus and one MP3 file a piece and `score.json`, which says where every part of four bars is. `src/gull/app/sound/score.ts` is the rule of when music plays (a suite by the hour, `SUITE_OF`; rests, `REST_BARS`; nothing twice in six minutes, `chooseSection`; the action, `ACTION`; a place's own section, `PLACE_WISH`; a file's opening at its Ready slip, `MusicPlayer.opening`, which makes way for anything to be said; free flight's evening, `EVENING`), `music/player.ts` schedules it on the audio clock at bar lines, `music/shelf.ts` fetches and decodes, `scoreWatch.ts` tells it of turns, places and the hour. The ladder's three layers lie over the section playing, in step. A lesson or a warning leaves only the bare sections (`giveWay`). Never trust a coded file's length: each part begins with a 3 kHz mark that the player finds and never plays. Nothing is fetched before the first press, and nothing at all of it where the browser spares data. A file's or a place's own section must be of its suite's tempo, length and one of its sets of changes, so that the ladder lies over it (`music.test.ts`); a place's leader, height and timekeeper must tell it from the others in two bars, and it has no bell or wireless of its own. Never edit a file in `public/music/score/`: change the part, `make.py <piece> --ship`, `python3 -I tools/score/ledger.py`, `npx tsx tools/music/ledger.ts`. Levels are measured at the output by `tools/measure-sound.cjs` (calm -26 LUFS, all three rungs -21, theme, openings, ends and credits -19, briefing -23, stings -17: `SCORE_TRIM_DB`); nobody here can hear, so a change goes to the owner as a reel (`WALK=suite npx tsx tools/score/seam.ts <masters> opus <out.wav>` plays the game's own player). File 2's band, the bandstand and the wirelesses are still written notes played live (`music/cues.ts`, `scene.ts`, a bar at a time in a worker), and have the floor when they are near. `tests/gull/scorePlayer.test.ts`, `music.test.ts`, `music67.test.ts`, `sound.test.ts`; `docs/sound/music.md`.
