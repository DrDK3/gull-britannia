# Brief: the castle's passages, a file that is found by flying there (agent passages)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then `docs/1967/castle.md` (what stands at the castle and what was guessed), then
`reports/agents/homeward.md` and `reports/agents/middles.md` (how a file's beats, prompts, gates and tests are made
here: copy the shape), then the three places the game already has an inside: S-197's hull in File 4
(`src/gull/game/m4.ts`: a thing inside is reached only from inside; `findGrabbable`, `nearestItem`), Kingswear's
train shed (`trainShedSolids`, `src/render/railway.ts`: air under a roof, solids tagged `roof`, the drawn mesh in the
bake's `SKIP`) and the railway carriage (`src/gull/game/carriage.ts`, `keepCarRoom`, `World.addRoom`, `Room.open`:
still air, `{flap}` a hop, the chase camera kept inside the walls).

- Branch: `agent/passages`. Preview port: 4283. Scratch: the path the lead gives you.
- Your ground: `src/render/landmarks67/castle.ts` and a new file beside it for the passages; a new file of the game
  (`src/gull/game/m8.ts`, with a watch and a story file of its own after File 7's pattern), its props and their
  drawing in `src/gull/view/`; free flight's part in finding it (`src/gull/game/free.ts`); the operations' list, the
  briefing, the cabinet's row and the medal for it; the tests of all of them; `docs/1967/castle-passages.md`.
  St Petrox, its yard and the paths to the castle were put right by agent `castleway` on 16 December and are not
  yours. Agent `ways` has every road and path and the houses in the hills; agent `craft` has every boat and vehicle.
- Decision numbers: yours are D121 to D124.

## The owner's words that govern

> "Please create a discoverable mission related to Dartmouth Castle passages: Built for coastal defense on the River
> Dart, the fortress incorporates underground passages and gun towers designed to support artillery defense.."
>
> "I need to transform this project into a playable, extended, multi-level game ... this game really needs to be a
> best-in-class experience"
>
> "it is critical that this is identified as 1967 Dartmouth"

"Discoverable" is the word that matters: the player is not told the file exists. They find a way in at the castle
while flying about, go in because it is there, and the file opens round them.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built. Item 1 must stand by itself: a
place worth finding even if no file followed.

1. **The passages, as a place.** Research first, and write `docs/1967/castle-passages.md`: what passages, casemates,
   magazines, guardrooms and basements the castle and the Old Battery of 1861 really have (the battery's three
   casemates to the sea, the rooms and the passage behind them, the magazine and how it was lit, the stairs to the
   guns on top; the gun tower's basement with its seven gunports), from the sources the proxy allows
   (`en.wikipedia.org`, `britishlistedbuildings.co.uk`; a site that refuses is not tried again), read for what each
   thing is, with no text, plan or picture copied, and every dimension you had to guess marked as a guess. Then
   build it so that a gull can go in: mouths that read as ways in from the air and from the water (a casemate's
   embrasure is 2.5 by 2.0 m: a gull flies in through a gunport), rooms and a passage a gull can walk and hop
   through, with the same solid shapes as are drawn, lit so that the way on can always be seen, and a way out that
   is never lost. One height a cell cannot hold a roof with air under it: use the shed's mechanism or rooms, not the
   grids. Nothing of it is drawn from far off: File 6's opening is close under the `budget` suite's caps
   (`docs/perf/budget-after.md`), and the landmarks are capped at 48,500 triangles
   (`tests/gull/landmarks67.test.ts`: 47,650 now) and the old town's at 43,000 (`oldtown.test.ts`).
2. **Finding it.** In free flight, the first time the gull goes in at a mouth, Mother has a line for it and the file
   is found: it is in the cabinet from then on (kept with the player's progress), and it can be opened there and
   then with one action, named by its token. Before it is found the cabinet does not list it (or lists a file
   without a name: say which you chose and why, as a decision). A medal for the find, by the rules of
   `src/gull/game/medals.ts`; change no other medal's rule. A stranger who never flies to the castle loses nothing.
3. **The file.** File 8, in the passages and on the battery over them: one thing to scout, one window the player
   opens by doing something with what the place is (the files' pattern: File 3's call, File 4's drop on the log), one
   thing carried or done, a way out, and an ending with a turn said through `Mission.sayTurn`. A premise in the
   game's own voice, about paperwork and artillery, with a character worth meeting; a title that is a play on words
   (the lead's suggestion, yours to better: "Passage of Arms"). Section G is dry and never explains a joke; the
   garrison is human, a bit bored, fond of tea; no real person, no third party's character, nothing aimed at Russians
   as people. It can be lost only in ways the player was told of. Keyboard alone and trackpad alone finish it; no
   precise flying indoors; reduced motion honoured; every prompt on its plate at 4.5:1 however dark the room.

## Tests that close it

- The place: a test that walks a gull in at every mouth, through every room and out again on the real town, with
  the solid shapes compared with the plan they are drawn from; a camera test inside (the chase camera never outside
  a wall, never in one); `tests/gull/solids.test.ts`, `photographs.test.ts`.
- The find: free flight on twenty seeds flown to a mouth by the player's inputs alone (`tests/gull/pilot.ts`), the
  line said once, the file in the cabinet after.
- The file: the competent pilot on twenty seeds and the literal stranger (`tests/gull/stranger.ts`) on twenty,
  finishing 20 of 20; the reading waiting under 12 s (`tests/gull/openings.test.ts`); no stretch over 30 s without a
  prompt while there is something to do; `story.test.ts`, `text.test.ts`, `turns.test.ts`, the a11y suites' pattern
  for a new sheet.
- File 6 untouched: `m6.test.ts`, `m6pilot.test.ts`, `m6end.test.ts`, `camera.test.ts`. Its perch is on the Old
  Battery's top at (540.03, −689.63, h 21.45), free flight's survey station is beside it, and its guards' sight
  lines cross the battery: the top stays solid where it is, and nothing new stands within 6 m of the perch's point.

## The rules of this ground

- The lead bakes. Make trial bakes to test with (`npm run build`, `npm run bake:collision`, `npm run bake:diff`,
  build), and do not commit a bake: say in your report exactly what needs one (cells, lists).
- The castle is inside the fine grid 'castle'. What you hollow must not leave the grids holding a block where you
  drew air, nor air where you drew stone: say how you made the two agree.
- Nothing solid changes outside the castle's own ground.
- New thin uprights are posts; a new moving thing is a mover's driver; a file's own guard is not a mover.
- Every line said goes through `Mission.say`, `sayLine` or `sayTurn`. No key letters in text: tokens.
- A print for the end sheet must look at something (`tests/gull/photographs.test.ts`).
- Take your own pictures on both presets from a gull's height and from inside, and look at them before you say a
  thing is done: a shader that does not compile draws nothing and says so only in the console.

## Hand back

`reports/agents/passages.md`: what was built and what was not, the interfaces, the figures (the stranger's and the
pilot's times, the triangles and draw calls added at the castle on both presets, the frame's cost inside), what
needs a bake, every guess in the research, and the decisions (D121 to D124) with your recommendation for each.
