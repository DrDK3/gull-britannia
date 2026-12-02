# Sound: report

Branch `agent/sound`, from `origin/main`. All sound is still synthesised in the browser (Web Audio). There are no
audio files, no new dependency and nothing paid.

## What the player now hears

- **Everywhere.** Beds chosen by where the gull is (`src/gull/game/soundscape.ts`):
  - water lapping near the river;
  - the town's murmur over the streets, with a passing boot now and then;
  - wind that follows the real wind speed, louder and brighter as it rises, and heard in a lee at 70% of the weather;
  - the rush of air, which follows airspeed and the dive;
  - other gulls calling now and then, fewer at night and fewer high up.

  Ground beds fall away as the gull climbs, and are gone by about 120 m. A gale (over 18 knots) adds a whine in the
  rigging, slapping halyards, creaks and a howl. The gust cue (a swelling, rising rush) still plays when the wind
  mark's gust warning goes up.
- **The gull.** Wingbeats on each flap, landing, splash and skim. Its feet sound of what they stand on: slate,
  stone, planks, steel that rings, or a suck of mud (`surfaceUnder`). Paddling on the water. The long call.
- **The alert ladder.** Each rung has its own cue.
  - Up is muted brass, louder and higher at each rung: two notes for Suspicious, three for Searching, a five-note
    chord for Alarmed.
  - The top of the ladder is a falling brass cluster and a drum.
  - Down is two soft falling notes (to Searching, to Suspicious), or three coming to rest (to Calm).

  The music's tension layers follow the rung: first a ticking block and a tuba pedal, then a snare roll and low
  brass, then a running tuba and the cornets.
- **File 3.** Mud ticks and pops under the gull when it is low over the Boat Float. A hammer works on a boat on the
  hard. The search party's whistles carry across the mud, with their boots.
- **File 4.**
  - S-197's diesel generator ticks over alongside, placed at the boat.
  - Below decks the outside is muffled to 700 Hz and the weather is shut out. The hull hums, drips fall, a pump
    works aft and the hull creaks. Sea boots ring on the plates.
  - Each crate handed down lands with a thud on steel and a winch's ratchet.
  - The hatch slams with a deep clang when it is shut.
- **File 5.**
  - The floating bridge's paddles churn and her engine beats with her speed. Chains rattle through the guides now
    and then, and a ramp comes down. Her leaving and her arriving each have a sound.
  - The 07.05 idles, then pulls, its pitch rising with its speed. It sounds its two-tone horn as it comes into view
    and as it leaves, and squeals and hisses to a stop. Britannia Halt's bell rings.
  - The mist muffles the world (the air filter falls to about 3 kHz in the thick of it) and adds a hush. A fog
    signal moans a long way off every 20 to 30 s.
  - The dachshund barks, as before.
- **File 6.**
  - The gale gets up a notch at each wind step, with a long rising howl.
  - The searchlight's arc strikes when it comes on, and its traverse motor hums at the lamp. When the beam finds
    you there is a relay's snap and a zing; when it lets you go, the relay drops out.
  - The boom's bell rings in the swell. When the boom is raised, the drum turns and chain rattles over it.
  - The last ferry's engine runs with her speed, and she sounds her departure: a bell and one long blast. S-197's
    engine is louder under way.
  - The ending uses silence on purpose: the beds fall to a quarter and the gulls stop. After File 6 the music stops
    for 2.5 s before the sting, then the epilogue plays.
- **Music** (`src/gull/app/sound/score.ts`). A brass band (tuba, cornet, horns, side drum), with a BBC Radiophonic
  Workshop flavour from gliding sine bleeps and bells.
  - A title march in B-flat.
  - A quiet bed for each file, at its hour: File 1 light and plucked; File 3 slow, in D minor, with bleeps; File 4
    low, in C minor, with pings like a sonar's; File 5 soft horns and a bell; File 6 driving, in D minor.
  - Free flight, the review (complete, and compromised), and a slow chorale for the epilogue.
  - Stings for a file complete (a brass cadence) and for compromised (a muted falling line and a drum).

  Melodies are made from the chords by a seeded walk, so none is a known tune. The music volume setting controls
  it; at zero no note is scheduled.

## Before and after

| | Before | After |
| --- | ---: | ---: |
| One-shot recipes | 24 | 66 |
| Beds (loops) | 2 (`water` was never used) | 20 |
| Music tracks | 5 (one spy-jazz pattern) | 11, plus 3 tension layers and 2 stings |
| Names the game asked for with no recipe (silent) | 2 (`spotted`, `tell`) | 0 |
| Unit tests | 436 in 44 files | 464 in 45 files |

## Interfaces others need

- **To add a sound.** Add a recipe in `src/gull/app/sound/recipes.ts` (`RECIPES` for one-shots, `LOOPS` for beds),
  then call `this.sfx('name', at?, gainDb?, rate?)` in a mission as before. `tests/gull/sound.test.ts` fails if the
  code asks for a name that has no recipe. It reads `sfx`, `sound`, `play`, `loop` and `music` calls, including
  both names in a ternary. Give the recipe `ref` (the distance in metres at which it is still at full level) if it
  should carry, and `caption` if a deaf player should be told of it.
- **Set pieces sound by their props.** `SoundWatch` reads `Mission.props` by kind. A new prop of one of these kinds
  makes its sound with no further work:
  - `submarine` (data `hatch`, `under_way`);
  - `floating_bridge`, `dmu` and `launch` (speed, from how far they move);
  - `searchlight` (data `on`);
  - `boom` (data `up`);
  - `stores` (data `n`);
  - `winch` (data `turn`);
  - `halt` (where the station bell rings).

  File 6's `light.busyWith === 'gull'` gives the cue for the light letting go.
- **The alert ladder's cues** are played by the soundscape, from `m.alert.level` and `toppedOut`. `alertChanged` no
  longer plays `alert` on a rung. The `alert` recipe is still the SPOTTED stab and File 4's klaxon.
- **`GameAudio`.**
  - `play`;
  - `loop(name, on, gainDb, tone?)`;
  - `music(name)`: 'mission' and 'chase' resolve to the file's own bed, and switching between them does not restart
    it;
  - `setScene(beds, airHz)`, `setFile`, `setTension`;
  - `finish(outcome, missionId)`, `setPaused`;
  - `stats()`, `onCaption`.

  `setWind` is kept, as a no-op.
- **The sound board.** `?soundboard` opens it, and sets `window.__sound` = { audio, measure, oneShots, beds,
  tracks }.

## How it was verified

- `npm run typecheck`, `npm run lint`, `npm test` (464 passed) and `npm run build` all pass.
- `tools/measure-sound.cjs` renders all 100 recipes, beds and tracks offline in Chromium in about 5 s: **0 fail**.
  - Loudest peaks: one-shot −4.0 dBFS (`rung_top`), bed −16.8, music −7.0 (File 6 at full tension).
  - At full level the beds sit at −30 to −52 dBFS RMS, against one-shots at −20 to −35 at 0 dB. In play, the
    soundscape then scales each bed (typically 0.1 to 0.9), and distance scales it again.
  - The worst case the game can make, through the real master chain at full volume, gives **−4.3 dBFS peak** and
    −25 RMS. That case is every File 6 bed in a gale, the music at full tension, and eight of the loudest one-shots
    at once.
  - The master chain (`masterChain`, shared by the game and the measuring) is 5 dB of headroom, a limiter (−6 dBFS,
    20:1, 2 ms), and a 2.5 dB trim to take back the compressor's make-up gain.
- `tests/e2e/sound.e2e.cjs` is a new suite: 14 checks, about 15 s, 14 of 14 passed.
  - The board loads without fetching any of the town.
  - There is a button for each of the 66 one-shots, 20 beds and 11 tracks, and every control is labelled.
  - No audio nodes exist before the first gesture, and the first press starts sound.
  - A bed starts from the keyboard.
  - A burst of all 66 one-shots at once holds at **24 voices**.
  - Once everything is stopped, **0 nodes** are left in use.
  - Every sound measures clean, and there are no console errors.
- **Node counts.**
  - A burst of every one-shot at once peaked at 187 nodes.
  - In the real town (headless, autoplay allowed), Files 3 to 6 each ran 5 to 7 beds and peaked at 154 nodes.
  - The offline worst case made 617 nodes, but it creates all its beds, music and one-shots up front.
  - Nothing is created per frame. The soundscape updates ten times a second, and only touches automation when a
    level changes by more than 2%.
- **In the real town**, with no console errors:
  - File 5 played the gulls, the fog, the town, the wind, the water and the paddles.
  - File 6 played the submarine, the train, the launch and the boom's bell.
  - File 4, below decks, played `bed_hull` at 0.9, with the outside beds at 0.04 to 0.1.
  - File 3 played the mud and the search.
- Screenshot: `docs/screenshots/sound/soundboard.png`.

## Edits outside my files (`// handoff: (sound)`)

- `src/gull/app/game.ts`:
  - imports and owns a `SoundDriver`, and calls `this.sound.step(...)` once a frame;
  - sets `audio.listenerYaw`;
  - drops the `setWind` call, because the soundscape drives wind and air now;
  - calls `audio.finish(...)` in place of `music('results')`;
  - sets `audio.onCaption` from the new setting.
- `src/gull/game/mission.ts`: `alertChanged` no longer plays `alert` on a rung, because the soundscape plays each
  rung's cue.
- `src/gull/app/settings.ts`: `soundCaptions: boolean`, default false.
- `src/gull/ui/Settings.tsx`: a "Sound captions" checkbox in Accessibility.
- `src/main.tsx`: `?soundboard` mounts the board (a dynamic import) instead of the game.
- No mission file was edited (`m1.ts` … `m6.ts`, `m4watch.ts` and the rest). The set pieces are heard by watching
  their props.

## Accessibility

Every gameplay cue already had something on screen to match it:

| Cue | What the player sees |
| --- | --- |
| Alert rungs | A banner going up, a toast coming down |
| The gust | The wind mark's gust warning |
| The searchlight finding you | The "lit" toast |
| The train | The "Britannia Halt: 07.05" toast and the HUD clock |
| The last ferry | Mother's line and the HUD clock |

For the rest there is "Sound captions", off by default. It writes captioned sounds into the feed, such as
`[Train horn]`, `[Fog signal, distant]` or `[Alert up: searching]`, at most once every eight seconds for each sound.

The volume sliders and pause are honoured: pause silences effects and beds, and turns the music down to a fifth.
Nothing exists before `unlock()`, and nothing plays on the loading screen.

## What is left, and what the owner must decide

- **Nobody has heard any of it.** Every level here is measured, not listened to. Please play the sound board
  (`?soundboard`) with headphones and judge these:
  - the alert ladder: is the brass too loud at Alarmed?
  - the music beds: the tuba's oom-pah may be busy under radio lines;
  - the fog signal, every 20 to 30 s: it may be too often;
  - the halyards in File 6, 0.4 to 2.2 s apart;
  - the gulls' bed, a call every 3 to 11 s;
  - the water, made from brown noise: it may be too rumbly on laptop speakers, or not heard on them at all.
- `alert` is still File 4's klaxon, played three times in `m4watch.ts` (the QA agent's file). A proper `klaxon`
  recipe would be better: a one-word change there once that file is free.
- Landing does not yet sound of the surface (the feet do).
- Left and right are taken from the gull's yaw, not the camera's.
- Distance is measured from the camera. A chase camera 10 m behind the gull hears the gull's surroundings slightly
  late. That is fine for beds, but placed one-shots are worth a listen.

## Measured levels (`MD=1 node tools/measure-sound.cjs`)

| Kind | Sound | Peak dBFS | RMS dBFS | Sounds for (s) | Stated (s) | Verdict |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| one-shot | flap | -12.9 | -30.4 | 0.09 | 0.17 | ok |
| one-shot | land | -7.1 | -20.4 | 0.09 | 0.15 | ok |
| one-shot | splash | -7.9 | -27.6 | 0.28 | 0.52 | ok |
| one-shot | paddle | -24.5 | -36.8 | 0.06 | 0.16 | ok |
| one-shot | plop | -9.2 | -22.8 | 0.07 | 0.12 | ok |
| one-shot | bonk | -6.6 | -22.4 | 0.12 | 0.20 | ok |
| one-shot | skim | -9.4 | -27.1 | 0.24 | 0.36 | ok |
| one-shot | poop | -13.7 | -26.5 | 0.04 | 0.08 | ok |
| one-shot | splat | -5.8 | -22.9 | 0.10 | 0.17 | ok |
| one-shot | grab | -10.3 | -25.3 | 0.06 | 0.10 | ok |
| one-shot | gulp | -7.9 | -21.4 | 0.20 | 0.30 | ok |
| one-shot | squawk | -18.6 | -35.1 | 0.48 | 0.58 | ok |
| one-shot | flock | -20.3 | -35.6 | 0.87 | 1.00 | ok |
| one-shot | gull_far | -25.8 | -43.1 | 0.51 | 0.62 | ok |
| one-shot | step_roof | -14.3 | -26.6 | 0.04 | 0.08 | ok |
| one-shot | step_quay | -13.3 | -26.2 | 0.04 | 0.08 | ok |
| one-shot | step_wood | -13.4 | -26.4 | 0.05 | 0.10 | ok |
| one-shot | step_steel | -12.1 | -32.2 | 0.18 | 0.32 | ok |
| one-shot | step_mud | -21.6 | -34.5 | 0.07 | 0.14 | ok |
| one-shot | huh | -15.1 | -36.4 | 0.19 | 0.32 | ok |
| one-shot | whistle | -13.2 | -26.5 | 0.43 | 0.67 | ok |
| one-shot | whistle_far | -21.0 | -35.4 | 0.42 | 0.50 | ok |
| one-shot | throw | -24.0 | -40.1 | 0.22 | 0.40 | ok |
| one-shot | tea | -13.2 | -28.2 | 0.19 | 0.30 | ok |
| one-shot | stomp | -23.7 | -37.2 | 0.03 | 0.08 | ok |
| one-shot | boot | -18.6 | -30.5 | 0.04 | 0.10 | ok |
| one-shot | boot_steel | -20.4 | -37.4 | 0.17 | 0.30 | ok |
| one-shot | tell | -23.5 | -42.9 | 0.19 | 0.30 | ok |
| one-shot | bark | -15.4 | -34.4 | 0.23 | 0.30 | ok |
| one-shot | deliver | -10.0 | -24.3 | 0.41 | 0.65 | ok |
| one-shot | objective | -13.4 | -26.0 | 0.49 | 0.70 | ok |
| one-shot | tag | -12.2 | -26.9 | 0.14 | 0.20 | ok |
| one-shot | gust | -16.8 | -34.4 | 1.46 | 2.00 | ok |
| one-shot | alert | -5.9 | -25.6 | 0.42 | 0.55 | ok |
| one-shot | lost | -10.1 | -25.3 | 0.33 | 0.50 | ok |
| one-shot | spotted | -4.4 | -30.9 | 0.30 | 0.60 | ok |
| one-shot | light_lost | -8.5 | -28.0 | 0.10 | 0.25 | ok |
| one-shot | rung_up_1 | -12.1 | -23.2 | 0.65 | 0.75 | ok |
| one-shot | rung_up_2 | -9.4 | -23.4 | 0.87 | 0.95 | ok |
| one-shot | rung_up_3 | -4.6 | -21.1 | 0.92 | 1.15 | ok |
| one-shot | rung_top | -4.0 | -21.1 | 1.23 | 1.60 | ok |
| one-shot | rung_down_2 | -16.1 | -31.0 | 0.54 | 0.80 | ok |
| one-shot | rung_down_1 | -16.7 | -31.6 | 0.54 | 0.80 | ok |
| one-shot | rung_down_0 | -16.2 | -31.5 | 0.73 | 1.00 | ok |
| one-shot | halyard | -18.6 | -35.8 | 0.13 | 0.25 | ok |
| one-shot | gale_rise | -22.0 | -39.2 | 2.27 | 3.20 | ok |
| one-shot | drip | -18.6 | -31.3 | 0.08 | 0.16 | ok |
| one-shot | creak | -25.5 | -44.2 | 0.32 | 0.60 | ok |
| one-shot | mud_pop | -19.7 | -32.7 | 0.04 | 0.10 | ok |
| one-shot | tap | -18.4 | -34.2 | 0.06 | 0.12 | ok |
| one-shot | crate_land | -6.2 | -22.1 | 0.25 | 0.50 | ok |
| one-shot | winch | -15.8 | -41.3 | 0.68 | 0.90 | ok |
| one-shot | hatch | -6.7 | -26.1 | 0.95 | 1.50 | ok |
| one-shot | pump | -23.6 | -35.4 | 0.42 | 0.70 | ok |
| one-shot | chain | -21.3 | -37.9 | 0.61 | 0.80 | ok |
| one-shot | ramp | -6.8 | -22.2 | 0.51 | 0.90 | ok |
| one-shot | train_horn | -13.3 | -24.8 | 1.17 | 1.50 | ok |
| one-shot | train_brakes | -14.4 | -32.4 | 1.63 | 2.00 | ok |
| one-shot | station_bell | -14.1 | -30.2 | 1.57 | 2.00 | ok |
| one-shot | fog_signal | -13.7 | -22.3 | 2.51 | 3.00 | ok |
| one-shot | light_on | -10.0 | -30.5 | 0.08 | 0.40 | ok |
| one-shot | ferry_signal | -12.2 | -23.5 | 3.11 | 3.40 | ok |
| one-shot | bell_buoy | -13.2 | -30.7 | 1.01 | 1.60 | ok |
| one-shot | boom_chain | -23.1 | -43.0 | 1.04 | 1.40 | ok |
| one-shot | sting_complete | -5.2 | -21.5 | 2.78 | 3.00 | ok |
| one-shot | sting_lost | -5.9 | -22.8 | 2.62 | 2.80 | ok |
| bed | bed_water | -20.6 | -34.7 | 6.00 |  | ok |
| bed | bed_town | -22.6 | -35.0 | 5.99 |  | ok |
| bed | bed_wind | -20.3 | -34.9 | 5.99 |  | ok |
| bed | bed_air | -22.6 | -35.2 | 6.00 |  | ok |
| bed | bed_rigging | -20.0 | -42.8 | 5.87 |  | ok |
| bed | bed_gulls | -31.9 | -52.3 | 1.22 |  | ok |
| bed | bed_hull | -19.1 | -31.6 | 5.99 |  | ok |
| bed | bed_mud | -24.8 | -48.2 | 5.74 |  | ok |
| bed | bed_search | -22.6 | -49.2 | 5.63 |  | ok |
| bed | bed_boots | -21.0 | -47.8 | 5.51 |  | ok |
| bed | bed_boots_steel | -25.4 | -48.7 | 5.22 |  | ok |
| bed | bed_fog | -28.2 | -41.6 | 5.97 |  | ok |
| bed | bed_gale | -32.4 | -45.3 | 5.88 |  | ok |
| bed | src_sub | -19.3 | -30.1 | 6.00 |  | ok |
| bed | src_paddles | -22.3 | -34.6 | 6.00 |  | ok |
| bed | src_diesel | -18.9 | -29.8 | 6.00 |  | ok |
| bed | src_launch | -19.9 | -31.4 | 6.00 |  | ok |
| bed | src_motor | -29.9 | -42.8 | 5.95 |  | ok |
| bed | src_buoy | -16.8 | -36.7 | 1.69 |  | ok |
| bed | src_boom | -23.3 | -32.1 | 5.99 |  | ok |
| music | title | -18.3 | -31.0 | 9.92 |  | ok |
| music | m1 | -24.6 | -35.6 | 9.11 |  | ok |
| music | m2 | -24.6 | -35.5 | 8.48 |  | ok |
| music | m3 | -24.1 | -34.9 | 12.86 |  | ok |
| music | m4 | -24.8 | -35.2 | 12.18 |  | ok |
| music | m5 | -25.7 | -36.0 | 11.57 |  | ok |
| music | m6 | -12.3 | -35.5 | 8.81 |  | ok |
| music | free | -23.5 | -35.7 | 10.19 |  | ok |
| music | results | -24.7 | -36.2 | 10.26 |  | ok |
| music | results_lost | -26.5 | -36.0 | 12.19 |  | ok |
| music | epilogue | -21.1 | -32.5 | 14.35 |  | ok |
| music | m4 (tension 3) | -14.9 | -27.1 | 12.69 |  | ok |
| music | m6 (tension 3) | -7.0 | -27.8 | 9.00 |  | ok |
| mix | worst case (File 6, gale, full tension, 8 at once) | -4.3 | -25.0 | 5.00 |  | ok |

