# Brief: agent `battery` (the owner's list of 15 December 2026, item 7; backlog O-54)

Read `CLAUDE.md` first, then `reports/agents/briefs/dec14.md` (the rules of the machine, the sources you may fetch,
how to verify and how to hand back: all of it binds), then this.

## What the owner said

> "Install historically accurate Russian surface to air missile batteries in strategic locations."

Two words carry it: *historically accurate* and *strategic*. The game is June 1967, so the battery is what the Soviet
air defence forces fielded then, laid out as they laid it out; and it stands where a garrison holding this harbour
would put it, in plain view of a gull.

## What to find out first (`docs/1967/sam.md`)

From Wikipedia (space your requests out; a guessed title that is refused is not chased) settle, with a date and a
confidence for each, and say which figures are from memory:

- **S-75** (the Dvina, Desna and Volkhov of 1957 to 1961): the launcher on its cruciform base with one missile on
  the rail, the two-stage missile's length and fins, the six launchers in a ring about the fire-control radar's
  vans, the trough aerials of that radar, the early-warning radar on its mast beside it, the transloaders on their
  lorry-drawn trailers, the revetments and the looped track between the pads, the generators and cabins. Sizes of
  each, the ring's radius as built, what a site looked like from the air.
- **S-125** (the Neva, in service from 1961): in June 1967 its launcher carried **two** missiles (the four-rail
  launcher came later: check the year and say so), four launchers about its own radar cabin and aerial post, its
  low-level search radar. Sizes.
- What else an air defence troop of that year would stand beside them and what would be too late (the tracked
  systems of the later sixties are marginal for June 1967: say which and why, as `docs/1967/helicopters.md` does for
  the Ka-25 and the Mi-8).
- Colours and markings: plain green, no invented insignia beyond what the game already paints (the tank's number and
  lozenge are the model: `src/render/period/vehicles.ts`).

Nothing is copied into the repository: read for what each thing is, then draw it.

## Where (propose, with a picture of each from 60 m up, then build)

Three places at most, chosen on the ground as the game draws it:

1. **A full S-75 site on open high ground** inside the play area (`PLAY_BOUNDS`, `src/gull/game/playArea.ts`): the
   top of Dartmouth's hill, where the flight area was extended on 14 December, is the first place to look. The ring
   may be drawn tighter than life if the field is small: say by how much.
2. **An S-125 troop low down, where it guards something**: the submarine's reach, the College, or the harbour mouth.
   Coronation Park's open grass is a candidate; so is the ground above Kingswear. Check each against the list below
   before you fall for it.
3. A third only if it earns its place in a stranger's first ten minutes.

Before choosing, write down every fixed point near each candidate: each file's ground and perches (`src/gull/game/m1.ts`
to `m7.ts`, `parade.ts`, `free.ts`'s survey stations), the tank's long and short rounds (`TankPatrol.sweep`), the
foot patrols, the bandstand, the lookouts, the garrison's posts (`GARRISON_POSTS`), the helicopters' stations and
the jets' line. Keep 10 m from each, and out of every sight line a file's guard reads (Files 3, 4 and 6 have long
ones: `CLAUDE.md` names them).

## What to build

- **One plan, drawn and solid from the same figures**, in the manner of `src/gull/game/cruiser.ts` or
  `src/render/railway.ts`'s shed: launchers, missiles on their rails, radar cabins and aerials, vans, trailers,
  revetments, the wire. What a gull can stand on is solid (a launcher's base, a cabin's roof, a van, a revetment);
  rails, aerial elements, cables and wire are drawing only; masts and whip aerials are posts (`gatherPosts`). A
  missile on its rail is solid as boxes along it, as the tank's gun is (`gunMover`'s way of placing them is the
  model), so a gull can land on one.
- **The ground.** A pad that needs levelling is a rule for the ground, and the ground is made in two places
  (`src/render/dart.ts` and the tests' real town, `tests/fabric/realData.ts`): a new rule goes in both. Prefer ground
  that needs none. Trees in the way are the woods' plan's (`src/render/trees.ts`): taking one out is a bake and, by
  the castle, File 6's sight lines.
- **The people's plans must be told.** The standing crowd, the walkers, the benches and the dressing do not know a
  thing the map has no outline for (`standAt`, `src/render/population.ts`; `tests/gull/monuments.test.ts` is the
  model test). Nobody stands in a revetment; no bench moves anywhere else (`tests/gull/streams.test.ts`).
- **A crew, if it reads**: two or three of the garrison by a fixed plan in the lookouts' pattern
  (`src/render/period/lookouts.ts`), the same on both presets, on no shared stream. They answer a gull by pointing or
  saluting. A samovar on the generator is in keeping.
- **Movement, if cheap**: the search radar's aerial turning (drawing only, by the mission's clock, standing still
  under reduced motion). The launchers do not fire and do not follow the gull: the tank already shoots chalk, and
  one such joke is enough. If you think they should follow the jets, say so in the report and leave it unbuilt.
- **Words**: a board at the wire, bilingual, in the garrison's voice, through `src/render/dressing/texts.ts` (every
  Cyrillic line a key of `RUSSIAN` with its meaning; say how sure you are of the Russian). A new wall piece or board
  goes in the lists that give the terrace rule no anchor (`CLAUDE.md`, "A notice is a line of data"). One line from
  Mother the first time a gull comes near in free flight, said through `Mission.say` (the cruiser's line in
  `src/gull/game/free.ts` is the model). The joke is the paperwork: a battery that cannot be laid on anything smaller
  than a bomber, and has a form for that.
- **The budget.** A plain far shape beyond a few hundred metres (a `THREE.LOD`, as the cruiser has), and the
  `budget` suite's caps hold on both presets (`docs/perf/budget-after.md`). Say what each site costs in triangles
  near and far.

## What binds you here (beyond `CLAUDE.md`)

- Solid scenery is a bake, and the lead bakes: do a trial bake, put `bake:diff`'s table in your report, and do not
  commit `public/geo/collision*`. After the trial bake run the scripted flights of every file within 300 m of a
  site, `tests/gull/jets.test.ts`, `helicopters.test.ts`, `tankPatrol.test.ts`, `camera.test.ts` and
  `photographs.test.ts`.
- No building is renumbered; the 58 vehicles, the kerbs' cars and the 300 walkers are seeded picks over the roads,
  so touch no road.
- Agents `roads`, `contour`, `kingswear6`, `motors` and `sandquay` may have changed the ground you are looking at:
  start from `origin/main` as it is when you begin and read their reports in `reports/agents/`.
- A test, `tests/gull/battery.test.ts`: the plan's figures against the record's, nothing hanging in the air, a gull
  flown by the pilot from the nearest perch to stand on a launcher, nobody standing inside the wire, clear of every
  fixed point above.

## How to show it

Each site from 60 m up and from the nearest road, both presets, by day; one at File 6's dusk if a site is in its
view. Beside each, a line saying what the record has and what is drawn tighter or guessed.

## Hand back

`reports/agents/battery.md`: what was built and where, what the record says and how sure, the trial bake's table,
the cost in triangles, how it was verified with numbers, every `// handoff:`, and what the owner must decide (the
places first).
