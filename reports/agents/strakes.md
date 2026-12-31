# The cruiser's side (agent strakes, 31 December)

Branch `agent/strakes` from `lead/b10` at faae34c. Drawing only: `src/gull/game/` is untouched and nothing was baked.

## What was done

1. **Looked first.** Eleven views on Balanced and Smooth, eight on Ultra, and a ranked list: `docs/screenshots/strakes/README.md`. The list's second item was new: a slit of sky between her stem's face and her plating, from the deck to the water.
2. **The shell: done.** `src/render/afloat/cruiserWear.ts` paints her by place on the hull: strakes with the shade of their laps, butts, rivets near to, frames showing faintly, plates in their own tones, parts of plates touched up in two other greys, scuppers with rust under some and not others, weeps under scuttles, rust from the hawse, salt on the bows, scum, weed and a wet line. The scuttles are in the paint too (glass, rim, eyebrow, one in six with its deadlight down), so they are round at any distance; the hexagons, the strips and the five rust planes a side are gone. The stem's and stern's faces share the plating's own corners (near and far models). The draught marks are the ones she had.
3. **The lane: done.** The anchor and its bolster; the booms (gooseneck, bands, boat ropes) and the ladder (plank stringers, grating, davit and falls) redrawn, one mesh each where each was thirty; the lighters, whaler, stage and raft weathered, with weed and wet where they float. No fender was hung on her: nothing lies alongside her that would need one.
4. **Upperworks: done by the same paint**, not by new shapes: the deckhouse's, turrets' and bridge's sides streaked and toned, the funnels browned under their caps. Canvas and boats take the same weather and nothing more.
5. **The review's other blanks: one of four.** The Dorothy May's wheelhouse roof (seams, a patch, soot, rails, a coil; pictured in the exercise, not at File 6's end). The battery's gun, the buses' flanks and S-197's lockers are left: each is another file's sitting, and this one's time went on getting the lane's cost down.

## Cost

Software renderer, 960×540, builds turn about in one browser, medians; others had 0 to 3 per cent of the machine.

| Preset | View | Before (ms) | Now (ms) | Median | Mean of the quicker half |
| --- | --- | --- | --- | --- | --- |
| Smooth (20 readings) | the lane | 454 | 449 | −1% | −2% |
| | her side at 3 m | 446 | 458 | +3% | +3% |
| | from the castle | 808 | 813 | 0% | 0% |
| Balanced (18) | the lane | 693 | 718 | **+3.5%** | +3.5% |
| | her side at 3 m | 837 | 846 | +1% | 0% |
| | from the castle | 1079 | 1103 | +2% | +2% |

The lane on Balanced is a shade over the brief's 3 per cent. Two sittings an hour apart differed by up to 5 points for one view, so half a point is within the error; I do not claim it is under. Ultra was not timed.

Steps were not each timed on their own as built. What is known, from switching parts off on Smooth: her own paint is about 6 to 9 ms of a 430 ms frame; the craft under the same long program were 15 to 20 ms, and were given a small program of their own (one reading of the tile). Before that the whole was +6% on Smooth and +4 to 5% on Balanced.

Draw calls in the lane: Balanced 451 to 337, Smooth 184 to 129. Triangles within 0.01 M. Beyond 900 m her model is plain paint as before, with eight more triangles.

The first click (Smooth, three fresh pages each, medians): the exercise opens in 553 to 557 ms and its first picture takes 2445 to 2750; File 7 680 to 647 and 2737 to 2636. One more program is made there (64 to 65). The exercise's first picture is the one figure that is up, File 7's is down; three readings do not settle either. Balanced was not measured.

At the title: 54 programs before and after; vertices 7,556,089 to 7,542,901. Load to the title, median of three: 22.0 s to 20.4 s.

## Verified

- `tests/gull/cruiserWear.test.ts` is new (7 tests, under 4 s): the same wear at the same place, neighbours unlike, nothing a hand proud but the anchors, the ends closed, the wet line in her floating frame at four levels of water, the far model plain, the shaders' text.
- Unedited and passing: `cruiser` 15, `m7craft` 3, `m7` 27, `m7pilot` 7, `exercise` 33, `examRaft` 3; also `hangs` 9, `propsView` 8, `solids` 24, `finish` 11. All but `propsView`, `solids` and `finish` were run again after the last change of code (the craft's paint).
- `gate` 31 of 31 and `budget` 51 of 51, before and after, no cap touched and no `budget` count changed. `settings`, `launch` and the `a11y` suites were left to CI.
- Every frame on Ultra was looked at: s1 to s8, t1, u2 in `after_ultra.jpg`. No black speck, no unlit mesh.

## Decisions, each open

- **D699** How worn she is. Built: smart above, honest at the waterline and under her scuppers; about one scupper in five is clean.
- **D700** By what means. Built: her own shader by place, with the town's one noise tile and no new texture. No outside asset, so nothing for `SOURCES.md`.
- **D701** Her far model takes none of it. No change of tone was looked for at 900 m itself: worth one look in passing.
- **D702** Her scuttles are paint, not geometry.
- **D703** The lane's craft have a small program of their own, for one more program made at the first click.
- **D704** The ladder has a davit and falls, thin and white, over its foot. It is a mark, not a perch; if a tester tries to land on it, take it out.

## Next

The battery's gun, the buses, the lockers. Numerals to her draught marks. Real creases in the lighters' canvas, which is shapes and one shade near to.

No `// handoff:` was added. No command was refused.

## For CLAUDE.md

- **The cruiser's side is painted by place, and nothing of it is a thing.** `src/render/afloat/cruiserWear.ts` works her plates, laps, butts, rivets, touched-up paint, scuppers, scuttles, rust, salt, weed and wet line in her near paint's shader (`hullPaint`), from `aHull` (what a vertex belongs to, how far along her, how far under the deck's edge, how far it looks up: `hullAttribute`). The plating and the ends must stay the first parts added to her kit (`hullInto` returns how many vertices each has). Chance is a multiple of an irrational number (`hullChance`), the same in TypeScript and in the shader, so the tests can ask where a run is. y = 0 in her frame is the water at every tide. Her far model keeps plain paint. The lane's craft and the raft take `craftPaint` and `craftAttribute`, one reading of the tile: under her long program they cost twice what she did. A new thing in the lane takes that material and is one mesh. Time both presets after a change, twenty readings a view: fewer than that swings by 10 per cent. Drawing only, so no bake; `tests/gull/cruiserWear.test.ts`.
