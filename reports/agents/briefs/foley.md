# Brief: every sound made again, and a harbour to hear (agent foley)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the sound as it stands: `src/gull/app/sound/recipes.ts` (every one-shot and bed as data: read all
of it), `synth.ts` (a recipe made into a Web Audio graph; the master chain), `src/gull/app/audio.ts` (the engine:
buses, voices, beds, captions, the listener), `src/gull/game/soundscape.ts` (which beds play where, the cues the
game's state gives rise to: pure and tested), `measure.ts`, `driver.ts`, `board.tsx` (the sound board, a page of its
own at `?soundboard` that loads none of the town), `tests/gull/sound.test.ts`, `tests/e2e/sound.e2e.cjs`,
`tools/measure-sound.cjs` and `tools/promo/README.md` (the film's sound was rendered through this engine).

- Branch: `agent/foley`. Preview port: 4303. Scratch: the path the lead gives you.
- Your ground: `src/gull/app/sound/recipes.ts`, `synth.ts`, `measure.ts`, `driver.ts`, a new directory
  `src/gull/app/sound/fx/` (everything new of yours), `src/gull/app/audio.ts` but for the music's methods,
  `src/gull/game/soundscape.ts`, the effects' part of `board.tsx`, the sound tests, `tools/foley/` (new),
  `tools/measure-sound.cjs`, `tools/promo/sound.cjs` where the engine's shape breaks it, `docs/sound/effects.md`
  (new).
- Not yours: the music (`score.ts`, `src/gull/app/sound/music/`, the music's methods in `audio.ts`: `music`,
  `setFile`, `setTension`, `setMusicSource`, `setFolkBand`, `scheduleFolk`, `asBand`, `bandFalter`, `finish`, the
  second half of `schedule`): agent `maestro` is writing a new soundtrack at the same time, and its first commit
  moves those methods out of `audio.ts` into `music/player.ts`. Fetch `agent/maestro` when the lead tells you that
  commit is pushed and merge it before you go far into `audio.ts`. The game's own calls for sounds (the `sfx`,
  `sound`, `loop` events in `src/gull/game/`) keep their names: you may add a name, and say so; do not rename one.
- Decision numbers: yours are D151 to D153.

## Why

The owner, 22 December 2026, in full: "Please dramatically improve the game's audio. The current sounds are limited
and of poor quality. The soundtrack is irritating and may put people off playing the game."

There are 116 one-shots and 17 beds, every one an oscillator or a burst of filtered noise with an envelope, each the
same every time it plays, dry, in a flat stereo field. A gull's call is a sawtooth through one band-pass. A man's
"Oi" is a sawtooth. A splash is white noise through a low-pass. The harbour, which is what the player hears most
now that the music rests (the bullet "Music is punctuation" in `CLAUDE.md`), is two or three filtered noises. This
is a game about a gull over a harbour town: the sound of that place should be the best thing in it.

**Nobody building this can hear it.** Not you, not the lead. So the work is done by craft that is known to work, by
measurement, and by handing the owner something to listen to. Take that seriously; it is the whole difficulty.

## What good looks like

1. **Sounds made the way the things make them.** Model the source, not the label. Water: a splash is a body of
   low noise and then many small bubbles, each a short sine that chirps upward, scattered; lapping is the same in
   slow little groups against stone. A gull: a voiced source rich in harmonics through two or three formants that
   move, with the long call's own shape (the head-down notes, then the rising, repeated "kyow" as the head comes up,
   each a little different, breaking at the top), and the other calls a herring gull has (the mew, the alarm's
   "ga-ga-ga", the begging whistle of a young one) for the flock and for distance. A voice: a pulse train with
   jitter through a throat's formants, with breath, so that "Oi", "Shoo" and a gasp are people. Feet on slate,
   stone, planks, steel and mud as an impact through the surface's own resonances. Wings as air: a soft downstroke
   and a softer up, shaped by speed. Engines as what they are: a slow marine diesel's separate thumps through an
   exhaust, a two-stroke outboard, a paddle steamer's beat and wash, a diesel unit's hum and the wheels on the
   rail joints, a tank's engine with its tracks' clatter riding on it, a jet as shaped noise that tears, a
   helicopter's blades as slaps over the turbine. Bells by their partials (a buoy, the station's, a church's
   hour if you add one). Halyards on masts, which is the sound of a harbour at rest: irregular wooden and metallic
   taps that quicken with the wind. Rope and timber creaking. Chain. A samovar. Chalk.
2. **Never the same twice.** Every one-shot has variation built in: three or more takes computed from different
   seeds, and on each play a small spread of rate, level and brightness, so that ten footsteps are ten footsteps.
3. **A place.** One hall for the whole mix, built here: a reverberation send fed by a generated impulse (decaying
   noise shaped by band), open air's short and thin one by default, a harder one in the streets, a long dark one
   below decks in File 4 and in the Old Battery's rooms in File 8 (`soundscape.ts` knows where the gull is). Far
   sounds are duller (air takes the top off with distance: a low-pass that falls with metres) and wetter; near
   sounds are bright and dry. Left and right as now, with a little width for beds. Fast things that pass (jets, a
   round, a train) shift in pitch as they pass. The gull's own sounds sit close.
4. **A harbour as the bed.** Layers that a person would name with their eyes shut: water against the quay, wash
   and wind over open river, the town's murmur ashore (voices far off, a door, a cart, a dog), gulls near and far
   answering one another, halyards and rigging by the moorings, the stream under a buoy, trees on the hill, rain
   and gale when the weather has them, the yard at Sandquay at work, the station (steam is gone: a diesel idling,
   a trolley, a whistle), the garrison's posts (a wireless muttering, a kettle). Each fades by where the gull is
   and how high (`bedsFor` already does this for a few: widen it), never a loop a listener can catch repeating.
5. **A mix.** Buses by kind (the gull, the world, people, the mission's own cues, the interface), levels set by
   measurement so that like things are alike in loudness, the mission's cues always clear of the bed, a gentle
   glue compressor and a limiter that is never working hard, and the whole at a sensible loudness (aim near
   −20 LUFS for a minute of calm flight at the default settings, peaks under −1 dBFS).

## How to build it so that it can be tested

Compute sounds in plain TypeScript: pure functions that return samples (no DOM, no Web Audio, a seeded generator
for everything random), kept in `src/gull/app/sound/fx/`, played from `AudioBuffer`s. The same code then runs in
Node: a unit test can measure a sound, and a tool can write a WAV for a person to hear. Live Web Audio graphs remain
right for things that must change as they sound (a bed whose filters follow the wind, an engine that follows a
speed): keep `Synth` for those, better, and bake the rest. Keep `Recipe`'s outward shape where the game and the
tests lean on it (a name, a length, a reference distance, a caption, a group, a note for the board) and change what
is behind it.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **The bench.** The pure sound kit (noise, filters, envelopes, resonators, a delay line, formants, a bubble, an
   impact), the baking of a recipe to a buffer with takes, and the tools: `tools/foley/render.ts` (run with
   `npx tsx`) writes any sound, or a scene (a minute at the quay, over the river, below decks: the beds and their
   scattered sounds mixed in Node as the engine would) to a WAV, with an `.mp3` beside it by `ffmpeg`;
   `tools/foley/measure.ts` prints loudness (ITU-R BS.1770, K-weighted: write the meter), true peak, crest factor,
   the spectrum's centroid and octave bands, length, and for a bed how alike one ten seconds is to the next (it
   should not be). Unit tests hold the kit.
2. **The gull and the water**, since the player makes these sounds every second: wings, calls (all of them, and
   the flock), feet on each surface, landing, take-off, the splash, the paddle, the skim, the drop and its landing
   on each thing it can land on, the knock of hitting something, the tumble, the gulp.
3. **The harbour's bed and the hall** (items 3 and 4 above), with `soundscape.ts` widened and its tests with it.
4. **People, the garrison and machines:** voices and whistles, boots, the tea, every vehicle and vessel that has a
   sound or should have one (cars and lorries passing have none today: a `src_` for road traffic near the gull is
   wanted; the ferries, the steamer, the launches, the trains with their doors, the tank, the jets, the
   helicopters, the batteries' siren and rounds, the cruiser).
5. **The mission's own cues** (an order done, a tag, spotted, lost, the ladder's rungs up and down, an award), which
   must be the clearest things in the mix and pleasant the fortieth time. Pitched ones are in B flat or its
   relatives today; agent `maestro` is writing cues in keys of its own: keep yours to sounds without a strong key
   (struck wood, a bell's inharmonic ring, paper, a stamp on a form) or say in your report which key each is in.
6. **The mix and the checks.** Buses, levels by measurement, the master chain. The `sound` browser suite passes
   (change it where the engine's shape changed, keeping what each check was for: no sound before the first gesture,
   a cap on voices under a burst, finished sounds taken apart, every sound measured clean, no console error);
   `tests/gull/sound.test.ts` holds every name the game asks for; `tools/measure-sound.cjs` and
   `tools/promo/sound.cjs` still run (the film as delivered is not remade).
7. **Something to listen to, and the paper.** `tools/foley/audition.sh <outdir>` writes a reel of each group (the
   gull; water; people; machines; the mission's cues: each sound three times, so the takes are heard) and three
   scenes of a minute (at the Boat Float on a calm morning; high over the river in a breeze; below decks). The
   lead sends them to the owner, who is the only ear on this job. `docs/sound/effects.md`: how each family is
   modelled, the measured table, the mix's plan, what is left.

## The rules of this ground

- **Free and made here.** Every sound is synthesised by code in this repository. No samples, no outside audio of
  any licence, no new npm dependency.
- **Cheap to run.** Nothing is computed before the title is up, and nothing on the loading screen (`CLAUDE.md`:
  the load is measured: run `node tools/measure-load.cjs` before and after). Sounds are baked on demand or in idle
  time in slices of a few milliseconds (or in a worker), the ones a file needs first; a sound asked for before it
  is baked plays its old self or waits a frame, never a stall: measure the longest slice. Keep all effect buffers
  under 40 MB at once (bake short things at the context's rate and long dull things lower; say what you measured).
  Voices and nodes stay capped (`VOICE_CAP`, `BED_CAP`: you may move a cap with a reason and the suite's check).
  The hall is one convolver or a small network, not one a sound.
- **Captions.** A sound that tells the player something keeps its caption (`Recipe.caption`, sound captions in
  Settings); a new one that does gets one: short, no key letters, no exclamation marks.
- **Reduced motion is not reduced sound**, but nothing of yours may strobe the picture.
- **Do not change the default volumes or the mute** (`settings.ts`, the bullet "The sound has a switch"). If your
  measurements say a default is wrong, that is a decision.
- The game's logic stays deterministic: `soundscape.ts` is pure and tested; what the ear hears may vary by a
  seeded generator in the engine, never in `src/gull/game/`.
- A file's own sound events (`src/gull/game/m*.ts`) are not yours to move: if a moment wants a sound it has not
  got, add the name to your report's list for the lead, or make the smallest `// handoff:` change.
- Player-facing words (a caption, a label on the board): British English, dry.

## How you check yourself, since you cannot listen

- Compare with the world. A herring gull's long call has its energy between about 1 and 4 kHz in notes a fifth to
  a third of a second long; a man's shout has a fundamental near 150 to 250 Hz and formants near 700, 1,200 and
  2,600 Hz; a splash is broadband with a low thump first; a footstep on slate rings above 2 kHz and on planks
  below 1 kHz. State the target for each family in `docs/sound/effects.md` and print what you measured beside it.
- No sound starts or ends on a step (a click): the first and last milliseconds ramp.
- No two takes of a sound correlate above 0.9; no ten seconds of a bed correlates with the next above 0.5.
- Like things are alike in loudness (within 3 LU inside a family at the same distance).
- A scene's long-term spectrum falls with frequency (pink, near enough) and has something in every octave from 60 Hz
  to 8 kHz; nothing sits alone and loud in the 2 to 5 kHz band for more than a second but an alarm that means to.

## Decisions for the owner (record each in `reports/backlog.md`, build your recommendation)

- D151: how loud the place is against the mission's cues and the music (the defaults stay unless measurement
  argues).
- D152: whether voices stay wordless (built: they do; a made voice saying words is another job).
- D153: yours to use.

## Hand back

`reports/agents/foley.md`: what changed, the engine's interface for others (how to add a sound, a take, a bed, a
room), the measured tables, the longest slice of baking, the memory, the load before and after, how to render the
audition, the list of sounds the game should ask for and does not, what is left, and the decisions. Your last
message to the lead is a short summary and says first whether it is a hand-back or a question.
