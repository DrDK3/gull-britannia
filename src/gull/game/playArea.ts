/**
 * The play area (local metres): where a gull may fly before the wind turns it back (Gull.boundsStep).
 *
 * The first box is Dartmouth, the harbour and Kingswear, down to the harbour's mouth (File 6's boom and the castle).
 * `also` reaches out of it: the Range, the water outside the two castles where the cruiser lies at anchor (the owner,
 * 14 December 2026: "extend the flight area to allow access to and fly over of the ship"; src/gull/game/cruiser.ts),
 * with the cliffs either side of it and Kingswear Castle on its rocks. A box that reaches out must have a collision
 * grid under it (CAPTURE_AREAS, src/gull/app/game.ts), or the gull flies through what is drawn there.
 *
 * Two more reach up and out (the owner, 14 December 2026: "extend the flight area to the top of the hill in Dartmouth
 * and over toward old mill creek (I want flight enable across this area, as a future update will include new levels
 * incorporating Dittisham)"): the hill west of the town, with Townstal on its top and the head of Old Mill Creek under
 * its north side; and the creek from its mouth, with the river north of the Higher Ferry as far as Noss. Each overlaps
 * its neighbours by 250 m, more than the edge's fading wind reaches (WIND_EDGE, free.ts: 220 m), so a gull crossing
 * from one to the next meets no edge. The first box is still the one the street's plans read (the traffic's roads,
 * src/render/population.ts): nothing of the town is re-dealt by a box in `also`.
 */
import type { PlayBox } from './world';

export const RANGE_BOX: PlayBox = { eMin: 420, eMax: 1420, nMin: -1500, nMax: -560 };

/** The hill west of the town: Townstal and its church on the top, the fields beyond, the head of Old Mill Creek. */
export const HILL_BOX: PlayBox = { eMin: -2200, eMax: -900, nMin: -800, nMax: 1350 };

/** Old Mill Creek from the mill at its head to its mouth, and the river north of the Higher Ferry to Noss. */
export const CREEK_BOX: PlayBox = { eMin: -2200, eMax: 640, nMin: 1100, nMax: 2500 };

export const PLAY_BOUNDS: PlayBox & { also: readonly PlayBox[] } = { eMin: -1150, eMax: 640, nMin: -820, nMax: 1350, also: [RANGE_BOX, HILL_BOX, CREEK_BOX] };
