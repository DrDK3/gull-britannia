# Brief: agent `noss` (the owner's message of 15 December 2026, second; backlog O-60)

Read `CLAUDE.md` first, then `reports/agents/briefs/dec14.md` (the rules of the machine, the sources you may fetch,
how to verify and how to hand back: all of it binds), then this.

## What the owner said

> "Please make Noss historically accurate and improve graphic fidelity of cranes etc."

The owner knows the river. Noss is the east bank north of the Higher Ferry, opposite Old Mill Creek: in June 1967 it
was the Dart's shipyard, at work (Philip and Son, there from 1918 to 1999; the firm's name is a trade name and is not
drawn anywhere). The play area reached it on 14 December, so a gull now flies over it and lands in it, and what was
drawn to be seen from a mile off is seen from ten metres. Two things are asked: the yard as it was, and its plant
(the cranes first, and everything like them: sheerlegs, derricks, staging, slips, winches) drawn as machines and not
as blocks.

## What is there now

- `src/render/sandquay67/plan.ts`: `NOSS_SHEDS` (three bays along the quay, a wing, the south shed, stores, a hut),
  `NOSS_GROUND`, `NOSS_SLIPS` (one slip, guessed in place, with `NOSS_HULL` on it), `SHEERLEGS`, `NOSS_CRANES`,
  `NOSS_JETTY`. `src/render/sandquay67/index.ts`: `nossYard` and `gabled` draw them. **A crane today is a base box, a
  box 1.2 m square for a tower and a slab for a jib; the sheerlegs are three cylinders.** That is what the owner saw.
- `docs/1967/creek.md` ("Noss: the sheet against the picture") and `docs/1967/sandquay.md` ("Noss: what is drawn, and
  how sure"): the lead's reading of the six-inch sheet of about 1960 and the earlier research, with what is guessed
  and what is not drawn (the quay's sidings, the sheet's "Slips" by Lower Noss Point, the L-shaped building on the
  bank, a ship alongside, and the brick hall `noss-philip-hall`, which may be later than 1967).
- `LATER_AT` (`src/gull/view/era1967.ts`) takes out today's building on Noss Creek's mud; `NOSS.look` paints the
  lesser buildings; the 1967 layout's area `noss-works` is the cinders. `tests/gull/creek67.test.ts` holds it.
- Sandquay's yard at work (`APRON_WORK`, `YARD_WORK`, `yardAtWork`) has a mobile crane and a derrick drawn with a
  lattice `jib()` of two chords: better than Noss's, still thin.

## One picture, read for you

`britainfromabove.org.uk` has one air photograph of the yard: **EPW024184, "The Philip & Son Ltd Shipyard, Higher
Noss Point, 1928"**. The page is `https://britainfromabove.org.uk/en/image/EPW024184`; the picture at 580 pixels is
`https://britainfromabove.org.uk/sites/all/libraries/aerofilms-images/public/580w/EPW/024/EPW024184.jpg` (the page
names the `www.` host for it, which this machine refuses: ask the host without `www`). Look at it yourself before
anything else. It is taken from over the river, looking north-east. What the lead reads in it (1928, so thirty-nine
years early: forms, not the plan of 1967):

- A long straight quay wall of masonry along the river, the whole length of the works, with lighters alongside.
- At the north-west end, on the point, **one tall mast with a long raking lattice jib** (a guyed derrick, the mast
  some three times the height of the sheds' eaves), and beside it **a steel hull on a building berth in the open,
  inside a forest of staging uprights**, lying roughly along the shore.
- In the middle, the works: **a group of gabled sheds whose gable ends face the river**, their ridges running back
  from the quay. The largest is at the south-east end, pale-roofed (sheeting), with tall doors in the gable towards
  the quay; lower bays with darker roofs step away from it to the north-west, and one tall narrow gabled building
  stands behind them. (The game draws three bays lying *along* the quay. Check this against the sheet before you
  believe either.)
- South-east of the works, trees and a garden, then **long black timber sheds up the bank** by the railway, which
  comes round the head of Noss Creek on its embankment behind the yard.
- At the south-east end, by the water: **a wooden vessel in frame on a second berth**, a short pier with a small
  steamer alongside, and a pale rectangular hard or grid on the foreshore.
- Behind everything, Noss Creek at high water, a raw pale bank across it, and the hanging woods.

Other pictures worth asking the same site for (search `https://britainfromabove.org.uk/en/search?keywords=...`):
EAW007575 and EAW007576 ("Dartmouth Harbour ... 1947", from the north-west and from the south-east) and the
College's of 1928 (EPW024208 to EPW024217), any of which may have Noss in the distance. Wikipedia's "Philip and Son"
rate-limits: one request, spaced out, and do not chase a refusal.

## What to do

1. **From the record first.** The six-inch sheet of about 1960 and the 25-inch before it (`maps.nls.uk`, read as
   `docs/1967/creek.md` says, through `tools/kingswear/sheet.py`), the photographs above, the firm's history
   (Wikipedia; `www.dartharbour.org`; `www.nationalhistoricships.org.uk`, `paddlesteamers.org`,
   `www.simplonpc.co.uk` and `www.kingswearcastle.org` for vessels built or repaired at Noss in the 1960s, which
   say what lay on a berth or alongside in 1967). Settle, each with a date and a confidence: the quay's line in
   about 1960 against today's shore; every building of the works, which way its ridge ran, how many bays, its
   cladding and doors; where the building berths and slips were and how many; **what the cranes were** (the derrick
   on the point; the fixed sheerlegs of the shipwright's memoir, said to lift 100 tons; any travelling crane on
   rails along the quay or beside a berth; a steam or diesel crane on the sidings), where each stood and roughly
   how tall; the jetty; the sidings and their junction; the timber sheds; whether the brick hall stood. Write it
   into `docs/1967/noss.md` (a new page; point `creek.md` and `sandquay.md` at it), with a table of what is
   verified, estimated and assumed. Where the record runs out, say so and draw the plausible thing of the period.
2. **The plant, as a kit.** Make the yard's machines from parts a player recognises at ten metres, in one place
   others can call (a new file beside `sandquay67`, or a folder of its own; say where in your report):
   - a lattice tower and a lattice jib with four chords and their bracing, the jib's foot pins, a head with sheaves;
   - a machinery house or cab with windows, a door, a roof, a slewing ring under it and a counterweight behind;
   - luffing and hoist ropes, a hook block and a hook, a load where it helps (a plate, a frame);
   - a derrick (mast, boom, guys or stiff legs, a winch at its foot), the sheerlegs (two legs, the back leg, the
     tackle at the head, feet and pins on the quay) and a travelling crane's portal on rails, as the record has them;
   - the berth's things: staging uprights and planks round a hull, shores, launching ways down to the water, a plate
     rack, a timber stack, a hand winch and a capstan, bollards, ladders down the quay wall, fenders.
   Paint as a yard has it: red oxide, black, grey, rust where water lies, a yellow hook block. Roughness says what
   shines (`CLAUDE.md`, "A matt surface takes no mirror of the sky").
   **What is drawn must be what is solid.** A tower, a cab, a mast, a sheerlegs' leg and a jib a gull can stand on are
   solid through the scenery's lists or as posts (`sceneryLists`, `gatherPosts`, `HARD_POSTS`; a raking jib as a
   chain of short boxes, as the tank's gun is: `gunMover` in `src/gull/game/tankPatrol.ts` shows the idea, and the
   cruiser's plan, `src/gull/game/cruiser.ts`, shows a plan that both the bake and the drawing read). Ropes, hooks,
   bracing, handrails and ladders are drawing only, in a mesh that casts no shadow. A gull should be able to land on
   a jib's head and on a cab's roof and find something under its feet: fly it there in a test.
   **Count the cost.** One crane near to may be a few thousand triangles; from across the river it must be a few
   hundred (a plain shape beyond a distance, as the cruiser has, or one merged mesh with the fine parts left out on
   the lower preset; the solid shapes are the same on both presets). Measure `node tools/budget.cjs` at
   `s17_noss_river` on both presets before and after, and run `npm run e2e -- --only budget`.
3. **The yard, by the record**: the quay wall as a wall (masonry, coping, bollards, ladders, fenders); the works'
   sheds as the sheet and the photograph have them (ridges, bays, big doors, sheeted roofs, the dark bays and the
   pale one); the berths where they were, one with a steel hull in red lead inside her staging (no real ship's name
   on her), ways running into the water; the black timber sheds on the bank; the sidings as rails in the cinders;
   the jetty. If a ship lies alongside fitting out, she is a lying vessel (`FIXED_AFLOAT_1967`,
   `src/gull/view/river1967.ts`) of a kind the firm built in the 1960s, with no name of a real ship, solid through
   the scenery's lists.
   The ground is today's and the quay line of 1960 is some 25 m inside today's shore at the slip. Change the
   ground only if the pictures cannot be made right without it, and then in every place the ground is made
   (`CLAUDE.md` names them for the Boat Float and for Kingswear's formation: the drawn scene, the physics' ground
   where there is one, and the tests' real town in `tests/fabric/realData.ts`).
4. **Sandquay's two cranes** (the mobile crane and the derrick of `yardAtWork`) may be redrawn with the kit **as
   drawing only, their solid shapes and posts exactly as they are**, so that nothing of File 4 moves and Sandquay
   needs no bake. If a solid shape would have to change, leave that crane and say so: Sandquay is agent
   `sandquay`'s, later. Kingswear's wharf is agent `kingswear6`'s: make the kit easy for them to call and leave the
   wharf alone.
5. **Only if time is in hand:** three or four men of the yard at work by the berth, as a fixed plan on its own
   stream after the checkpoints' (`CHECKPOINT_GROUP` is 6,000,000; the next group is 7,000,000), the same on both
   presets, answering a gull as ordinary people do. `tests/gull/lookouts.test.ts`, `folkBand.test.ts` and
   `permits.test.ts` count the fixed plans from the list's end and will need the new count. Otherwise leave it in
   "what is left".

## What binds you here (beyond `CLAUDE.md`)

- **Solid things are a bake, and the lead bakes.** Noss is inside the 'creek' and 'hill' grids. Do a trial bake as
  `dec14.md` says, put `bake:diff`'s table in your report (expect changes only at Noss; if Sandquay shows one, you
  moved something of File 4's), restore the grids and do not commit `public/geo/collision*`.
- **The air over the river.** The jets fly the river's line past Noss at 44 m and want 10 m clear; a helicopter
  passes at 84 m and stands off Sandquay; a mast top on the moorings stays under 26 m. Say each crane's height in
  your report and run `tests/gull/jets.test.ts`, `helicopters.test.ts` and `creek67.test.ts` after any change to
  what stands tall. A sheerlegs or a jib over the water must also leave the moored boats their circles
  (`tests/gull/afloat.test.ts`: every swinging boat is taken right round her buoy; Noss has 33) and a ship alongside
  must lie clear of them all.
- **The railway behind the yard** is the trains' (`src/gull/game/trains.ts`): find how far north the running line is
  driven, and keep every solid thing 2.5 m from its centre line to 4.2 m above the rail (`reports/agents/trains.md`).
  Sidings in the yard are scenery: rails drawn, nothing runs on them.
- **No building is renumbered**; the standing crowd and the benches move only where you worked
  (`tests/gull/streams.test.ts`); both presets have the same solid things; the woods' plan loses a tree only where a
  shed or a berth stands (`nossShedAt`, `treelessAt`).
- **No trade name and no real person's name** on a shed, a board or a hull. A board may say what the place is
  ("NOSS WORKS", as the sheet letters it).
- A shader that does not compile draws nothing and says little: look at a picture after any shader edit.

## How to show it

Before and after, on both presets, at 960×540: the yard from over the river looking north-east at about 60 m (the
photograph's own view, to lay beside it); the quay from 15 m; one crane from 10 m at the height of its cab, and from
its jib's head looking down; the berth and the hull from the ground; the whole from the College's side of the river
(the far view, for the plain shapes); Sandquay's mobile crane from the apron. Put them in `docs/screenshots/noss/`.

## Hand back

`reports/agents/noss.md`: for the owner first, in plain words: what the record says the yard was in 1967, what is
now drawn, and what is an estimate. Then what changed, where the kit lives and how to call it, each crane's height
and what is solid of it, how it was verified with numbers (commands, exit codes, the budget's figures before and
after), the trial bake's table, every `// handoff:`, what is still wrong, and what one photograph from the owner
would settle.
