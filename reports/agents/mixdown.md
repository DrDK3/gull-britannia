# mixdown: every sound measured, the desk, the thirty, the mix (O-127, parts 2 and 3)

Branch `agent/mixdown` from `lead/b10` f13925c, with `lead/b10` fdfb14f merged. Nobody who made this can hear it: every claim is a measurement.

## The audit (`docs/sound/audit.md`, before and after)

- 166 one-shots, 45 beds, and none for the interface. 96 of 163 baked effects had at least one fault by measure; 71 of 177 have now (28 of them birds and bells that are one note by nature).
- The commonest: a wingbeat, asked for 3,503 times in ten minutes, 30 in a second at the most; then a passer-by's boot, 205; a far gull, 90.
- The rewards were 2 to 8 dB quieter than the bake was told to make them, because a hard crack met the peak limit first. `hold` (a look-ahead hold in the bake) and a body behind the crack mend that.
- **39 of the 163 were made again**, a few of them only through a shared material (the table is in the audit): everything on the audit's list of the thirty most met, and the tank's gun, a missile's launch and pass, a jet's strike and a stomp. Harsh 21 → 9, too short to reach their level 26 → 7, uneven 18 → 6. Of the audit's worst by measure, `torpedo_away`, `crate_land` and `chalk_puff` are **not** done. `flap` had no fault and keeps its model: its rule changed (one beat in 160 ms) and it follows the work (a climb is lower and nearer).
- Five new small ones for what was silent: the radio opening and closing round Mother's lines, a slip in the feed, a headline typed, a photograph developed.

## The interface: Section G's desk

| What sets it off | Sound | Loudest 400 ms (LUFS) | Length (s) |
| --- | --- | ---: | ---: |
| The focus moves by key or pad | a card's edge | −44 | 0.05 |
| A button, a tab | a typewriter's key | −34 | 0.10 |
| Back, Escape, a sheet shut | paper laid down | −35 | 0.12 |
| A sheet or a briefing opened | a folder opened | −34 | 0.12 |
| A file begun | the stamp, then the drawer | −29 | 0.45 |
| A switch; a slider's step | a pencil's tick, its pitch with the slider | −38 | 0.07 |
| A locked file | a dry knock | −34 | 0.10 |
| Paused; flying again | a teacup down; up | −34; −36 | 0.12 |

One listener (`src/gull/ui/sounds.ts`); a pointer that only crosses says nothing, a run is thinned, one act is one sound. A locked file is a real refusal, and the card that a begun file brings adds nothing.

**A change to know of**: the first gesture on the title now turns the sound on (it was the first briefing), so the title's music is heard on the title. Nothing is fetched or baked before that gesture.

## The mix

Buses: the gull; `near` (the room it is in); the world; people; the mission's cues; the loud things (aircraft, guns, missiles); the interface; the music.

`node tools/measure-stage.cjs states`, default volumes. "Old mix, music at its new level" is the code of f13925c with the same stand-in music, so the last two columns differ by this work alone. The stand-ins, in the bench only: title and end sheet −19 LUFS, a calm bed −26, and up by a third of 5 dB with each rung to −21 at the third.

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

- Calm play with music in it is −21.2 in the air, −19.9 in a street, −21.3 on an errand: inside −20 ±1.5. The two scenes without music (afloat, inside) are −25.5 and −17.7.
- No loudest 400 ms is over −10; the highest true peak at the output is −3.3 dBTP. (The bench's telephone filter comes after the limiter and rings: through it a peak reads up to +0.3. That is the model of a loudspeaker, not what the game puts out.) The aircraft's pass and the band have not moved (D162).
- **The limiter is one now** (`src/gull/app/sound/limit/`): an AudioWorklet that looks 2 ms ahead at the true peak and holds −1.3 dBTP, after the browser's compressor, which lets the first 2 ms of a crack by. In these scenes nothing reaches it: it is there for what the scenes do not have. Its unit test gives it noise 12 dB over, inter-sample peaks, a crack, a gun and a square; none passes −1.
- **The music makes room** (`stage/room.ts`): under a cue −5 dB, and −5 more about 1.4 and 2.8 kHz, for 0.7 s; a guard's call −6 and −6 for 1.1 s; an alarm −8 and −6 for 1.6 s; the missiles' siren −8 and −6 for 6 s.

**What must be heard, over the bed and the music** (`overBed`, dB in the best third of an octave; old mix → new; the aim is 6):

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


The last column is the least of the eight states through a telephone's band (350 Hz to 8 kHz, one channel). The delivery was the one that failed: 1.3 dB at the first rung, 12.8 now. The siren is listened to over its first three seconds in both: it winds up slowly, and over its first 0.6 s alone it stands only 0.5 dB up at the third rung. `spotted` was raised 1 dB and a little more after this run, and has not been measured in the mix since. **The radio's click does not reach 6** in five of the eight states (0.3 at the third rung): the line it opens is read, so it was not made louder. The tag stands less high than it did at the rungs: its 15 dB spike at 5 kHz is what stood there. The new effects have no old figure. The small sounds of the plates are told by the plate as well, and are meant to be small.

**Found on the way**: the tank's gun sixty metres off was no louder than the quay (90 per cent of it under 250 Hz, −21 LUFS where −10 was asked) and all but silent on a telephone; it has a bark at 0.3 to 1.5 kHz now and is 7 dB louder.

## Nothing doubled, nothing left over

- The engine plays the same effect once if it is asked again within 50 ms from within 4 m; a wingbeat not within 160 ms.
- A bed made of scattered calls alone was unplugged the moment it ended, in the middle of a note; it fades over a second now.
- Ten minutes of busy play on the bench (`tenMinutes`): 61 to 132 nodes alive at each minute with no growth, 193 at the most, 17 voices (cap 24), 12 beds (cap 12), 22 nodes just after everything stopped.

## The controls, proved (`tests/e2e/sound.e2e.cjs`, on CI, dB RMS where the sound goes out)

Music at nought: the music's way −200, the effects −5. Effects at nought: effects and interface −200, the music still there. Master at nought: −115. The mute, tails and halls and all: −118 within 0.3 s of the press, all of the window past the first tenth of a second; let go, −15. It holds after a reload, on the title before a file: −200. Listening on headphones, speakers and one ear, and Even sound: each heard, and Even sound through its own node. In the pause menu the effects are −200 and the interface is heard. By key, by mouse and by the pad's layer. **Not proved in a browser**: a thumb (the rule goes by the click, which a thumb makes; the `touch` suites pass).

## Cost

| | Before | After |
| --- | ---: | ---: |
| The worst there can be, speakers (ms a second of sound, three runs turn about) | 763, 766, 821 | 784, 738, 820 |
| Headphones | 779, 859, 807 | 811, 825, 838 |
| The main thread's longest work by sound, on CI (ms) | 1.0 to 3.2 (three runs) | 1.2 |
| Fetched before the title | | nothing more |
| Fetched after the first gesture | | 186 KB of recordings and the limiter's 1.8 KB |

## Tools and recordings

- Made with the repository's own code, `ffmpeg` (LGPL/GPL, already here) for decoding and MP3, and numpy (BSD) for looking at spectra. No package installed, no dependency added.
- **Recordings, both CC0, from opengameart.org, read 29 December 2026** (licence texts and the SHA-256 of the files as fetched in `public/sound/licences/`): *Typewriter sounds* by Cassie-OrbitGames (`/content/typewriter-sounds`), eight keys in `keys.wav`, 51 KB; *202 More Sound Effects* by OwlishMedia (`/content/202-more-sound-effects`), eight sheets of paper and two shutters in `paper.wav`, 135 KB. They are layers: the key under `ui_press` and a headline, paper in the desk's sheets, the stamps, an order done, a slip and a photograph, the shutter in the tag. **By measure only one is plainly better than its model** (`audit.ts --models` makes them without): the shutter, 11 dB proud at 3.2 kHz as a model and proud nowhere with the recording. The keys have more top (a headline's centroid 1.0 kHz as a model, 2.1 with them). For the paper, the stamps and an order done, the figures are the same either way: there the case for a recording is only that paper is hard to model, and nobody here can hear whether it is made. Without them (a failed fetch) every sound falls back to a whole model.
- Kenney's packs were not used: the download asks a question on the page that would have had to be answered by script. The CC0 orchestral library was not used.

## Tests

- New: `uiSounds` (9), `limiter` (8), `room` (3). Changed: `foley` (slate's centroid was held over 2 kHz, which the audit found harsh: now 0.9 to 2.5), `audioLedger` (the desk's family).
- Run here, exit 0: those five and `sound`, `soundStore`, `stage`, `story`, `text`, `playbill`: 126 tests; `soundPlaces` and `jetSound` besides. Type check and lint clean. The full `npm test` was left to CI.
- CI on 8443a06: every job passed; `sound` 39 of 39 in 6.6 minutes. Two of those checks proved less than they said (the interface was listened to after its tenth of a second was over; after the reload nothing was playing), and were made to prove it in the commit after. CI on 1e38237 passed both, and failed a third that depended on the machine's speed (twelve key presses inside one sound's 70 ms are rightly one sound); that one is paced now and held to the time it took. The last commit's result is in the hand-back.

## Left

- The real score is not in: the bench's stand-ins are at its levels. After the merge with `overture`, run `states` and `overBed` again (`standIn(false)` in the bench uses the score as it is) and look at the states' music column.
- A town on the hill at night is the wind and an owl (`docs/sound/audit.md`, by place). Left thin.
- 31 effects still have three takes, all heard seldom; a flock and eight others are still a little harsh.

## For the owner (all built as recommended, all open)

- **D605** The interface has no volume of its own: it follows the effects' and the mute. Recommended: leave it.
- **D606** How far the music steps back under a cue, a call, an alarm and a warning: the figures above.
- **D607** The game as a whole sits at about −20 LUFS in play, music in.
- **D608** Recordings under the typewriter's key, paper and the shutter; everything else is still made in code. By measure only the shutter needs one: the reel is the judge of the other two.
- **D609** Sound begins at the first gesture on the title, not at the first briefing.
- **D610** The radio's click, a slip for a line in the feed and a typed headline are heard in play. If they tire, they are one line each in `platesSaid`.
- **D611** The tank's gun, the missiles and a jet's strike are 2 to 8 dB louder than they were, under the pass. A pass itself is as approved.

## Changes in others' files (`// handoff:`)

- `src/gull/app/game.ts` `drainEvents`: a wingbeat's rate and level follow the climb.
- `src/gull/game/soundscape.ts`: a gale's rigging needs water or a shore about (it blew on a hilltop a mile inland). Drawing for the ear only: no guard reads a bed.
- `tools/music/ledger.ts` (`overture`'s): the wording for recordings that are the effects'.
- `src/gull/ui/App.tsx`, `EndOfFile.tsx`, `OrdersPaper.tsx`, `Credits.tsx`: the one listener, `data-sound`, `data-view`, the credit's line. `tools/notices.cjs`, `SOURCES.md`: the two sources.

Refused by a permission check: nothing. A copy of my own scratch build by `tar` saved its `node_modules` link as a plain file; I dropped that copy and rebuilt in the first one.

## For CLAUDE.md

- **The interface has one voice, and the end of the mix has a true limiter.** `watchSounds` (`src/gull/ui/sounds.ts`), at the root, hears every press, focus, switch, slider and card and gives one act one sound of Section G's desk (`src/gull/app/sound/fx/defs/desk.ts`): no screen calls a sound; a control that starts a file carries `data-sound="begin"`, a toggle `"tick"`, silence `"none"`, and a card of several views gives `Card` its `view`, or opening one is heard as a key and not as a folder. The same listener gives the plates in play theirs (`platesSaid`). The first gesture on the title turns the sound on. The interface has a bus of its own at the effects' volume, heard in the pause menu. The engine plays the same effect once within 50 ms and 4 m, and a wingbeat once in 160 ms (`Engine.twice`): do not guard against doubles where a sound is asked for. A cue is heard over the music because the music steps back (`src/gull/app/sound/stage/room.ts`): a new warning or call goes in `STEPS_BACK`, and is not made louder. A struck effect that cannot reach its `loud` under the −3 dBFS cap takes a body or a `hold`; `npx tsx tools/foley/audit.ts <names>` measures it and names its faults. Recordings (`public/sound/*.wav`, CC0) are layers cut by `cut()` (`fx/recorded.ts`): an effect that uses one is named in `LAYERED`, and must stand whole without it. `tools/measure-stage.cjs jobs <dir> '[["a","states",[]]]'` renders every state with music at the score's level; `overBed` is what must be heard, with a last argument for a telephone's loudspeaker.
