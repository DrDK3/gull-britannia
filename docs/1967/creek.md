# Old Mill Creek and Noss in June 1967 (the lead)

What the sources say against what the game drew, for the owner's "please ensure old mill creek is historically
accurate" (14 December 2026; `reports/backlog.md` O-21). The creek came into the picture when the flight area was
opened to it, and with it the works at Noss on the other bank, which nobody had flown over before. Confidence letters
as elsewhere in `docs/1967/`: **V** verified in a source, **E** estimated from a map or a photograph, **A** assumed.
Positions are the game's metres east and north of the Royal Dart Yacht Club.

## Sources read

| Source | Host | What it gave |
| --- | --- | --- |
| OS six-inch (1:10,560) National Grid sheet, about 1960 | the National Library of Scotland's map tiles, read through `tools/kingswear/sheet.py` with today's outlines laid over them (`os/britain10knatgrid`, zoom 16: about 1.5 m a pixel, lines some 5 m thick) | Where buildings, shores, woods and names were about 1960: the creek's head, its mouth, Noss |
| "Philip and Son" | en.wikipedia.org | The firm took Noss Works in 1918 and built there until 1999: lightships, ferries, tugs. So the yard was at work in June 1967 (**V** for the fact; nothing on its buildings) |
| Search-result summaries (the pages themselves were not opened) | a war-memorial trail's page on the creek's boathouse, a sailing magazine's article, an archaeology archive's listing, the county's historic environment record | The yard at the creek's head was a boatyard; by 1941 the Admiralty had taken the site for Coastal Forces and its boathouse was a base for motor gun boats; craft were broken up there after the war; there are remains of a lime kiln; the name is old ("Old Mylle Creke", sixteenth century); the College's hulks lay off the creek's mouth in the 1860s; the wooded banks belong to one estate |
| `docs/1967/sandquay.md`, `docs/1967/layout.md` | this repository | The sandquay agent's research on Noss (a shipwright's memoir: corrugated sheds, ships built in the open on inclined slips, a fixed sheerlegs, steam cranes), and the method for reading the sheet |

Nothing from a map is in the repository: the sheet was read for positions and forms only, into the scratch folder. A
building missing from the sheet of about 1960 is not proof that it is later than June 1967 (`docs/1967/layout.md`): one
is taken out only where a second source dates it.

## Old Mill Creek: the sheet against the picture

| Place | The sheet of about 1960 | Drawn before | Drawn now |
| --- | --- | --- | --- |
| The mouth, (−700, 1560) | Nothing built. Woods to the water on both banks ("Sandquay Wood", "Great Copse"), mud flats, two named points | Woods and water | The same (**E**: right) |
| The arm, to (−1400, 1330) | Woods on both banks, mud | Woods and water | The same |
| The head, (−1790, 1130) | "Works": a long building along the north-west shore, one at the water's edge, smaller ones behind; "Mud"; a cottage named for the mill; a copse | Today's six outlines there, drawn by the town's rule as **rows of cottages with chimneys**, and one as a house with sash windows standing in the creek | Six **sheds** (`creek-yard-*`, `src/render/landmarks.ts`): blank walls of tarred timber and grey corrugated iron under low pitched roofs, no chimneys, each outline kept whole |
| The mill, (−2010, 915) | The mill's buildings and cottages below it | Today's outlines as houses | The same (no source read for their form) |
| The hills about it | Fields, hedges, woods | **Garden terraces with glasshouses on every slope** (a fault, below) | Fields and woods as the picture has them |

### The boatyard's six sheds

Today's data has six outlines at the yard, and the sheet has buildings where five of them stand; the sixth lies under
the sheet's own lettering, which hides what was there, and is kept. Which is which (**E**), and everything about their
walls (**A**):

| Landmark | Today's outline, a point inside | Size in the data | On the sheet | Drawn as |
| --- | --- | --- | --- | --- |
| `creek-yard-boathouse` | (−1799.0, 1106.0) | 37 m long, base −0.5 m, top 6.6 m | The building at the water: the search summaries have a boathouse here, a wartime base | Grey corrugated iron, a low pitched roof, standing over the water as the data has it |
| `creek-yard-shed-1` | (−1788.5, 1131.1) | base 1.0, top 10.0 | The long building along the shore | Tarred timber, grey roof |
| `creek-yard-shed-2` | (−1786.2, 1149.4) | base 2.9, top 9.2 | A smaller building behind | Tarred timber, a rusted roof |
| `creek-yard-shed-3` | (−1770.0, 1144.0) | base 2.0, top 10.2 | A smaller building behind | Tarred timber, grey roof |
| `creek-yard-shed-4` | (−1724.0, 1187.9) | base −0.3, top 9.1 | A building down the shore | Tarred timber, grey roof |
| `creek-yard-slip-shed` | (−1749.9, 1123.2) | base −1.1, top 5.8 | Under the lettering: no evidence either way | Tarred timber, a rusted roof |

A landmark is not cut into houses by the terrace rule and grows no chimney stack, which is the whole of the change:
no outline moves and no building is renumbered. The roofs are lower than the flat tops they replace, so the creek's
collision grid changes under them.

Not drawn, and why: the lime kiln (no position read); boats laid up or being broken on the mud (they would rise and
fall with the tide, so they belong with the boats afloat); the hulks of the 1860s (a century early). The two houses by
the yard and the bungalow up the lane are today's outlines as houses; the sheet inks the bungalow and one house.

## Noss: the sheet against the picture

**Since superseded for the yard by `noss.md`** (agent noss, 15 December 2026): the works' bays now run back from the
quay, gables to the river, after the air photograph of 1928; the berth, the cranes, the derrick and the sheerlegs are
drawn as machines from a plan that is also their solid shape.

Noss is across the river from the creek and was the Dart's shipyard in 1967. The sandquay agent drew a yard at work
there (two corrugated sheds, a slip with a hull in red lead, sheerlegs, two cranes, a jetty) and it read well from the
river. From the air, laid over the sheet, four things were wrong.

| What | The sheet of about 1960 | Drawn before | Drawn now |
| --- | --- | --- | --- |
| The works' main building | One large hatched mass between the quay and the foot of the bank, about e −225 to −127, n 2010 to 2133, its long side along the quay (bearing about 139°), its north side stepped, with a wing running north towards Noss Creek | Two sheds 20 m south-west of it, on the quay's sidings; **the works' own site as garden plots with glasshouses** | Three bays side by side along the quay (80, 71 and 50 m long) with their north-west ends stepped, and a wing 56 m long running north (`NOSS_SHEDS`, `src/render/sandquay67/plan.ts`). Footprint **E** to about 5 m; how it was roofed, heights and colours **A** |
| The south shed | A large stepped building by the sidings at e −130 to −83, n 1883 to 1966 | Nothing: trees | A range 80 m long by the line and a wider one on its river side (**E** footprint, **A** the rest) |
| Small buildings | Several up the bank east of the works; one by Noss Creek at about (−41, 2071); a square one at the jetty's root | Two of today's commercial buildings of 2023 in larch and glass on the bank; nothing by the creek | The two outlines on the bank kept for their place and drawn as corrugated sheds (`noss-works-upper-1`, `-2`); two small brick stores between them and the works, a shed by Noss Creek and a hut at the jetty's root added. The L-shaped building at about (−130, 2026) is **not drawn**: today's ground there is a bank falling 8 m in 25 |
| Noss Creek | Mud, east of the works | The largest of today's commercial buildings standing on it, 933 m² | Taken out (`LATER_AT`, `src/gull/view/era1967.ts`; it keeps its number). The second source is the landmarks' own note, from the owner's photograph of 5 November 2026, that these are the buildings of the 2023 redevelopment |
| The lesser buildings round the works | Buildings of the works | Today's marina look: timber cladding, large glazing, flat roofs (`NOSS.look`) | Red brick under grey pitched roofs with sash windows, as the old sheds kept there are in the owner's aerial photograph (**E**) |
| The ground | "Works", "Quay": a shipyard's ground, with sidings from the main line along the quay | Today's picture: a marina's hard standing and a building site | Cinders and ash from the quay to the foot of the bank and round the south shed (the 1967 layout's area `noss-works`); no garden tree on it or in a shed |

**The brick hall.** Today's long outline from the jetty's root across the north of the works (123 m by 14 m, the
landmark `noss-philip-hall`) is kept, with a works hall's tall windows in place of its conversion's glazing. The earlier
research took it for the shipbuilding hall kept in the redevelopment, as an estimate. The sheet has two parallel lines
from the jetty along the same axis there, which read as a track or a gantry and not as a building; so either the hall
is later than the sheet or the outline is not the hall. Not settled: a dated photograph of the yard would do it.

**Not drawn.** The sidings along the quay and their junction with the main line; the sheet's "Slips" by Lower Noss
Point (on a wooded slope in today's ground); the L-shaped building on the bank; a ship alongside. The slip with the
hull, the sheerlegs, the cranes and the jetty are where the sandquay agent put them: the slip's head is on today's
shore, some 25 m outside the quay line of about 1960, because the ground is today's.

## The fault that painted terraces on every hill

Kingswear's terraced gardens are painted by the ground's shader wherever the green mask's alpha is 0
(`src/render/green/ground.ts`, `greenMask.ts`). The mask covers e −1400 to 1000 and n −900 to 1900, and outside it the
shader read the mask as all zeros: so every slope beyond the box, the creek's head, the hill above the mill and the
whole of Noss among them, was painted as garden terraces with beds, hedges and glasshouses. Nobody had been there to
see it. Outside the box the mask now reads as open country (alpha 1). Drawing only.

## What a photograph would settle

1. The boatyard's sheds in the 1960s: how many, their cladding, whether the boathouse over the water was open-sided.
2. Noss from the air in the 1960s: the main building's roofs (bays along the quay, as drawn, or across it), the hall,
   the south shed, the sidings, and where the building slips were.
3. Whether the two houses by the creek yard stood in 1967.
