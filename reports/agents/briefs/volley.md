# Brief: the batteries test-fire at gulls, and the hazards are met (agent volley)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `docs/1967/sam.md` and `reports/agents/battery.md` (what stands at the two batteries, what is
solid, what was guessed), then the three hazards the game already has, which are the pattern for this one:
`reports/agents/jets.md` with `src/gull/game/jets.ts` and `jetsPlay.ts`; `src/gull/game/helicopters.ts` and
`helicoptersPlay.ts`; the tank's gun in `src/gull/game/tankPatrol.ts` and `garrisonPlay.ts` (`GUN_POLICY`,
`gunnery`, `commanderSees`). Then the seventh review's findings X-4 and X-16 (`reports/agents/critic7.md`, and their
rows in `reports/backlog.md`) and `reports/agents/medals.md`.

- Branch: `agent/volley`. Preview port: 4285. Scratch: the path the lead gives you.
- Your ground: a new driver and its play in `src/gull/game/` (say `samPractice.ts`, `samPlay.ts`), the practice
  launcher's part of `src/gull/game/battery.ts` and `src/render/battery/`, its drawing in `src/gull/view/`, its sound
  in `src/gull/app/audio.ts`, the policies and timings of the three hazards that exist (`JET_POLICY`, `HELI_POLICY`,
  `GUN_POLICY` and the figures beside them), the hazard medals' figures in `src/gull/game/medals.ts` (X-16 only:
  change no other medal's rule), the wiring in `src/gull/game/mission.ts` and `src/gull/app/game.ts` (the smallest
  edits, marked), the tests of all of it, `docs/1967/sam.md`.
  Not yours: the batteries' layout and their models beyond the one practice launcher a site (agent `craft` has every
  vehicle and vessel; the transloaders' lorries may be among them), any road, path or ground (agent `ways`), the
  castle (agent `passages`), the College (queued for another agent).
- Decision numbers: yours are D118 and D119.

## The owner's words that govern

> "Please enable random testing of SAM missiles against gulls"
>
> "I also wanto add random Russian jets from the era flying down the river on a low pass - this introduces the risk
> of bird strikes. Keep the humour, but introduce it as a risk for the gulls."
>
> "Add the parish notice, and a strike should count as a rung"
>
> "I need to transform this project into a playable, extended, multi-level game ... this game really needs to be a
> best-in-class experience"

And the seventh review, in the lead's words: the hazards the owner asked for are almost never met and never bite. In
86 runs of Files 1, 3, 4 and free flight there were 0 strikes, 0 chalkings and 0 rungs; the tank laid its gun only in
free flight; a helicopter's plate came up on 2 of 11 free sorties (X-4). So the three hazard medals were won in none
of them (X-16).

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Item 1 must stand by itself.

1. **A practice round, fired at a gull, by chance.** Each battery test-fires now and then at a gull it can see: the
   S-125 troop on Coronation Park (by the river: the one a player will meet) and the S-75 site on the hill. Research
   first, a short section in `docs/1967/sam.md`: what a practice or telemetry round of each system was and how a
   firing went (the warning, the turn of the launcher, the boost, the guidance radar's part, what became of an inert
   round), from `en.wikipedia.org` (a site that refuses is not tried again), read for what each thing is, with no
   text or picture copied, and every figure you had to guess marked as a guess. Then build it as the game builds
   every moving thing:
   - **A driver** in `World.movers` (the worked example is in `reports/agents/movers.md`; `Jets` is the nearest:
     aircraft with no deck and no solids), deterministic on the file's seed, stepped by `Mission.step`, with a
     policy by file as the others have. Its states are the tank's gun's: sees, warns, lays, fires, stands down, and
     says why it stood down.
   - **Fair, and told.** The plate warns before anything flies (the tank's is 3.5 s at the least, the jets' 12 s);
     Mother says what it is once a file and what to do about it; the launcher is seen to come round and lift. The
     player has an answer they are told and can do with the keyboard alone and with a trackpad: choose it from what
     the real thing could not do and say why in the doc (a round that cannot turn with a gull; a radar that loses a
     bird under the rooftops or behind a roof; a minimum range). No answer may need a reflex: reduced motion and a
     slow machine get the same warning.
   - **It bites as the others bite.** A hit is a tumble, the beak emptied, the breath gone and one rung through
     `HEAT.strike`, which stops short of the ladder's top, so a round never ends a file; a near miss is a shove and
     a remark; a gull on its feet, afloat, aboard a vehicle or already tumbling is never touched; never in a file's
     lessons nor for a while after them; never while the jets', a helicopter's or the tank's warning is on the plate
     (the interlocks are `JetsPlay.allowed`, `HelicoptersPlay.allowed` and the gun's: add yours to each).
   - **What is drawn is what happens.** The round leaves a rail that is then seen empty. Today every missile on its
     rail is a solid of the bake's `battery` list; a rail that can be empty must not keep an unseen solid, so the
     practice launcher's round belongs to your driver (a mover's solid while it is on the rail), not to the bake:
     that changes the `battery` list in `collision.json`, so say so in your report and the lead bakes. Smoke, flame
     and the flash follow `GunneryView`'s rule: under reduced motion nothing flashes. Where the round goes when it
     misses, and how the rail is loaded again, are yours to make funny and plausible (the game's voice: forms,
     returns, a practice round that must be accounted for). It must never pass through anything drawn: fly it
     against the real town's grids in a test as the jets are flown.
   - **Heard.** All sound is synthesised (`src/gull/app/audio.ts`): the launch, the round passing, and whatever the
     warning is.
   - **Which files.** Free flight, and the files where a stranger is in the air in its reach: argue it from where
     each file plays, as `JET_POLICY`'s comment does. A file with a thing the player must carry past it should think
     before joining (the gun's rule).
2. **The hazards are met (X-4).** Measure first: fly the review's literal stranger (`tests/gull/stranger.ts`) and a
   plain tour of free flight on twenty seeds each and count, by file, how often each hazard's warning is on the
   plate, how often it bites, and how long the file had run. Then change the policies and timings so that a
   first-time player of Files 1, 3 and 4 and of ten minutes of free flight is warned by one hazard on most starts
   and by no more than one at a time, with never two bites inside a minute, and so that the files still finish: the
   strangers' tests (`strangerFinishes1.test.ts`, `strangerFinishes34.test.ts`, `firststarts1.test.ts`,
   `firststarts2.test.ts`, `jetsFiles.test.ts`, the pilots) are the judges, and none of their limits is loosened.
   Put the before and after figures in your report as a table.
3. **The forms (X-16).** A medal of the garrison for the practice round (a form with a number, in the cabinet's
   garrison tray, by the rules of `src/gull/game/medals.ts` and `reports/agents/medals.md`), and the three hazard
   medals that exist brought in reach by item 2. Change no other medal's rule.

## What it must not do

- No real unit, person, maker's mark or emblem. The satire is aimed at paperwork and authority, never at Russians as
  people: a battery commander with a form to fill in, a crew fond of tea.
- Nothing in `src/gull/game/` may touch the DOM, three.js, `Math.random` or the wall clock.
- No line of Mother's over 140 characters, no exclamation marks from Section G, no key letters in text (tokens).
- No new npm dependency.
- The plate's text sits on its solid plate at 4.5:1 and 16 px at 1080 lines; the `a11y` suites are the judges.
- The `budget` suite's caps hold (`docs/perf/budget-after.md`): a round in flight is a few hundred triangles.

## How it is verified

`npm run typecheck`, `npm run lint`, your own tests and every test named above, each alone when the machine is
loaded; `tests/gull/story.test.ts` and `tests/gull/text.test.ts` after any player-facing line; pictures you took
yourself on both presets of the launcher coming round, the round leaving, the empty rail and the plate (and say
what you saw in them); a trial bake's `bake:diff`, which should show the `battery` list and no cell. The lead bakes
for `main`.

## Hand back

`reports/agents/volley.md`: what changed, the interfaces others need (the driver, the policy, the interlocks, the
practice launcher in `battery.ts`), the figures of item 2 before and after, how each thing was verified with
numbers, what is left, and D118 and D119 written out for the owner with what you built as the default.
