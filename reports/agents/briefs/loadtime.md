# Brief: the wait before the title (agent loadtime)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then the backlog's rows P-1, P-3 and F-6 (`reports/backlog.md`), `docs/perf/budget-after.md`, and the
reports of the rounds whose models you will be holding back: `reports/agents/craft3.md` (it already makes the moored
decks "when first wanted": the model to follow), `reports/agents/things.md`, `reports/agents/faces.md`,
`reports/agents/coachwork.md`.

- Branch: `agent/loadtime`. Preview port: 4363. Scratch: the path the lead gives you.
- Your ground: the load (`src/gull/app/game.ts` from `performance.mark('gb:data')` to `'gb:title'`;
  `GullScene.warmUp`, `src/gull/view/gullScene.ts`; the `DartScene` constructor, `src/render/dart.ts`), the builders
  it calls only so far as to hold a model back until it is wanted, `tools/measure-load.cjs`, and the `gate` browser
  suite (`tests/e2e/`). Two other agents are at work: keep off `src/gull/game/` (play10) and off
  `src/render/roads.ts`, `src/render/green/`, `src/render/ground67/` and Kingswear's wall (ground10).
- Decision numbers: yours are D250 to D253.

## Why

The first thing a stranger meets is "Opening the file…". On 8 December the load to the title was nine to ten seconds
on this software renderer: about 4.6 s raising the town and 3.5 s compiling shaders (P-1). Ten rounds of models
later (the people near to, the fleet, the vehicles, three helicopters, three jets, the things in the beak, the
street's furniture) the lead measures, on the same kind of machine, three loads of `main` (6361772):

| Milestone (ms since navigation, median of 3) | |
| --- | --- |
| `data` | 2,357 |
| `scene` | 13,403 |
| `collision` | 13,748 |
| `shaders` and `title` | 21,773 |

So eleven seconds go on building the scene and eight on its shaders. The machine is shared and was busy, so read the
proportions, not the seconds; a player's laptop compiles shaders on a card in a fraction of that, but the eleven
seconds of JavaScript are theirs too, at whatever their processor makes of them. Nothing in the game is worth more
to a stranger than getting to the title in half the time.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **Find where it goes.** Mark the scene's steps (`performance.mark('gb:scene:<step>')` inside the `DartScene`
   constructor and what it calls: terrain, roads, the town's builder, landmarks, dressing, the street's plans and
   fleets, the afloat fleets, trees, water) and have `tools/measure-load.cjs` print them, with the number of
   geometries, vertices and shader programs that exist at the title (`renderer.info`). Run it three times back to
   back on a quiet browser (`pgrep -x 'chrome|headless_shell'` reads 0) and put the table in your report: the
   fifteen dearest steps, in milliseconds and as a share. Do this before changing anything, and keep the figures.
2. **Do not build before the title what the title does not show.** A near model (a vehicle's near form, the people's
   near shapes, a helicopter, a jet, a file's own props, the carriages' insides) is wanted when something comes
   near, or when a file opens, and not while the player is waiting. Hold each back behind the thing that asks for
   it (a function that makes it once, as `userData.deck` does for a moored boat), and make the ones play will
   certainly want in the idle time under the title and under the briefing, a few milliseconds a frame, never in
   play at more than the frame can spare. Say for each what makes it and when.
   - A file's first seconds must not stutter for it. Measure the longest frame in File 1's first 300 frames after
     the Ready gate, and in free flight's, before and after (`window.__gull.game` has the frame's time): it is not
     worse.
   - A frozen script still gets its models: the picture tools step the game with `game.frozen = true`
     (`tools/shoot.cjs`, the budget suite, the reviews' steps). Whatever queue you make must drain under a frozen
     game too, or give the tools one call that finishes it (`flushBuilds()`), and use it in `tools/budget.cjs` and
     `tools/shoot.cjs`. The budget suite's counts at its fixed views are the same before and after to the triangle:
     if one differs, something is late or missing, and the answer is not to move a cap.
3. **Shaders.** Count the programs compiled before the title and say what each is for. Compile before the title only
   what the title's own view draws; the rest under the title and at the briefing (`v.warmUp()` is already called
   there, `game.ts` about line 1117). Where two programs differ only by a define that could be a uniform, say so and
   merge them if it costs nothing in play. "A shader that does not compile fails silently": look at a picture after
   any shader edit; the browser suites fail on "program not valid".
4. **Work done twice.** Look for geometry merged and then merged again, sheets of lettering painted to a canvas at
   the load that could be painted when first seen, a model built for both of its distances when only the far one is
   wanted yet, and JSON parsed on the main thread while nothing else can run (the `data` step is 2.4 s: say what
   it is). Mend what the table of item 1 says is worth mending, largest first.
5. **A cap that does not flake (P-3).** The wall clock on CI runs from 7 to 21 s between runs of the same build, so
   it cannot be capped. Counts can: the geometries, vertices and programs made before the title, and the scene's
   steps as multiples of a fixed calibration loop run in the same page. Put the counts' caps in the `gate` suite,
   a tenth over what you leave them at, and print the calibrated times in its log without failing on them.

The aim: the title in six tenths of the time it takes now, measured back to back on this machine (say both sets of
three), with no picture changed.

## What binds you

- **Nothing may animate on the loading screen**, and **nothing may wait for the graphics card where a player
  waits** (`CLAUDE.md`): no progress bar that moves, no read-back.
- **The game does not change.** `src/gull/game/` is not yours; `src/gull/game/moverShapes.json` is the same
  (`npx tsx tools/movers-shapes.ts`); what the bake reads is the same and is there when it reads it
  (`captureHeights`, `gatherPosts`, `sceneryLists`, `gatherScenery` in `src/gull/view/heightCapture.ts`: the bake
  measures drawn models, so a model it measures is made for it whenever it asks). You bake nothing; say "the lead
  should run a trial bake" in your report and the lead will: it must change no cell and no list.
- **The tests' towns build as before** (`tests/fabric/realData.ts`, `tests/gull/realtown.ts`): a signature you
  change is chased through `tests/` by grep, because `tsc` does not read them.
- **No picture changes.** Take the budget suite's views and six of the tenth review's eyes
  (`docs/screenshots/review-10/`) before and after, on both presets, after `flushBuilds()`: say what differs, if
  anything, and why.
- No new dependency. A worker is allowed for a pure builder only if you show the gain and the same code still runs
  on the main thread when there is no worker; holding work back comes first.
- Vendored code (`src/render`, `src/sim`, `src/app`): the smallest change, marked `// Gull Britannia:`.
- Memory is not to grow: give the geometry's megabytes at the title and after a minute of free flight, before and
  after.
- One browser at a time, and expect to queue for it; a load is measured only on a quiet machine, so say what else
  was running when a figure looks odd.

## Hand back

As `dec14.md` says: `reports/agents/loadtime.md` (the table of item 1 before and after; what is held back, what
makes it and when; the longest frames; the programs; the caps and how they were chosen; what is left; and "For the
owner" with one plain question each), a row for this round in `reports/backlog.md` (the lead will number it; four
columns) with P-1 and P-3 brought up to date, your decisions D250 to D253, and CLAUDE.md notes for any rule the next
agent must know (above all: how a new near model is held back, and what a picture tool must call). Merge
`origin/main` before handing back, push, and hand back without waiting for CI.
