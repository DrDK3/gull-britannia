# figures2: closer townspeople, S-197 and Oberst (fresh-eyes review S-5, S-11, the dachshund)

Branch `agent/figures2`, from main at 8fff41b, with main at 8912361 (the front door) merged in. The pictures are in
`docs/screenshots/figures2/` (`*_before.jpg` and `*_after.jpg`, 960×540).

## What a stranger now sees

**S-5, the townspeople within a few metres.** People within 7 m of the camera are drawn in a close form, on both
presets. The head is rounded with a nose, ears and a jaw. The figure has shoulders and a neck, and arms with an upper
arm, an elbow, a forearm and a hand. Jackets and shirts are lathed with sixteen sides. Skirts are A-line lathes with a
hem. Shoes are rounded. Every part keeps its own smooth normals, so the faceted "Lego" shading is gone close to.
Further off, nothing has changed.

On the fronts, people stand in twos and threes turned to one another rather than in rows:

- The crowd's groups on pavements and squares are turned as a group.
- Singles who were standing near one another meet halfway and talk.
- Lines of watchers along the quays' edges are broken up. In any row of four or more, the third and fourth turn to
  each other.

The rows count is four or more abreast, facing within 30° of one another, in the busy places, with the ferry queues
left out. At a 4 m spacing it went from 3 rows to 0. At 6 m it went from 9 rows to 2. Pictures: `ppl01_m2_crowd_3m_after`
(File 2's crowd at 2 to 6 m), `ppl03_eye_quay_*`, `ppl05_eye_south_embankment_*`.

**S-11, S-197.** She is now painted in the dark grey of a 1950s boat, not a wartime light grey. Her fin has changed:

- The open "winter garden" platform and its AA gun are gone. In their place is a faired, streamlined housing behind
  the bridge.
- The attack and search periscopes, the snort head and a radar mast stand out of the housing's top.
- `С-197` is painted in plain white block figures, with a plain red star above it. There is no other insignia and no
  boat's name.

The rest of her:

- The anchor recess is drawn into each side of the bow, with its hawse pipe, the anchor housed in it and rust run
  down from it.
- There is a bare jack staff forward.
- On the jetty side, old tyres hang as fenders from the casing edge, and three timber camels float between her and
  the jetty's piles.
- Three deckhands are on the after casing while she lies alongside: a rating in a striped blouse with a mug, his mate
  sitting on a box with his, and a third in a jersey watching the jetty.
- The fin lamp has a halo for dusk and night. The jetty lamp is as it was.
- The casing stencils are now in the crew's Cyrillic (ЛЮК, НЕ ХОДИТЬ).

These were already there and are kept: the lofted hull, the limber holes, rust streaks, rails, mooring lines and the
gangplank. Pictures: `sub02_air60`, `sub03_air20`, `sub04_bow_quarter`, `sub06_casing_aft`, `sub08_night_m6` and
`sub09_night_m6_close` (each before and after), plus `sub05_jetty_after` and `sub10_deckhands_after`.

**Oberst.** He is drawn **half as large again as life** (×1.5), so he reads at 20 m. He is black and tan: a black back
over a tan underside, a tan chest, muzzle and eyebrow spots. He has long ears on hinges, a red collar carrying a brass
canister, and a tail that wags whenever he is on his feet. A red lead runs from his collar to Krull's right hand. The
lead follows where Krull really stands, so it stays right when the dog turns about at heel. The tan and black read
against the ferry's grey deck, and the black back reads against a pale road. Pictures: `dog02_road_10m_*`,
`dog04_ferry_20m_*`, and `dog_10m_zoom_before_after.jpg` (3× crop). The game's dog is unchanged: its position, timing
and doings are as before.

## What changed

| File | Change |
|---|---|
| `src/render/people.ts` (handoff, vendored, marked) | `personPartsGeometry(look, variant, fine)` builds the close form: the same parts, joints, options and roles as the near form, so the same shader poses it. `partsToGeometry(parts, smooth)` keeps each shape's own normals. `PeopleDraw(…, closeRange, closeCapacity)` gets a close tier: a mesh per look, `${name}-close-${look}`, for the nearest people within `closeRange`, up to `closeCapacity` per look. `closeDrawn` is new and `drawn` has the same shape as before. |
| `src/render/population.ts` | `CLOSE_RANGE = 7`, with 96 people per look close to. The crowd is arranged by `arrangeCrowd` on a stream of its own (`seed + 303`), after `planCrowd`, which still draws everything it did and places its benches as before. Then the watchers along the quays are turned, a turn only. The ferry queues are marked (`queue`). Tests get `standingPoses(queues)`, `arranged` and the `arrange: false` option. |
| `src/render/period/crowd.ts` | The plan tags where each person stands (`where`: rail, pavement, square, seat, gear) without a draw. `arrangeCrowd` turns groups about their middle, pairs singles who stood near one another (they meet halfway, at most 2.6 m from the plan), keeps what anyone holds in their hand, and leaves sitters and the crowd at the gear alone. `rowsOf` counts rows for the tests. |
| `src/gull/view/m4props.ts` | The paint, number, star, stencils and anchor recesses in the skin. `fairing()` for the fin's housing and its masts. `jackStaff()`, the fenders and camels (moored only), the deckhands (`Cast`, posed in `syncM4Prop`), and the fin lamp's halo. No solid, perch, room or hatch is touched. |
| `src/gull/view/m5props.ts` | The dog's own functions only: `buildDog` and `syncDog`. |
| `src/gull/game/m5.ts` (handoff, one line, marked) | The dachshund prop's data also carries `master: [e, n, h, heading]` (Krull's), for the lead's end. The data is for drawing only and nothing reads it in the game. |
| `tests/gull/figures2.test.ts` (new) | See below. |
| `tools/figures2/` | The picture steps (`mk.cjs`, `run.sh`). |

## Budget

`node tools/budget.cjs` was run on five views touched, against main at 8fff41b ("before") and this branch with main
8912361 merged ("after"). Some of the difference is the merge, not this work.

Whole frame, all passes:

| preset | view | calls | triangles |
|---|---|---|---|
| balanced | s01_embankment_street | 1103 → 1103 | 6.55 M → 6.59 M |
| balanced | s15_embankment_cars_close | 972 → 967 | 6.35 M → 6.26 M |
| balanced | m2_column | 1648 → 1688 | 11.39 M → 11.43 M |
| balanced | m4_opening | 1176 → 1198 | 8.32 M → 8.48 M |
| balanced | m5_opening | 1326 → 1371 | 9.29 M → 9.35 M |
| performance | s01_embankment_street | 547 → 547 | 3.14 M → 3.24 M |
| performance | s15_embankment_cars_close | 479 → 476 | 3.07 M → 3.12 M |
| performance | m2_column | 521 → 534 | 3.63 M → 3.73 M |
| performance | m4_opening | 494 → 491 | 3.37 M → 3.40 M |
| performance | m5_opening | 462 → 469 | 3.18 M → 3.27 M |

The people's own groups, all passes (calls / triangles):

| preset | view | townspeople | game/mission (S-197, Oberst) |
|---|---|---|---|
| balanced | s01_embankment_street | 10 / 190 k → 7 / 159 k | – |
| balanced | s15_embankment_cars_close | 10 / 190 k → 5 / 127 k | – |
| balanced | m2_column (File 2's crowd in view) | 20 / 379 k → 18 / 634 k | 34 / 578 k → 63 / 994 k (the merge's) |
| balanced | m4_opening | 10 / 190 k → 1 / 6 k | 66 / 522 k → 70 / 552 k |
| balanced | m5_opening | 20 / 379 k → 6 / 82 k | 145 / 517 k → 162 / 521 k |
| performance | m2_column | 11 / 83 k → 8 / 167 k | 14 / 229 k → 26 / 402 k |
| performance | m4_opening | 11 / 83 k → 1 / 1 k | 38 / 260 k → 40 / 274 k |
| performance | m5_opening | 11 / 83 k → 3 / 7 k | 62 / 208 k → 68 / 210 k |

Two things about the people's figures:

- Before, the people were grouped as "walkers" and "people-on-quays", counted whole in every view. They are now one
  mesh per look and tier, each culled on its own.
- The close form costs about 2,700 to 3,200 triangles a person, against about 540 near. Where File 2's crowd is
  close, the people's triangles rise by about 250 k on balanced and 85 k on performance. Elsewhere they fall.

S-197 adds 4 calls and 30 k triangles over all passes: the deckhands' one skinned mesh, and the halo. Oberst adds 17
calls over all passes on balanced and 6 on performance, from his extra parts.

No cap was raised. CI's budget suite checks the capped views (s05, s08, m1_opening, m6_opening, on both presets) and
passed on this branch, as did every other browser suite (run 48323280296, commit 3f702e5).

Balanced pictures (`?quality=high`) are the files named `*_after_balanced.jpg`. The others are the lower preset.

## Tests

`tests/gull/figures2.test.ts` (7 tests, new):

- The close form has the same `aPart`, `aOpt` and `aRole` sets as the near form for every look. Its height is within
  3 cm and its breadth within 6 cm. It has at least 2.5 times the triangles and fewer than 3,200.
- Its normals are smooth and the near form's are flat.
- `PeopleDraw` routes people to the close tier, within its capacity.
- On the real town (`realTownData`), every bench is identical between the plan without arranging, the high preset
  and the low preset.
- The same people stand within 2.6 m of the plan, and the same on both presets.
- Rows of four or more in the busy places, at a 4 m spacing, drop to none. The test fails if there are more after
  than before at 2.2, 4 or 6 m.
- No survey station has more people within 2 m than before.

No existing test was changed. `setPiecesView.test.ts` holds S-197 to 12 meshes or fewer. To stay within it, the
deckhand's box went into the hull mesh.

Last full run, after the merge and the bake: typecheck 0, lint 0, `npm test` 90 files and 865 tests passed (main has
858; this branch adds 7).

## Bake

`npm run build && npm run bake:collision && npm run build && npm run bake:diff`, after merging main 8912361: "No cell changed" (collision-town 0 cells of 0.5 m, collision-harbour 0 cells of 2 m). No bench moved; nothing to commit from the bake.

## What is left

- The close tier switches at 7 m with no blend between forms. Under software rendering the switch is hard to notice,
  because it happens below the camera's usual height. A cross-fade would cost a second draw for each person.
- File 2's crowd is still one deep along the rope in places. That is parade2's plan and was not touched.
- The fin is taller where the housing stands, but the bridge itself keeps its solid height (`BRIDGE`, the coaming at
  1.05 m). A taller, Whiskey-like front would need the coaming's solid raised, which is a game change, and the bridge
  perch's chase camera would need checking.
- The before picture of File 2's crowd at 3 m shows an empty pavement, because the old build had not turned the crowd
  out at that moment. The after picture is the one to look at for the close form.

## What the owner must decide

- **Oberst is drawn 1.5 times life size.** A real dachshund would be a few pixels at 20 m. If that is too much,
  `DOG_SCALE` in `m5props.ts` is the one number to change.
- **The story says S-197 is "an elderly German-built submarine"** (`story/cast.ts`, `m4.ts`). She is now drawn as a
  1950s Soviet boat in general terms. Her crew's stencils and dark paint fit a post-war refit, and the hull form
  stayed close to the old one. Either the line stays (a refitted boat) or the writing should be changed to match.
- Whether the crew's tea on the after casing should be a beat in File 4. They are scenery and do not see the gull.
