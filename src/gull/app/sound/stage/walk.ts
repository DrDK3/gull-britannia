/** (earshot) A walk past the places' own sounds, written out by tools/foley/placesWalk.ts for the bench (bench.ts placeWalk). Plain data. */
import type { Bed } from '../../../game/soundscape';
import type { V3 } from '../../../game/world';
import type { Room } from '../fx/hall';

export interface PlaceWalk {
  secs: number;
  /** The file's second it begins at. */
  from: number;
  /** The highest thing in each `cell` (m) of the ground it goes over, west to east and south to north. */
  top: { e0: number; n0: number; w: number; h: number; cell?: number; v: number[] };
  frames: { t: number; me: V3; yaw: number; room: Room; air: number; beds: Bed[] }[];
  shots: { t: number; id: string; name: string; at: V3; gain: number; rate: number; teller: boolean }[];
  places: { t: number; name: string }[];
  log: { t: number; id: string; d: number }[];
}
