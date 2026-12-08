# townsfolk: a June Saturday where the gull flies (fresh-eyes review R-2)

Branch `agent/townsfolk`, from `lead/surfaces` at 987e730. Work in progress: this note is kept current as I go.

## What changed (so far)

- `src/render/period/crowd.ts` (new, pure): the crowd planned in the busy places (`BUSY`): the Embankments' rail,
  the Boat Float's quays, Duke Street and the Quay, the Gardens' deckchairs, Bayard's Cove, the Lower Ferry, Kingswear's
  front and station. Scenes: leaning on the rail, couples, crabbing children with a bucket and a parent, a man fishing
  off the quay, twos and threes talking, window shoppers, mother and child, a man with a dog on a lead, a postman,
  the deckchair attendant, fishermen at their pots, children with a ball, people with a suitcase, and the garrison off
  duty in pairs with tea or an ice cream. `missionGround(id, mission)` and `FILE_GROUND`: the ground an operation
  clears.
- `src/render/period/crowdProps.ts` (new): their things in one merged mesh.
- `src/render/people.ts`: a garrison look (field shirt, side cap, breeches and boots); poses `lounge` (deckchair),
  `fish`, `hold`; children (a negative seed: a larger head for their height); skin, hair and trousers per person (no
  clones); a far form (about 100 triangles); `PeopleDraw` draws everyone in six instanced meshes, near and far.
- `src/render/population.ts`: walkers weighted to the busy places; queues longer, on the pontoons for the passenger
  ferries; everyone drawn by one `PeopleDraw`; `setCleared(areas)`; `peopleNow()`.
- Handoffs: `src/gull/app/game.ts` (one line in `startOperation`), `src/render/dressing/build.ts` (exposes `pieces`).
