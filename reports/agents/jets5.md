# Agent `jets5`: the jets heard as they come, one to five of them, from either end

Branch `agent/jets5`, from `lead/b10`, with `lead/b10` merged. Brief: `reports/agents/briefs/jets5.md` (O-95).
All four items are built, the pass from the sea included. No bake: nothing of this is solid and no grid is touched.

## 1. What was wrong, and what is heard now

A pass was three recordings fired by the mission's clock. Loudest is over 400 ms, LUFS, at the default volumes; `s` is
seconds after the warning. Both columns are the aircraft alone, rendered in Node by the same chain (`tools/foley/heard.ts`).

| Heard at | Nearest | Before: one and three | After: one | three | five |
| --- | --- | --- | --- | --- | --- |
| Embankment's rail | 21.4 s, about 200 m | silent 13 to 20 s; -11.7 at 22.6 s | -13.1 at 21.3 s | -12.6 at 21.4 | -12.9 at 21.6 |
| Castle, Old Battery | 33.8 s, about 75 m | silent 13 to 32 s; -12.1 at 35.0 s | -11.7 at 33.4 s | -11.3 at 33.7 | -11.4 at 33.9 |
| Kingswear's platform | 23.6 s, 130 to 200 m | silent 13 to 22 s; -11.6 at 24.8 s | -13.1 at 23.8 s | -11.8 at 24.2 | -11.7 at 24.3 |
| Mid-river at 30 m | 22.0 s, about 20 m | silent 13 to 20 s; -12.2 at 23.1 s | -10.8 at 21.3 s | -10.1 at 22.0 | -10.3 at 23.1 |

- **Before**: the approach was the same four swells everywhere (-34 to -14 LUFS over 12 s, centre 650 to 950 Hz throughout,
  dead centre), then nothing at all until the aircraft were there, then a roar 1.2 s late, and silence five seconds
  after. Three aircraft measured exactly as one.
- **After, one aircraft at the Embankment**: -40 LUFS at the warning, -32 at 4 s, -26 at 12, -21 at 16, -14 at 20, -13 as it
  goes by, -20 four seconds later, -27 at nine, and it fades out with the aircraft. The spectrum's centre goes from
  190 Hz at the warning to 390 at 12 s and 1,260 overhead, and back. It comes from up-river on the left (-14 dB right over
  left), crosses in front at 21 s and goes off to the right (+13). At the castle it rises for 34 s without a gap.
- **Three and five** pass over a longer time and not much louder (+0.5 to 1.4 dB): the approved level is a flight's.
- **In the browser** (`tools/measure-sound.cjs`, the engine itself): the four seconds about the nearest are -14.1 LUFS for one,
  -13.4 for three, -13.7 for five, -13.4 for five from the sea, sample peak -4.3 dBFS; 213 sounds measured, none failed.

**What drives it.** `src/gull/app/sound/fx/jets.ts` (`hearJet`, pure): each aircraft has three loops, a low rumble that carries, a
compressor's whine loudest ahead of it, and a tearing roar loudest behind it. Their levels, pitch, dullness, side and the
sweep of the echo off the water come from where that aircraft was when the sound left it and how fast it was closing, from
the game's own poses every frame. `Engine.setAircraft` plays it and lays the next moments ahead for slow frames;
`sound/driver.ts` feeds it. Each type has its own note. All synthesised, on the main engine: 12 nodes an aircraft and
under 1.5 MB of loops in all. The quick mute, the pause and the indoor muffling work as for every other sound.
`jet_approach`, `jet_pass` and `jet_away` are gone; the film's cut plan (`tools/promo/cut.json`, `mkcut.py`) now names the loop
`src_jet`, and **the film has not been re-rendered**.

## 2. From the sea (D262: built)

One pass in three outside File 1 comes in over the Range, between the castles and up the harbour on the same line at the
same height, and climbs away over the reach above the Higher Ferry (`SEA_PATH`). The warning is 12 s to the castles.
`tests/gull/jets.test.ts` flies the whole lane both ways: at worst 15.3 m over the grids, 16.8 m over the
scenery's things, 6.5 m over the mast ceiling, 98 m over the hills outside; the town has 18 s and more; a gull in the way
that goes low or turns aside is untouched at five places from each end, and one that does neither is struck or washed.

## 3. The formations and the policy (D263)

Seen from above, the lead first, flying up the page; any may be flown the other way round. A step back is 40 to 56 m, a step
aside 18 to 28 m, both drawn for each flight; every wingman is 5 to 22 m late on his place, a straggler up to 66 m.

| Aircraft | Shapes |
| --- | --- |
| 1 | alone |
| 2 | a pair (one step back and aside); a pair in trail |
| 3 | echelon (a slant line); vic (one either side); in trail; a pair, and a straggler six steps behind |
| 4 | finger four (one on one side, two slanting back on the other); box (a diamond); two pairs, the second five steps back; a vic and a straggler |
| 5 | vic of five (an arrowhead); all in trail; echelon; a vic, and a pair five steps back; finger four and a straggler seven steps back |

Never the last pass's shape again (but one alone is one alone). Wingmen fly 1.5 to 4 m under the lead, or, one flight in four,
2 to 6 m over him. The type is the lead's, and in about half the flights of three or more the last of them, or the
second pair, is another. The line is up to 42 m off the river's middle and no aircraft over 58 m; the height is 44 to 52 m.

| File | One / two / three / four / five (per cent) | From the sea |
| --- | --- | --- |
| 1, the first pass | 45 / 55 / 0 / 0 / 0 | never |
| 1, the second | 30 / 45 / 25 / 0 / 0 | never |
| 3 and 4 | 20 / 35 / 25 / 20 / 0 | one in three |
| Free flight | 18 / 24 / 24 / 17 / 17 | one in three |

A first-time player is being taught what a pass is, so File 1 keeps it small and to the way Mother says. Files 3 and 4 have an
errand under the line, and four is a crowd over it already. Free flight has nothing to spoil. Files 2, 5 and 6 have none,
as before. How often they come is unchanged.

The plate now stays up until the last aircraft has gone by: it used to go three seconds after the first, and a
straggler can be four seconds behind.

## 4. New lines of text

- Plate: `Jets from the sea: go low · N s`
- Mother (urgent, in place of the up-river line when a file's first pass comes that way): "Aircraft coming in from the sea,
  Scrumpy. When the flock goes low, go low. Or sit on something. They do not stop for gulls." (123 characters)
- Mother (colour, once a file, after a flight of five, into a quiet radio): "Five aircraft, for one river. The Air Regiment had
  fuel left over and the year is half gone. It will be entered as training." (124)
- Captions: "Jets coming in from the sea", "Jets going away up the river"; on the sound board only, "Jet engines".

## 5. Audition files

In `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/` (not in the repository), 48 kHz, default volumes:

- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/after-castle-five-from-the-sea.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/after-castle-five.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/after-castle-one.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/after-castle-three.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/after-embankment-five.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/after-embankment-one.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/after-embankment-three.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/before-castle-one.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/before-castle-three.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/before-embankment-one.wav`
- `/tmp/claude-0/s/115872963749/scratchpad/agents/jets5/audition/before-embankment-three.wav`

There is no "before" of five: the old game never flew more than three. "Three" is the vic, "five" the vic of five.

## 6. Checks

Each test file on its own, by exit code. `npm run typecheck` 0, `npm run lint` 0, `npm run build` 0.

- **0**: jets, jetSound (new), jetsFiles, jetsLights, jetsSkin, sound, bandPlay, foley, soundPlaces, soundStore, m1pilot, m3pilot, m4pilot,
  firststarts1, firststarts2, strangerFinishes1, strangerFinishes34, openings, turns, coachJets, helicopters, cruiser, samPractice, samWake,
  tankGun, medals, story, text, voices, lastwords, narrator, passages, priority, m1take, m1sugar, m3, m4, planprompt34.
- `m3pilot` failed (1) on the first merge of `lead/b10`, as it did in the lead's own CI there; with the lead's repair merged it is 0.
- `node tools/measure-sound.cjs`: 0 (213 sounds, none failed).
- **CI on e0daa8e: every job passed**, the five parts of the unit tests and every browser suite, `budget` among them. A run before
  it (0b00eaa) failed on a slip in a test's title, mended in the next commit.
- Not run here: the whole `npm test` and the `budget` suite locally (the machine's browsers were taken); CI ran both.
- Pictures: `docs/screenshots/jets5/formations-performance.jpg` and `formations-balanced.jpg`. The formations read as what they are
  from the water and the castle; the last picture of each sheet is five set side by side for the budget, not a flight.

**What moved in the files' flights.** The time of a file's first pass is the same on every seed; how many come, their line
and every later pass are new draws. `jetsFiles` now forces the most aircraft a file may have, from the river and the sea
in turn, at 0, 25, 50 and 75 s (it was 80): Files 1, 3 and 4 finish as they did, no strike, nothing spotted. Both `firststarts`
pass with no limit changed. In `jets.test.ts` the gull that "does nothing" now flies the lead's own line; aimed at him from
two kilometres off, the river's bends led it out of his way.

## 7. The budget with five

The suite passes on both presets, no cap raised; its own views hold no aircraft. So five were set side by side 110 m
before the eye in its two free-flight views, closer together than any flight (`tools/jets5/shots.cjs`), and what they add put
on the suite's figure:

| View | Five add | Suite's figure with them | Cap |
| --- | --- | --- | --- |
| Performance, town roofs | 21 calls, 47 k triangles | 420, 3.59 M | 435, 3.65 M |
| Performance, Lower Ferry | 21, 46 k | 684, 4.15 M (4.146) | 730, 4.15 M |
| Balanced, town roofs | 31, 61 k | 932, 8.65 M | 1,000, 8.80 M |
| Balanced, Lower Ferry | 31, 58 k | 1,314, 8.61 M | 1,370, 8.75 M |

Inside every cap, by next to nothing in performance's Lower Ferry. To get there, an aircraft near to now casts its plain
shape's shadow: before that five added 130 k on balanced. A real flight beyond 180 m adds 11 calls and 13 k on performance,
21 calls and 25 k on balanced.

## 8. In `CLAUDE.md`, now wrong

- The jets' rule: "flies one, two or three aircraft of 1967 down `RIVER_PATH`" (one to five, and `SEA_PATH`); "at 44 m above datum
  (`PASS_H`)" is the lead's lowest, 44 to 52; "the warning (12 s: a roar that grows…)" is now the aircraft themselves; "`tests/gull/jets.test.ts`
  flies every slot" (it flies the whole lane, `LINE_HALF`, both ways, and holds every flight drawn to that lane). Worth
  adding: a new shape is one line in `JET_SHAPES`.
- `docs/sound/effects.md` and `docs/sound/music.md` are put right.

## 9. Still wrong, or open

- Nobody has listened to it: it was made and judged by measurement. The audition files are for the owner's ear.
- The Embankment and the platform hear one aircraft 1.4 to 1.5 dB under the approved peak and mid-river hears it 1.4 to 2.1 dB over:
  loudness now follows the distance, and the old recordings did not. `JET_LEVEL` (`fx/jets.ts`) moves all of it.
- The river's bends and hills do not hide the sound: an aircraft behind a hill is heard as if in the open.
- Performance's Lower Ferry view has about 4 k triangles to spare with five aircraft in it.
- The promo film still has the old sound until it is rendered again.

No `// handoff:` was left. Files outside the brief that changed: `src/gull/game/soundscape.ts` (`outsideOf`), `src/gull/app/sound/fx/mix.ts`
(the speed of sound is exported), the film's cut plan, `tests/gull/bandPlay.test.ts` (its jets' half moved to `jetSound.test.ts`).

## Decisions

| | Question | Built, as recommended |
| --- | --- | --- |
| D262 | Do passes come from the sea too? | Yes, one in three, outside File 1 |
| D263 | How many, by file? | The table in 3: two then three in File 1, four in Files 3 and 4, five in free flight |
| D264 | Should five be much louder than one? | No: 0.2 to 1.4 dB, so the level approved on 22 December stands; five are told by how long they take |
| D265 | Should Mother remark on five? | Yes, once a file, only into a quiet radio |
