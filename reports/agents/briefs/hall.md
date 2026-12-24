# Brief: Kingswear Hall (agent hall)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds). Then `docs/1967/kingswear-audit.md` (line 107: "The village hall: not found on either sheet"),
`docs/1967/kingswear-seventh.md` and `reports/agents/ground10.md` (the last two rounds at Kingswear), and the
CLAUDE.md paragraphs on Kingswear's long outlines, its seven wide houses, the listed houses' table and the churches'
kit: one of those mechanisms will draw the hall.

- Branch: `agent/hall`. Preview port: 4367. Scratch: the path the lead gives you.
- Your ground: the hall itself (a new file under `src/render/landmarks67/`, its line in the plan that names it, its
  board and notices in the dressing's texts), its test and its research note. Nothing of `src/gull/game/`.
- Decision numbers: yours are D254 to D257.

## Why

The owner, 24 December, in their own words:

> Kingswear Parish Hall is missing, please add it as this is a landmark building.

The owner knows the village: this is the fourth building at Kingswear they have named (the Steam Packet, the
Priory, the Yacht Club), and each time they were right about what stood where. Treat the hall the same way: find it,
then draw it so that someone who has been to a jumble sale in it knows it at once.

## What is known (the lead's search, 24 December: verify it)

- It is **Kingswear Hall**, in **Fore Street**, "in the heart of the village": the gift of a benefactor of the
  1920s, who bought older buildings in the village centre and had them pulled down for it. A local paper reported
  its opening in December 1924; a foundation stone is dated 4 July 1925 (the two do not agree: say which you
  believe and why). The **main hall is the upper one** and seats two hundred; under it the **lower hall** was a
  men's club with two full-size billiard tables, renamed the Red Cross room about 1960. It cost about £6,000. In
  1940 it was a first-aid post. The charity that runs it was registered in 1962 as Kingswear Village Hall. A report
  of **1966 said it was close to bankruptcy**. So in June 1967 it stands, it is forty years old, and it is short of
  money: all three are things the game can use.
- Two pages have its history: `https://www.kingswearhall.org.uk/history.html` and
  `https://kingswearhistorians.com/kingswear-history/notable-buildings/kingswear-hall/`. Neither host is on this
  container's list, so `curl` will be refused; if your session has a web fetch or a web search tool, read them with
  that, once each (a site that refuses is not to be tried again). Read for what the building is: its place in the
  street, its storeys to the street and to the back, its walling, roof, windows, door and porch, what is written on
  it. No text, plan or picture is copied. `maps.nls.uk` is on the list: the sheets of about 1933 and 1960 should
  mark it "Hall".
- **No real person's name is drawn in the game's world**: not the benefactor's, not on a foundation stone, not on a
  board. The hall's own name is a place's name and may be drawn.

## What to build

1. **Find it in the game's data, and say what stands there today.** Which outline of `public/geo` (through
   `tests/fabric/realData.ts`, as the Steam Packet's round did: `reports/backlog.md`, O-84 and D210) is the hall:
   its number, its size, its eaves and top in the data, which wall is on Fore Street and how far the ground falls
   to its back (an upper hall at the street and a lower hall under it means a storey of fall). Then what the game
   draws there now: a row of houses cut by Kingswear's level-terrace rule, a shop by rule, a plain shed, or nothing
   (taken out by a rule of `src/gull/view/era1967.ts`). A picture of it from Fore Street and from the air, on
   Balanced, before you change anything. If you cannot tell which outline it is, say so, give the two likeliest with
   your reasons, build the likelier, and put the question to the owner as a decision with a picture.
2. **Draw it as the hall.** One building with its own walls, roof and openings as geometry, by whichever mechanism
   fits (a landmark with its own file, as the churches and the Dartmouth station are; the hall is not listed, so not
   a line of `listed.ts` unless that is plainly the least code): a public hall of the 1920s as your reading gives
   it, with the upper hall's tall windows, the door from Fore Street and its steps or porch, the lower hall's door
   and windows on the low side, the roof's vents, gutters and downpipes, a stack if it has one, and the lettering
   over the door. Where you could not read a thing, estimate it, and list every estimate in the file's header and
   in the research note (`docs/1967/kingswear-hall.md`), as the station's and the castle's files do.
   - Walls, roof, steps and porch are solid (`landmark-details`); joinery, glazing bars, lettering, rainwater goods
     and the notice board are drawing only (`landmark-fine`), nothing more than a hand proud of the wall. A thin
     upright (a flagstaff, a lamp bracket's post) is a post and must reach `gatherPosts`.
   - **No building is renumbered** (`keepNumbers`), the hall is not a shop by rule (`notAShop`,
     `src/render/dressing/civic.ts`), and nothing of the dressing or the people's plan that hangs on its old walls is
     left in the air or inside the new ones (`WALL_ANCHORS`, `PERCHED`; the crowd's `standAt`): look.
   - Roughness says whether a thing shines (`src/gull/view/finish.ts`): render, slate and stone at 0.85 or more,
     glass under 0.55.
3. **Dress it for June 1967, in the game's voice.** A notice board by the door with two or three bills the texts'
   sheet can carry (`src/render/dressing/texts.ts`: read how the parish notice at St Saviour's, about line 1264,
   and the `jumble` bill are made; a Russian line is never smaller than the English under it): the hall's committee is
   short of money and says so drily; the garrison has views on the use of the billiard tables; a whist drive goes
   ahead regardless. Dry, deadpan, British English, no exclamation marks, nothing aimed at Russians as people, no
   real person, no brand. Every new line in your report, in a list the lead can read in one go.
4. **A test** (`tests/gull/kingswearHall.test.ts`): the hall stands on its outline, on the ground as drawn (no wall
   in the air, no door under the pavement), its Fore Street door is at the pavement, its number is the outline's
   own, no neighbour lost a wall, and the facade audit (`tests/fabric/facadeAudit.test.ts`) and
   `tests/gull/kingswear*.test.ts`, `listed.test.ts` and `landmarks67.test.ts` (the triangle caps) stay green.

## What binds you

- **The lead bakes.** Your walls and roof change the collision grids: do not run `bake:collision` and do not commit
  anything under `public/geo/`. Say in your hand-back exactly what a bake should change and where (the squares
  `bake:diff` should name). Tests that read the baked grids at the hall's place will be wrong until then: name them.
- Kingswear's rules: nothing solid within 2.5 m of a running line's centre or 4.2 m over the rail; the retaining
  wall under Fore Street and the corner at its foot are agent `ground10`'s of this morning and are not to move;
  File 5 plays at the station and the Square (grep `src/gull/game/m5*.ts` for anything within 40 m of the hall: a
  perch, a guard's sight line, Krull's walk) and File 5's flights (`tests/gull/m5pilot.ts`) must still pass once
  the lead has baked; the tower lookout on St Thomas's looks over these roofs.
- The Steam Packet's board, sign and lamp hang on its own house of the Fore Street row (O-84): if the hall is in or
  beside that row, they stay where they are.
- The budget: read `docs/perf/budget-after.md`; Kingswear's views are not the tight ones, but give the hall's
  triangles and run the `budget` suite once at the end on both presets.
- One browser at a time, the fair wait as `dec14.md` gives it; pictures at 960×540 on Balanced and on Smooth.

## Hand back

As `dec14.md` says: `reports/agents/hall.md` (what stood there, which outline and how sure, what you read and what
is estimated, what is solid, the triangles, how it was verified with numbers, what the bake should change, every
new line of text, what is left, and "For the owner" with one plain question each), `docs/1967/kingswear-hall.md`,
a row for this round in `reports/backlog.md` (the lead will number it; four columns), your decisions D254 to D257,
before-and-after pictures in `docs/screenshots/hall/` on both presets from Fore Street on foot, from the station
and from the air, and a CLAUDE.md note in the manner of the others ("Kingswear Hall is …") for what the next agent
must know. Merge `origin/main` before handing back, push, and hand back without waiting for CI.
