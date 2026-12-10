# The churches and chapels of 1967 (agent churches, backlog O-7)

The owner, 10 December 2026: "Churches need greater detail." This page gives one entry per church and chapel in the play
area: what it is, when it was built and of what, what it looked like in June 1967, the sources, and what was drawn from
evidence (V), estimated from evidence (E) or assumed (A). The code is `src/render/landmarks67/churches.ts` (the drawing),
`src/render/landmarks67/churchPlan.ts` (St Clement's, St John's, St Barnabas, the Flavel and Foss Street chapels),
`src/render/landmarks.ts` (St Saviour's, St Petrox, St Thomas's) and `src/render/landmarks67/kingswearPlan.ts` (Kingswear's
chapel).

## Sources, and what could not be reached

| | Source | Read |
| --- | --- | --- |
| L1 | Historic England list entry 1293197, St Saviour's (via British Listed Buildings' copy of the text) | yes |
| L2 | 1297086, St Petrox (British Listed Buildings) | yes |
| L3 | 1208447, St Clement's, Townstal (British Listed Buildings); 1297078 (fox chest tomb), 1097630 (headstones) by title | yes; tombs by title only |
| L4 | 1209842, St John the Baptist (RC), Newcomen Road | yes |
| L5 | 1297098, St Barnabas, Newcomen Road | yes |
| L6 | 1297107, Flavel Memorial Chapel | yes |
| L7 | 1108544, St Thomas of Canterbury, Kingswear (via the verified research and `docs/1967/kingswear.md`) | earlier rounds |
| L8 | `docs/1967/landmarks2.md`, `docs/1967/oldtown.md`, `docs/1967/kingswear-audit.md` (the earlier rounds' research) | yes |
| L9 | OS 25-inch sheet of about 1904 (Kingswear's Wesleyan chapel, via kingswear2) | earlier round |

Not reached: Historic England's own pages (refused here), photographs on Geograph and Flickr (not opened), any picture of
1967 itself. Nothing here is copied from a photograph; the forms come from the listings' words and the data's footprints.
A listing describes a building as listed (1949 to 1994); none of these was altered between 1967 and its listing in a way
the text records, so the listed form is taken as the 1967 form (A).

## What every church now has (the common kit)

- **Windows in stone, drawn in geometry**: a dressed surround, dark glass, mullions and a transom, the head's tracery
  (Perpendicular mullions run up into it; intersecting tracery is arcs struck from each mullion at the main arch's
  radius, cut where they meet the arch; Y-tracery; a roundel), small arched heads to the lights, a projecting sill and a
  hood mould with label stops. They were the wall shader's `tall` style before: rows of plain dark slots, storey on storey,
  which read as an office. In geometry they read from 30 m and stay crisp at 3 m; no shader was changed.
- **A plinth** along every wall; **buttresses** of two stages with weathered offsets where the listing says buttressed.
- **Gables**: a coping that follows the roof the town draws, kneelers, a stone cross on the apex (drawing only).
- **Crested ridges** where the listing says "pierced crested ridge tiles" (drawing only).
- **Doors**: boarded, in a dressed arch under a hood; porches where the listing has one.
- **Churchyards** (St Clement's, St Petrox, St Thomas's): headstones and a few chest tombs in rows on the church's
  axis, on ground free of buildings and roads, and a flagged path from the porch. Drawing only (see "Solid or not").

## St Saviour's, Anzac Street (Grade I, L1)

- **What**: the town church, built from about 1372, rebuilt in the C15 and C17; local rubble with Bath and Salcombe stone
  dressings; slate roofs with pierced crested ridge tiles (V).
- **Tower**: tall, unbuttressed, at the west; upper stage C17 with embattled parapet and corner pinnacles; belfry with
  mullioned **round-headed** windows under a **continuous hood mould**; large C19 clock faces (V). Drawn by landmarks2
  (`pinnacledTower`); this round makes the belfry lights round-headed under one hood (V) and puts the spirelets into the
  posts. The clock's hands stay at ten past ten (the game does not expose the file's hour to the scenery cheaply).
- **Body**: aisles with C17 windows of "unusual tracery of intersecting curves" (V): drawn as four-light windows with
  intersecting tracery; the east window as five lights, Perpendicular, with a transom (chancel windows are C19
  Perpendicular, V; the size E). Aisle gables with coping and apex crosses (V): copings and crosses on every gable end.
- **South porch** of about 1630, embattled, moulded outer arch (V): the data's footprint already has it (the small
  projection west of the south transept); its parapet is drawn round it at the eaves. In its doorway, **the door with its
  ironwork**: "2 lions across a tree with large leaves" (V); drawn in iron straps as an impression (the shapes E).
- **North porch**: C19 gabled (V); in the footprint as the matching projection on the north; its door is drawn (not its
  gable: it lies under the nave's roof in the data, A).
- **Not drawn**: the aisles under roofs of their own. Files 1 and 2 perch on St Saviour's roof at (−396, 346) and their
  scripted flights read it, so the roof is the town's single gable as before (E-left; see the report's questions).
- No churchyard drawn (A: the church stands among streets; the listing's churchyard walls are a separate entry, not read).

## St Petrox, by the castle (Grade I, L2)

- **What**: late C12 origins, rebuilt and enlarged in 1641 (a plaque, "41" legible); limestone and slatestone rubble,
  mostly roughcast, bare stone on the tower and the west end (V).
- **Plan**: nave and chancel with full-length aisles, west tower, a lean-to vestry (V). **Roofs**: drawn as **twin gables**
  side by side (the brief's "twin gables"; the listing does not describe the roof's form: E). The tower stays the high
  point (23.3 m), so File 6's perch on it is unchanged.
- **Tower**: two stages, **low offset buttresses**, a **stair tower on the south** up to the **embattled parapet**; belfry
  arch-headed openings; a **four-light west window** (V). All drawn; a weathervane on the stair turret (A).
- **Windows**: arch-headed, mullioned and transomed three-light windows with Tudor-arched lights and **no hood moulds**
  (V); under the gables at the east, a four-light window (east end of the north aisle, V) and three lights with
  intersecting tracery (the chancel, V). Which gable is which E.
- **Door**: Tudor-arched in the west end of the north aisle, with the 1641 plaque over it, drawn blank (V; place E).
- **Churchyard**: headstones on the slope round it (A: graves are usual; none read).

## St Clement's, Townstal (Grade I, L3): the mother church on the hill

- **What**: early C14 with a C15 or early C16 tower, restored 1881–5; local stone rubble with red sandstone, cream
  freestone and granite dressings; slate roofs with pierced crested ridge tiles (V).
- **Tower**: tall, two stages, **diagonal buttresses rising above the embattled parapet to crocketed finials**, a
  **semi-octagonal stair turret on the south**, single and double lancets to the belfry, a red sandstone west doorway under
  a granite four-light Perpendicular window (V). Height 21 m (E: the seamark on the skyline; the data gave the whole
  church 4.9 m and the old rule a tower of 8.8 m).
- **Flag**: a flagstaff on the tower with the red flag of the occupation (A: by the owner's ruling, any flag is the red
  flag). A churchwarden's line for a parish notice is in the report.
- **Body**: north aisle of three bays divided by buttresses, Perpendicular windows (V); a gabled C19 south porch (V).
- **Churchyard**: a large one with listed chest tombs and headstones north-west of the tower (V by the list entries'
  titles); drawn with about sixty stones (their places E).
- It stands beyond the play area's western edge (e −1200): it is seen, not landed on.

## St Thomas of Canterbury, Kingswear (Grade II, L7)

- Built on by kingswear and kingswear2 (`docs/1967/kingswear.md`, `kingswear-audit.md`): the medieval slate-rubble tower
  at the west, the rest of 1847 by J. Hayward in limestone rubble with freestone dressings, Decorated (V).
- This round: the round-arched windows (wrong for Decorated) are now **pointed two-light windows with Y-tracery and hood
  moulds**; a three-light east window with intersecting tracery; buttresses; copings and crosses; a two-light window and a
  door in the tower's west face; a **weathervane** on the tower; the **churchyard** (A: sizes and places E).

## St John the Baptist (Roman Catholic), Newcomen Road (Grade II, L4)

- Nave 1868–9, chancel 1873–6, J. A. Hansom; limestone rubble with Bath stone dressings (V).
- **A tall gable to the street** on a chamfered plinth with paired trefoil-headed lancets, a roundel over them (V); drawn
  as a pair of lancets with the roundel in the head and an oculus higher in the gable (the canopied niche is not drawn).
  Lancets down the sides; buttresses (A). **No tower** (V: none described); the old rule had given it one.

## St Barnabas, Newcomen Road (Grade II, L5)

- 1831 by Joseph Lidstone, the east end 1884 by G. H. Birch; limestone rubble, freestone and Bath stone (V).
- **Twin square turrets with open arcades under spires** at the east front (V): drawn as rubble shafts, an arcaded stage
  of round arches on piers, a cornice and a stone spire (sizes E). The **polygonal apse** with a lancet in each facet (V):
  the footprint's apse takes lancets. **Tall two-light aisle windows** (V); a three-light west window (V).
- Not drawn: the castellated parapet on the west gable, the open arcade between the turrets, the timber verandah.
- In use in 1967: not known (A: drawn as a church).

## The Flavel Memorial Chapel, Flavel Place (Grade II, L6)

- Congregational, dated 1895; snecked limestone with Bath stone dressings, Decorated Gothic (V).
- **The east front**: two porch doorways, a big four-light window with tracery between, a **quatrefoil oculus** under the
  apex, **obelisk finials** over kneelers, coping and an apex cross (V). Side walls of **six buttressed bays with
  two-light windows** (V); crested ridge (V). The heights E (the data's 8.6 m is too low for its front).

## Foss Street Chapel (the data's name)

- A dissenters' meeting house stood in Foss Street from the 1670s (L6's history). What this building was in 1967 is not
  known. Drawn as a plain nonconformist chapel (A): rendered, a gabled front to Foss Street with a round-headed door and a
  two-light round-headed window, a blank date stone, round-headed side windows, coped gables, **no tower**.

## Kingswear's Wesleyan chapel, Brixham Road (L9)

- "Methodist Chapel (Wesleyan)" on the 1904 sheet against this footprint (E, kingswear2). Drawn as a chapel (A): its
  gable to Brixham Road with a round-headed door, a two-light round-headed window and a blank date stone.

## The College's chapel

- The data's "College Chapel" lies wholly inside the College's outline and is drawn as part of the College's range (the
  town leaves out a building hidden in another). Not changed: drawing it apart means taking it out of the College's
  outline, which is the College's footprint and its perches (left; see the report).

## Solid or not

| Thing | Baked solid? | Why |
| --- | --- | --- |
| Walls, plinths, buttresses, porches, parapets and merlons, copings, kneelers, turrets, stair turrets, spires, St Petrox's roofs | yes (`landmark-details`) | perches; the gull should not fly through them |
| Window surrounds, sills, hood moulds, door surrounds | yes, but a few cm proud | part of the wall |
| Pinnacles' spirelets (St Saviour's), crocketed finials (St Clement's), vanes, the flagstaff | no (`landmark-fine`); **posts** in the collision (`churchPosts.ts`, `gatherPosts`) | thin uprights |
| Crosses, ridge crests, obelisk finials, the flag | no (`landmark-fine`) | small; a gull would snag on a baked bump |
| Headstones, chest tombs, the paths | no (`landmark-fine`) | as above, and a gull walks among them |
| Yews | not drawn | the green round of trees stands about the churchyards already |
