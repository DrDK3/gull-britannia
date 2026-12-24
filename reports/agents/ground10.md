# The tenth review's ground (agent `ground10`, 24 December 2026)

Brief: `briefs/ground10.md` (B-10, B-11, B-12, B-13 and what was left of B-16). Branch `agent/ground10`, from `lead/b10` at
6361772. All five items are built. No bake is committed. Pictures, before on the left and after on the right, on both
presets: `docs/screenshots/ground10/`.

## Item by item

| Item | What it is now | Solid |
| --- | --- | --- |
| B-11, Fore Street's wall | One raking line over 76 pieces: every piece ends at the height the next begins (`rakeOf`: the bank's level smoothed over 5 m each way, never under the pavement as drawn). The string course, the parapet and its coping rake with it. Squared stone on the wall's face, rubble on both faces of the parapet, an end face at the wall's two ends only. The face has not moved in plan. | Yes: **bake** |
| B-13, the foot of Fore Street | The shards were the **ground**, not the pavement: points of the 4 m grid between Fore Street and Church Hill stood at Church Hill's level, 3 m up, and `RoadNetwork.clearStrips` clears the ground off carriageways and not off pavements. Four points are cut by name (`FORE_STREET_CORNER`), and the corner and the strip along the house's foot are flagged (`fore-street-corner`). | Yes: **bake** |
| B-16, the toll board | On the driver's left coming down to the slip, (-247.5, 953) for (-240.7, 943): more than 3 m clear of the car's box and of the line to it from the ferry, off every road, clear of the queue and of the tank's sweep. File 5's car has not moved. | Its two posts: **bake** |
| B-12, the hill behind the Yacht Club | Five pieces of garden paint, two ways and a hedge (`HILL_LINES`), after the walls' lines on the sheets of about 1904 and 1960. | No |
| B-10, paving joined to nothing | 225 patches (5,001 cells of 2 m, about 20,000 m²) are grass (`grassLoosePatches`). They came from the yards' rule (level ground within 4 m of a house), not from the satellite picture, so `drapeDrawn` was left alone. | No |

**Where the wall is more than 0.15 m from its old height** at a piece's middle: 52 m along (+0.23), 56 m (+0.18) and 62 m
(+0.16). There the pavement was drawn over the old top, and the brief's two limits cannot both hold; the pavement's won (D242).

**Triangles.** The 1967 landmarks: 65,648 before, 54,506 after the wall (11,142 fewer: the old stones were quads). That
count is the real town without the train. Nothing else adds a triangle. The ground's shader reads no more textures; the
hill's lines are nine distances to a segment, worked only inside a box of about 78 by 69 m.

## Commits that want a bake

One bake after merging covers them all.

| Commit | Where to expect changes |
| --- | --- |
| "Fore Street's wall climbs in one raking line" | Kingswear, (72, 82) to (152, 134) and on along the wall: tops by up to about 0.25 m |
| "The corner at the foot of Fore Street cut…" and "The corner's last bank cut…" | Kingswear, about (41 to 52, 52 to 64): the ground, the sandbags |
| "The Higher Ferry's toll board…" | Dartmouth, (-247.5, 953) and (-240.7, 943): the `posts` list and the board |

I know of no test that disagrees until the bake; I ran those named below, not all of `npm test`. The scripted flights
read the baked wind, so the full run belongs after the bake.

## Interfaces

- `retainingWall(lines, ground, street?)` returns `WallPiece[]`: `rake` (the top at the two ends), `first`, `last`.
- `KIT_FACE.block` (`src/render/landmarks.ts`): the rubble at 2.2 times its size, for a wall read from afar. The rubble
  alone faded to plain grey by about 70 m.
- `buildGroundMask` takes `paths`; `groundMaskFromData(d, loose?)` hands back each patch it took.
- The green mask's gardens now run to the houses' own walls and not to each house's box, in the two older gardens too
  (`greenMask.ts`): round Kittery Court the box was the hill itself.
- `HIGHER_TOLL_BOARD`, `FORE_STREET_CORNER`, `HILL_LINES`.

## Handoffs

- `src/render/dressing/plan.ts`: the garrison's sandbags at Kingswear were asked for at (42, 52), which is inside the
  house, and found their place on the bank that is now cut away. They are asked for at (46.6, 57.3), facing Fore Street.
  Their one soldier goes with them. By a comparison of the street's and the dressing's plans on both presets, two boards at
  the corner also come down with the ground, and no bench, parked car or other person moved.

## Verified

- `npm run typecheck`, `npm run lint`, `npm run build`: exit 0.
- Vitest, one file at a time, all passing: `tests/ground`, `tests/green`; `facadeAudit`, `hillCut`; in `tests/gull`
  `townsfolk`, `streams`, `sandquay67`, `people`, `peopleTown`, `kingswear` to `kingswear5` and `kingswear7`, `landmarks67`,
  `garrisonPosts`, `kommandatura`, `permits`, `monuments`, `solids`, `ferryQueues`, `tankPatrol`, `trains`, `trainShed`,
  `platformFolk`, `oldtown`, `churches`, `finish`, `m5`, `m5pilot`, `listed`, `inns`.
- New tests: the wall's joints, grades and floor, and the corner (`kingswear3`); the board (`landmarks67`); the hill
  (`kingswear5`); the loose paving (`tests/ground/mask.test.ts`, `groundeye.test.ts`).
- **Not run:** the full `npm test`, the browser suites and `tools/budget.cjs`.
- Pictures were taken on the old bake, so the gull's collision in them is the old one; what is drawn is new.
  The Smooth picture of Church Hill was taken just before the gardens were let up to the houses' walls.

## What is left

- Small dark spikes of ground come through the foot of the wall over the back siding (`w2_wall_north_end`): the drawn
  ground's own triangles between the formation's cells. They were there before.
- B-12's plots are paint: from low on the slope they are flat. The outlines come from old sheets that lie 1 to 3 m out.
- The cause of B-13 (ground through a pavement beside a higher road) was mended here by name, not searched for elsewhere.

## Sources

The National Library of Scotland's tiles of the 25-inch sheet of about 1904 and the six-inch of about 1960, read through
`tools/kingswear/sheet.py` into a scratch folder. Nothing is copied into the repository. That the plots were beds and
rough grass, and that the line below the road was a hedge and not a wall, are estimates.

## For the owner

Each is open, with my recommendation built.

- **D242.** May the wall over Kingswear station be up to 0.23 m higher in three places, so that it is never lower than the
  pavement behind it? Built: yes.
- **D243.** Should a house that stands away from any road or path have grass to its walls, where it had a ring of tar?
  Built: yes; a house keeps its yard if the yard reaches a road or a path.
- **D244.** Is a paved corner with the garrison's sandbags on it right for the foot of Fore Street? Built: yes; no source
  shows the corner.
- **D245.** Were the gardens behind the Yacht Club still worked in 1967? Built: beds and rough grass, no trees added.

The commits carry the attribution lines my session gives me (Claude Opus 5.6), not the line the task named.
