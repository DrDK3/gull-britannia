# The Kommandatura's defences round the College (O-72)

Agent `ramparts`, 16 December 2026. The owner: "Please improve Russian defences around BRNC and improve graphic fidelity of the grounds." In the game the College is the Kommandatura, the garrison's headquarters.

## What was wrong (the "before" pictures)

These were taken at 960×540 on the balanced preset, at the start of the branch (`docs/screenshots/ramparts/before-*.png`). The views are listed in `tools/ramparts/mk.cjs`.

- **Nothing said "defended".** The headquarters of an occupying garrison had no gate, no post, no wire, no tower and no gun. Its only soldiers were the five lorries parked before the arcade and the flag on the parade's mast. The garrison's other places all had something: Dartmouth station, Sandquay's yard and the Steam Packet each have a sandbagged post, knife rests and a watchtower.
- **From the river** (the Embankment and mid-stream), the College is mostly hidden by the town and by Sandquay's hill. All that shows is the front's roofline. Whatever is added must therefore stand up against the sky, or on the front's own terrace.
- **From the air** (45 m), the parade ground is an empty grey patch with the mast on it, set in striped lawns.
- **At 1.8 m at the foot of the drive**, the view is of the avenue's trunks. The avenue's crowns are solid in the grids, from the drive's edge to about 12 m off it on both sides, up to about 13 m high, so nothing can stand on the drive's verges.
- **On the parade at 1.8 m**: lawn, a road, the lorries, the arcade.
- **On the playing fields**: plain grass and the long modern building to the west.
- **The terrace** reads as flat white blocks. That is the College's stone, which is not this agent's to change (`college.ts`): it is noted here for whoever has it.

## Research

Sources: en.wikipedia.org only; no text or picture is copied.

- **The twin 23 mm anti-aircraft gun (ZU-23-2).** In Soviet service from 1960. About 4.6 m long, 2.9 m wide and 1.2 m high travelling, and just under a tonne. It is fired from its mount with the wheels taken off to the sides. Two men lay it from seats either side of the guns. This is right for an airborne or motor-rifle unit of 1967. A pit of sandbags round it is the game's guess at a gun set up for a long stay.
- **The 57 mm gun (S-60)** dates from 1950 and needs a crew of seven. It is too big for a lawn and was not chosen.
- **Watchtowers, knife rests, concertina wire and sandbagged posts** use the kit the garrison's posts already have (`GARRISON_POSTS`, agent `garrison`), so the garrison looks like one army.
- **A signals cabin** is a box body off a lorry, set on the grass, with a sectional mast and dipoles. The game's guess.

## The plan (built)

Everything is in one list, `KOMMANDATURA` (`src/render/dressing/kommandatura.ts`), placed by the dressing's plan at exactly the spot asked for, and drawn by `src/render/dressing/build.ts` into the dressing's existing meshes. That adds no draw call.

| Where | What | Solid (baked) | Drawing only / posts |
| --- | --- | --- | --- |
| The gate (west lawn by the drive's foot, beside the footpath and steps) | Sentry box, barrier, sandbagged post, notice board (КОМЕНДАТУРА / THE KOMMANDATURA · THE GATE), flagstaff, knife rest, urn, 9 m of wire | Box, barrier, sandbags, urn | Board, wire, knife's wires; staff a post |
| The parade ground | Watchtowers at its south-west and north-east ends; twin 23 mm gun in a sandbag pit; two sentry boxes before the stair | Towers, pit's bags, mount, seats, boxes | Wheels, barrels, magazines, ammunition boxes |
| Over the river bank (-498, 990) | Watchtower | Tower | Ladder, searchlight |
| The playing fields | Watchtower; gun pit; signals cabin with a 15 m mast; 9 m of wire | Tower, pit, cabin | Mast (a post), dipoles, guys, wire |

- Twelve men, `COLLEGE_GUARD` (`src/render/period/collegeGuard.ts`), are placed by a fixed plan on no random stream, the same on both presets. They are the last of the street's standing people, after the market's.
  - At the gate: a sentry with a clipboard, and a man at the post.
  - On the parade: the gun's layer and loader, two men at the stair's foot, and an officer with a clipboard before the saluting base.
  - A lookout in each of two towers.
  - On the fields: the gun's two men and the signaller.
  - Each answers a gull only by pointing or saluting (`glasses` gives 'lookout', `clipboard` gives 'checker').
- The garrison's loop, which mans every sandbagged post and urn in the town, leaves the estate and the gate to this plan.
- Nothing fires. The guns are manned and laid at 25° on bearing 160°.

**Kept clear of** (all held by `tests/gull/kommandatura.test.ts`):

- the clock tower (20 m), the mast (8 m) and the saluting base (5 m);
- the banners and poles;
- File 6's way up (25 m) and the files' own ground (`KEEP_CLEAR`);
- the cricket field;
- every grounds tree's trunk;
- every road, by 3.5 m from a carriageway's line and 1.6 m from a footway's;
- the tank's sweep, which does not reach the estate.

The jets and helicopters pass far overhead: the tallest new thing is the signals mast, 15 m over the fields at about 86 m above datum.

## Decisions

- **D125, the gate's place.** The avenue's crowns on Prince of Wales Drive are solid in the grids on both verges. A post there would stand inside a tree as the gull meets it. The gate is therefore on the level lawn west of the drive's foot, beside the footpath and steps, and the barrier closes the footpath, not the drive. If the owner wants a barrier across the drive itself, the avenue's first trees must go (a bake), or the barrier must be drawing only.
- **D126, the guns.** The twin 23 mm of 1960 is chosen over the 57 mm (it fits the period and a unit's lawn). It is sandbagged and manned, and it never fires. The signals mast is 15 m.
- **D127, the men.** There are twelve, all of the garrison's look: four with clipboards or field glasses who only point or salute. None shoos, chases or raises the alarm, because the estate is not a file's ground. The owner may want the alarm when a file comes here.

## Left

The grounds' fidelity (brief item 4: the parade's markings, edges, the drive's lamps and kerb, beds, pitch marks, a pavilion, seats) is in the report's "left" list unless done after this note.
