# Agent habitat: each kind of place sounds like itself

Branch `agent/habitat`. The owner (O-80) found the soundscape repetitive, the same everywhere, water-forward and
dominated by bells. Everything is still synthesised in code; no recording was used or fetched, and no dependency added.
The owner has heard the lead's first step (the cues, sparser beds) and said "the new sounds are better"; nobody has yet
heard what this branch adds, which is all by measurement. `main` at 8f378d1 is merged in.

## What each place sounds of, and why

| Place | It leads with | Why |
| --- | --- | --- |
| The Embankment, a street | people's murmur, boots, voices, the road; at the rail, laps | the town's level follows the street's people on a log curve: three make none, half a dozen in a lane 0.2, 45 the whole |
| A lane, gardens (Townstal, Kingswear's hill) | sparrows, a blackbird, a wood pigeon, a far dog, a gate; swifts over the roofs by day | roofs without a crowd |
| The church towers, castles, the College | jackdaws, placed at the tower | fixed places |
| A wood | chiffchaff, great tit, wren, pigeon, leaves; rooks far, a buzzard seldom; an owl after dark | canopy cover, not a count of trees |
| Hill fields | grass, a skylark, sheep, a cow, a tractor seldom | open ground well over the river, with neither roofs nor trees |
| Old Mill Creek, mud | curlew, oystercatchers, redshank, the mud ticking; louder as the tide bares it | tidal flat about the gull |
| A quay | a fender, a line, a dinghy, feet on boards | a made edge at a quay's height |
| Mid-river, moorings | wind, gulls, a launch a long way off, a tern; halyards | open water; no lapping |
| The castle's rocks | waves 8 to 12 s apart, two sets; kittiwakes | rock and beach south of the castles |
| The Range | the swell's breath | `sea` |
| File 5's dawn | two blackbirds, a wren, a pigeon, far | |

What stops it repeating: things that call do so in spells with silences, from one compass bearing that stays put as the
gull turns; the next spell is another creature somewhere else. No take is played while it is among the last half of
its sound's takes. Loops hold only noise: the town's murmur had the same snatches of talk every 11 s, now removed. No
bell is in any bed but the boom's own buoy.

## Measured

Offline renderer, one minute standing still, default volumes. "Before" is the branch's start. The full table (each
bed's level and count, octaves, soonest repeated take) is in `docs/sound/effects.md`.

| Scene | LUFS before | LUFS now | dBTP now | Leading beds (dB RMS) | Soonest a take came again |
| --- | ---: | ---: | ---: | --- | --- |
| journey, 180 s | | −29.6 | −10.0 | −24.9 (Embankment) to −36.7 (moorings) by tens of seconds | lap 9.1 s |
| quay | −25.2 | −25.6 | −3.0 | road −30, town −38, water −38 | boot 2.6 s |
| moorings | −34.4 | −33.5 | −10.5 | wind −39, gulls −43, halyards −46 | lap 7.6 s |
| river | −29.9 | −30.3 | −8.9 | wind −38, gulls −44 | flap 14.2 s |
| street | −26.0 | −29.8 | −13.6 | town −34, road −39, gardens −42 | boot 3.4 s |
| gardens | | −35.1 | −5.6 | gardens −42, wind −42 | gull_far 33.0 s |
| tower | | −30.9 | −7.1 | town −36, wind −41, tower −41 | boot 4.5 s |
| wood | −33.3 | −31.1 | −16.8 | wind −40, wood −40, leaves −41 | chiffchaff 55.6 s |
| field | | −31.4 | −14.5 | fields −37, wind −39 | tractor_far 27.5 s |
| creek | | −33.8 | −8.5 | creek −40, wind −44 | mud_pop 7.8 s |
| cliff | | −30.1 | −4.9 | surf −34, wind −39 | lap 8.1 s |
| range | | −32.0 | −15.4 | swell −34, wind −39 | swell_breath 39.7 s |
| dawn (File 5) | | −32.3 | −15.1 | fog −35, dawn −42 | none |
| night | | −31.8 | −18.8 | wind −38, leaves −40, owl −54 | gull_far 24.9 s |
| below decks | −22.8 | −22.7 | −2.6 | S-197 −28, hull −29 | boot_steel 2.1 s |

**The calm harbour is no busier than the one the owner liked.** A first pass had made the moorings 1.7 LU louder, with 56
audible sounds a minute against 44. The launch, the tern, the wash and the quay's timber were cut back: 48 now (the
spells are chance draws), and the quay and mid-river are within 0.4 LU of what they were.

A repeated take has its pitch, level, brightness, distance and side drawn afresh. Noise textures come round every 4 to
13 s. The quiet places are under the brief's −26 to −30, as it allows for an empty one. The fields, surf and swell are
louder than the wind there: they are what the place is. In the river, the moorings and the gardens the wind is level
with or over the place's own bed, so those three are told by what calls rather than by loudness.

The most-heard sounds, what was wrong with each by its spectrum and what was done, are in a table in
`docs/sound/effects.md`. In short: laps, far gulls and far voices were baked with nothing over 2 to 4 kHz and then
dulled again by the air; the wind swelled in both ears at once; the squawk was one phrase in five takes. `flap` has 16
takes, and an easy beat now brushes where it used to click. **The sink of 14 dB over five beats** (`game.ts`): keep it.
From −8 dB it puts a kept-up beat near −46 LUFS for its loudest 0.4 s, about 6 to 20 dB under the places; deeper would
lose it over the town, shallower would put 330 a minute level with a quiet garden. (That is reckoned from the baked
level, not measured in the mix.)

## Memory and bake

In the real game in Chromium here, five minutes by the clock in each file with the gull put down somewhere else every
25 s (twelve places, so harder than play; a software renderer, so far fewer minutes of game time):

| | Held after 5 min | Sounds baked | Longest single bake (worker) | Longest on the main thread |
| --- | ---: | ---: | ---: | ---: |
| Free flight | 63.0 MB | 142 | 414 ms | 6.4 ms |
| File 1 | 63.0 MB | 152 | 335 ms | 2.6 ms |
| File 6 | 63.5 MB | 143 | 403 ms | 8.8 ms |

On the sound board, after the first press: five sounds ready at 0.26 s, 22 at 0.76 s, all 48 of the set baked ahead at
1.33 s (24.3 MB). In the game the same worker shares the machine with the renderer, and is slower: 25 s after File 1's
first press 45 bakes were still waiting. A sound not yet baked plays its old synthesised layers.


- In Node on this machine: the set baked ahead is 34.5 MB in 1.6 s; the longest single take is 42 ms, in the worker.
- Everything a file could ever ask for: free flight 99 MB, File 1 68 MB, File 6 62 MB. So a long free flight does reach
  the cap and bakes some places again on returning to them. All three readings above are at the 64 MB cap.
- `FxStore` now lets go of the longest unheard at 64 MB (it was 36 MB) and never of the cues and the gull's own
  sounds (`hold`): otherwise a long flight through many places could drop the squawk.

## How it was verified

On the final code (4439f08; since then only documents, and one log line out of a test):

- `npm test`: 231 files, 1,986 tests, all pass (35 minutes here). Type check, lint and build pass.
- `npm run e2e -- --only sound`: 14 of 14. `tools/measure-sound.cjs`: 208 measured, none failed, worst-case mix
  −3.3 dBFS. The sound suite had failed first, on two beds: see `measure.ts` below.
- CI on the branch: every job passed, all five unit parts and all seventeen browser suites.
- `tests/gull/soundPlaces.test.ts` puts a gull in each kind of place on the real town and holds what leads there.

## Handoffs and interfaces

- `src/gull/app/audio.ts`: one line, `store.hold('fx', WARM_FX)`, outside my ground.
- `src/gull/app/sound/measure.ts`: a bed silent for six seconds is listened to for 45 and then 240 before it fails.
  Before this, `sound` failed on the owl's and the swifts' beds, which are between calls more often than not.
- New sound names are in `recipes.ts`; none was renamed. `fx/strew.ts` holds the scatter rules for the engine, the
  schedule (`Engine.scheduleBed`, which the film uses) and the renderer. `fx/reckon.ts` reckons a bed's loudness.
- The tests' real town stands houses on their pads, so it read too few roofs. `tests/gull/soundPlaces.ts` gives the
  sense the bare ground instead. The game's own sensing of roofs was not changed.
- `tools/foley/audition.sh <outdir>` writes the MP3s in listening order, the journey first.
- `CLAUDE.md`'s two paragraphs on sound still say 116 one-shots, 29 textures, three to ten takes and 36 MB: the lead's
  to change.

## What could not be done, and what is left

- No one has heard it. Every bird and beast is from memory of the creature and its sonogram, not checked against a
  recording: the skylark, the blackbird and the sheep are the likeliest to sound made.
- The streets, the quay, the cliff and the Range are still weak at 8 kHz (18 to 25 dB under their loudest octave).
- "Cues stay well over the beds" is reckoned (an order done about −17 LUFS momentary against the Embankment's −25), not
  measured in one mix.
- A garrison post's tea still has a small china clink. It is a cup, not a bell, but it rings.
- `tools/promo/sound.cjs` was not run; `scheduleBed` keeps its shape and is under test.
- Commits carry the attribution the session's system gives, not the line in the launch file.

## Decisions for the owner

| # | Question | Built as the default |
| --- | --- | --- |
| D158 | May the birds be real recordings, if CC0 ones can be found? | No: all synthesised. *Recommended: listen to `20-birds.mp3` first; if any are replaced, the skylark and the blackbird first.* |
| D159 | How busy and how loud are the places? | Sparse, with silences: about −25 LUFS on the Embankment, −30 to −36 elsewhere. The levels are in `habitats()` (`soundscape.ts`), the spacing in each bed's `spell`. *Recommended: as built.* |
| D160 | How much memory may the effects take? | 64 MB at most (it was 36). At 36 the cues and the gull's own would fill it and every place would be baked afresh at each visit. *Recommended: as built; the phones it might trouble have not been tried.* |
