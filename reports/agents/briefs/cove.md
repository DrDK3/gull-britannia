# Brief: a town worth exploring, the pilot district (agent cove; O-130, the owner's Phase 3)

The owner's message of 29 December is in `reports/agents/briefs/o128-owner.md`, word for word. Read all of it first.
Yours is the heart of **Phase 3**: "The town is beautiful and rewards looking more than doing. Free flight already has
a survey, a field book, daily orders and weather. **Do not add another collection. Make places rewarding.** build one
pilot district: Bayard's Cove and the lower town."

What is not yours, from the same phase: the title's and the end sheets' papers ("fewer papers": agent `landfall`,
later); the town read from above as an even grey mass (agent `limewash` has the houses' paint in hand) and the white
gull lost against pale things (the camera's agent, later): but you **measure and report both in your district**, with
pictures, since you will be looking at it harder than anyone; and the exercise built from File 7's run (the lead).

## What the owner asks of the district, in their words

- "Three discoveries found by curiosity and not by a marker. Each has something to notice, something only a gull can
  do, and a small change in the world as the reward."
- "One local story told through what people do and what is left lying about. Keep fact and invention apart in
  SOURCES.md, and list anything I should check locally."
- "Guidance through design: use light, colour, movement and sound so that a player is drawn from one place to the
  next."
- "Sound as geography: give the O-127 agents a list of what each place should sound like, which sounds should draw
  the player on, and which cues matter to play."

## The ground

The district is the water's edge from the fort to the Boat Float and the streets behind it: Bayard's Cove Fort
(`src/render/bayards.ts`; the place `bayards-fort` at (−296, 8)), the cove's quay and the two Custom Houses
(`bayards-cove`, (−318, 62)), the Lower Ferry's slip (−296, 104), Lower Street, Newcomen Road and Higher Street
behind, and north along the South Embankment as far as the station and the Boat Float (`src/gull/game/places.ts`
has every name and point). Read `CLAUDE.md` on each before you plan anything there: "Bayard's Cove Fort is a wall
round a yard", "The two Custom Houses' fronts are geometry, and File 1 happens in front of them", "A listed house is
one line in a table", "Dartmouth station is the booking office of 1967", "The Boat Float is a plan", "A ferry's queue
waits above high water". File 1 plays on this ground (its table, its sentry, Mrs Pascoe's sill, the fort's parapet),
File 5 visits the sill, File 6 Mrs Pascoe: **no file's sight line, perch, route or timing may change**, and what you
add is free flight's own unless your design says why a file should have it too.

Research: `docs/1967/` (the landmarks audit, the old town, the layout) and `research_notes/` have what is known of
the cove in 1967 and what was guessed. You may read the pages `britishlistedbuildings.co.uk` and `dartmouthplan.org`
serve (one request at a time, two seconds apart, a generic client name, nothing copied: read for what each thing is).
A site that refuses is left alone.

## What to build, in this order

1. **The design, on one page, first**: `docs/design/cove.md`, committed and pushed before you build. For each of the
   three discoveries: what there is to notice (and from where a curious player would notice it: say the approach,
   the height and what draws the eye or the ear), the thing only a gull can do (perch where nobody can stand, go
   through a gap, drop, take, call, foul, ride, be mistaken for another gull: use what `gull.ts`, `items.ts` and
   `mission.ts` already have), what happens, and **the small change in the world** that stays (it is saved: a player
   who comes back finds it so; say how it is stored and that no saved progress is lost: `src/gull/app/` progress).
   No marker, no pin, no line in a book, no counter, no medal, no entry on any sheet: a discovery is known by the
   world having changed. Mother may say one dry line, once, through `Mission.say`. The three should differ in kind
   (one of looking, one of nerve, one of patience, say) and the second should be findable from the first by
   something seen or heard from where the first ends: that is the guidance the owner asks for.
2. **The sound list, second, because the sound's agents are waiting for it**: `docs/design/sound-geography.md`. For
   every place of your district, and in a coarser table for the rest of the town's named places: what it should
   sound like (the bed and its two or three telling sounds, by time of day and tide where that matters), **which
   sounds should draw the player on** (heard from the last place, placed at the next: a bell, a wireless at a
   window, a winch, a kettle, a dog), and **which cues matter to play** and must never be masked. Say what the game
   already has (`src/gull/app/sound/`, `tests/gull/soundPlaces.test.ts`, `stagePlaces.test.ts`; `CLAUDE.md`, "The
   sound has a stage") so the list asks only for what is missing. You make no sound yourself; the list is the
   deliverable, and the lead passes it on. Commit and push it as soon as it is written.
3. **The local story**: one, small, told with no word of text that must be read to follow it: what two or three
   people of the cove do through a day (the street's people have natures and places: `townsfolk.ts`,
   `src/render/period/crowd.ts`; a person with a fixed plan is the mechanism of `platformFolk.ts` and
   `lookouts.ts`), and what is left lying about (a dozen things at most, drawing only where they can be, named in
   `notSolid` or on a file's own ground as props). It should be about the occupation as the game tells it (dry,
   humane, bureaucratic; nobody hurt), true to `docs/story/bible.md`, and the discoveries should be its three
   scenes. **Fact and invention apart**: a section in `SOURCES.md` for the district with two lists, what is recorded
   of the cove in 1967 (with the source) and what the game invents; and in your report **a list of what the owner
   should check locally** (they know the town: a doorway, a colour, which house was which).
4. **The three discoveries**, as game logic in `src/gull/game/` (deterministic, DOM-free, seeded) with tests by
   `tests/gull/pilot.ts` (the player's inputs only): each found and done, each change saved and found again on the
   next visit, none shown by any marker, the survey, field book and orders unaffected, File 1's flights
   (`m1pilot.ts`, `strangerFinishes1.test.ts`, `firststarts1.test.ts`, `firststarts2.test.ts`) as they were.
5. **Guidance through design**, in the district: light (a lit window, a lamp, sun on one wall), colour (washing,
   an awning, a boat's paint, a door), movement (smoke, a flag, a flock over the next place, a man who looks up),
   and sound (your list). Fly the district as a stranger from File 1's nest and from the river, on Balanced and on
   Smooth, and show with a strip of frames that the eye is led from the first place to the second to the third.
   Then the two things the owner names: take ten frames from above the district and say, with a number (the spread
   of the roofs' and walls' colour and brightness across the frame), how even and grey it is, before and after what
   you add; and take the gull from the chase camera against the district's pale things (rendered walls, the quay,
   the sky's glare on water) and say where it is lost (the difference in brightness between the bird and what is
   behind it). Mend what is the district's to mend without losing truth (no outline on the gull: the owner had it
   taken off), and hand the rest to the lead as a finding with pictures.

## Rules of the ground

- **You bake nothing.** Anything solid that you add to fixed scenery needs the lead's bake with File 1's, File 5's
  and File 6's flights in hand: prefer what is drawing only, or a prop of free flight's own. Say plainly in your
  report what would need a bake.
- The frame is capped (`budget`, `gate`): count what your district adds at `s05_town_roofs_oblique` and at a view of
  your own over the cove (`tools/budget.cjs`), before and after.
- Every line a player reads or hears: British English, dry, no exclamation mark from Section G, under 140 characters
  on the radio, no key letters, no real person, firm or brand, nothing from a film or a television programme. Run
  `tests/gull/story.test.ts` and `text.test.ts` after any.
- Accessibility: nothing here may need sound to be found (a caption or something seen carries every cue), nothing
  flashes, and everything can be done with the keyboard alone, a trackpad, a controller and by thumb.

## Hand back

`reports/agents/cove.md`: the design as built; each discovery with its test and a strip of pictures (found, done,
the world after); the story in ten lines and where each part of it is seen; the strip that shows the eye led; the two
measurements (the grey mass, the gull against pale things) with pictures; what you added to the frame; the list for
the owner to check locally; what needs a bake; the decisions you took for the owner (D644 to D651), each built as you
recommend and recorded as open; a paragraph for `CLAUDE.md` at the foot. Pictures in `docs/screenshots/cove/`.
