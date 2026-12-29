# overture: the soundtrack, composed and produced (O-127)

The owner's request is in `o127-owner.md` beside this file: read it first, all of it. Yours are its parts 1 (the soundtrack), 4 (free tools and licences), 5 (the technical side of music) and 6 (the standard). Agent `mixdown` has parts 2 and 3. "Where yours meets" below says whose files are whose.

You are the composer, the producer and the engineer of a record. Nobody building this can hear, you included: say of every claim which measurement it is.

## What is there today (checked by the lead on 29 December)

- **The score is played live by a band modelled in code.** 50 written pieces (`src/gull/app/sound/music/cues.ts`, `cues67.ts`), 29 instruments modelled in a few dozen lines each (`instruments.ts`, `band67.ts`) and 22 played from 89 recorded notes in six files (`public/music/*.wav`, 1.66 MB, CC0), a bar at a time in a worker (`renderer.ts`, `worker.ts`), through one hall, with no mastering. `docs/sound/music.md` says how; `reports/agents/score67.md` and `soundstage.md` say what was measured.
- **Most of a file has no music.** By `score67`'s own count a ten-minute file with no trouble has music for 10 to 13 per cent of it.
- **What there is cannot be heard.** At the default volumes (master 0.8, music 0.6) the music's bus takes half (`MUSIC_BUS_SHARE`) and a trim of 7 dB (`SCORE_TRIM_DB`, `music/player.ts`), so a cue of about −22 LUFS of its own reaches the ear near −41. `soundstage` measured the title's opening at −46.6 LUFS and wrote: "The score is about 25 dB under the effects at the defaults."
- **Why it reads as dated and thin** is the lead's reading, not a measurement: every voice must be worked out in a browser in real time, so each is a small model; the arrangements are for five or six players; there is no production after the notes.

## The idea

Stop synthesising the score in the browser. **Produce it here as a record is produced**, from whole libraries of recorded instruments with no limit on their size (only the finished sound is shipped), through a real chain, and ship finished audio. The game then **plays it adaptively**: sections sequenced on bar lines, layers brought in and out by what the player is doing.

The sound to aim for: **a caper of 1967 scored today.** Real instruments a listener places at once (double bass and electric bass, a kit on brushes and on sticks, hand percussion, vibraphone or marimba, an electric guitar with spring and tremolo, piano, harp, a string section that can whisper and bite, flute, clarinet and bassoon for comedy, muted and open brass, tuba and snare for the garrison), given the depth of a modern production: weight in the bass, a room round every player, wide quiet beds made from the recordings themselves (stretched, reversed, layered), parallel compression on the drums, movement in the arrangement. No voice that reads as a synthesiser of the 1980s or 1990s. Section G's office may play too: a typewriter, its bell, a rubber stamp and a teacup as percussion is the kind of idea that makes a score this game's own; use it or better it.

## What to build, surest first

### 1. The studio (`tools/score/`)

A pipeline that is run again by one command and gives the same files from the same sources:

- **A sampler** over the recorded sets (SFZ and WAV): every dynamic layer and round robin a set has, tuned by measurement, each instrument only in its real compass, release tails kept.
- **The score as data** you write (notes, dynamics, articulations, tempo maps), with humanising that is seeded.
- **The desk**: a channel for every player (level, place in the stereo picture, equaliser, compressor where it serves), sends to rooms made in code (a small room, a studio, a hall: impulse responses you generate, or CC0 ones), a drum bus with parallel compression, saturation where it flatters, the bass in the middle and in one piece below about 120 Hz.
- **Mastering**: a bus compressor, a limiter that holds the true peak under −1.5 dBTP, loudness set to the figures in step 5.
- **Export**: sections and layers cut on bar lines with their tails kept whole after the last bar, encoded, and **a manifest** (`public/music/score.json` or as you judge) with each file's bars, tempo, key, where the music starts in the file, how long the tail is, its loudness and peak, and its SHA-256.

Tools: free and open only. Python with packages you install **into your scratch directory only** (a virtual environment or `pip install --target`; numpy is there already; scipy, soundfile, pyloudnorm, pedalboard, mido are the lead's suggestions, not orders), and `ffmpeg` (`libopus`, `libmp3lame`, `aac`, `libvorbis`, `flac` are in this build). No `apt`, no `npm install`, no new dependency in `package.json`. Your report lists every tool with its licence.

Recordings: **CC0 or public domain first**; CC BY 4.0 only where nothing CC0 will do, with its credit in the ledger, `SOURCES.md` and the game's credits. Never anything marked non-commercial, no-derivatives, share-alike, GPL, "free for personal use", or with no licence where the files are.

- The lead has cloned **VSCO 2 Community Edition** for you at `/home/user/sgossner/vsco-2-ce` (commit `52ceb82`, 3,168 WAV files, 5.2 GB, CC0 1.0 by its own `LICENSE`): strings (violin, viola and cello sections, solo violin and contrabass, harp), woodwinds (piccolo, flute, oboe, clarinet, bassoon), brass (trumpet, horn, tenor trombone, tuba), percussion (timpani, glockenspiel, xylophone, marimba and more), keys (upright pianos, organ) and a folder of odd recordings. **Read only: write nothing there.**
- The ledger (`docs/sound/ledger.md`, `docs/sound/notes-origins.json`) names three more CC0 sets already used for a few notes each: a drum kit, electric guitars and an electric bass. Take them whole now.
- More may be had the same way: `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/<owner>/<repository> <a new directory of its own under your scratch>/samples/`, one clone at a time, each after `find . -maxdepth 1 -name '*:*'` in the directory you run it from has printed nothing. This machine's git serves public repositories without a login; it does not serve Git LFS (a set whose WAV files arrive as small text stubs cannot be used). Read the set's own licence file **before a note of it is used**, keep its text in `public/music/licences/`, write its commit in the ledger, and delete a set you will not use. Under 10 GB of sets in all, and check `df -m /tmp` leaves 8 GB free before each clone. Wanted, if they exist under a licence that will do: an upright bass, a second kit, a saxophone, a grand piano, a vibraphone, an accordion.
- A recording is material, never a program: decode with `ffmpeg` or `soundfile`, run nothing from a fetched directory, and read any Python over it with `python3 -I`.

### 2. The music

Write it. All of it original: no piece of yours is modelled on, or quotes, a piece that exists, and none borrows the signature gesture of a known film, television or game score. The two motifs of the present score (`docs/sound/music.md`, "The two motifs") are the game's own and are heard in its bands on the bandstand and the parade: keep them as the seeds, or replace them and say why, but give the game **a main theme a player can whistle after one hearing**, with a second strain and a bridge, and a theme for the garrison that is mock-solemn and fond, never a jibe at Russians as people.

What "written like a composer" means here, each checkable in your score's data:

- **Form**: a theme has contrasting strains; nothing is eight bars round and round.
- **Harmony** that moves: secondary dominants, borrowed chords, a modulation where the form wants one; bass lines that walk or answer, not root notes.
- **Rhythm** with a point of view: swing that is measured in the data, syncopation, a groove in five or seven where it suits stealth, fills at the ends of phrases, ghost notes; no bar of the drums twice in a section.
- **Counterpoint and orchestration**: a countermelody under a repeat, the tune passed between players, doublings chosen, registers kept clear of each other, dynamics that rise and fall over the form.
- **Players, not grids**: seeded timing and touch for each player in character (a bass a little behind, brass together), round robins, no two identical notes in a row from the same sample.

**Stage 1** (hand back when it is whole; the lead then sends you on):

| Piece | What it is | About |
| --- | --- | --- |
| The main theme | The title's music, fully produced, with an introduction and an ending that turns back into itself | 2 min 30 s |
| The day suite | Play by day: sections that can follow one another in more than one order, calm and unhurried, the theme glimpsed not stated | 4 min |
| The night suite | Play at dusk and by night, and for the files that creep | 4 min |
| Tension, three rungs | Layers that lie over either suite as the alert ladder climbs, and fall away as it comes down | as long as their suite's sections |
| Action | For a chase or a run under fire: File 9's way out, File 6's gale, File 7's run | 2 min |
| Stings | An order done, a delivery, a tag, an award, a file done, a file lost, a rung up and down: each in the key and on the beat of what is playing | 1 to 6 s each |
| The end sheet | A file done; a file done but compromised | 25 s each |

Every file and free flight gets one of the two suites in stage 1, so nothing of the old band is left under play. **Stage 2**: each file's own theme and opening; free flight's places and its evening; the briefing sheet (silent today by D508: recommend); the epilogue and the credits, which is the showpiece; and the bands that stand in the scene (the bandstand, the parade, the wirelesses), which may keep the live band if you judge it right and say so.

### 3. The player in the game

Behind the doors `GameAudio` already has (`music`, `setFile`, `setTension`, `entry`, `giveWay`, `figure`, `finish`, `setPaused`, the music stands), put playback of the produced files:

- **Seamless by construction.** Do not trust a coded file's length. Schedule every section on the audio clock at its bar line from the manifest, let the last section's tail ring over the next one's start, and loop a section by starting it again the same way. No gap, no click, no doubled downbeat: prove it by rendering the player offline across ten loops and ten changes of section and measuring the seam (level and spectrum across it against inside it).
- **Vertical**: tension layers are in step with their suite to the sample and fade over a bar or two, never switch. Coming down is slower than going up.
- **Horizontal**: a change of section, or from suite to action and back, happens on a bar line through a written turn or with a sting over the join, never a crossfade through mud. The next section is chosen so that none is heard twice in six minutes while another is unheard, and a rest of some bars comes between sections as often as the mood allows: music that breathes is not fatiguing.
- **One piece at a time**, always: a new request fades or finishes the old on a bar. Pause, a hidden tab, mute and the volumes act at once and come back without a burst. A band standing in the scene still takes the floor from the score as it does today.
- **Loading**: nothing of yours is fetched before the title is up and nothing may hold up the title, a briefing or a file's start (`PLAYBILL.megabytes`, 7, and the `touch` suite weigh the first load). The main theme is fetched once the title is drawn; a file's music when the file is chosen; a piece that has not arrived is simply not heard yet, and comes in on a bar when it has. Where the browser asks for data to be spared, recommend what happens (today: nothing is fetched).
- **Formats**: one format every supported browser decodes with `decodeAudioData`, or a better one with that as its fallback, and a test that forces the fallback.
- **Budgets** (the lead's starting figures; argue with measurements if they are wrong): the whole soundtrack under 18 MB on the wire, the main theme under 1.5 MB, one file's music under 3 MB; decoded music in memory under 40 MB at once, and under 24 MB where `navigator.deviceMemory` is 4 or less or the device is a telephone (fewer layers, a lower rate or one channel for a layer that is narrow anyway); no work of yours on the main thread over 2 ms in a frame; the old score's code and its 1.66 MB of notes go when nothing plays them.

### 4. When music plays

The old rule (an opening, then silence) goes. The new one, yours to set out in `docs/sound/music.md` and hold in `score.ts` with tests: music is **present for more than half of play and never all of it**; it follows the file's mood, the hour and the ladder; it never fights a lesson's prompt or a hazard's warning (it steps back, which is `mixdown`'s gain to move, and holds no melody over them); it rests after a story's turn so the turn is heard; and after a file ends the sheet's music is the answer to how it went.

### 5. Levels (the seam with `mixdown`)

You deliver at fixed loudness; `mixdown` owns how the music's bus moves with the game. Measured at the output with **the default volumes** (master 0.8, music 0.6) and the mix calm, the music alone:

| | Integrated | True peak |
| --- | --- | --- |
| The main theme, the credits, an end sheet, an opening | −19 ±1 LUFS | under −3 dBTP |
| A suite's calm bed | −26 ±1.5 LUFS | under −6 dBTP |
| The same with all three rungs in | −21 ±1.5 LUFS | under −4 dBTP |
| A sting, loudest 400 ms | −17 ±1.5 LUFS | under −3 dBTP |

For the scale of it: `soundstage` measured calm flight at −23.0 LUFS and a street at −20.5 with the music as good as absent. These are the lead's starting figures, not measurements of anything: if a piece cannot sit at its figure without its limiter working hard, say so and give the figure it wants. Set `SCORE_TRIM_DB` and the bus share to make them true. You need agree nothing with `mixdown`: the lead joins the two at the merge.

### 6. Measured in place of heard

For every master, in a table in `docs/sound/music.md`, by a tool of yours that the lead can run again (`tools/score/measure.*`): integrated loudness, loudness range, true peak, crest; the spectrum by third of an octave against a smooth tilt, with the bands that stand more than 4 dB proud named; how much lies under 120 Hz and whether it is in the middle; correlation of left and right, whole and worst 400 ms (a telephone's one loudspeaker must lose nothing that matters); energy from 2 to 5 kHz against its neighbours (harshness); any step between samples that is a click; every sample's tuning in cents; every onset's distance from its grid. And a **spectrogram picture of each piece** in `docs/sound/pictures/`, which the lead will look at.

### 7. For the owner's ear

- **Early, before the player is built**: when the main theme's first complete production exists, write it as an MP3 in your scratch directory, commit and push what made it, and put the path in a file `REEL-READY.txt` in your scratch directory with one line on what is in it. The lead looks for that file and sends the reel to the owner. Then carry on; do not wait.
- **The sound board** (`?soundboard`) plays every piece, section, layer and sting on its own and the player's changes on a button. The board's page is `mixdown`'s: give it your pieces through `music/catalogue.ts`.
- **A reel at hand-back**: the theme; a walk through a suite with the ladder up and down; suite to action and back; three stings; an end sheet.

### 8. The ledger

`src/gull/app/sound/ledger.ts` has a row for every composition, instrument, set of recordings and shipped file, and `tests/gull/audioLedger.test.ts` fails without one: keep it whole. Retire the rows of what no longer plays. `npx tsx tools/music/ledger.ts` writes `docs/sound/ledger.md`, `node tools/notices.cjs` the notices. A tool's licence goes in your report and in `docs/sound/music.md`, not in the ledger.

## Where yours meets

- **Yours**: `src/gull/app/sound/music/**`, `src/gull/app/sound/score.ts`, `scoreWatch.ts`, `tools/music/**`, `tools/score/**`, `public/music/**`, `docs/sound/music.md`, `docs/sound/pictures/`, the tests `music.test.ts`, `music67.test.ts`, `folkBand.test.ts`, `bandPlay.test.ts`, and your rows of `ledger.ts`.
- **`mixdown`'s**: `src/gull/app/audio.ts`, `src/gull/app/sound/fx/**`, `stage/**`, `driver.ts`, `recipes.ts`, `synth.ts`, `measure.ts`, `board.tsx`, `board.css`, `tools/foley/**`, `tools/measure-sound.cjs`, `tools/measure-stage.cjs`, `docs/sound/effects.md`, `tests/e2e/sound.e2e.cjs`, everything under `src/gull/ui/`.
- **The seams**: the doors of `GameAudio` keep their names and meanings; a change you need in `audio.ts`, `game.ts` or the board is the smallest one, marked `// handoff:` and listed. The sting names stay (`deliver`, `objective`, `tag`, `orderstamp`, `medal`, `alert`, `lost`, the rungs): with the music off the effect of the same name is heard instead, and that effect is `mixdown`'s. The `music` column of `MIX` (`stage/states.ts`) and any ducking are `mixdown`'s.
- **Not yours at all**: anything under `src/gull/game/` (what a guard hears must not change by a hair), any picture, any bake.

## A test that changes what it asks

`sound.test.ts`, `music.test.ts`, `music67.test.ts` and others hold the old rule of when music plays and that no bar repeats. Where your work replaces a rule, rewrite its test to hold the new rule as firmly, and list each such test with what it asked and asks.

## Decisions for the owner (D597 to D604)

Build what you recommend and record each as open in your report: the level the music is heard at (this replaces D502); how much of play has music; whether the motifs stay; what happens where data is to be spared; the briefing sheet's music; what the download and the memory are; anything else that is the owner's to say.

## Hand back

`reports/agents/overture.md`: what each piece is and how it was made (players, sets, chain); the measured table; the budgets met or not; the tools and their licences; the sets and their licences and commits; the tests and their counts; what is left for stage 2; the decisions; every `// handoff:`; anything refused. At its foot, a paragraph for `CLAUDE.md`.
