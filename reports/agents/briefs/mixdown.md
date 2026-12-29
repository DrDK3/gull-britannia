# mixdown: every sound the player makes or meets, and the mix (O-127)

The owner's request is in `o127-owner.md` beside this file: read it first, all of it. Yours are its parts 2 (sound effects), 3 (mixing and production), 5 (the technical side) and 6 (the standard), with part 4 (free tools and licences) binding everything. Agent `overture` has part 1, the soundtrack. "Where yours meets" below says whose files are whose.

You are the sound designer and the mix engineer. Nobody building this can hear, you included: say of every claim which measurement it is.

## What is there today (checked by the lead on 29 December)

- **168 effects defined in code** (`src/gull/app/sound/fx/defs/`: birds 21, cues 15, gull 25, machines 52, people 24, places 9, water 9, wildlife 13), synthesised, baked in a worker (`fx/bake.ts`, `fx/store.ts`) and played by `fx/engine.ts` with a stage (`stage/`: one listener, sources in three dimensions, what stands between, the place's answer) and a table of fifteen mix states (`MIX`, `stage/states.ts`). `docs/sound/effects.md` says how; `reports/agents/soundstage.md` has what was measured (`tools/measure-sound.cjs`: 260 sounds; `tools/measure-stage.cjs states|walk|cost|overBed|reel`).
- **The interface makes no sound.** The lead found no call in `src/gull/ui/` that plays one: the title, the menus, Settings, the briefing, the pause sheet and the end sheets are silent to the hand. Check it; if it is so, this is the first thing a player will notice you did.
- **The cues are fifteen** (`fx/defs/cues.ts`): `deliver`, `objective`, `tag`, `orderstamp`, `medal`, `alert`, `lost`, the seven rungs of the ladder up and down, `band_resume`. With the music on, the score's sting of the same name is played in place of some of them.
- **Left open by `soundstage`**: the delivery's stamp is "a low thump" only 3 to 4 dB over a street and the third rung; the siren stands only 4 dB over the state it brings about; a moving thing's sound does not move with it.
- **The music is as good as absent** from every figure in that report (about 25 dB under the effects at the defaults). `overture` is replacing it with a produced score that will be heard: your mix must be right with music in it.
- **One compressor** stands on the output (`glue`, `fx/engine.ts`), and "Even sound" is a second (`evenPress`, `audio.ts`). Read what each does before you add to it.

## What to build, surest first

### 1. Listen by measurement first, and write it down

Before a sound is changed, commit `docs/sound/audit.md`:

- **Every sound**: what sets it off, how loud (LUFS, peak), how long, its attack, where its energy lies (by third of an octave; its centre), how many variants it has and how they differ.
- **How often each is heard**: play File 1 and ten minutes of free flight by script (`tests/gull/pilot.ts` flies with a player's inputs; the mission's events and the driver say what would sound), log every sound asked for with its time, and count. The sounds a player hears a hundred times matter more than the ones heard once.
- **What is wrong, by measure**: thin (nothing under 250 Hz in a thing that should have weight), harsh (a third of an octave between 2 and 5 kHz more than 6 dB proud), dull, a click at a start or an end, a level out of family, the same sample twice running, two of one name within 50 ms, more of one name in a second than a player could tell apart.
- **Ranked**: the thirty a stranger meets most, and the worst by measure. That list is your order of work.

### 2. The interface's sounds (new)

One family, made for this game: **Section G's desk.** Paper and card, a rubber stamp, a typewriter's key and its bell, a brass paper fastener, a file drawer, a pencil's tick, a teacup on its saucer. Dry, close, small, exact. Not a beep among them.

| The hand does | It sounds like (the lead's suggestion; better it) |
| --- | --- |
| Moves the focus (keys, pad, a thumb, the mouse onto a control) | a card's edge, hardly there, under 80 ms |
| Presses a button | a typewriter key |
| Goes back, shuts a sheet | paper laid down |
| Opens a sheet, a briefing | a folder opened |
| Chooses a file and begins | the stamp, then the drawer |
| Turns a switch, steps a slider | a pencil's tick, its pitch following the slider a little |
| Is refused (a locked file) | a dry knock, never a buzzer |
| Pauses, resumes | the teacup down, the teacup up |

- **One listener at the root**, not a call in every component: a delegated handler on the application's root that reads what was focused or pressed (its role, a `data-sound` where a thing needs its own), so the screens' code is hardly touched. Another agent (`leads`) is moving a prompt in `src/gull/ui/` today: keep out of its lines.
- **The same by keyboard, pad, mouse and thumb.** Never a sound for a pointer merely crossing the screen; a run through a list sounds as a run, thinned to what an ear can tell apart; nothing sounds on the loading screen or before sound is unlocked.
- **Quiet enough to live with**: a focus sound that is heard a thousand times must be nearly nothing; a screen reader's speech must not be covered (under 120 ms, under the level of speech).
- They follow the effects' volume and the mute. Recommend whether the interface wants a volume of its own (D).

### 3. The player's own sounds, the rewards and the turns of the game

Work down the audit's list. For each sound that matters:

- **Built in layers on purpose**: the strike (what it is), the body (how big), the tail (where it is); weight below 150 Hz only where the thing has weight, and that part in the middle.
- **Never the same twice running**: four takes or more, or a recipe that takes its pitch, level, length and brightness from a seeded draw each time; a held or repeated action (wingbeats, steps, paddling) changes with what the gull is doing (speed, surface, effort), not by chance alone.
- **Crisp**: an attack that is there in the first 10 ms where the thing is struck; **no harshness**: nothing over the audit's line between 2 and 5 kHz.
- **The same family**: a reward sounds like this game's reward, a failure like its failure; the stamp of a delivery is the same stamp as the interface's, bigger.

The list to cover, whether or not the audit ranks each high: the wingbeat, the glide's air, the leap, the landing and the step by what is under the feet, the long call (the game's own signature: give it the care a theme would get), the drop and what it lands on, the snatch and the hand-over, the tag's shutter, being seen, each rung up and down, an order done, a file done, a file lost or compromised, a badge, a medal, a grade, the photograph developing, the radio opening and closing round one of Mother's lines, a toast, a banner, the pause; and the turns between screens (title to briefing, briefing to play, play to the end sheet).

**Recordings where a recording is plainly better than a model** (paper, a stamp, keys, wings, water, feet): only CC0 or public domain, or CC BY 4.0 with its credit; never non-commercial, no-derivatives, share-alike or unlicensed.

- `/home/user/sgossner/vsco-2-ce` is on this machine (cloned by the lead, commit `52ceb82`, CC0 1.0 by its own `LICENSE`; **read only**): its `Miscellania Raw` and percussion folders have struck, scraped and broken things.
- More may be had by `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/<owner>/<repository> <a new directory of its own under your scratch>/samples/`, one at a time, each after `find . -maxdepth 1 -name '*:*'` in the directory you run it from has printed nothing; public repositories only, no Git LFS. Read the set's licence where its files are before one is used, keep its text, write its commit in the ledger. Under 2 GB in all.
- The lead is asking the owner whether two libraries of CC0 recordings on the web may be reached. If they may, you will be told; until then, do not try them.
- A recording that ships is cut, cleaned, levelled and packed small, and fetched after sound is unlocked: under 1.5 MB on the wire for all of them.
- Otherwise make it: the engine's models, better. A sound made in code is this repository's own.

### 4. The harbour and the weather

Review the beds and the places (`fx/beds.ts`, `fx/defs/places.ts`, `src/gull/game/soundscape.ts`, `tests/gull/soundPlaces.ts`): a table of what is heard at twenty places by day, at dusk and at night, in calm and in a gale, with each bed's level; anything missing where a player would expect it; anything that is the same everywhere. **The owner has said the water was too forward and the bells dominated (O-80): neither comes back.** A change here must leave what a guard hears untouched: `src/gull/game/` is the game's, deterministic and DOM-free.

### 5. The mix

- **Buses that mean something**: the world, the gull, people, the mission's cues, the loud things, the interface, the music; say what each is for.
- **Loudness, at the default volumes, at the output**: calm play as a whole −20 ±1.5 LUFS with the music in; no state's loudest 400 ms over −10 but an aircraft's pass; the true peak under −1 dBTP in every state, by a limiter that is one (a compressor that lets peaks through is not: build one if the browser's will not hold the line, off the main thread, and measure its cost).
- **What must be heard is heard**: re-measure `overBed` with music present at the level `overture` is to deliver (below): every cue that tells the player something stands 6 dB or more over the bed and the music in the band where it lives, in every state. Get there by making room (the music and the world stepping back under a cue or a warning for as long as it lasts, a notch in the music where a cue lives), not by making the cue louder and louder.
- **Nothing abrupt**: every start and stop has a ramp, every change of state is eased, a pause, a hidden tab, the end of a file and the change of screens leave no click and no cut-off tail.
- **Three ways of listening**: headphones, a desktop's speakers, and **a telephone's one small loudspeaker** (measure everything again through a band of 350 Hz to 8 kHz summed to one channel: every cue that matters must still stand over the rest, and nothing may vanish because it lived under 300 Hz or in the difference of left and right).
- **The approved anchors stay**: one jet's pass and the bandstand's band are where the owner said "Levels are right" (D162). Move neither without a measurement that says why.

The music you mix against: `overture` will deliver, at the default volumes with the mix calm, a foreground piece (the title, an end sheet) at −19 ±1 LUFS, a suite's calm bed at −26 ±1.5 and the same with every tension layer at −21 ±1.5. Until its files exist, stand a piece of the present score in at those levels **in your bench only** (`stage/bench.ts`), never by changing `music/player.ts`, which is `overture`'s. The `music` column of `MIX` and any ducking are yours.

### 6. Settings, mute, and nothing doubled

- **Prove the controls** in the browser (`tests/e2e/sound.e2e.cjs`, extended): each of master, music and effects at nought silences what it should and nothing else; the mute switch and `{mute}` silence everything within a tenth of a second, tails, halls, bands in the scene and stings included, and bring it back as it was; "Listening on" and "Even sound" do what they say; all of it holds after a reload, on the title before a file is begun, and by thumb.
- **Nothing doubled**: from the audit's log, any sound asked for twice within 50 ms, or more often than can be told apart, is mended where it is asked for or held by one rule in the engine; a sound cut off by its own next take ends in a ramp.
- **Nothing leaking**: nodes and voices steady over a ten-minute scripted play (`GameAudio.stats()`); the caps (`VOICE_CAP`, `BED_CAP`) still hold.
- **Cost**: `measure-stage.cjs cost` before your first change and after your last; the worst case must not grow by a tenth, the main thread's longest work by sound not at all, and nothing new is fetched or baked before the title is up.

### 7. Captions, the ledger, the board

A new sound that tells the player something has a caption (the game's sound captions say where it is: `GameAudio.caption`); the interface's sounds have none. Every new family of effects and every recording that ships has its row in `src/gull/app/sound/ledger.ts` (`tests/gull/audioLedger.test.ts` fails without it). The sound board (`?soundboard`, `board.tsx`) plays every sound on its own: keep it whole, add the interface's family to it, and leave `overture`'s pieces to arrive through `music/catalogue.ts`.

### 8. For the owner's ear

A reel as MP3 in your scratch directory: the interface's family, each sound named in order; twenty of the player's sounds, old then new; calm flight, a street and the third rung with stand-in music at the new level, old mix then new. When the first part of it exists (the interface's family), put its path and one line on what is in it in a file `REEL-READY.txt` in your scratch directory: the lead looks for that file and sends the reel to the owner. Do not wait for an answer.

## Where yours meets

- **Yours**: `src/gull/app/audio.ts`, `src/gull/app/sound/fx/**`, `stage/**`, `driver.ts`, `recipes.ts`, `synth.ts`, `callers.ts`, `measure.ts`, `board.tsx`, `board.css`, `tools/foley/**`, `tools/measure-sound.cjs`, `tools/measure-stage.cjs`, `docs/sound/effects.md`, `docs/sound/audit.md`, `tests/e2e/sound.e2e.cjs`, the sound's own unit tests but the music's, the interface's one listener under `src/gull/ui/`, and your rows of `ledger.ts`.
- **`overture`'s**: `src/gull/app/sound/music/**`, `score.ts`, `scoreWatch.ts`, `tools/music/**`, `tools/score/**`, `public/music/**`, `docs/sound/music.md`, the tests `music.test.ts`, `music67.test.ts`, `folkBand.test.ts`, `bandPlay.test.ts`.
- **The seams**: the doors of `GameAudio` that the music uses (`music`, `setFile`, `setTension`, `entry`, `giveWay`, `figure`, `finish`, `setPaused`, the music stands) keep their names and meanings: `overture` is building behind them today. The sting names stay: with the music off your effect of the same name is what is heard, so each must stand by itself.
- **Not yours**: anything that changes play. `src/gull/game/soundscape.ts` may gain a description of a sound; nothing there may read the sound's state, and what a guard hears must not change by a hair. No picture, no bake.

## Decisions for the owner (D605 to D612)

Build what you recommend and record each as open in your report: whether the interface has a volume of its own; how far the music steps back under a cue and a warning; the loudness the game as a whole is set to; which sounds became recordings; anything else that is the owner's to say.

## Hand back

`reports/agents/mixdown.md`: the audit's headline (how many sounds, how many remade, the thirty); the interface's family; the tables before and after (the states, `overBed` with music in, the telephone's band, the controls proved); the cost before and after; the tools and their licences; any recording, its licence and commit; the tests and their counts; what is left; the decisions; every `// handoff:`; anything refused. At its foot, a paragraph for `CLAUDE.md`.
