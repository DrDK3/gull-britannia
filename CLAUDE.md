# Gull Britannia: guide for anyone (or any agent) working in this repository

A free, single-player seagull stealth comedy that runs in the browser. You are Operative SCRUMPY, a herring gull of the Resistance's Section G, over a real, solid Dartmouth in an alternate June 1967 under a slapstick Soviet occupation. Live at https://drdk3.github.io/gull-britannia/ (every push to `main` deploys there).

**Where it is going.** The owner wants a best-in-class, extended, multi-level game, as a showcase of what can be built this way. Testers criticised the graphics, the gameplay and flight feel, the lack of story in play, the onboarding and the thin characters. The premise and the writing voice are liked. Judge every change by: would a stranger notice it, enjoy it, and finish the level?

## Rules that do not bend

1. **Free tools and assets only.** Nothing paid. Outside assets only if CC0, or CC-BY with credit added to `SOURCES.md` and the in-game credits; a font may also be under the SIL Open Font License, with its licence file kept beside it. No new npm dependency without a strong reason; say so in your report.
2. **Nothing irreversible.** No force-push, no history rewrite, no deleting branches. Only the lead pushes to `main`.
3. **No third-party characters, logos or real people.** The satire is aimed at bureaucracy and authority on both sides, never at Russians as people. Guards are human, a bit bored, fond of tea.
4. **Game logic is deterministic and DOM-free.** Everything that affects play lives in `src/gull/game/` (no three.js, no DOM, no `Math.random`, no wall clock: use `Rng`), with Vitest tests in `tests/gull/`.
5. **Accessibility is a requirement.** HUD text sits on a solid plate at 4.5:1 contrast or better and is at least 16 px on a 1080-line screen. Every objective can be done with the keyboard alone and with a trackpad. Honour reduced motion.
6. **No key letters in player-facing text.** Write `{flap}`, `{scout}` (ids in `src/gull/game/actions.ts`); the interface fills in the binding.

## Stack and commands

TypeScript 6, three.js 0.186, React 19, Vite 8, Vitest 5, Playwright, ESLint 10.

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Browser code, and separately that `src/gull/game/` is DOM-free |
| `npm run lint` | ESLint, including the purity rules for `src/gull/game/` |
| `npm test` | Vitest: game logic on a stand-in town, about 5 s |
| `npm run build` | Type check, then the static site into `dist/` |
| `npm run e2e` | Serves `dist/` and runs every browser suite in `tests/e2e/` (about half an hour here, one after another; add `-- --only layout` for one) |
| `npm run bake:collision` | Rebuilds the collision grids; needed after any change to fixed scenery (build, bake, build) |
| `npm run bake:diff` | Where the bake changed the grids since the last commit, by 20 m square (`-- main` for another ref). Expect changes only where you worked |
| `node tools/shoot.cjs <url> <outdir> <steps.json>` | Screenshots with real input; read its header |
| `node tools/measure-load.cjs <url> 3` | Load time to the title screen |
| `node tools/budget.cjs <url> <out.json> balanced s05_town_roofs_oblique` | A frame's draw calls and triangles per pass and per scene group at fixed views (`performance` for the other preset; views in `tools/budget/views.cjs`); `tools/budget-table.cjs` compares two runs. The `budget` e2e suite caps them: read docs/perf/budget-after.md before raising a cap |

**A change is not done because it compiles.** Run type check, lint and tests; for anything visible, look at a screenshot of it. Report what you ran and what you saw, including what failed.

## Map of the code

| Path | What lives there |
| --- | --- |
| `src/gull/game/` | The game, deterministic: `world.ts` (collision on height grids, sight lines), `gull.ts` (flight, walking, water, perching, poop), `guard.ts`, `items.ts`, `mission.ts` (objectives, scoring, tagging, events), `m1.ts`, `m2.ts`, `parade.ts`, `free.ts`, `operations.ts` (which missions exist), `actions.ts` (the player's actions by name), `ambient.ts` |
| `src/gull/view/` | three.js drawing: `gullScene.ts` (renderer, cameras), `missionView.ts` (people, props, splats; interpolated), `gullModel.ts`, `figures.ts`, `era1967.ts` (what is removed for 1967), `collisionData.ts` |
| `src/gull/app/` | `game.ts` (the controller: loading, the Ready/Flying/Paused gate, the frame loop, HUD state), `audio.ts` (all sound is synthesised), `briefings.ts`, settings, progress |
| `src/gull/ui/` | React screens and HUD (`App.tsx`, `gull.css`, `dialog.ts`) |
| `src/render`, `src/sim`, `src/app` | SailSim's River Dart, vendored. Change it only when you must, and mark the change with a `// Gull Britannia:` comment |
| `tests/gull/` | Unit tests. `pilot.ts` flies with the player's inputs only (no teleports): use it for acceptance tests |
| `tests/e2e/` | Browser suites against the real town |
| `reports/`, `research_notes/` | The foundation plan, three expert reviews, the 1967 research, the backlog |

Frame of reference: metres east (`e`) and north (`n`) of the Royal Dart Yacht Club, height `h` in metres above Ordnance Datum. Compass yaw: 0 is north, clockwise. In the scene, y = h − water level and z = −n.

The simulation runs at a fixed 60 Hz; the view draws between steps. A mission queues events (radio, toast, banner, sound, splat) and the controller drains them. `window.__gull.game` is the test hook in the browser.

## Things that will bite you

- **Chromium.** This Playwright has no browser of its own here; the tools fall back to `/opt/pw-browsers/chromium`. Never run `playwright install`.
- **Software rendering is slow.** A frame of the full town takes about a second at 1280×720; a screenshot can take a minute or two. Iterate at `W=640 H=360`. The machine has four cores and other agents share them: do not run two browsers at once, and prefer unit tests.
- **CI is your second machine.** Every pushed branch runs type check, lint, tests and build, then each browser suite as its own job on GitHub, side by side: about 15 minutes in all. Most suites take 2 to 8 minutes; the four accessibility suites (`a11y`, `a11yends`, `a11yfiles`, `a11ylast`) take 5 to 14, and the same suite can take 6 on one machine and 14 on the next. Keep each suite under 15 minutes (the job's limit is 30), and build at most one file in a suite; a suite that grows past that is split, and an axe scan goes through `scanner()` in `tests/e2e/lib.cjs`, which holds the picture still. Check it with `gh api "repos/DrDK3/gull-britannia/actions/runs?branch=<branch>&per_page=1" --jq '.workflow_runs[0] | "\(.status) \(.conclusion)"'`. `gh` GraphQL commands (`gh pr`, `gh issue`) do not work here; use `gh api`.
- **Nothing may wait for the graphics card where a player waits.** A draw that is read back at once (a photograph, a capture) costs milliseconds on a card and tens of seconds on a software renderer, here and on CI. The end sheets' photographs are taken in the last frame of play only above `END_PRINT_MIN_FPS` (`src/gull/app/game.ts`); below it the sheet goes up and they develop under it. Taken without that rule, the `campaign` suite went from 5 minutes to 24.
- **Nothing may animate on the loading screen.** A moving bar took the load from 9 s to 17 s on a software renderer.
- **Fixed scenery changed? Bake.** The gull collides with baked grids in `public/geo/collision-*`. If buildings, quays or trees move, run build, `bake:collision`, build, and re-check perches.
- **The bake takes everything drawn in the fixed scenery as solid** unless `notSolid` (`src/gull/view/heightCapture.ts`) leaves it out by name. People, traffic, set-dressing and anything a file can clear off its ground must be named there, or the next bake freezes them into the grid as posts nobody can see (it happened to the townspeople). `tests/gull/townsfolk.test.ts` holds the street's meshes to it.
- **A cell has two levels, and thin uprights are not cells at all.** The bake samples each cell sixteen times and keeps what is inside it. `World.cellTop` is the highest thing in a cell (the chase camera reads it); `World.footAt` is what is drawn under a point: stand a gull, a perch or a prop on `footAt` (or `standOn`), and read a sight line with `drawnTop`. Lamp columns, poles, signs, bins and flagstaffs are **posts**: `gatherPosts` (`src/gull/view/heightCapture.ts`) takes them from the scenery's own plans at their drawn thickness (`FURNITURE_POSTS`) and the bake writes them to `collision.json`. A new thin upright must be given to it, or the gull flies through it (a landmark's own list will do: Kingswear's signals, platform lamps and water crane are `POSTS` in `src/render/landmarks67/kingswearYard.ts`, drawn in the `landmark-fine` mesh that the bake leaves out). Fine half-metre grids cover the town, the North Embankment, the College's front, Kingswear and the castle (`CAPTURE_AREAS` in `src/gull/app/game.ts`); the rest is 2 m.
- **Cars, boats and arms are solid through lists, not through the grids.** A parked car, a moored or berthed boat, the Boat Float's boats, a vessel lying still, a channel mark and a level arm (a fingerpost's board, a pole's crossarm, a lamp's swan neck) are the scenery's solids: `sceneryLists` (`src/gull/view/heightCapture.ts`) takes them from the scenery's own plans, with shapes measured from the drawn models (`src/gull/view/solidShapes.ts`), and the bake writes them to `collision.json` as `scenery`; `World` keeps them in buckets apart from a file's own `solids` (`addScenery`, `sceneryNear`; `src/gull/game/scenery.ts`). A new parked thing or a new arm must reach those lists (`FURNITURE_ARMS` for an arm), and a file that draws a lying vessel itself names it in `hiddenVessels`. Both presets park the same cars for this reason. People are not yet solid. `tests/gull/solids.test.ts` holds it.
- **What moves is solid through one home: the movers.** Road traffic, the river's timetabled boats and every moored boat are `Mover`s (`src/gull/game/movers.ts`), each owned by a `MoverDriver` in `World.movers`: `RoadTraffic` ('road', `roadTraffic.ts`), `RiverMovers` ('river', `riverTraffic.ts`) and `MooringMovers` ('moorings', `moorings.ts`). `Mission.step` steps them after `World.tick` and before the gull; their solids join the scenery's in `sceneryNear`, each carries the gull as a platform, and the view draws from the game's poses, not the other way about. The same 58 vehicles drive on both presets. A new moving thing (a train, a tank, a walker) is a new driver, not a new mechanism: the worked example is in `reports/agents/movers.md`. Shapes are measured from the drawn models into `src/gull/game/moverShapes.json` by `tools/movers-shapes.ts`: run it after changing a vehicle's or a vessel's model (`tests/gull/moverShapes.test.ts` fails if they differ). A file that draws its own vessel lists the mover's group in `hiddenVessels`. Boats on trots surge and sheer a little with the stream; boats on swinging moorings come round their buoys; the stream is read from the tide (`streamFromTide`).
- **The Embankments' parking is an apron the plans must be told about.** `layEmbankmentAprons` (`src/render/period/street.ts`) levels the nose-in bays; the dressing's plan keeps off them through `apron`. A test that plans the dressing or the street on the real town takes `dressingInput(t)` from `tests/fabric/realData.ts`, so that it plans what the game plans.
- **The street's solid things must not depend on the preset or on who else is about.** The bake is taken at full detail and every player collides with it. Benches are solid and are placed by the people's plan (`placePeople`, `planCrowd` in `src/render/population.ts` and `src/render/period/crowd.ts`), so that plan runs on its own random stream with the same inputs on both presets; a change to it moves benches: bake. `tests/gull/townsfolk.test.ts` holds the solid street the same on both presets.
- **Messages run on the frame clock.** When a script steps the game (`game.frozen = true`), toasts and radio lines do not advance.
- **The camera collides with the height grid.** Check any new perch from the chase camera, not just in a test.
- **Vendored code has its own lint rules** (`src/sim` must stay pure).
- **A shader that does not compile fails silently.** Its meshes are simply not drawn (a town with no houses) and the page only warns "program not valid". GLSL ES 3 reserves ordinary words (`patch`, `sample`, `filter`, `input`, `output`, `common`, `active`): do not name a variable so. Look at a picture after any shader edit; the browser suites now fail on that warning (`watchShaders` in `tests/e2e/lib.cjs`).
- **The built game is served at the root.** `npx vite preview --port <yours>` and open `http://127.0.0.1:<port>/`. Under `/gull-britannia/` the page loads but its scripts do not, and it sits on "Opening the file…" for ever.
- **A building's look is seeded by its number.** Fronts, shops and chimneys come from `k` (set in `features1967`), and the baked roofs under the perches follow the chimneys. A new rule that takes one of today's buildings out must not renumber the rest: mark its area `keepNumbers` (`src/render/layout67/plan.ts`). `tests/gull/sandquay67.test.ts` pins the count; after a bake, run `npm run bake:diff` and expect changes only where you worked.
- **A shop is a shop by rule, and its window is drawn in the wall's shader.** A building in the low streets by the water becomes a shop by its number (`inShopStreets`, `src/render/fabric/facade.ts`; `shopFront` in `src/render/dart.ts`); its trade and look come from `src/render/fabric/shops.ts` (no two neighbours alike) and its goods from `goods.ts`. An inn, a chapel or a hall that must not come out as a GROCER is named in `notAShop` (`src/render/dressing/civic.ts`) or drawn as a landmark. `tests/fabric/facadeAudit.test.ts` fails on a shop without a door or two like neighbours. Kingswear has no shops by rule: nobody has yet said which houses they were in 1967.
- **A long outline on a hill is drawn as several houses.** `src/render/fabric/terrace.ts` cuts a hillside terrace into houses that step down its street (drawing only: the list of buildings is unchanged). Anything new that hangs on a building's wall or roof must either follow the houses or keep its outline whole (`WALL_ANCHORS` in `src/render/dressing/plan.ts`; `PERCHED` in `src/render/fabric/streetFit.ts` for a perch), or it will float beside a stepped wall.
- **A house's storeys are counted from its street, not from its base.** A board hung a fixed height above `b.b` lands across the windows (the Steam Packet's did), and the longest wall facing the right way may be a party wall inside the next house (the Ship Inn's was). The town's builder hands each whole building's storey lines to the landmarks (`storeys` in `Landmarks67Input`, `src/render/landmarks67/index.ts`); `boardFoot` (`src/render/landmarks67/kingswearYard.ts`) finds the blank band between two rows of windows, and `innBoard` passes over a wall whose front is inside another building. The old town's inns (`INN_BOARDS`, `src/render/landmarks67/oldtownPlan.ts`) hang by the same rule: a new inn is one line there, with a bearing its street wall faces.
- **There are two styles of flight, and one bird.** `gull.flight` is `'steady'` by default (the gull holds its own height and a cruise of 12 m/s; Settings, Assists, "Standard issue") and `'natural'` is the flight where every wingbeat is the player's. Both fly a herring gull's own figures (`docs/flight/herring-gull.md`; `tests/gull/herringgull.test.ts` flies each row): its wingbeat is power, with a burst that lasts while its `breath` does, and a take-off is a leap and a second of hard beats, so a scripted flight needs about 1.5 s more to be up and away than it once did. A test or a scripted flight that depends on gliding, sinking or stalling must set the style it means; a gull put straight into the air by a test flies as nature made it for 1.5 s unless `gull.launched` is set. `tests/gull/flightstyle.test.ts` pins both styles' figures. Flapping hard into 8 m/s and more of headwind the burst does not run out (the gale allowance, a game rule for File 6, not the bird's).
- **After a bake, run `npm test` again.** The wind reads the baked roofs, so the scripted flights in `tests/gull/m*pilot.ts` shift with them. The tests' real town (`tests/gull/realtown.ts`) carries the ground on level beyond its grids, as the game's terrain does; without that the hill behind Kingswear ends in a cliff with dead air behind it.

## Working in parallel

Several agents may be working at once, each in its own git worktree and on its own branch.

- Stay inside the files your brief gives you. If you need a change elsewhere, make the smallest one, mark it `// handoff:` with a line of explanation, and list it in your report.
- If `node_modules` is missing in your worktree: `ln -s /home/user/gull-britannia/node_modules node_modules`.
- Commit small and often on your branch, and push the branch after each verified step (`git push -u origin <branch>`), so the work survives the container. Never push to `main`.
- Do not start a dev server on a port another agent uses; your brief gives you one.
- Finish with a short note in `reports/agents/<your-name>.md`: what changed, the interfaces others need, how it was verified (with numbers), what is left, and anything the owner must decide.

## Writing for the player

British English. Dry, deadpan, and deadly serious about very silly things: memoranda, forms, tea, lunch. Mother is brisk and never explains a joke. Short sentences. No exclamation marks from Section G; the garrison may shout. A radio line is read at about 15 characters a second while flying, so keep each under 140 characters.
