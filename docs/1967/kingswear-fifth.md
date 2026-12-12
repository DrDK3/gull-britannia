# Kingswear in 1967: the fifth round (agent kingswear5)

What the sources say against what the game drew, for the fifth review's K-6 and K-9, the backlog's D44 and the owner's
"Kingswear and the station correct for 1967". Confidence letters as elsewhere in `docs/1967/`: **V** verified in a
source, **E** estimated from a photograph or a map, **A** assumed.

## Sources read

| Source | Host | What it gave |
| --- | --- | --- |
| OS six-inch National Grid sheet, about 1960, and the 25-inch County Series, about 1904 | the National Library of Scotland's map tiles (the tile store behind maps.nls.uk, `mapseries-tilesets.s3.amazonaws.com`, as `tools/kingswear/sheet.py` reads them; kingswear2's registration) | Whether each of the seven flat-topped houses stood, and its outline (**E**); "Allotment Gardens" lettered twice above the yard in 1904, and long garden plots between Beacon Road and the road above the shore on both sheets (**E**) |
| Historic England list entry 1308826, Kittery Court, as on British Listed Buildings | britishlistedbuildings.co.uk | "Detached house on the edge of the estuary ... Stuccoed. Bitumenised slate roof with gabled and hipped ends ... Three storeys. Four bays ... wing to north ... at right angles to main range, lower two storeys and attic" (**V**) |
| Aerofilms EPW024180, EPW024210, EPW024212, EPW024214 (1928) and EAW007576 (1947) | britainfromabove.org.uk | The slope's gardens in strips above the houses south of the village (EPW024214, EPW024180: glasshouses or frames among them); the train shed's roof ending in a gable over the forecourt at the buffer end (EPW024180) (**E**, for 1928) |

The NLS tile store is not on the brief's list by name; it is where maps.nls.uk's own sheets are served from, the proxy
allowed it, and kingswear2 read the same tiles for the audit. Nothing from a map or photograph is in the repository:
they were read for positions and forms only, into the scratch folder.

## The seven flat-topped houses (D44)

Each footprint laid on both sheets in the game's frame (`tools/kingswear/sheet.py`, shifts as kingswear2's). All seven
stood about 1960 (**E**); two of today's outlines are larger than what that sheet hatches.

| No. | Where | c. 1904 | c. 1960 | Drawn now (`KINGSWEAR_HOUSES`, `src/render/layout67/plan.ts`) |
| --- | --- | --- | --- | --- |
| 3510 Kittery Court | (44, −50), by the river on Priory Street | Lettered, the main range and a wing | Hatched | Main range along the river, three storeys, hipped; the wing to the north at right angles, lower, gabled (**V** form, A heights) |
| 3531 | (−3, 20), above the Yacht Club | The west part (an L) | The whole L | A hipped main range along the slope and a lower hipped wing (A) |
| 3470 | (155, −109), Priory Street | A pair of houses | One outline | A pair under one hipped roof (A) |
| 3762 | (250, −124), Riversea | Two houses with a gap | Two houses with a gap | Two hipped houses, the larger with a gabled back wing; **the gap between them is left open**: today's outline joins them (E) |
| 3776 | (227, −3), above Beacon Road | The main range | The main range and its wing | A gabled main range and a narrow lower wing (A) |
| 3789 | (190, 18) | Part | The whole | A double pile: two gabled ranges with a valley, the east one 0.6 m forward (A) |
| 3738 | (341, 61), Higher Contour Road | A small house in the south-east part | **Only the south-east half** hatched | The south-east half, hipped (E); the north-west half of today's outline is left as open ground |

## The slope's gardens (K-6)

The 1904 sheet letters "Allotment Gardens" twice on the slope above the yard, at about (250–290, 115–130) and (300–365,
160): the sheet of about 1960 has houses on most of both, so they are not drawn. Inside the hairpin of Church Hill at
about (200–262, 40–100), and between Beacon Road and the road above the shore at about (205–332, −100 to −40), the
sheet of about 1960 shows open garden with only a few houses (those built since are already out: `KINGSWEAR_LATER`),
the 1904 sheet long plots, and the photographs of 1928 strips of beds and glasshouses (**E** for 1928). How many were
still worked in 1967 is not known; fewer, by the time's habit (**A**). They are painted as terraces along the contours
(`KINGSWEAR_GARDENS`, the green mask's alpha, `src/render/green/ground.ts`): beds in rows, dug soil, rough grass, fruit
bushes, the odd glasshouse and tarred shed roof, a wall or a hedge along each terrace's edge. Nothing stands.

## The station

From the river at 150 m (`q02_station_150m`), from mid-river (`k02_midriver_low`) and from the hill (`k05`), against
EPW024180 and EPW024212:

- **The train shed's buffer end was open.** In EPW024180 the shed's roof ends over the forecourt in a gable (**E**); the
  game drew the north end's boarded gable only, so the south end read as an open tunnel. A boarded gable is now drawn
  at the buffer end too, above the eaves only (the concourse stays open under it).
- The roof's tone: in the 1928 photographs the shed's sheeting reads light in the sun, where kingswear4 darkened it
  after the review's "two long dark ridges". Left as it is: the photographs are black and white and the sheeting's
  colour in 1967 is not known.
- The booking office's stacks (V) and the canopy's valance (A) were drawn by earlier rounds; the Royal Dart Hotel's
  clock tower reads from mid-river (`k02`). The pontoon keeps its pitched roof (D45).
