# score67: the music of 1967

Branch `agent/score67`. Brief: `reports/agents/briefs/score67.md` (O-119). How it all works: `docs/sound/music.md`. Whose it all is: `docs/sound/ledger.md`.

**Nobody has heard any of this.** Every level, balance and tuning was set by measurement. Listen to the reel first.

## What each part of the game has

| Part | Music | State |
| --- | --- | --- |
| Title | The theme; from File 4 done, the same theme with a beat group and a strain of its own (`title2`) | kept, kit and electric guitar added from the middle; `title2` new |
| Briefing sheet | None | silent: the file's tune begins seconds after it, and would be the second piece running |
| Files' openings | One each | kept; Files 6 and free flight have the new drummer, File 6 the electric bass |
| File 9's way out | `m9out`, 107 s, the chase | new |
| Files' turns | `turn_m1`, `m3` to `m9`, 15 to 23 s, once | new; File 2 silent: its band is on the lawn |
| File 2's band | A march of 16 bars, now with a trio of 16, a piccolo every other time | reworked |
| Trouble | Twelve choruses, 3 min 40 s to 5 min, in at another each time, three rungs | rewritten |
| Hazards (jets, helicopters, launchers, the tank's gun) | None | silent: a warning must not be masked, and an entry gives way to one |
| Order of the day, badge, field book, keepsake, medal | A figure each, 2 to 7 s | new; the medal kept |
| Grades | Eleven, each with one more of the band in it | new |
| Free flight's places | Old town, Kingswear, College, castle, creek and fields, Range, yards; a late version of each | new |
| The wireless | Three whole numbers on one programme, at four places | new |
| Bandstand | Three dances where there was one | two new |
| End sheets | The review, the review compromised, File 9's, carried off by the train | the last two new |
| Epilogue and credits | The epilogue, eight seconds, and the credits, 150 s | the credits new |
| Church organ, film | None | not reached; the film was not to be touched |

## The band

Rule: a model where nobody could tell, a recording where a model would be heard as one.

- **Recorded** (CC0 1.0, 89 notes): stick kit, bongos and shaken tambourine (Virtuosity Drums); electric guitar, plain, through a spring, through a fuzz (Black And Green Guitars); electric bass (Pastabass); trumpet, open and muted by a filter, trombone, upright piano (VSCO 2 Community Edition). Each has a model to stand in until the notes come, or if they never do.
- **Modelled**: transistor organ, tonewheel organ and its turning speaker, electric piano, harpsichord, cimbalom, and all the light orchestra's and the garrison's instruments as they were.
- **Looked at and not used**: three more CC0 guitars and basses (`shinyguitar`, `emilyguitar`, `growlybass`: not needed); `jRhodes3d` (CC BY; the piano is of 1977). Two sets had no licence where I looked (`black-and-blue-basses`, `swirly-drums`: 404), so nothing was taken from them.

**Different from the brief:** the notes are IMA ADPCM in WAV files, not a format for `decodeAudioData`. It is the same samples in every browser and in Node, it is decoded in the worker, and it can be read from anywhere in a file, so the notes stay packed in memory.

**Not established:** the sets' exact commits. `github.com` refused me (below), so the ledger gives the branch or tag, the day, and the SHA-256 of every original file.

## The ledger

| Kind | Rows | Licence |
| --- | ---: | --- |
| Compositions | 50 (28 new, 6 reworked, 16 kept) | the repository's own, MIT; no old tune among them |
| Instruments modelled | 29 | MIT |
| Instruments from recorded notes | 22, out of 6 files | CC0 1.0 |
| Sets of recordings | 4 | CC0 1.0, each text kept in `public/music/licences/` |
| Effect families, halls | 9, 4 | MIT |
| Sound files shipped | 8 (6 of notes, 2 films) | 6 CC0, 2 MIT |

"Nothing copied" is by how it was written: no piece was used as a model, and none is quoted knowingly. No tune was checked against a database of recordings.

## Cost

| | Before | Now |
| --- | --- | --- |
| Soonest repeat of a bar in trouble, rung 1 | 9.2 s | none in 180 s or more, any rung, any file |
| the same, rungs 2 and 3 | 18.5 s | the same |
| File 2's band | 17.1 s | none in the 206 s of its two rounds |
| Bandstand: one performance before it is heard again | 77 s | 231 s |
| Own loudness, calm cues | −21.9 to −23.5 LUFS | −21.8 to −23.7 |
| Trouble, File 1, rungs 1, 2, 3 | −28.9, −28.1, −26.5 | −29.3, −27.4, −24.9 |
| Music held in memory, most at once | 21.6 MB | 21.5 MB in the sound suite (budget 24) |
| Longest work on the main thread | 1.1 ms | 1.1 ms in the sound suite; 5 ms in another run with 17 browser processes about |
| Longest bar in the worker | 93 ms, cold | 170 ms cold; 415 to 489 ms in a burst, on the same busy machine, so not like for like |
| Downloaded from the link to the title | | 7.11 MB (the page says 7); the notes come after |
| Notes on the wire | 0 | 1.66 MB |

Load time was not measured by itself: nothing of this runs before the first press.

## How much of a file has music (D504)

Worked from the cues' lengths and the rules, not measured in play. A ten-minute file with no trouble: the opening (41 to 55 s) and the turn (15 to 23 s), so 10 to 13 per cent, and the stings. Trouble is on top, for as long as the ladder is up. Free flight's first twenty minutes, visiting all seven places: the opening and seven entries, about 5 of 20 minutes at the very most (26 per cent); after that at most one entry in two and a half minutes, each place once in ten. The least rest before a turn or a place is 90 s.

## Tests

Each file run alone: `music` 11, `music67` 16, `audioLedger` 7, `sound` 37, `foley` 14, `folkBand` 8, `bandPlay` 13, `soundStore` 1, `soundPlaces` 4, `ownership` 6, `playbill` 5, `text` 6, `story` 16: all pass. Type check and lint pass. In the browser: `sound` 14 of 14, `touch` 29 of 29. A run of the board by script had the notes arrive, the chase, trouble at rung 3 and back, the wireless and a grade, with no error on the console. The whole of `npm test` was not run here; CI runs it.

Two tests changed what they ask: `folkBand` (the second round is now another tune, and the fourth is the first again) and `sound` (the title's track is asked for by `titleFor`, not by a literal).

## Decisions, each built as recommended and open

- **D503** The recorded notes add 1.66 MB to what is downloaded, after sound is unlocked, at low priority, and none where the browser asks for data to be spared; 1.66 MB in memory, the same on a phone. The page's 7 MB to the title is unchanged.
- **D504** The share of a file with music, above, and the 90 s rest.
- **D505** Which instruments are recordings.
- **D506** The title changes its dress when File 4 is done.
- **D507** The wirelesses are heard and not drawn, and stand at four places I chose.
- **D508** The briefing sheet is silent.
- **D509** A figure for a page of the field book, at most once in five minutes.
- **D510** The film keeps the old score.

## What is left, by how much it would be noticed

1. Somebody to listen: the organs' and the cimbalom's tone, the drummer's level, the trouble's top rung.
2. The wirelesses drawn, or put in somebody's hands.
3. The parade, the bandstand and the wirelesses placed in space by the soundstage's own door.
4. The church organ on a Sunday; a second tune for a second sitting.
5. The title's theme still repeats one bar 24 s in (it is written so: A and A′ begin alike), and File 9's opening one at 18 s. Neither plays on.

## Every `// handoff:`

- `src/gull/app/audio.ts` `setWireless`: placed by nearness and side on the music's bus; soundstage's to place.
- `src/gull/app/sound/scoreWatch.ts` `WIRELESSES`: the four places, the same.
- `src/gull/app/game.ts`: the title's tune by progress; the figure under an order's stamp and a badge; `setWireless` each frame. Beside them, not marked: `stepScore`, `creditsShown` (called by `App.tsx`), `OrderStamp.kept`, and `carriedOff` handed to `audio.finish`.

Nothing under `src/gull/game/` was changed.

## A fault found and mended

On File 9's way out, the ladder going up or down sent the music back to the file's opening tune (`Mission` asks for 'chase' and 'mission', and the player took both to mean `m9`). It now keeps the track it is on.

## Refused

`curl` to `https://github.com/sgossner/VSCO-2-CE` and `https://github.com/sfzinstruments`: 403 from the proxy, "GitHub access to this repository is not enabled for this session". I left it alone. The recordings came from `raw.githubusercontent.com`, as the brief allowed.

## For CLAUDE.md

- **The music is a band of 1967, and nothing in it sounds without a line in the ledger.** `src/gull/app/sound/ledger.ts` has a row for every cue, instrument, family of effects, hall and shipped sound file, with its origin, licence and SHA-256; `npx tsx tools/music/ledger.ts` writes `docs/sound/ledger.md` from it, `node tools/notices.cjs` the notices, and `tests/gull/audioLedger.test.ts` fails until a new cue or file has its row and its credit. The new pieces are in `music/cues67.ts`, the drummer and the bass player in `music/groove.ts` (they choose bars by a seeded chance and never play one twice in a cue), the instruments in `music/band67.ts`. Seven kinds are played from recorded notes in `public/music/` (CC0, IMA ADPCM, made by `tools/music/pack-notes.ts`), fetched by the music's worker 1.5 s after sound is unlocked and kept packed; until then, and in a test that does not call `takePacks`, their models play. Anything that plays on (trouble, the parade, the bandstand) has no bar twice in three minutes, and a cue heard again is another take (`retake`): `tests/gull/music67.test.ts`. A file's turn and a place of free flight ask for their few bars through `sound/scoreWatch.ts`, only in quiet, after 90 s without music, and give way to a warning or a lesson. After a change to a cue run `tools/music/measure.ts` and keep it at −22 to −23.5 LUFS of its own.
