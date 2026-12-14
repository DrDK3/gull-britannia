/**
 * The play area (local metres): where a gull may fly before the wind turns it back (Gull.boundsStep).
 *
 * The first box is Dartmouth, the harbour and Kingswear, down to the harbour's mouth (File 6's boom and the castle).
 * `also` reaches out of it: the Range, the water outside the two castles where the cruiser lies at anchor (the owner,
 * 14 December 2026: "extend the flight area to allow access to and fly over of the ship"; src/gull/game/cruiser.ts),
 * with the cliffs either side of it and Kingswear Castle on its rocks. A box that reaches out must have a collision
 * grid under it (CAPTURE_AREAS, src/gull/app/game.ts), or the gull flies through what is drawn there.
 */
import type { PlayBox } from './world';

export const RANGE_BOX: PlayBox = { eMin: 420, eMax: 1420, nMin: -1500, nMax: -560 };

export const PLAY_BOUNDS: PlayBox & { also: readonly PlayBox[] } = { eMin: -1150, eMax: 640, nMin: -820, nMax: 1350, also: [RANGE_BOX] };
