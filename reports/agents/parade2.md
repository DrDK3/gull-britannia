# parade2: File 2's parade made an occasion (fresh-eyes review R-10)

Branch `agent/parade2`, from `lead/townsfolk2` at 47a7e31. Work in progress; this note is kept current as I go.

## Done so far

- Before pictures: steps in `tools/parade2/` (`mk.cjs` writes `a`–`d.json`; `run.sh <dist> <out>` serves on 4207 and shoots).
- `tests/gull/wingframe.test.ts`: the leader and all four of the Wing in the chase camera's 16:9 picture, flying
  level down the column (south and north) and in a 30° bank, on the real town with the camera's own boom.
  It passes on the base already (worst point 0.35 of the half-screen level, 0.36 banked): the boom's pull-back for
  the Wing (camera round) is enough once the Wing is on its slots. `WING_BOOM` in `chaseCam.ts` now names it.
