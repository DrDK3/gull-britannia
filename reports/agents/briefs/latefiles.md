# Brief: Files 6, 7 and 8 played by someone who did not build them, and their waits mended (agent latefiles)

Read `CLAUDE.md` in full ("File 6 is lost when the last ferry leaves", "File 6 ends where its story ends", "File 7,
Elevenses, is a postscript", "File 8 is found, not issued", "The Old Battery is hollow, by a plan", "The radio has a
rule", "After the last order the sheet comes within 25 s", "When the job is done the screen says so" and "File 9's
shot waits for its spotter, and a warning is not a gag" bind every line you write), then
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds; its list of
the owner's requests is history), then `reports/agents/firstweek.md` and `reports/agents/encore.md` (all of both:
they are the model for this sitting, a file played before its design was read, fifteen faults found that pilots who
knew the design never met, and what a mend looked like), then `reports/agents/lastfiles.md`, `seventh.md`,
`passages.md` and `sitting5.md` (what each file was built to be, what was cut by playing it and what was left),
`docs/story/bible.md` (the Never list binds) and `docs/story/missions/m7.md`, and the code: `src/gull/game/m6.ts`,
`m6route.ts`, `m7.ts`, `m8.ts`, `passages.ts`, `coach.ts`, `src/gull/game/story/m6.ts`, `m7.ts`, `m8.ts`, and the
tests that fly them: `tests/gull/m6pilot.ts`, `m7pilot.ts`, `m8pilot.ts`, `stranger.ts`, `strangerFinishes6.test.ts`,
`strangerFinishes7a.test.ts`, `strangerFinishes7b.test.ts`, `strangerFinishes8.test.ts`, `tails.test.ts`,
`openings.test.ts`. Then this brief.

- Branch: `agent/latefiles`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D536 to D541. Build what you recommend and record each as open.
- The owner's words, 26 December: "I need your help to make sure that players stay engaged with the game - I want
  them to enjoy free flight mode, but I want them feeling engaged, challenged and rewarded by the game progression."
  And, of the whole game: "this game really needs to be a best-in-class experience". The guide's own test of every
  change: would a stranger notice it, enjoy it, and finish the level?

## Why you are here

File 9 has now been played twice by agents who did not build it. The first found fifteen faults that twenty seeds of
a scripted pilot had never met (a submarine that outran its pilot, a goal said too late, a prompt that changed
seven times in twenty seconds); the second found that the file's one great moment happened behind the player's
back on twenty flights of twenty. Files 6, 7 and 8 are the campaign's ending, its postscript and the file that is
found in the castle: the last things a player who stays will see, and the ones a player who has stayed that long
most deserves to enjoy. Each **can** be finished: the pilots and the literal stranger prove that on CI. Nobody has
asked of them what was asked of File 9.

What is already known, and yours to mend first (`reports/backlog.md`, D221): in File 6's first sitting the literal
stranger stands under one prompt for **201 s** while the boat comes down ("The light: a hit on its glass blinds
it…"), and for **140 s** beside Mrs Wimbush. Three minutes and more of a finale with nothing to do or decide. Nobody
has measured the like in Files 7 and 8, and nobody has played any of the three with a keyboard since the picture
changed under them (the evening's light, the haze, lamps that light the town, a cloud's shadow, smoke).

Three questions of each file, in this order:

1. **Is each act understood at once, never dull, and fair?** What the player is told, what is on the screen when
   they are told it, what they must do, how long it takes, how they lose, what losing costs, and what they see when
   they win.
2. **Is the file's best moment seen?** Each has one (File 6: the chain, the ring and the last ferry; File 7: the
   samovar; File 8: the gun moved and the file in the pot). Where is the player looking when it happens?
3. **What single change would do most for it?**

## Order of work

1. **Each file with a keyboard, before reading its design.** Build, serve, and play it through in the browser with
   real input (`tools/shoot.cjs`: read its header; one browser at a time; `W=640 H=360` to iterate; this machine has
   no graphics card and a frame is about a second, so play each act from its own start rather than the whole file
   each time). Write down, before you know the answers: what you thought you were to do, where you looked, what you
   tried first. Keep a picture of every prompt, plate and marker at the moment it mattered. File 6 is in the dark:
   say what could not be seen. Then once by the trackpad's controls and once under reduced motion.
2. **The numbers, by the pilot and the stranger on twenty seeds** (unit tests, no browser): for each act, seconds
   from start to end; the longest stretch with no new instruction, event or line (dead time), and what the player
   was told to do through it; how often each file is lost and to what; the reading waiting on the radio (the rule
   is 12 s); the seconds a prompt is hidden under another. A table by act, with the least, the middle and the most.
   These flights are long (`openings` is over six minutes here, `strangerFinishes9` over five): run each alone, and
   a new test file that takes more than a minute goes into the `HEAVY` table of `tools/unit-parts.cjs`.
3. **Can it be seen?** What each file needs the player to see, in pixels at 1280x720 and at 667x375, in the file's
   own light and weather, on Smooth, Balanced and Ultra: in File 6 the searchlight's pool and its glass, Mrs
   Wimbush, the Dorothy May on her buoy, the chain, the queue and Borovsky; in File 7 the lane down the cruiser's
   side, the punt, the ladder and the ventilator; in File 8 the gunports from outside, the passage and the magazine
   inside, the van on the castle road. Say whether anything a file needs was lost to the picture's sittings.
4. **Mend, in this order, a commit for each, each with a test**: (a) anything that stops a person finishing or
   leaves them not knowing what to do; (b) a goal said too late, too long, or over another line; (c) dead time,
   File 6's two waits first: shorten the wait, or put something in it that the player does or decides and that
   matters to the ending (never a cutscene, never the camera or the controls taken, never a second mechanism);
   (d) anything unfair or toothless; (e) the best moment unseen (File 9's remedy is in `encore.md`: the moment waits
   to be watched, within a limit, and a photograph serves whoever never looked); (f) the end sheet: that its
   remarks, score and photographs are about what this player did. Every pilot on twenty seeds and every stranger
   must still finish; `tails.test.ts`, `turns.test.ts`, `openings.test.ts`, `story.test.ts` and `text.test.ts` after
   any line is changed.
5. **A second sitting of File 7 or File 8: a plan, and nothing built.** Files 1, 2, 3 and 5 can be sat again when
   closed (`story/second.ts`, D174), and D221 names Files 7 and 8 as next. For each, one page: what would differ,
   what it would ask of a player who has already won it, why they would want to, what it would cost to build and
   to test. Recommend one, or neither.

## What holds

- **The game's rules**: everything that affects play is in `src/gull/game/`, deterministic, no DOM, no
  `Math.random`, no wall clock; a test for each change.
- **The stories as told.** File 6's ending is the thing two reviews called the best in the game: Borovsky's turn to
  the river, the ring, the last ferry, the lines said only if their objective was done, the file lost only at the
  ferry. Shorten a wait before it; do not rewrite it. File 7 is lost only at eleven and File 8 only to the van.
- **The writing**: British English, dry, Mother brisk and never explaining a joke, no exclamation marks from
  Section G, a radio line under 140 characters, no key letters (`{flap}` tokens), every line through
  `Mission.say`, `sayLine` or `sayTurn`. Nobody is hurt, nobody is in danger, nothing is taken from a film or a
  television programme, no real person, unit or ship.
- **Accessibility**: every act by the keyboard alone and by a trackpad; HUD text on a solid plate at 4.5:1 and
  16 px at 1080 lines; reduced motion honoured.
- **Decisions already taken** stand unless you find a reason in play to change one: then build what you
  recommend, record it as a new decision, and say which it replaces.
- **Not yours**: the picture. Other sittings are at work on it (the lead's launch text names them and their
  files). You change no shader, no light and nothing under `src/render/`; if a file needs something of the picture
  (a pool of light with no edge, a marker lost against the night), mend it in that file's own view
  (`src/gull/view/m6props.ts` and the like) or mark it `// handoff:` and list it.
- **You bake nothing.** File 6's perches and sight lines stand on baked roofs, towers and trees, File 7 on the
  cruiser's plan, File 8 on the battery's: if a mend needs a solid thing moved, say so and leave it.

## Verify and hand back

As `dec14.md` sets out: type check, lint, the tests your change reaches each alone with counts and exit codes
(`m6`, `m6end`, `m6pilot`, `strangerFinishes6`, `m7`, `m7craft`, `m7walkin`, `m7pilot`, `strangerFinishes7a`,
`strangerFinishes7b`, `m8`, `m8pilot`, `strangerFinishes8`, `tails`, `openings`, `turns`, `photographs`, `story`,
`text`, `playbill`), and what your last commit's CI run said of every job (the browser suites run there, not here).
Pictures with the interface on, since the interface is what you are judging.

`reports/agents/latefiles.md`: (1) each first play-through as you wrote it down, before the design was read;
(2) the table of acts by seed, before and after; (3) findings, ranked, G-1 on, each with what a player meets,
where, how often, and the picture or the figure that shows it; (4) what you mended, with the figure before and
after; (5) every player-facing line you added or changed, listed in full; (6) the two plans for a second sitting
and your recommendation; (7) what is left, ranked by what it would do for a player; (8) decisions for the owner,
D536 on, each built as recommended and open; (9) handoffs and anything that was refused; (10) a paragraph for
`CLAUDE.md`.

If time runs short, stop at a verified, pushed state and write the report: File 6's two waits mended and held by a
test are worth more than the table for File 8. Work through ordinary obstacles yourself; do not stop to ask
questions.
