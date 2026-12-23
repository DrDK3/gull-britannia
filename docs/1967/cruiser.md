# The cruiser in the Range, June 1967

What the ship off the river's mouth is, and why (`src/gull/game/cruiser.ts`, drawn by
`src/render/afloat/cruiser1967.ts`). The owner asked for "an historically accurate russian battleship stationed at
the mouth of the river dart towards the bay" and for the flight area to reach her (14 December 2026; O-31, O-32,
decision D61). The game's occupation is alternate history, so she is the ship the Soviet Navy would have had to send
in June 1967. No real ship is named, and no real person.

## Why she is a cruiser

There was no Soviet battleship to send. The last two in commission, of the Gangut class of 1914, were made school
battleships in July 1954 and struck off in February 1956. Nothing replaced them: the battleships and battlecruisers
laid down under Stalin were never finished (this last from memory; not read for this note).

The Navy's big-gun ship of 1967 was the light cruiser of **Project 68bis**, the Sverdlov class: the last
conventional gun cruisers built for it, fourteen completed in the 1950s out of forty planned, and most still in
commission in the 1960s. To a watcher on the cliffs she is everything "battleship" means: 210 m of grey steel, four
triple turrets, a tower bridge and two raked funnels. The Royal Navy took the class seriously enough to order a
strike aircraft to deal with it. A battleship drawn here would be the anachronism a spotter would notice; a 68bis is
what he would expect.

## The type's figures, as used

| Figure | Published | In the game |
| --- | --- | --- |
| Length overall, at the waterline | 210 m, 205 m | 210 m, 205 m (`CRUISER.length`, `waterline`) |
| Beam, draught | 22 m, 6.9 m | 22 m, 6.9 m |
| Main battery | twelve 152 mm guns in four triple turrets (Mk5-bis) | four triple turrets, two forward and two aft, the inner of each pair firing over the outer (`TURRETS`) |
| Secondary | twelve 100 mm guns in six twin mounts (SM-5-1) | six twin mounts, three a side at the deck's edge (`MOUNTS_100`) |
| Light guns | thirty-two 37 mm in sixteen twin mounts | sixteen twin mounts in tubs, eight a side (`MOUNTS_37`) |
| Torpedo tubes | ten 533 mm in two mounts, "removed from all ships of the class" by the early 1960s | none |
| Complement | typically 1,250 | "1,250 men", said by Mother |
| Funnels, masts | two funnels; a tower foremast carrying the main director; a mainmast abaft the second funnel | the same (`FUNNELS`, `BRIDGE`, `MAINMAST`) |

Speed (32.5 knots) and armour (100 mm belt, 50 mm deck, 175 mm on the turrets) are not used: she lies at anchor
and nothing in the game pierces her.

## What is estimated

Only the figures in the table above are published ones. Everything else in the plan is an estimate from those and
from memory of the class's profile, and is marked so in the plan's header:

- the deck's outline (`DECK_EDGE`), the sheer forward, the heights of the forecastle deck (6.2 m over the water)
  and the quarterdeck (3.9 m), and where the one steps down to the other (abaft the second funnel's deckhouse,
  before the third turret: the class carried its forecastle deck that far aft);
- every turret's, mount's and director's size and place; the superstructure's tiers; the funnels' size and rake;
  the mastheads (41 m and 35 m over the water);
- the boats, cranes, capstans, breakwater, rails, scuttles and aerials, which are there to make a warship of her and
  are not copied from any drawing;
- her paint: grey topsides, a black boot topping, red-brown steel decks, black funnel tops.

The galley's ventilator at the foot of the after funnel (`GALLEY_VENT`) is the game's own, for the file to come.
A general arrangement drawing of the class was not found on any host this work may read; if one is, the plan is one
file to correct and the solid follows it.

## Her name, number and flags

**«Протокол», the Protokol, 412.** "The minutes", "the official record": a name for the game's bureaucracy, and
nobody's. The class's ships were named for people and places; none was called this. The number is invented too
(Soviet pennant numbers were three figures and were changed often). She wears the game's own ensign at the stern
and the same at the jackstaff, flown from the wind like every other flag (`Lying1967`), and a red star on each bow.

## Where she lies

At anchor in the Range, the anchorage off the mouth: her middle at (930, −1000), her bow north-west towards the
harbour (325°), about 250 m outside the line between the two castles, in 12 to 16 m of water. Her guns command the
entrance; S-197's way out (File 6) passes 115 m from her; the jets climb out over her at 85 to 125 m and no
helicopter stands within 300 m of her.

## Solid and drawn from one plan

`cruiserParts()` lists every solid part in her own frame; `cruiserShape()` is that list as the bake stores it (a
round part a metre thick or more as three boxes, an octagon; thinner ones as posts), and the drawing is made from
the same constants. So what is drawn is what the gull meets: decks to stand on, turrets, funnels and the tower to
fly round, masts to clip. Rails, yards, aerials, rigging, ladders and the lesser barrels are drawing only. Beyond
900 m she is drawn plain (2,300 triangles for 17,600).

**Near to (agent `airnavy`, 23 December 2026, O-86).** Within 165 m of her middle her fine gear is drawn as well
(`src/render/afloat/cruiserGear.ts`, 48,000 triangles in the same draw, drawing only): plating lines, rims to the
scuttles, anchors, marks, the turrets' hatches, sights, rungs and pleated blast bags, the light guns' shields and
sights, windows and doors to the bridge, rails round her platforms, the radars as lattices (they were solid plates),
the funnels' cages, the boats' lashings, floats, signal halyards, an awning furled at the break. The article on the
class could not be read again that day (too many requests; not asked twice): all of this is from memory of warships
of her time (**A**) and none of it from a plan.

## Sources

Read for facts and figures; no text, plan or picture copied.

- Sverdlov-class cruiser, Wikipedia (Project 68bis; fourteen completed of forty planned; 210 m overall, 205 m at the
  waterline, beam 22 m, draught 6.9 m; 13,600 t standard; twelve 152 mm in four triple Mk5-bis turrets, twelve
  100 mm in six twin SM-5-1 mounts, thirty-two 37 mm in sixteen twin mounts; torpedo tubes removed by the early
  1960s; complement 1,250; the Royal Navy's response): https://en.wikipedia.org/wiki/Sverdlov-class_cruiser
- Soviet cruiser Mikhail Kutuzov, Wikipedia (a ship of the class, commissioned December 1954, a museum ship at
  Novorossiysk since 2002): https://en.wikipedia.org/wiki/Soviet_cruiser_Mikhail_Kutuzov
- Gangut-class battleship, Wikipedia (in commission 1914 to 1956; the last two made school battleships on
  24 July 1954 and stricken on 17 February 1956): https://en.wikipedia.org/wiki/Gangut-class_battleship
