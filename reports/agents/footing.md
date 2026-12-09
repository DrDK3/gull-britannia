# Agent footing: what the gull stands on and runs into

Branch `agent/footing`, from `origin/main` at 58b8a22. Work in progress; this note is kept current as the work goes.

## The owner's three faults (9 December)

1. On the edge of a roof the gull seems to float in mid-air.
2. The gull should be able to walk on the ground.
3. The gull flies through solid things, such as lamp posts.

## First findings (unit runs on the baked town, player inputs only)

- **Coming down to the ground in the default (steady) flight.** The steady wing cruises at 11.5 m/s, and a touchdown
  only counts as a landing at 11 m/s or less (`LAND_SPEED` in `gull.ts`). A player who simply looks down at the
  Embankment's quay and lets the gull come in never lands on the first touch: in eight trials (view 0.2 to 0.7 rad
  down, both flight styles) it skims, hops or tumbles first, and settles 2 to 6 s later. Only with {back} (the brake)
  held near the ground does it land at once.
- **A lamp post that the bake did sample is a 1 m by 0.5 m column 10.5 m high** (at e −284, n 225 on the South
  Embankment): a gull flying along the quay at 7 m hits it at 12.5 m/s and tumbles.
