# The landmarks, second pass (December 2026)

What the landmarks2 agent changed so that the places on Form 27G read as themselves from the river, and what each
change rests on. Sources are cited as in `docs/1967/landmarks.md`: **R67** is `reports/Dartmouth and the Dart in
1967.md`, **BLB** a statutory list entry as reproduced on British Listed Buildings. **(E)** marks an estimate of a
size or colour made to build the thing; **(A)** an assumption. Nothing here was built after June 1967, and nothing
carries a firm's name, a badge or a real person.

Frame: metres east (e) and north (n) of the Royal Dart Yacht Club, heights in m above Ordnance Datum.

## Britannia Royal Naval College: the clock tower and cupola

- **Source.** BLB 1208626 (Aston Webb, 1899-1905): Flemish-bond red brick with Portland stone dressings, slate roofs,
  a central clock tower with a cupola; landmarks.md section 6. Unchanged in 1967 (HMS *Dartmouth* since 1953).
- **Built** (`clockCupola`, `src/render/landmarks.ts`): the brick shaft with long-and-short Portland quoins, stone
  bands and a round-headed window on each face; a stone clock stage with pilasters and a clock in a square panel on
  each face; a cornice and balustrade; an open octagonal lantern on eight piers; a lead dome ribbed in stone; a small
  lantern on top; ball and vane.
- **Estimates (E).** The stages' proportions (clock stage 0.58 of the tower's width high, lantern about 0.38 of it
  across), stone bands every 4.5 m, the dome's lead 0x5b625c (old lead, weathered), the dials white with black hands.
  The vane and ball are drawing only (the kit `landmark-fine`, which the collision bake leaves out).

## St Saviour's: the tower

- **Source.** BLB 1293197: "tall unbuttressed west tower, its upper stage from the C17 with embattled parapet and
  corner pinnacles"; large 19th-century clock faces.
- **Built** (`pinnacledTower`): plinth, two string courses, a corbel table under the parapet; two pointed, louvred
  belfry openings on each face; clock faces on three faces (not the one against the nave); battlements with a
  coping; four corner pinnacles with a spirelet, crockets and a finial.
- **Estimates (E).** Dark dials (0x1c2633) with gilt numerals and hands (0xc9a646): the town's photographs of the
  later century show dark faces; whether they were dark in 1967 is not known (A). Dial radius 1.45 m. The parapet
  and the merlons keep their heights, so File 2's perch and the survey station (28.9 m) are where they were; the
  spirelets above the pinnacles are drawing only.

## Dartmouth Castle, its battery, the tea room and St Petrox

- **Source.** landmarks.md section 8; R67. Grey rubble artillery castle of 1481-94, the first in England built for
  guns: its gunports are wide, low, rectangular-splayed openings at the foot of the walls, facing the harbour mouth.
  St Petrox (1641) beside it: a low aisled church with a short embattled west tower, round-arched windows.
- **Built.**
  - The castle's round-and-square tower is drawn as a keep: plinth, string courses, a corbel table, three loop
    slits a face, battlements with a coping (`pinnacledTower` with `keep`); low dark gunports along the walls that
    face the water (`castleGunports`, bearings 20-200).
  - The battery (the station's platform, (542, -688)) has casemate openings on the seaward walls (bearings 60-230)
    and a coped parapet. The parapet's height and the platform are unchanged, so the station is where it was.
  - The tea room is a small gabled cottage (base 16.9, eaves 19.9, ridge 23.0) instead of a flat grey box (E).
  - St Petrox: no sash windows (the facade shader's town house windows had been laid on it); round-arched windows
    down its walls; a low nave (eaves 12.4) under a short embattled tower at its west end, (500, -645), 5 by 5 m,
    top 23.3 (E).
- **Estimates (E).** The gunports' sills (2.0-2.2 m above the base), their size (1.2-1.6 m wide), their spacing
  (3.2-3.6 m); the coping's colour 0x9a9488.

## Royal Dart Hotel: the clock tower

- **Source.** BLB 1146644: "a tower on the north side with a clock face and a louvred bell stage"; landmarks.md
  section 10. Mother's survey line names the tower.
- **Built** (`clockTower`, `src/render/royalDart.ts`): a rendered square shaft rising from the wing's eaves to 15.6 m
  (above the club's datum), quoins and string courses; a clock on the river face at 14.2 m; a louvred bell stage with
  round arches on each face (16.0-18.3 m); a bracketed cornice at 18.6 m; a low hipped slate cap to 20.0 m with a
  lead finial.
- **Estimates (E).** Every height above, the shaft 2.9 m square, the dial white. The listing gives no dimensions.

## Dartmouth station: the roof

- **Source.** BLB 1297055: "a hipped slate roof with a flat top ringed by an ornamental cast-iron balustrade".
- **Built** (`src/render/station.ts`): the roof in a weathered slate grey (0x4f4c47) in place of the blue it had, with
  thin course lines on every hip face (0.34 m), lead rolls down the hips and a ridge; the lantern's roof the same at
  0.2 m. Drawing only: the roof's shape, and the perch on it, are unchanged.

## The Duke of Devonshire (the paddle steamer, File 5)

- **Source.** `docs/1967/afloat.md` ("Three idle paddle steamers") and R67: ex-*Consul* of 1896, a sailing-school ship
  moored on the Kingswear side below the Higher Ferry in 1967; dark hull with a pale upper strake and paddle boxes,
  a tall pale funnel (`#d9cfa8`) with a dark top, a raised bridge over a deckhouse, one tall mast, boats in davits.
  She does not sail: no smoke.
- **Built** (`buildSteamer`, `src/gull/view/m5props.ts`; drawing only, her collision boxes unchanged): deck rails,
  sponsons, paddle boxes with a black rim, nine radial slots and a boss; her name band at the foot of each box; boats
  in davits; a bridge across the paddle boxes with a rail, dodger and binnacle; a deckhouse; a buff funnel (0xd9cfa8)
  with a black top and a steam pipe; ventilators; the saloon with a brown dado and framed windows; a lifebelt; a mast
  with a yard and stays.
- **Estimates (E).** Every dimension (the hull is the game's, 26 by 3.6 m); the slot count; the boats' size.

## Flat roofs (the review of 10 December 2026, S-4)

- The facade shader's slate relief ran on every roof. On a flat roof the course coordinate does not change, so the
  slates' 0.1 m grain along the roof was never faded and crawled orange and black in the sun at range (Sandquay's
  hotel wing, the Higher Ferry's shelter). The relief is now off where a roof is level
  (`src/render/fabric/facade.ts`): felt, lead and asphalt read as an even surface.
