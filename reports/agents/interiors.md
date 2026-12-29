# interiors: the four rooms, brought up to the town (O-131)

Branch `agent/interiors`, off `lead/b10` at `c0c567e`. Drawing only: nothing is solid that was not, no perch, route,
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
