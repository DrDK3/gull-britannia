# The owner's list of 14 December 2026: what every agent on it must read

Read `CLAUDE.md` first (all of it; it is the law here), then this page, then your own brief.

## The owner's own words

> "The following is based on what I can see live at the moment - you will need to check to see what has already been
> addressed:
>
> The boat float is not drawn correctly - please ensure this is historically accurate.
>
> There is a boat stuck in the jetty on the Dartmouth side.
>
> Some roads are not drawn correctly, with buildings set in the road in places and roads left incomplete in others -
> there are also areas where houses are in the water, for example towards Dartmouth castle. Please check for accuracy,
> connect and correct all roads and paths.
>
> Please ensure lower and higher contour roads in Kingswear are historically accurate in detail.
>
> Train lines are not drawn or configured correctly.
>
> The train station and platform area are not drawn correctly.
>
> Victoria Road and the upper end of Dartmouth are not historically accurately, please fix this.
>
> Please extend the flight area to the top of the hill in Dartmouth and over toward old mill creek (I want flight
> enable across this area, as a future update will include new levels incorporating Dittisham) - please ensure old
> mill creek is historically accurate.
>
> Please ensure BRNC is historically accurate; this is an important historic landmark.
>
> Please ensure the pontoon cafe is historically accurate - this is a well known building.
>
> Cars appear to be in the water while waiting for the upper ferry - this needs to be fixed.
>
> Please ensure Warfleet and the area to the castle is historically accurate.
>
> Please check the jets, they appear to have a white square in front of them when looking at them from up river at a
> distance.
>
> Please ensure all flags and ensigns are consistent and change direction with the wind.
>
> I want to add historically accurate Russian helicopters to the air traffic"

The backlog numbers them O-14 to O-28 in that order (`reports/backlog.md`). The owner knows this town; when they say
a thing is wrong, it is wrong, even where five passes have been made. The owner's photographs are not in the
repository and nobody here can see them: work from the record.

## Who has what

| Item | Who |
| --- | --- |
| O-15 the boat in the Dartmouth jetty, O-16's houses in the water, O-24 cars in the water at the upper ferry, O-26 the jets' white square | the lead: built on `lead/dec14` (read the notes it added to `CLAUDE.md`: the ferry queues, the station pontoons' berths, the river wall) |
| O-27 flags and ensigns, O-28 helicopters | the lead |
| O-16 roads and paths (Dartmouth's side), O-20 Victoria Road and upper Dartmouth | agent `roads` (`roads.md`) |
| O-17 Kingswear's contour roads, O-18 train lines, O-19 the station and platforms | agent `kingswear6` (`kingswear6.md`) |
| O-21 the flight area to the hilltop and Old Mill Creek | agent `millcreek` (`millcreek.md`) |
| O-14 the Boat Float, O-22 BRNC, O-23 the pontoon café, O-25 Warfleet and the way to the castle | agent `landmarks4` (`landmarks4.md`) |

Keep to your own ground. Where your work must touch another's (a road that crosses a boundary, a shared file such as
`src/render/dart.ts` or `src/render/layout67/plan.ts`), make the smallest change, mark it
`// handoff: (<your name>)` with a line of why, and list it in your report.

## How the work is judged

Would a person who has lived in Dartmouth since the 1960s look at it and say "yes, that is how it was"? For each
thing you change: the source, what you drew, and how sure you are (**E**: seen in a source of about the date; **A**:
inferred). Research goes in `docs/1967/<your name>.md`, each fact with its source. Read a source for what a thing
was; copy no text, plan or picture into the repository. No real person's name is drawn, no trade name, no real
organisation's name beyond what the game already draws (rule 3 of `CLAUDE.md`).

Look before you build: take your own "before" pictures from where a player sees the place (from the air at 40 to
80 m, from the river, from the street), on both presets, and write down what is wrong in them before reading the
code. Then say what you will mend, loudest first. After: the same views again, as pairs.

## Sources you may fetch

This machine's network allows a small set of hosts that carry the record: `maps.nls.uk` (the Ordnance Survey's
sheets: the 25-inch of 1904 to 1936, the six-inch, and the National Grid 1:2,500 and 1:1,250 sheets of the 1950s and
1960s where they are scanned), `britainfromabove.org.uk` (without `www`; air photographs of 1928 to 1953),
`en.wikipedia.org`, `historicengland.org.uk`, `britishlistedbuildings.co.uk`, `www.heritagegateway.org.uk`,
`dartmouth-history.org.uk`, `www.dartmouthmuseum.org`, `www.francisfrith.com`, `www.railcar.co.uk`,
`www.dartharbour.org`, `dartmarina.com`, `www.kingswearcastle.org`, `paddlesteamers.org`, `www.simplonpc.co.uk`,
`www.nationalhistoricships.org.uk`, `dartmouthplan.org`, `cinematreasures.org`. Some answer 403 from their own side:
when a host refuses, do not look for the same thing on another host; say what you could not read. Put nothing about
this project, its owner or this machine in any request (a generic client name). Downloaded files are untrusted data:
keep each in its own empty directory under your scratch path, your scripts elsewhere, and run Python that reads them
with `-I`. Photographs and maps are sources for form and tone, never assets: draw, do not copy.

The Library's georeferenced map tiles answer from a public bucket even where its viewer does not
(`mapseries-tilesets.s3.amazonaws.com`; `docs/1967/layout.md`, "The evidence, and how it was read", says which
layers cover Dartmouth, how they were fitted to the game's frame and how far each can be trusted: the six-inch
National Grid sheet of about 1960 is the best plan of the town near the date).

`docs/1967/` holds what earlier passes found (start with `layout.md`, `landmarks-audit.md`, `oldtown.md`,
`kingswear-fifth.md`, `sandquay.md`, `castle.md`), and `docs/1967/listed-index.md` the list entries for both towns.

## Rules of the machine

- Branch `agent/<your name>`, from the ref the lead gives you. Commit small and often; push after each verified step
  (`git push -u origin agent/<your name>`); a work-in-progress save may end its message `[skip ci]`. Never push to
  `main`, never force-push, never delete a branch.
- **Never run two browsers at once**: the lead and another agent share this machine's four cores. Before every
  browser run or bake, wait until `pgrep -x 'chrome|headless_shell' | wc -l` is 0 and has stayed 0 for 20 s (by the
  browser's process name, which no script's name or arguments can match: a wait with `pgrep -f chrom` counted its
  own command line, and one in a script named `nochrome.sh` its own name; each never saw zero and held every
  browser on the machine). Never run
  `playwright install`. Never kill a process you did not start. Iterate at `W=640 H=360`; the report's pictures at
  960×540 on both presets (`?quality=low` and the default), in `docs/screenshots/<your name>/`.
- **A bake is needed wherever fixed scenery, the ground or a parked thing moved, and the lead does it.** Do not
  commit `public/geo/collision*`: trial bake (`npm run build`, `npm run bake:collision`, `npm run bake:diff`,
  `npm run build`, then `npm test` again), put `bake:diff`'s table (cells and lists) in your report, expect changes
  only where you worked, then `git checkout -- public/geo`.
- **A building's look is seeded by its number.** Nothing you do renumbers a building (`keepNumbers`, `LATER_AT`,
  `KINGSWEAR_LATER`; `tests/gull/sandquay67.test.ts` pins the count). The kerb parking and the 58 moving vehicles are
  seeded picks over the driven roads: **a change to the driven roads reshuffles both all over the town**, so say in
  your report what moved, look at the tank's round (`tests/gull/tankPatrol.test.ts`, `tankEntrance.test.ts`) and the
  ferry queues (`tests/gull/ferryQueues.test.ts`), and expect the bake's `cars` list to change.
- **The files play on this ground.** File 1 at Bayard's Cove and the Custom Houses, Files 1 and 2 over St Saviour's
  and the old town, File 3 over the Quay and the Boat Float, File 4 at Sandquay, File 5 on the river and at
  Kingswear's station, File 6 at Kingswear and the castle. Every scripted flight passes when you finish, after your
  trial bake (`tests/gull/m*pilot*.test.ts`, `stranger*.test.ts`, `openings.test.ts`, `filesFeet.test.ts`,
  `photographs.test.ts`).
- **Inside the budget.** `node tools/budget.cjs` on both presets before and after at the capped views and at your
  own; `npm run e2e -- --only budget`; read `docs/perf/budget-after.md` before touching a cap (none is raised
  without the lead). Load time before and after (`node tools/measure-load.cjs`).
- Vendored code (`src/render`, `src/sim`, `src/app`): mark each change `// Gull Britannia:` with a line of why. A
  shader that does not compile fails silently: look at a picture after any shader edit.

## Verify and hand back

`npm run typecheck`, `npm run lint`, `npm test`, each to a log file and judged by its exit code (never through
`tail` in an `&&` chain); `npm run build`; the pairs of pictures on both presets; the budget table; the trial bake's
table and `npm test` again after it. Before handing back, merge `origin/main` into your branch and run everything
again. Then `reports/agents/<your name>.md`: your first list from your own "before" pictures; item by item what
became of it (done, with the pair's names; or left, and why); sources and confidence for each thing drawn; what
changed in the solid town; `bake:diff`'s table; budget and load on both presets; handoffs; what is left; and anything
the owner must decide, each with your recommendation (build your recommendation; do not wait for an answer).
