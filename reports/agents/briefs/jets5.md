# Brief: the jets heard coming, and up to five of them (agent jets5)

Branch `agent/jets5`, preview port 4371, decisions D262 to D265. Read `CLAUDE.md` and `reports/agents/briefs/dec14.md` first.

The owner, 24 December 2026 (O-95), in their words:

> Please improve jet sounds as they approach from down river and increase randomness up to 5 jets.

## Why

The Air Regiment's pass is the game's best surprise and it is heard before it is seen. Today it is three one-shot recordings fired by the clock (`jet_approach`, `jet_pass`, `jet_away` in `src/gull/app/sound/recipes.ts`), the same wherever the gull is and however many aircraft come, and a pass is one, two or three aircraft in one echelon (`Jets.begin`, `src/gull/game/jets.ts`: `sizes` in `JET_POLICY`, three movers, three slots). The owner flies free flight for long sittings: after four passes they have heard and seen every pass there is.

Nobody building this can hear. Every level and every change is set by measurement (`tools/measure-sound.cjs`, port 5430; `src/gull/app/sound/measure.ts`; `reports/agents/sound.md`, `foley.md`, `maestro.md`, `habitat.md` say how the sound is built and measured), and the owner is sent audition files.

## What to do, in this order

1. **Hear it as the player does, in numbers.** Stand a gull at four places (the Embankment rail, the castle's Old Battery, Kingswear's platform, mid-river at 30 m) and record a pass of one and of three aircraft as heard there, from the warning to silence: the level over time, the spectrum's centre over time, left against right. Say plainly what is wrong with the approach: does it start from nothing or switch on, does it grow, does it come from where the aircraft are, does three sound different from one, does the roar arrive when the aircraft does. Put the figures in your report.

2. **The approach, redone.** A pass should be heard as an aircraft is: far off, a low rumble that carries (the high end lost to distance), then the whine of the compressor as it nears, then the tearing roar as it goes over, falling in pitch as it passes, and a long rumble away. Drive it from where the aircraft actually are and how fast they close (each aircraft's own distance and closing speed from the game's poses, as the helicopters' `src_heli` follows its machine), not from a clock, so that a pass heard from the castle is not the pass heard from Sandquay and five aircraft go over as five. Keep the levels the owner approved on 22 December ("Levels are right": the pass's peak where it is now, by the same measurement), keep the quick mute and the captions, and keep the cost: no new audio thread, no sample downloaded, everything synthesised and under the sound's own budget (its report says what that is).

   The owner wrote "from down river". In the game every pass flies down the river, from above the Higher Ferry to the sea. Whether the owner means the sound of that approach, or wants passes from the sea as well, is not certain: **D262**. Recommended: build both: a pass may come from either end (say one in three from the sea, on the file's seed), if and only if `tests/gull/jets.test.ts` flies every slot both ways with its 10 m of clear air, the climb-out over the cruiser holds, and the warning's count, the flock's going low and Mother's line are right for either end. If it cannot be made safe in the time, do the sound and say so.

3. **Up to five, and no two passes alike.** One to five aircraft on the file's seed, in free flight certainly and in Files 1, 3 and 4 by a policy you choose and defend (**D263**: a first-time player in File 1 should not meet five). Vary what the eye and ear read: the count, the formation's shape (echelon, a vic, line astern, a pair and a straggler, a singleton well behind), the spacing and the lateness, the types within it (the three that exist, drawn already: no new aircraft model), the line's offset and height within what the tests allow. Every slot of every shape keeps the rule in `CLAUDE.md`: 10 m clear of everything, a gull under `SAFE_LOW` or on its feet never touched, a strike one rung and never the end of a file, no jets while a helicopter is about. The drawn aircraft are instanced from the game's poses (`src/gull/view/jetsView.ts`): five must stay inside the `budget` suite's caps on both presets, with their far shapes (read `docs/perf/budget-after.md` before touching a cap; do not raise one without the lead).

   The schedule's draws change with this, so every file's passes move: run the files' flights that lean on them (`tests/gull/jetsFiles.test.ts`, `jetsLights.test.ts`, `firststarts1.test.ts`, `firststarts2.test.ts`, the pilots of Files 1, 3 and 4) and say what moved.

4. **Audition files and the words.** Render, into your scratch directory and not the repository, WAV files of a pass of one, of three and of five heard from the Embankment and from the castle, before and after, at the game's default volumes, named so the owner can tell them apart; list them in your report for the lead to send. If the plate's warning or Mother's line must say "from the sea", write it in the game's voice (under 140 characters, no exclamation marks from Section G) and list every new line.

## What binds you

- Game logic stays deterministic and DOM-free (`src/gull/game/`): `Rng` only. The view draws from the game's poses.
- `CLAUDE.md`'s paragraph on the jets is the law as it stands; where your work changes a figure in it, say exactly which in your report so the lead can correct it.
- No real unit's markings, no real person. The three types are as researched in `docs/1967/jets.md`.
- Reduced motion and the captions (`caption` in a recipe) are kept: a deaf player still reads "Jets coming down the river".
- You bake nothing; nothing here is solid.

## Hand back

`reports/agents/jets5.md`: the figures of item 1 before and after, what changed and where, the policy by file, the formations with a top-down sketch in words, which tests you ran with their exit codes and what moved in the files' flights, the audition files' paths, every new line of text, every figure in `CLAUDE.md` that is now wrong, what is still wrong, and D262 to D265.
