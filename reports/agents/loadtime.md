# loadtime: the wait before the title

Branch `agent/loadtime`, 24 December 2026. Brief: `reports/agents/briefs/loadtime.md`.

**In short.** The title comes in about seven tenths of the time it did (25.3 to 18.6 s, and 27.2 to 18.9 s, on the
software renderer here). The brief asked for six tenths: **that is not reached**. Not a triangle, a vertex or a draw call
of the picture has changed. The gain on a real graphics card is not known: nothing here could measure one.

## The time, before and after

Medians of three runs, ms, 1280×720, `node tools/measure-load.cjs <url> 3`. "Before" is this branch's first commit, which
only adds the marks. The machine was never quiet (load average 2.2 to 4.5: other agents' tests), so each pair was taken
back to back and only the ratios mean much.

| | before | after | ratio | before | after | ratio |
| --- | --- | --- | --- | --- | --- | --- |
| data | 2,558 | 2,485 | | 2,670 | 2,669 | |
| the town raised | 16,050 | 15,960 | | 16,976 | 16,355 | |
| collision read | 16,331 | 16,221 | | 17,375 | 16,649 | |
| **title** | **25,291** | **18,591** | **0.74** | **27,184** | **18,899** | **0.70** |
| the picture drawn | 31,380 | 23,961 | 0.76 | 37,006 | 26,643 | 0.72 |

Single runs to the title: before 25.3, 25.6, 24.8 and 27.2, 31.9, 26.2 s; after 18.8, 18.6, 18.4 and 19.5, 18.9, 18.9 s.
An earlier pair, taken before the last changes, gave 28.5 to 24.3 s. One more run of three after the change read 36.7 to
51.6 s, with another agent's browser up beside it: thrown away.

"The picture drawn" is new: the title's words go up when the page has *asked* for the first frame, and a software
renderer is still drawing it then. The tool now waits for that too.

The town takes as long to raise as before although its own work is less, because the graphics side's work now happens in
the same seconds and some of it makes the page wait. The steps, ms and share of the raising (first pair):

| Step | before | | after | |
| --- | --- | --- | --- | --- |
| buildings | 5,227 | 39.5% | 4,631 | 35.4% |
| street | 1,465 | 11.1% | 1,060 | 8.1% |
| woodland | 1,207 | 9.1% | 1,149 | 8.8% |
| ground-roads | 1,175 | 8.9% | 1,426 | 10.9% |
| roads-mesh | 1,162 | 8.8% | 989 | 7.6% |
| marks-mouth | 803 | 6.1% | 830 | 6.4% |
| terrain | 529 | 4.0% | 503 | 3.8% |
| ferries | 472 | 3.6% | 753 | 5.8% |
| railway | 361 | 2.7% | 581 | 4.4% |
| moored-boats | 279 | 2.1% | 356 | 2.7% |
| tiles | 229 | 1.7% | 401 | 3.1% |
| quays | 203 | 1.5% | 246 | 1.9% |
| ground-rest | 79 | 0.6% | 89 | 0.7% |
| ships-piers | 14 | 0.1% | 33 | 0.3% |
| water-mask | 12 | 0.1% | 13 | 0.1% |

`data` is the browser starting, the files fetched and unpacked, and about 0.6 s of the page's own work (the pads, the
quay walls, the moored fleet's plan, the 1967 repaint). It was looked at and left.

## At the title

| | before | after |
| --- | --- | --- |
| geometries made | 1,569 | 1,569 |
| vertices | 7,524,737 | 7,026,884 |
| geometry in memory | 340.2 MB | 316.3 MB |
| programs in the first picture | 63 | 51 |
| geometry after 300 frames of free flight / of File 1 | 348.3 / 354.7 MB | 348.3 / 354.7 MB |

The memory after play was read after 300 frames (some three minutes here), not after one minute by the clock.

## What was done, by the brief's items

1. **Marks and table.** Built. `loadStep` (`src/render/loadMarks.ts`), `tools/measure-load.cjs`, `tools/count-scene.cjs`;
   `PROFILE=<file>` writes a CPU profile.
2. **Near models held back.** Built for the vehicles only. `later` (`src/render/later.ts`) holds a making back; the
   `Fleet` makes each vehicle's near model a step at a time and puts them in the batch at once. Made under the title, the
   briefing and the results, 4 ms a frame (one model at least); the rest at `startOperation`, before a survey, and at any
   frame of a frozen game; `game.flushBuilds()` for the tools. Until then a vehicle is drawn plain. **Not held back**,
   with what each costs in the profile: the people's near shapes (0.14 s) and the moored boats' deck gear (0.15 s), which
   would each need their batches made growable; helicopters, jets, carriages and the files' props, under 0.1 s together
   where the profile shows them at all.
3. **Shaders.** Built. The largest saving. On this renderer the first frame took 11.5 s, against under 2 s for the next:
   the wait was each material's first *draw*, not its compiling. Now each part of the town, as it is added, has the
   materials the title's camera sees compiled and drawn once on a triangle in an off-screen picture (`warm.ts`,
   `GullScene.warm`), while the page builds the next part. Instanced meshes with nothing in them (jets, smoke) made a
   program each for no picture: they wait until after the title. No programs were merged. The old `warmUp` did nothing here
   (this browser has no parallel compile) and on Ultra compiled the wrong programs; the second is put right.
4. **Work done twice.** Built, in part: exact short cuts in `treelessAt`, `clearedAt`, `nossShedAt`, `landmarkFor`, the
   rail's `nearest`, `rdycWallSide`, `drawnGround` and the towns' heights (kept once worked), `onCarriageway`, the rows'
   cells, and a needless copy in the coast's rocks that also filled the console with some 2,600 warnings a load.
5. **Caps that do not flake.** Built. `TITLE_CAPS` in `tests/e2e/gate.e2e.cjs`: 1,726 geometries, 7.73 M vertices, 56
   programs. Each is a tenth over what is made now; the vertices a tenth over the count without the near vehicles, which
   leaves 0.2 M above the count with them. The steps are printed in units of a fixed loop run in the same page, and fail
   nothing. The programs are counted when the first picture is drawn, so what follows under the title does not count.

## How it was checked

- **The same picture.** Every geometry in the town and the river (1,614 drawn things, their attributes, indices and,
  but for the people's, instance matrices) hashed before and after: no difference. The vehicles' batch was compared by its size there
  and vertex for vertex on three vehicles in `tests/gull/later.test.ts`.
- **Counts.** Nine fixed views on each preset (`tools/budget/views.cjs`): draw calls and triangles the same to the
  triangle. The `budget` suite: 35 of 35.
- **Pictures.** The same eighteen views pixel by pixel: 9 pixels at most differ by more than 3 per cent in any view, and two runs of the same
  build differ by as many. These are the budget's views; the tenth review's eyes were **not** taken again.
- **The longest frame** of the first 300 after the Ready gate (320×180): File 1, 1,377 ms before and 1,285 after (medians
  720 and 655); free flight, 1,204 and 1,272 (medians 610 and 706). One run each on a shared machine: no worse than the
  noise, and no more than that can be said.
- **The other way through** (a browser with the parallel compile, as most graphics cards have) was run with the extension
  *simulated*, on Smooth and on Ultra's settings: the title came, no errors. It has not been run on a real card.
- `gate` 31 of 31. Type check, lint and build exit 0. Vitest, one file at a time: `later`, `facadeAudit`, `street1967`, `closeup`,
  `motors`, `craft`, `tankGun`, `kingswear4`, all passed. The full `npm test` was not run (the brief's rule).
- These were run before `origin/main` was merged in; what was run again after it is at the foot.

## Interfaces

- `later(name, make)`, `pumpLater(ms)`, `flushLater()`, `holdBack(on)`, `laterLeft()`: `src/render/later.ts`.
- `game.flushBuilds()`; `DartSceneInput.onPart`; `GullScene.warm`, `warmSeen`, `warmLater`, `place`.
- `countScene`, `sceneSteps`: `tools/count-scene.cjs`.
- Handoffs: no `// handoff:` marks were left. **The lead should run a trial bake**: it must change no cell and no list.

## Left, and wrong still

- **Six tenths is not reached.** What is left of the raising is spread thin. The largest single piece is the green mask's
  `terracedAt` (1.1 s: every cell of Kingswear's gardens asks every building's ring). A box for each ring, looked at first, is an exact short
  cut of a few lines; the file was another agent's this week, so it is proposed and not made.
- A first look-up of a program still makes the page wait about a second in all when a part follows hard on another.
- `WARM_EACH_MS` (900) is a guess at how long the graphics side needs for a material here. Wrong, it costs time, never the picture.
- On a slow machine a parked car close to the title's camera would be seen plain for some seconds. None was noticed;
  the title's whole path was not checked for one.

## For the owner

- **D250. Is about 0.7 of the wait enough for now?** Recommended: yes, and try it on a real laptop before more work. Open.
- **D251. May the title's words go up before the picture is ready?** They could be readable sooner on a slow
  machine, over the loading screen's plain ground. Recommended: not without seeing it. Open.
- **D252. Should the caps on what is made before the title fail the build?** Recommended: yes; they are counts and do not
  flake. They do so now. Open.
- **D253. May the raising of the town be moved off the page's main thread?** It is the only large saving left, and a
  large piece of work with a second path to keep. Recommended: no, until D250 is answered on real hardware. Open.

## After `origin/main` was merged in

Type check, lint and build exit 0; `gate` 31 of 31 with the same counts; `budget` 35 of 35; Vitest `later`,
`facadeAudit`, `motors`, `kingswear4`, `kingswear5` and `trains` passed; `tools/movers-shapes.ts` leaves `moverShapes.json`
as it was. The load's times, the hashes and the pictures were not taken again on the merged tree.
