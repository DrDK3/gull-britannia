/**
 * The gazetteer: what the place under the gull was called in June 1967.
 *
 * The town is the real one, so its names are the real ones, as a resident would have said them that summer: the Boat
 * Float, the Butterwalk, Bayard's Cove, Sandquay. Nothing built later is named (no marina at Kingswear, where the
 * railway's wharf and sidings still were), and nothing is named after a firm or a person.
 *
 * A place is a point, or a line of points for a street or a reach of the shore, and the distance its name holds from
 * it. Where several hold, the most particular wins (the smallest reach); where none does, the gull is over one of the
 * two towns, the river, or the sea. Positions are metres east and north of the Royal Dart Yacht Club, read off the
 * town's own data (public/geo).
 */

export type Shore = 'dartmouth' | 'kingswear' | 'river' | 'sea' | 'country';

export interface Place {
  id: string;
  /** The name, as it is written on the HUD. */
  name: string;
  /** Which town it belongs to, if either: the HUD adds the town's name. */
  shore: Shore;
  /** A point, or the points of a line (e, n in metres). */
  at: readonly (readonly [number, number])[];
  /** How far from the point or the line the name holds (m). */
  r: number;
}

const P = (id: string, name: string, shore: Shore, r: number, ...at: [number, number][]): Place => ({ id, name, shore, at, r });

export const PLACES: readonly Place[] = [
  // Dartmouth: the waterfront, south to north.
  P('bayards-fort', "Bayard's Cove Fort", 'dartmouth', 24, [-296, 8]),
  P('bayards-cove', "Bayard's Cove", 'dartmouth', 36, [-318, 62]),
  P('lower-ferry-dartmouth', 'The Lower Ferry slip', 'dartmouth', 20, [-296, 104]),
  P('south-embankment', 'The South Embankment', 'dartmouth', 20, [-278, 132], [-278, 345]),
  P('dartmouth-station', 'Dartmouth Station', 'dartmouth', 15, [-277, 372]),
  P('boat-float', 'The Boat Float', 'dartmouth', 34, [-317, 394]),
  P('the-quay', 'The Quay', 'dartmouth', 20, [-372, 392]),
  P('royal-avenue-gardens', 'Royal Avenue Gardens', 'dartmouth', 46, [-312, 482]),
  P('north-embankment', 'The North Embankment', 'dartmouth', 18, [-262, 440], [-252, 600], [-244, 720], [-243, 900]),
  P('mayors-avenue', "Mayor's Avenue", 'dartmouth', 38, [-385, 552]),
  // The bus depot's ground off Mayor's Avenue, a bus park until 1995 (docs/1967/layout.md).
  P('bus-park', 'The bus park', 'dartmouth', 20, [-382, 558]),
  P('coronation-park', 'Coronation Park', 'dartmouth', 80, [-325, 835]),
  P('higher-ferry-dartmouth', 'The Higher Ferry slip', 'dartmouth', 30, [-232, 975]),
  P('sandquay', 'Sandquay', 'dartmouth', 75, [-300, 1040], [-340, 1300]),
  // Dartmouth: the old town.
  P('st-saviours', "St Saviour's Church", 'dartmouth', 24, [-397, 346]),
  P('butterwalk', 'The Butterwalk', 'dartmouth', 16, [-383, 423]),
  P('market', 'The Pannier Market', 'dartmouth', 26, [-476, 404]),
  P('guildhall', 'The Guildhall', 'dartmouth', 18, [-645, 313]),
  // Set up in 1963 for the tercentenary of Newcomen's birth, and so named (src/render/landmarks67/names.ts).
  P('newcomen-engine', 'The Newcomen Memorial Engine', 'dartmouth', 13, [-361, 471]),
  P('bandstand', 'The Bandstand', 'dartmouth', 11, [-306, 452]),
  // At Zion Place, demolished in 1987 (docs/1967/layout.md).
  P('cinema', 'The Cinema', 'dartmouth', 13, [-443, 522]),
  P('foss-street', 'Foss Street', 'dartmouth', 10, [-446, 428], [-446, 500]),
  P('higher-street', 'Higher Street', 'dartmouth', 20, [-376, 268]),
  // The town's two oldest inns, drawn as themselves (docs/1967/oldtown.md). The Seven Stars runs back from Smith
  // Street to Church Close; the Cherub stands at the corner of Higher Street and Hornhill Steps.
  P('seven-stars', 'The Seven Stars', 'dartmouth', 10, [-387, 315], [-387, 328]),
  P('cherub', 'The Cherub', 'dartmouth', 10, [-376, 265]),
  P('newcomen-road', 'Newcomen Road', 'dartmouth', 12, [-352, 122], [-350, 236]),
  P('above-town', 'Above Town', 'dartmouth', 28, [-420, 110], [-430, 250]),
  P('victoria-road', 'Victoria Road', 'dartmouth', 22, [-520, 336], [-700, 310]),
  P('southtown', 'Southtown', 'dartmouth', 45, [-335, -20], [-300, -110], [-225, -260], [-95, -400]),
  P('warfleet', 'Warfleet Creek', 'dartmouth', 70, [20, -505]),
  P('gallants-bower', 'Gallants Bower', 'dartmouth', 110, [198, -614]),
  // (finder, Y-1) The battery of 1861 under the castle, File 8's place: named on the plate as the gull comes near it.
  P('old-battery', 'The Old Battery', 'dartmouth', 16, [551.4, -692]),
  P('dartmouth-castle', 'Dartmouth Castle', 'dartmouth', 70, [535, -670]),
  P('college', 'Britannia Royal Naval College', 'dartmouth', 120, [-800, 1000], [-570, 1060]),
  P('townstal', 'Townstal', 'dartmouth', 420, [-1500, 250]),
  P('old-mill-creek', 'Old Mill Creek', 'river', 90, [-520, 1440], [-760, 1420]),
  // Kingswear.
  P('rdyc', 'The Royal Dart Yacht Club', 'kingswear', 26, [0, -6]),
  P('lower-ferry-kingswear', 'The Lower Ferry slip', 'kingswear', 15, [8, 34]),
  P('royal-dart', 'The Royal Dart Hotel', 'kingswear', 14, [13, 57]),
  P('ferry-pontoon', 'The station pontoon', 'kingswear', 18, [-18, 79]),
  P('kingswear-station', 'Kingswear Station', 'kingswear', 26, [40, 76], [190, 160]),
  // The sidings and turntable east of the running line, at work again under the garrison (docs/1967/kingswear-yard.md).
  P('goods-yard', 'The goods yard', 'kingswear', 32, [205, 215], [240, 255], [275, 300]),
  P('railway-wharf', 'The railway wharf', 'kingswear', 95, [110, 275]),
  P('waterhead', 'Waterhead Creek', 'kingswear', 105, [370, 392]),
  P('hoodown', 'Hoodown', 'kingswear', 90, [215, 520]),
  P('higher-ferry-kingswear', 'The Higher Ferry slip', 'kingswear', 30, [-4, 1290]),
  P('noss', 'Noss', 'kingswear', 170, [-215, 2040]),
  P('kingswear-castle', 'Kingswear Castle', 'kingswear', 70, [960, -661]),
  P('mill-bay', 'Mill Bay Cove', 'kingswear', 110, [1216, -534]),
  P('daymark', 'The Daymark', 'kingswear', 110, [2192, -643]),
  // The river and the sea.
  P('harbour-mouth', 'The harbour mouth', 'river', 130, [660, -700], [860, -680]),
  P('mew-stone', 'The Mew Stone', 'sea', 170, [2810, -1597]),
  // (File 9) The open water south of the Range, where the file's periscope is found (BAY_BOX, src/gull/game/m9.ts): the
  // plate said "The Range" a kilometre south of it. It is outside the play area in every other file.
  P('start-bay', 'Start Bay', 'sea', 400, [1030, -1960], [1030, -2320]),
  P('dittisham', 'Dittisham', 'country', 320, [-1600, 3880]),
  P('greenway', 'Greenway', 'country', 240, [-1050, 3770]),
];

/** The river's middle, from the sea to Dittisham: what lies west of it is Dartmouth's side, east of it Kingswear's. */
const RIVER: readonly (readonly [number, number])[] = [
  [760, -900],
  [760, -690],
  [450, -380],
  [150, -180],
  [-130, 60],
  [-120, 300],
  [-60, 620],
  [-110, 900],
  [-150, 1200],
  [-290, 1500],
  [-380, 1800],
  [-430, 2150],
  [-700, 2900],
  [-1300, 3700],
];

const TOWN = { dartmouth: [-420, 420], kingswear: [220, 60] } as const;
/** How far from a town's middle the land is still called by its name (m). */
const TOWN_REACH = { dartmouth: 1500, kingswear: 1000 } as const;

/** Distance from a point to a line of points (m), and how far along its length the nearest point is. */
function toLine(e: number, n: number, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  if (line.length === 1) return Math.hypot(e - line[0]![0], n - line[0]![1]);
  for (let i = 0; i + 1 < line.length; i++) {
    const [ae, an] = line[i]!;
    const [be, bn] = line[i + 1]!;
    const de = be - ae;
    const dn = bn - an;
    const l2 = de * de + dn * dn;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / l2)) : 0;
    best = Math.min(best, Math.hypot(e - (ae + de * t), n - (an + dn * t)));
  }
  return best;
}

/** How far a point is from a place (m): nought or less means inside its reach. */
export function outside(p: Place, e: number, n: number): number {
  return toLine(e, n, p.at) - p.r;
}

/** Which side of the river a point is on: positive to the west (Dartmouth's side). */
function westOfRiver(e: number, n: number): boolean {
  let best = Infinity;
  let west = true;
  for (let i = 0; i + 1 < RIVER.length; i++) {
    const [ae, an] = RIVER[i]!;
    const [be, bn] = RIVER[i + 1]!;
    const de = be - ae;
    const dn = bn - an;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn)));
    const d = Math.hypot(e - (ae + de * t), n - (an + dn * t));
    if (d < best) {
      best = d;
      // The line runs up-river (northwards), so the west bank is on its left.
      west = de * (n - an) - dn * (e - ae) > 0;
    }
  }
  return west;
}

/** Past the castles, and along the open coast, the water is the sea. */
function isSea(e: number, n: number): boolean {
  return n < -720 || e > 1050;
}

/** The part of the map a point is in when no place names it: a town, the river, the sea, or the country round about. */
export function shoreAt(e: number, n: number, water: boolean): Shore {
  if (water) return isSea(e, n) ? 'sea' : 'river';
  const side = westOfRiver(e, n) ? 'dartmouth' : 'kingswear';
  const [te, tn] = TOWN[side];
  return Math.hypot(e - te, n - tn) <= TOWN_REACH[side] ? side : 'country';
}

export const SHORE_NAME: Record<Shore, string> = {
  dartmouth: 'Dartmouth',
  kingswear: 'Kingswear',
  river: 'The River Dart',
  sea: 'The Range',
  country: 'Devon',
};

/**
 * The most particular place a point is in, if any. `keep` is the place the gull was in last: it holds on for `slack`
 * metres past its edge, so a gull flying along a boundary is not told two names in turn.
 */
export function placeAt(e: number, n: number, keep?: Place, slack = 10): Place | undefined {
  let best: Place | undefined;
  let bestOut = 0;
  for (const p of PLACES) {
    const out = outside(p, e, n) - (p === keep ? slack : 0);
    if (out > 0) continue;
    if (!best || p.r < best.r || (p.r === best.r && out < bestOut)) {
      best = p;
      bestOut = out;
    }
  }
  return best;
}

/** What the HUD says: the place and its town ("Bayard's Cove", "Dartmouth"), or the town, river or sea alone. */
export interface Whereabouts {
  /** The place's id, or the shore's when no place names the spot. */
  id: string;
  name: string;
  /** The town a named place is in, when it is in one. */
  town?: string;
  /** Seconds since the name last changed. */
  since: number;
}

/** A name must hold this long before the HUD changes to it (s): a gull crossing a corner of a place is not told. */
const SETTLE = 0.6;

/** Follows the gull and names where it is, steadily: a new name only once it has held for a moment. */
export class PlaceWatch {
  private place?: Place;
  private shore: Shore = 'river';
  private shown?: Whereabouts;
  private pendingId = '';
  private pendingFor = 0;

  step(e: number, n: number, water: boolean, dt: number): Whereabouts {
    const place = placeAt(e, n, this.place);
    const shore = place ? place.shore : shoreAt(e, n, water);
    const id = place ? place.id : shore;
    if (this.shown && id === this.shown.id) {
      this.pendingId = '';
      this.pendingFor = 0;
      this.shown.since += dt;
      return this.shown;
    }
    if (id !== this.pendingId) {
      this.pendingId = id;
      this.pendingFor = 0;
    }
    this.pendingFor += dt;
    if (this.shown && this.pendingFor < SETTLE) {
      this.shown.since += dt;
      return this.shown;
    }
    this.place = place;
    this.shore = shore;
    const town = place && (place.shore === 'dartmouth' || place.shore === 'kingswear') ? SHORE_NAME[place.shore] : undefined;
    this.shown = { id, name: place ? place.name : SHORE_NAME[shore], town, since: 0 };
    this.pendingId = '';
    this.pendingFor = 0;
    return this.shown;
  }
}
