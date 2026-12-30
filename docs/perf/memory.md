# What the page holds in memory (C-16)

Measured on 30 December 2026 on the software renderer here, at 640×360, with `tools/memory/heap.cjs` (the source
served unbuilt, so that every live allocation has its file and function) and, for the built game, with the keyboard
suite's `heapKept` (`tests/e2e/lib.cjs`). Nobody has held a real telephone: what one allows is not known here.

## The figures

"Kept" is the JavaScript heap after two forced collections. The buffers are the typed arrays behind it (vertices, the
collision grids, sounds), which the heap's figure does not count.

| | Smooth | Balanced |
| --- | --- | --- |
| Heap kept at the title, before | 430 to 435 MB | 485 MB |
| Heap kept at the title, now | 158 to 160 MB | 162 MB |
| Heap kept a minute into File 1, before | 443 MB | 494 MB |
| Heap kept a minute into File 1, now | 170 to 171 MB | 172 MB |
| The built game's heap kept at the title, before | 439 MB | 498 MB |
| The built game's heap kept at the title, now | 162 MB | 174 MB |
| Buffers at the title (unchanged) | 507 MB | 553 MB |
| Buffers a minute into File 1 (unchanged) | 647 MB | 708 to 710 MB |

So a minute into File 1 on Smooth the page held about 1.1 GB and holds about 830 MB now.

## What held the heap

The town's builders gather their vertices in plain lists of numbers, eight bytes a number, and make typed arrays of
them when the mesh is made. A list is not let go by that: it lives as long as anything that can still reach it, and a
builder's closures are kept (a material's shader hook, a callback handed to another builder, the object itself kept
for a later use). The sampling profile's live allocations before the change, by what made them:

| Lists | Kept by | MB |
| --- | --- | --- |
| The roofs' furniture (`Roofscape`: `tri` from `ridge` 72, from `stack` 24) | the object, kept for the aerials' light at night | 96 |
| The house walls' tiles (`emitWall` and the roofs' `tri` in `buildBuildings`) | the builder's closures, and the walls' records of their tiles | about 83 |
| The landmarks' three kits (`Kit`: the solid one, the fine one, the near fronts') | the kit's own `ground` callback and the builders it was handed to | about 100 |
| The quay walls (`quayMesh`) | the material's shader hook, a closure of the same function | 12 |

Each is emptied once its mesh exists (`Kit.release`, called by the scene's builder; the end of `Roofscape.group`;
the tiles after their meshes in `buildBuildings`; `quayMesh`). A test's own kit keeps its lists. That nothing drawn
changed was held three ways: `tools/memory/sum.cjs` gives the same sum over every number of the fixed scenery's
geometry with and without the change (Smooth: 1,157 meshes, 60,065,734 numbers; Balanced: 1,179 and 71,029,651); a
trial bake changed no cell and no list; and the 28 test files that build the town pass.

The keyboard suite caps the heap kept at the title at 260 MB. It read 158 MB on the new build and 428 MB on the old.

What is left alive (137 to 140 MB by the sampler on Smooth) is spread thin: the wall builder's records 17 MB, the
hedgebanks' ways 9, the river's traffic 8, the roads 7, three.js 10, the browser's own 28.

## The buffers, which are not changed

A census of every buffer the scene can reach, a minute into File 1:

| | Smooth | Balanced |
| --- | --- | --- |
| The scene's geometry | 414 MB | 473 MB |
| Canvases (the painted sheets' sources) | 83 MB | 83 MB |
| The collision grids (`World.grids`: `h` and `drop` are 32-bit floats, 18 MB each) | 47 MB | 47 MB |
| The sounds, as far as they had been made | 21 MB | 17 MB |
| Pictures' own data | 2 MB | 2 MB |

The largest meshes on Smooth: the stacks on the roofs 39 MB (54 on Balanced), the parked cars 36, the terrain 34 and
the town's ground 19, the roads 32 (42 on Balanced), the house walls 26, the landmarks' fine work 13 and their solid
work 13, the berthed boats 10, the battery 9 (23 on Balanced), the cruiser 7, the flock 7.

three.js keeps every vertex in the page after it has gone to the graphics card. That copy is what lets a lost graphics
context be restored in place (`GullScene.onContextRestored`); no suite proves that it is.

## What could be done next, and has not been

1. **Let the largest meshes' copies go once the card has them** (D685). The eight largest are about 210 MB on Smooth.
   A lost context would then have to reload the page, and the player's place in a file would be lost. A decision for
   the owner, and best taken after the game has been seen on a real telephone.
2. **Smaller numbers a vertex.** Normals and colours as normalised integers would take perhaps a quarter off the
   geometry, in the page and on the card alike. Every shader that packs flags into an attribute must be read first,
   and the pictures compared: dark colours band in eight bits.
3. **The collision grids as the 16-bit integers they are on disk.** Some 20 MB, but the game reads them on every
   step, and a height read by another sum can move a scripted flight.
4. **The canvases.** A painted sheet's canvas is kept as its texture's source: the same choice as the first.
