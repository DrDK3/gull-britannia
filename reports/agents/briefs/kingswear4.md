# Brief: Kingswear, fourth pass (agent kingswear4)

You are one of several agents on Gull Britannia. Read `CLAUDE.md` first (all of it; it is the law here), then section
4 of the fifth fresh-eyes review, `reports/reviews/fresh-eyes-2026-12-11-fifth.md` ("Kingswear against the period
photographs", K-1 to K-9) and its finding V-10, then `reports/agents/kingswear3.md` (what the third pass did and left)
and `docs/1967/kingswear-audit.md`, `docs/1967/kingswear-third.md` and `docs/1967/kingswear-trains.md`.

## Why this round: the owner's own words, and a stranger's eyes

The owner, 10 December 2026, first on their list:

> "Kingswear is still very inaccurate - I really need attention to getting Kingswear and the station correct for 1967 - I also need train movement for a provincial station."

Three passes have been made (the audit against the map of about 1960, the trains, the formation, wall and jetty). The
fifth review then set the game's pictures beside Aerofilms' photographs of 1928 and 1947 and said: **"No, not yet. The
hill, the line and the jetty are in the right places; the look is still a pale modern waterfront."** Its pictures are
`docs/screenshots/review-5/k01` to `k14` (and `h_k…` on the other preset). This pass is about the big shapes and tones
a person sees from the river and from Dartmouth's Embankment, loudest first. Detail comes last, and only if the big
things are done.

- Branch: `agent/kingswear4`, from the ref the lead gives you. Push after each verified step. Never push to `main`.
- Preview port: 4257. Scratch: the path the lead gives you.
- Before handing back, merge `origin/main` into your branch and run everything again.
- Free assets only (rule 1). No new npm dependency. No real people, no third-party marks (rule 3).
- **Never run two browsers at once**; the lead and another agent share this machine. Before every browser run or bake,
  wait until `pgrep -f chrom | wc -l` is 0 and has stayed 0 for 20 s. Never run `playwright install`. Never kill a
  process you did not start. Iterate at `W=640 H=360`; the report's pictures at 960×540 on both presets (`QUERY=''`
  and `QUERY='?quality=high'`), as before and after pairs from the same views, in `docs/screenshots/kingswear4/`.
- **A bake is needed, and the lead does it.** Do not commit `public/geo/collision*`: trial bake (`npm run build`,
  `npm run bake:collision`, `npm run bake:diff`, `npm run build`, `npm test` again), put `bake:diff`'s table (cells
  and lists) in your report, expect changes at Kingswear only, then `git checkout -- public/geo`.
- Another agent (finish) is changing the game's rules in `src/gull/game/` and the screens in `src/gull/ui/` at the
  same time. Keep out of both; mark anything outside Kingswear's ground `// handoff: (kingswear4)`.

## What the lead found on the way, which changes how you judge tone

Half of "pale" was light, not paint. three.js gave every surface, however matt, a mirror of the sky, and at a gull's
glancing angle dark slate, timber and cinders came out the sky's pale lilac. The lead has taken that mirror off matt
surfaces town-wide (`MATT`, `src/gull/view/finish.ts`; it is in the ref you start from; pictures in
`docs/screenshots/matt/`). **So take your own "before" pictures first, from your starting ref, and judge from those,
not from the review's.** What that change did not mend, and is yours:

- the long terraces' roofs above the yard still read pale beside their walls (`docs/screenshots/matt/`, the jetty
  view): find out why (a flat or shallow roof lit by the whole sky, a roof colour that is not the slate palette's,
  `ROOFS` in `src/render/fabric/facade.ts`, or the walls' own brightness in shade) and put it right at its cause;
- a material's own `envMapIntensity` does nothing in this three.js (with `scene.environment` every material reads
  `scene.environmentIntensity`): do not tune it and expect a change.

A way to find what lights a surface: in the page, `window.__gull.game.view.scene.environment = null` takes all the
sky's light off; compare pictures with and without (the lead's steps are in the scratch path the lead gives you).

## The work, loudest first

Work down this list; rank your own first look against it and say where you disagree. For each item: the source, what
you drew, how sure (the audit's letters: E seen in a source, A inferred), and the pair of pictures.

1. **The station's roofs (K-1).** From the water the station must be two long dark ridges along the shore: the train
   shed's overall roof over the platform road and the goods shed's pitched roof, slate or dark sheet, with their
   gables, not "a long grey wall and a pale flat box". Photographs: Britain from Above EPW024180 and EPW024212 (1928);
   the Wikipedia article on the station for what stood in the 1960s (the timber train shed of 1864 still stands).
   The station is in `src/render/landmarks67/kingswear.ts`, `kingswearPlan.ts`, `kingswearYard.ts` and, vendored,
   `src/render/railway.ts`.
2. **Dark roofs over pale walls, a mottled hill (K-2).** After the light is right (above): every house on Kingswear's
   hill reads as a dark slate roof over a rendered or stone wall from Dartmouth's Embankment and from mid-river, and
   no two neighbours are one tone. If the cause is town-wide (the fabric's roofs, a flat-roof rule), mend it
   town-wide and show Dartmouth too (four views of the old town, before and after, both presets), because the same
   rule draws both banks.
3. **The long slab over the yard (K-3, backlog E-26).** Building 3732 at about (273, 217) and its neighbours read as
   three-storey slabs with identical windows: "the most modern-looking thing in Kingswear". The audit says what stood
   there on the sheet of about 1960. If a terrace stood, draw it as a terrace of houses of its time (stepped party
   walls, chimneys, different doors and paints: `src/render/fabric/terrace.ts` cuts terraces and says why it leaves
   this one whole); if nothing of that shape stood, take it out by the audit's rule without renumbering anything
   (`keepNumbers`, `KINGSWEAR_LATER`; `tests/gull/sandquay67.test.ts` pins the count).
4. **The yard is a railway yard, not a car park (K-4).** Sidings with ballast and sleepers that break the surface,
   wagons standing on them, the things a small goods yard of 1967 still had (a loading gauge, a yard crane if a source
   shows one, a coal stage, buffer stops, point levers, a lamp hut). The line's goods traffic was run down in the
   1960s and the coal cranes had gone: draw a yard that is quiet, not empty, and not busier than the record allows.
   The trains' report has the track plan as data.
5. **The platform (K-8).** Along platform 1 the gull sees a wide plain grey surface (`k04_along_platform`): give it a
   platform's edge (the white line and coping), surface (flags or tarmac with patching), a fence at the back,
   barrows, a seat, posters and a weighing machine or a milk churn or two, and find what the "two blue puddles" are
   and take them out if they are not meant. Eleven people stand here by plan (`src/render/period/platformFolk.ts`):
   nothing you add may stand on one of them or inside their clearances (`tests/gull/platformFolk.test.ts`).
6. **The ferry pontoon's roof (K-5)** and **the Royal Dart Hotel's clock tower (K-9)**: check each against the
   photographs and from the river at 150 m. If the pontoon's curved roof cannot be shown to have stood in 1967, leave
   it and say so; if the tower is drawn but does not read, make it read.
7. Only if all of that is done: the slope's garden strips and glasshouses (K-6), and the pale rocks of the foreshore
   toward Kingswear Castle (K-7: a change to the ground, so a bake and the scripted flights).

## Sources you may fetch

This machine's network allows a small set of hosts that carry the record: `britainfromabove.org.uk` (without `www`;
the six photographs are EPW024180, EPW024210, EPW024212, EPW024214, EAW007575 and EAW007576), `en.wikipedia.org`,
`maps.nls.uk`, `www.railcar.co.uk`, `www.heritagegateway.org.uk`, `britishlistedbuildings.co.uk`,
`www.dartharbour.org`, `www.dartmouthmuseum.org`, `www.kingswearcastle.org`, `paddlesteamers.org`,
`www.simplonpc.co.uk`. Some answer 403 from their own side (historicengland.org.uk, dartmouth-history.org.uk,
www.francisfrith.com did, for earlier agents): when a host refuses, do not look for the same thing on another host;
say what you could not read. Put nothing about this project, its owner or this machine in any request. Photographs
are sources for form and tone, never assets: draw, do not copy.

## Rules that bind (as for the third pass, and still true)

- **The railway's envelope is the trains'.** Nothing solid within 2.5 m of the centre line of a running road, to
  4.2 m above the rail; nothing on platform 1 within 0.6 m of its face; a 9.5 m circle round each of Britannia
  Crossing's gate hinges clear (the table at the top of `reports/agents/trains.md`). A roof over a running road
  clears 4.2 m above the rail with room to spare, and a ride on a train's roof must still end where the grids hold
  something over the line (`Mission.offTheTrain`): fly it. `tests/gull/trains.test.ts`, `trainsPilot.test.ts`,
  `kingswear3.test.ts` and `platformFolk.test.ts` pass.
- **The garrison stands at Kingswear's station** (`GARRISON_POSTS`, `src/render/dressing/plan.ts`; the post in the
  forecourt at about (42, 52), the watchtower behind the Steam Packet Inn at (57, 42)): work round them;
  `tests/gull/garrisonPosts.test.ts` passes.
- **The jets fly the river's line** at 44 m: anything new and tall by the water leaves every aircraft its 10 m
  (`tests/gull/jets.test.ts`).
- **The boats are a plan**: nothing you draw reaches a moored boat or a swinging boat's circle
  (`tests/gull/afloat.test.ts`), the wharf's jetty or the ferries' tracks.
- **File 5 passes here and File 6 plays here** (their perches, guards, items and scripted flights:
  `tests/gull/m5pilot.ts`, `m6pilot.ts`; a guard stands on what is drawn: `tests/gull/filesFeet.test.ts`). Every
  acceptance flight passes when you finish, after your trial bake.
- **A building's look is seeded by its number; storeys are counted from the street; a long outline on a hill is
  several houses** (CLAUDE.md): anything hung on a wall follows the houses.
- **Solid things are the same on both presets.** Thin uprights are posts (`gatherPosts`; Kingswear's are `POSTS` in
  `kingswearYard.ts`), level arms are arms, standing wagons are in the scenery's lists or the grids as the existing
  ones are, and what is not solid is named in `notSolid` (`src/gull/view/heightCapture.ts`).
- **Vendored code** (`src/render`, `src/sim`, `src/app`): mark each change `// Gull Britannia:` with a line of why.
- **A shader that does not compile fails silently**: look at a picture after any shader edit and search the shoot
  log for "program not valid".
- **Inside the budget**: `node tools/budget.cjs` on both presets, before and after, at `s06_kingswear_station` and
  the nearest views; read `docs/perf/budget-after.md` before touching a cap. Load time before and after
  (`node tools/measure-load.cjs`).

## Verify and hand back

`npm run typecheck`, `npm run lint`, `npm test`, each to a log file and judged by its exit code (never through `tail`
in an `&&` chain); `npm run build`; the pairs of pictures; budget; load; the trial bake and `npm test` again after it.
Then `reports/agents/kingswear4.md`: your first list from your own "before" pictures, item by item what became of it
(done, with the pair's names; or left, and why); sources and confidence for each thing drawn; what changed in the
solid town; `bake:diff`'s table; budget and load on both presets; handoffs; what is left; and anything the owner must
decide, each with your recommendation. If the research turns up something that contradicts what is drawn (a building
that was not there, a roof of another form), say so in `docs/1967/kingswear-fourth.md` with the source.
