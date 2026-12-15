/**
 * Gull Britannia: (the lead, O-39) the garrison's foot patrols. The owner asked that Russian patrols be seen walking
 * the streets: until now the only soldiers on foot were each file's own guards and the garrison off duty at a rail.
 *
 * A patrol is two soldiers in file, rifles slung, who walk one street from end to end and back all day. Each beat is
 * named by a point on its street, not by the street's number in the road list, so that a change to the roads moves no
 * patrol that it does not touch; a beat whose street is no longer there is left out. The plan is fixed and on no
 * stream, the same on both presets (the walkers are solid: src/gull/game/townsfolk.ts), and the patrols come after
 * the town's own walkers in the people's plan, so that nobody else's place in it changes.
 *
 * They answer a gull by pointing it out or by saluting it (NATURES 'patrol'), turn about together and wait for each
 * other; like every walker they keep out of the tank's way and turn back short of a file's own ground.
 */
export interface PatrolBeat {
  name: string;
  /** A point on the street they walk (m east and north). */
  at: readonly [number, number];
  /** The way they set out along the street's own line, and the side of it they keep to. */
  dir: 1 | -1;
  side: 1 | -1;
}

export const PATROL_BEATS: readonly PatrolBeat[] = [
  // The South Embankment, past Dartmouth station: the first street a stranger sees.
  { name: 'South Embankment', at: [-286.5, 310.3], dir: 1, side: 1 },
  // Fairfax Place, between the Quay and Lower Street.
  { name: 'Fairfax Place', at: [-346.2, 327.2], dir: -1, side: 1 },
  // The North Embankment, at the river's rail.
  { name: 'North Embankment', at: [-280.4, 603.9], dir: 1, side: -1 },
  // Mayors Avenue, behind the Gardens.
  { name: 'Mayors Avenue', at: [-337.8, 556.2], dir: -1, side: 1 },
  // The path along Coronation Park.
  { name: 'Coronation Park', at: [-340.2, 792.1], dir: 1, side: 1 },
  // Kingswear: Fore Street, above the station.
  { name: 'Fore Street, Kingswear', at: [108.0, 87.4], dir: 1, side: -1 },
];

export const PATROL = {
  /** A patrol's pace (m/s): a measured walk, a little under the town's. */
  pace: 1.15,
  /** The second soldier walks this far behind the first (m): MATE_GAP_M in the game. */
  gap: 1.4,
  /** A beat's point must be within this of a street that people walk (m), and the street at least this long (m). */
  reach: 6,
  shortest: 40,
  /** The two soldiers' statures (of 1.68 m). */
  statures: [1.05, 1.0],
} as const;

/** A person's seed of this and over is someone armed (src/render/people.ts: the slung rifle is shown). */
export const ARMED_SEED = 1;
