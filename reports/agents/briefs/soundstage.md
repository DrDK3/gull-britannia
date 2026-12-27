# Brief: the sound's stage, where a sound is and how the mix follows the game (agent soundstage)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then `docs/sound/effects.md` (all of it: the
kit, the bake, the beds, the hall, the mix and every measured level), `docs/sound/music.md` ("How much music, and
when", "For foley's hall", "As heard"), the reports `reports/agents/sound.md`, `foley.md`, `habitat.md` and
`maestro.md` (each one's "what is left" is partly yours), and the rows O-78, O-80, O-82, O-95, O-99 and O-119 of
`reports/backlog.md`. Then the code: `src/gull/app/audio.ts` (the controller's one door to sound),
`src/gull/app/sound/synth.ts` (the context, the master, the limiter), `sound/fx/engine.ts`, `mix.ts`, `hall.ts`,
`beds.ts`, `strew.ts`, `jets.ts`, `store.ts`, `sound/driver.ts`, `sound/measure.ts`, `sound/board.tsx` (the sound
board, `?soundboard`), `src/gull/game/soundscape.ts` (what is heard where: pure, and the game's), and
`src/gull/game/world.ts` (`lineOfSight`, `raycast`, `drawnTop`, `rooms`, `roomAt`). Then this brief.

- Branch: `agent/soundstage`. Preview port and scratch: the ones the lead gives you.
- Decisions you take for the owner: D495 to D502. Build what you recommend and record each as open.
- The owner's request this serves: O-119.

## Why

The owner, 27 December 2026, in their own words (O-119):

> I need you to develop a more  immersive, memorable audio experience.
>
> Use spatial audio and dynamic sound mixing where supported.
> Create or source appropriately licensed music.
> Capture the spirit of the late 60's without copying existing copyrighted soundtracks.
> Develop appropriate music for all aspects of the game.
> Avoid repetitive or obviously artificial sound loops.
> Maintain complete licensing and attribution records for all audio assets.

Two agents share it. The music, its instruments and the ledger of licences are agent `score67`'s
(`reports/agents/briefs/score67.md`). **Yours are the second line and the sixth: where a sound is, what stands
between it and the ear, what the place answers, how the whole mix follows the game, and beds that nobody hears as
loops.**

What there is today is good and is to be kept: some 400 effects baked from models, beds by the kind of place, a
hall, a mix whose every level was set by measurement, and the owner has said of it "sounds are better and can
stay". What it lacks is a stage. A sound is placed left or right by a stereo pan taken from the gull's heading
(`panAt`), so a jet overhead, a helicopter above and behind, and a man shouting from the quay below are all on one
line between the ears; nothing is in front or behind; a band behind a row of houses is as clear as one across open
water; the hall is one room for the whole town; and the mix has two moves (a dip under a mission's cue, a dip beside
a band). The game is about a bird that flies over, under and round things: height and what stands between are most
of what its ear would know.

**Nobody building this can hear.** Every level is set by measurement, as it has been throughout: you render in an
`OfflineAudioContext` (`tools/measure-sound.cjs`, the sound board's page) and in Node (`tools/foley/`), and you
measure. A claim in your report that something "sounds" a certain way is a claim about a number you measured, and
you say which.

## What to build, in this order

Each step is a commit of its own, measured before and after, and whole before the next is begun.

### 1. One listener, with an up

Today distance is from the camera and left and right from the gull's yaw (`sound.md`, "what is left"). Make one
listener: where the ear is (the camera's eye, drawn towards the gull by a rule you state, so that the gull's own
sounds are in the middle of the head and its surroundings are where they are seen), which way it faces and which way
is up (the camera's, banked with it or not: decide, and say why). A pure function in `mix.ts` or beside it, tested;
the controller feeds it once a frame from what it already has.

### 2. Sources in three dimensions

A placed voice or bed goes through a `PannerNode`, not a `StereoPannerNode`:

- **Headphones**: `panningModel: 'HRTF'`, which gives height and front-and-back as well as left and right.
- **Speakers**: `'equalpower'`, with what equal-power cannot give made by rule (what is behind the head a little
  duller and lower; what is overhead by its own cue: decide and measure).
- **One ear** (mono): everything summed, with no cancellation: measure the correlation of left and right in every
  state of the mix and fix what goes negative.

A browser cannot tell whether headphones are on, so it is a setting (Settings, with the three volumes: "Listening
on"), and its default is a decision for the owner (D495: recommend one and say why). "Where supported" means the
game must work, and be measured, where `PannerNode` or HRTF is missing or dear: fall back without a click.

- The game's own laws stay the game's: `fallOff`, `airAt`, `doppler`. Set the panner so that it does not attenuate a
  second time (`rolloffFactor: 0`, or its model set to match ours exactly: one or the other, tested).
- HRTF costs a convolution a voice. `VOICE_CAP` is 24 and `BED_CAP` 12: measure a worst case's render time in an
  `OfflineAudioContext` on HRTF against equal-power (the processor here is real for sound, unlike the picture: a
  figure in milliseconds a second of audio means something), and give HRTF to the most present voices only if the
  whole costs too much. A phone (`src/gull/app/device.ts`) gets what it can afford.
- A thing that is large and near is not a point: the surf along a quay, a train passing, a ship alongside. Give a
  source a width by the angle it fills.
- Voices are stolen by how well they are heard at the ear, not by age.
- Doppler is there for placed beds: carry it to the one-shots of things that move (a car's horn, a train's whistle,
  a boat's engine) from the movers' own velocities.

### 3. What stands between

A sound behind a row of houses is quieter and duller, and comes round the corner by the street's echo. The game has
the whole town as height grids and sight lines (`World.lineOfSight`, `raycast`): for the few nearest placed sources,
a few times a second and never all in one frame, ask whether the line from the ear to the source is clear, and how
deep under the roofs it passes; ease a gain and a low-pass towards the answer (150 ms or so), and send a little more
to the hall. Beds that are everywhere (the habitats' beds) are not placed sources and take no ray.

- Rooms are the world's (`World.rooms`: a carriage, the castle's passages, a hull; and the train shed's roof is a
  solid tagged `roof`): inside one the outside is muffled by how open the room is (`Room.open`) and what is inside
  is close. `near` and `air` in the engine are a first version of this for a hull: make it the rule for every room.
- **It reads the world and changes nothing in it.** What a guard hears is the game's own rule
  (`src/gull/game/`), is deterministic, and must not move by a hair: no value of yours is read by anything under
  `src/gull/game/`. The purity checks (`npm run typecheck`, `npm run lint`) hold that.
- Cost: say how many rays a second, and measure the frame's script time before and after in File 1's opening
  (`tests/e2e` have a frame-time probe; or `performance.now()` round your own tick).

### 4. The place answers

The hall is two convolvers crossfaded by room. Make the place's answer follow where the listener is, from
`soundscape.ts`'s own kinds of place and the height above the ground: a street between houses (a short slap), a
quay (one wall behind), open water (all but dry, with one late quiet return from the far bank where there is one:
the gull's long call coming back off the cliffs between the castles is the kind of thing a player remembers), under
the train shed, in a casemate or a passage (a long dark tail), in a carriage (a small box), and high in the air
nothing at all but the wind. Impulse responses are made by the program (`hall.ts`), as now: no file from outside.
Never more convolvers sounding at once than today's two; crossfade without a click; measure each response's decay
(RT60 by octave) and say what you aimed at and why.

### 5. A mix that follows the game

Today's mix is a set of fixed bus levels and two dips. Make it a table of states the game is in, each a whole
balance (the five effect buses, the music's share, the world's low-pass, how much hall), with times to move from one
to the next:

- the title; a briefing; calm flight; on foot in a street; afloat; inside; carrying what an order wants;
- watched (the alert ladder's rungs), and the moment of being seen;
- a warning (the jets', a helicopter's, the tank laying its gun, the missiles' test) and the pass itself;
- an end sheet; paused.

The controller picks the state from what it already knows (`game.ts` HUD state, the mission's events); nothing new
is asked of the game's logic. Then three rules on top:

- **What matters is heard.** A mission's cue, a warning and the radio's bleep are never under the bed, in any state,
  in one measured mix (habitat's report reckoned this and never measured it: measure it).
- **Loud makes room, and the ear comes back.** After a jet's pass or the gun, the world returns over two or three
  seconds, as an ear does; under a long loud thing the quiet things step down rather than everything being pressed
  flat against the limiter. One running measure of loudness, and a rule; say what it does to each state's LUFS.
- **The limiter is a fence, not a mixer.** Report how many decibels the limiter takes off in the worst case of each
  state, before and after; the ceiling is −1 dBTP.

One setting more if you recommend it (D-numbered): a narrower range for small speakers or late at night.

Each state's loudness, crest and left-right correlation go in a table in `docs/sound/effects.md` ("As heard"), and
`tests/gull/` holds the table's rules (the pure part: which state follows which facts, that no state lifts the world
over a cue, that every move has a time).

### 6. Beds nobody hears as loops

The owner: "Avoid repetitive or obviously artificial sound loops." A bed is its textures looping from a random
point; foley's report says an engine's bed is a loop of two or three seconds, and habitat's that the streets are
weak above 8 kHz.

- Write the measure first (`tools/foley/`): for every bed, sixty seconds rendered, the height of the strongest peak
  of the autocorrelation of its loudness envelope and of its spectrum's movement at lags from half a second to
  thirty seconds, and the lag. Print the table, worst first, before you change anything.
- Then mend from the top: textures long enough, two or three of lengths with no common measure crossfading, a slow
  walk on the filter and the level so that wind and water are never the same twice, the strewn one-shots
  (`strew.ts`) with gaps that do not come round. An engine turns over evenly by nature: its evenness is right, its
  sameness is not (load, speed and Doppler move it: see that they do).
- A test holds a ceiling for the peak, by family, at the figure you reach.

If time runs short this is the step to hand on: do the measure and the worst five, and say so.

## Captions

A player who cannot hear, or hears with one ear, loses nothing: the captions (`soundCaptions`, the recipes'
`caption`) stay as they are. If the stage now tells a hearing player where a thing is, consider telling the caption
too ("Jets, behind you"): a decision (D-numbered), built if you recommend it, in the game's voice, with no key
letters. After any change to a player-facing line run `tests/gull/story.test.ts` and `tests/gull/text.test.ts`.

## Where yours meets score67's

- **Not yours:** `src/gull/app/sound/music/`, `src/gull/app/sound/score.ts`, `tools/music/`, `docs/sound/music.md`,
  the ledger of licences, `SOURCES.md` and the credits. The music's own balance (a cue's trim, its room) is
  score67's; the music bus's level in each state of the mix, and its dip, are yours.
- **The seam:** the music reaches the engine at the music's bus (`GameAudio`, `MUSIC_HALL_DB`). Music that is in the
  world (File 2's band, the bandstand, and the wireless sets score67 is adding) must stand on your stage like any
  placed sound. Give `GameAudio` one door for it: a function that takes a key and a place and returns a node to
  connect a source to, placed, occluded and sent to the hall by your rules (say its name and signature at the head
  of your report). Keep `setMusicSource` and `setFolkBand` working as they do until score67 has moved over; whoever
  hands back second does the wiring, and the lead merges. Mark the door `// handoff:`.
- If you must change a line in a file of score67's, make the smallest change, mark it `// handoff:` and list it.

## What holds, and must still hold

- `tests/gull/sound.test.ts`, `foley.test.ts`, `soundPlaces.test.ts`, `soundStore.test.ts`, `jetSound.test.ts`,
  `music.test.ts`, and the `sound` browser suite (`tests/e2e/sound.e2e.cjs`). The levels the owner has approved by
  ear (the jets' and the band's: "Levels are right", D162) are as heard at the default settings on speakers: after
  your work the same scenes at the same settings measure within 1 dB of what `docs/sound/effects.md` records, or
  you say which moved and why.
- No new npm dependency. No audio file from outside. Nothing that waits where a player waits: no impulse response,
  table or HRTF warm-up may hold up the title or a file's start (measure the load: `tools/measure-load.cjs`).
- No bake, no change to anything drawn, nothing under `src/gull/game/` except a read-only question you need of
  `World` (the smallest, with a test, marked `// handoff:`).

## Verify, and hand back

- Type check, lint, build; the tests above, each alone; your new tests; the `sound` suite.
- Measured, before and after, in a table: every state of the mix (LUFS, crest, correlation, the limiter's work); a
  source walked round the head and over it on HRTF and on equal-power (the level and time differences between the
  ears by bearing, and the spectral difference front against back); a source clear and then behind a house; each
  place's response; the worst-case render time; the load time; the beds' periodicity table.
- A reel for the owner's ears, since nobody else has any: with the Node scene renderer or the browser's offline
  render, a minute or two as two-channel WAV and MP3 (`ffmpeg` is on the machine at `/usr/bin/ffmpeg`): a jet over
  the head from in front to behind, a walk past the bandstand and round a corner from it, the long call between the
  castles, into the train shed and out, one loud pass and the ear coming back; once for headphones and once for
  speakers. Leave it in your scratch directory and give the lead its path.
- `reports/agents/soundstage.md`: what was built and where; the door for music in the world; every table above;
  what each step cost; the decisions D495 to D502, each built as recommended and open; what is left, ranked by how
  much a player would notice; every `// handoff:`; any command that was refused; and at its foot a paragraph for
  `CLAUDE.md` (you do not edit that file). Update `docs/sound/effects.md` so that it is true.
