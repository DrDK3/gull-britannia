import type { LandmarkSpec } from '../landmarks';

/**
 * Gull Britannia (oldtown): Dartmouth's old town as a Dartmothian would look for it in June 1967 (docs/1967/oldtown.md).
 * Pure data, no three.js: which of the data's footprints are which buildings, and what kind of building each is. Two
 * kinds of entry:
 *
 *  - **Built as themselves** (`OLDTOWN_MODELLED`): the generic house generator leaves the footprint out and
 *    ./oldtown.ts draws the building (the Seven Stars, the Cherub). Their looks here only match their footprints.
 *  - **Re-typed**: a look the generic generator draws on the footprint (walling, roof, windows, a gable along the long
 *    axis), so that a chapel is a chapel and a timber-framed merchant's house is not a rendered Victorian box.
 *
 * Window styles are the numbers of `WIN` in src/render/landmarks.ts (not imported: that module imports this one).
 */

const W = { none: 0, sash: 1, tall: 2, slateHung: 7, timberDark: 9, timberLight: 10 } as const;
const SLATE = 0x4a4743;

/** The Seven Stars, 8 Smith Street: the data's footprint (counter-clockwise from the south-east corner). */
export const SEVEN_STARS = {
  id: 'seven-stars',
  at: [-387.4, 321.2] as [number, number],
};

/** The Cherub, 13 Higher Street, at the corner of Hornhill Steps. */
export const CHERUB = {
  id: 'cherub',
  at: [-376.4, 264.5] as [number, number],
};

/** Landmark ids drawn by ./oldtown.ts, so the town's building loop leaves their footprints out. */
export const OLDTOWN_MODELLED: readonly string[] = [SEVEN_STARS.id, CHERUB.id];

/** The old town's entries for src/render/landmarks.ts LANDMARKS. */
export const OLDTOWN_LANDMARKS: LandmarkSpec[] = [
  {
    id: SEVEN_STARS.id,
    at: SEVEN_STARS.at,
    walls: 0xe9e1cc,
    roof: SLATE,
    win: W.none,
    source:
      'The Seven Stars, 8 Smith Street (late C16/early C17, two houses back to back, an inn since the mid-C18; Grade II, Historic England 1293160 as reproduced on British Listed Buildings): drawn by src/render/landmarks67/oldtown.ts (docs/1967/oldtown.md).',
  },
  {
    id: CHERUB.id,
    at: CHERUB.at,
    walls: 0xe8dfc6,
    roof: SLATE,
    win: W.none,
    source:
      'The Cherub, 13 Higher Street (probably second half of the C15, restored c. 1958; Grade II*, Historic England 1209644 as reproduced on British Listed Buildings): drawn by src/render/landmarks67/oldtown.ts (docs/1967/oldtown.md).',
  },
];

export { W as OLDTOWN_WIN, SLATE as OLDTOWN_SLATE };
