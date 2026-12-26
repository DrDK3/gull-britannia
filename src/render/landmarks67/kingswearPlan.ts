import type { LandmarkSpec } from '../landmarks';
import { BOATHOUSE_LANDMARK } from './boathouse'; // Gull Britannia: (waterside, O-41)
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
  BOATHOUSE_LANDMARK,
  {
    // The 25-inch sheet of about 1904 letters "Methodist Chapel (Wesleyan)" against this footprint, which stands between
    // Lower Contour Road and Wood Lane at their foot with its gable end to the junction (the building beside the
    // lettering to the south was not there in 1904).
    // Gull Britannia: (agent contour; owner, 15 Dec 2026: "The church on lower contour road is not historically
    // accurate") drawn as a chapel of its kind and date and no longer as a cream cottage: walls of the local grey
    // slatestone rubble with freestone dressings, as the parish church's (A), the eaves raised to a hall's (the data's
    // 3.3 m was a cottage's), a steep slate roof with copings, a pointed door to the junction under a pair of pointed
    // lights and a round window in the gable, pointed windows down the sides (A: no photograph of it reached).
    id: 'kingswear-chapel',
    stone: true,
    masonry: true, // Gull Britannia: (the lead, D169) the rubble this entry describes, stone by stone
    at: [289, 198.4],
    walls: 0x77726a,
    roof: SLATE,
    win: W.none,
    shape: 'g',
    heights: { base: 20.7, eaves: 25.2, top: 29.4 },
    extras: (base, top, ring) => [
      {
        kind: 'kit',
        build: (kit) =>
          churchDetails(kit, ring, base, top, {
            eaves: 25.2,
            stone: 0xcfc6b0,
            walls: 0x77726a,
            roof: SLATE,
            side: { w: 1.0, lights: 1, arch: 'pointed', sill: 1.5, maxH: 3.0, hood: true },
            bay: 3.6,
            front: { deg: 233, win: { w: 2.2, lights: 2, arch: 'pointed', sill: 1.9, hood: true }, door: { w: 1.2, lights: 1, arch: 'pointed' }, datestone: true, oculus: true },
            copings: true,
          }),
      },
    ],
    source:
      'Kingswear\'s Wesleyan Methodist chapel, at the foot of Lower Contour Road: "Methodist Chapel (Wesleyan)" on the OS 25-inch sheet of about 1904 (NLS tiles, read for its position, E); standing on the six-inch of about 1960 (E). Grey slatestone rubble with freestone dressings under slate, a gabled front with a porch and pointed windows, as a village Wesleyan chapel of the later nineteenth century (A: no photograph reached); its heights E.',
  },
  {
    // "School" on the 1904 sheet beside this footprint, "Sch" on the c. 1960 sheet; today's data has it a flat-topped
    // block 13 m high.
    id: 'kingswear-school',
    at: [345.8, 210.1],
    walls: 0x8d867b,
    roof: SLATE,
    // Gull Britannia (ground7, X-7: "a grey slab of roof and wall with no detail" from Lower Contour Road): the walls'
    // windows and dressings drawn as the chapel's are, a board school's of its date: tall square-headed windows of
    // three lights with a transom down the long sides, a great window of three lights and the door in the west gable to
    // the road's fork, freestone dressings, a date stone, copings (A: no photograph reached; the form is a type's).
    win: W.none,
    stone: true,
    masonry: true, // Gull Britannia: (bays) the limestone rubble this entry's source gives, as the chapel's: it was one grey sheet
    shape: 'g',
    heights: { base: 29.9, eaves: 37.4, top: 42 },
    extras: (base, top, ring) => [
      {
        kind: 'kit',
        build: (kit) =>
          churchDetails(kit, ring, base, top, {
            eaves: 37.4,
            stone: 0xcfc6b0,
            walls: 0x8d867b,
            roof: SLATE,
            side: { w: 1.9, lights: 3, arch: 'square', transom: true, sill: 1.6, maxH: 4.2, hood: true },
            bay: 4.4,
            front: { deg: 282, win: { w: 2.8, lights: 3, arch: 'tudor', transom: true, sill: 2.4, hood: true }, door: { w: 1.3, lights: 1, arch: 'tudor' }, datestone: true },
            copings: true,
          }),
      },
    ],
    source:
      'Kingswear school: "School" on the OS 25-inch sheet of about 1904 and "Sch" on the six-inch of about 1960 (NLS tiles, read for its position, E). Grey limestone rubble under a steep slate roof with tall windows, as a Victorian village school (A: no photograph reached); heights E.',
  },
];
