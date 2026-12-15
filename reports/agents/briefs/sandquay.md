# Brief: agent `sandquay` (the owner's list of 15 December 2026, item 2; backlog O-49)

Read `CLAUDE.md` first, then `reports/agents/briefs/dec14.md` (the rules of the machine, the sources you may fetch,
how to verify and how to hand back: all of it binds), then this.

## What the owner said

> "Please ensure Sandquay and surrounding locale is historically accurate."

The owner knows the place. Sandquay is the reach north of the Higher Ferry on the Dartmouth side: the ferry's slip
and its approach, the inn at its head, the yard and its sheds and slips, the hotel, the College's boat sheds and
steps under the College's hill, the road in from Coombe Road and the College's own road, and the hill behind. File 4
is played there (S-197 lies at the yard's berth), so it is also the part of the town a player looks at longest.

## What is there now

- `src/render/sandquay67/` (`plan.ts`, `index.ts`): the yard of 1967 as drawn (`SANDQUAY_BUILDINGS`, `APRON_WORK`,
  `YARD_WORK`, `HARD_POSTS`), with a yard at work since 12 December (decision D48 in `reports/backlog.md`: the
  research has a yacht marina from 1965, and the game draws the marina's own boatyard at work. Read it: it is an
  open decision, and you may be the one who settles what the record says).
- `docs/1967/sandquay.md`: the research so far, with what a photograph would settle. `docs/1967/creek.md` for Old
  Mill Creek and Noss beyond.
- The garrison's things: the guarded post at the road into the yard (`GARRISON_POSTS`), the boom and the picket boat
  (`FIXED_AFLOAT_1967`, `src/gull/view/river1967.ts`), the coastal tanker at Sandquay, the College's boat sheds
  (which still stand in the water: `CLAUDE.md`, "A house at the tide").
- The Higher Ferry, her slip, the queue (`FERRY_QUEUES`, `src/render/period/street.ts`) and PS Duke of Devonshire.

## What to do

1. **From the record first.** The sheets on `maps.nls.uk` (the six-inch of about 1960 and the 25-inch before it),
   the air photographs (`britainfromabove.org.uk`: Sandquay, the Floating Bridge, the College from the river),
   `dartmouth-history.org.uk`, `dartmarina.com`, `www.dartharbour.org`, Wikipedia (Philip and Son, the Higher
   Ferry, Britannia Royal Naval College), the list entries on `britishlistedbuildings.co.uk` for anything listed
   there. Settle, with a date and a confidence for each: which buildings stood in June 1967 and what each was
   (the yard's sheds and offices, the hotel and when it opened, the inn, the cottages, the College's boat houses
   and their pontoons or steps, the coal or fuel berth); the slips and the hard; whether there were marina pontoons
   yet and where; the ferry's slip, its chains' or wires' line and the toll house; the quay walls; the road layout
   and what is today's and came later. Write it into `docs/1967/sandquay.md`, replacing guesses with findings and
   saying plainly what stays a guess.
2. **Then against what is drawn**, building by building, from pictures on both presets at a gull's height and from
   the road. Fix what is wrong: an outline that came later is taken out by its place, keeping every number
   (`LATER_AT`, `src/gull/view/era1967.ts`; `keepNumbers`); a building of 1967 that today's data lacks is one line
   in the plan; a shed's form, a roof, a slip, a wall is drawn as it was. The College's boat sheds standing in the
   water is on the list of known faults: put them on their hard or their piles as the record shows.
3. **The surrounding locale**: the ferry's approach and queue, the inn, Coombe Road's foot, the College's road and
   the hill behind as far as the record goes. Roads themselves are agent `roads`'s (branch `agent/roads`): leave
   the road network alone and hand over anything you find wrong in it.
4. **D48.** If the record is firm that in June 1967 this was a marina with a hotel and no working yard, say so in
   the report with the evidence and what it would take to draw; do not unmake the yard at work on your own. If the
   record supports a yard (repairs, slips, a crane), say that instead, and make the yard's things the right ones.

## What binds you here (beyond `CLAUDE.md`)

- **File 4 is played here and must play the same.** Nothing new stands south of s 77 or nearer the road than c 8
  in the yard; the guards look from the wing's roof to S-197's berth; the gull's ways in (the hatch, the pipe over
  Golubev's desk), the hotel roof where the wheel is delivered, the jetty where the Marshal stands, the perches and
  the literal stranger's route are all fixed points. Before you move anything solid, list File 4's set pieces
  (`src/gull/game/m4.ts`, `m4watch.ts`, the perches) with their coordinates in your scratch notes, and keep 6 m from
  each unless the record forces it; then say so. After any trial bake run `tests/gull/m4*.test.ts`,
  `planprompt34.test.ts`, `strangerFinishes34.test.ts`, `wayin*.test.ts`, `camera.test.ts` and File 6's
  (`m6*.test.ts`: S-197 goes down the river from this berth).
- **The helicopters' station off Sandquay and the jets' line** stay open water and clear air
  (`tests/gull/helicopters.test.ts`, `jets.test.ts`). The tank never comes north of n = 931; its gun's files are in
  `GUN_POLICY`.
- **Solid things**: a change to buildings, quays, slips, sheds, the hard, lying vessels or moorings is a bake. The
  lead bakes. Do a trial bake, put `bake:diff`'s table in your report, and do not commit `public/geo/collision*`.
- **No building is renumbered**, the standing crowd and the benches move only where you worked
  (`tests/gull/streams.test.ts`), the terrace rule's anchors are as they were.
- No real person's name, no trade name on a shed or a hotel: a board says what the place is, not whose.

## How to show it

Before and after, both presets: the reach from mid-river at 40 m; the yard from the hotel's roof; the ferry slip and
the inn from the road; the College's boat sheds from the water. And the sheet of about 1960 described in words beside
each, so the owner can check your reading against their memory.

## Hand back

`reports/agents/sandquay.md`: what changed, what the record says and how sure, how it was verified with numbers, the
trial bake's table, every `// handoff:`, what is still wrong, and what the owner must decide (D48 first), with a
short list of things one photograph from the owner would settle.
