# fauna: the animals, and the wildlife of the Dart (O-112, O-113)

Branch `agent/fauna`, from `lead/b10` at 610c172, `lead/b10` merged at 2bec511. The spotter's badges are `badges`' part; what it needs is under "For badges".

## What changed

- **The flock** (25 or so gulls a file) has species and ages by each bird's own number: a third brown first- and second-summer birds, the highest bird on its feet a great black-backed, the rest herring, lesser black-backed and black-headed, each with its size and paint (`src/gull/view/fauna/flockPlumage.ts`). What the flock does and where is unchanged.
- **The street's dogs** are a collie, a spaniel, a labrador and the terrier there was, dealt in turn, with tails that wag near the camera. They were three alike in the first pictures: the number they were dealt by happened to come out the same.
- **The fields' cattle and sheep** (174) were boxes on box legs. Within 130 m of the camera they are now modelled beasts that graze, walk and look up; further off the scenery's own shapes stand for them, moved to where the game has them.
- **Comrade Coco** was looked at and left alone. So was the player's gull.
- **New**: 46 species beyond the four gulls: birds, eight cats (three named), fox, otter, hedgehog, rabbit, bat, seal, porpoise, crab, mullet, mackerel, horse. Registry `src/gull/game/wildlife.ts`; places `wildlifePlan.ts`; habits `wildlifeHabits.ts`; the footing rules `wildlifeGround.ts`; the herds' places `wildlifeHerds.ts`; drawing `src/gull/view/fauna/`.
- **Research**: `docs/1967/wildlife.md`, with what was read, what is general knowledge and what was guessed.

## The registry

| Id | Name | Rarity | Hint | Solid | How many | Triangles near / far | Drawn to (m) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `herring-gull` | Herring Gull | common | Everywhere there is lunch | no | 23 | flock / flock | 450 |
| `great-black-backed-gull` | Great Black-backed Gull | uncommon | The highest perch in sight | no | 2 | flock / flock | 450 |
| `lesser-black-backed-gull` | Lesser Black-backed Gull | uncommon | Among the herring gulls | no | 3 | flock / flock | 450 |
| `black-headed-gull` | Black-headed Gull | uncommon | Low over the water | no | 7 | flock / flock | 450 |
| `pigeon` | Town Pigeon | common | Roofs, ledges, under café tables | no | 24 | 1236 / 338 | 158 |
| `jackdaw` | Jackdaw | common | Chimneys and church towers | no | 15 | 1236 / 338 | 158 |
| `house-sparrow` | House Sparrow | common | Gutters, quays, crumbs | no | 22 | 1236 / 338 | 110 |
| `starling` | Starling | common | Lawns and roof ridges | no | 12 | 1236 / 338 | 110 |
| `swift` | Swift | common | Round St Saviour’s tower | no | 15 | 1148 / 282 | 202 |
| `swallow` | Swallow | common | Low over the river and the slips | no | 12 | 1236 / 338 | 158 |
| `house-martin` | House Martin | common | Under the eaves by the water | no | 11 | 1236 / 338 | 134 |
| `blackbird` | Blackbird | common | Garden walls | no | 4 | 1236 / 338 | 120 |
| `robin` | Robin | common | Gardens and churchyards | no | 4 | 1236 / 338 | 110 |
| `cormorant` | Cormorant | common | Channel marks, wings out to dry | no | 7 | 1250 / 346 | 420 |
| `shag` | Shag | uncommon | The rocks under the castle | no | 3 | 1282 / 378 | 346 |
| `grey-heron` | Grey Heron | uncommon | The mud, at low water | no | 4 | 1268 / 370 | 420 |
| `mute-swan` | Mute Swan | common | The Boat Float and the creek | no | 8 | 1316 / 368 | 420 |
| `mallard` | Mallard | common | The Boat Float | no | 14 | 1236 / 338 | 269 |
| `oystercatcher` | Oystercatcher | uncommon | The foreshore, at low water | no | 7 | 1236 / 338 | 206 |
| `rock-pipit` | Rock Pipit | uncommon | Bayard’s Cove and the castle rocks | no | 4 | 1236 / 338 | 110 |
| `gannet` | Gannet | uncommon | The Range, over mackerel | no | 8 | 1236 / 338 | 420 |
| `buzzard` | Buzzard | uncommon | Over the woods, going round | no | 5 | 1250 / 346 | 420 |
| `kestrel` | Kestrel | uncommon | Still in the air above rough grass | no | 3 | 1250 / 346 | 360 |
| `rook` | Rook | common | The fields above the town | no | 13 | 1236 / 338 | 221 |
| `carrion-crow` | Carrion Crow | common | Fields and the foreshore | no | 6 | 1236 / 338 | 226 |
| `cat-tabby` | Tabby Cat | common | Walls and quays | no | 2 | 1256 / 398 | 360 |
| `cat-black` | Black Cat | common | Walls and doorsteps | no | 2 | 1256 / 398 | 360 |
| `cat-ginger` | Ginger Cat | common | Wherever the sun is | no | 2 | 1256 / 398 | 374 |
| `cat-black-white` | Black and White Cat | common | Walls by the water | no | 2 | 1256 / 398 | 360 |
| `cat-tortoiseshell` | Tortoiseshell Cat | uncommon | Walls in the old town | no | 2 | 1256 / 398 | 346 |
| `cat-station` | Fares, the Station Cat | rare | Kingswear station | no | 1 haunt(s), 85% | 1256 / 398 | 384 |
| `cat-dolphin` | Bitters, the Dolphin’s Cat | rare | The Dolphin in Market Street | no | 1 haunt(s), 85% | 1256 / 398 | 384 |
| `cat-ship` | Starshina Vaska | rare | The cruiser’s forecastle | no | 1 haunt(s), 85% | 1256 / 398 | 384 |
| `south-devon-cattle` | South Devon Cow | common | The fields above the town | yes | herds | 1288 / 446 | 420 |
| `sheep` | Sheep | common | The fields above the town | yes | herds | 1216 / 398 | 420 |
| `horse` | Horse | uncommon | A paddock on the hill | yes | 2 | 1246 / 398 | 420 |
| `rabbit` | Rabbit | common | The turf by the castle | no | 13 | 1216 / 398 | 202 |
| `shore-crab` | Shore Crab | common | The mud, when the tide is out | no | 8 | 428 / 304 | 110 |
| `grey-mullet` | Grey Mullet | uncommon | A shadow in the Boat Float | no | 3 | 700 / 364 | 240 |
| `mackerel` | Mackerel | uncommon | Breaking the surface in the Range | no | 3 | 900 / 468 | 168 |
| `kingfisher` | Kingfisher | rare | Old Mill Creek | no | 2 haunt(s), 50% | 1236 / 338 | 110 |
| `peregrine` | Peregrine | rare | The College’s cupola, or the castle | no | 2 haunt(s), 45% | 1250 / 346 | 420 |
| `grey-seal` | Grey Seal | rare | The castle rocks and the outer buoy | no | 2 haunt(s), 55% | 672 / 218 | 420 |
| `porpoise` | Harbour Porpoise | rare | The Range, off the mouth | no | 1 haunt(s), 40% | 500 / 188 | 420 |
| `otter` | Otter | rare | Old Mill Creek, well up it | no | 2 haunt(s), 35% | 1216 / 398 | 420 |
| `cirl-bunting` | Cirl Bunting | rare | A hedge above either town | no | 2 haunt(s), 45% | 1236 / 338 | 110 |
| `barn-owl` | Barn Owl | rare | Rough grass above either town | no | 2 haunt(s), 40% | 1250 / 346 | 420 |
| `fox` | Fox | rare | Rough ground above Sandquay and Kingswear | no | 2 haunt(s), 40% | 1256 / 398 | 420 |
| `hedgehog` | Hedgehog | rare | The Gardens, or St Saviour’s churchyard | no | 2 haunt(s), 40% | 738 / 232 | 115 |
| `greater-horseshoe-bat` | Greater Horseshoe Bat | rare | Over the river, in the dark | no | 2 haunt(s), 75% | 1180 / 314 | 178 |

"How many" is laid out in free flight; for a rare find it is its haunts and the share of sittings in which it is about. In a file, haunts near its own things are left out. Kinds with several looks have the triangles of the first.

## How it works

- **Laid out by place.** Each haunt has its own random stream; nothing reads the preset. Everything stands on `footAt`, swims at the water's level now, and keeps 6 m from a file's things (3 m in free flight, 25 m for cats), off roads, rails, the tank's sweep and the helicopters' stations.
- **The rare finds are turned out each sitting** (`Wildlife.turnOut`, called by the controller as the jets' seed is). Free flight's mission seed is fixed, so without this some would never have been seen in it. A page driven by a script is always sitting 0.
- **The cat** crouches at a gull on its feet within 8 m, stalks, springs and swipes: a shove, never a tumble, nothing dropped, no incident. None does so in a lesson or within 25 m of a file's points. It runs from dogs and the tank.
- **Only the grazing beasts are solid** (`WildBeasts`, a driver in `World.movers`; kind 'beast' in `ALIVE_KINDS`). Every other creature gets out of the gull's way.
- **Drawing**: one skinned mesh in the rigs' own material, ten near shapes and forty far, near ones only in the shadows. Feet follow the drawn ground beyond the fine grids, as the street's people's do.

## For badges

- `Wildlife.creatures` lists everything alive, with `seen === false` for one that is not about; `faunaRange(size)` (`src/gull/view/fauna/faunaView.ts`) is how far off a creature is drawn, so a spotting distance must be shorter.
- The four gulls are drawn by the flock to 450 m. The bat is about only in the files after sunset (4, 5 and 6 by the policy). All other rare finds can be met in free flight.
- `turnOut` replaces the rare creatures in `creatures` before play starts: read the list after the file has begun, not when the mission is made.

## Checked

Each test file run alone, all exit 0.

| What | Result |
| --- | --- |
| Pilots `m1` to `m8`, before and after | 6, 5, 9, 7, 8, 6, 7, 1 passed, the same both times; run again on the last code |
| `strangerFinishes1`, `2`, `34`, before and after | 1, 1, 2 passed, the same both times |
| `strangerFinishes5`, `6`, `7a`, `7b`, `8`; `firststarts1`, `2`; `openings` | 1, 2, 10, 10, 2; 1, 2; 10 passed. After only: no clean run was taken before |
| `solids` 24, `townsfolk` 10, `peopleTown` 6, `streams` 4, `tankPatrol` 11, `jets` 49, `jetsFiles` 16, `helicopters` 19, `trains` 7, `medals` 17, `story` 16, `text` 6, `movers` 8, `platform` 9, `platformFolk` 4, `people` 17, `handThings` 3 | passed |
| `wildlife` 16, `wildlifeGround` 1, `faunaView` 4 (new) | passed |

The strangers, `firststarts` and `openings` ran before the last changes, which touch drawing, the hints' text and the rare finds' re-dealing (called by the controller only, not by a test's mission).

**The flock is unchanged**: `wildlife.test.ts` compares every bird's place and heading over 40 s of File 1 with a flock that has no wildlife beside it, to the number. **No person, bench or dog moved**: no plan was edited; `streams`, `peopleTown` and `townsfolk` pass. **Nothing reaches the bake**: every mesh is named in `SKIP`, held by a test; no bake was run, so the lead's trial bake is the proof.

**Gate** 31 of 31 before and after: 55 programs of 56 both times, 7,468,439 vertices before, 7,468,295 after. (The after run was before the last change, which only leaves out gulls behind the camera.) **Budget** 35 of 35 before and after, no cap raised:

| View | Smooth, before | after | cap | Balanced, before | after | cap |
| --- | --- | --- | --- | --- | --- | --- |
| Roofs | 3.53 M | 3.60 M | 3.65 M | 8.57 M | 8.67 M | 8.80 M |
| Lower Ferry | 3.99 M | 4.04 M | 4.15 M | 8.47 M | 8.54 M | 8.75 M |
| File 1's opening | 3.98 M | 3.96 M | 4.20 M | 11.36 M | 11.32 M | 11.65 M |
| File 6's opening | 3.91 M | 3.83 M | 4.05 M | 13.85 M | 13.73 M | 13.90 M |

The files' openings are lighter because a hidden gull of the flock is no longer sent to the card. The roofs view on Smooth has only about 50,000 triangles left under its cap.

**Pictures** in `docs/screenshots/fauna/`: `before/`, `after/`, `rare/`, `presets/` (Smooth, Ultra, reduced motion). For the rare finds the sitting was re-dealt by the script until each was about. They were taken over several builds, so some coats in `after/` (pigeon, sparrow, blackbird, robin, mallard, oystercatcher, kestrel, gannet, tabby, shag, two cats) are from the first of them.

## Read, known and guessed

In `docs/1967/wildlife.md`, by species. All sizes and proportions are from memory. The haunts are guesses, except that the cattle and sheep stand where the scenery had them. Five pages were refused for too many requests and were not asked for again.

## Sounds wanted (none made)

Jackdaw's "chack"; rook's caw; swifts' scream round the tower; oystercatcher's pipe; sparrows' chatter; blackbird's song and its alarm; pigeon's coo and its wing clap; swan's hiss; mallard's quack; heron's croak; buzzard's mew; peregrine's scold; kingfisher's whistle; barn owl's screech; cat's hiss with the swipe, and a purr; cow's low; sheep's bleat; horse's snort; seal's snort; porpoise's puff; hedgehog's snuffle; dog's bark.

## Handoffs

- `src/gull/app/game.ts`: the rare finds' sitting; the drawn foot given to the mission's view.
- `src/gull/game/movers.ts`: 'beast' in `ALIVE_KINDS`.
- `src/gull/view/heightCapture.ts`: `fauna`, `herd-cattle`, `herd-sheep`, `gull-flock`, `street-dogs` in `SKIP`. The herds were never in the grids' ground there, so the lead's trial bake should change no cell and no list.
- Marked `// Gull Britannia: (fauna)`: `src/render/green/townGreen.ts` (the herds' names), `src/render/period/streetDog.ts`, `crowdProps.ts`, `src/render/population.ts` (the tails).

## For the owner (open)

- **D397** The cat's swipe shoves and does no more. Recommended as built; a cat that empties the beak would be a hazard in every file.
- **D398** Each rare find is about in 35 to 75 per cent of sittings (the named cats in 85). Recommended: keep, and look again once badges are played for.
- **D399** A third of the town's gulls are brown immatures. True to life, but it makes the flock look less like the hero. Recommended: keep.
- **D400** Three invented named cats: Fares (Kingswear station), Bitters (the Dolphin), Starshina Vaska (the cruiser). Recommended: keep the names.
- **D401** Left out as wrong for June 1967 or unseen by a gull: the little egret, winter waders, badger, squirrel. Collared dove could be added. Recommended: leave.
- **D402** Otter, fox, hedgehog and barn owl are about by day in free flight, because free flight is always daylight. Recommended: keep until free flight has an evening.

## Left

- The heron, wading at the foot of a steep bank, was seen only from a distance in a picture.
- The cruiser's cat may sit on a gun barrel as readily as on the deck.
- File 7's gull at the gunport was not looked at; its dark-backed defector was, and is right.
- No picture was taken of the rook, swift or house martin worth keeping, nor of the peregrine on the College.
- Commit 4688e90 went in without the attribution lines; history was not rewritten to add them.

## For CLAUDE.md

- **The wildlife is a registry, a plan and one mesh.** `SPECIES` (`src/gull/game/wildlife.ts`) names every kind of animal: add, never rename or remove, because the spotter's book is kept by those ids. Where each lives is `HAUNTS` and `RARE` (`wildlifePlan.ts`), each haunt on its own random stream and never by the preset, on `footAt` or on the water as it is, 6 m from a file's own things and off roads, rails, the tank's sweep and the helicopters' stations; `WILDLIFE_POLICY` says what light a file has. The rare finds are turned out afresh each sitting (`Wildlife.turnOut`, from the controller), a scripted page's always the same. Only cattle, sheep and horses are solid (`WildBeasts`, 'beast' movers); everything else gives way. A cat stalks a gull on its feet and shoves it, never in a lesson or within 25 m of a file's points. They are drawn as one skinned mesh in the rigs' material (`src/gull/view/fauna/`: a new kind of body needs no new shader, and must fit `FAUNA_POOLS`); beyond 130 m the fields' herds are the scenery's instances (`herd-cattle`, `herd-sheep`), moved to where the game has them, and `wildlifeHerds.ts` is a frozen copy of their places: change the green's herds and it must be taken again. The flock's birds have species and ages by their own number (`gullOf`), painted over the one model (`flockPlumage.ts`): nothing the flock does reads it. None of it reaches the bake (`SKIP`). `tests/gull/wildlife.test.ts`, `faunaView.test.ts`; pictures with `tools/fauna/shots.cjs`; research in `docs/1967/wildlife.md`.
