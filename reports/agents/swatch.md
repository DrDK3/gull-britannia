# swatch: photographed surfaces

Branch `agent/swatch`, 27 December 2026. (When parts 1 to 3 were written:) Part 4 (laying the ground) awaits the lead's word that `paving` is on `lead/b10`; it was not when this was written. **Nothing in the game draws a photograph yet**: the files, the record, the loader and the tests are ready, and no shader, ground or tree file is touched.

## Part 4: the grounds laid (27 December 2026)

Five of the six grounds are now photographs on Balanced and Ultra. The stone is still the made one. Smooth and telephones are as they were.

**Is the photograph better at a gull's feet?** Judged from pairs of the same eye, made beside photographed (`docs/screenshots/swatch/laid-*.jpg`, made on the left).

| Ground | Laid | Why |
| --- | --- | --- |
| tar | photograph | Better, a little. The made chippings lie in even rows like scales; the photograph's are uneven and the wear is patchy |
| **stone** | **made, kept** | **The photograph is worse.** Its tile is 1.5 m, so a texel is twice as large: flags and kerbs go soft and streaked, and the kerb loses granite's speckle |
| loose | photograph | Better. Clinker and small stones where the made one reads as cobbles |
| earth | photograph | Much better: crumbs and small stones where there was a blur. On the Boat Float's silt too, where the wet catches them; a walker sees little change |
| turf | photograph | Better, a little: tangled where the made one looks combed. Hardly to be told apart from a walker's height |
| shingle | photograph | Better: pebbles of 2 to 4 cm where the made stones, close to, were as large as cobbles |

Wet and night: the pools, their edges and the film lie as they did, on both. The low sun brings no grid out in any picture taken. The setts are the paint's own, so `ground-setts` has no use yet.

**How.** `src/render/photo/lay.ts`. The photographs' own worker packs each ground as a layer (`packLayer`, now in `src/render/ground67/pack.ts`, still to be had from `detail.ts`). `layGrounds` copies the array as it lies, puts in what has come, and calls `setDetail`. What does not come leaves its made layer.

**One departure from the brief.** It asked for the tiles to be changed in `DETAIL` and nowhere else. `DETAIL`'s numbers were written into the shaders, so changing them would have resized the made ground on Smooth and wherever a photograph fails to come. `DETAIL` keeps the made set's sizes, a photograph's are in `photo/plan.ts`, and the shader reads whichever is laid from a uniform (`uDetailTile`, set by `setDetail`). `readDetail` is called as before; `gDetail` no longer takes a tile. A shader of its own that reads the detail binds `uDetailTile` beside `uDetail`.

**D512, when.** Asked for once the title is up. Laid as a dossier opens or a file starts, and sent to the card then and there; what comes later waits for the next file. Never in play. A player who opens a file before they have come plays that one on the made ground.

**D513, who.** Not where the main pointer is a finger, not with Smooth's scenery, and (my addition) not when the browser is asked to spare data. Choosing Balanced or Ultra later brings them then. Going down to Smooth in the same visit leaves what is laid.

**What it costs**

| | Smooth, telephones | Balanced | Ultra |
| --- | --- | --- | --- |
| Download | none | 617,772 bytes, after the title | the same |
| Draw calls, triangles | none | none: equal in every pair | none: equal in every pair |
| Texture memory | none | none: the same array | none |
| A pixel | one uniform read for a constant | the same | the same |
| As a file opens | none | about 5 to 12 ms to copy and 5 ms to send, once a visit (software renderer; not measured on a card) | the same |

`PLAYBILL.megabytes` stays 7: it is the weight to the title, and that is unchanged. `public/photo/` still ships five files nobody fetches (stone, litter, setts, mud, and the leaves until `canopy` hangs them).

**Verified**

- Smooth: three gull's-eye pictures from the build before (bef1b73) and after. The ground is the same to the pixel; what differs is in the upper half, which moves.
- `budget` run here on the built game: 37 of 37. Two checks are new: on Balanced all five are asked for after the title and are laid, and on Smooth none is asked for. `gate` and `touch` were left to CI: CIRESULT
- Load to the title, high scenery, alternated, one run each: 85.4 and 30.9 s before, 39.4 and 25.9 s after. The machine was far too busy for these to show anything either way. What stands at the title is equal: 1,348 geometries, 8,258,296 vertices, 57 textures, 57 programs.
- Typecheck 0, lint 0; `photoGrounds` (new), `photoLedger` and `detail` 25 together, all passed. No bake, and nothing solid changed.
- Pictures were taken at 640 by 360 on a software renderer: Balanced at 20 eyes, Ultra at 8. Nobody has seen it on a real card.

**Refused:** nothing.

**Handoffs** (each a line or two): `src/render/roads.ts`, `src/render/dart.ts`, `src/render/green/ground.ts`, `src/gull/view/mud.ts`, `src/render/ground67/{detail,uniforms,slips}.ts`, `src/gull/app/game.ts` (`bringGrounds`, `layGrounds`), `tests/e2e/budget.e2e.cjs`.

**Left:** a stone whose own scale is under a metre, if the kerbs are to be photographed. The leaves are `canopy`'s. Seen in passing and not mine: on the foreshore at (220, 555) a footpath's pale strip has a hard edge against the dark shingle, and shows it more than any texture.

## The second sitting (27 December 2026)

The owner allowed `acg-download.struffelproductions.com`, so ambientCG's archives came. `fetch.py` follows its redirect from `ambientcg.com` to that one host and to no other; nothing was refused. What the first sitting said below still holds, except where this section says otherwise.

**The leaves, sprig by sprig** (`docs/screenshots/swatch/leaves-before-and-after.jpg`). Only the oak and the ivy are named by the library's own tags; the rest I judged by eye from the leaf's shape, and a botanist might differ.

| Sprig | Made of now | Which it is |
| --- | --- | --- |
| oak | `LeafSet016` | **The real plant**: tagged "Oak" |
| ivy | `LeafSet017` | **The real plant**: tagged "Ivy" |
| beech | `LeafSet024` | The real plant by my eye |
| hazel | `LeafSet009` | The real plant by my eye |
| cypress | `LeafSet019`, scale-leaved sprays | A cypress or its near kin by my eye; which one, not known |
| sycamore | `LeafSet010`, a maple with pointed lobes | Nearer: a maple, but a Norway maple's shape |
| elm | `LeafSet014`, toothed and strongly veined | Nearer: a hornbeam's kind of leaf, without the elm's uneven foot |
| ash | `LeafSet001`, drawn narrower, as leaflets | Nearer: green and toothed, but another tree's leaf |
| blackthorn | `LeafSet003`, finely toothed, widest past the middle | Nearer: a plum's kind of leaf |
| pine, grass tuft | as before | A real pine and real grass |
| bracken | as before (`fern_02`) | Another fern |
| hawthorn, bramble, yew, palm | as before | **Still stand-ins** (nettle, `shrub_01`, fern, grass blades): ambientCG had nothing nearer |

The sheet's layout, `leafRect`, `LEAVES`, `LEAF_TEST` and the texture memory (5,592,404 bytes) are unchanged. Now weakest: the hawthorn and the yew.

**The grounds.** Setts: `PavingStones070` for `cobblestone_square`, 1.15 m, rise 12.7 mm. Four by four, the old one shows a regular dotted pattern and the new one only faint bands; it is better, not perfect. `PavingStones119` repeats a broken stone. Mud: **`brown_mud_03` kept**. `Ground083` and `Ground025` show their tile as much, and `Ground050`'s ripples show it far more. No weedy slip stone was fetched or found in the catalogue's names. The six are untouched.

**The record.** 24 assets, 14 from Poly Haven and 10 from ambientCG; 48 maps; 10 files. `libraries` in the ledger is a list, each with its licence page, and each asset names its own. An ambientCG asset has its archive's hash as well as its maps'. Its asset pages carry the library's own statement that all assets are CC0, and name no person, so the record says "no person named". `make.py make <maps> setts leaves` makes only what is named. The rows were written before the shipped files were made; a trial sheet was drawn in scratch first.

**Weight.** 1,130,808 bytes in all (setts 88,798; leaves 150,406). About 290 MB were fetched over both sittings, so little is left under 300.

**D514** is now smaller: four stand-ins, and four that are only nearer.

**Verified.** Typecheck 0, lint 0; alone, each exit 0: `photoLedger` 9, `ownership` 6, `playbill` 5, `story` 16, `text` 6. `make.py fetch` was tried on the ten archives already here, not over the network again. The loader was run once in Chromium on the development server: all nine grounds (346 ms) and the leaves (227 ms) came, every tone with a mean of 0.500, and every sprig keeps its share drawn to within 0.02 down to a cell of 8 texels (0.06 at 4). The page logged one 404, which is not one of the photographs and was not traced.

**Housekeeping.** The `.pyc` is out of the branch and the scripts write none. `lead/b10` at 17fde15 is merged.

# The first sitting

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

## For CLAUDE.md

- **Photographed surfaces have a ledger, and nothing ships that is not in it.** `src/render/photo/ledger.json` has a row for every asset (CC0 only, from either of two libraries) and every file in `public/photo/`, with hashes; `tests/gull/photoLedger.test.ts` fails on a file without a row, a changed file, or a directory over 1.5 MB. Write the asset's row first, then `python3 -I -B tools/swatch/make.py make <maps> [names]` and `page`, then `node tools/notices.cjs`, and copy any new `tile` or `rise` to `src/render/photo/plan.ts`. Each picture is opaque with its second half below its first (height over tone, colour over cut-out), because a canvas spoils the colour under a clear texel. The loader (`load.ts`) gives null for whatever does not come, and the made ground stays. A leaf's alpha is tested at 0.5, never blended: its small copies are made to keep the share drawn (`leafLevels`).
- **The grounds near the eye are made, and five of them are photographs on Balanced and Ultra.** `LAID` (`src/render/photo/lay.ts`) names them: tar, loose, earth, turf and shingle; the stone's photograph was worse and is not laid. They are asked for after the title (`Game.bringGrounds`: never on Smooth, on a telephone or for a saver of data) and laid only as a dossier opens or a file starts (`Game.layGrounds`), so no ground changes under a standing gull; what does not come leaves the made layer. A made layer's size is in `DETAIL` (`src/render/ground67/detail.ts`), a photograph's in `src/render/photo/plan.ts`, and the shaders read the one that is laid from `uDetailTile`: a shader that reads the detail binds it beside `uDetail`. The `budget` suite holds who fetches them and when.
