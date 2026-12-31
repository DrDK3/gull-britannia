# Brief: the cruiser's side (agent `strakes`)

Branch `agent/strakes`, port 4595 (a build to compare with on 4596), decisions D699 to D704.

## Why

The owner's standing direction for the picture (26 December 2026, in their own words): "From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of available free development technologies and practical target hardware. The graphical ambition should be comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not default to cartoon graphics or generic low-poly scenery simply because they are easier to generate."

The picture's third review (`reports/agents/proof3.md`, item 4) ranked the cruiser's side fourth of what still says "computer picture": "Her side, half the picture for the whole run, is one flat blue-grey with thin seams: no plate, rust, weed or wet line" (frames `e11_cruiser_lane`, `e12_cruiser_ladder` in `tools/proof/third.json`; `11_cruiser` in `tools/cinema/frames.json`). Since then the exercise after File 2 is live (`src/gull/game/exercise.ts`): a player two files in now flies down that side for the whole of it. On 31 December the owner was offered the review's order and chose, in their words: "Cruiser's side first".

## What is there (checked by the lead)

- `src/render/afloat/cruiser1967.ts` draws her from her plan (`src/gull/game/cruiser.ts`). The shell is `hullInto`: quads between stations from the waterline to the deck's edge, one material (`PAINT`: vertex colours, roughness 0.8), three flat colours (`C.grey` topsides, `C.boot` to 0.5 m, `C.under`). `shell` and `onShell` place a thing on her side. Beyond `CRUISER_FAR_M` (900 m) she is `farModel`; her gear (`cruiserGear.ts`) is near only.
- The boats were given wear by place on the hull (`VMAT`, `src/render/vessels.ts`, by agent `vessels`): read how before you write another way.
- The lane beside her is File 7's and the exercise's: the store lighters and the two boat booms are props (`src/gull/view/m7props.ts`), the Examiner's raft is `src/gull/view/examRaft.ts`.
- Her plan is what is solid, not her drawing: "a change to the plan is a bake, a change to the drawing alone is not" (`CLAUDE.md`, the cruiser's paragraph). Read that paragraph, the one on matt surfaces (`installFinish`), the one on shaders that fail silently, and the two the third review added (no `discard` in a large program; a pixel that is not a number).

## What to do, in this order

1. **Look first.** Picture her as a player meets her, on Balanced, Smooth and Ultra, before a line is changed: the exercise's start, the lane (`e11`), the ladder (`e12`), from the castle (`11_cruiser`), her bows from the Dorothy May, her stern from the raft, and one at dusk. Commit the sheet and a ranked list of what is wrong with her.
2. **The shell.** Plates in strakes with the shade of their laps; frames showing faintly through; weld and rivet lines near to and gone far off; rust that runs down from scuppers, hawse pipes, scuttles and the anchors' beds; a boot topping with weed and a wet line that sits right at every tide the files play at; paint in two or three greys where she has been touched up; draught marks; salt on the bows. By place on the hull, so it is the same every time, and so that no two lengths of her side are alike.
3. **What the eye is against in the lane:** the scuttles (rims, glass, a deadlight or two shut), the accommodation ladder, the boat booms and their gear, fenders, the lighters' sides and canvas, the raft's drums. Only where a player's eye comes within 20 m.
4. **Her upperworks from the lane and the bows**, if steps 2 and 3 are done and pictured: the turrets' and the deckhouse's sides, the funnels' heat stain, canvas, the boats.
5. **The review's other blank things** (its item 16), last and only if there is time: the Dorothy May's wheelhouse roof at File 6's end, the Old Battery's gun, the moving buses' flanks, S-197's lockers.

## What must hold

- **Drawing only.** Nothing of `src/gull/game/cruiser.ts` changes, no solid part moves, and nothing is baked: the lead's trial bake after you must change no cell and no list. `tests/gull/cruiser.test.ts`, `m7craft.test.ts`, `m7.test.ts`, `m7pilot.test.ts`, `exercise.test.ts` and `examRaft.test.ts` pass unedited.
- **File 7's and the exercise's play is untouched:** nothing new hides the gull from the player in the lane, nothing reads as a thing to land on that is not one, and the booms, the lighters, the ladder and the chair are as easy to find as now. Picture the lane from the chase camera with the interface on.
- **She is a ship of 1967 and nobody's real ship:** her invented name and number stay; Cyrillic only where it is now, and correct; no real navy's marks beyond what is drawn today (`docs/1967/cruiser.md`).
- **What it costs.** The frame with her side filling it must not cost more than 3 per cent more on Smooth or Balanced, builds taken turn about (`tools/proof/times.cjs`; the build to compare with is made by you by `git archive` of the commit you began from, in your scratch directory). Beyond 900 m she costs what she costs now. The `budget` and `gate` suites' caps are not raised without the lead; File 7's first click and the exercise's are no slower (the exercise's report has the figures).
- **Three presets.** Every step is looked at on Balanced, Smooth and Ultra, at noon and at dusk, before the next is begun. Smooth has one shadow map and no mirror: she must not be flat there.
- Free tools only; any outside texture is CC0 with its line in `SOURCES.md`; no new dependency.

## Decisions that are yours (record each as open, built as you recommend)

- D699: how worn she is (a ship kept smart by a navy that paints, or a tired one). The lead's lean: smart above, honest at the waterline and under every scupper.
- D700: by what means (her own shader by place on the hull, a made texture, or the boats' `VMAT`).
- D701: whether her far model takes any of it.
- D702 to D704: yours.

## Tests and done when

- A unit test that holds the rule you draw by (the same wear at the same place every time; nothing of the paint more than a hand proud of the plan's shell; the wet line at the water for each file's tide).
- The pictures: before and after pairs of the seven views on Balanced, after on Smooth and Ultra, the lane with the interface on, in `docs/screenshots/strakes/`.
- The cost table, turn about, with how busy the machine was.
- Type check, lint, the tests named above, the build, and your branch's CI run green.

## Hand back

`reports/agents/strakes.md`: each step done or left and why; the decisions; the cost; what you would do next; a paragraph for `CLAUDE.md`; every `// handoff:` mark; any command that was refused.
