# Brief: seaplanes on the Dart (agent floats)

Read `CLAUDE.md` in full ("What moves is solid through one home: the movers", "The Air Regiment's jets fly the
river's line, and that line must stay clear", "The Air Regiment's helicopters stand over the river, and their four
stations must stay open water", "No boat lies at the
railway's two pontoons", "The cruiser in the Range is one plan, and the play area is more than one box", "The play
area is four boxes", "PS Duke of Devonshire is one ship, and by day she sails", "The river's vessels are manned by a
plan, and drawn by the street", "A vessel's bow wave is a mesh named `wake`", "A vessel's gear is drawn only close
to", "A marking is painted into the skin it is on, never hung over it", "A flag is flown, not built into a model",
"File 6 ends where its story ends", "What hangs in the air is one material", "Every effect is baked from a model,
in takes", "The sound has a stage, and one table says how it is mixed", "The radio has a rule" and "The river is in
the scene's own light" bind every line you write), then `reports/agents/briefs/dec14.md` (the rules of the machine,
how to verify and hand back: all of it binds; its list of the owner's requests is history), then
`reports/agents/jets.md`, `jets5.md` and `helicopters.md` (how an aircraft became a driver, a policy by file, a warning,
a strike that never ends a file, and a test that flies every slot against the real town: they are your model),
`reports/agents/movers.md` (the worked example of a new driver), `docs/1967/jets.md` and `helicopters.md` (how the
record was kept, and what was from memory), and the code: `src/gull/game/movers.ts`, `jets.ts`, `jetsPlay.ts`,
`helicopters.ts`, `helicoptersPlay.ts`, `riverTraffic.ts`, `moorings.ts`, `fleet67.ts`, `steamer.ts`, `crew.ts`,
`playArea.ts`, `cruiser.ts`, `src/gull/view/river1967.ts` (`FIXED_AFLOAT_1967`, `LANDINGS_CLEAR_1967`),
`era1967.ts` (`moorings1967`), `jetsView.ts`, `helicoptersView.ts`, `heliModels.ts`, `heightCapture.ts` (the
bake's `SKIP`, `sceneryLists`), `src/render/afloat/bowWave.ts`, `src/render/puff.ts`, and the tests
`tests/gull/jets.test.ts`, `jetsFiles.test.ts`, `helicopters.test.ts`, `afloat.test.ts`, `m6end.test.ts`. Then
this brief.

- Branch: `agent/floats`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D567 to D572. Build what you recommend and record each as open.
- The owner's words, 28 December: **"Please have sea planes taking off, landing and mooring up wihin the game -
  develop a natural cadene for flights."** And, standing since 24 December: "Please enrich the game with
  historically accurate additions (British and Russisian, civilian and military) with the best graphic fidelity
  availble form the outset."

## Why you are here

Nothing in the game leaves the water for the air or comes down on it. The air has the Air Regiment's jets down the
river's line and its helicopters over four stations; the river has its moorings, its ferries, the steamer, the
garrison's flotilla and S-197. The owner wants the thing between: an aeroplane that alights on the river, taxies to
a buoy, lies there, and goes again, often enough to be met and not so often, or so regularly, that it is a
clockwork toy.

Three things in the owner's sentence, and each is a piece of work:

1. **Taking off and landing.** An alighting is a long flat approach, a touch, a plume, a run that slows; a take-off
   is a long run that only slowly becomes flight. Each wants several hundred metres of open water in a straight
   line into the wind or along the stream, and this river is full of boats.
2. **Mooring up.** An aeroplane on a buoy is a boat with wings: she swings to the stream and the wind, a launch
   comes out, people go ashore, and a gull will want to stand on her.
3. **A natural cadence.** Flights that read as somebody's day: by the hour, the light, the tide and the weather;
   uneven; sometimes late; sometimes sent round again; never two at once; and none in a gale, a mist or the dark.

## Order of work

1. **The record first: `docs/1967/seaplanes.md`.** What flying boats, floatplanes and amphibians were flying in
   June 1967, British civil and military and the Soviet Navy's, which of them a harbour of this size could have
   seen, and each one's figures (span, length, how she sits, her run to unstick and to stop, her approach speed,
   her engines' note, her crew), every row marked verified, estimated or from memory, as the jets' and the
   helicopters' notes are. Say honestly what was already gone by 1967. Then the game's choice (a decision): whose
   aeroplanes these are and why they come here. The garrison has a cruiser in the Range and a Kommandatura that
   lives on paper: a courier with the week's forms is in keeping; so is a British machine with a reason of its
   own. The satire is of the paperwork, never of people. No real unit, no real registration, no maker's name or
   badge drawn; an invented name and number, as the cruiser has.
2. **Find the water, by the plans and not by eye.** The alighting area and the take-off run are lines of open
   water that must stay open: clear of every mooring's swing (the 137 moored boats, 40 of them on single buoys with
   a whole circle each), both ferries' tracks and the passenger ferry's, the steamer's round, S-197's berth, boom
   and channel, the flotilla, the Dorothy May's buoy off the castle in File 6 (every mooring's swing is kept 80 m from her), the cruiser,
   the helicopters' four stations (nothing but water inside 27 m of each) and the jets' line (an aircraft at 44 m
   down the river; a mast ceiling of 26 m). At low water as at high. The harbour between the trots may simply not
   have a run long enough: the Range outside the mouth and the reach above the Higher Ferry are the other
   candidates, inside the play area's boxes. Measure every candidate against the plans in a test before you draw
   anything, and write down the one you chose and the ones you could not use. A taxi from the run to the buoy is a
   path through the same obstacles at a walking pace, giving way to a ferry as a boat would.
3. **The driver.** `Seaplanes` beside `Jets` and `Helicopters` on the movers' home (`reports/agents/movers.md`):
   one machine's whole visit as a chain of states (joining, the approach, the flare and touch, the run-off, the
   taxi, picking up the buoy, lying, slipping, the taxi out, the run, unstick, the climb-out, gone), deterministic
   on the file's seed, the same on both presets. In the air she is the jets' kind of thing (no deck, no solids, a
   swept test for a strike); from the touch to the unstick she is a vessel: solid, carrying the gull, swinging to
   the stream on her buoy as the single-buoy boats do. Her shape afloat is a plan or a measured shape (say which
   and why): a wing is a roof with air under it and is seen from below as its underside, as the train shed's is.
   The buoy and anything else that stays when she is away are fixed scenery, solid through the scenery's lists: a
   bake by the lead, so settle them early and list them.
4. **The cadence** (a decision, and the heart of the request). A timetable that is not a metronome: flights dealt
   by the day's seed into the hours of daylight, more in the morning and towards evening, with gaps that differ; a
   flight is held for a ferry in the run, for the jets or a helicopter (one kind of aircraft is about at a time:
   `JetsPlay.allowed`, `HelicoptersPlay.allowed`), for too little water or too much wind; now and then one goes
   round again; now and then one is late and Mother has a line about it. In free flight a player who stays twenty
   minutes should see one whole visit and the start of another; in a file, one event at most and never in its
   lessons. Write the policy by file as the jets' is written (`JET_POLICY`), with the reason for each file that has
   none: File 5's dawn mist, File 6's night gale and File 9's hunt are the obvious ones. Show the cadence as
   figures: over a hundred seeded days, the gaps' least, middle and most, how many days have none, and that no two
   consecutive gaps are alike.
5. **The gull and the aeroplane.** The rule the player is told must be one sentence, as the helicopters' is. A
   gull in the propellers' disc or struck in the air: a tumble, the beak emptied, the breath gone and one rung
   through `HEAT.strike`, which never ends a file. A gull sitting on the water in the run: the pilot sees it and
   goes round again (once; then she lands long), and that is a thing a player will do on purpose, so it should be
   worth doing. A gull on her wing while she lies at the buoy or taxies rides; when the engines open for the run it
   is blown off behind, unhurt, and is never carried away. Propeller wash shoves, as the jets' wash does. Nothing
   here may lose a file.
6. **Drawn, at the best the frame allows from the outset.** A near and a far form; propellers that are blades at
   rest and discs at speed (and stand still under a disc under reduced motion, as the rotors do); a hull or floats
   that sit in the water at the right line, a wake and a bow wave by the vessels' own mesh, spray at the touch and
   on the run through `Puffs`, water streaming off as she lifts; navigation lights by the jets' round glows; her
   markings painted into her skin; a crew seen in the cockpit, a man on the bow with a boathook at the buoy, and
   the launch that comes out to her with people in it (the vessels' crews are a plan: `crews()`). The drawn
   aircraft joins the bake's `SKIP`. Measure the `budget` views and the `gate` before and after; no new program at
   the title on Smooth.
7. **Heard.** Radial engines idling, opening up, throttled back on the approach; the hull's slap and hiss on the
   run; the launch. Made by model as every effect is, placed on the stage by its table, captioned, set by
   measurement (nobody building this can hear), and nothing that goes on for ever.
8. **Said.** A warning on the plate while one is on the approach or the run, as the jets have; Mother once a file
   the first time; a line when one is sent round. Through `Mission.say`, each under 140 characters, brisk, no
   exclamation mark from Section G. After any change to what a player reads run `tests/gull/story.test.ts` and
   `text.test.ts`. If it is small and finished, one thing for the orders of the day or the survey (stand on her
   wing; watch one in from the castle): not a new file.

## What must not change

- The jets' and the helicopters' flights, the trains', every vessel's round and every moored boat's place; File
  6's ending and the Dorothy May's buoy; no file's pilots or strangers (fly the files your policy touches, with a
  visit forced, as `tests/gull/jetsFiles.test.ts` does).
- **You bake nothing**: the lead bakes what is fixed and solid (a buoy, a slip, a notice board) after you. List
  every such thing with its place and what `npm run bake:diff` should then show.
- Other agents may be at work when you start: the lead's launch text names them and their files.

## What to hand back

`reports/agents/floats.md`: the record in a paragraph and whose aeroplanes these are; the water you chose, with
the clearances measured (a table: obstacle, nearest approach, at low and high water); the driver's states and
times; the cadence in figures; the policy by file; the rule for the gull; pictures of a whole visit as a strip
(approach, touch, run, taxi, buoy, launch alongside, run, unstick) on Balanced and Smooth, near to on Ultra, in the
evening, and with the interface on (in `docs/screenshots/floats/`, JPEG, small); the `budget` and `gate` suites
before and after; tests of your own (`tests/gull/seaplanes.test.ts`: every flight of a hundred seeded days keeps
its clearances on the real town at low and high water; never with the jets or a helicopter; determinism and both
presets alike; a gull on the water sends her round; a gull on the wing is put off and not carried away; a strike
is one rung and never the end); every new line a player reads or hears; exactly what the lead must bake; what is
left, in the order a player would notice it; your decisions D567 to D572 as open rows for the lead; every
`// handoff:`; and at the foot a paragraph for `CLAUDE.md`.

If time runs short: one machine, one honest run of open water, a whole visit that keeps every clearance, and a
cadence shown in figures, tested, pictured and pushed, are worth more than two types and a launch half built.
