# Dartmouth station's landing, and Warfleet (agent landmarks4)

Research for backlog O-23 (the rest of it: the station's jetty and pontoon) and O-25 (Warfleet and the way to the
castle). Letters as elsewhere in `docs/1967/`: **E** an estimate, **A** an assumption. Every source was read for what
each thing is; no text, plan or picture is copied into the repository.

Sources read:

- National Library of Scotland, OS 25-inch Devon sheet of about 1904 and the six-inch National Grid sheet of about
  1960 (tiles at `mapseries-tilesets.s3.amazonaws.com`, resampled into the game's frame by `tools/kingswear/sheet.py`;
  the station's outline and the Embankment's wall lie on today's within about a metre on both).
- Wikipedia, "Dartmouth railway station": the jetty 13 ft 6 in by 78 ft, the pontoon 70 ft by 30 ft, the bridge of
  1928, the pontoon of about 1889, and that the present Town Jetty replaced them in the 1980s.
- British Listed Buildings: 1197542 (lime kiln and quay at Warfleet, west), 1208281 (lime kiln and quay at Warfleet,
  east), 1297074 (the bridge carrying Castle Road over Warfleet Creek Road), with the station's own entry read earlier
  by the lead.

## 1. The station's landing (D85)

**What was there in June 1967.** Both sheets show the same thing: a link about 4 m wide running east from the road
along the building's south end and, at its end, a pontoon lying north and south, about 21 m by 10 m. Its middle is at
(-251.3, 357.0) on the 1904 sheet and (-253.6, 358.2) on the 1960 one; the game uses (-251.6, 357.2). With
Wikipedia's figures: the jetty 4.1 m wide, the pontoon 21.3 by 9.1 m. The Embankment was carried out over the jetty's
inner end when the Town Jetty was built (1986), so of the jetty only the 3.6 m beyond today's quay edge is drawn (A);
the 1928 bridge is the 10 m between that and the pontoon.

**What the game drew before.** Today's Town Jetty: an arm and a head 108 m long, of 1986, about twice too far out and
7.6 m too far south, with the old covered pontoon floating 44 m off its head and joined to nothing. File 6's queue, two
of the river's company boats, four ferry routes and the survey's station all used the head.

**What it draws now** (`src/gull/game/stationPier.ts`, the plan both the game and the drawing read):

| Part | Figures | Solid? |
| --- | --- | --- |
| Jetty | (-269.2 to -265.6, 358.3), 4.1 m wide, deck 3.0 m, rails 1 m | Yes (fixed pier, baked) |
| Bridge | from the jetty's end down to the pontoon's west side, 4 m wide (E), girder | Yes, at the tilt it has when baked |
| Pontoon | 21.3 by 9.1 m, bearing 4 degrees (E), deck 0.42 m over the water | No: it floats, as every floating stage in the game |
| Pontoon's roof | eaves 3.1 m over the deck, pitched (D45, A) | No (drawing) |

Today's Town Jetty is left out by name (`MODERN_FIXED_NAMED`, `src/gull/view/river1967.ts`).

**What moved with it.**

- File 6's queue: Borovsky at the head of the queue at the jetty's root (`QUEUE_HEAD`), Cpl Dunayev and Pte Kulik at
  the gate at its end, four passengers back along the jetty's root to the station's corner and the fifth and the old
  lady up the quay beside the station (clear of the covered approach's roof). The queue rail and its perch are on the
  jetty's north side. The ferry lies along the pontoon's river face; Borovsky walks through the gate, down the bridge
  and across the boards to board her (`Mission6.stageGround`). Lt Voronova's 22.38 post is on the boards.
- File 3: Pte Grushkov and the photographer moved onto the quay by the jetty.
- The river: the Totnes boat's route ends at the South Embankment wall south of the station, bow up-river (she rounds
  up to starboard on an arc of 30 m off the wall and comes alongside from the south: the lead's `TOTNES_TURN`, after
  the route as first drawn turned her on a corner 4 m off the wall and put her bow through the quay); the two
  company boats lie against the same wall further down, between n 209 and 235, the second rafted outside the first
  (against the wall by the station they were in File 1's opening view and took it 3 draw calls over the budget's cap); the Kingswear ferry's route ends at the
  pontoon's river face.
- The survey's station "The station jetty" stands on the jetty's south rail (a gull between the rails could not get up
  again in the acceptance flight).

## 2. Warfleet and the way to the castle (O-25)

The lead's audit had already given Warfleet's listed houses their lines (the pottery, built as a brewery in 1819;
Warfleet House; Warfleet Lodge; Gunfield; Paradise Point; `src/render/fabric/listed.ts`). What was left:

**The west lime kiln (D86, drawn).** List entry 1197542: early or middle 19th century, rubble, built against the
terrace that carries Castle Road and loaded from a platform just below it, with two large arched openings at the
quay's level, each with a timber lintel under a relieving arch and a deep alcove; the quay runs 15 to 20 m along the
creek's rocky edge. The 1904 sheet marks "Old Limekiln" there. The data's outline at the list's point (4.6 by 3.8 m)
was drawn by rule as a hipped house with windows. It is now the kiln (`src/render/landmarks67/warfleet.ts`): the
rubble mass from the creek's foot to a platform at 9.0 m (E), a low parapet round the platform with the pot's mouth in
it, and the two draw-holes in the face to the creek (1.15 m wide, 1.9 m to the crown: E). The mass, platform and
parapet are solid; the holes, arch rings, lintels and lime stains are drawing only. The outline keeps its number.

**Not drawn, and why.**

- *The east lime kiln* (1208281): its quay is about 30 m long with the kiln at its east end, loaded from Castle Road.
  The data has no outline within 70 m of the list's point and the sheets do not place it closely enough to draw it
  without guessing its whole footprint. Wants a closer source.
- *The bridge of 1863* (1297074): Castle Road crosses Warfleet Creek Road on a single tall round-headed arch of
  squared limestone, with pilaster buttresses on its north-east side and steps down from its south-west end. The
  game's ground has Castle Road as an embankment and no lower road under it. Drawing the arch means cutting a road
  under the embankment: a change to the ground and the roads (a bake and the road network's tests). Not started.
- *The boat house and slips* at the head of the creek (1904 sheet): not drawn; nothing shows whether they stood in
  1967.
- *The later houses on the slope west of Castle Road.* The 1960 sheet shows about fifteen of today's outlines between
  (-175, -545) and (-95, -740) as open ground. They are very probably later than 1960, but `docs/1967/layout.md` asks
  for a second dated source before a building is taken out, and none was found. Left as they are (decision below).
- *E-28, St Petrox standing in its hillside.* The church needs a platform cut at its doors' level with the path laid
  on it: a change to the ground under File 6's opening, with File 6's flights and sight lines. Not started; the time
  went to the station, whose queue is the same file's.

## Decisions for the owner

- **D85, the station's landing:** drawn after the two sheets and Wikipedia's figures as above. *Recommended: keep.*
  Open with it: D45 (the stage's roof) is still a pitched roof; a photograph of the 1960s would settle it.
- **D86, Warfleet's west lime kiln:** drawn on the data's outline, every height an estimate. *Recommended: keep.*
- **D87, the later houses west of Castle Road:** about fifteen outlines that the 1960 sheet shows as open ground.
  *Recommended: take them out (as `LATER_AT`, keeping numbers) if the owner accepts the 1960 sheet alone, or once a
  second dated source (an aerial photograph of the 1960s on britainfromabove.org.uk) confirms it.*

## The lead's pass, 16 December

- **The footway to Town Jetty.** Today's data has two footways that meet at the quay's edge 7 m south of the
  station's jetty: one of 13 m across the quay from the Embankment's pavement, and one of 28 m along the arm of
  Town Jetty. With the jetty out (it is of 1986) the second lay on the river bed, and the roads' rule had filled a
  causeway of mud under it from the quay's top. It is out of 1967's roads (`MODERN_ROADS_AT`). The first stays, as a
  path to the river wall (**A**: it is kept for the walkers' deal, not for the record; no sheet was read for a path
  there).
- **Where the Totnes boat lies** (**A**, the agent's choice, kept): at the Embankment's wall south of the station,
  bow up-river, where the river boats loaded from the wall's steps. In File 2 she is laid up for the review.
