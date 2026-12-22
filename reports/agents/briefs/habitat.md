# Brief: places that sound like themselves, and sound worth hearing twice (agent habitat)

Read `CLAUDE.md` (the bullets "Music is punctuation, not wallpaper", "Every effect is baked from a model, in takes"
and the folk band's), then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back:
all of it binds), then the sound as it stands: `docs/sound/effects.md`, `src/gull/game/soundscape.ts` (which beds
play where: pure and tested; read all of it), `src/gull/app/sound/fx/` (all of it: `beds.ts`, `engine.ts`, `mix.ts`,
`store.ts`, `bake.ts`, `dsp.ts`, `physical.ts`, `voice.ts`, `defs/*.ts`), `src/gull/app/sound/recipes.ts` (names,
groups, captions), `src/gull/app/sound/driver.ts`, `tests/gull/sound.test.ts`, `tests/gull/foley.test.ts`,
`tests/e2e/sound.e2e.cjs`, `tools/foley/` and `tools/measure-sound.cjs`. Read `reports/agents/foley.md` for how the
last agent measured without ears.

- Branch: `agent/habitat`. Preview port: 4307. Scratch: the path the lead gives you.
- Your ground: `src/gull/app/sound/fx/` (all of it), `src/gull/app/sound/recipes.ts`, `src/gull/game/soundscape.ts`,
  `src/gull/app/sound/driver.ts`, the sound tests (`tests/gull/sound.test.ts`, `foley.test.ts`), `tools/foley/`,
  `tools/measure-sound.cjs`, `docs/sound/effects.md`, the effects' part of `board.tsx`.
- Not yours: the music (`src/gull/app/sound/music/`, `score.ts`, the music's methods in `audio.ts`); anything that
  is drawn; the game's own calls for sounds (the `sfx`, `sound` and `loop` events in `src/gull/game/` keep their
  names: you may add a name and say so, never rename one).
- Decision numbers: yours are D158 to D160 (D157 is the lead's).
- The lead will not edit your ground while you work.

## Why

The owner, 22 December 2026, after playing the new audio (it went live that morning), in full:

> Playing the game, the sounds become very repetative and can be annoying very quickly - the sounds don't chnage
> enough across various parts of land and water. The water sounds are too forward in the track, with bells
> constantly dominating the soundtrack. There needs to be greater variety and fdelity in the sound track for the
> game.

Earlier the same day, of the same audio: "sounds are better and can stay". So the method stays (every sound made as
code, baked in takes); what is wrong is how little there is of it, how alike every place is, how often things recur
and how thin some of it sounds. The owner is the only ear. Nobody building this can listen: everything is set by
measurement and by knowing what the real thing does.

## What the lead has already done (your start commit; do not undo it, and keep its tests)

Measured first, by rendering scenes (`npx tsx tools/foley/render.ts <dir> scene <name> 60` now prints each bed's
level and how many sounds it scattered). Before: lapping was the loudest bed by 13 to 18 dB wherever any water was
near, at any height (−21 dB among the moorings, −25 dB sixty metres over the river; the wind was −39); a halyard
sounded forty times a minute near any boat and two takes in three rang a shackle (the owner's "bells"); a wood on a
hilltop was the town's murmur with 146 boots and voices a minute.

- **Water is the edge's.** `SceneState.shore` (how near the water's edge is) and `LAP_HEARD_M`: lapping only beside
  an edge and low down. `bed_water` is a low slosh and laps scattered one at a time; `bed_river` is the open
  water's wash under a low gull, up with the wind.
- **No bell at the moorings.** `halyard` is rope on a wooden mast (a shackle's dull tick in one take of seven);
  `bed_halyards` sounds in five knots and more, in gusts, from among the boats. The boom's bell is seldom.
- **Spells and distance** (`BedEvent.spell`, `BedEvent.far`; `engine.ts` `spellFrom`, `scatter`; the scene renderer
  by the same rules): a bed's scattered sound comes in spells with silences between, from one side through a spell,
  and each from somewhere between its nearest and its furthest (quieter and duller the further). Use both for
  everything you scatter.
- **What the place is** (`SceneState`, all 0 to 1, read by `SoundWatch.senses` twice a second and eased): `shore`,
  `sea` (south of the castles), `trees` (the woods' own plan, through `landFromTrees` in `driver.ts`), `built`
  (roofs about, less the trees), `people` (the street's people within 55 m, a count) and `clear` (the gull's height
  over what is under it: `height` is over the water, and a hilltop is 100 m up). The town's murmur now follows
  `people`; `bed_trees` (leaves) follows `trees`; the gulls are fewer inland.
- Scenes to render: `quay`, `moorings`, `river`, `street`, `wood`, `below`.

That was relief for the two things the owner named outright. The rest is yours.

## The job

### 1. Every kind of place has its own voice

A player flies, in a few minutes, from a quay to mid-river, over the town's roofs, up over gardens and lanes to the
hill's fields, along a hanging oak wood, down a muddy creek, out past the castles to the sea and a cruiser at anchor.
Each of those must be recognisable with the eyes shut, and the change from one to the next must be heard as it
happens. It is Devon in June 1967. Build the material and wire it in `bedsFor`; add a sense to `SoundWatch` where
one is missing (say what it reads). Suggested beds (names are yours to settle; keep them in `SCAPE_BEDS`):

| Place | Heard there (June, by day unless said) |
| --- | --- |
| Gardens and lanes on the hill (`built` without `people`) | house sparrows chirping in bursts; a blackbird's phrases from a chimney; a wood pigeon's five notes; swifts screaming over the roofs in parties; a dog far off; a door; almost no voices |
| The old town's roofs and towers, the castle | jackdaws ("chack", in twos and threes); swifts; the street below, small |
| A wood (`trees`) | leaves (there already); wood pigeon, chiffchaff, great tit, wren, a rook or two far off; a buzzard's mew high up, seldom; after dark a tawny owl, seldom |
| Fields and the hill's top (land with neither roofs nor trees) | a skylark, high and continuous, for a while and then not; sheep, far; a cow, farther; wind in grass; a tractor a long way off, seldom |
| A creek and the mud at low water (Old Mill Creek, Warfleet, the Boat Float's mud) | stillness; a curlew; oystercatchers piping in a party; a redshank; the mud ticking (there is a `crackle`); a heron, seldom |
| The river's open water | the wash (there); a far engine now and then; a tern or a cormorant is optional |
| The sea beyond the castles (`sea`) | a slow swell: each wave's rise, break on rock and drain back, eight to twelve seconds apart, loud under the cliffs (`shore` with `sea`) and a long low breathing out in the Range; kittiwakes or other gulls at the cliffs |
| The quays and the Embankment | what the lead left, with rope and timber: a fender's squeak, a mooring line taking up, a dinghy knocking, feet on boards |
| Night (File 4, File 6) and dawn in mist (File 5) | far fewer birds by night; File 5's dawn may have a thin dawn chorus from the banks, which the mist muffles |

Rules for all of it:

- **No bell and nothing bell-like in any bed**: no church clock, no ship's bell, no buoy but the boom's own, no
  ringing metal. (A church clock is a decision for the owner if you think the town wants one: do not build it.)
- **Everything scattered has a spell and a distance.** A bird sings a bout from one perch and stops; the next bout
  is another bird somewhere else. Silence between is part of the bed. No bed is busy at one rate for ever
  (`tests/gull/sound.test.ts` holds the rule: keep it and tighten it).
- **Nothing recognisable is baked into a loop.** A texture is weather: air, leaves, wash, hum. Anything an ear
  could catch coming round (a lap, a word, a knock, a call) is a one-shot in takes, scattered. The `murmur` texture
  still has snatches of talk in an 11 s loop: mend it.
- **A species is a model, not a tone.** A blackbird's phrase is a few fluted notes with glides and then a squeaky
  flourish; a wood pigeon's coo is five hollow notes in a fixed rhythm; a chiffchaff says its name on two notes; a
  skylark is minutes of fast warbles and trills; a curlew's call rises and bubbles; a sheep's bleat is a voiced buzz
  through a throat with a slow tremor. Build each from what the real call does (pitch contour, harmonics, noise in
  it, rhythm, how phrases differ one to the next), with many takes (eight or more for anything heard often) and
  takes that differ in structure, not only in pitch. Write in `docs/sound/effects.md` what each model is after, as
  foley did, and say plainly what is from memory.
- **Quiet.** These are far sounds in a wide place: most of a habitat's calls come from 40 to 300 m. Nothing in a
  bed is louder than the wind bed by more than about 10 dB at its peak, and a habitat bed's RMS sits at or under the
  wind's. The cues that matter to play (the alert ladder, an order done, a whistle, the jets) must stay well over
  every bed: check with `tools/measure-sound.cjs` and the stems.
- The change between places takes two to four seconds to hear and never clicks; a bed's level must not flutter at a
  boundary (the senses are eased: check a gull circling on a quay's edge).

### 2. Fidelity

The lead measured the quay with 8 kHz 28 dB under its loudest band: the ambience has almost no top. Textures are
baked at 8 to 16 kHz and several one-shots at 16 to 22 kHz. Raise what carries air and detail (water, leaves, wind's
upper layer, gull calls, birdsong, feet, voices) to 32 kHz or more, and leave rumble where it is. `CAP_BYTES`
(`store.ts`, 36 MB, full today) may go up to 64 MB: measure what a file holds after five minutes in each of free
flight, File 1 and File 6, and the bake's time in the worker after the first gesture (say both in your report; the
first sounds must still be ready within a second or two of the gesture, and nothing may wait on the main thread:
`sound.e2e.cjs` holds it).

Then make the sounds heard most often better, by their models: the laps (`lap`, `lap_hull`), the far gulls
(`gull_far`: more takes, more kinds of call: the long call, the mew, the "kyow", a juvenile's whistle), the wind
(gusts that travel, not one noise swelling), far voices and feet, the gull's own squawk and wingbeats (the player
hears these hundreds of times: more takes, and takes that differ). Say for each what was wrong by its spectrum or
its envelope and what you did.

### 3. Hearing it without ears

- Scenes for every place above in `tools/foley/scene.ts`, and a **journey**: one render of two to three minutes in
  which the scene's state moves (a quay, off over the moorings, mid-river, up over Kingswear's roofs, the wood, the
  hill's field, back down the creek, out to sea), so the changes are heard in one file. The renderer takes one
  state today: give it a path.
- A table in your report: for each scene, each bed's level and count (the renderer prints them), the scene's
  loudness, its spectrum by octave, and how long before any sound in it repeats exactly (it should be never for
  one-shots: takes times spread).
- `tools/foley/audition.sh` writes the lot as MP3s named to be listened to in order, journey first.
- A test of the real town (`tests/gull/realtown.ts` has it) that reads `SoundWatch`'s scene at a dozen named spots
  (the Boat Float's rail, mid-river off the station, Foss Street, a lane on the hill, the wood above Kingswear, the
  hill's top, Old Mill Creek's head, the Old Battery, the Range) and holds that the loudest two beds differ between
  any two kinds of place. The tree sense comes from the app, so give the test a stand-in for it (the bake's tree
  cells are roofs to the grid: see `senses`).

### 4. Keep

`npm run typecheck`, `npm run lint`, `npx vitest run tests/gull/sound.test.ts tests/gull/foley.test.ts
tests/gull/music.test.ts tests/gull/folkBand.test.ts tests/gull/story.test.ts tests/gull/text.test.ts`, then
`npm run build` and, with no other browser running, `npm run e2e -- --only sound` and
`node tools/measure-sound.cjs`. A new sound that means something to play needs a caption (`recipes.ts`: it must
match `/^[A-Z][a-z ,:-]+$/`); a bird in a bed does not. The promo film's tools (`tools/promo/sound.cjs`) play beds
through `Engine.scheduleBed`: keep it working.

## Not to do

- No recordings and no fetched sounds: every host that has them is closed to this machine, and the game ships no
  audio files. If you judge that a real recording (CC0) would beat a model for some sound, say which and why in
  your report: it is the owner's decision (one of your numbers).
- No music, no tonal drones, no "atmosphere" pads.
- Do not make the world louder to make it richer. A minute of calm flight was −22 LUFS and is now −25 to −34:
  somewhere about −26 to −30 in a lively place and lower in an empty one is right.

## Hand back

`reports/agents/habitat.md`: what each place now sounds of and why; the table; memory and bake time; what you could
not do; the decisions (D158 to D160) with what you built as the default. Commit small, push often.
