# interiors: the four rooms, brought up to the town (O-131)

Branch `agent/interiors`, off `lead/b10` at `c0c567e`, with `64389c3` merged since. Drawing only: nothing is solid that was not, no perch, route,
sight line or sound rule is touched, and **nothing here wants a bake**.

## What the rooms share

- **`src/gull/view/roomlight.ts`: a room's light, worked out once.** A room is its shell (floors, walls, ceilings:
  `Shell`) and its things. Lamps are a table (where, colour, how far, which way they point); the shell takes their
  light through a small picture (`LightSheet`, the material's `aRoomUv`), the things take it at their corners, both
  from the same sums: shadow rays against the plan's boxes and a short look round about for contact darkness. The
  material draws paint times light and asks the scene's sun for nearly nothing, so a room costs no lamp, no shadow map
  and one draw. A lamp's glass is coloured over 1.
- **`DayRoom`** (the same file) for a room with a gunport: lamps and daylight are kept apart, and the hour is one
  number a frame. Its working out is cut into jobs of a few milliseconds, done as the gull comes near, or at once where
  a file begins inside.
- **`roomPaint.ts`**: made surfaces, no outside asset: riveted steel five coats deep, chequer plate, cork lagging,
  boards, leather, oilcloth, herringbone, panelling and paper, plaster, carpet, limewash, washed brick, flagstones.
- **People and the gull are in the room's light too** (`RIG_LAMP`, `rig.ts`; `plumage.ts`): sixteen readings along the
  room's length, so a man is lit by the lamp he stands at, not by the evening outside.

## Room by room

### S-197, below (File 4): `s197Below.ts`, `m4props.ts`

- **Was:** one row of bulbs and one cream paint from end to end; six compartments that read as one corridor.
- **Light, and where it leads:** the evening comes down the loading hatch on the crates; a caged lamp marks the way
  aft; the crew space is dim, a blue night lamp over the hammocks and one shade over the mess table; the wardroom is
  amber; the wireless office has the **brightest light in the boat, a gooseneck on the cipher machine and its wheel**,
  with Golubev's own lamp and the green of his dials beside it (you see his face lit before he sees you); a red lamp
  hangs over the lever; the evening again down the tower; the range's fire aft. A round door lets the next room's light
  through, so the way on is the lit way.
- **Paint:** riveted plates chipped to the red lead at gull height, chequer plate worn bright down the middle, smoked
  cork overhead, oak and oilcloth.
- **The things:** the stores list on a clip, counted twice (torpedo room); a balalaika, for when the counting is
  done; sea boots and a mop; a game of draughts left at a bad moment for Black; washing on a line; carpet slippers
  under the sleeper; a ship in a bottle; the captain's cap and an umbrella, English, not his; three glasses of tea, one
  full; a geranium in a ration tin on the warm set; a calendar crossed off to its end and continued by hand; sticking
  plaster over a dial that worried people; an oilskin that has dripped; a sack, a stool and a bucket of peelings.
- **Who moves:** Golubev tunes with one hand and holds his log flat with the other, head on one side, then writes; the
  captain stands with his hands behind him; Krull (when aboard) reads with a finger; the man at the mess table is
  writing home; the helmsman has both planes' wheels.

### The Commandant's wing (File 6): `pavilionInside.ts`, `m6props.ts`

- **Was:** cream walls and grey floor, evenly lit. Three faults of the drawing were found and put right: brick
  pilasters stood in the middle of both French windows, the outside's quoins came through as blocks in the rooms, and
  the string course's top covered the floor. (None was solid; the game's walls are as they were.)
- **Light:** a brass lamp on the corner of the Colonel's desk, turned on the in-tray: **the warrant is the best-lit
  thing in the wing**. It reaches his dinner and his face, so his doze is seen from the window. A small lamp over his
  own portrait. The Adjutant's room is lit to work by, and her light comes through the door between: the way she would
  come is seen.
- **The things:** his: a gramophone, an opera's bill, his cap on the horn; the telephone off its cradle for the length
  of his dinner; a pie begun at the lid; medals with room for more; a paler square on the paper where the College's
  picture hung; the river with pins in it; opera glasses; a bag of crusts on the sill (he feeds the gulls every evening
  and denies it); drafts of the report in the basket. Hers: everything squared to a ruled line, three pencils in order of
  length, one flower, shelves of one file, galoshes together, a cactus, and the Commandant's kettle, locked to the
  cabinet.
- **Who moves:** Pte Lapin pours the tea he used to stand beside; everyone idle shifts his weight and holds it, and
  finds something for his hands.

### The Old Battery (File 8): `batteryInside.ts` (called by `src/render/landmarks67/passages.ts`)

- **Was:** grey, evenly, with a dark green dado.
- **Light:** each casemate has the day at its gunport and is dark at its back; the passage has caged lamps and the
  day coming down the stair at its end, **the way out**; the one shaded lamp hangs over Junior Sergeant Pichugin's table, **on
  the file**, and spills through his doorway on to the passage floor. The magazine's lamp is where a magazine had it,
  behind glass. The day follows the hour (`DartScene.daylight`).
- **The things:** the gun as an exhibit («ПУШКУ НЕ ДВИГАТЬ. Она стоит ровно.»), a chalk line round it, a spirit
  level, a tally of days it was straight; his table; the rack with a gap where the file was; a March calendar, all
  crossed off; the visitors' book with one entry, the cat's; crates of clean forms; a game of chess waiting for a
  second player; three fire buckets, one with an umbrella; the magazine's NO NAKED LIGHTS and, under it, the samovar;
  a second mug, upside down, for a visitor.
- 5,978 triangles near to, inside the passages' own cap of 6,000.

### The Higher Ferry's deck (File 5): `ferryDeck.ts`, `m5props.ts`

- **Was:** flat grey with darker bands.
- **Now:** chequer plate with rust and seams, three lanes' wheel tracks and the oil between them, planks on the
  walkways, dirt against the kerbs, and the shadow that the paddle boxes, the tower, the posts and everything on her
  stands in. One mesh, a few millimetres over her own deck.
- **Light:** her lamps at the four corners and on the tower make faint pools in the mist; **a hurricane lamp hung for the
  occasion on the port paddle box lights the chalk circle**, so the place of the exchange is the warmest on the deck.
- **The things:** the circle that was too small, rubbed out with a boot; the nail's mark, two pairs of chalked feet and
  «ОБМЕН ЗДЕСЬ / exchange here»; the Adjutant's folding table with the protocol already stamped; Osipov's thirty-seven
  days chalked where he was put, and his stool and tea; a chair for the Marshal with a cord across it (he is in his
  car); Kapitänleutnant Krull's matched luggage and the dog's hatbox, bowl and cushion; the lifebelts' locker with a
  flask and somebody's gloves; three churns, two boxes of fish, a bicycle with its loaf; and «ЧАЕК НЕ КОРМИТЬ / DO NOT
  FEED THE GULLS» on the tower.
- **Who moves:** Lt Dunayev and Pte Osipov with their hands behind them at their first posts, and the same held weight.
- In the other files the same bridge crosses without any of this (it is File 5's morning).

### The people everywhere

`figures.ts`: a standing man's weight stays where he has put it and then goes over (a plain sine rocked everyone like
a boat); hands hang, clasp behind or before, hook a belt, go to the back of a neck. `tasks.ts` says whose hands are on what,
only when he is at his own step, standing, in the ordinary way: a startled or sent-for man has none.

## The pairs

`docs/screenshots/interiors/before/` and `after/`, the same file name in each: `smooth` (all 35 frames), `balanced`
(the way in, the middle, the thing that matters and the way out of each room), and after only: `ultra` (one frame a
room) and `reduced` (six frames under reduced motion). All are the chase camera in play at 960 by 540, settled, taken by `tools/cinema/frames.cjs` with
`tools/interiors/rooms.js` and `tools/interiors/frames.json`. Both sides are on `c0c567e`'s clouds.

| Room | The way in | The middle | The thing that matters | The way out |
| --- | --- | --- | --- | --- |
| S-197 | `s1_way_in` | `s2_crew`, `s4_wardroom` | `s5_pipe_over_set`, `s6_wheel`, `s8_lever` | `s9_galley`, `s10_way_out` |
| The wing | `o2_sill` | `o5_room` | `o3_tray` | `o6_way_out` |
| The battery | `b1_start` | `b4_passage`, `b5_doorway` | `b6_table` | `b9_stair` |
| The ferry | `f1_ramp` | `f4_dog` | `f2_circle` | `f6_way_off` |

## What a frame costs

| View | Smooth: calls | M triangles | Balanced: calls | M triangles |
| --- | --- | --- | --- | --- |
| S-197, way in | 397 → 397 | 2.864 → 2.874 | 731 → 731 | 5.719 → 5.730 |
| the crew space | 383 → 383 | 2.810 → 2.820 | 729 → 729 | 5.755 → 5.765 |
| over the set | 519 → 519 | 3.160 → 3.170 | 1200 → 1201 | 7.801 → 7.817 |
| the wheel | 382 → 382 | 2.856 → 2.866 | 796 → 800 | 6.459 → 6.470 |
| the lever | 340 → 338 | 2.947 → 2.956 | 630 → 634 | 5.399 → 5.409 |
| the wing, sill | 404 → 404 | 3.562 → 3.575 | 1462 → 1462 | 10.555 → 10.568 |
| the tray | 545 → 545 | 3.779 → 3.792 | 1597 → 1597 | 10.662 → 10.676 |
| the room | 417 → 417 | 4.063 → 4.076 | 1572 → 1572 | 11.669 → 11.683 |
| the battery, start | 766 → 766 | 4.781 → 4.782 | 2130 → 2130 | 12.846 → 12.847 |
| the passage | 420 → 420 | 2.871 → 2.872 | 1162 → 1162 | 7.537 → 7.538 |
| the table | 239 → 239 | 2.173 → 2.173 | 674 → 674 | 5.385 → 5.386 |
| the ferry, ramp | 429 → 427 | 2.795 → 2.795 | 1089 → 1089 | 7.718 → 7.722 |
| the circle | 409 → 409 | 2.788 → 2.792 | 1045 → 1045 | 7.390 → 7.394 |
| the dog | 386 → 386 | 2.757 → 2.761 | 982 → 982 | 6.970 → 6.974 |

Over all 35 frames on Smooth the change is -2 to +1 calls and -549 to +12,404 triangles; over 19 on Balanced, 0 to +4 and +470 to +16,158. A frame's time on the software renderer, after over before, has a median of 0.82 and 0.86, but the machine's load differed between the runs: read it as no slower, not as a saving. (An earlier build's `f4_dog` once counted 545 calls; retaken it is 386, as before.)

Measured with the pictures (`costs.json` of the same tool, all passes), not with `tools/budget.cjs`, which has no
view inside these rooms. No budget, gate or test cap was raised. **The load to the title was not compared**: the
machine was shared by six agents and no pair of runs could be had turn about. The rooms' light is worked out when a
file is built (the battery's in small jobs as the gull comes near), not before the title.

## The tests, before and after

No file under `src/gull/game/` or `public/` differs from the lead's (`git diff 64389c3 -- src/gull/game public` is
empty), which is the strongest proof that no sound rule, route, perch, solid or sight line moved. Each alone,
the same counts before and after (on `c0c567e`; the merge is left to CI), all exit 0:

m4 25, m4pilot 7, planprompt34 15, hatchOut 10, wayout4 7, strangerFinishes34 2; m6 32, m6pilot 6, m6end 4, night6 13;
m5 31, m5pilot 8, crossing5 1, strangerFinishes5 1; m8 11, m8pilot 1, strangerFinishes8 2, tableView 5, passages 18;
camera 27, photographs 27, moverShapes 2, solids 24, steamer 17.

(`strangerFinishes34` ran past its time limit once in the **before** run, beside other agents' work; alone it passes, before and after.)
New: `tests/gull/interiors.test.ts` (7). `signsFit.test.ts` has one more known sign: «ОБМЕН ЗДЕСЬ» is chalked on the
deck, and so lies flat.

## Faults found on the way and put right (drawing only)

- The wing: pilasters in the French windows, quoins in the rooms, a string course over the floor; and the brackets of
  the lamps over those windows, which were asked for after the mesh was made and never drawn.
- S-197: the control room's ten gauges hung in the crew space, and their board was blank and cut in four by the frames.
- Both rooms' paint showed the sheet's white between tiles as dotted lines (`Atlas.bleed`), and the sun gleamed on
  walls below decks through the coarse shadow map.

## What is left

- **The camera** (`chaseCam.ts` is another's): at `o6_way_out` it stands behind the gramophone's table, which hides
  half the picture; at `s1_way_in` it stands so close under the deckhead that the crates fill the picture; at `s3_crew_hammock` it looks straight down from the hammocks; at `o3_tray` it looks through an open leaf
  of the French window.
- **Fixed scenery that would want a bake**: the plain grey outer face round the battery's gunports (`b3_embrasure`)
  and the stair's bare walls. Not touched.
- PS Duke of Devonshire's saloon roof (`f7_steamer`) is as it was: she is one ship in two files, with a measured shape.
- The gramophone table and the desks are as plain as their solid boxes underneath.

## Decisions taken for the owner (each built as recommended, each open)

- **D652.** A room has its own light, worked out once, and next to none of the sun's. (Otherwise: real lamps, at
  a shadow map each.)
- **D653.** The brightest thing in each room is what the file is about: the cipher wheel, the in-tray, the prisoner's
  file, the chalk circle. The crew space and the passage are darker than they were for it.
- **D654.** The Old Battery is lit by the hour outside, so a room seen at dusk is dimmer than one seen at noon.
- **D655.** Everyone the gull sees close to, in every file, has the new held weight and idle hands, not only those indoors.
- **D656.** File 5's deck is dressed for that morning alone; the same ferry in other files is bare.
- **D657.** The rooms' jokes are in the things (notices in Russian with the English under or beside where it matters),
  and none is pointed out by Mother or marked.

## Changes outside my files

- `src/gull/app/game.ts`, `// handoff: (interiors)`: the battery's light, beside the gun's traverse.
- `src/render/dart.ts`, `// Gull Britannia: (interiors)`: `daylight` can be read.
- `src/render/landmarks67/passages.ts`: calls `batteryInside.ts` for the drawing of the inside; its solids are as they were.
- `src/render/afloat/ferries1967.ts`: two lines that hid the old chalk ring, now dead, are gone.
- `src/gull/view/figures.ts`, `missionView.ts`, `rig.ts`, `plumage.ts`, `art4.ts`: idle hands, tasks, the rooms' light on people and
  the gull, the paint sheet's bleed.

## A paragraph for `CLAUDE.md`

- **A room is lit by its own light, worked out once, and it must lead somewhere.** `src/gull/view/roomlight.ts` takes a
  room's shell (`Shell`), its things and a table of lamps, and paints their light and contact shadow into a small
  picture (`LightSheet`) and the things' corners; `roomMaterial` draws paint times that light and takes no direct sun
  (`NO_SUN`: the shadow map is too coarse for a hull), so a lamp costs nothing to draw. `DayRoom` keeps the lamps and the
  day apart for a room with a port (the Old Battery: `DartScene.daylight`). The rooms are `s197Below.ts`,
  `pavilionInside.ts`, `batteryInside.ts` and File 5's `ferryDeck.ts`; their paint is `roomPaint.ts` and their people and the gull
  take the same light through `RIG_LAMP`. The brightest thing in a room is what the file wants (the wheel, the tray,
  the file, the circle): `tests/gull/interiors.test.ts` holds the submarine to it. Move a solid fitting in a plan and move its box in the
  room's light with it, or the thing is lit from inside. A paint sheet laid in tiles calls `Atlas.bleed`, or white
  dotted lines show between them. All of it is drawing only: no bake. Whose hands are on what is
  `tasks.ts`, by file and man, at his own step only. Pictures: `docs/screenshots/interiors/`.
