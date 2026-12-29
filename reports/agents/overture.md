# overture: the recorded score

Branch `agent/overture`. Brief: `reports/agents/briefs/overture.md` (O-127). How it works, when music plays and every measurement: `docs/sound/music.md`. How it is made again: `tools/score/setup.md`. Whose it all is: `docs/sound/ledger.md`.

**Nobody who made this can hear it.** Every level, balance and tuning was set by measurement. The reels come first.

## What there is

All of stage 1. Each piece is composed for this game, played from recordings of real instruments (eight CC0 sets) and mastered.

| Piece | Length | Key, tempo | Players |
| --- | --- | --- | --- |
| The main theme | 72 bars, 2 min 29 s, round | G minor to B-flat, then a tone up; 116, swung | electric guitar, double bass, kit, vibraphone, tenor and alto saxophones, trumpets open and muted, trombones, horn, tuba, strings, winds, bassoon, piano, harp, glockenspiel, timpani |
| The day suite | six sections of 38 s | F and D minor; 100 | the same studio, smaller: guitar, bass, brushes and kit, vibraphone, winds, strings |
| The night suite | six sections of 38 s | D and G minor; five beats in the day's own bar | bowed vibraphone, wine glasses, harpsichord, low winds, brushes, strings |
| Trouble, three rungs over either set of changes of either suite | twelve layers of 38 s | the suite's | a pulse; bass, kit, guitar; brass, strings, timpani |
| The action | 60 bars, 1 min 43 s, round | D minor; 140 | the full band |
| The stings | thirteen, 1 to 5 s | F G A C D, on the beat of what is playing | by sting |
| The end sheets | 25 s (done), 24 s (compromised) | B-flat, 116; G minor, 80 | a small band; bassoon, tuba and a flute |

**Left for stage 2:** each file's own theme and opening; free flight's places as pieces of their own (they choose a section of the suite now); the briefing's music (the title's theme goes on under it); an epilogue and credits of their own (they use `won` and the theme). The bandstand, File 2's band and the wirelesses are still played live, on purpose: they stand somewhere, falter, and are seen to play in time.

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

## For `CLAUDE.md` (in place of "Music is punctuation, not wallpaper, and it is written down")

- **The score is recorded, and the game plays it by sections and layers.** `tools/score/` makes it by one command from parts in note names (`pieces/`) and eight CC0 sets of recordings that are not in the repository (`setup.md`), and `public/music/score/` ships it: one Opus and one MP3 file a piece and `score.json`, which says where every part of four bars is. `src/gull/app/sound/score.ts` is the rule of when music plays (a suite by the hour, `SUITE_OF`; rests, `REST_BARS`; nothing twice in six minutes, `chooseSection`; the action, `ACTION`; a place's section, `PLACE_WISH`), `music/player.ts` schedules it on the audio clock at bar lines, `music/shelf.ts` fetches and decodes, `scoreWatch.ts` tells it of turns, places and the hour. The ladder's three layers lie over the section playing, in step. A lesson or a warning leaves only the bare sections (`giveWay`). Never trust a coded file's length: each part begins with a 3 kHz mark that the player finds and never plays. Nothing is fetched before the first press, and nothing at all of it where the browser spares data. Never edit a file in `public/music/score/`: change the part, `make.py <piece> --ship`, `python3 -I tools/score/ledger.py`, `npx tsx tools/music/ledger.ts`. Levels are measured at the output by `tools/measure-sound.cjs` (calm -26 LUFS, all three rungs -21, theme and ends -19, stings -17: `SCORE_TRIM_DB`); nobody here can hear, so a change goes to the owner as a reel (`WALK=suite npx tsx tools/score/seam.ts <masters> opus <out.wav>` plays the game's own player). File 2's band, the bandstand and the wirelesses are still written notes played live (`music/cues.ts`, `scene.ts`, a bar at a time in a worker), and have the floor when they are near. `tests/gull/scorePlayer.test.ts`, `music.test.ts`, `music67.test.ts`, `sound.test.ts`; `docs/sound/music.md`.
