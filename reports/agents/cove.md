# cove: Bayard's Cove, a district worth exploring (O-130)

Design: `docs/design/cove.md`. What each place should sound like: `docs/design/sound-geography.md`. The logic is `src/gull/game/cove.ts`, the drawing `src/gull/view/coveProps.ts`, the test `tests/gull/cove.test.ts` (12 tests, a player's inputs only on the real town). Free flight only. Pictures: `docs/screenshots/cove/`.

## The story, in ten lines

1. The garrison has impounded an old boatman's dinghy. It lies upturned on the quay with a chain round it and a ticket on its stern.
2. Impounding it takes one private, who sits by it all day.
3. He plays draughts with the boatman on its bottom. They are one red man short and use a bottle top.
4. A neighbour hangs out washing along the quay and watches the fort.
5. Every few minutes her red cloth goes up the pole. The private is on his feet at attention; the boatman admires the river.
6. A lieutenant comes out of the fort with a clipboard, walks the quay, reads the ticket, and goes back.
7. The cloth comes down. They sit. It is whose move it was.
8. In the fort, where he believes nobody can see, the lieutenant folds his forms into paper boats and puts them out at a gunport on the flood.
9. The missing red man is in a gull's old nest over their heads, taken by Scrumpy's own family.
10. With the set whole, the paper lost and the lieutenant found out, there are three at the board, the dinghy is afloat, and the red cloth is a tablecloth.

It can be followed without reading or hearing anything. It runs whether or not the gull does anything, and repeats every three minutes or so.

## The three discoveries

| | 1. The red man | 2. The ticket | 3. The fort's navy |
| --- | --- | --- | --- |
| Noticed | A bottle top among the red men; a red dot in the nest by the chimney above, with a gull beside it | A white ticket on the dinghy's stern, which the private covers when a gull comes near | A string of white paper boats on the river, from a gunport |
| Only a gull | Stands up there, and carries it down | Takes it when he may not move: while he is making his move, or at attention under the lieutenant's eye; and gets it 40 m away, or into the river | Comes down in the yard and stands still for eighteen seconds, being nobody |
| Changes | Both men look at it, then up. The set is whole, the nest empty | He reads his orders and finds no paper. The dinghy goes back in the water while nobody is looking, her chain open on the stones | He gives the gull a boat, takes his cap off, walks out and sits down at the board. No more inspections |
| Test | `1. looking` | `2. nerve` (and set down on the quay, it is tied on again) | `3. patience` |

Each is tested as found, done, saved (`gull-britannia.cove.v1`) and there on the next visit. The other tests hold: any order works; no marker, order, medal, field-book line or survey entry; a damaged save costs nothing else; nobody walks through anybody or off the ground; the numbered files have none of it. Mother says one line, once ever, for each.

**The ring on things within 6 m does not show them.** Phase 1 marks the nearest thing with a ring and says which way it lies after a missed press. For these two that would be the marker you asked not to have, so while the red man and the ticket lie where they are to be found they are not marked, named or pointed at until they are in reach (`Mission.keepsQuiet`, `Cove.toBeFound`). In reach they are offered as anything else is; once moved, they are marked like any other thing. The third discovery is not a thing to take.

Pictures: `strip-1.jpg`, `strip-2.jpg`, `strip-3.jpg`: found, done, and the quay afterwards.

## How the eye is led

`strip-led.jpg`, frames from the air above the Embankment to the fort.

- **Movement.** The family's gull goes up for half a minute at a time and wheels 13 m over the stack, and stays on the stack when a visitor is near, beside the nest. It is a small thing: some ten pixels wide from the river. It says where, to an eye already on the cove; it does not bring one from up the town.
- **Colour.** The dinghy's red bottom is the strongest colour on the quay. The red cloth, 1.5 m by 1.1 on a 3.7 m pole, is seen from across the river, and says when to be bold.
- **The way on.** The lieutenant is followed back to the fort by anyone who watches him. From the river, the paper boats lead there: they are drawn up to four times their size with distance, as food tossed to the gull already is.
- **Not led from File 1's nest.** The cove is 280 m away round the end of the houses, and no true thing in it can be seen from there. The player meets it from about halfway down the Embankment, or from the river.

## The two measurements

Balanced, free flight, 960 × 540, under the new clouds.

**The town from above** (`above.jpg`: ten views; the numbers are over the roofs, walls and streets only, in L*a*b*).

| | Spread of lightness | Mean colour strength | Spread of colour | Strongly coloured |
| --- | --- | --- | --- | --- |
| Ten views | 16.6 | 5.0 | 5.2 | 1.2% |
| The five that see the cove, without my work | 17.0 | 5.1 | 5.2 | 0.9% |
| The same, with it | 16.9 | 5.1 | 5.2 | 1.0% |

So the town does not lack light and dark; it lacks colour. A colour strength of 5 is what a grey card has under a warm lamp. What I added is a few square metres of red and blue and does not move these numbers, nor should it: the mend is the houses' paint, which is `limewash`'s. Run the same ten views after that work and compare (`tools/cove/views.json`, `tools/cove/measure.py`).

**The white gull against pale things** (`gull-against.jpg`: each view drawn with and without the bird, so the bird's own pixels are known).

| Behind the gull | Bird, L* | Behind it, L* | Difference | Outline within 10 of its ground |
| --- | --- | --- | --- | --- |
| The fort | 73 | 36 | +37 | 6% |
| Open water | 71 | 43 | +29 | 19% |
| The Embankment's fronts | 74 | 46 | +28 | 15% |
| The station and the quay's edge | 65 | 39 | +27 | 35% |
| The Custom House's pale front | 75 | 52 | +23 | 18% |
| Roofs, from above | 73 | 51 | +22 | 24% |
| The quay's setts in sun, standing (its shadow counted with it) | 50 | 57 | −7 | 59% |
| **White cloud and the far town, from below** | 67 | 65 | **+2** | **52%** |

It is lost in one place: against cloud and the far pale town, seen level from behind. The cause can be seen in the pictures: from behind, the bird shows almost no grey. Its back is `PAL.mantle` (0x8a95a4) and should read clearly darker than its head and tail, but the whole bird as drawn averages L* 73, near white, and the black wing tips are thin dashes. A herring gull seen from above is a grey bird with black ends. **For the lead:** a darker mantle as drawn, and more of the black in the primaries, would part it from cloud without an outline and closer to the truth. I have not touched `gullModel.ts` or the palette: the bird is in every file and every picture.

## What a frame costs

Draw calls and triangles over all passes, in free flight with everybody in place, and then with the cove's people and things taken away at the same instant (`tools/cinema/frames.cjs` with `tools/budget/probe.js`, the counter `tools/budget.cjs` uses; both presets in one build).

| View | Balanced, with | Without | Added | Smooth, with | Without | Added |
| --- | --- | --- | --- | --- | --- | --- |
| `s05_town_roofs_oblique` | 877 calls, 7.74M | 878 calls, 7.75M | -1 calls, -10k | 411 calls, 3.47M | 411 calls, 3.47M | +0 calls, +0k |
| `s16_bayards_cove` | 939 calls, 7.64M | 911 calls, 7.62M | +28 calls, +25k | 456 calls, 3.62M | 446 calls, 3.61M | +10 calls, +12k |
| Over the cove, 60 m up | 626 calls, 5.75M | 593 calls, 5.71M | +33 calls, +35k | 186 calls, 1.96M | 177 calls, 1.94M | +9 calls, +11k |

The programs are unchanged: everything is drawn in the props' one material. The dinghy and the washing are drawn to 320 m, the smaller things less, so the title and the other districts pay nothing.

## What was run

- `cove` 12 tests; `items` 73, `figuresView` 10, `castleFolk` 8, `survey` 44, `orders` 19, `fieldbook` 18, `story` 16, `text` 6, `playbill` 5, `roofs12` 8, `beak` 22, `danger` 7: all pass. Every other test that opens free flight (43 files): all pass, `strangerFinds8` once with more time than the shared machine first allowed it.
- After merging the lead's branch with Phase 1, `trouble on purpose` and the opening roofs in it: `cove`, `castleFolk`, `items`, `figuresView` again, type check and lint: pass.
- File 1 is as it was: `m1pilot` 6, `strangerFinishes1` 1, `firststarts1` 1, `firststarts2` 2.
- `npm run typecheck`, `npm run lint`: 0. The full suite and the browser suites run on CI.
- Looked at: Balanced (all pictures) and Smooth (`smooth.jpg`). **Not looked at: Ultra and night.** Ultra ran the software browser out of memory on this machine, and the night pictures were still waiting for the one shared browser when I stopped. The cove has no light of its own, so its colours after dark are the town's lamps on matt paint.

## For you to check locally

These are guesses. None stops the game; each is one number or one drawing to change.

1. Whether washing was ever dried on the cove's quay, and where a line would have been tied.
2. Whether a small boat would have lain upturned on the setts by Nos 7 to 11, and whether carts or cars still used the quay past that point in 1967.
3. The fort in 1967: whether the yard was open to anyone who walked in, what its floor was (here, bare trodden ground), and whether a man could reach out of a gunport.
4. Whether any building at the cove was ever a cider store. The story bible has Scrumpy hatched on one.
5. Whether there were rings, a ladder or steps where the dinghy lies afloat (at about the south end of the Custom House row), and whether a boat of ten feet would dry out there at low water.
6. The local build and paint of a boatman's dinghy, if you have a photograph.
7. Whether draughts, or something else, was the quayside game.
8. Whether herring gulls nested on these roofs as early as 1963, the year Mother gives.

`SOURCES.md` has the district's own section: what is recorded, with its source, and what is invented.

## Decisions taken for you, all open

| | Decision | Built as | The alternative |
| --- | --- | --- | --- |
| D644 | Where the story is played | Free flight only | In File 1 as well: it would put four people and a solid dinghy by the sentry's round |
| D645 | Whether the player is told | One dry line from Mother afterwards, once ever; nothing before | No line at all, or a hint after several visits |
| D646 | Whether the changes stay | For good, on this browser | A way to put the cove back: a line in Settings |
| D647 | Consequence for the private | None: no paper, no offence | He is replaced by a stricter man |
| D648 | The lieutenant | A shy man with a hobby, never the butt of cruelty | An unreformed inspector |
| D649 | Things drawn larger with distance | The paper boats, the red man, the ticket | True size: the boats cannot be seen from the river |
| D650 | The white gull against pale things | No outline; measured and handed on (below) | An outline or a halo |
| D651 | A nest in the family | Scrumpy's family took the draughtsman in 1963 | An unnamed gull |

## What needs a bake

Nothing. The dinghy and the box are free flight's own solids, and no file under `public/geo/` is changed.

## Changes outside my files

Each is marked `// handoff: (cove)`.

- `src/gull/app/game.ts` (two): the record loaded with a free flight, and saved as it changes.
- `src/gull/game/mission.ts` (two): `Npc.capOff`; `keepsQuiet`, by which a mission leaves a thing out of `nearestItem`.
- `src/gull/view/missionView.ts` (four): the props' import and sync, a bare head, and the red man and the ticket drawn larger with distance.
- `src/gull/view/figures.ts` (two): four looks and four seated poses.
- `tests/gull/castleFolk.test.ts` (one): the count of free flight's people leaves the cove's four out.
- `tests/gull/roofs12.test.ts` (one): the stack the nest is built against is added to the list of those that stood there first. The test forbids a chimney within 6 m of a file's place, to stop one being built over a perch; here the place was put against the chimney. CI found it.
- Not marked, one line each: three kinds in `items.ts` (game and view), `loadCove` and `saveCove` in `progress.ts`, `propGroup` and `buildNest` exported from `props.ts`, and the lists in `items.test.ts` and `figuresView.test.ts`.

## Left

- The sound list asks for a draughts click, a ticket's flutter and a crease of paper. Until they exist the game's `tap` stands in.
- No draughts move is a real move; the board shows one position.
- The people are drawn at every hour free flight has, and do not go home at night.

## For CLAUDE.md

- **Bayard's Cove has a story of its own in free flight, and it is not fixed scenery.** `Cove` (`src/gull/game/cove.ts`, `FreeFlight.cove`) runs four people (`cove_*` in `Mission.npcs`), a dinghy, a washing line and paper boats as the mission's own props (`src/gull/view/coveProps.ts`), so nothing of it is baked and no numbered file has it. Its three discoveries are never marked, listed, counted or given a medal: that is the design (`docs/design/cove.md`). What has been done is in `gull-britannia.cove.v1` and only ever added to; the world changes to match (`show`) when the gull is more than `COVE.unseen` away. The lieutenant's round (`mode`) and the red cloth (`warned`) are one clock: the private may be robbed while he is moving a man, at attention or walking. The paper boats, the red draughtsman and the ticket are drawn larger with distance. A change to the quay between the Custom House and the fort, or to the fort's doorway, wants `tests/gull/cove.test.ts`.
