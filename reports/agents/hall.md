# hall: Kingswear Hall (O-92)

Branch `agent/hall`. Research and every estimate: `docs/1967/kingswear-hall.md`. Pictures: `docs/screenshots/hall/`.
Decisions D254 to D257. **It needs the lead's bake**: no baked grid is committed.

## What stood there, and which outline

Kingswear's parish hall is Kingswear Hall, Fore Street, of about 1925. In the game its plot was the last four houses of
the long row that faces the station: outline 3570 in the file, number 3494, west of its own bend. **About three chances in
four that this is the plot**: a venue list's map point falls in it, the outline changes depth at the bend, the ground
falls a storey through it, and the sheet of 1904 has small old houses there that are one block now. No sheet letters it
and no photograph was seen. The second likeliest is 3573, behind it on Higher Street.

Read (search extracts; the two history sites refused): the date, the upper hall for 200, the lower hall that was a men's
club with two billiard tables, the hard times of 1966. Estimated: everything about how it looks.

## What changed

- `src/render/landmarks67/kingswearHall.ts` (new): the hall as two blocks. A gabled hall under slate with four tall
  windows to Fore Street over a lower hall with its own door; and, on the narrow west end, a flat-roofed entrance block
  with the main door, a hood, the name and a notice board. The hall's round-headed west window shows over the flat. A
  level door on Higher Street opens into the main hall.
- `src/render/dart.ts`: the row is planned by the terrace rule as before; the hall's two blocks then take the place of its
  last four houses. The nine others, the Steam Packet's among them, keep their numbers, roofs and floors.
- `src/render/landmarks.ts`: `levelEaves` for a gable on a plan slightly out of square.
- `src/render/landmarks67/signs.ts`: `ppm`, so that a bill read close to is painted finely.
- `tests/fabric/facadeAudit.ts`: `// handoff: (hall)`, the same substitution where the audit makes its own list of jobs.
  It is the only handoff.

## What is solid

Walls, both roofs, the parapet, the two ventilators, the stack, the hood over the main door (2.85 m up, 0.8 m out) and
three doorsteps 0.4 m deep. All else is drawing only. No posts.

## What the bake should change

Only cells of Kingswear's fine grid between e 60 and 84 and n 63 and 83 (`bake:diff`'s squares from (60, 60) to
(80, 80)). Most go **down**: the ridge from 23.9 m to 21.1, the west tip from about 23 to 16.1 (16.7 on the parapet).
Up to 1 m beyond the front, the hood. Until the bake a gull meets the old, taller roofs there. No list of
`collision.json` should move. Nothing of a file's stands on the plot; the nearest are File 6's point at the station,
(70.9, 96.8), and St Thomas's lookout, (65, 53, 25), whose view over the hall only opens.

## Every new line of text

KINGSWEAR HALL (over the door). LOWER HALL (over its door). On the board:

1. KINGSWEAR HALL / FROM THE COMMITTEE / The Hall has £4 11s 2d / and a roof. / It cannot keep both. / JUMBLE SALE,
   SAT. 2.30 / Please do not donate back / what you bought in May.
2. ОБЪЯВЛЕНИЕ / NOTICE / LOWER HALL: BILLIARDS / Table 1 is a map table. / Table 2 is for billiards, / on Form 9, in
   triplicate. / The pink ball is under review. / KOMMANDATURA
3. WHIST DRIVE / TUESDAYS, 7.30 / The whist drive will be held. / It was held in 1940. / First prize, a tin of salmon. /
   Second prize, a look at it. / Tea 3d. Bring a cup.

## Verification

- `npm run typecheck`, `npm run lint`, `npm run build`: exit 0, also after merging `main` (3dc86d0).
- `tests/gull/kingswearHall.test.ts` (new): 7 of 7. `facadeAudit` 14, `terrace` 14, `kingswear` 8, `kingswear2` 10,
  `kingswear3` 12, `kingswear4` 6, `kingswear5` 7, `kingswear7` 7, `listed` 12, `landmarks67` 6, `steamPacket` 4,
  `sunken` 2, `monuments` 8, `churches` 7, dressing `texts` 11, `text` 6: all pass, each alone. No limit was changed.
- Triangles: 204 solid and 1,210 drawing only, beside its walls and roofs; four houses fewer.
- CI on the branch before the merge: all five parts of the unit tests passed, and the `budget` suite 35 of 35 on both
  presets (Smooth: the Lower Ferry 4.11 M of 4.15 M; Balanced: File 1's opening 11.45 M of 11.65 M). It was not run here.
- Seen on Balanced: from Fore Street on foot, from over the station's canopy, from the air, from Higher Street's side and
  the church, and the bills close to. On Smooth: the first three.
- There is no Smooth picture from **before**: the shared browser was not free for it in seventy minutes, and the build had
  moved on. From the platform itself the canopy and the wall under Fore Street hide the hall, before and after.

## What is left

- The look is a guess until somebody who knows the hall says otherwise.
- The nine houses left keep the data's height (eaves 20.85 m), which looks high beside the hall.
- An older bill across Higher Street, `jumble`, still says Church Hall. It was there before, and it may be another hall.

## For the owner

- **D254.** Is the hall the building at the west end of the row on Fore Street, facing the station, next to the
  church? (`docs/screenshots/hall/after_balanced_front.jpg`.) Built there; the other candidate is behind it on Higher Street.
- **D255.** What does its front look like: how many windows, what shape, and is it rendered, stone or brick? Built as
  cream roughcast with four tall windows and a slate gable. One photograph would settle it.
- **D256.** Is the main door on Fore Street or on Higher Street? Built: the main one on Fore Street in the narrow west end, and a
  level one on Higher Street.
- **D257.** Is the rest of that row really four storeys tall? The map data says so, and it towers over the hall. Left as it is.
