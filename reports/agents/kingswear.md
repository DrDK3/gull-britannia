# Agent kingswear: Kingswear's railway, station and village as in June 1967

Branch `agent/kingswear`, from `origin/main` (b04725f). The research is in `docs/1967/kingswear.md` (track plan as a
numbered list, station parts, village buildings, each marked V/A/E) with `docs/1967/kingswear-plan.svg`.

## What a stranger sees

Over the yard, Kingswear now reads as a railway terminus: a lattice footbridge strides from the foot of Fore Street
over the tracks to the shore, the signal box stands between the running lines north of the platform, semaphores and
ground discs stand by the line, and the platform has lamps, seats, barrows and a water crane. At Waterhead the line
crosses the creek on a plate-girder bridge instead of sagging into the water. St Thomas's is a grey church with a
short dark tower, not a white block with a blue roof, and the flat-topped terraces above the station have pitched
roofs. Pictures, before and after: `docs/screenshots/kingswear/`.

## What changed so far

- **Track and structures** (`src/render/railway.ts`):
  - the train shed is 31 m from the buffers (Wikipedia: "about 100 feet"; it was 46 m), the canopy from 31 m to 100 m;
  - a bridge over Waterhead Creek (`WATERHEAD_BRIDGE`, the GWR's double-track steel bridge of 1928): abutments, a
    pier, a steel deck and plate girders; the track over it lies on the deck (formation 3.95 m) instead of sagging into
    the creek with the ground (`trackGround`), and the trains run over it;
  - rails browner and less mirror-bright; the platform tarred and darker.
- **Kingswear's railway furniture** (`src/render/landmarks67/kingswearYard.ts`, called from `kingswear.ts`):
  - the signal box moved to where the 1904 25-inch sheet writes "S.B." (216.8, 257), between the running lines north of
    the platform, glazed all round, nameboards both sides; solid;
  - the 1895 footbridge from the foot of Fore Street over the yard to the shore: lattice span, deck 9.6 m, two
    trestles in the gaps between the tracks, a stair down to the shore; solid (a perch);
  - lower-quadrant semaphores: the home bracket (three arms) and two starters; four ground discs; drawing only;
  - seven platform lamps, five seats, two barrows, a water crane: drawing only.
- **The village**:
  - St Thomas of Canterbury as itself (a landmark entry in `src/render/landmarks.ts`): the low nave under slate and the
    short slate-rubble west tower, embattled, where the 1904 sheet hatches it;
  - plain painted boards on the Ship Inn (Higher Street) and the Steam Packet Inn (Fore Street);
  - six flat-topped terraces and blocks (Fore Street, Lower Contour Road) under pitched roofs, by their data
    (`KINGSWEAR_ROOFS` and `roof1967` in `src/render/layout67/plan.ts`, applied in `src/gull/view/era1967.ts`). Their
    tops are kept; their numbers (fronts) are unchanged.
- **The survey's goods-yard station** moved from the turntable's girders (235, 249) to the roof of a stored van on
  carriage siding 1 (232.4, 267.6) (`src/gull/game/survey.ts`, position only).

## Bake: expected changed squares (not baked here)

Frame e/n, 20 m squares by their south-west corner. Expect changes here and nowhere else:

| Where | Squares (e, n) | Why |
| --- | --- | --- |
| The old signal box (gone) | (120, 140), (140, 140), (120, 160) | the old box at about (130–141, 142–157) is no longer drawn |
| The new signal box | (200, 240), (220, 240), (200, 260) | a box 7 × 3.6 m at (216.8, 257), about 6 m to the roof ridge |
| The footbridge | (160, 180) to (200, 240): (160, 220), (180, 200), (180, 220), (200, 180), (200, 200) | deck 9.6 m ODN, 1.9 m wide, two trestles, the stair to (165.4, 223.6) |
| The shed (shorter) and canopy | (20, 60), (20, 80), (40, 80), (60, 80) | shed ends at 31 m from the buffers instead of 46 m |
| Waterhead bridge | (220, 340), (220, 360), (220, 380), (240, 360), (240, 380) | abutments, pier, deck at 3.95 m; the rails no longer sag into the creek |
| St Thomas's | (60, 40), (60, 60), (80, 40) | a landmark (nave and the west tower to about 25 m ODN) in place of the plain block |
| The six pitched roofs | around (158, 129), (91, 84), (268, 183), (273, 217), (346, 210), (405, 263) | flat tops become ridges: lower at the eaves, same top |
| The inn boards | (60, 40), (40, 40) | flush with the wall; may not show at all |

## Against the fine 0.5 m grid over Kingswear (e −40…260, n −60…300)

The station, platform, shed, footbridge, signal box, starters, turntable and yard all lie inside it. Outside it:
the Waterhead bridge and the line over the creek (e 220–240, n 300–400), the home signal (234, 334), and two of the
re-roofed terraces, (346, 210) and (405, 263). To cover them the fine grid would need n up to 400 for e 215–245.

## Thin posts added (for agent footing's plan of posts)

`POSTS` in `src/render/landmarks67/kingswearYard.ts` (filled when the landmarks build). All are drawing only
(`landmark-fine`, which the bake skips); none is solid. Heights above the ground at the foot; radius in metres.

| What | [e, n, foot, top, radius] |
| --- | --- |
| Home signal (bracket, three arms) | [234.0, 334.0, 3.45, 11.45, 0.5] |
| Starter, platform 1 | [201.3, 235.5, 3.90, 9.90, 0.15] |
| Starter, platform 2 | [213.4, 244.5, 3.92, 9.92, 0.15] |
| Platform lamp | [116.7, 130.6, 5.31, 9.31, 0.1] |
| Platform lamp | [133.4, 142.1, 5.36, 9.36, 0.1] |
| Platform lamp | [149.2, 155.1, 5.26, 9.26, 0.1] |
| Platform lamp | [163.6, 169.3, 5.17, 9.17, 0.1] |
| Platform lamp | [176.9, 184.4, 5.14, 9.14, 0.1] |
| Platform lamp | [189.0, 201.0, 5.14, 9.14, 0.1] |
| Platform lamp | [199.3, 218.4, 5.14, 9.14, 0.1] |
| Water crane | [204.5, 231.8, 5.13, 8.53, 0.3] |

Feet are m ODN from the 4 m town grid (lamps and crane stand on the platform top, rail top + 0.92). The plan that
places them is `POSTS`, filled with the real foot each time `buildLandmarks67` runs, so the post plan can read it.
No telegraph poles or buffer-stop lamps were added.

Ground discs at (106.5, 128.5), (130.5, 151), (186, 213.5), (198.5, 208) are 0.6 m high and not posts.

## Budget (`tools/budget.cjs`, views `s06_kingswear_station` and `g2_kingswear_yard`, before → after)

Built copies of `origin/main` b04725f (before) and this branch before the merge of ad51a37 (after), both run here with
`tools/kingswear/budget.sh`. No cap was raised; none is near.

| Preset | View | Draw calls | Triangles |
| --- | --- | --- | --- |
| balanced | s06_kingswear_station | 896 → 899 | 6.35 M → 6.37 M |
| balanced | g2_kingswear_yard | 872 → 878 | 6.26 M → 6.29 M |
| performance | s06_kingswear_station | 449 → 450 | 2.96 M → 2.97 M |
| performance | g2_kingswear_yard | 437 → 439 | 2.72 M → 2.73 M |

By group: `landmarks67` 7 → 10 calls, 38 k → 54 k triangles (balanced, all passes); 4 → 5 calls, 21 k → 29 k
(performance). The `landmark-fine` mesh (signals, lamps, seats) is the extra call; the railway group is one call more
in balanced (the Waterhead bridge in a shadow pass). Everything else is unchanged. The unit build of the landmarks
counts 14 162 triangles against the test's cap of 25 000.

## Track plan

Road by road, with coordinates, sources and confidence: `docs/1967/kingswear.md` (roads 1 to 14) and
`docs/1967/kingswear-plan.svg`. The roads themselves are today's data (`features.json`) and the yard's sidings
(`SIDINGS` in `src/render/layout67/plan.ts`); this round did not move a rail. It added what stands beside them.

## Tests

- New: `tests/gull/kingswear.test.ts` (6 tests): the box and the footbridge's trestles and stair are clear of every
  track and of File 6's last train; each signal stands 1.7 to 4 m from a track; `POSTS` lists every post; the track
  over Waterhead stays on the deck; St Thomas's is found on one footprint; the inns are boarded; the six roofs fall on
  pitched buildings with today's tops, with no number lost.
- Changed: none. `src/gull/game/survey.ts` moved the goods-yard station's position only, and `tests/gull/survey*.test.ts`
  pass unchanged.
- After merging `origin/main` ad51a37: `npm run typecheck` exit 0, `npm run lint` exit 0, `npm test` exit 0,
  103 files, 965 tests. Before the merge: 101 files, 942 tests, all passing. `npm run build` exit 0.

## Pictures (looked at, each one)

Day, default preset, 12 views before and after; balanced (`?quality=high`) after for the yard, the platform end and
the church; File 6's night after for the Embankment, the yard and the platform end. No "program not valid" in any log.
The survey's goods-yard stand from the chase camera: the gull on the van roof with the turntable open in front, no
girders in the way.

What is wrong or thin:
- The platform lamps are not lit at night (they are drawn, not lights). Their heads read big.
- The Waterhead bridge reads as a plain grey slab from the river; its girders show only close to.
- The platform is still pale from a distance.
- I did not take File 4's dusk set, nor a balanced set of every view; day and night, performance and balanced, are
  covered for the main views only.
- The before set's Embankment view (k01) was taken from an earlier spot and is not a true pair.

## Left, and for the owner to check

- That the signal box stands where they remember it: the 1904 sheet puts "S.B." at about (217, 257), between the
  running lines north of the platform. If it was rebuilt elsewhere by 1967, it moves with one number.
- That the footbridge ran from the foot of Fore Street to the shore, with a stair down at the shore end.
- St Thomas's tower: short, slate rubble, embattled, at the west end. Height is estimated.
- The inn names (Ship Inn, Steam Packet Inn) and which buildings carry them.
- The six terraces now under pitched roofs: whether any of them really was flat in 1967.
- The lead bakes. Expected squares are listed above.
