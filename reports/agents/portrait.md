# portrait: the gull and people, close to

Branch `agent/portrait`, 27 December 2026. Drawing only: no bake, no game rule, nobody moved, made taller or wider.

## What was built

| Step | State | Where |
| --- | --- | --- |
| 1. Plumage, and the hairline gone | done | `src/gull/view/plumage.ts`, `gullRig.ts`, `rig.ts` |
| 2. Light through the wing | done | `plumage.ts`; the ray to the sun in `game.ts` |
| 3. Face and feet | done | `gullModel.ts`, `gullRig.ts`, `plumage.ts` |
| 4. Cloth, and the Ultra fault | done | `src/render/closeDetail.ts`, `people.ts`; `occlusion.ts`, `post.ts` |
| 5. Faces and hands | done, by one rule | `closeDetail.ts`, `people.ts`, `rig.ts`, `bodyShape.ts` |
| 6. Lamps and dusk | **not done** | a brim's shadow falls on a face by day and night alike; no `lampAt` in it, no cigarette |

**1. Plumage.** Each vertex of the hero carries what it is (`aPlume`: one vec4, one more attribute on the gull alone) and the shader draws feathers from that: flight feathers with a shaft, a vane and a fine dark edge; coverts, mantle and scapulars as overlapping coats, each feather its own shade; a soft nap on the white. The tail has twelve feathers, each wing seventeen secondaries. Everything fades to its mean before it is finer than a pixel. In place of the line: a rim of the sky on the grey's edge, shade on the white's edge.

**2. Light.** `far side lit × how thin the vane is × the sun`, warm, most at the tips, none through the bones of the leading edge. The sun is `SUN_THROUGH`'s. A wing would always read as in its own shadow, so the shadow map cannot say whether the sun is on the bird: the game casts a ray to the sun every ten frames instead. The underside takes a bounce, warm over a street and cool over the river.

**3. Face and feet.** One ball for the eye: ring, iris, pupil and lid are the shader's, so it turns to where the player looks and blinks about every five seconds (never under reduced motion). The bill's hook, red spot and nostril are drawn, not painted a face at a time. Webs are thin to the sun, and the soles take the ground's slope.

**4. Cloth.** Cotton, tweed, serge, knit, oilskin and greatcoat, each with its weave and its roughness, by place on the body; folds where a limb bends and where a skirt or coat hangs; shade at hem and collar; leather with a crease and a shine. **No attribute was added: people still use fifteen of sixteen.**

**5. Faces and hands.** Lids, brow, mouth, ears, a parting and a sheen, a brim's shade. Fingers close at two joints on what is held: in the street by the act (fishing, the glasses, a paper), in the files' own people by what is in the hand. The street, the crews and the files' people share `CLOSE_GLSL`. It fades out by 8 m; a far person's shader is untouched.

**The fault.** The occlusion pass drew everyone with a stock material: at rest, and whole even when dissolved. `drawNormalsWith` now names a material that draws a mesh's normals as it is posed and dissolved, and the pass draws those meshes with it. Same number of draws.

## Does the bird still read without its line?

Own frames, the line on the left: `docs/screenshots/portrait/`.

| Against | Frame | Presets looked at | Verdict |
| --- | --- | --- | --- |
| the river at noon | `g01` | all three | plain |
| a white wall | `g10` standing, `g11` flying (`white-wall.jpg`: Balanced, Smooth, Ultra; no before) | all three | reads, and is the weakest of the five: the grey back, the bill and the black tips do it; the white breast is held only by its shade |
| the quay and its fronts | `g02` | all three | plain |
| slate roofs | `g03` | all three | plain; the feathers show from above |
| the sun | `g04` | all three | paler than before on Ultra, where the haze is thick; the silhouette holds |
| File 6's night, afloat and by a lamp | `g07`, `g06` | all three | plain, and quieter than with the line |

**The states** (`states-balanced.jpg`). None was held by colour or by the line, so no joint of them was changed: a hard beat by the wings' arc, braking by the raised wings and the fanned tail (now twelve feathers), the tumble by its lopsided wings, afloat by the folded wings and no legs, eating by the bowed head. **The burst spent has no pose of its own and had none before**: it is the beat growing shallow, and the HUD's.

**What it carries.** The grip and the things are as they were. The pasty (`s08`) and the film (`s10`) are as plain as before, side by side. **File 3's carbon was not photographed**: my eye in that file missed the bird twice.

## The fault on Ultra

`p09_car-ultra.jpg` is `p_car_g`'s eye. In the patch by the dissolved walker (240 × 80 px at 40, 420) the road was **91 of 255 before and 110 after**, with 110 beside it; the straight edge is gone. In the park (`p01`) the sitters are in the pass sitting: seen in its normals. People before a wall (`g05`, `g08`) keep clean shins.

## What it costs

Counted on a software renderer. Draws and triangles are the whole frame's.

| | Smooth | Balanced | Ultra |
| --- | --- | --- | --- |
| Draws, `g01` | 505, same | 975, same | 1,944, same |
| Triangles, `g01` | 3.45 M, same | 7.41 M, same | 14.81 M, same |
| Draws, 20 cinema frames | same but the title (3 fewer) and File 6's night (2 more: who is about) | same but File 6's night (2 more) | same in the 18 taken |
| Programs in play | the same or 1 fewer | not to be compared: 6 fewer, by the order the frames were taken | 1 or 2 more once settled, up to 7 (own) and 12 (cinema) more on the way there |
| Texture units, readings, bytes | none added | none added | none added |
| Units used, with the lead's cloud shade merged | gull and cast 6, people 5 (fullest of all 13) | gull and cast 8, people 7 (fullest 15) | gull and cast 8, people 7 (fullest 15); the three normals programs none |

The steps were built in one piece and pushed as such, so **the cost is the whole sitting's, not each step's**. By step, reckoned (E): steps 1 to 3 are the gull's own pixels and take about 2,000 vertices off (7,508,530 to 7,506,498 at the title); steps 4 and 5 are the pixels of people within 8 m; the fault's mending is Ultra's alone, up to three small programs and no more draws. (E) Instructions a pixel: the gull's paint about 250 more; a person's within 8 m about 200 more; nil beyond.

Start (`measure-load`, three runs, median): **20.0 s before, 20.4 s after**. A run of the finished work on a busier machine gave 24.3 s, with every step slower alike.

| Suite, on GitHub | Before (run 52122955689) | After (run 52150737487) |
| --- | --- | --- |
| gate, Smooth's title | 53 of 56 programs, 7,338,994 of 7,730,000 vertices | 53 of 56, 7,506,474 |
| budget, Smooth calls (s05, s08, m1, m6) | 416, 665, 581, 459 | 415, 668, 584, 462 |
| budget, Balanced calls | 883, 1193, 1568, 1599 | 882, 1198, 1575, 1605 |
| settings, launch, four a11y | pass | pass |

With canopy, trifles and the cloud shade merged (run 52220394094, `049f6c5`: 29 jobs passed, the Pages job skipped as on any branch): 53 of 56 programs, 7,505,791 vertices; Smooth's calls 409, 661, 580, 463; Balanced's 872, 1185, 1567, 1606.

The rise in vertices and calls between those runs is the lead's work merged between them: on one source the two are as in the first table. No cap was raised.

## How it was looked at

- The own frames are `tools/portrait/mk.cjs`. Before is `c3cff93`, after is this branch at `93d6cc1`, all in the same way. `f1`'s frames (`s06` to `s10`, `g08` on Balanced, `p10`) are the last source.
- **Cinema's before was not taken by me.** The lead's own set of 27 December (Balanced, Ultra) and trifles' (Smooth), made with the same tool that afternoon, stand for it; the browser was wanted by four others. After, all twenty on Smooth and Balanced, and 18 on Ultra: `19_m6_night` and `20_m5_mist` ran out of time.
- `p03`, `p04`, `p07`: their before is an older build, on Balanced. `p05`, the skipper, has no picture worth showing: the eye is so near that he dissolves.
- On Ultra I looked at the near frames (`g05`, `g08`, `p01`, `p06`, `p08`, `p09`) and the hazy evening (`16_river_evening`) at the end, not after each step.
- Not seen close to: hands closed on a cup, a rod or a tiller; oilskin.

## Tried and taken out

- The feathers' slope from the screen's own differences: two-by-two blocks of speckle all over the coat. It is worked out now from the pattern.
- A rim of 0.6 and webs of 0.5: a blue back, and orange feet against the sun.
- Hook, red spot and nostril painted a face at a time: diamonds.

## What is left, dearest first

1. **People's shapes.** Shoulders are square and the arm meets the coat at a hard edge; no paint hides it at 2 m (`p06`, `p08`).
2. Step 6: a face under a lamp, and the cigarette.
3. A faint crease round the neck when the head is thrown back to call (`s06`).
4. The wing shrinks away as it closes: for about a fifth of a second a small one shows at the shoulder (`g08-ultra`). It did before; feathers make it plainer.
5. File 3's carbon in the bill, and hands holding things, want a picture.

**For the next sitting.** A new part of the hero names its `PLUME` kind when it is added, or it is drawn plain. A new person's material calls `drawNormalsWith` if it moves vertices or discards. A new cloth is a number in `CLOTH` and a branch in `pdWeave`.

## Decisions, open for the owner

- **D477.** The hairline is gone on every preset, with no setting to bring it back.
- **D478.** The feathers are drawn on Smooth too: they cost no program, and it is the bird the player looks at all day.
- **D479.** The light through the wing asks one ray, bird to sun, every ten frames, and not the shadow map.
- **D480.** Cloth is chosen by the coat and the person's own number, not by a new attribute; the sixteenth slot is still free.
- **D481.** On Ultra people are drawn into the occlusion pass posed and dissolved, for up to three more programs.

## Handoffs

- `src/gull/app/game.ts`: the slope under the feet (`lieOf`), the ray to the sun (`lightGull`), no blink under reduced motion.
- `src/gull/view/gullScene.ts`: `sunAt`.
- `src/render/post.ts`: the second drawing in the occlusion pass.
- `tests/gull/propsView.test.ts`: the test of the hairline is gone with it.

No command was refused.

## Unit tests, each file alone, after the last merge of source

All exit 0: gait 9, sitting 6, people 17, closeup 4, figures2 7, figuresView 9, crew 17, castleFolk 8, wingbox 3, wingframe 2, finish 9, skylight 8, photographs 26, camera 27, plumage 7 (new), closedetail 4 (new), besidecamera 3, bodies 4, gullView 8, propsView 8, faunaView 4, peopleTown 6, filesFeet 11. Type check and lint clean.

## For CLAUDE.md

> **The hero gull is drawn by what each vertex is, and people's cloth by where it is on the body.** `src/gull/view/plumage.ts` paints the player's gull from `aPlume` (`PLUME`: flight, tail, coverts, body, bill, web, eye): a new part of `gullRig.ts`'s hero must name its kind. There is no outline; the bird is held off the town by `GULL_EDGE` (a rim of sky on the grey, shade on the white), so look at it against a pale wall, slate, the noon river and File 6's night after any change (`tools/portrait/mk.cjs` has the eyes). A pattern's slope is worked out, never taken from screen differences: those speckle. Sun through the wing asks `GULL_LIGHT.sunlit`, a ray cast by the game. The street, the crews and the files' people share `CLOSE_GLSL` (`src/render/closeDetail.ts`), which ends at 8 m. A material that moves its vertices or discards pixels must name its normals material with `drawNormalsWith` (`src/render/occlusion.ts`), or Ultra's occlusion shades the ground for what is not there. `tests/gull/plumage.test.ts`, `closedetail.test.ts`.
