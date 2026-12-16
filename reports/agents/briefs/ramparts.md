# Brief: the Kommandatura's defences round the College, and its grounds (agent ramparts)

Read `CLAUDE.md` (the College's bullet, the guarded places', the batteries', the garrison's lookouts', the tank's and
the trees' with most care), then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds), then `docs/1967/landmarks-audit.md` §19 (the College as built here, and every estimate),
`docs/1967/grounds.md` with `src/render/green/grounds.ts` (the grounds as laid out now: the parade ground, the mast,
the saluting base, lawns, avenues, clumps, the cricket field), `reports/agents/battery.md` and `docs/1967/sam.md`
(the S-125 troop on Coronation Park, below the College), and `reports/agents/garrison.md` (the three guarded
places that exist: Dartmouth station, Sandquay's yard, behind the Steam Packet; copy their shape).

- Branch: `agent/ramparts`. Preview port: 4287. Scratch: the path the lead gives you.
- Your ground: the College's estate (`inEstate`, `COLLEGE_ESTATE` in `src/render/green/grounds.ts`): its grounds
  (`src/render/green/grounds.ts`, `townGreen.ts`, the ground's paint for the estate), the garrison's works in it (a
  new plan beside `GARRISON_POSTS` in `src/render/dressing/plan.ts` and its drawing, or a file of its own in
  `src/render/landmarks67/`), the people of it by a fixed plan (after `src/render/period/lookouts.ts` and
  `platformFolk.ts`), their tests, a doc `docs/1967/college-defences.md`.
  Not yours: the College's ranges, stone, terrace and stair (`COLLEGE`, `college.ts`: built for O-22 on 14 December;
  say what you would change, do not change it); any road, path or ground level (agent `ways`' round of 16 December
  is on your start branch: read "Beyond the town grid a road lies on the hill as drawn" in `CLAUDE.md`; you may
  dress a road's edge, never move or level it); vehicles' and vessels' models (agent `craft` has handed back and the
  lead is merging it); the batteries' own layout and anything that fires (the lead's practice rounds: `SamPractice`).
- Decision numbers: yours are D125 to D127.

## The owner's words that govern

> "Please improve Russian defences around BRNC and improve graphic fidelity of the grounds"
>
> "Please ensure BRNC is historically accurate; this is an important historic landmark."
>
> "I need to see the station and submarine to be well defended."
>
> "I want banners to be clearly Russian. Any Flag should be Russian with a Union Jack in the top left quadrant."
>
> "it is critical that this is identified as 1967 Dartmouth"

The College is the Kommandatura: the occupation's headquarters, on the hill over the town, seen from every file.
Today it has its banners, two poles on the ridge, a saluting base and the parade ground's mast, and nothing says that
anyone is defending it. From the river it should read at a glance as the best-guarded place in the town, held by
people who are a bit bored and fond of tea; and from close to, its grounds should read as a naval college's of 1967.

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **Look first.** Pictures of your own on both presets of the estate as it is: from the river (the Embankment and
   mid-stream, 300 to 500 m off), from a gull's height over the parade ground, and from 1.8 m at the gate on College
   Way, on the drive, on the parade ground, on the terrace and at the estate's back by the playing fields. Write what
   is wrong or empty in each into `docs/1967/college-defences.md` before building: it is the list you work down.
2. **The defences, by a plan.** Research first (a section of the same doc): what a Soviet headquarters and garrison
   of the middle 1960s put round itself and with what (a checkpoint and its barrier, sentry boxes, wire, a guardroom,
   searchlights, a motor pool, the anti-aircraft guns of the time and how they were dug in and manned, signals: masts
   and aerials), from `en.wikipedia.org` (a site that refuses is not tried again), read for what each thing is, with
   no text, plan or picture copied, each thing dated so that nothing later than June 1967 is drawn, and every figure
   you had to guess marked as a guess. Then lay it out as one plan a reader can follow, each thing where a soldier
   would put it and where a player will see it: the gate on College Way and the foot of the drive, the terrace and
   the parade ground, the estate's river side over Sandquay and the road to the Higher Ferry, the back by the playing
   fields. The three guarded places are the pattern: solid things are baked (towers, sandbags, guns, huts), thin
   things are drawing only or posts (`piecePosts`, `gatherPosts`), cloths are flown by the dressing's one mesh
   (`addTowerCloth`, never built into a model), and notices are bilingual with the Russian never smaller than the
   English (`tests/gull/ensigns.test.ts`). Nothing that fires: guns are manned and trained, not fired (the batteries'
   practice rounds are the lead's, on your start branch). Keep clear of: the clock tower (free flight's survey station, not to be
   moved), the banners and the two poles, the jets' line and every helicopter's station and way
   (`tests/gull/jets.test.ts`, `helicopters.test.ts` fly them against the real town: anything tall is run past
   both), File 4's sight lines from the wing's roof to S-197's berth, and the tank's round and its turret's sweep.
3. **The people of it.** Sentries, a guard at the gate, a gun's crew, a signaller, an officer with a clipboard, by a
   fixed plan on no stream, the same on both presets, solid, on the ground as baked, answering a gull as the
   lookouts do (`NATURES`); none within the tank's reach or on a road. Count what you add: the street's people are
   about 1,340 and every one costs the step.
4. **The grounds, at a higher fidelity.** What a naval college's grounds of 1967 had and these lack, from your list
   in item 1: the parade ground's surface and its markings, the edges where lawn meets tar and gravel, the drive's
   lamps and its kerb, hedges and beds along the terrace (a bed lies on grass: the Gardens' rule), the playing
   fields' pitch marks, posts and a pavilion if the research has one, seats, the trees as the estate's (the woods'
   plan is solid by its plan: a tree added or moved is a bake and File 4's and File 6's sight lines go with it; the
   kind and shape of a tree are drawing only). Paint in the ground's shader is drawing only; anything that stands is
   a plan with a test.

## What it must not do

- No real unit, person, maker's mark or emblem; no real arms. The satire is aimed at paperwork and authority, never
  at Russians as people.
- No ground is cut or levelled, and no road or path is moved.
- The `budget` suite's caps hold (`docs/perf/budget-after.md`), and on the balanced preset they are nearly spent:
  File 1's opening stands at 11.62 M triangles of 11.65 M on your start branch, and agent `craft`'s models, which the
  lead is merging, add about 0.13 M to it and take File 6's opening to about 13.85 M of 13.90 M. The lead is winning
  triangles back from the roads' mesh and will raise a cap only for a stated reason. The College is in the frame of
  half the game's views, so build for it: a thing beyond about 300 m is drawn plain or not at all (the cruiser's
  `THREE.LOD` and the dressing's far rule are the patterns), only what is big casts a shadow, and nothing is drawn
  twice. Plan on 60,000 triangles a frame, all passes together, at File 1's balanced opening for everything you add,
  and 20 draw calls; if the plan wants more, say what it buys before you spend it. Say what each item costs in
  triangles and draw calls at `m1_opening`, `m6_opening` and `s05_town_roofs_oblique` on both presets, from
  `tools/budget.cjs` before and after.
- The landmarks' cap is 48,500 triangles (`tests/gull/landmarks67.test.ts`: 47,650 used): dressing does not count
  to it, a new landmark file does; say which you chose and why.
- No new npm dependency.

## How it is verified

`npm run typecheck`, `npm run lint`, your own tests and `tests/gull/college.test.ts`, `garrisonPosts.test.ts`,
`lookouts.test.ts`, `townsfolk.test.ts`, `peopleTown.test.ts`, `tankPatrol.test.ts`, `jets.test.ts`,
`helicopters.test.ts`, `m4pilot.test.ts`, each alone when the machine is loaded; `tests/gull/story.test.ts` and
`tests/gull/text.test.ts` after any player-facing line; the same pictures as item 1 taken again on both presets,
side by side with the first, and what you saw in them; a trial bake's `bake:diff`, which should show the estate and
nowhere else. The lead bakes for `main`.

## Hand back

`reports/agents/ramparts.md`: what changed, the plan's interfaces, the costs, how each thing was verified with
numbers, what is left of your item 1 list, and D125 to D127 written out for the owner with what you built as the
default.
