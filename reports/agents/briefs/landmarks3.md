# Brief: the landmarks away from the water (agent landmarks3)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it), then the fourth fresh-eyes review,
`reports/reviews/fresh-eyes-2026-12-11-fourth.md` (section 4, rows T-6 and T-10; section 6, row U-12), and what the
last pass at the landmarks did and left (`docs/1967/landmarks2.md`, `reports/agents/landmarks2.md` if it is there).
Your job is U-12: the named places a stranger flies to and finds a box. The castle first, and most of your time.

- Branch: `agent/landmarks3`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4252. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1): draw it in code, as the churches are drawn. No new npm dependency. No real people, no
  third-party marks (rule 3).
- Research only on these hosts: `historicengland.org.uk`, `britishlistedbuildings.co.uk`, `en.wikipedia.org`,
  `dartmouth-history.org.uk`, `www.dartmouthmuseum.org`, `britainfromabove.org.uk` (without `www`),
  `www.francisfrith.com`, `maps.nls.uk`. When the proxy refuses a host, do not look for the same thing elsewhere: say
  what you could not read. Mark every dimension you could not find as an estimate (E), as the specs do now.
- **Never run two browsers at once.** Before any picture run or bake, wait until `pgrep -f chrom | wc -l` is 0 and has
  stayed 0 for 20 s. Iterate at `W=640 H=360`; hand back pictures at 960×540 on both presets.
- **Do not commit anything under `public/geo/`.** These are solid buildings, so you will change the grids: do a trial
  bake (`npm run build`, `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test`), report the
  diff's table (changes only where you worked), then `git checkout -- public/geo` and leave the real bake to the lead.
- The frame budget is capped (`tests/e2e/budget.e2e.cjs`; read `docs/perf/budget-after.md`). File 6's opening and the
  views over the town are near their caps on the default preset: judge with the suite itself
  (`npm run e2e -- --only budget`), once, at the end, and say the figures.

## The standard

The churches (`src/render/landmarks67/churches.ts`, specs in `churchPlan.ts`; research in `docs/1967/churches.md`) are
now among the best buildings in the game: real plans, real parts, solid where a gull would perch, drawing only where
it would not. Each place below should come up to that: from 150 m it has its own outline and a stranger could name
it from a postcard; from 40 m its parts are right; at the gull's eye its walls have depth.

## The job, in order

### 1. Dartmouth Castle (most of the job)

Now: `dartmouth-castle` at (529, -637) in `src/render/landmarks.ts` is one footprint with battlements and a square
"keep" beside it, with gunports from the last pass; the battery (`dartmouth-castle-battery`, (544, -696)), the tea room
and St Petrox are beside it. From the air (`m07_castle_st_petrox`, `t41_free_castle`) it is a grey crenellated box,
the round tower does not read, and St Petrox is lost behind it.

- Find out what stands there and stood in 1967 (the list entries and the photographs): the gun tower at the water's
  edge with its round and its square part joined, how high each is and which stands forward; the older work up the
  slope behind; St Petrox hard against it; the Victorian battery to the south with its casemates and its roof; the
  paths, the steps, the car park and the tea room; what the Ministry of Works had made of it by the 1960s (the
  custodian's hut, the notice, the turnstile). Write it down in `docs/1967/castle.md` with sources, then draw it.
- The outline first: a round tower that is round, joined to a square one, on rock, at the water; the church's tower
  beside and above; the battery low to the south. Then the parts: the gunports at the waterline, the parapets and
  their walks, the stair turret, the doors, the windows, the flagstaff (a post: `gatherPosts`), the rock and the
  weed at its foot, the wall along the path.
- **File 6 ends here.** `src/gull/game/m6.ts` (about lines 608 to 630) stands a winch and Mr Pinhay on a platform under
  the seaward wall, lamps, the boom's end, and perches on the castle's seaward wall and on St Petrox's tower, found
  with `W.highestNear(M6.castle.e, M6.castle.n, 6)` and `standOn`. They must still be there, standable and in the
  chase camera's view after your change: fly `tests/gull/m6pilot.ts` and File 6's acceptance flight on your trial
  bake, check `tests/gull/churches.test.ts` and `filesFeet.test.ts`, and look at the two perches from the chase
  camera in a picture. The garrison's flag flies from the castle if there is a staff: the red flag with the Union
  Flag in the canton, as everywhere.
- The Air Regiment's jets pass at 44 m down the river's line (`tests/gull/jets.test.ts` leaves each 10 m): a staff or
  a tower top must stay clear.

### 2. The Guildhall and the Pannier Market

`m02_guildhall` and `m03_pannier_market` are one roof among many. Find what each was in 1967 and give each its own
outline and its front: the market's court and its ranges, its gates and clock if it had one; the Guildhall's front
and what marks it as the town's. If either is drawn by rule as a shop or a house, name it (`notAShop`,
`src/render/dressing/civic.ts`) or make it a landmark; do not renumber the buildings round it (`keepNumbers`;
`tests/gull/sandquay67.test.ts` pins the count).

### 3. The College's banner, the Seven Stars and the Duke of Devonshire, each small

- `k11_college_banner`: the garrison's banner on the College's front cannot be read from 151 m. It is the occupation's
  largest sign: it should read from the river (bigger, plainer, fewer words). Any words on it are the lead's to
  approve: list them in your report.
- T-10, `k01_seven_stars_air`: the Seven Stars' board hangs on a plain white front, one block among many. It is the
  oldest inn in the town: give its front its age (`INN_BOARDS`, `src/render/landmarks67/oldtownPlan.ts`).
- `m08_duke_of_devonshire`: say what it is meant to be and whether it reads; fix it only if it is quick.

## What you must not break

- Every test in `tests/gull/` and `tests/fabric/` (count them before you start and say the count after).
- Both presets alike in everything solid. The perches of Files 1 to 6 (each file's scripted flight passes on your
  trial bake). Nothing solid within the trains' and the tank's clearances (`CLAUDE.md`).
- Thin uprights are posts, not cells: give a new staff, vane or lamp to `gatherPosts`.

## Hand-back

- `reports/agents/landmarks3.md`: what changed at each place, the sources read, the before and after pictures by name
  (`docs/screenshots/landmarks3/before_…`, `after_…`: from 150 m, from 40 m and at the gull's eye, both presets), the
  trial bake's diff, the budget suite's figures, what you ran (with exit codes and counts) and what you saw, what is
  left, and anything the owner must decide, each with your recommendation.
- `docs/1967/castle.md`, and credits in `SOURCES.md` for anything that came from outside.
- Row U-12 in `reports/backlog.md` marked with what was done (do not delete rows).
- Your branch pushed, with its CI green (say so with the run's id), `origin/main` merged in.
