# Agent foley: the effects, the ambience and the mix, made again

Branch `agent/foley` (merged with maestro's b8a4ad1 and with `main` at 55f2fab). The owner (O-78): "Please
dramatically improve the game's audio. The current sounds are limited and of poor quality." Every effect, bed and
room is now a model of the thing that makes it, in code, baked by a worker after the first gesture. Nothing is a
sample and nothing new is a dependency. The music is maestro's and I did not touch it.

## What changed

- **The bench** (`src/gull/app/sound/fx/`): a pure kit (`dsp.ts`: noise, moving filters, biquads, envelopes,
  resonators, delays; `voice.ts`: a harmonic source with jitter, shimmer and roughness through moving formants;
  `physical.ts`: Minnaert bubbles, modal impacts by material, whooshes; `loudness.ts`: BS.1770-4 loudness, true peak,
  octave bands, centroid, likeness), `bake.ts` (an `FxDef` becomes 3 to 10 takes, each trimmed, ramped and levelled
  to its loudness under −3 dBFS), and in `tools/foley/` `render.ts` (sounds, reels, groups and scenes to WAV and MP3),
  `measure.ts`, `scene.ts` (a scene mixed in Node as the engine mixes it) and `audition.sh`.
- **114 effects as models** in `fx/defs/`: `gull.ts` (calls, wings, take-off, tumble, feet on five surfaces),
  `water.ts`, `people.ts` (wordless voices, whistles, boots, a dog, tea, a samovar, a kettle, a wireless),
  `machines.ts` (vehicles, jets, the tank, the battery, steam and diesel horns, trains, bells, the yard, S-197, the
  floating bridge, the searchlight, the boom, the wind), `cues.ts` (stamp, pencil and desk bell, shutter, medals, the
  ladder in bells and wood blocks, a klaxon: none in a key). The game's names are all kept; 23 names are new.
- **Beds as code** (`fx/beds.ts`): 29 seamless textures of lengths with no common factor, played from a random point
  through filters that follow the tone, with one-shots scattered in bursts; all 22 old beds remade and 7 new ones.
- **The hall** (`fx/hall.ts`): impulses from noise in three bands for the open harbour, a street, below decks and a
  stone casemate; two convolvers crossfaded by `placeOf` (soundscape).
- **The engine** (`fx/engine.ts`, `fx/store.ts`, `fx/worker.ts`, `fx/jobs.ts`, `fx/mix.ts`): takes through a
  distance and brightness low-pass, gain, pan and a send to the hall, into buses (gull, near, world, people, mission),
  the world ducked under cues, a glue compressor, Doppler on placed beds. `app/audio.ts` keeps its outward shape
  (`play`, `loop`, `setScene` now with a room, `stats`, …) and delegates the music to maestro's player as before.
- **The soundscape** (`src/gull/game/soundscape.ts`, still pure): the place for the hall (`placeOf`), fixed places
  (`PLACES`: Sandquay's yard, Kingswear station, the three garrison posts), the road's traffic near the gull, the
  moorings (halyards, the stream under a buoy), and cues for the gull's take-off, tumble and landing feet.
- `measure.ts` (the board's Measure and `tools/measure-sound.cjs`) measures the baked takes and plays each bed
  through the engine and the master chain, with loudness; the board shows baking, memory and the hall, and has a
  room selector; `tools/promo/sound.cjs` plays effects and beds through the engine (`Engine.scheduleBed`).

## The engine for others

- **A sound**: a function `(sr, r) => Float32Array` (or a stereo pair) in the right `fx/defs/*.ts` file and a line in
  its table: `{ len, loud, takes, sr?, spread: { rate, gain, bright }, make }`. A line in `recipes.ts` (group, note,
  `len` at least the def's, `ref`, `caption` if any) with `layers: []`. Check with
  `npx tsx tools/foley/measure.ts` and listen with `npx tsx tools/foley/render.ts <out> sound <name>`.
- **A take**: more takes is `takes: n`; every take is a seed of the name and its number, so it is the same every bake.
- **A bed**: textures in `TEXTURES`, layers and events in `BED_DEFS` (events take `burst`, `gap`, `pan`, `toneMin`),
  a line in `LOOPS`, and where it plays in `bedsFor` and `SCAPE_BEDS`.
- **A room**: a line in `ROOMS` and a rule in `placeOf`.
- **The level of everything**: `FX_TRIM_DB` and `BUS_DB` in `fx/mix.ts`. The default volumes are untouched.

## Measured

- Scenes at the default volumes (scene renderer, before glue and limiter): the Boat Float on a calm morning −22.0 LUFS
  (true peak −2.8 dBTP), high over the river in a breeze −23.1 (−2.9), below decks −22.6 (−0.5, the hatch; the limiter
  takes it). 10 s against the next 10 s correlates 0.10, 0.01 and 0.25 (target under 0.5).
- `tools/measure-sound.cjs` in Chromium: 163 measured, 0 failed; loudest peaks one-shots −3.0, beds −4.1, worst-case
  mix −3.2 dBFS; 550 nodes for the worst case.
- Every take of every effect: `docs/sound/effects.md` has the whole table (loudness, true peak, crest, centroid,
  octaves, length, takes alike, bake time). Calls 1 to 4 kHz over 60 per cent; a kyow 0.2 to 0.34 s; a man's shout f0
  140 to 260 Hz; slate over 2 kHz, planks under 1 kHz; the splash broadband with a low thump first; no two takes
  alike over 0.9 (all held by `tests/gull/foley.test.ts`).
- **Baking**: everything (468 takes, 29 textures, 4 halls) bakes in about 2.3 s of worker time in Node; the longest
  single job is the water's texture, 103 ms in Node and 119 to 190 ms in the worker in Chromium. The main thread's
  longest share of a job is 3.8 ms (making an AudioBuffer), measured in the browser (`stats().longestMainMs`). With no
  worker the store bakes one job a slice between frames, and then a slice is that job's length.
- **Memory**: the store holds at most 36 MB of sample data (`CAP_BYTES`) and lets the least lately used go past it;
  all of it baked is 41 MB of effects, 15.5 MB of textures and 2.5 MB of halls, so the cap is reached only after
  most of the game's sounds have been asked for.
- **Load**: nothing is computed before the first gesture. The main bundle grew 80 KB (3.20 MB to 3.28 MB). The title
  screen came at a median of 28.4 s against 26.2 s for `main` (three runs each; mine 24.7 to 28.4, main's 24.0 to
  29.5, on this shared software-rendered machine), within the noise between runs.
- **In play** (free flight in Chromium): beds start on their old synthesised selves and change over as their textures
  arrive; 43 jobs were baked in the first 30 s while the town drew, no console errors.
- Budget suite: not run; the sound draws nothing.

## Checks run

`npm run typecheck` 0; `npm run lint` 0; `npx vitest run tests/gull/sound.test.ts tests/gull/foley.test.ts` 44 of 44
(sound 33, foley 11); `npm run build` 0; `node tests/e2e/sound.e2e.cjs` 14 of 14; `tools/measure-sound.cjs` 0 failed.
The whole unit suite was not run (the machine is shared; nothing outside the sound's files changed). The player-facing
text tests were not run: no caption or line was added or changed.

## Sounds the game could ask for and does not

Made and heard only through beds or not at all: `long_call` (the `{call}` action plays `squawk`; alternating would
be truer), `gull_mew`, `gull_alarm` (a tumble or a fright), `gull_beg` (being fed), `samovar` (File 4's samovar
moving Golubev), `kettle`, `wireless`, `shout_far` (File 3's search could shout when the ladder rises), `dog_far`,
`track_squeal`, `car_far`, `clank`, `lap`, `lap_hull`. The trains' and the launchers' own cues (`rail_joints`,
`doors_slam`, `sam_siren`, `sam_launch`, `sam_pass`) are there for their files. `bed_trees` waits for a hook that says
a tree is near.

## What is left

- The scenes are weighted low against pink (4 and 8 kHz 10 to 30 dB under 125 Hz): brighter wind and water textures.
- Engine beds are periodic by nature (a 2 to 3 s loop for a generator); speed and Doppler vary them in play.
- The scene renderer leaves out the glue and the limiter, and pans a stereo bed more simply than the browser.
- The old synthesised layers are kept in `recipes.ts` as each sound's old self while it bakes; once the worker is
  trusted on every browser they can go.

## Decisions

D151 (how loud the places are: built at about −22 LUFS for calm flight, cues about 7 LU over), D152 (voices stay
wordless: built so), D153 (the new places that sound of themselves). In `reports/backlog.md`.

Listen: `tools/foley/audition.sh <outdir>` writes a reel for each family and the three scenes (WAV and MP3).
