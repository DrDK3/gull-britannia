# Houses: the town's fronts and roofs (unfinished)

Branch `agent/houses`, from `lead/b10` at 1998b39. **Not ready to merge: nobody has looked at a picture of it.**

## Where each item stands

| Item | State |
| --- | --- |
| 1. Depth in the wall | **Not built.** The second half of the edit to `src/render/fabric/facade.ts` was refused by the session's automatic permission check ("Undermining Oversight", with no word on which part). It was not tried another way. The unfinished first half does not compile and is not on the branch. |
| 2. Roofs | Built in the shader and tested; compiles on CI. **Not seen, not timed.** |
| 3. No blank wall | Not built. A plan for it was drafted (landing windows, larder lights, pipes, a gable's peak light); it is not on the branch. |
| 4. Small things, near | Not started. |
| 5. The far town | Not started. |

## Roofs, as built

`src/render/fabric/roofs.ts` has the rule and the GLSL; `src/render/dart.ts` gives each slope its ridge and eaves, its
distance in from each end, its covering and what it ends in (a verge, a neighbour, a hip, a stack).

- Coverings: clean slate, old slate in diminishing courses, cement-washed slate, clay tile where it was drawn already, and
  asbestos or iron sheet on about half of the sheds and garages. The shares are estimates.
- Edges: mortar under the ridge, verges, fillets against a neighbour, hip tiles, lead at a gable's stack, a gutter line.
- Weather: moss by aspect, lichen, streaks, rust, the odd patch of newer slate.
- Not there: valleys (the builder makes none), moss under trees, lead at a hipped roof's stack.

## Checks

- `tests/fabric/housesSame.test.ts` hashes every vertex of the walls, roofs, stacks and landmark details: as on 1998b39.
- `tests/fabric/roofs.test.ts`: 4 passed. `finish`, `listed`, `shadowCull`, `signsFit` and `facadeAudit`: passed; the
  audit's figures are the same as before.
- CI on 5f8a388: success, every browser suite (`budget` among them) and all unit tests.
- Not done: pictures before or after, frame times, shimmer, load time. The browser was in use by others for the 40 minutes
  the job waited.

## Left to do

Pictures and timings of the roofs first (`tools/houses/`; the header of each says how), then items 1, 3, 4 and 5, the research
notes in `docs/1967/fabric.md`, the backlog's rows and the paragraph for `CLAUDE.md`.
