# Brief: File 9 and a player's first week, played by someone who did not build them (agent firstweek)

Read `CLAUDE.md` in full ("File 9 is one rule and one steered boat", "The radio has a rule", "A delivery lands" and
"The orders of the day are a table, and the day is a number the app hands in" bind every line you write), then `reports/agents/briefs/dec14.md` (the rules
of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is history), then
`reports/agents/periscope.md` and `reports/agents/orders.md` (all of both: what was designed, why, what was cut by
playing it, what is left), `docs/story/bible.md` (the Never list binds), `reports/agents/critic11.md` and `play10.md`
(how a review of play was set out here before), and the code: `src/gull/game/m9.ts`, `m9sub.ts`, `orders.ts`,
`ordersWatch.ts`, `src/gull/app/ordersDesk.ts`, `src/gull/ui/OrdersPaper.tsx`, `src/gull/view/m9props.ts`,
`m9effects.ts`, `keepsakes.ts`, and the tests that fly them: `tests/gull/m9pilot.ts`, `strangerFinishes9.test.ts`,
`ordersPilot.ts`, `stranger.ts`. Then this brief.

- Branch: `agent/firstweek`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D487 to D494. Build what you recommend and record each as open.
- The owner's words, 26 December: "I have an idea for a new level - please adapt as necessary to fit with the story,
  continuity and progression of the current game - my premise is that the gull has to locate a British periscope in
  Start Bay - it then needs to guide the submarine into the river to blow up a Russian boat - the gull then needs to
  guide it out of the river before Russian jets, boats and helicopters hunt it down. I need your help making this
  level playable and enjoyable." And: "I need your help to make sure that players stay engaged with the game - I
  want them to enjoy free flight mode, but I want them feeling engaged, challenged and rewarded by the game
  progression. I need to retain the player, which requires mechanisms such as daily challenges."

## Why you are here

Both were built in one evening by agents who then tested them with pilots: scripted players who know the design.
The pilots finish File 9 on twenty seeds and do every order, and the literal stranger finishes File 9
(`strangerFinishes9.test.ts`). That says each **can** be done. Nobody has yet asked whether a person who did not
build them **enjoys** doing them, understands each act the first time, is ever bored or lost, and wants to come back
tomorrow. Nobody has played File 9 with a keyboard. You are that person, and then you mend what you find.

Three questions, in this order:

1. **File 9: is each act understood at once, never dull, and fair?** For each of its acts (the search in the bay,
   in on the flood past three lights, the lighter and her watchman, the shot, out on the ebb hunted): what the
   player is told, what is on the screen when they are told it, what they must do, how long it takes, how they
   lose, what losing costs, and what they see when they win.
2. **The first week: does a player who comes back have a reason to, each day?** Day one to day seven of the orders
   of the day, the standing order, the grades, the pantry and the keepsakes: what is new each day, what is felt
   as a reward, what is a chore, and whether free flight is enjoyed for itself between orders.
3. **What single change would do most for each?**

## Order of work

1. **File 9 with a keyboard, before reading the design.** Build, serve, and play it through in the browser with
   real input (`tools/shoot.cjs`: read its header; one browser at a time; `W=640 H=360` to iterate; this machine
   has no graphics card and a frame is about a second, so a play-through is slow: play each act from its own
   "Try again" start rather than the whole file each time). Write down, before you know the answers: what you
   thought you were to do in each act, where you looked, what you tried first. Keep the pictures of every prompt,
   plate and marker at the moment it mattered. Then by the trackpad's controls, and once under reduced motion.
2. **The numbers, by the pilot and the stranger on twenty seeds** (`tests/gull/m9pilot.ts`, `stranger.ts`; unit
   tests, no browser): for each act, seconds from start to end; the longest stretch with no new instruction, event
   or line (dead time: she makes a few knots and the river is long); how often each is lost and to which light or
   hunter; the reading waiting on the radio (the rule is 12 s); how many seconds a light leaves to act in, at the
   worst. A table by act, with the least, the middle and the most.
3. **Can it be seen?** The periscope's feather from the height the player is told to go to, in pixels at 1280x720
   and at 667x375, at the file's own light and in the gale; the lamps' sweep on the water and the edge of each
   pool; the line for the shot; the forty dan buoys and which is hers; the hunters before they are a danger. On
   Smooth, Balanced and Ultra (the picture's first sitting changed the evening light, the haze and the lamps since
   File 9 was built: say whether anything the file needs the player to see was lost to it).
4. **Mend File 9, in this order, a commit for each, each with a test**: (a) anything that stops a person finishing
   or leaves them not knowing what to do; (b) an act's goal said too late, too long, or over another line;
   (c) dead time: shorten the leg, or put something in it that the player does or decides (never a cutscene, never
   a second mechanism: the file's one rule is "a gull on a post is only a gull on a post"); (d) a light or hunter
   that is unfair or toothless; (e) the end sheet: that its remarks, score and photographs are about what this
   player did. The pilot on twenty seeds and the stranger must still finish; `m9.test.ts`, `m9view.test.ts`,
   `turns.test.ts`, `openings.test.ts`, `story.test.ts` and `text.test.ts` after any line is changed.
5. **The first week, day by day.** `g.setDay(n)` in the page and `orders.ts`'s deal in tests: for days one to
   seven as a new player and for a player a month in, what the title and the desk show, what each order asks,
   where it sends the player, how long it takes by the pilot (`ordersPilot.ts`) and by your own hand for three of
   them, what is given, and how the player is told. Then judge: how many different kinds of thing a week asks
   for; whether an order takes the player somewhere worth seeing or back to the same quay; whether a reward is
   seen and kept (the stamp, the grade, a keepsake by the nest) or is a number; what a missed day costs (it must
   be kind: nobody is punished for having a life); whether the orders teach the files' own skills; what there is
   in free flight with every order done (the spotter's book, the medals, File 8's way in).
6. **Mend the first week** within the design that is there: the orders' report says its short orders are very
   short (a round under a minute), that no round was finished in the gale, and that the harbour's day by grade
   was not built. Longer or two-part orders where a minute is a chore and not a challenge; an order that cannot
   be done in its weather is not dealt in it; a week that repeats a kind too soon is dealt again; a reward that
   is not seen is shown. Add no currency, no shop, no timer that punishes, no notification, nothing that asks
   for an account or the network: progress is kept in the browser as it is now.
7. **Sound, by measurement.** Nobody here can hear. File 9's and the orders' sounds were set by figures: with
   `tools/measure-sound.cjs`, put each beside the game's comparable sound (her engine beside a ferry's, the shot
   beside the tank's gun, the stamp beside the medal's) and say which is out of line. Change a level only where
   the figures say so.

## What holds

- **The game's rules**: everything that affects play is in `src/gull/game/`, deterministic, no DOM, no
  `Math.random`, no wall clock (the day's number is given to the game, never read by it); a test for each change.
- **The writing**: British English, dry, Mother brisk and never explaining a joke, no exclamation marks from
  Section G, a radio line under 140 characters, no key letters (`{flap}` tokens), every line through
  `Mission.say`, `sayLine` or `sayTurn`. Nobody is hurt, nobody is in danger, nothing is taken from a film or a
  television programme, no real person, unit or ship.
- **Accessibility**: every act and every order by the keyboard alone and by a trackpad; HUD text on a solid plate
  at 4.5:1 and 16 px at 1080 lines; reduced motion honoured.
- **Decisions already taken** (D433 to D440 for File 9, D441 to D448 for the orders) stand unless you find a
  reason in play to change one: then build what you recommend, record it as a new decision, and say which it
  replaces.
- **Not yours**: the picture. Three sittings are at work on the river, the ground and the walls, and two more
  follow (the lead's launch text names them and their files). You change no shader, no light and nothing under
  `src/render/`; if the file needs something of the picture (a feather that cannot be seen, a lamp's pool with no
  edge), mend it in File 9's own view (`m9props.ts`, `m9effects.ts`) or mark it `// handoff:` and list it.
- **You bake nothing.** Nothing here is fixed scenery. If a mend needs a solid thing moved, say so and leave it.

## Verify and hand back

As `dec14.md` sets out: type check, lint, the tests your change reaches each alone with counts and exit codes
(`m9`, `m9pilot`, `m9view`, `strangerFinishes9`, `orders`, `ordersDesk`, `ordersPilot`, `keepsakes`, `openings`,
`turns`, `story`, `text`, `playbill`, `places`), the `orders`, `campaign`, `a11y` and `layout` browser suites, and
what your last commit's CI run said. Pictures with the interface on, since the interface is what you are judging.

`reports/agents/firstweek.md`: (1) your first play-through as you wrote it down, before the design was read;
(2) the table of acts by seed; (3) findings, ranked, F-1 on, each with what a player meets, where, how often, and
the picture or the figure that shows it; (4) what you mended, with the figure before and after; (5) the first
week's table, day by day; (6) what you mended there; (7) every player-facing line you added or changed, listed in
full; (8) what is left, ranked by what it would do for a player; (9) decisions for the owner, D487 on, each built
as recommended and open; (10) handoffs and anything that was refused; (11) a paragraph for `CLAUDE.md`.

If time runs short, stop at a verified, pushed state and write the report: File 9 understood and never dull is
worth more than the week's table. Work through ordinary obstacles yourself; do not stop to ask questions.
