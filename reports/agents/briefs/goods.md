# Brief: Kingswear's yard at work (agent goods)

Read `CLAUDE.md` in full ("Kingswear's trains run on the movers' home, and the line is theirs", "Kingswear's track
is laid by a plan of 1967, not by today's map", "Kingswear's train shed and canopy have air under them", "Kingswear's
footbridge has air under it too", "A passenger vehicle is hollow by a plan, and to be carried off in one loses the
file", "Kingswear's platform 2 lies on a formation that is cut after the roads", "Kingswear's long outlines are
houses on the level, and its goods shed is solid", "What moves is solid through one home: the movers", "A crane is a
plan, and what is drawn of it is what is solid", "Sandquay's yard is at work, and File 4 plays through it", "The
bake takes everything drawn in the fixed scenery as solid", "A cell has two levels, and thin uprights are not cells
at all", "Cars, boats and arms are solid through lists, not through the grids", "The guarded places are
set-dressing with solid towers", "The Air Regiment's jets fly the river's line", "The Air Regiment's helicopters
stand over the river, and their four stations must stay open water", "No boat lies at the railway's two pontoons",
"File 5 has a second crossing", "File 6 ends where its story ends", "A notice is a line of data, and a new one must
change no roof", "Every effect is baked from a model, in takes", "The sound has a stage, and one table says how it
is mixed" and "The radio has a rule" bind every line you write), then `reports/agents/briefs/dec14.md` (the rules
of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is history), then
`reports/agents/trains.md` (the envelope a train sweeps, the timetable as played, the stock, the interfaces),
`kingswear4.md`, `kingswear6.md`, `kingswear7.md`, `station67.md`, `sandquay-o49.md` (the yard at work that is your
model) and `noss2.md` (cranes as plans, men at work, a coaster alongside), `docs/1967/kingswear.md`,
`kingswear-trains.md`, `kingswear-station.md`, `kingswear-third.md`, `kingswear-fourth.md`, `kingswear6.md` and
`kingswear-plan.svg`, and the code: `src/gull/game/trains.ts`, `carriage.ts`, `movers.ts`, `plant.ts`,
`src/render/layout67/plan.ts` (`SIDINGS`, `WAGONS`, `YARD_THINGS`, `LAMPS`, `WHARF_ROAD`, `WHARF_JETTY`),
`layout67/index.ts` (how a stored wagon is drawn today: boxes), `kingswearTrack.ts`, `kingswearRoads67.ts`,
`src/render/landmarks67/kingswearYard.ts` (`GOODS_SHED`, the signals, the box, the water crane),
`src/render/railway.ts`, `src/gull/view/trainModels.ts`, `src/render/period/platformFolk.ts`, `crowd.ts`
(`keepOffTracks`), `src/render/plant/index.ts`, `tools/movers-shapes.ts`, and the tests `tests/gull/trains.test.ts`,
`trainsPilot.test.ts`, `trainShed.test.ts`, `carriage.test.ts`, `platformFolk.test.ts`, `kingswear3.test.ts` to
`kingswear7.test.ts`, `m5pilot.test.ts`, `m6end.test.ts`, `jets.test.ts`, `helicopters.test.ts`. Then this brief.

- Branch: `agent/goods`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D559 to D566. Build what you recommend and record each as open.
- The owner's words, 28 December: **"Please make Kingswear station a working yard."** Before that, of the same
  place: "I really need attention to getting Kingswear and the station correct for 1967 - I also need train
  movement for a provincial station" (10 December); "Train lines are not drawn or configured correctly. The train
  station and platform area are not drawn correctly." (14 December); and, of everything since 24 December,
  "historically accurate additions (British and Russian, civilian and military) with the best graphic fidelity
  available from the outset".

## Why you are here

Kingswear has its passenger trains, their signals and gates, a shed and a canopy with air under them, carriages a
gull can walk into, and a goods yard laid to the plan of about 1960. And the yard is dead. Twenty-one wagons stand
on its sidings as grey and brown boxes, in rakes that never move; the turntable never turns; the goods shed's two
sliding doors are shut; three coal bays, some drums and crates lie about; nobody is at work. The research says why,
and it is right: the wharf closed to freight on 4 May 1964 and goods traffic was withdrawn on 14 June 1965, so the
real yard of June 1967 was idle. The owner has now said what the game's yard is to be: at work.

So the first thing you owe is **the reason, in the game's own history**, and it is not hard to find. A garrison
with a cruiser in the Range, a submarine at Sandquay, a tank, lorries, batteries and a Kommandatura has a railhead,
and this is it. The garrison has had the Western Region reopen the wharf and the yard, the Region's own men work
them as they did until two years ago, and the garrison counts the wagons, in triplicate. That is the game's choice,
as Sandquay's working yard is (decision D48), and it is yours to write down as a decision, with what the real yard
handled when it last worked (find it out: do not take it from this brief) so that the traffic is the right
traffic for this wharf and this branch and only its being there in 1967 is invented.

## Order of work

1. **Research, then a plan on one page.** `docs/1967/kingswear-yard.md`: what came and went here while the yard
   worked (what the wharf's cranes lifted and from what ships, where it went by rail, what the goods shed took,
   what stood on the carriage sidings in summer, what the turntable was for and whether anything still turned on
   it once steam had gone), what wagons and what shunting engine a Western Region branch yard had in the middle
   1960s, how a yard is worked by hand (the shunter's pole, the brake lever, hand signals, the guard's van, a
   loading gauge, a yard crane, a weighbridge, lamps), each row marked verified, estimated or assumed, as the other
   Kingswear notes are, with its source read for what each thing is and no text, plan or picture copied. The
   allowed hosts are few and some refuse: do not chase a refusal. Then one page: what you will build, where each
   thing stands in the yard's own frame, which roads a move uses, and a table of every file that comes near
   Kingswear (File 5 plays at the station at dawn and hides the `railway` group; File 6 has its last train there
   at night; free flight's survey station is on the shed's roof) saying what the yard does in each. A yard at work
   is a daytime thing: at dawn and at night it is lit, quiet and watched.
2. **Wagons worth looking at.** The stored wagons are boxes. Draw the stock the research gives (a steel mineral
   wagon, a wooden open, a van, a brake van with its veranda and stove pipe, and what else the traffic wants: a
   container on a flat, a tank, a bolster, a wagon sheeted and roped) with underframes, axleboxes, buffers,
   couplings, brake levers, strapping, plank lines, chalked destinations and rust, near to and plain far off, in
   the way the carriages have a near model that nothing measures. Loads are seen: coal with a crown to it, crates,
   drums, timber, a sheet with rain in its folds. No company's name, no real wagon's number, no maker's plate.
3. **A shunt, on the movers' home.** A small diesel shunting engine of the Region and a rake that moves: wagons
   drawn from the wharf line, propelled into the shed road, left, fetched; a brake van put on the end; now and
   then a short goods train that arrives from up the line with a van at its tail and one that leaves. This is a
   working of the `Trains` driver (or a driver beside it: say which and why), on the timetable's own clock but
   **on a random stream of its own, so that no passenger train's time moves by a second in any file**
   (`tests/gull/trains.test.ts` and File 6's ending rest on those times), and never across a passenger train's
   path: a move that needs the running line or the crossover waits for the signals as a train does, and the arms
   and discs that govern the yard move for it. Every vehicle is a mover: solid, measured into
   `src/gull/game/moverShapes.json` (`stock`) by `tools/movers-shapes.ts`, and it carries the gull. A gull on the
   rails stops a shunt as it stops a train. A gull in an open wagon, on a sheet or on a van's roof rides; a rider
   on a train that leaves is put off before the tunnel as today (`Mission.offTheTrain`), and nobody is carried off
   in a goods wagon: an open wagon has no doors to shut on anyone. Buffers meet buffers: a coupled rake has no gap
   and no overlap, and a wagon that is to move is no longer a box baked into the grid (the stored wagons are fixed
   scenery today: what moves leaves `WAGONS`, and that is a bake).
4. **The envelope.** A road that a move uses becomes a running road for everybody else: nothing solid within
   2.5 m of its centre line to 4.2 m above the rail, nobody of the crowd within 2.6 m (`keepOffTracks` holds that
   for every Kingswear road already, used or not: check it), no tree, and the wharf road's rails are flush in the
   setts where people and a lorry may be. Add your roads to the table in `reports/agents/trains.md`.
5. **The wharf and the shed at work.** By the research: a crane or two on the wharf from the plans' kit
   (`src/gull/game/plant.ts`: a plan, drawn from the same figures, solid by a list), the coal bays with coal in
   them and a merchant's lorry being loaded by the sack, the goods shed's doors open with a van at its dock and
   parcels on the deck, a loading gauge, a yard crane, a weighbridge and its hut, the shunters' cabin with a
   stove's smoke (`Puffs`), a lamp hut, point levers by the turnouts, a stack of sleepers, a platelayers' trolley.
   A vessel alongside the wharf's jetty only if every clearance holds (the moorings' swings, both ferries, the
   passenger ferry's pontoon, S-197's track, the mast ceiling of 26 m, the helicopter's station off the station
   with nothing but water inside 27 m, the jets' 10 m): if any is tight, leave her out and say so. Everything
   solid is the same on both presets; say for each thing whether it is cells, a post, a list or drawing only.
6. **Men with jobs.** A fixed plan on its own stream, in the manner of `platformFolk.ts` and Noss's ten men: a
   shunter with his pole, the guard by his van, a checker with a board at the shed door, two porters and a barrow,
   the coal merchant's man, the crane's driver, a signalman at the box's window, a lampman, a ganger and his mate,
   somebody with a mug by the cabin door; and the garrison's own: a transport clerk who counts the wagons and
   writes each down, a sentry on the stores who is a bit bored and has found the tea. They are solid, answer a
   gull as the street does, keep off every road, and use the acts the people have. **Another agent, `manner`, is
   remaking how people walk and stand at this moment and owns `src/render/gait.ts`, `idle.ts` and `people.ts`:**
   place your men and name their acts, add no act of your own, and list in your report the acts a yard wants and
   the people have not (a pole swung, a brake pinned down, a flag shown, a lamp held up, a sack on the back) for
   the lead to hand on.
7. **Heard.** A shunt is mostly sound: buffers running up one after another down a rake, a wagon's brake, the
   engine idling and taking up the load, a shunter's whistle and shout, a crane's ratchet, coal into a hopper.
   Made by model as every effect is (`src/gull/app/sound/fx/`), placed on the stage by its table, captioned for
   those who do not hear, and set by measurement (nobody building this can hear: say what you measured). Nothing
   that goes on for ever.
8. **Said and read.** Stencils, chalk and notices are lines of data (`src/render/dressing/texts.ts`): Russian
   only as whole lines, correct, never smaller than the English under it; the joke is the paperwork (a wagon of
   forms, blank; a wagon of forms, completed; RETURN EMPTY) and never the people. One line from Mother the first
   time the gull comes into the yard at work in free flight, through `Mission.say`, under 140 characters, brisk,
   no joke explained, no exclamation mark; after any change to what a player reads, run
   `tests/gull/story.test.ts` and `text.test.ts`. A thing for a gull to do there is welcome if it is small and
   finished (a survey station on the crane's head, a railwayman's sandwich); a new file is not this sitting.

## What must not change

- **The passenger timetable, in any file, on either preset**; File 5's flights and what its guards can see
  (`tests/gull/m5pilot.test.ts` and the stranger's File 5 on their seeds: File 5 hides the `railway` group, so
  decide whether your shunt belongs to that group or to one of its own that File 5 hides too, and stand nothing
  new and solid in its sight lines or on its ground without flying it); File 6's ending; the survey's station on
  the shed's roof; the shed's and the canopy's solids; the garrison's post behind the Steam Packet Inn; the
  eleven people of the platform.
- **You bake nothing.** Fixed scenery that changes (wagons taken out of the grid, cranes, a hut, coal in a bay) is
  baked by the lead after you: list every solid thing you added, moved or took away, with its place, and what
  `npm run bake:diff` should then show, and keep everything inside the Kingswear fine grid's box. Run
  `tools/movers-shapes.ts` yourself and commit what it writes.
- **The frame's caps.** The `budget` suite has two views here (`s06_kingswear_station`, `g2_kingswear_yard`):
  measure both before your first change and after your last, on both presets, and raise no cap without the
  figures and the reason in your report. The yard's step in the game is paid sixty times a second by every file
  that has trains: say what it costs.
- **Other agents' ground:** `windscreen` (the road vehicles' glass: `src/render/period/vehicles.ts`, `geom.ts`;
  if the yard wants a lorry, stand one of the fleet's by a fixed placement and draw no new one) and `manner`
  (above). `latefiles` is at work on Files 6, 7 and 8 under `src/gull/game/`: leave `m6.ts`, `m7.ts` and `m8.ts`
  alone. The vendored `src/render/railway.ts` only where you must, each change marked `// Gull Britannia:`.

## What to hand back

`reports/agents/goods.md`: the research in a paragraph and the decision that the yard works; the plan as built
(a table of every thing: what, where, solid how); the shunt's workings and how they keep clear of the passenger
trains (with the figures: an hour on twenty seeds, the nearest any two came); the stock's table as
`reports/agents/trains.md` has it; before-and-after pictures from the footbridge, the platform's end, the wharf,
a gull's height over the yard, at dawn as File 5 has it and at night under the yard's lamps, on Balanced and
Smooth and near to on Ultra, and a filmstrip of one shunt (in `docs/screenshots/goods/`, JPEG, small); the budget
views before and after; tests of your own (`tests/gull/goodsYard.test.ts`: the passenger times as they were;
every vehicle on the rails as drawn; coupled buffers meet; nothing solid and nobody inside the envelope of a road
a move uses; a gull rides a wagon and is put off where a train's rider is; the same on both presets; and the yard
flown by the pilot low under nothing it cannot pass); every new line a player reads or hears; exactly what the
lead must bake; what is left, in the order a player would notice it; your decisions D559 to D566 as open rows for
the lead; every `// handoff:`; and at the foot a paragraph for `CLAUDE.md`.

If time runs short: wagons worth looking at, one shunt that never fouls a passenger train, and six men with jobs,
tested and pictured and pushed, are worth more than a wharf of cranes half built.
