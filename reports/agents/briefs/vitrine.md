# Brief: the shop windows (agent vitrine)

Read `CLAUDE.md` in full ("A shop is a shop by rule, and its window is drawn in the wall's shader", "A house whose
trade the record names has it from a table, laid over the deal", "A lit window is a room, and a lantern is a glow
in one mesh", "A wall's age, a roof's and a pane's image come from one tile and one file", "A wall's openings have
depth, and a roof its courses, in the shader and for no triangles", "The small real things on a house stand only
near the camera, and are drawing only", "A matt surface takes no mirror of the sky", "The Pannier Market is a plan
with air under its arcades, and the George & Dragon is a line", "Nothing may animate on the loading screen" and "A
shader that does not compile fails silently" bind every line you write), then `reports/agents/briefs/dec14.md` (the
rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is history),
then `reports/agents/shopfronts.md`, `trades.md`, `trades2.md`, `houses2.md`, `finish12.md`, `look4.md` and
`patina.md` (how the shop fronts came to be drawn as they are, and why each thing was done), `reports/agents/windscreen.md`
(the newest pane in the game, a car's: what it cost and how it was measured), `docs/1967/trades.md`, and the code:
`src/render/fabric/goods.ts` (the painted displays), `shops.ts` (trade and look), `facade.ts` (`GOODS_GLSL` and the
shop floor's block in the wall's shader, from "a stall riser" to "Nothing else of the house's openings on the shop
floor"), `depth.ts`, `tradeFronts.ts`, `trades67.ts`, `nearPlan.ts`, `nearThings.ts`, `src/render/patina.ts`
(`paneLight`, `paneFresnel`), `src/render/landmarks67/surfaces.ts` (`DRESS.shop`), and the tests
`tests/fabric/shops.test.ts`, `trades67.test.ts`, `facadeAudit.test.ts`, `housesSame.test.ts`, `nearThings.test.ts`,
`tests/gull/nightLamps.test.ts`, `signsFit.test.ts`, `finish.test.ts`. The tools: `tools/shopfronts/mk.cjs` (the eyes
of eight shop streets), `tools/houses/` (`swap.cjs`: a shader-only change seen without a build),
`tools/cinema/frames.cjs` (read its header). Then this brief.

- Branch: `agent/vitrine`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D573 to D578. Build what you recommend and record each as open.
- The owner's words, 28 December, in the evening: **"please improve shop windows, where they currently are poor
  quality"**. And, standing since 26 December: "Achieve the highest possible graphical fidelity within the
  capabilities of available free development technologies and practical target hardware. The graphical ambition
  should be comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation.
  Do not default to cartoon graphics or generic low-poly scenery simply because they are easier to generate." And
  the oldest of all: "it is critical that this is identified as 1967 Dartmouth".

## Why you are here

A shop's window is paint. `goods.ts` paints one picture a trade on a canvas at the start (48 tiles of 512 by 256
pixels in one sheet of 2,048 by 3,072; half that on Smooth), and the wall's shader reads one tile a bay behind
glass, with a floor 0.4 m deep that the picture's foot is laid on and a blurred copy of the same picture for the
shop 1.6 m in. The lead took twelve frames of the build as it is, on Balanced, the evening the owner asked
(`docs/screenshots/vitrine/lead-before-1.jpg` to `-3.jpg`). What they show, worst first; test each before you
believe it, one thing a run:

1. **By day a window is a dark slab.** The display is darkened three times over (the inside's shade, "seen through
   old glass: half their colour and a quarter of their light gone", the depth's shade). From the pavement opposite, a
   jeweller is a black band with a row of pale discs in it; from a gull's height every shop in a street is the same
   dark band. `finish12` dimmed them on purpose ("a wall of jars was the loudest thing in its street"), and the
   cure went too far the other way. A shop window at noon in 1967 is the busiest thing on its street at eye level:
   goods crowded up to the glass and lit by the sky.
2. **The goods have no form.** The wool shop is a grid of flat ovals with three lines across each and a jumper that
   is one pink polygon. Nothing is shaded, nothing casts a shadow on the bed or on what is behind it, nothing has
   a highlight. A texel is about 6 mm on the glass: at 3 m a price card's figures can just be read and everything
   else is a blot.
3. **One picture a trade, bay after bay.** A front of four bays shows the same picture four times (slid by half
   a bay behind a two-light front, or the trade's second display, by chance).
4. **What is mirrored in the glass reads as camouflage.** On the bank on the Quay, the tobacconist in Duke Street
   and the wool shop in the evening the glass carries hard-edged dark blotches on a pale ground, and in a low sun
   they cover the display altogether. The house's sashes over the same shops do not show it. Find which term draws
   it before you change anything (the pane's image is `paneLight`'s; the shop adds a sheen and its own mix).
5. **There are two depths and no more.** Nothing hangs in a window, nothing stands in front of anything else, and
   as the eye moves along the street the display slides as one card.
6. **By night a lit window is the same card, brighter, with a white disc on it**, and an unlit one is black with
   no street lamp in it.
7. **The joinery is lines.** Mullions, transom, the stall riser and the door have no section close to; the door
   is a dark panel; no glass has lettering on it; nothing says whether the shop is open.
8. **Some long windows are blank grey sheets** (Victoria Road near (-525, 368), in the third of the lead's sheets:
   find out what they are meant to be).

## Order of work

1. **Look first, and rank.** Before a line is changed: a sheet of every tile as painted (the sheet's own canvas,
   taken in the page), and every trade in place, at eyes you keep for the "after": from the chase camera with the
   gull stood on the pavement before the window (`S.stand`), which is how a player on foot sees it; from across the
   street at a person's height; along the street at a slant, which is how most windows are seen; and from a gull's
   height over the roofs opposite. At noon, in the evening with the sun low on the glass, at night (a lit shop and
   an unlit one), wet; on Balanced, Smooth and Ultra. Rank the windows, worst first. The owner's words are "where
   they currently are poor quality": that list is the order of your work, and your report says which windows you
   judged poor and why, and which you left because they were good enough.
2. **Decide how a display is made, by measurement, and record it (a decision).** The choices, which may be
   combined: better paint on the same tile (form, light and shadow painted in, pixels spent where a player's eye
   goes); the display in layers at several depths (what hangs or stands at the glass, the display itself, the
   fittings and the shop behind), each with its own cover, so that one thing passes before another as the eye
   moves; a display dealt from parts by the bay's number in place of whole pictures; real shapes in the near
   pool for what stands outside the glass. What binds the choice:
   - **Nothing moves a vertex of a wall** (`tests/fabric/housesSame.test.ts` holds walls, roofs and stacks to a
     hash). The wall is solid behind its paint: a real thing behind the glass would be inside it.
   - **A new shader program at the title on Smooth is not to be had** (the `gate` suite: 53 of 56 used). The wall's
     program is one for every wall in the town and its pixels are most of a street's frame: what you add to the
     shop floor is paid for on this machine and on a telephone. Smooth (`FAB_LOW`) has no depth today and half the
     sheet's pixels: it must be better too, by paint and tone if by nothing else.
   - **The sheet is made on the main thread at the start.** Measure how long the painting takes now and after
     (`tools/measure-load.cjs`, three runs each, turn about), and the `onboarding` suite's start: the car windows
     added half a second there and failed it twice before they were mended. A texture more than 4,096 on a side
     cannot be had on many telephones; count the wall's samplers before you add one.
   - **A texture read inside a branch has no footprint** and sparkles at its edge: mind where you read.
3. **The displays, worst first.** For each trade: what a window of that trade in a small Devon port had in it in
   June 1967 under this game's occupation (from your own knowledge and `docs/1967/trades.md`; say what is from
   memory), set out as a window dresser set it: a bed, risers, a back, things grouped and stepped, tickets in old
   money, things hung from the top; lit from the street. Every object with a lit side, a shaded side and a shadow.
   A long front's bays are not the same picture twice running, the same on every build (by the building's number
   and the bay).
4. **The glass.** Seen into by day; a mirror by the angle, of what is opposite (the sky over a soft band of
   fronts, or the river), never blotches; the sun's glint; wet when the town is wet (`PATINA.uWet`). Patina's rule
   holds: the pane's image is added once, as light. A shopkeeper washed that glass: it is the cleanest pane on the
   street. Gilt or white lettering on the glass for the trades that had it, and a card in the door.
5. **The joinery and the way in.** Mullions and transoms with a section, a riser whose tiles or panels read as
   such close to, the doorway's recess with its floor and its returns of glass, a door with its furniture: in the
   shader for no triangles, or as near things (`nearPlan.ts`) where that is cheaper and better.
6. **Night.** A lit shop is lit by its own lamps over the display, the goods lit from above and before, a pool on
   the bed, the light out on the pavement where the game already has it; an unlit window is dark with the
   street's lamps in its glass (`src/gull/view/lamplight.ts`). Which shops are lit is the shader's old chance and
   is not yours to change without a decision.
7. **The other shop windows, by the same eye:** the fronts on pieces of long walls (`tradeFronts.ts`), the
   Butterwalk's shops and the Pannier Market's windows (`DRESS.shop`, `WALK_LIT`), Kingswear's. Say which you
   looked at, which were poor, and what you did.

## The words in a window

A window may carry words, and this game is a comedy told in forms and notices: a card may be funny, deadpan, and
never explain itself. British English of 1967; prices in old money; no exclamation mark unless the garrison is
shouting. **No firm, no brand, no trade name, no real person, no maker's mark, no logo**: a board says a trade and
a card says a thing and its price. Cyrillic only on a notice of the garrison's, and then correct: list every
Cyrillic string in your report with what it means. Every word you paint goes in one list in the code that a test
reads (`tests/gull/signsFit.test.ts` shows how the signs' words are held to their boards).

## What you must not change

- **No trade, no look, no shop made or unmade, no door moved.** `tests/fabric/shops.test.ts`, `trades67.test.ts`
  and `facadeAudit.test.ts` pass with the counts they have today (run the audit before your first change and
  write its figures down); `tests/fabric/shopsDealt.json` is as it was. The dressing's and the people's plans have
  their own copy of the shop rule: awnings, people and benches (benches are solid) do not move.
- **Nothing solid.** You bake nothing; the lead's trial bake after you must change no cell and no list.
- **The frame's caps.** The `budget` suite caps draw calls and triangles at fixed views and the `gate` suite the
  title: measure both before your first change and after your last, and raise no cap without the figures and the
  reason in your report.
- **Other agents' ground:** `proof` (the picture's second review: it mends small things where it finds them, and
  has so far been in `roofscape.ts`, `tiles.ts`, `roads.ts`, `treeShapes.ts`, `ground67/paint.ts`, `cloudShade.ts`,
  `skyDome.ts` and three lines of `dart.ts`), `glass` (play by thumb: `src/gull/app/`, `src/gull/ui/`) and `floats`
  (seaplanes: `src/gull/game/`, `src/gull/view/`, `src/render/afloat/`). In `facade.ts` keep to `GOODS_GLSL`, the
  shop floor's block and what they need, and mark each edit; in `patina.ts` change nothing a house's pane reads
  without a house's pane pictured before and after.

## What to hand back

`reports/agents/vitrine.md`: the ranked list (which windows were poor and why, which were left); what drew the
blotches in the glass; how a display is made now and why, with what each choice cost; a sheet of every display as
painted, before and after; before-and-after pairs at the same eyes on Balanced, Smooth and Ultra, at noon, evening,
night and wet, with one set from the pavement, one along a street and one from a gull's height (in
`docs/screenshots/vitrine/`, JPEG, small); what a frame costs, taken as `reports/backlog.md` row C-23 says (the
build before and yours turn about in one sitting, four readings a frame, at an eye where shop windows fill a
third of the picture); the start's time before and after; the `budget` and `gate` suites before and after; a test
of your own (`tests/fabric/shopWindows.test.ts`: every dealt and every named trade has its display; no two
neighbouring bays of one front show the same picture; every word in a window is in the list and the list has no
name in it; the sheet's sides are under a cap you name); what is left, in the order a player would notice it; your
decisions D573 to D578 as open rows for the lead; every `// handoff:`; and at the foot a paragraph for `CLAUDE.md`.

If time runs short: the dozen trades a player meets on the Quay, in Duke Street, Foss Street and Fairfax Place,
seen into by day with goods that have form and no blotches in the glass, pictured and pushed, are worth more than
every trade half done.
