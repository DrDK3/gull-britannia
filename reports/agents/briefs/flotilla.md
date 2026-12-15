# Brief: agent `flotilla` (the owner's list of 15 December 2026, item 10; backlog O-57)

Read `CLAUDE.md` first, then `reports/agents/briefs/dec14.md` (the rules of the machine, the sources you may fetch,
how to verify and how to hand back: all of it binds), then this.

## What the owner said

> "Please have fishing boats moored alongside historically accurate Soviet patrol vessels in Kingswear and
> Dartmouth."

The picture wanted is the occupation's everyday: a grey patrol vessel at the quay with the town's crabbers lying
next to her, pots on the deck of one and a gun under canvas on the other. One such group on each side of the river,
where a stranger sees it in their first minutes.

## What to find out first (`docs/1967/patrol.md`)

From Wikipedia (space your requests out; a guessed title that is refused is not chased), with a date and a
confidence for each and a plain note of which figures are from memory:

- The small Soviet patrol vessels in commission in June 1967 that could lie in a harbour this size: the small
  submarine chasers of the late fifties (about 42 m), the larger ones of the late forties (about 52 m), the wooden
  torpedo boats and what was built on their hull, the border guard's craft. For each: length, beam, draught, the
  silhouette (the bridge, the mast and its lattice, the guns and where they stand, the rocket throwers forward, the
  depth-charge racks, the funnel or its absence), the paint. Say which came too late for 1967 and why, as
  `docs/1967/helicopters.md` does for its machines.
- Choose **two types** that differ plainly in outline, and say why those.
- The town's fishing boats of 1967 are already researched (`docs/1967/` on the moored fleet; `fleet67.ts` has the
  crabber and her kin): use those.

The names and numbers painted on them are invented, in the manner of S-197 and «Протокол» 412. Nothing is copied
into the repository: read for what each thing is, then draw it.

## Where

- **Kingswear**: alongside the railway's wharf or its timber jetty (`WHARF_JETTY`, `src/render/layout67/plan.ts`).
- **Dartmouth**: alongside the Embankment's wall, away from the station's two pontoons and their rings
  (`LANDINGS_CLEAR_1967`, `NO_BERTHS`; the jetty and the covered pontoon are to be redone for 1967 by another agent:
  keep 30 m from them).

At each, the patrol vessel lies to the wall and two or three fishing boats lie alongside: outside her, or ahead and
astern on the same wall, whichever the water allows. Propose each place with a picture from 40 m up before
building.

## What to build

- **Lying vessels** (`FIXED_AFLOAT_1967`, `src/gull/view/river1967.ts`; drawn in `src/render/afloat/lying1967.ts`
  or a file of their own), solid through the scenery's lists with shapes measured from the drawn models
  (`src/gull/view/solidShapes.ts`) or from a plan as the cruiser is (`src/gull/game/cruiser.ts`): a gull lands on
  the deck, the wheelhouse, a gun's shield, a boat's pots. Masts are solid as the steamer's is; rails, aerials,
  halyards and stays are drawing only. A change here is a bake of the `vessels` list: the lead bakes.
- **Her ensign is flown, not built** (`CLAUDE.md`, "A flag is flown, not built into a model"): the invented naval
  ensign, streaming with the wind as every other does; the fishing boats' as the moored fleet's.
- **She floats.** At the lowest water any file plays at, the patrol vessel has water under her keel where she lies
  (the cruiser's test is the model); a crabber may take the mud at the wall as crabbers did, drawn upright against
  it, and if she does, say so.
- **A plain far shape** beyond a few hundred metres, and the `budget` suite's caps hold on both presets. Say what
  each vessel costs in triangles near and far.
- **Life, if it reads**: a rating on the quarterdeck by a fixed plan in the lookouts' pattern
  (`src/render/period/lookouts.ts`), a line of washing, a kettle's chimney. A board at the gangway in the
  garrison's voice, bilingual (`src/render/dressing/texts.ts`: every Cyrillic line a key of `RUSSIAN` with its
  meaning; say how sure you are of the Russian). The joke is the paperwork between a warship and a crab boat: who
  may cross whose deck, with what form, carrying what.
- One line from Mother the first time a gull comes near in free flight (`Mission.say`; the cruiser's line in
  `src/gull/game/free.ts` is the model).

## What binds you here (beyond `CLAUDE.md`)

Write down every one of these with its coordinates before you place a hull, and keep clear of each by the figure
given:

- **Every mooring's swing** (`tests/gull/afloat.test.ts` takes each swinging boat right round) and the trots'
  surge. Moving a mooring to make room changes the bake's `moorings` list and re-deals nothing else: say so if you do.
- **The river's timetabled boats** (`src/gull/game/riverTraffic.ts`): both ferries' routes and slips, the passenger
  ferry at the pontoons, PS Duke of Devonshire's passage, the Dorothy May. 12 m from any track.
- **S-197's way down the river in File 6** and the Dorothy May's buoy off the castle; **File 5's** steamer, its
  mid-river circle and Kingswear's platform and gate; **File 3's** line from the tower to the Boat Float; **Files 1
  and 2** on the South Embankment; File 6's ferry queue. A file may hide a lying vessel (`hiddenVessels`) only if
  there is no other way, and then say which.
- **The helicopters' four stations** stay open water for 27 m round (one is off Kingswear station, one off the
  Embankment): `tests/gull/helicopters.test.ts`. **The jets** need their 10 m: a mast top under 26 m above datum
  (`MAST_CEILING_ODN`).
- **Kingswear's trains**: nothing solid within 2.5 m of a running road, and the wharf's jetty keeps its own
  clearances (`tests/gull/kingswear3.test.ts`, `trains.test.ts`).
- **The tank's round** along the Embankment and the cars parked nose-in at its rail (`layEmbankmentAprons`): a
  gangway lands on the pavement, off the apron and off the carriageway, and nobody of the standing crowd is moved
  except beside it (`tests/gull/streams.test.ts`).
- Agents before you (`roads`, `contour`, `kingswear6`, `motors`, `sandquay`, `battery`) may have changed the water's
  edge: start from `origin/main` as it is when you begin and read their reports in `reports/agents/`.
- A test, `tests/gull/flotilla.test.ts`: each vessel's figures against the record's, afloat at low water, clear of
  every swing, track and station above on the real town, nothing hanging over her side, and a gull flown by the
  pilot from the nearest perch to stand on each deck.

## How to show it

Each group from 40 m up over the river and from the quay at a person's height, both presets; one picture at low
water. Beside each, what the record has and what is guessed.

## Hand back

`reports/agents/flotilla.md`: what was built and where, what the record says and how sure, the trial bake's table,
the cost in triangles, how it was verified with numbers, every `// handoff:`, what is still wrong, and what the
owner must decide (the two types and the two berths first).
