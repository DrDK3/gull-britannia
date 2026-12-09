# Agent kingswear: Kingswear's railway, station and village as in June 1967

Branch `agent/kingswear`, from `origin/main` (b04725f). The research is in `docs/1967/kingswear.md` (track plan as a
numbered list, station parts, village buildings, each marked V/A/E) with `docs/1967/kingswear-plan.svg`.
Work in progress: this note is kept current with each commit.

## What changed so far

- **Track and structures** (`src/render/railway.ts`):
  - the train shed is 31 m from the buffers (Wikipedia: "about 100 feet"; it was 46 m), the canopy from 31 m to 100 m;
  - a bridge over Waterhead Creek (`WATERHEAD_BRIDGE`, the GWR's double-track steel bridge of 1928): abutments, a
    pier, a steel deck and plate girders; the track over it lies on the deck (formation 3.95 m) instead of sagging into
    the creek with the ground (`trackGround`), and the trains run over it;
  - rails browner and less mirror-bright; the platform tarred and darker.
- **Kingswear's railway furniture** (`src/render/landmarks67/kingswearYard.ts`, called from `kingswear.ts`):
  - the signal box moved to where the 1904 25-inch sheet writes "S.B." (216.8, 257), between the running lines north of
    the platform, glazed all round, nameboards both sides; solid;
  - the 1895 footbridge from the foot of Fore Street over the yard to the shore: lattice span, deck 9.6 m, two
    trestles in the gaps between the tracks, a stair down to the shore; solid (a perch);
  - lower-quadrant semaphores: the home bracket (three arms) and two starters; four ground discs; drawing only;
  - seven platform lamps, five seats, two barrows, a water crane: drawing only.
- **The village**:
  - St Thomas of Canterbury as itself (a landmark entry in `src/render/landmarks.ts`): the low nave under slate and the
    short slate-rubble west tower, embattled, where the 1904 sheet hatches it;
  - plain painted boards on the Ship Inn (Higher Street) and the Steam Packet Inn (Fore Street);
  - six flat-topped terraces and blocks (Fore Street, Lower Contour Road) under pitched roofs, by their data
    (`KINGSWEAR_ROOFS` and `roof1967` in `src/render/layout67/plan.ts`, applied in `src/gull/view/era1967.ts`). Their
    tops are kept; their numbers (fronts) are unchanged.
- **The survey's goods-yard station** moved from the turntable's girders (235, 249) to the roof of a stored van on
  carriage siding 1 (232.4, 267.6) (`src/gull/game/survey.ts`, position only).

## Bake: expected changed squares (not baked here)

To be listed at the end.

## Thin posts added (for agent footing's plan of posts)

To be listed at the end (`POSTS` in `src/render/landmarks67/kingswearYard.ts`).
