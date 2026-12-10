# Agent churches (backlog O-7: "Churches need greater detail")

Branch `agent/churches`, from main 2b7f658, merged with main 35be448. The research is `docs/1967/churches.md`; the
pictures are in `docs/screenshots/churches/`.

## What changed

Every church and chapel in the play area is now its own landmark, drawn as itself, where before most were the generic
rule's box with an 8.8 m stock tower and the wall shader's tall "office" windows.

- **St Saviour's** (`src/render/landmarks.ts`): windows in stone, not in the shader: four-light intersecting windows
  down the sides, a five-light Perpendicular east window with transom and hood mould; buttresses with offsets; a plinth;
  copings, kneelers and crosses on the gables; a crested ridge; the south porch, embattled, with the door and its
  ironwork (two trees and two lions, drawn in thin bars); the north door; round-headed belfry openings with a hood
  mould; the four pinnacle spirelets made posts.
- **St Petrox**: the twin gables (a flat-topped footprint drawn with two parallel gables over it), Tudor three-light
  windows, the west tower's buttresses, west window and stair turret with its vane, the door with a plaque, a small
  churchyard.
- **St Clement's, Townstal** (`src/render/landmarks67/churchPlan.ts`): a 21 m west tower with diagonal buttresses in
  three stages rising to finials, battlements, a stair turret, louvred two-light belfry openings, a west door and window,
  and the red flag on a flagstaff; a gabled porch; Perpendicular windows; a churchyard of 64 stones and tombs with a
  flagged path. It lies outside the collision grids: seen, not solid.
- **St Thomas's, Kingswear**: built on kingswear2's landmark (the tower, heights and walls kept). Its round-arched
  windows became Decorated Y-traceried ones in freestone with hood moulds, an intersecting east window; buttresses,
  copings, crosses; the tower's west window and door; a vane in the north-west corner of the leads; a churchyard.
- **St John the Baptist** and **St Barnabas**, Newcomen Road: St John's a tall gabled front with paired lancets, a
  roundel and an oculus; St Barnabas its two arcaded turrets with spires.
- **Chapels**: the Flavel (a big four-light intersecting window, oculus, finials, two doors), Foss Street (round-headed,
  a date stone) and Kingswear's Wesleyan chapel (round-headed, a date stone): gabled fronts, no tower.
- **Churchyards**: headstones, chest tombs and flagged paths placed on free ground (off the roads, outside buildings),
  from the town's own ground (`makeChurchGround`).

New files: `src/render/landmarks67/churches.ts` (the kit), `churchPlan.ts` (the new landmarks), `churchPosts.ts`
(posts for the bake), `tests/gull/churches.test.ts`, `tools/churches/` (the picture steps).

## Solid or not

Headstones, tombs, paths, crosses, ridge cresting, door ironwork and the flag are drawing only (`landmark-fine`).
Pinnacle spirelets, finials, vanes and the flagstaff are posts (`churchPosts()`, read by `gatherPosts`). Walls,
buttresses, porches, parapets and turrets are in the solid `landmark-details` mesh. Yews are not drawn.

## Handoffs (outside my files, each marked `// handoff: (churches)` or `// Gull Britannia: (churches)`)

1. `src/gull/view/heightCapture.ts`: imports `churchPosts` and adds them in `gatherPosts`.
2. `src/render/dart.ts` (vendored): `setChurchGround(makeChurchGround(...))` after the buildings list, so churchyards
   know the ground and the roads.
3. `src/render/landmarks67/kingswearPlan.ts` (kingswear2's file): the Wesleyan chapel gets `win: none` and the chapel kit.
4. `src/render/landmarks.ts`: `pinnacledTower` takes `belfry: 'round'` and registers its spirelets as posts; St
   Saviour's, St Petrox and St Thomas's specs; the unused `archedWindows` removed.

## Verification

(Filled in as runs finish.)

## Left

- St Saviour's aisles under their own roofs: not done, because the M1/M2 perch is on the present roof.
- The College chapel (Britannia Royal Naval College) is still the College's builder's.
- St Barnabas's castellated west gable and arcade.
- Clock hands: the faces are kingswear/landmarks' drawing, hands fixed; at the file's hour not done (would need the
  mission clock in the view; cheap, but outside my files).
- No yews.

## For the owner

- Parish notice (one line, if wanted): "The flag on the tower is the garrison's. The flagstaff remains the parish's,
  and is to be returned."
