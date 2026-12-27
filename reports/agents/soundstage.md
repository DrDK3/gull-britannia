# soundstage: the sound's stage (O-119)

**The door for music in the world** (for `score67`): `GameAudio.musicStand(key: string, at: V3, o?: { ref?: number; falls?: boolean }): GainNode | undefined`,
and `GameAudio.dropMusicStand(key)`. Connect a source to the node and it is heard from `at` (e, n, h) by the stage's rules:
direction, distance (whole within `ref` m, 14 if unsaid; `falls: false` leaves distance to the caller), what stands
between, the hall, the music's volume, the mix's state. Same key again moves it. Undefined until sound runs.
All of the score that is in the world goes through it since the merge with `score67`: the bandstand, File 2's band and the
four wirelesses (`setFolkBand`, `setMusicSource` and `setWireless` each take an `at`; `GameAudio.placeMusic` keeps the places;
`MusicPlayer.toStand` moves the stream there). `score67`'s nearness still says how loud each is, and its captions are as they were.

Nobody here can hear: every statement below is a measurement or a rule held by a test. The approved balance (D162) is
`MIX.calm`, with nothing added; other states move over it.

## What was built

| Step | Where | State |
| --- | --- | --- |
| 1 One listener with an up | `sound/stage/ear.ts` (`earOf`), fed once a frame by `game.ts` | done |
| 2 Sources in three dimensions | `stage/placer.ts`, `fx/engine.ts`; Settings, Sound, "Listening on" | done |
| 3 What stands between | `stage/between.ts` (`Barriers`), rooms by `Engine.roomed` | done |
| 4 The place answers | `fx/hall.ts` (five new places), `stage/place.ts` (`roomOf`, `facesAbout`) | done |
| 5 The mix follows the game | `stage/states.ts` (`stateOf`, `MIX`, `Hearing`), `sound/driver.ts` | done |
| 6 Beds that never come round | `stage/strand.ts`, `fx/periodic.ts`, `tools/foley/loops.ts` | done; jets' loops left as they are |
| Captions say where | `whereSaid`, `GameAudio.caption` | done (D498) |

The ear is half way from the camera's eye to the gull, 4 m from the eye at most; it pitches with the picture and does not
bank, because a bird's head and a player's stay level. How each rule works is in `docs/sound/effects.md`, "The stage".

The bench is `stage/bench.ts` and `stage/scenes.ts`, loaded only by the sound board; `PORT=5430 node tools/measure-stage.cjs
states|walk|cost|overBed|reel` runs it on a built `dist/`.

## Measured

### The states of the mix, before and after (speakers, default volumes)

| State | LUFS before | after | Loudest 400 ms | Peak dBTP before | after | Crest (dB) | Correlation, whole and worst: before | after | Limiter before | after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| title | −47.8 | −46.6 | −42.8 | −34.2 | −32.3 | 16.6 | 0.78, 0.57 | 0.76, 0.62 | −0.9 | −0.9 |
| briefing | −21.4 | −21.4 | −18.6 | −4.0 | −4.0 | 32.3 | 0.99, 0.65 | 0.99, 0.62 | −2.1 | −2.1 |
| calm flight | −22.9 | −23.0 | −13.6 | −6.9 | −6.8 | 19.7 | 0.69, 0.05 | 0.63, 0.07 | −0.9 | −0.9 |
| a street, on foot | −21.2 | −20.5 | −19.3 | −6.7 | −5.9 | 16.4 | 0.50, 0.40 | 0.52, 0.38 | −0.9 | −0.9 |
| afloat | −26.2 | −25.5 | −20.0 | −9.7 | −9.1 | 19.1 | 0.32, −0.03 | 0.33, −0.03 | −0.9 | −0.9 |
| inside (S-197) | −18.3 | −17.7 | −14.8 | −4.5 | −4.2 | 13.7 | 0.60, 0.47 | 0.47, 0.28 | −0.9 | −1.3 |
| carrying | −23.6 | −24.1 | −20.1 | −3.0 | −3.0 | 23.7 | 0.32, 0.00 | 0.36, 0.03 | −4.2 | −5.2 |
| watched, rung 1 | −19.4 | −20.4 | −17.4 | −4.4 | −4.1 | 17.8 | 0.37, 0.18 | 0.36, 0.20 | −0.9 | −1.3 |
| rung 2 | −19.0 | −20.1 | −13.2 | −4.3 | −3.9 | 18.2 | 0.38, 0.20 | 0.38, 0.12 | −1.1 | −2.1 |
| rung 3 | −18.7 | −19.9 | −12.2 | −4.7 | −4.1 | 18.1 | 0.41, 0.20 | 0.45, 0.15 | −0.9 | −1.6 |
| the moment of being seen | −18.2 | −19.6 | −11.4 | −4.2 | −4.0 | 17.8 | 0.47, 0.23 | 0.49, 0.19 | −1.2 | −2.0 |
| a warning (the siren) | −18.0 | −18.9 | −13.5 | −4.5 | −5.9 | 15.0 | 0.42, 0.17 | 0.36, −0.05 | −0.9 | −0.9 |
| five jets over | −18.4 | −19.0 | −12.8 | −4.1 | −4.2 | 17.6 | 0.30, −0.06 | 0.36, 0.02 | −1.4 | −1.3 |
| the tank fires | −19.4 | −20.9 | −18.9 | −4.4 | −4.3 | 17.8 | 0.35, 0.22 | 0.36, 0.25 | −0.9 | −1.2 |
| an end sheet | −15.9 | −15.9 | −13.7 | −4.9 | −4.9 | 26.3 | 1.00, 0.36 | 0.99, 0.52 | −0.9 | −0.9 |
| paused | −57.4 | −57.4 | −54.1 | −43.2 | −43.2 | 16.6 | 0.97, 1.00 | 0.97, 1.00 | −0.9 | −0.9 |

The correlation's worst is of any audible 400 ms. No state's peak passes −3.0 dBTP, (−2.9 for one ear), so the ceiling of −1 holds in all. The limiter's
0.9 dB is what the node reports when nothing reaches it; the most it takes is a delivery's stamp over flight (5.2 dB for a moment, 4.2 before). Calm flight
moved by 0.1 LU, the street, afloat and inside are 0.6 to 0.7 up (closer), and the watched, warned and passed states 0.6 to 1.5 down (more than 1 dB at rungs 2 and 3, at being seen and at the gun),
because the harbour falls away behind what matters. The passes that were approved are where they were, by `tools/measure-sound.cjs`
(260 sounds, none failed): one jet −14.1 LUFS, three −13.5, five −13.8, the helicopter −19.5, the band −21.1 (−15.2 at full volumes), the worst mix −3.2 dBFS. Measured before the merge with `score67` and again after it: the two agree to 0.1, because the music is far under the effects in every state. (Of the title only the opening 16 s are measured, and they are played by the same instruments as before.)

### Each way of listening

| State | Speakers | Headphones | One ear | Even sound |
| --- | ---: | ---: | ---: | ---: |
| title | −46.6 | −46.6 | −46.6 | −35.9 |
| briefing | −21.4 | −21.4 | −21.2 | −33.4 |
| calm flight | −23.0 | −22.9 | −22.6 | −21.9 |
| a street, on foot | −20.5 | −19.6 | −21.7 | −20.9 |
| afloat | −25.5 | −25.1 | −25.1 | −22.8 |
| inside (S-197) | −17.7 | −16.8 | −17.6 | −19.9 |
| carrying | −24.1 | −24.3 | −23.9 | −22.0 |
| watched, rung 1 | −20.4 | −19.7 | −20.8 | −20.8 |
| rung 2 | −20.1 | −19.7 | −20.2 | −20.7 |
| rung 3 | −19.9 | −19.5 | −19.0 | −20.6 |
| the moment of being seen | −19.6 | −19.1 | −19.2 | −20.5 |
| a warning (the siren) | −18.9 | −18.2 | −18.5 | −20.1 |
| five jets over | −19.0 | −18.3 | −17.3 | −20.4 |
| the tank fires | −20.9 | −20.0 | −21.7 | −21.1 |
| an end sheet | −15.9 | −15.9 | −15.4 | −25.2 |
| paused | −57.4 | −57.4 | −57.0 | −46.8 |

LUFS. Headphones are within 1 LU of speakers in every state, one ear within 1.8 (it is one channel in both: a pass, whose sides are strangers, comes
out louder). Speakers' worst 400 ms of correlation is −0.05; headphones reach −0.42 at the third rung, which is what a sound at one ear is, and nothing sums them.

### What must be heard, over the bed (the most any third of an octave rises, dB)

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

At the third rung the ladder's own cues, the shout, the whistle and the shutter gained 4 to 20 dB. Elsewhere most cues lost a few, and
two are weak. **The delivery's stamp**: 3 dB over in a street and 4 at the third rung (6 and 9 before). It is a low thump, and it is heard only
with the music off: otherwise the score's sting is played in its place, which was not measured over the bed. **The siren**: 4 dB over in the state
it brings about itself (3 before), 5 to 6 in a street and at the third rung (8 and 12 before). A step back of 7 dB under a cue in place of 4 was
tried and gained the stamp nothing (3.1 against 3.4 dB in a street), so it is 4, as it was. Each figure is one rendering.

### Round and over the head (noise at 30 m)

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

### Music in the world, beside its source

Four metres off, against the same music placed nowhere, which is the level `score67` gave it (dB, over 14 s; `measure-stage.cjs besideMusic`):

| Source | Listening | ahead | to the right |
| --- | --- | ---: | ---: |
| bandstand | speakers | +0.4 | +0.5 |
| bandstand | headphones | −0.1 | +0.2 |
| bandstand | one | +0.2 | +0.2 |
| parade | speakers | +0.8 | +0.8 |
| parade | headphones | +0.1 | +0.1 |
| parade | one | +0.5 | +0.5 |
| wireless | speakers | +0.6 | +0.7 |
| wireless | headphones | −1.9 | +0.3 |
| wireless | one | +0.4 | +0.4 |

Within 1 dB everywhere but a wireless straight ahead on headphones, 2 dB under; why was not looked into.
The first time this was measured it was 3 to 11 dB **over**: the stand's share of the hall left before the music's bus, passed the effects'
12 dB trim and did not follow the music's volume, so a band's echo would have gone on with the music off. It goes by a gain that follows the
bus now (`Engine.setMusicGain`), and `stage.test.ts` walks the graph to hold it.

### What stands between, on the real town

| From | Loss | Low-pass | Hall |
| --- | ---: | ---: | ---: |
| The lawn, 20 m from the band | 0 dB | open | ×1 |
| 40 m up, 67 m off | 0 dB | open | ×1 |
| Behind the houses, 100 m west | −11.7 dB | 650 Hz | ×1.67 |

A way of 30 m costs 1.7 µs in Node and sixty a second is the most that can be asked, so about 0.1 ms in a second; a look for faces is 0.3 ms, once a second at
most. (Counted by the rule that a test holds, not measured in File 1's opening: `stats().rays` is there for it.)

### What each place answers

RT60 by octave is in `docs/sound/effects.md`. The old halls had a fault: the middle band's tail ran on past 4 kHz, so no top
died first (open 0.80 s at 4 kHz against an aim of 0.35; now 0.53).

### Beds coming round (1.00 is a loop)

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
| `bed_river` | 0.96, 20.1 | 0.30, 21.3 | 0.60 | 0.05 |
| `bed_wind` | 0.89, 25.4 | 0.28, 12.3 | 0.84 | 0.10 |
| `src_buoy` | 0.85, 13.8 | 0.18, 22.1 | 0.87 | 0.16 |
| `bed_mud` | 0.86, 23.7 | 0.07, 16.2 | 0.63 | 0.07 |
| `src_sub` | 0.83, 5.0 | 0.06, 16.0 | 0.70 | 0.07 |
| `bed_hull` | 0.76, 12.2 | 0.14, 1.0 | 0.44 | 0.08 |
| `src_paddles` | 0.73, 9.7 | 0.12, 1.1 | 0.56 | 0.15 |
| `bed_town` | 0.72, 22.6 | 0.07, 11.5 | 0.16 | 0.06 |
| `bed_water` | 0.61, 11.9 | 0.09, 22.3 | 0.36 | 0.08 |
| `bed_creek` | 0.26, 7.9 | 0.13, 6.5 | 0.48 | 0.08 |

The rest were under 0.45 and still are. Highest now: the swell (0.41 at 8 s, its own period) and boots in step (0.35).

### Cost

- **Rendering**, the worst there can be (24 voices, 12 placed beds, five jets, the hall; Chromium offline, this machine shared with others):
  speakers 702 ms of processor for a second of sound, headphones 762 (+9 %), headphones with six by the dear way 652. So HRTF is not dear against the rest,
  and every voice has it, but on a telephone. The states above took 31 to 187 ms a second, against 44 to 165 before, on a machine whose load was not the same. (The worst case was measured before the merge, which added one gain to the graph.)
- **Download**: the page's script +24.6 kB (+9.4 kB gzipped); the bench is 15.9 kB and only the sound board loads it.
- **Memory**: four halls more, about 1.6 MB when all have been used; nothing more is baked for the beds.
- **Load**: to the title, a build of `316957e` and one of this branch before the merge, turn and turn about, three each: 67.7, 56.1, 57.5 s before; 54.9, 49.2, 53.4 s after. No slower. The machine was busy with other agents' browsers throughout, so the seconds mean nothing by themselves.

## Decisions for the owner (built as recommended, all open)

- **D495** "Listening on" begins at **Speakers**: it is the approved balance, and a browser cannot tell what is plugged in.
- **D496** The ear does not bank with the picture.
- **D497** "Even sound" (loud less loud, quiet less quiet) is offered, **off** by default.
- **D498** Sound captions say where when it is not ahead: "[A guard shouts, behind you]".
- **D499** A guard's voice loses at most 6 dB behind a wall, a cue nothing: play before physics.
- **D500** The ear closes by up to 10 dB under a jet or the gun, and comes back over two to three seconds.
- **D501** The music is moved by the states too (−8 dB in a pass, +2 at the third rung).

## Handoffs

- `src/gull/app/sound/music/player.ts` (score67's file): `MusicHost.stand`, `toStand`, `playsAt`, and the wireless's pan joined to its stand.
- `src/gull/app/sound/scoreWatch.ts` (score67's): `Wireless.from`, where a set in a room is heard from (the Dolphin's window on its street: the set is in the middle of the house, under a roof at 11 m, and could never have been clear), and `wirelessAt` returns `at`.
- `src/gull/app/sound/ledger.ts` (score67's): five rows for the new halls, then the page and the notices written again.
- `src/gull/app/audio.ts`: `musicStand`, `dropMusicStand`.
- Nothing under `src/gull/game/` was changed. Nothing was baked or drawn.

## Left, by what a player would notice

1. The delivery's own stamp is a low thump that hardly stands over a street or the third rung. With the music on nobody hears it: the score's sting is played *in its place*, and the sting over the bed was not measured.
2. The wirelesses are heard and not drawn (D507), and on headphones a set straight ahead is about 2 dB under its level.
3. The train shed is the only roof that shuts the world out by rule; an awning or a doorway is not one.
4. The score is about 25 dB under the effects at the defaults (the title's opening −46.6 LUFS, a street −20.5): not mine to raise, but the states cannot make it matter while it is.
5. Moving things' sounds stay with them; a guard who walks while he shouts does not carry his shout.

## Checks

Each file alone, exit code 0, after the merge with `score67`: `stage` 20, `stagePlaces` 9, `loops` 4, `music` 11, `music67` 16, `audioLedger` 7, `sound` 37, `foley` 14, `folkBand` 8, `bandPlay` 13, `soundStore` 1, `soundPlaces` 4, `jetSound` 10, `wildlifeCalls` 13, `story` 16, `text` 6, `playbill` 5, `ownership` 6. Type check, lint and build pass. `tools/measure-sound.cjs`: 260 measured, none
failed. No bake, no drawing, nothing under `src/gull/game/`. The whole of `npm test` and the browser suites were not run here: they are CI's.
No command was refused.

The reel (2 min 19 s; 16-bit WAV and MP3) is not in the repository: `/tmp/claude-0/s/115872963749/scratchpad/agents/soundstage/reel/headphones.mp3` and
`speakers.mp3`. A jet over the head; past the bandstand and round a corner; past the inn's wireless; over File 2's band; the long call
between the castles; into the train shed; three jets and the ear coming back. Its walls are boxes and not the town's.

## For `CLAUDE.md`

- **The sound has a stage, and one table says how it is mixed.** The ear is `earOf` (`src/gull/app/sound/stage/ear.ts`: half
way from the camera to the gull, up and down with the picture, never banked), and every placed sound goes through a `Placer`
(`placer.ts`): equal power with rules for behind and overhead on speakers, HRTF on headphones, everything in both for one ear
(Settings, "Listening on"). The panner has no distance law: `fallOff` and `airAt` (`fx/mix.ts`) are it. What stands between is read
off `World.drawnTop`, six ways a tenth of a second at most (`between.ts`), and is the sound's alone: a guard hears by the game's rule. The
place's answer is `roomOf` and `facesAbout` (`place.ts`), the mix's state `stateOf` and `MIX` (`states.ts`; calm is the
approved balance), and a new loud thing joins `LOUD` (`fx/mix.ts`) so that the ear closes under it. A bed's texture is played in
pieces (`strand.ts`), never as a loop: `tests/gull/loops.test.ts` holds it, `npx tsx tools/foley/loops.ts` prints it. Music in the
world goes through `GameAudio.musicStand`. Measure a change with `PORT=<yours> node tools/measure-stage.cjs states` on a built
`dist/`; `tests/gull/stage.test.ts`, `stagePlaces.test.ts`.
