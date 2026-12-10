import type { LandmarkSpec } from '../landmarks';
import { churchDetails } from './churches'; // Gull Britannia: (churches)

/**
 * Gull Britannia (kingswear2): Kingswear's buildings re-typed for June 1967 (docs/1967/kingswear-audit.md §2). Pure
 * data: a look the town's generic generator draws on the data's footprint (walling, roof, windows, a gable on the long
 * axis), so that the chapel and the school are not drawn as houses. Window styles are the numbers of `WIN` in
 * src/render/landmarks.ts (that module imports this one, so they are not imported as values).
 */

const W = { none: 0, tall: 2 } as const;
const SLATE = 0x4a4743;

export const KINGSWEAR_LANDMARKS: LandmarkSpec[] = [
  {
    // The 25-inch sheet of about 1904 letters "Methodist Chapel (Wesleyan)" against this footprint on Brixham Road
    // (the building beside the lettering to the south was not there in 1904). It keeps the data's gabled heights.
    id: 'kingswear-chapel',
    stone: true, // handoff: (churches) no painted eaves board on the chapel
    at: [289, 198.4],
    walls: 0xd3cab3,
    roof: SLATE,
    // Gull Britannia: (churches) a chapel's front to Brixham Road: a round-headed door and window over it, a blank date
    // stone, round-headed windows down the sides, in freestone (A: the form of a village Wesleyan chapel; no photograph).
    win: W.none,
    shape: 'g',
    extras: (base, top, ring) => [
      {
        kind: 'kit',
        build: (kit) =>
          churchDetails(kit, ring, base, top, {
            stone: 0xd9d2c0,
            walls: 0xd3cab3,
            roof: SLATE,
            side: { w: 1.1, lights: 1, arch: 'round', sill: 1.4, maxH: 2.8 },
            front: { deg: 233, win: { w: 1.6, lights: 2, arch: 'round', sill: 1.2 }, door: { w: 1.3, lights: 1, arch: 'round' }, datestone: true },
            copings: true,
          }),
      },
    ],
    source:
      'Kingswear\'s Wesleyan Methodist chapel: "Methodist Chapel (Wesleyan)" on the OS 25-inch sheet of about 1904 (NLS tiles, read for its position, E). Colour-washed render under slate with tall windows, as a village chapel of the period (A: no photograph reached).',
  },
  {
    // "School" on the 1904 sheet beside this footprint, "Sch" on the c. 1960 sheet; today's data has it a flat-topped
    // block 13 m high.
    id: 'kingswear-school',
    at: [345.8, 210.1],
    walls: 0x8d867b,
    roof: SLATE,
    win: W.tall,
    shape: 'g',
    heights: { base: 29.9, eaves: 37.4, top: 42 },
    source:
      'Kingswear school: "School" on the OS 25-inch sheet of about 1904 and "Sch" on the six-inch of about 1960 (NLS tiles, read for its position, E). Grey limestone rubble under a steep slate roof with tall windows, as a Victorian village school (A: no photograph reached); heights E.',
  },
];
