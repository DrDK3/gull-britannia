# Brief: File 9's great moment seen by every player, and what the first play-through left (agent encore)

Read `CLAUDE.md` in full ("File 9 is one rule and one steered boat", "The radio has a rule", "A delivery lands",
"The Air Regiment's jets fly the river's line" and "After the lessons the plates arrive one at a time" bind every
line you write), then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds; its list of the owner's requests is history), then `reports/agents/firstweek.md` (all of it: you
take up its section 8, "What is left", and its findings F-14 and F-15), `reports/agents/periscope.md` (the design
and what was cut by playing it), `docs/story/bible.md` (the Never list binds), and the code: `src/gull/game/m9.ts`,
`m9sub.ts`, `jetsPlay.ts`, `helicoptersPlay.ts`, `coach.ts` (`Coach.jetsOn`), `src/gull/app/messages.ts`,
`arrival.ts`, `src/gull/view/m9props.ts`, `m9effects.ts`, `src/gull/app/game.ts` (the end sheets' photographs:
`END_PRINT_MIN_FPS`), and the tests that fly them: `tests/gull/m9pilot.ts`, `strangerFinishes9.test.ts`,
`stranger.ts`, `jetsFiles.test.ts`, `openings.test.ts`, `photographs.test.ts`. Then this brief.

- Branch: `agent/encore`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D525 to D529. Build what you recommend and record each as open.
- The owner's words, 26 December 2026: "my premise is that the gull has to locate a British periscope in Start
  Bay - it then needs to guide the submarine into the river to blow up a Russian boat - the gull then needs to
  guide it out of the river before Russian jets, boats and helicopters hunt it down. I need your help making this
  level playable and enjoyable."

## Why you are here

File 9 was built, then played through by an agent who had not built it (`firstweek`), who mended thirteen of the
fifteen things it found. Two it left, and they are the two that touch the level's best minutes:

- **F-14: the lighter can go up behind the player.** The whole level leads to one moment, the shot. A player who
  has flown on, or is simply looking the other way, is told by the prompt and the marker and sees nothing. The
  premise in the owner's words is "to blow up a Russian boat": every player must see it.
- **F-15: the jets' warning holds the coach's prompts for up to 43 s on the way out.** That is the rule of every
  file (`Coach.jetsOn`), and on File 9's last act, hunted down the river, it is the worst time to be told nothing.

And four smaller things nobody has yet looked at (its section 8, items 2, 3, 6, and the lead's own list).

## Order of work

1. **The shot is seen (F-14).** Measure first, on the pilot's and the stranger's twenty seeds each: at the instant
   the lighter goes up, is she inside the player's view (in the camera's frustum, nearer than the haze takes her,
   nothing solid between: `World.raycast`), and for how many of the next four seconds? Then make it so that she is,
   for every player, by the gentlest means that does it. In the order to try them: (a) **the shot waits for its
   spotter**: the submarine fires when the gull is where the story puts her, watching (on a perch or in the air
   with the lighter in view), up to a limit after which it fires anyway; the prompt says where to look; this fits
   the file's one rule and the gull's part in it. (b) **A print**: if she still goes up unseen, the moment is shown
   as a photograph on the game's own print plate (`PRINT_S`), taken by the rule of the end sheets' photographs
   (never where a player waits for the graphics card: read "Nothing may wait for the graphics card"), with one
   line. (c) Light and sound that reach a player who is looking away: the glow on the water and on the houses, and
   the report's direction on the sound's stage. Never take the camera or the controls from the player for more
   than a breath, never a cutscene, and under reduced motion nothing flashes. Nobody is aboard the lighter and
   nobody is hurt (the bible's Never list; say how the picture shows it). Hold it with a test on twenty seeds for
   the pilot and the stranger: seen, or printed, in every one. Every line through `Mission.say`, `sayLine` or
   `sayTurn`.
2. **Told what to do while the jets are about (F-15).** Find the rule that keeps the warning read and still lets
   the one thing to do through: for example the warning holds the prompt for its first seconds only, or the
   prompt for an order under a clock is never held. It is the rule of every file with jets (free flight and Files
   1, 3, 4 and 9) and of the helicopters' warning beside it, so prove it on all of them: `jetsFiles.test.ts`, the
   coach's tests, and `openings.test.ts` (the reading waiting stays under 12 s). Say the longest time any file's
   prompt is now held, before and after, by seed.
3. **File 9 looked at where nobody has looked.** With the interface on: on Ultra, at 1280x720, 960x540 and
   667x375, by keyboard and by the trackpad's controls, under reduced motion, in its own weather and in one other;
   and "Try again" after a real loss, in the browser, from each act's own start. Mend what you find in the file's
   own view and plates (a plate over a plate, a marker lost in the dusk, a lamp's pool with no edge). Pictures of
   each act at the moment its prompt matters.
4. **A cap for the file's dearest frame.** `m9_lighter` has no cap in the `budget` suite. Read
   `docs/perf/budget-after.md`, add the view to `tools/budget/views.cjs` if it is not there, measure it on both
   presets, and cap it by the rule that file sets out (never by raising another cap).
5. **The empty plate.** After the orders of the day are done, free flight shows an empty "FREE FLIGHT: BREEZE"
   plate above the survey's (`firstweek.md`, section 8, item 6). Say what it should hold then, or take it away.
6. **If there is time: the drop's ring at noon.** Nobody has a picture of File 2's drop ring and its label at noon
   (the light's sitting caught it only at night). One picture with the interface on, and a mend if it cannot be
   read.

## What holds

- **The game's rules**: everything that affects play is in `src/gull/game/`, deterministic, no DOM, no
  `Math.random`, no wall clock; a test for each change. The pilot on twenty seeds and the literal stranger must
  still finish File 9 (`m9pilot`, `strangerFinishes9`), and File 9 must not grow longer for the stranger by more
  than the wait for the shot.
- **The writing**: British English, dry, Mother brisk and never explaining a joke, no exclamation marks from
  Section G, a radio line under 140 characters, no key letters (`{flap}` tokens). Nothing taken from a film or a
  television programme; no real person, unit or ship.
- **Accessibility**: every act by the keyboard alone and by a trackpad; HUD text on a solid plate at 4.5:1 and
  16 px at 1080 lines; reduced motion honoured.
- **Decisions already taken** (D433 to D440, D487 to D494) stand unless play gives you a reason: then build what
  you recommend, record it as a new decision, and say which it replaces.
- **Not yours**: the picture. Sittings are at work on the woods, the people and the small things (the lead's
  launch text names them). You change no shader of the town and nothing under `src/render/`; what File 9 needs is
  mended in its own view (`m9props.ts`, `m9effects.ts`) or marked `// handoff:` and listed.
- **You bake nothing.** Nothing here is fixed scenery.

## Verify and hand back

As `dec14.md` sets out: type check, lint, the tests your change reaches each alone with counts and exit codes
(`m9`, `m9pilot`, `m9view`, `strangerFinishes9`, `jets`, `jetsFiles`, `helicopters`, `openings`, `turns`,
`photographs`, `story`, `text`, `playbill`, and the coach's), the `campaign`, `budget`, `a11y` and `layout`
browser suites, and what your last commit's CI run said. Pictures with the interface on.

`reports/agents/encore.md`: (1) the shot, measured before and after by seed, and what a player now sees, with
pictures; (2) the prompts under the jets, before and after, by file; (3) what was found looking at File 9 where
nobody had, and what was mended; (4) the cap; (5) the plate; (6) every player-facing line added or changed, in
full; (7) what is left, ranked by what it would do for a player; (8) decisions for the owner, D525 on, each built
as recommended and open; (9) handoffs and anything that was refused; (10) a paragraph for `CLAUDE.md`.

If time runs short, stop at a verified, pushed state and write the report: the shot seen by every player is worth
more than everything after it. Work through ordinary obstacles yourself; do not stop to ask questions.
