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
