# Brief: every sign fits (agent signs)

Branch `agent/signs`, preview port 4375, decisions D270 to D273. Read `CLAUDE.md` and `reports/agents/briefs/dec14.md` first.

The owner, 24 December 2026 (O-97), in their words:

> Please check all signs on boats, vehicles and buildings to ensure they fit correctly.

## Why

The game's jokes are written on things: a boat's name, a lorry's door, an inn's board, a banner, a bill, a notice in two languages. A sign that runs off its board, floats a hand off its wall, lies across a window, reads backwards from one side or is too small to read is noticed at once, and the owner has seen some. The lettering comes from many hands over many rounds, each with its own way of sizing text, and no one has ever looked at all of it with one rule.

## What to do, in this order

1. **The register.** List every lettered thing the game draws, from the code and not from memory, with where its text, its field (the board, plate or patch of hull it is on) and its carrier (the wall, hull or body) come from. At least: the dressing's faces (`src/render/dressing/texts.ts`: orders, banners, checkpoints, posters, notices, bills, kiosks, trade and film boards, roofs; drawn through `atlas.ts` and `build.ts`), shop fascias and window lettering (`src/render/fabric/shops.ts`, `facade.ts`, `goods.ts`, `yards.ts`), inn boards and hanging signs (`INN_BOARDS`, `src/render/landmarks67/oldtownPlan.ts`, `signs.ts`, `kingswearYard.ts`'s `boardFoot`), the stations' and the railway's boards (`src/render/railway.ts`, `station.ts`), Noss, Sandquay and the Yacht Club (`noss.ts`, `rdyc.ts`), boats' names, ports of registry and numbers (`src/render/afloat/fleet1967.ts`, `ferries1967.ts`, `lying1967.ts`, `patrol1967.ts`, `cruiser1967.ts`, the steamer in `src/gull/view/m5props.ts`), vehicles' plates, blinds, door lettering and numbers (`src/render/period/vehicles.ts`, `fleet.ts`, the tank's dome), aircraft numbers, the trains' lettering (`src/gull/view/trainModels.ts`), and the files' own props (`src/gull/view/props.ts`, `m4props.ts`, `paradeDressing.ts`). Put the register in `docs/signs.md`: one row a kind, with its count.

2. **One rule, tested.** Write down what "fits" means and hold it in `tests/gull/signsFit.test.ts` for every kind the code lets you measure without a browser:
   - the text is inside its field with a margin all round (measure the drawn string's width by the same metrics the drawing uses), never squeezed or stretched beyond a stated ratio, never cut off;
   - it is large enough to be read where a player meets it (state the rule in pixels at 1280×720 from the distance it is met at), and a Russian line is never smaller than the English under it (`tests/gull/ensigns.test.ts` holds the banners to this already);
   - the field is on its carrier: flush (a stated few centimetres proud, never behind the surface, never in the air), inside the wall's or the hull's own extent, not across a window, a door, a corner or a pipe, upright, and the right way round from the side it is seen from (a name on a boat's port bow reads from her port side; a board on a wall is not mirrored on its back);
   - the same on both presets, and on a far shape either readable or decently absent, never a smear.
   Where a kind cannot be measured in a test, say why and cover it in item 3.

3. **Look at all of it.** Contact sheets of every kind, near enough to read, on Balanced and once on Smooth: the studio's subjects for boats, vehicles and aircraft (`src/studio/`, on the dev server), and the town itself for boards, fascias, banners and bills (a script that goes to each and takes it square on and from the side; `tools/shoot.cjs`). Keep the sheets small, in `docs/screenshots/signs/`. For each fault: what, where, and a picture.

4. **Mend what you find, at the source.** A rule that sizes text to its field is better than forty corrected numbers: where a kind has no such rule, give it one. Move a board to the blank band of its wall (as `boardFoot` does) and not onto the next house; shorten nothing an author wrote without listing the old and new words (the writing is the owner's favourite part of the game: prefer a smaller face or two lines to a cut joke). Show before and after for each kind mended.

## What binds you

- Drawing only. Boards, plates and paint are not solid; if a sign can only be put right by moving something solid (a hanging sign's post, a hoarding), make the change, mark it `// handoff:` and tell the lead exactly what a bake should change. You bake nothing.
- No building is renumbered and no shop is made or unmade (`CLAUDE.md`: a building's look is seeded by its number; the dressing's plan has its own copy of the shop rule). `tests/fabric/facadeAudit.test.ts`, `tests/gull/ensigns.test.ts`, `flagsWind.test.ts` and the dressing's own tests pass.
- No brand, no real company, no real person's name appears on anything, old or new: if the register turns one up, it is a fault to list.
- A measured shape does not move (`src/gull/game/moverShapes.json`; `tools/movers-shapes.ts`): lettering is paint in the skin, not a new part.
- The `budget` suite's caps hold on both presets.
- Other agents' ground this week: Kingswear Hall and its board (agent `hall`), the larger ships' models (agent `ships`: tell the lead what you would change on a ship's name and leave her model alone unless that agent has handed back and its work is on your branch), the water, the jets' logic and sound, the castle's people.

## Hand back

`reports/agents/signs.md`: the register's counts, the rule with its numbers, every fault found (kind, place, picture) and whether it is mended, what the test now holds and what it cannot, before-and-after sheets, which commands you ran with their exit codes, the `budget` suite's result, every changed word, every `// handoff:`, what is still wrong, and D270 to D273.
