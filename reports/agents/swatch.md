# swatch: photographed surfaces, the first report (parts 1 to 3)

Branch `agent/swatch`, 27 December 2026. Part 4 (laying the ground) awaits the lead's word that `paving` is on `lead/b10`; it was not when this was written. **Nothing in the game draws a photograph yet**: the files, the record, the loader and the tests are ready, and no shader, ground or tree file is touched.

## Refused

- **ambientCG's archives.** `https://ambientcg.com/get?file=Asphalt030_1K-JPG.zip` sends the download on to `acg-download.struffelproductions.com`, which is not one of the five hosts. `tools/swatch/fetch.py` refused to follow. One attempt was made, no other way was tried, and nothing from ambientCG is used. Everything here is from Poly Haven. It matters most for the leaves: ambientCG has an oak set and an ivy among its leaf sets, and Poly Haven has no British broadleaf.
- No command was refused.

## The grounds

All from Poly Haven, CC0. Forty-seven were fetched at 1K and looked at; the likeliest were laid 4 by 4 and lit from the side by their own height. "Own scale" is 512 texels cut from the 1024 without resampling and joined to repeat again along the line of least difference, which doubles the sharpness underfoot.

| Ground | Chosen | Laid | Rise | Why, and what it beat |
| --- | --- | --- | --- | --- |
| tar | `worn_asphalt` | 1.0 m, own scale | 6.5 mm | Small uneven chippings standing out of the tar. `gravel_stones` has chips of 3 cm, too big for a dressing; `tarred_gravel` is smeared; `clean_asphalt` and `asphalt_03` are modern and smooth |
| stone | `rock_08` | 1.5 m, whole | 4.6 mm | A natural cleft face. `rock_01` is nearly blank; the concretes read as concrete |
| loose | `gravel` | 1.0 m, own scale | 8.5 mm | Mixed sizes in fines, as a yard has. `floor_pebbles_01` and `pebble_ground_01` show their tile |
| earth | `forest_ground_05` | 2.0 m, whole | 9.2 mm | Trodden, with small stones and no feature that repeats. `brown_mud` and `_02` have one |
| turf | `leafy_grass` | 1.0 m, own scale | 7.9 mm | Short, flattened, blades in every direction. `grass_ground` is felt; `sparse_grass` has bare patches |
| shingle | `clean_pebbles` | 1.0 m, own scale | 11.7 mm | Flat worn stones of 2 to 4 cm. `ganges_river_pebbles` is handsomer, but its stones reach about 20 cm |
| litter, setts, mud | `leaves_forest_ground`, `cobblestone_square`, `brown_mud_03` | 1.26, 1.0, 1.3 m | 13.1, 12.7, 12.8 mm | Further grounds, ready and waiting for a use. No mud with runnels, weedy slip stone or ploughed field was worth taking |

The library gives no height in metres, so each rise is an **estimate**: set so that the mean slope is near the made layer's (shingle lower, to keep under the 3 per cent of slopes that `detail.test.ts` lets be cut off).

Mean slope and tone spread, made then photographed, at 512 (tone's mean is 0.500 in all):

| | tar | stone | loose | earth | turf | shingle |
| --- | --- | --- | --- | --- | --- | --- |
| slope | 0.287, 0.258 | 0.056, 0.055 | 0.368, 0.357 | 0.069, 0.117 | 0.342, 0.339 | 0.485, 0.332 |
| tone spread | 0.159, 0.149 | 0.162, 0.149 | 0.126, 0.125 | 0.109, 0.108 | 0.136, 0.136 | 0.139, 0.138 |

Seams: the greatest step over an edge is 0.27 to 0.90 of the greatest step inside, for every height and tone. What is broader than 40 texels is taken out of both (16 for the stone), or the eye finds the tile. The mud and, less, the setts still show a repeat at 4 by 4.

## The leaves

One sheet of 1024 by 1024, sixteen sprigs of 256, each upright with its stem at the middle of its cell's foot. Each is laid out by `tools/swatch/leaves.py` from single photographed leaves, in the way the plant sets its own. **The leaves are photographs; the arrangement, the twigs (plain strokes), a small difference of light between leaves and a gain towards June's green are made.** They are stand-ins, not botany:

| Stands for | Made of | Stands for | Made of |
| --- | --- | --- | --- |
| sycamore | nettle leaves, in pairs | bramble | `shrub_01`, in threes |
| oak | `shrub_04`, a rosette, not lobed | ivy | celandine leaves |
| ash | `island_tree_01`, a feather of leaflets | Scots and Monterey pine | `pine_tree_01`, a real pine |
| beech | `tree_small_02` | yew, cypress | fern fronds, darkened |
| elm | `shrub_01`, two-ranked | palm | grass blades in a fan |
| hawthorn | nettle leaves, small, in tufts | grass tuft | `grass_medium_01`, real tufts |
| blackthorn | `searsia_lucida` | bracken | `fern_02` |
| hazel | `shrub_03` | | |

Weakest: the oak (no lobes) and the hawthorn. The grass tuft runs to its cell's sides.

**For `canopy`.** `leafTexture()` (`src/render/photo/load.ts`) gives the sheet or null; `leafRect('oak')` (`plan.ts`) its corner coordinates, v = 0 at the foot; `LEAVES.oak` the cell's side in metres at life size (my estimates). Test the alpha at `LEAF_TEST` (0.5) and never blend. The small copies are made in the worker: each cell's cut-out in each copy is multiplied by the one number that keeps the share drawn as it is in the whole sheet, and colour is averaged by the cut-out, so there is no pale rim. Measured in Chromium, every sprig keeps its share to within 0.02 down to a cell of 8 texels, and within 0.06 at 4. A card needs its own colour variation from its place, as the crowns have now.

## The record

21 assets, 42 maps, 10 files: `src/render/photo/ledger.json`, read only by the tools and the test. The page for a person is `docs/assets/photographed.md`, written from it. Every asset's own page was fetched and says CC0. Poly Haven sends single maps and no archive, so each map has its own SHA-256. `tools/swatch/make.py fetch`, `make` and `page` do the whole thing again. Also named in `SOURCES.md` (a section of its own), the notices (through `tools/notices.cjs`) and one line of the credits.

The record was written before the files were made, but after the maps had been looked at. About 140 MB of maps were fetched in all, one request at a time.

## Weight and memory

- On the wire: six grounds 725 KB, three further 228 KB, leaves 139 KB; **1,092,368 bytes** in all, of 1.5 MB. A player who gets the six and the leaves fetches 0.86 MB.
- The six grounds in other encodings: PNG 2.40 MB, WebP lossless 2.36, JPEG at 80 1.03, WebP at 80 0.97, **WebP at 62 0.73**, AVIF 0.50. At 62 the slopes are off by about a quarter of a mean slope at a texel, which is fine grain and not shape. JPEG at 80 is no closer and larger; AVIF is further off and newer in browsers.
- Texture memory: the six take the made layers' places in the same array, **so nothing is added** on any preset (8.4 MB with small copies, before and after). Each further ground would add 1.4 MB. The leaves are 5,592,404 bytes with their small copies, on whichever preset draws them.
- Decoding, in a worker, software Chromium: nine grounds in 443 ms, the leaves in 326 ms.

## Decisions, each built as recommended and open

- **D512: when they come.** After the title is up, never in the first load; laid only as a file starts. So `PLAYBILL.megabytes` stays 7 for now, and whoever lays them should say "and about 1 MB more while you read" if the figure is to be whole. The loader is built so; the call is part 4's.
- **D513: a phone and Smooth.** They fetch nothing and keep the made ground. Also part 4's to wire.
- **D514: the leaves are stand-ins** (table above). The other way is to allow ambientCG's download host, or to have an oak, a sycamore and a hawthorn sprig photographed.
- **D515: no atlas of normals.** On a crown the light should follow the crown's shape, and a leaf's own relief is not seen past a few metres. It would double the leaves' memory (another 5.6 MB).
- **D516: the photographs give height and tone only; the ground's colour stays the game's paint**, so a photograph's own light and a foreign soil's red do not come with it.

For the owner besides: may `acg-download.struffelproductions.com` be added to the hosts?

## What a photograph would do most for next (nothing fetched)

1. Bark, for the trunks a gull perches beside: one sycamore, one pine.
2. Slate roofs, height and tone: the gull looks at roofs more than at anything.
3. Rubble stone, for the quay walls and the old town.
4. Painted render, for its stains and hairline cracks.
5. An oak and a sycamore sprig, to end the stand-ins.

## Verified

- Typecheck 0, lint 0. Each file alone, exit 0: `photoLedger` 9, `ownership` 6, `playbill` 5, `story` 16, `text` 6.
- The loader run once in Chromium through `tools/cinema/quiet.sh` on the development server: all nine grounds and the leaves came, with a tone's mean of 0.500 to 0.501. The built game was not run and no browser suite was: nothing calls the loader yet.
- `believable` (`decode.ts`) refuses a canvas that gives back noise or a blank, as browsers set against fingerprinting do; it is tested on made-up noise, not in such a browser.
- Pictures: `docs/screenshots/swatch/` (made beside photographed, the further grounds, the leaves).

## Handoffs

- `src/gull/ui/Credits.tsx`: one line, last in the list.
- `tools/notices.cjs`: a part of its own at the end of the file it writes.

## Left

Part 4. In `paving`'s set: `photoGround(name)` gives `h` and `t`, rows from the south, for `packLayer(out, at, n, h, t, tile, rise)`; **the shader's tile must become the photograph's** (`DETAIL` in `detail.ts`: stone from 0.8 to 1.5 m, loose 1.2 to 1.0, earth 2.2 to 2.0, turf 1.1 to 1.0, shingle 1.7 to 1.0), and `readDetail` writes it into the shader as a number, so it wants a uniform if made and photographed are both to be had. Then the frames on three presets, `gate`, `budget`, `touch` and the load time.

## For CLAUDE.md

- **Photographed surfaces have a ledger, and nothing ships that is not in it.** `src/render/photo/ledger.json` has a row for every asset (CC0 only) and every file in `public/photo/`, with hashes; `tests/gull/photoLedger.test.ts` fails on a file without a row, a changed file, or a directory over 1.5 MB. Write the asset's row first, then `python3 -I tools/swatch/make.py make <maps>` and `page`, then `node tools/notices.cjs`, and copy any new `tile` or `rise` to `src/render/photo/plan.ts`. Each picture is opaque with its second half below its first (height over tone, colour over cut-out), because a canvas spoils the colour under a clear texel. The loader (`load.ts`) gives null for whatever does not come, and the made ground stays. A leaf's alpha is tested at 0.5, never blended: its small copies are made to keep the share drawn (`leafLevels`).
