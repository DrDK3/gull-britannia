# Brief: the water's edge (agent edge)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then this brief and what it names.

- Branch: `agent/edge`. Preview port: 4365. Scratch: the path the lead gives you.
- Decisions you take for the owner: D423 to D427. Build what you recommend and record each as open.
- You bake nothing and commit nothing under `public/geo/`. Nothing you make may change the bake: no bench moves,
  nothing fixed is added, and the lead's trial bake must change no cell and no list. If the only right fix for
  something would move a bench or add something solid to the fixed scenery, do not make it: describe it in your
  report.

## Why

The owner, 26 December 2026, in their own words:

> The steam ferries need crew

Agent `crew` gave every working vessel her people (O-115: `reports/agents/crew.md`, and CLAUDE.md's paragraph on
the crews: read both) and it is live. The owner will look at the ferries next, and what that sitting left is all at
the water's edge, where a stranger looks first: people of the street standing in the tide beside a slip, the Higher
Ferry's gates shut across her prows while cars and foot passengers go through them, and skippers whose heads
cannot be seen from where a gull flies. This sitting is those three, surest first.

## What to do, in this order (a commit for each; push after each)

1. **Nobody stands in the tide.** The cars that wait for a ferry stand above high water whatever the tide
   (`QUEUE_DRY_ODN`, 2.5 m, `src/render/period/street.ts`: three of five once stood under water). The people have
   no such rule. The lead's probe of the tests' real town (the street's standing people as `tests/gull/moverPlans.ts`
   plans them, their own `h`, leaving out anyone `floating`) found 18 of 1,109 standing where the tide reaches
   (`World.tideReaches`) with their feet under 2.5 m:
   - the queue at the Dittisham launch's far slip, five people at about (−1286, 3824), feet 1.54 to 2.43 m (the
     first sitting's `docs/screenshots/crew/dittisham_under_way.jpg` shows them over the water);
   - the Lower Ferry's queue at about (−300, 104), five people at 2.36 to 2.49 m, and three more beside it at
     (−297 to −301, 108), 2.36 to 2.49 m;
   - single people at (−248, 517) at 1.44 m, (−312, 80) at 1.83 m, (−566, 1388) at 2.14 m, (3, 37) at 2.31 m and
     (−281, 263) at 2.49 m.

   Inland ground that lies low but that the tide does not reach (the old Mill Pool's streets, at 1.2 to 1.6 m) is
   dry and is not this. Count again yourself first, on both presets, and add the walkers: how many metres of the
   300 walkers' routes lie where the tide reaches under the highest water any file or free flight plays at (find
   that level: it is the controller's, `src/gull/app/game.ts`, and each file's), and whether the first sitting's
   people "on the mud beside the Lower Ferry" (`docs/screenshots/crew/lower_at_slip.jpg`) are the street's, the crew's or a file's.
   Then the rule, in the people's plan (`src/render/population.ts`, `src/render/period/crowd.ts`): nobody of the
   street stands, sits or queues where the tide reaches under that level plus a margin, whatever the tide. It is
   applied **after the plan, on no stream**, as `keepBehindQuays` and `keepOffTracks` are: a queue on a slip moves
   up its own line to dry ground whole (or loses the people who cannot be dry: say which); a single person is moved
   to the nearest dry footing within a few metres or left out. Nobody else in the town moves, on either preset
   (CLAUDE.md's "Every place of the people's plans has its own random stream" and "The street's solid things must
   not depend on the preset": the people are solid movers and both presets have the same ones). A walker's route
   that dips under the level is a road's or a path's doing: count it, fix it only if it is a slip the walkers
   should not be sent down, and otherwise report it. Proof: a test on the real town, both presets, that finds
   nobody of the standing street where the tide reaches under the level; `tests/gull/townsfolk.test.ts`,
   `peopleTown.test.ts`, `people.test.ts`, `streams.test.ts`, `ferryQueues.test.ts`, `tankPatrol.test.ts`,
   `firststarts1.test.ts`, `m1pilot.test.ts` and `m5pilot.test.ts` still pass, each alone (File 1 plays beside the
   Lower Ferry and File 5 at the Higher Ferry: if a person File 1's flights depend on is one of these, say so and
   leave that one); and pictures at high water of each place, before and after.
2. **The Higher Ferry's gates run back with her ramp.** `src/render/afloat/floatingBridge1967.ts` draws a lattice
   gate shut across each prow at all times, and her cars always drove through them, as her foot passengers now do
   (`tests/gull/crew.test.ts` excepts the gates, where its comment begins "Her lattice gates are drawn shut"). The Lower Ferry's floats already have it right: the gate is
   shown only while the ramp is up (`src/render/afloat/lowerFerry1967.ts`, `src/render/traffic.ts`). Do the same for the
   Higher Ferry, better: the gate at the landing end runs back along its rails as the ramp comes down and across
   again before she leaves, the deckhand who has the ramp is at the gate as it moves (the crews' `poseOf`,
   `src/gull/game/crew.ts`: when a thing moves is the game's, how it is drawn is the view's), and under reduced
   motion it is simply open or shut. The test's exception goes. If the gate is in her measured shape
   (`src/gull/game/moverShapes.json`), run `tools/movers-shapes.ts` and say what changed. File 5 draws its own
   floating bridge and its own gate (`src/gull/view/m5props.ts`): look at both together and make the two agree, with
   File 5's pilot and stranger passing as they do today (`m5pilot.test.ts`, `strangerFinishes5.test.ts`).
3. **The skippers are seen.** From a gull's height the skippers' heads are hidden by the wheelhouses' window heads
   and side-light screens (the first sitting's own note). Take each vessel that has a man at a wheel (the paddle
   steamer, the Higher Ferry's control room, the Lower Ferry's two tugs, the passenger ferry, the Totnes boat, the
   Dittisham launch) from the chase camera at 6 m and at 15 m over her, from abeam on a quay and from ahead, on
   Balanced and on Smooth, and put right what hides him: glass that is glass (CLAUDE.md's rule of roughness: glass
   under 0.55), a window head at its real height, a man who stands where the wheel is. A wheelhouse is part of a
   vessel's measured shape: change no solid dimension unless you run `tools/movers-shapes.ts` and the tests that
   hold it (`tests/gull/moverShapes.test.ts`, `solids.test.ts`, `crew.test.ts`), and remember the paddle steamer
   is one ship in two files and a lying vessel in the rest (CLAUDE.md: a change to `buildSteamer` changes the
   bake's `scenery` list, which this sitting must not do: change her glass and her man, not her solids).

## Rules for every commit

- Game logic stays deterministic and DOM-free (`src/gull/game/`). The people of the street are the same on both
  presets, and no bench moves.
- No file's flight may change: every pilot and stranger passes as it does today.
- The crews' counts stay as `reports/agents/crew.md` has them unless you say why.
- The frame has little room (the `budget` and `gate` suites): measure both before part 2 and after part 3, and
  raise no cap.
- No real person, firm or brand. You add no words for the player.

## Verify and hand back

As `dec14.md`. For each part: the counts before and after; the tests you ran, each alone, with their counts and
exit codes; pictures on Balanced and Smooth in `docs/screenshots/edge/`, before and after from the same eye. The
`budget` and `gate` suites' figures before and after. What your last commit's CI run said. Then
`reports/agents/edge.md`: what changed, the interfaces others need, how it was verified, what is left, D423 to
D427, every `// handoff:`, any command that was refused, and a paragraph for CLAUDE.md at its foot (you do not edit
CLAUDE.md).
