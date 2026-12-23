import type { Extra, LandmarkSpec } from '../landmarks';
import { axisDeg, churchDetails, westTower, type ChurchOpts, arcadedTurret } from './churches';

/**
 * Gull Britannia (churches): the churches and chapels that the town drew by rule (a grey box with office windows and
 * a stock tower) as themselves, June 1967 (docs/1967/churches.md, which gives each one's sources and says what is
 * evidence and what is assumed). St Saviour's, St Petrox and St Thomas's keep their entries in src/render/landmarks.ts
 * and take their details from ./churches.ts there; the College's chapel lies inside the College's outline and is not
 * drawn apart from it.
 *
 * Window styles are the numbers of `WIN` in src/render/landmarks.ts (that module imports this one): every church here
 * has none from the wall's shader, its windows being drawn in stone by ./churches.ts.
 */

const NONE = 0;
const SLATE = 0x4a4743;
type P = [number, number];

/** St Clement's tower: at the west end, on the footprint's middle line, 3.4 m in (E), 21 m (E). */
function westEnd(ring: readonly P[], inset: number): P {
  const t = (axisDeg(ring) * Math.PI) / 180;
  const along = ring.map(([e, n]) => e * Math.sin(t) + n * Math.cos(t));
  const across = ring.map(([e, n]) => e * Math.cos(t) - n * Math.sin(t));
  const westIsLo = Math.sin(t) > 0;
  const a = westIsLo ? Math.min(...along) + inset : Math.max(...along) - inset;
  // The middle of the west end itself (the vertices within 2 m of it), not of the whole footprint.
  const near = across.filter((_, i) => Math.abs(along[i]! - (a - (westIsLo ? inset : -inset))) < 2);
  const c = (Math.min(...near) + Math.max(...near)) / 2;
  return [a * Math.sin(t) + c * Math.cos(t), a * Math.cos(t) - c * Math.sin(t)];
}

export const CLEMENT_TOWER = { w: 5.6, height: 21 } as const;

const CLEMENT: ChurchOpts = {
  masonry: true, // Gull Britannia: (the lead, D169) "local stone rubble" (its list entry)
  eaves: 110.2,
  stone: 0xa39a87,
  walls: 0x6f6a62,
  roof: SLATE,
  side: { w: 1.9, lights: 3, arch: 'pointed', tracery: 'perp', hood: true, sill: 1.5 },
  east: { w: 2.6, lights: 3, arch: 'drop', tracery: 'perp', hood: true, sill: 1.8 },
  buttress: true,
  copings: true,
  crosses: true,
  crest: true,
  porches: [{ at: [-1234.77, 473.87], w: 3.4, d: 3.2, h: 3.3, roof: 'gable' }],
  yard: { count: 64, reach: 17 },
  path: { at: [-1234.0, 470.6], deg: 166, len: 14 },
};

const JOHN: ChurchOpts = {
  masonry: true, // Gull Britannia: (the lead, D169) "local limestone rubble"
  stone: 0xc9bea2,
  walls: 0x8c867c,
  roof: SLATE,
  side: { w: 0.85, lights: 1, arch: 'lancet', hood: true, sill: 2.0 },
  front: { deg: 81, win: { w: 2.3, lights: 2, arch: 'lancet', tracery: 'roundel', hood: true, sill: 2.4 }, oculus: true },
  buttress: true,
  copings: true,
  crosses: true,
};

const BARNABAS: ChurchOpts = {
  masonry: true, // Gull Britannia: (the lead, D169) "limestone rubble"
  stone: 0xc8bea6,
  walls: 0x8f897d,
  roof: SLATE,
  side: { w: 1.6, lights: 2, arch: 'pointed', tracery: 'y', hood: true, sill: 1.8 },
  west: { w: 2.6, lights: 3, arch: 'pointed', tracery: 'intersecting', hood: true, sill: 2.2 },
  east: { w: 0.85, lights: 1, arch: 'lancet', hood: true, sill: 2.0 },
  copings: true,
  crosses: true,
  skip: [{ at: [-357.47, 40.79], r: 1.9 }, { at: [-363.09, 51.63], r: 1.9 }],
};

const FLAVEL: ChurchOpts = {
  masonry: true, // Gull Britannia: (the lead, D169) "snecked limestone": squared rubble, drawn as the others' (E)
  stone: 0xd2c49f,
  walls: 0x9d9584,
  roof: SLATE,
  side: { w: 1.5, lights: 2, arch: 'pointed', tracery: 'y', hood: true, sill: 1.6 },
  front: { deg: 73, win: { w: 3.4, lights: 4, arch: 'pointed', tracery: 'intersecting', hood: true, sill: 1.6 }, oculus: true, finials: true },
  doors: [{ at: [-373.62, 451.84], w: 1.2, h: 2.5 }, { at: [-375.66, 458.32], w: 1.5, h: 2.8 }],
  buttress: true,
  copings: true,
  crosses: true,
  crest: true,
};

const FOSS: ChurchOpts = {
  stone: 0xd8d0bc,
  walls: 0xd9d1bd,
  roof: SLATE,
  side: { w: 1.1, lights: 1, arch: 'round', sill: 1.4, maxH: 2.8 },
  front: { deg: 250, win: { w: 1.6, lights: 2, arch: 'round', sill: 1.2 }, door: { w: 1.3, lights: 1, arch: 'round' }, datestone: true },
  copings: true,
};

export const CHURCH_LANDMARKS: LandmarkSpec[] = [
  {
    id: 'st-clements-townstal',
    stone: true,
    masonry: true, // Gull Britannia: (the lead, D169)
    at: [-1227.5, 480.8],
    walls: CLEMENT.walls,
    roof: SLATE,
    win: NONE,
    shape: 'g',
    roofDrop: 0,
    // The data's walls are 4.9 m (b 105, t 109.9): the nave and aisle low under slate, the tower the seamark (E).
    heights: { base: 105, eaves: 110.2, top: 116 },
    extras: (base, top, ring) => {
      const at = westEnd(ring, 3.4);
      const brg = axisDeg(ring);
      return [
        { kind: 'kit', build: (kit) => churchDetails(kit, ring, base, top, { ...CLEMENT, skip: [{ at, r: 4.3 }] }) },
        { kind: 'kit', build: (kit) => westTower(kit, { at, w: CLEMENT_TOWER.w, brg, base, top: base + CLEMENT_TOWER.height, walls: CLEMENT.walls, stone: CLEMENT.stone, west: (brg + 180) % 360, flag: true, masonry: true, what: "St Clement's tower" }) },
      ];
    },
    source:
      "St Clement's, Townstal, the mother church of Dartmouth (Grade I, Historic England list entry 1208447, British Listed Buildings' text): early C14 with a C15 or early C16 tower, restored 1881-5; local stone rubble with red sandstone, freestone and granite dressings; a tall west tower of two stages with diagonal buttresses rising above the embattled parapet to crocketed finials and a semi-octagonal stair turret on the south; a north aisle of three buttressed bays with Perpendicular windows; a gabled south porch; slate roofs with pierced crested ridge tiles; listed chest tombs and headstones in the churchyard (1297078, 1097630). The tower's height (21 m) and size, the window sizes and where the headstones stand E.",
  },
  {
    id: 'st-john-baptist',
    stone: true,
    masonry: true, // Gull Britannia: (the lead, D169)
    at: [-369.3, 113.0],
    walls: JOHN.walls,
    roof: SLATE,
    win: NONE,
    shape: 'g',
    extras: (base, top, ring) => [{ kind: 'kit', build: (kit) => churchDetails(kit, ring, base, top, JOHN) }],
    source:
      'St John the Baptist (Roman Catholic), Newcomen Road (Grade II, list entry 1209842): nave 1868-9 and chancel 1873-6 by J. A. Hansom; local limestone rubble with Bath stone dressings, a slate roof; a tall gable to the street on a chamfered plinth with paired trefoil-headed lancets, a roundel over them, taller lancets above. No tower or bellcote is described. Which end is the street front (the east, on the road) is read from the data (E); the sizes E.',
  },
  {
    id: 'st-barnabas',
    stone: true,
    masonry: true, // Gull Britannia: (the lead, D169)
    at: [-362.3, 45.4],
    walls: BARNABAS.walls,
    roof: SLATE,
    win: NONE,
    shape: 'g',
    extras: (base, top, ring) => {
      const brg = axisDeg(ring);
      return [
        { kind: 'kit', build: (kit) => churchDetails(kit, ring, base, top, BARNABAS) },
        ...([[-357.47, 40.79], [-363.09, 51.63]] as P[]).map((at): Extra => ({ kind: 'kit', build: (kit) => arcadedTurret(kit, at, 2.6, brg, base, base + 8.2, base + 10.8, top, BARNABAS.walls, BARNABAS.stone, true) })),
      ];
    },
    source:
      "St Barnabas, Newcomen Road (Grade II, list entry 1297098): a chapel of ease to St Petrox of 1831 by Joseph Lidstone, its east end of 1884 by G. H. Birch; limestone rubble with freestone dressings; square twin turrets with open arcades under spires at the east front, a polygonal apse with a lancet in each facet; tall two-light aisle windows; a three-light west window under a castellated gable of 1831; slate roof. Whether it was still in use in June 1967 is not known (A: drawn as a church). The turrets' size and height E.",
  },
  {
    id: 'flavel-chapel',
    stone: true,
    masonry: true, // Gull Britannia: (the lead, D169)
    at: [-382.9, 453.9],
    walls: FLAVEL.walls,
    roof: SLATE,
    win: NONE,
    shape: 'g',
    heights: { base: 2.1, eaves: 7.6, top: 13.6 },
    extras: (base, top, ring) => [{ kind: 'kit', build: (kit) => churchDetails(kit, ring, base, top, { ...FLAVEL, eaves: 7.6 }) }],
    source:
      'The Flavel Memorial (Congregational) Chapel, Flavel Place (Grade II, list entry 1297107): dated 1895; snecked limestone with Bath stone dressings, Decorated Gothic; the east front with two gabled porches, a big four-light window between, a quatrefoil oculus under the apex, obelisk finials over shaped kneelers, coping and an apex cross; buttressed side walls of six bays with two-light windows; slate roof with pierced crested ridge tiles. The heights (the data has 8.6 m to the top) and sizes E.',
  },
  {
    id: 'foss-street-chapel',
    stone: true,
    at: [-447.5, 469.5],
    walls: FOSS.walls,
    roof: SLATE,
    win: NONE,
    shape: 'g',
    extras: (base, top, ring) => [{ kind: 'kit', build: (kit) => churchDetails(kit, ring, base, top, FOSS) }],
    source:
      "Foss Street Chapel (the data's name): a dissenters' meeting house stood in Foss Street from the 1670s (the Flavel chapel's list entry, 1297107); what this building was in 1967 is not known. Drawn as a plain nonconformist chapel of the town: rendered, a gabled front to the street with a round-headed door and window and a blank date stone, round-headed side windows (A).",
  },
];
