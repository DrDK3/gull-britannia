# Brief: a soundtrack worth hearing (agent maestro)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the sound as it stands: `src/gull/app/sound/score.ts` (the music as notes: read all of it),
`src/gull/app/audio.ts` (the engine: the music's part is `music`, `setFile`, `setTension`, `setMusicSource`,
`setFolkBand`, `scheduleFolk`, `asBand`, `bandFalter`, `finish` and the second half of `schedule`),
`src/gull/app/sound/synth.ts` (how a recipe becomes a Web Audio graph, and the master chain), `recipes.ts` (the
`sting_*` recipes and the helpers a note is made with), `measure.ts`, `board.tsx` (the sound board: a page of its own
at `?soundboard` that loads none of the town), `tests/gull/sound.test.ts`, `tests/e2e/sound.e2e.cjs`,
`tools/measure-sound.cjs` and `tools/promo/README.md` (the film's sound was rendered from this score).

- Branch: `agent/maestro`. Preview port: 4301. Scratch: the path the lead gives you.
- Your ground: `src/gull/app/sound/score.ts`, a new directory `src/gull/app/sound/music/` (everything new of yours
  goes there: the instruments, the player, the tunes), the music's methods in `src/gull/app/audio.ts` and nothing
  else in that file, the music's part of `board.tsx`, the music's tests in `tests/gull/sound.test.ts` (and new test
  files of your own), `tools/music/` (new) and `docs/sound/music.md` (new).
- Not yours: every effect and bed (`recipes.ts` but for the `sting_*` and `band_*` recipes, `soundscape.ts`), the
  mix and the master chain (`synth.ts`, the buses in `audio.ts`): they are agent `foley`'s, working at the same time.
- Decision numbers: yours are D148 to D150.

## Why

The owner, 22 December 2026, in full: "Please dramatically improve the game's audio. The current sounds are limited
and of poor quality. The soundtrack is irritating and may put people off playing the game."

The soundtrack is fourteen short loops (four to sixteen bars) of raw sawtooth and square waves: an oompah of tuba
and cornet on nearly every track, with melodies made by a seeded random walk over the chords. It played without a
rest for as long as a file lasted. A random walk is not a tune, a bare sawtooth is not a cornet, and eight bars
heard forty times is a reason to close the tab. The lead has already made the bed rest between passes (`barSounds`,
`REST` in `score.ts`; the bullet "Music is punctuation" in `CLAUDE.md`). That stops the worst of it. Your job is the
real one: music a stranger would be glad to hear.

**Nobody building this can hear it.** Not you, not the lead. So the work is done the way a deaf engineer would do
it: by craft that is known to work, by measurement, and by handing the owner something to listen to. Take that
seriously; it is the whole difficulty of this brief.

## What good looks like

1. **Tunes that are written.** Every melody is composed by you as notes, on purpose: a motif a person could hum,
   answered, developed and brought home; phrases of four and eight bars that breathe (rests are notes); harmony
   that moves (not four chords round and round); a bass line that is a line; inner parts that lead by step. Forms
   long enough not to grind: a file's opening cue is 40 to 90 seconds through-composed or A A' B A, not eight bars.
   No random walk anywhere in a melody (a seeded choice between written variations is fine, and so is seeded
   humanising of timing and touch). **No known tune**: nothing quoted, no anthem, no folk song, no film or
   television theme, however old. Write a house motif for Section G (three to five notes, dry, a little pleased
   with itself) and one for the garrison (mock-solemn, fond, never a sneer: the satire is of authority, never of
   Russians as people), and let the files' cues be made of them, so the whole game sounds like one score.
2. **Instruments that sound like instruments.** A cue of 1967 light music: think of what a small BBC session band
   of that year could play, a spy picture's quieter reels, a seaside bandstand. Vibraphone, upright bass (plucked),
   brushes on a snare, a muted trumpet or flugelhorn, clarinet or flute, celesta or glockenspiel, a guitar or harp
   figure, soft strings as a pad; the brass band is kept for the places a band stands in the scene (File 2's
   parade; the bandstand's balalaikas are the garrison's and stay theirs). The Radiophonic bleeps may stay as a
   spice, a few notes a cue. Build each instrument as a real model, not an oscillator with an envelope: struck bars
   as inharmonic partials each with its own decay, plucked strings by a delay line with a loss filter, brass and
   reeds with a brightness that follows loudness, a breath of noise at the attack and vibrato that arrives late,
   bowed strings as detuned unisons with slow attacks, drums as tuned noise with a body. The clean way to get there
   and to be able to test it: **compute each note in plain TypeScript** (pure functions of pitch, length and touch
   that return samples: no DOM, no Web Audio, a seeded generator for every random thing) and play the result from
   an `AudioBuffer`. Then the same code runs in Node, so a unit test can measure it and a tool can write it out as
   a WAV. A handful of pitches an instrument, played at a rate for the notes between, is enough.
3. **Little of it, well placed.** Keep the lead's rule and build on it. A file opens with its cue, once; after that
   the harbour is the soundtrack and music comes back only as punctuation: a short sting in the cue's key when an
   order is done, a held, quiet figure when the alert ladder goes up (bass and brushes and one worried instrument,
   growing by rung: tension that a player can bear for three minutes), a cadence when it comes down, a proper
   ending on the end sheet that plays once and stops (no loop under a sheet someone is reading), and the title's
   theme once, then rest. Everything that sounds at once is in one key and in time.
4. **Quiet and warm.** At the default settings music sits clearly under the effects. Nothing harsh: no bare
   sawtooth or square reaches the ear, nothing sustained above the stave's top, no attack that clicks.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **The instruments and a way to hear them without ears.** `src/gull/app/sound/music/`: the note models above as
   pure functions, a small player that turns written notes into scheduled buffers, and `tools/music/render.ts`
   (run with `npx tsx`, as `tools/movers-shapes.ts` is) that mixes any cue, at any tension, to a WAV in Node by the
   same code the game plays (`ffmpeg` is installed: also write an `.mp3` beside it). `tools/music/measure.ts`
   prints for a cue: integrated loudness (ITU-R BS.1770, K-weighted: write the meter, it is sixty lines), true peak,
   crest factor, the long-term spectrum in octave bands, the share of energy between 2 and 5 kHz (the band where
   harshness lives), notes a second, the highest and lowest sounding pitch, and how long before any bar repeats.
   Unit tests hold every instrument: its fundamental is where it was asked for (measure it: autocorrelation will
   do), it starts and ends at zero without a click, its level rises with touch, and it is the same every time.
2. **The score.** Written cues for the title, each of the eight files, free flight, the two endings (done, lost),
   the epilogue, and File 2's band and the bandstand's ensemble in better instruments (those two play on, being in
   the scene: keep `setMusicSource`, `setFolkBand`, the falter and the round that gets faster, and their tests).
   Keep `barSounds` or better it: nothing may play without a rest but trouble and a band in the scene, and
   `tests/gull/sound.test.ts`'s test of that rule must hold or be made stricter.
3. **Punctuation.** Stings in the cue's key and time (order done, file done, file lost, an award: the `sting_*`
   recipes and `deliver`, `objective` and `medal` are heard at these moments today; where a sting is yours, play it
   through the music's bus and say so, and leave the old recipe for `foley`), and tension by rung as in item 3
   above, changing on a bar line, never cut off mid-note.
4. **The sound board and the checks.** The board plays every cue and shows what is sounding; the `sound` browser
   suite passes (change it where the engine's shape changed, keeping what each check was for: no sound before the
   first gesture, a cap on voices, finished notes taken apart, everything measured clean); `tools/measure-sound.cjs`
   and `tools/promo/sound.cjs` still run (the film as delivered is not remade: say in `tools/promo/README.md` that
   it used the score at `ff86827`).
5. **Something to listen to, and the paper.** `tools/music/audition.sh <outdir>` writes one `.mp3` a cue (calm, and
   again at each rung) and one reel of two minutes: the title's theme, File 1's opening, a rise to rung 3 and back,
   an order done, the ending. The lead sends them to the owner, who is the only ear on this job. `docs/sound/music.md`:
   the palette, each cue's key, tempo, form and what it is made of, the motifs written out as note names, the
   measured table, and what you would do next.

## The rules of this ground

- **Free and made here.** Every sound is synthesised by code in this repository. No samples, no soundfonts, no
  outside audio of any licence, no new npm dependency.
- **No known tune, no real band's sound-alike by name.** Period idiom, original notes. If in doubt, change it.
- **Cheap to run.** Nothing is computed before the title is up, and nothing on the loading screen (`CLAUDE.md`:
  the load is measured). Notes are computed on demand or in idle time in slices of a few milliseconds (or in a
  worker), never a frame-long stall in play: measure the longest slice and say it. Keep all music buffers under
  24 MB at once (say what you measured), and the count of live nodes within what the `sound` suite allows.
- **`audio.ts` is shared.** Your first commit moves the music's methods out of it into `music/player.ts` behind a
  small interface (the engine hands it the context, the music bus and the clock; it hands back what `stats()`
  needs), changing nothing a player can hear, and you push that commit at once and say so in its message: agent
  `foley` will merge it and work round it. After that you touch `audio.ts` only where it calls the player.
- **The hall is `foley`'s.** A reverberation send and the master chain are being built by `foley`. Do not build a
  second one into the engine. In your Node renders, put your cue through a short generated room of your own so that
  what you measure is near what will be heard, and say in your report how much of the music should go to the hall
  (a figure in dB); the lead joins them at the merge.
- **Accessibility.** The music's volume and the mute are as they are. Captions are for sounds that carry
  information, not for music; the bandstand's caption stays. Nothing flashes because of you.
- **Settings.** Do not change the default volumes; if your measurements say the default music level is wrong, that
  is a decision (below).
- Game logic stays deterministic: the score is pure (`tests/gull/sound.test.ts` reads it in Node).
- Player-facing words (a caption, a label on the board): British English, dry, no key letters.

## How you check yourself, since you cannot listen

- Every melody note on a strong beat is in its chord, or resolves by step to one that is; no two parts a semitone
  apart on a held note unless you wrote it for a reason you can state.
- The lead line lives between C4 and C6; the bass between E1 and G3; nothing sustained has its fundamental above
  2 kHz.
- A calm cue: integrated loudness 10 LU or more under a typical effect at default settings (ask `measure.ts` what
  the effects peak at), under 2.5 notes a second in the lead, and no bar heard twice running.
- The long-term spectrum falls with frequency (about 3 to 6 dB an octave above 500 Hz); the 2 to 5 kHz band holds
  under a fifth of the energy.
- Print the first sixteen bars of each cue as note names in `docs/sound/music.md` and read them as a musician
  would: does the phrase have a shape, does it end.

## Decisions for the owner (record each in `reports/backlog.md`, build your recommendation)

- D148: the palette and style (the small session band of 1967 against the brass band that was there).
- D149: how much music (the lead's D141 is "now and then"; if your cues want a different rest, say what and why).
- D150: yours to use (the default music level, perhaps, or whether the film's sound is laid again).

## Hand back

`reports/agents/maestro.md`: what changed, the interface (`music/player.ts`), the measured table for every cue,
the longest slice of computing and the memory, how to render the audition, what is left, and the decisions. Your
last message to the lead is a short summary and says first whether it is a hand-back or a question.
