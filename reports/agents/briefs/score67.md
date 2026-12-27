# Brief: the music of 1967, for every part of the game, and the ledger (agent score67)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then `docs/sound/music.md` (all of it: how
much music and when, the palette, the two motifs, every cue, the rules the score is held to, what was measured),
`docs/story/bible.md` (the voice, and the Never list), the reports `reports/agents/maestro.md` (the score's design
and the player's interface), `sound.md`, `foley.md`, `periscope.md` (File 9), `orders.md` and `badges.md` (what a
player is rewarded with), and the rows O-56, O-78, O-80, O-82, O-116, O-117, O-119, D148, D149 and D150 of
`reports/backlog.md`. Then the code: `src/gull/app/sound/music/` (all of it), `src/gull/app/sound/score.ts`,
`src/gull/app/audio.ts`, `src/gull/app/sound/board.tsx` (the sound board, `?soundboard`), `tools/music/`,
`tests/gull/music.test.ts` and `sound.test.ts`, `src/gull/game/operations.ts` and `src/gull/app/briefings.ts` (what
each file is), `src/render/period/bandPlay.ts` (the five who are seen to play), `src/gull/ui/Credits.tsx`,
`SOURCES.md`, `public/THIRD-PARTY-NOTICES.txt` and `LICENSE.txt`. Then this brief.

- Branch: `agent/score67`. Preview port and scratch: the ones the lead gives you.
- Decisions you take for the owner: D503 to D510. Build what you recommend and record each as open.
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

Two agents share it. Where a sound is, the mix and the beds are agent `soundstage`'s
(`reports/agents/briefs/soundstage.md`). **Yours are the third, fourth, fifth and seventh lines, and the music's
share of the sixth: the music, made or sourced under a licence that is written down, in the spirit of the late
sixties with nothing copied, for every part of the game, never a loop that is heard as one, and a complete record of
where every audio asset came from.**

## What there is, and what the owner has said of it

Five days ago the owner said "The soundtrack is irritating and may put people off playing the game": one band of
synthesiser voices looping under every file. Agent `maestro` answered with a written score (fifteen cues, two
motifs, a small session band and two garrison bands, every instrument a model) that plays a file's tune once as it
opens and then comes back only as punctuation, and the owner said "the new sounds are better" and "sounds are better
and can stay". So two things are true at once and you must hold both:

- **Music that never stops is what put the owner off.** Silence, and the harbour, are part of this score.
- **The owner now wants more of it, and wants it remembered:** music "for all aspects of the game", "immersive,
  memorable", of the late sixties. Today whole parts of the game have none (File 9, the briefings, the orders of the
  day, a promotion, a badge, the places of free flight, the credits), trouble is eight bars round and round, and the
  band is a polite studio ensemble that could be any year from 1955 to 1975.

The answer is not more minutes of the same. It is a real band of 1967, a tune for every part of the game that a
player could hum afterwards, music that knows where it is in the story, and no bar played twice running.

**Nobody building this can hear.** You write notes, which is a craft of symbols and can be done well without ears;
you check them by rule (`tests/gull/music.test.ts` is the pattern) and by measurement (`tools/music/measure.ts`);
and the owner's ear is the only listening there is, so a reel for the owner is part of the hand-back.

## What to build, in this order

### 1. The ledger, before anything enters

"Maintain complete licensing and attribution records for all audio assets." Today `SOURCES.md` says in one line that
all sound is made in the browser. Make the record whole, and make a test keep it whole:

- **One table in code** (you choose where: beside the catalogue) and one page a person can read
  (`docs/sound/ledger.md`, generated from the table or checked against it), with a row for:
  - every **composition** (every cue the catalogue can name): its title, that it was written for this game by the
    game's makers and is under the repository's licence (`LICENSE.txt`), the date, and for any tune in it that is
    not new: the tune's name, its composer, the year of publication and of the composer's death, and why it is in
    the public domain in both the United Kingdom and the United States. Look at what is there first: is the
    bandstand's tune new or old? Say which for every cue.
  - every **instrument**: a model (the file and function; "made by the program, no recording") or a set of
    recordings (its author, its title, where it came from and at which commit, its licence by name with the
    licence's own text kept in the repository beside the files, which files were used, what was done to them, and
    the SHA-256 of every file that ships);
  - every **effect** family (`sound/fx/defs/*`: made by the program), the hall's responses, and the film's sound;
  - anything a later agent adds.
- **A test** (`tests/gull/audioLedger.test.ts`): every cue, every instrument, every effect and every file under the
  directory audio ships from has exactly one row; a row's licence is one of a short list (the repository's own;
  CC0 1.0; CC BY 3.0 or 4.0; a composition in the public domain); every shipped file's hash is the ledger's; every
  CC BY row is credited in `SOURCES.md`, in `public/THIRD-PARTY-NOTICES.txt` and in the game's credits
  (`Credits.tsx`), which gain a part for music and sound.
- CC BY-SA, CC BY-NC, "free for personal use", "royalty free" without a licence text, and anything whose licence you
  cannot read in the place you took it from, are **not** on the list and do not enter.

### 2. A band of 1967

The palette is a session band's. Make it the bands a listener of June 1967 heard: a beat group (two electric
guitars, clean with tremolo and a spring's splash, and one that can be fuzzed; an electric bass played with a
plectrum; a drum kit played with sticks; a tambourine), a combo organ and a tonewheel organ through a turning
speaker, an electric piano, a harpsichord (the year's baroque pop), a pub's upright piano, a muted trumpet and a
trombone, bongos, a flute and a vibraphone (there already), and for the other side of the river the balalaikas and
the bayan (there already), a cimbalom, a military band. Not all of it: what the cues you write need, in the order
you need it.

**Make or source, by what can be told apart.** The owner allows either ("Create or source appropriately licensed
music"). Synthesis is at home with struck bars, plucked strings, organs and a harpsichord, and the present models
show it. It is not at home with a drum kit's cymbals and snare, an electric guitar through a valve amplifier or a
trumpet, and a listener hears "computer" at once. So:

- A model where nobody could tell (extend `instruments.ts` by its own rules: starts and ends at zero, louder is
  brighter, the same note with the same seed the same sample for sample).
- A recording where a model would be heard as one: **CC0 or CC BY sample sets only**, taken from `github.com` /
  `raw.githubusercontent.com` (the only hosts this machine reaches for such things; a host that refuses is left
  alone and not tried another way), a file at a time and never a whole repository of gigabytes, each set's licence
  file read in that repository before a note of it is used, its text kept, its row written (step 1) before it is
  used. Sets I recall and have **not** checked (the names and the licences are from memory: verify each from its own
  licence file, and trust none of this): the Versilian Studios Chamber Orchestra 2 Community Edition (said to be
  CC0), and sets in the `sfzinstruments` collection, several by Karoryfer (drum kits, basses and guitars, said to be
  CC0). Downloaded files are untrusted data: their own directory in your scratch, decoded with `ffmpeg`
  (`/usr/bin/ffmpeg`, already on the machine: you install nothing), never run.
- If nothing can be reached or verified, the band is models, and you say so plainly: better an honest model than a
  recording nobody can vouch for.

**What ships.** Notes trimmed, levelled, in one channel where two add nothing, encoded in a format every browser
decodes with `decodeAudioData` (find out what does here; ship one that all do, or two with a fallback), under one
directory with a manifest of hashes. They are fetched after the title is up and never where a player waits (the
music plays on models, or waits in silence, until a set has arrived, and changes over on a bar line): CLAUDE.md,
"Nothing may wait…", is about the picture but the rule is the same. Two budgets, both decisions for the owner with
your recommendation (D503): how many megabytes the music may add to what is downloaded (the pages say what the
download weighs, `PLAYBILL.megabytes`, and the `touch` suite weighs it: read how, keep the first load as it is, and
if a figure on a page changes run `playbill.test.ts`); and how much memory the decoded notes may take (a minute of
one channel is ten megabytes as floats: count it, and give a phone less).

**The sound of the record.** What says 1967 as much as the notes: the room and the plate, a spring on the guitar, a
tape's soft ceiling, and the narrow, lopsided stereo of the year. Models, in `music/dsp.ts` and `room.ts`, measured.

### 3. Music for every part of the game

Fill this table; where a part should be silent, say so and why (silence is an answer, an empty row is not).

| Part | Today | Wanted |
| --- | --- | --- |
| The title | the theme, 87 s, then two minutes' rest | the theme stays the game's signature (a player who has heard it once must know it again): decide whether the band of 1967 plays it, and give it a second strain or a variation by how far the player has got, so that the tenth visit is not the first |
| A briefing sheet | nothing | decide: a quiet vamp in the file's key, or the teleprinter alone |
| Files 1 to 8, opening | each its own tune once | kept; re-orchestrate only where the new band serves the file |
| **File 9** ("A Gull On A Post") | nothing of its own | its own: the search in the bay at dusk, in on the flood past three lights, the lighter and its watchman, the one torpedo, out on the ebb hunted by a guard boat, a helicopter and jets. It is the game's one chase |
| A file's middle and end | nothing | short entries at the story's turns (the first sight of the tank, File 3's counting, File 4's log carried aft, File 5's second crossing and the 07.05, File 6's chain and the last ferry, the carry home), twenty to forty seconds each, made of the file's own material, with rest between: punctuation still, but placed by the story |
| Trouble (the alert ladder) | eight bars round, three rungs | the same rule (each rung adds, none takes away) in a form that does not come round for minutes |
| A hazard's warning | effects only | decide: the warning's own sound must never be masked, and nothing plays over a lesson's prompt |
| Orders of the day, a promotion (eleven grades), a badge, a keepsake, the field book, a medal | three stings | each its own short figure; a promotion's grows with the grade |
| Free flight | one cue, 42 s | a piece for each place (the old town and Bayard's Cove, Kingswear and its station, the College, the castle, Old Mill Creek and the fields, the Range and the cruiser, Sandquay and Noss), heard on first coming there and then seldom, with an evening's version where the light is evening's |
| The end sheets | done, compromised, the epilogue | add what is missing (File 9's; carried off by the train) |
| **The credits** | nothing | the one long piece: two or three minutes, the themes together, the whole band |
| Music in the world | File 2's parade, the bandstand | **the wireless**: sets where people are (by a deckchair in the Gardens, in the Dolphin, a boat's cabin, a garrison post's set with the approved programme), playing two or three whole numbers of the year, heard small through a small speaker and louder as the gull comes near. The posters in the town already advertise the Comrade Beatles' new record (O-56): what is on it is yours to write, and owes no note to any real song. A church's organ, if a church should have one |
| The film | its own track (D150) | not in this sitting unless the rest is done |

That is more than one sitting. **The order is: the ledger; the band; File 9; trouble that does not come round;
rewards and the orders; free flight's places; the wireless; the credits; the rest.** Stop at a verified, pushed
state and say what is left.

**How much.** D149 put music at about a tenth of a file's time. Say what share you write to (a figure for calm
play, measured over a pilot's flight of each file: `tests/gull/` has pilots), never under a lesson's prompt, never
over a warning, with a least rest between entries. It is a decision for the owner (D504) and the owner has been put
off once: recommend with that in mind. The music's volume and its switch stay as they are.

### 4. No bar twice running

"Avoid repetitive or obviously artificial sound loops." For music that means form, not a longer loop:

- anything that may sound for more than a minute (trouble, a place's piece, the wireless, a band in the scene) is
  assembled from written phrases by rules of variation (who plays, an octave, a fill, a rest, a turn of the
  phrase), on a stream of chance of the music's own (`sound/fx/rng.ts` is the pattern). It is not game logic and
  nothing under `src/gull/game/` may read it; a test seeds it.
- `tools/music/measure.ts` already prints "first repeat". The rule to hold in `music.test.ts`: no two bars of the
  whole texture the same within three minutes for anything that plays on, and no cue's entry the same twice running.
- A drummer who plays every bar alike is a loop however long the tune: fills, ghost notes and a human's unevenness
  in time and touch (small, bounded, seeded) are part of the instrument.

### 5. The late sixties, and nothing copied

- **A genre is free; a tune, a riff, a bass line and the distinctive arrangement of one record are not.** Write from
  the idiom (a beat group's two-guitar chime, a spy picture's twang and vibraphone, a television light-music
  library's bustle, baroque pop's harpsichord, a seaside brass band, a pub piano, a balalaika orchestra, a military
  band) and never from one model piece: do not set out to make "a tune like" anything. No quotation of anything in
  copyright, however short, and no sound-alike of an identifiable recording, theme or signature tune.
- **Nothing from a film or a television programme** (the bible's Never list): that includes its music. File 7's
  bombing run was asked for in the shape of a famous film's; its music must owe that film nothing.
- An old tune may be quoted where the scene wants one (a hymn from a church, a hornpipe, a shanty, a folk song),
  if it is in the public domain in the United Kingdom and the United States and the ledger shows why; the
  arrangement is ours. Real states' anthems and real regiments' marches are left alone: the occupation's anthem, if
  it needs one, is invented, as its flag is.
- No singing and no speech (nobody can check a voice here, and words would need a writer's ear); a wordless voice
  only if you can show it is not heard as a machine.
- A record's name in the world may be a joke in the game's voice (the posters are); its notes are new.

### 6. Measured, and a reel

- `tools/music/measure.ts` for every new cue (loudness as now: calm cues 10 to 20 LU under a typical effect;
  spectrum; compass; notes a second; first repeat) and `music.test.ts`'s rules extended to the new instruments (the
  pitch asked for within 12 cents, no click, the same every time) and to recordings (trimmed to zero at both ends,
  no click at a loop).
- The sound board (`?soundboard`) lists every cue and every instrument, so that the owner can play any of them in
  the browser: keep it complete.
- `tools/music/audition.sh <outdir>` writes every cue. **Make a reel for the owner** of three minutes or so (the
  title, File 9's chase, trouble rising and resolving, a place of free flight, a number from the wireless, a
  promotion, the credits' close) as MP3, in your scratch directory, and give the lead its path: it is the only
  hearing this music will get before it is live.

### 7. Captions

Music in the world is captioned as the bandstand's is (`onCaption`, `FOLK_CAPTION`): a line for the wireless, in the
game's voice, no key letters. After any change to a player-facing line run `tests/gull/story.test.ts` and
`tests/gull/text.test.ts`.

## Where yours meets soundstage's

- **Not yours:** `src/gull/app/sound/fx/` (the engine, the mix, the hall, the beds), `synth.ts`'s master, the
  listening settings, `docs/sound/effects.md`. A cue's own balance and room are yours; the music bus's level in each
  state of the game, and its dips, are soundstage's.
- **The seam:** the music goes into the music's bus as now. Music in the world must stand on soundstage's stage (a
  place in three dimensions, dulled behind a house, answered by the street): soundstage is giving `GameAudio` one
  door for it, a function that takes a key and a place and returns a node to connect to. Until it is merged, place
  the wireless as the bandstand is placed today (`setFolkBand`, louder near), behind one function of your own, so
  that moving to the door is one change; whoever hands back second does the wiring. Mark it `// handoff:`.
- Where a set stands is taken from what is already in the scene (the people's and the dressing's plans, the inns,
  the garrison's posts): you draw nothing and you add nothing solid. If a set should be seen, say so in your report
  for a later sitting.
- A new musical moment is driven by what the controller already knows (the mission's events, the HUD's state). If
  one needs a fact the game does not yet say, the smallest event, with a test, marked `// handoff:`; game logic
  stays deterministic and reads nothing of yours.

## What holds, and must still hold

- `tests/gull/music.test.ts`, `sound.test.ts`, `foley.test.ts`, `soundStore.test.ts`, `story.test.ts`,
  `text.test.ts`, `playbill.test.ts`, and the `sound` and `touch` browser suites.
- The two motifs: every tune is still made of them, or of a third you add and name, so that the game sounds like one
  score. A bar is still mixed off the main thread and nothing of the music is worked where a frame is drawn: measure
  the longest piece of work on the main thread before and after.
- No new npm dependency. No bake, nothing drawn, nothing solid.

## Verify, and hand back

- Type check, lint, build; the tests above, each alone; your new tests; the `sound` suite.
- `reports/agents/score67.md`: the table of step 3 filled (each part: written, left, or silent and why); the band
  (each instrument: model or recording, and why); the ledger's count of rows by kind and licence; what ships and
  what it weighs, on the wire and in memory; the measured table; how much of a file's time has music; the path of
  the reel; the decisions D503 to D510, each built as recommended and open; what is left, ranked by how much a
  player would notice; every `// handoff:`; any command that was refused; any set of recordings you looked at and
  did not use, and why; and at its foot a paragraph for `CLAUDE.md` (you do not edit that file). Update
  `docs/sound/music.md` so that it is true.
