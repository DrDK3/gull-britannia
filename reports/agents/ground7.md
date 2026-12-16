# ground7: hand-back (16 December 2026)

Branch `agent/ground7`, from 3ec1f56 (main has since moved to 3c22ea8, which touches none of these files). Research and
every estimate: `docs/1967/ground7.md`. Pictures: `docs/screenshots/ground7/` (`<view>_<high|low>_<before|after>.jpg`,
960×540, both presets; three views have no "before" because the first cameras were inside a hill or a roof).

## What changed

| Item | Where | What | Solid? |
| --- | --- | --- | --- |
| X-6 shelves' faces | every hill-cut face of 0.8 m and more, both towns; Lower Contour Road (451, 288) | painted as retaining walls of coursed rubble with lime joints, a coping where 1.2 m or more, damp, ivy and weeds (`src/render/ground67/shelves.ts`; `setShelves` and the shader hook in `src/render/dart.ts`) | no: drawing only (D95) |
| X-7 the "chapel" | Kingswear school (345.8, 210.1) | its walls drawn by the chapel kit (`kingswear-school` in `src/render/landmarks67/kingswearPlan.ts`): square-headed windows of three lights with hoods, a Tudor-arched great window and door in the west gable, freestone, date stone, copings | yes: copings and dressings (harbour 2 m grid, (320–340, 200–220)) |
| X-9 South Embankment | 3120 (-304, 211), 3107 (-309, 232), 3103 (-310, 247), 3106 (-306.5, 254) | flat blocks drawn as pitched ranges (`TOWN_BLOCKS`, `src/render/layout67/plan.ts`): Dartmouth Court a double pile, the cottage hospital's front block, wing, ward range and north range hipped. No building renumbered, no shop made or unmade | yes: roofs |
| X-15 Embankment tar | the roads' shader (`src/render/roads.ts`) | centre line a dirty cream, flaking, one dash in three nearly gone; tar laid in half-width runs of 47 m with a tone each, seams and a sealed joint | no |
| File 3's nets | `src/gull/view/missionView.ts` (`netTexture`, `drapedNet`) | a diamond net of tarred twine with knots, draped over the baked roof by relaxation, stakes at the corners; was a dark gridded sheet read as glass | no |

Tests: `tests/fabric/shelves.test.ts` (new); `tests/gull/kingswear5.test.ts` lists the new `TOWN_BLOCKS`.

## For the lead's bake

Bake needed (roofs of the four South Embankment outlines, the school's copings). Trial bake against `origin/main`,
`npm run bake:diff -- origin/main`: **4,703 cells, no list changed**.

| Grid | Cells | Squares of 20 m |
| --- | --- | --- |
| town (0.5 m) | 4,370 | (-340..-300, 180..240), 9 squares: the flat tops come down to eaves and ridges (down to −13.8 m where a flat top over a yard is gone; up to +10 m where a range now covers ground) |
| harbour (2 m) | 333 | the same squares, and Kingswear school (320, 200) +11.0 m, (340, 200) +5.0 m, (340, 220), (320, 220) |
| every other | 0 | |

`public/geo` was restored after the trial; nothing baked is committed.

## Verification (exit codes)

- `npm run typecheck` 0; `npm run lint` 0.
- With the trial bake: 18 files, 173 tests passed, exit 0 (kingswear5, facadeAudit, roadAudit, shelves, sandquay67,
  landmarks67, oldtown, churches, m1, m1pilot, m1take, m1friend, m1sugar, m2real, camera, filesFeet, photographs, m3);
  5 files, 42 passed, exit 0 (strangerFinishes1, firststarts1, peopleTown, townsfolk, solids).
- Facade audit, "walls facing the hill … showing under 1.8 m": origin/main 727 m (not the 683 the brief quoted), this
  branch 727 m; towns rowPairs 730 → 727, rowStreet 20 → 20. Roads audit: floating 215 m (cap 218), end:water 7.
- Budget suite (`tests/e2e/budget.e2e.cjs` against this build with the trial bake): 32 of 32 passed. Performance:
  s05 406 calls / 3.46 M, s08 661 / 3.98 M, m1 567 / 3.93 M, m6 477 / 3.87 M. Balanced: s05 934 / 8.43 M, s08 1298 /
  8.33 M, m1 1636 / 11.41 M (cap 11.65 M), m6 1843 / 13.69 M. No new draw call except the nets' (one mesh a net, as
  before).
- Pictures looked at: the rubble walls compile and read as walls from the road and the air; the South Embankment's
  ranges read as roofs; the nets read as netting near to and as a brown veil far off.

## What is left

- **The long grey windowless block** (3083, Swaffin's Slip, (-320, 300)) is still flat and blank: File 1's nest is on its
  roof and the Ready gate's camera fails when it is gabled (D96).
- **X-6 geometry:** the painted walls still lean at the 4 m grid's angle (D95). O-44's leftover at (-425, 180) is not
  mended, and the "showing under 1.8 m" count is unchanged, not smaller.
- **X-7 road:** Lower Contour Road lies on its bench; what reads as floating is the pavement's 0.2–0.45 m stone back and
  the turf falling beyond. A verge raised on the 4 m grid buries the carriageway's edge; it wants a finer grid there.
- **X-8** not drawn: the pale strips are the pavements of Mayor's Avenue's two carriageways (driven roads; taking them
  out re-deals traffic, parked cars and the tank's round). The record says open ground (decision below).
- The hospital's link (3108) stays flat (3.9 m wide). Item 7 (Kingswear formation CUT.east) not attempted.
- No `// handoff:` left.

## Owner's decisions

- **D95:** shelf faces painted as rubble walls in the ground's shader (now) or drawn as upright walls (a bake of both
  hills with every scripted flight).
- **D96:** leave 3083 flat for File 1's nest, or move the nest and the gate's camera and roof it.
- **X-8:** whether the New Ground was tar, gravel or grass in June 1967; and whether Mayor's Avenue's second carriageway
  may be taken out at the cost of re-dealing the traffic.

## The lead's notes at the merge (16 December)

- **Baked by the lead** on the merged branch: 4,703 cells, all at the South Embankment's four ranges and Kingswear's
  school; no list changed. CI run 49737644106 on that commit: all jobs passed.
- **The stones were toned.** From the road the first paint read as a quilt of tiles (every stone its own strong
  colour, every course 0.27 m). Courses are now 0.18 to 0.37 m with no two alike, one joint in four is left out for
  a long stone, and the stones keep to the slate's grey-brown (`SHELF_PAINT`). Drawing only.
- **The facade audit's figure** on this branch is 727 m of wall showing under 1.8 m above the hill behind it (the
  guide said 683 m, which was the figure when the rule was first built).
- **With this merge, the Totnes boat's sailing** (the lead; O-23's leftover): she leaves her berth at the Embankment's
  wall astern for 58 m at 1 m/s, stops, and comes ahead round a 22 m turn to her route (`FerryRoute.leave`,
  `totnesWayOut`); making sternway she is given no wake. The moorings' plan was compared before and after (137
  boats, the same): no bake of the lists.
- Still open: block 3083 (D96), the leaning faces (D95), the New Ground (D97), the road by the school (X-7), and the
  foreshore at File 3's low water, which reads as black slabs from the air.

**Later the same day (the lead).** The foreshore at File 3's low water: under the weed line the tidal ground is now mud
flat, grey-brown and paler (`terrainDetail`, `src/render/dart.ts`: the `shore` colour below 0.7 m above datum), where it
was weed-dark rock all the way down and read as black slabs from the air. Drawing only. Pictures on both presets from
the air, the quay and the Float's mouth. Still as it was: the hard edges of the banks (the 4 m ground meets the water in
straight lines), the pools between them, and the covered pontoon standing over the mud at springs.

