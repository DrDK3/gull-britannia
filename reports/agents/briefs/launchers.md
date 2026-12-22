# Brief: the batteries wake as a gull goes by (agent launchers)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `reports/agents/volley.md` (the practice firings as built: read all of it, it is the ground you
stand on), `docs/1967/sam.md`, `src/gull/game/battery.ts` (the two sites as a plan: pieces, launchers, rails,
solids, crew), `src/gull/game/samPractice.ts` (the driver: the schedule, a practice's states, the round),
`src/gull/game/samPlay.ts` (what the radar sees, the warning, the cost), `src/render/battery/index.ts` (the
drawing; `buildPracticeLauncher`), `src/gull/view/samView.ts`, and `tests/gull/samPractice.test.ts` and
`battery.test.ts`. Then the tank's gun (`CLAUDE.md`: "The tank lays its gun on a gull it sees"; `tankPatrol.ts`
`stepGun`, `sweepClear`): it is the nearest thing in the game to what is asked here, and its rules are the model.

- Branch: `agent/launchers`. Preview port: 4305. Scratch: the path the lead gives you.
- Your ground: `src/gull/game/battery.ts`, `samPractice.ts`, `samPlay.ts`, `src/render/battery/`, `src/gull/view/samView.ts`,
  the batteries' lines in `src/gull/game/story/common.ts`, the mission's and the controller's calls to them
  (`mission.ts`, `src/gull/app/game.ts`: those calls only), their tests, `docs/1967/sam.md`.
- Not yours: the sound's recipes and engine (agents `foley` and `maestro` are remaking the audio at the same time:
  ask for a sound by a name that exists today — `sam_siren`, `sam_launch`, `sam_pass`, `tank_turret` for a
  traverse's whine — and list in your report every new sound you want, with what it is; add no recipe); the files'
  own play (agent `beats` is in Files 1, 3, 4 and 7 and the hazards' policies where a file meets one: do not change
  `SAM_POLICY` for a file without saying so in your report, and merge `main` when the lead says it has moved).
- Decision numbers: yours are D154 to D156.

## Why

The owner, 22 December 2026, in full: "I want SAM modules to come to life as the gull passes - with random test
firing".

The owner asked on 16 December for "random testing of SAM missiles against gulls", and it was built (O-74): a
schedule opens a practice every three to five minutes in free flight, the one practice launcher of the nearer site
comes round, and a round goes up at a gull the radar holds or at an echo. Between practices both batteries are dead
scenery: ten launchers trained on the sea, a guidance radar that never looks at anything. A player who flies past
one sees nothing happen, and that is what the owner flew past. What is wanted is a battery that notices: fly by and
it wakes, and now and then it lets one go.

## What good looks like

A gull comes up the river past Coronation Park. The search radar is turning, as it always is. As the gull comes
into the battery's sight the guidance radar's aerial swings round to it and nods to follow; a lamp on the control
cabin comes on; a klaxon barks twice; and every launcher in the ring comes off its rest, comes round to the gull
and lifts, each in its own time, and follows it across the sky, a beat behind. The gull flies on. Most times that is
all: the launchers follow it out of sight, hold a moment, and go back to rest one by one. Some times, at random,
it is a practice: the siren, the plate, Mother, and the practice launcher's round goes up exactly as the practice
firing does today, with every rule that has today (a warning first, a way out, the cost of an aircraft's strike,
never the end of a file). The player learns to look at a battery as they pass it, which is the point.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **A battery wakes and sleeps.** In the driver (`samPractice.ts`, or a file beside it of the same driver): a site
   is asleep, waking, awake or going back to rest. It wakes when its radar holds a flying gull (the same test a
   practice uses: `SamPlay.radarSees`, told to the driver each step as today) inside a waking range of your
   choosing (the park's battery is passed at 100 to 300 m by anyone going up the river; the hill's is met only by
   someone who goes to it), for half a second; it goes back to rest when it has not held the gull for some seconds.
   Awake, **every launcher of the site** is laid on the gull: traverse and lift at a launcher's own rates (those of
   the practice launcher today), each with a small seeded lag and its own start, none past its stops, and none
   swung where its rail or its round would meet anything drawn (the tank's rule, `sweepClear`: a launcher stands in
   a revetment with an opening, and trees, cabins and wire are near; work each launcher's free arc out on the real
   town in a test, and a launcher whose way round is fouled goes the other way or stays). The guidance radar's
   aerial follows the gull too (`snr75`, `snr125`: bearing and nod); the early-warning and search radars' heads
   turn always (the hill's does; give the park's `p15` the same). A lamp on the control cabin shows red while the
   site is awake (steady under reduced motion; otherwise it may turn, slowly: nothing strobes). On waking, once, a
   short klaxon (ask for `sam_siren` at a lower level and a quicker rate until `foley` gives you a sound of its own)
   and the traverse's whine while launchers move.
2. **As solid as it is drawn.** A laid launcher's missiles are where they are drawn, for the gull's collision as
   for the eye: today only the practice launcher's missiles are the driver's movers (`tilt` movers; `railShape`,
   `railAxis`), and the other launchers' are in the bake (`pieceSolids`). Make every launcher's missiles the
   driver's movers, by the same means, and take them out of `pieceSolids`: that changes the bake's `battery` list
   and no cell (do a trial bake as `dec14.md` says and put `bake:diff`'s table in your report; the lead bakes for
   `main`). The turning parts of every launcher are drawn apart from the site's static mesh as the practice
   launcher's are (`buildPracticeLauncher`: make it the builder for all of them), and the view lays each from the
   driver's pose. Count what it costs: draw calls and triangles at both sites on both presets before and after
   (`tools/budget.cjs`; the four capped views must stay under their caps, and two of them are within three per
   cent: `docs/perf/budget-after.md`). Instancing the turning parts of one site's launchers is the obvious saving.
   A gull can land on a launcher: one standing on a launcher or its round when the site wakes is carried round with
   it, as on any mover (the practice's 'fouled' rule holds for the practice launcher), and no launcher's sweep may
   pass through a gull on its feet in the revetment (wait for it, as the tank waits).
3. **Random test firing as the gull passes.** When a site wakes, a seeded draw (the driver's own `Rng`, by the
   file's seed) says whether this pass is a practice. In free flight make it often enough that a player who flies
   past the park three times has very likely seen a round go up (the lead's recommendation: about one waking in
   two, never two firings of one site within 75 s, and never before the rail is reloaded); in Files 1, 3 and 4 a
   practice by waking counts against the file's `most` (two), so the files' own balance is what it was; the files
   with no policy (2, 5, 6, 7, 8) have no firing: say for each whether the battery wakes there at all (a battery
   that only follows is harmless, and is life in the scene: the lead would have it wake in every file but 5, where
   nobody is at the radar before breakfast, and 6, after dark). A practice by waking then runs exactly as a
   scheduled one: the same states, the same warning never sooner than `TRACK_S` before the round, the same reasons
   to stand down said aloud, the same interlocks with the aircraft, the helicopters and the tank's gun, the same
   rule of the beak. The schedule's own practices stay (an echo over the water when no gull is by: the town still
   hears what the battery is), less often if the two together are too much: measure practices a ten minutes of
   free flight on twenty seeds, with a gull that loiters near the park and one that never goes near, and say the
   figures.
4. **What the player is told.** A battery that only follows must not cry wolf: no siren, no "get behind a roof",
   no rung. Give it its own small notice, once a file at most and in the game's voice (Mother, dry: that they
   follow everything and mostly only follow; the garrison's side of it on a form, if a form is funnier), through
   `Mission.say`, colour and not an order, never over a lesson. The plate's warning stays for a practice alone. The
   end sheet's remark and the medal for losing the radar (`g.sam`) keep their meaning; if being followed by every
   launcher of a site and getting away with it wants a form of its own, propose it (a `CASES` row in
   `medals.test.ts`) or leave it.
5. **The crew, if there is room.** `BATTERY_CREW` stands five men at the two sites. When a site wakes, the man
   with the glasses turns to the gull and points; the man with the clipboard writes. Only by the means the street's
   people already have (`townsfolk.ts`: natures and answers), only if it costs nothing in the tests of the people,
   and not at all if it does not come easily: say which.

## The rules of this ground

- Game logic is deterministic and DOM-free: the driver draws from its own seeded `Rng`, stepped at 60 Hz; the view
  draws from the driver's poses. The same on both presets. A sitting's seed is 0 under a web driver and in tests,
  as for the other hazards: a test that wants a waking or a firing forces it.
- A file with the lessons on screen is left alone, as the practices leave it alone today (`allowed`,
  `SAM_QUIET_S`): no waking's klaxon over a lesson. Following without sound is fine.
- Nothing a file's stranger or pilot does may change for the worse: `m1pilot`, `m3pilot` and `m4pilot` on their
  twenty seeds, `strangerFinishes1`, `strangerFinishes34`, `jetsFiles`, `firststarts1` and `firststarts2` pass, and
  you say how many of File 4's twenty starts now see the park's battery wake and how many are fired on (before:
  the volley report's figures).
- The jets' line and the helicopters' stations are not yours to move: a lifted launcher's round must stay under
  both (a missile's nose at full lift: say its height over datum at each site and what passes over it).
- Reduced motion: no flash, no strobing lamp, the smoke standing as now; launchers may still turn.
- Accessibility: anything the player must know is on a solid plate at 4.5:1 and said in words; a caption for a
  sound that carries information.
- Player-facing words: British English, dry, no exclamation marks from Section G (the garrison may shout), no key
  letters, a radio line under 140 characters. The satire is of procedure: the men at the battery are bored, fond
  of tea and rather pleased to have something to follow.
- History: the launchers, radars and rounds are as `docs/1967/sam.md` has them; add what you assume about a
  battery's stand-to to that file, marked as assumed. Fetch only from the hosts `dec14.md` lists, and nothing of
  the owner's or the project's goes to an outside service.

## How it is verified

- `tests/gull/samPractice.test.ts` and `battery.test.ts` grown: a site wakes for a held gull and not for one on
  its feet, behind a roof, under three degrees or beyond the range; every launcher's lay follows within its lag
  and its stops; every launcher's solids lie along `railAxis` for its lay, at rest and laid (the gull meets what
  is drawn); no launcher's sweep meets a thing drawn on the real town, at either site, through a whole turn of a
  gull round the site; back to rest after the gull has gone, with every solid where the bake had it; the draw for
  a firing by seed; never two firings within the gap; the file policies; twenty seeds of loitering.
- `npm run typecheck`, `npm run lint`, the tests you touched and every test of the real town that the bake's
  `battery` list reaches (`solids`, `battery`, `samPractice`, `jets`, `helicopters`, `tankGun`, `story`, `text`,
  `medals`), each to a log with its exit code read.
- Pictures you took yourself, on `?quality=high` and on the performance preset, at the park and on the hill: at
  rest; every launcher laid on a gull to the east and then to the north; the lamp; a practice by waking, the round
  leaving; back at rest. Look at the launchers' feet, the revetments' openings and the rails: nothing through
  anything.
- The budget's four views on both presets, before and after.

## Decisions for the owner (record each in `reports/backlog.md`, build your recommendation)

- D154: how often a pass is a firing, and the least time between (built: your figures).
- D155: in which files a battery wakes, and in which it may fire (built: as item 3).
- D156: yours to use (whether more than the practice launcher ever fires, perhaps: built, it does not).

## Hand back

`reports/agents/launchers.md`: what changed, the driver's interface for others (a site's state, a launcher's lay,
how a new hazard asks whether a battery is busy), the figures asked for above, the trial bake's table, the budget
before and after, the pictures, the sounds you want, what is left, and the decisions. Your last message to the lead
is a short summary and says first whether it is a hand-back or a question.
