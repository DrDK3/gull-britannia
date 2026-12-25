# enrich3: the additions answer the gull, move, and are three more

O-98 and D278, from the owner's "at the moment they are like statues". Brief: `briefs/enrich3.md`. Nothing was baked.

## 1. Things to take

Six real items by the ordinary rules, laid by `AdditionsPlay` (`src/gull/game/additionsPlay.ts`) from the plan `ADDITION_THINGS` (`additions67.ts`) when the gull first comes within 70 m, never in a file's lessons. The scenery's own copy is a piece of its mesh and is put away, from the game's state, while the item is anywhere but in its place; the next file finds it back.

| Thing | Where | Kind | Who answers | Mother, once a file |
| --- | --- | --- | --- | --- |
| Salmon | the net-beach's first basket | food 30 | a netsman gives chase | One salmon. They are licensed for the netting of it. You are not licensed for anything. Carry on. |
| Black loaf | on top at the field kitchen's table | food 20 | the cook shouts | A loaf. The cook will report 125 men and bread for 124. The one going without will be the cook. |
| Sausages | the crocodile's jaws, Punch and Judy | food 25 | the bottler shouts, a child points; both puppets lean out to look | The crocodile usually takes the sausages. The children will think this is the better version. |
| Glass of kvass | the barrel's counter | a thing | the seller shouts | There is a deposit on the glass, Scrumpy. Three kopecks. We shall not be paying it. |
| White knight | the first chess table | a thing | both players look under the table, and the game stops | White is a knight down. Our man was losing anyway. They are both looking under the table. |
| Ice-cream cone | the van's rack | food 15 | the man shouts, a child points | An ice-cream cone. It was promised to a child. We expect a complaint, in crayon. |

- The owner answers through a new door of the people's rule, `Townsfolk.minds`: still one at a time, but theirs is the better claim, so somebody who had only begun gives way; a second who minds answers beside them. No incident and no rung in any file, and nobody on duty takes notice.
- One new medal, The Long Loan (one, three or five things in a file); the case's cap goes from 31 to 32.
- `tests/gull/additionThings.test.ts` holds each: where it lies against the drawing, taken by the ordinary rule, gone, minded by whom, no heat, one line, dropped, back in the next file, none in lessons, none in a stand-in town. `items.test.ts` holds each shape.
- **The cone cannot be taken until the van is baked**: a thing is laid only on something solid in the world.

**Two faults found and put right.** A crust or a biscuit thrown by the townspeople was a real item that nobody drew once it had landed or been picked up (the view made its items once, at the file's start). A chess player who got up to answer stood up inside the table; they now rise behind their bench (`UP_BEHIND_M`).

## 2. What moves

All of it is worked from the mission's clock (`src/render/additions67/alive.ts`), so a frozen script and a test see the same; under reduced motion it stands as made. A moving part is a stretch of the one mesh its addition always was (`piece`, `kit67.ts`), written again when it has moved, near to only: no draw and no triangle more.

- **Punch and Judy**: a piece of fourteen seconds. The crocodile creeps up and snaps, is hit three times, goes under and comes back; the sausages swing with it.
- **Chess**: rooks go to and fro at one table, a rook and a queen at the other, lifted and set down on squares.
- **Field kitchen**: the ladle goes round, two lids tremble. **Road gang**: a new raker draws his rake on the tar. **Net**: 74 corks ride the water, each by itself.
- **Smoke** (`src/gull/view/additionsView.ts`): the kitchen's chimney, the tar boiler, the roller, and flames round the watchman's kettle: the paddle steamer's own soft puffs in one instanced mesh, one draw where any is within 170 m, none elsewhere.
- **The children** react only by the answers the people already have, and by agent `standing`'s idling.

## 3. Three additions

Research, estimates and words: `docs/1967/additions-third.md`. Every size is an estimate: no source read gave one.

| Addition | Where | Near / far | Solid |
| --- | --- | --- | --- |
| Ice-cream van, its man, a child, a mother, two of the garrison | (-333, 797), Coronation Park's grass | 12,990 / 904 | body, cab, box round the open hatch, counter, cone |
| Despatch rider's combination, a samovar in the sidecar, a sentry | (-606, 974), before the College | 11,398 / 982 | frame, bars, sidecar, wheel, urn |
| Public warning siren, silent | (-342, 524), the New Ground | 3,794 / 90 | head and switch box; the pole is a post |

Placed by `additionsStreet.test.ts`'s rules: level, off every road, the tank's round, walkers' ways, beds, palms, every file's ground, people. The siren is on a pole rather than a roof; its flat cover is the perch. **The fourth was not built** (the whaler, or the officials' saloon): the river's views have the least room in the budget and File 7 has a whaler (D295).

## New words

- Mother, coming near: "An ice-cream van. The garrison has impounded the chimes. It may still sell. It may not play." "A despatch rider. The samovar has the sidecar. It outranks him." "The four-minute siren. It gives four minutes. The form for sounding it takes six." Changed: "A road gang. One drives, one boils, one rakes, two confer. The garrison has sent a man to learn how it is done."
- Mother, on taking: the table in section 1. Items: Salmon, Black loaf, Sausages, Glass of kvass, White knight, Ice-cream cone.
- Medal: "The Long Loan"; One Item, Three Items, Five Items; "For things borrowed from the public and the garrison, with every intention of returning them."; hint "Six things about the town and the creek are not being held by anybody. Take one. The bill will do."
- Painted: `ICES`; `ПЛОМБИР` over `PERMIT 14`; `412`; `НЕ САДИТЬСЯ` over `NO PERCHING` (held by `additionsStreet.test.ts`).

## What a bake should change

The scenery's `additions` list alone, in `collision.json`: three shapes and three things more (`ice-cream`, `despatch`, `siren`), the last with a post in its shape. No cell of any grid, and no other list. Until then the three can be flown through and the cone cannot be taken.

## Hand-offs

- `src/gull/view/steamerView.ts`: `smokeMesh` exported, with a count and an opacity (marked `// handoff:`).
- `src/render/dart.ts`: `additions` is no longer private.
- `src/gull/view/missionView.ts`: items that come into the world during play are drawn; `Item.inScenery`.
- `src/gull/game/townsfolk.ts`: `minds`, `UP_BEHIND_M`. `src/gull/game/mission.ts`: one line steps `AdditionsPlay`.
- `src/gull/app/game.ts`: the additions are told the play's moment; the smoke's view.

@@REST@@
