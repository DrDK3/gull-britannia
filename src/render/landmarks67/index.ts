import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; // Gull Britannia (kingswear3)
import { Kit, PETROX_TOWER, facingDir, landmarkFor, longAxisDeg } from '../landmarks';
import type { RailwayFeatures } from '../../sim/env/railway';
import { buildBandstand } from './bandstand';
import { BUTTERWALK, buildButterwalk, walkLamps } from './butterwalk';
import { Front, ccw } from './front';
import { buildBookingOffice, buildKingswearRailway, kingswearPlatform } from './kingswear';
import { platformLevel } from '../railway'; // Gull Britannia (station67)
import { buildDartmouthCastle, type CastleStats } from './castle'; // Gull Britannia: (landmarks3)
import { MARKET, MARKET_MODELLED, buildMarket, drawStalls, gateLamp } from './market';
import { MARKET_PLAN, marketAt } from '../../gull/game/market'; // Gull Britannia: (things) where the stalls stand // Gull Britannia: (landmarks3)
import { BOATHOUSE, buildBoathouse } from './boathouse'; // Gull Britannia: (waterside, O-41)
import { WARFLEET_KILN, WARFLEET_MODELLED, buildWarfleetKiln } from './warfleet'; // Gull Britannia: (landmarks4)
import { GEORGE, buildGeorge } from './george'; // Gull Britannia: (market) the George & Dragon
import { buildLychgate, buildMemorial, buildMilepost, buildPetroxShaft, buildSavioursApron, buildSavioursShaft, buildTrough } from './monuments'; // Gull Britannia: (the lead, O-11)
import { buildOutworks } from './outworks';
import { SHEDS, dressShed } from './sheds'; // Gull Britannia: (bays)
import { buildRecord, petroxDoorway } from './record'; // Gull Britannia: (fronts)
import { buildKingswearWalls } from './kingswearWalls'; // Gull Britannia: (kingswear7, O-83)
import { LAMP_GLASS, innBoard, type StoreyLines } from './kingswearYard';
import { buildCherub, buildInnBoards, buildSevenStars } from './oldtown'; // Gull Britannia: (oldtown)
import { STEAM_PACKET, buildInnSigns, houseFront, type InnSignPlaced, type TerraceHouse } from './inns'; // Gull Britannia: (the lead, O-69, O-84)
import { CHERUB, INN_BOARDS, OLDTOWN_MODELLED, POST_OFFICE, SEVEN_STARS } from './oldtownPlan'; // Gull Britannia: (oldtown)
import { postOfficeBoard } from './oldHouses'; // Gull Britannia: (the lead, O-104)
import { HALL_ROW, hallSigns } from './kingswearHall'; // Gull Britannia: (hall)
import { STYLE, buildSigns, type Placed, type SignSpec } from './signs';
import { STATION_DIMS } from '../station'; // Gull Britannia: (the lead, O-23)

/**
 * Gull Britannia: the places by which anyone would know this is Dartmouth and Kingswear in June 1967
 * (docs/1967/landmarks.md), drawn as themselves on the data's footprints: the Butterwalk, the bandstand, Kingswear's
 * booking office, signal box, nameboards and the Paignton unit at the platform, and the lettering that states the
 * place and the year in the world (station names, the Custom House's board and date, the borough's ferry boards,
 * a harbour notice). The Royal Castle Hotel's and the Custom Houses' details are drawn with the town's buildings
 * (landmark looks in src/render/landmarks.ts, details in ./details.ts).
 *
 * Cost: one merged mesh of vertex-coloured geometry, one mesh of lettering (one texture), and the unit's two meshes.
 * Nothing animates. Visual only: the gull meets what the collision bake reads from this picture.
 */

/** Gull Britannia: (things) how far from the Pannier Market's middle its stalls are drawn whole (m: the yard is 27 m across). */
export const STALLS_FAR_M = 70;
const MARKET_DAY_NEAR = 'market-day-near';

/** Landmark ids drawn here, so the town's building loop leaves their footprints out (src/render/dart.ts MODELLED). */
export const MODELLED_67: readonly string[] = ['butterwalk-1', 'butterwalk-2', 'butterwalk-3', 'butterwalk-4', 'bandstand', 'kingswear-booking-office', 'kingswear-shed-roof', 'kingswear-canopy-roof', ...OLDTOWN_MODELLED, 'dartmouth-castle', ...MARKET_MODELLED, ...WARFLEET_MODELLED, BOATHOUSE.id];

export interface Landmarks67Input {
  buildings: readonly { r: readonly (readonly [number, number])[]; b: number; t: number; n?: string | null }[];
  railway?: RailwayFeatures;
  ferries?: readonly { name: string; route: [number, number][] }[];
  /** Ground (m ODN) at (e, n). */
  ground: (e: number, n: number) => number;
  /**
   * Gull Britannia: (the lead) a building's window rows as the town draws them (src/render/dart.ts): storeys of `storey`
   * metres counted from `datum`, under `eaves` (m ODN). Absent in the studio and in tests, where a board falls back to
   * 3 m above the building's base.
   */
  storeys?: (b: Landmarks67Input['buildings'][number]) => StoreyLines | undefined;
  /**
   * Gull Britannia: (the lead, O-84) the houses an outline is drawn as where the terrace rule cuts it
   * (src/render/fabric/terrace.ts), each with its own storey lines: an inn that is one house of a row hangs its
   * boards on that house. Absent in the studio and in tests that do not plan the terraces: the inn then hangs on
   * the outline's longest wall.
   */
  houses?: (b: Landmarks67Input['buildings'][number]) => readonly TerraceHouse[] | undefined;
  /** Gull Britannia: (fronts) the near level's kit (./close.ts); absent in the studio and in most tests. */
  close?: Kit;
  /** The unit at Kingswear's platform (true in the game; the studio may leave it out). */
  train?: boolean;
  /** Gull Britannia (kingswear3): the streets' surface (m ODN) where there is a street, for the wall under Fore Street. */
  street?: (e: number, n: number) => number | undefined;
}

export interface Landmarks67 {
  group: THREE.Group;
  /** Gull Britannia (kingswear3): 0 by day … 1 at night: Kingswear's platform lamps are lit. */
  setNight?: (x: number) => void;
  /** Counts for tests and the report. */
  stats: { signs: number; triangles: number; modelled: string[]; boards: { text: string; e: number; n: number; h: number }[]; innBoards?: { text: string; e: number; n: number; h: number }[]; innSigns?: InnSignPlaced[]; castle?: CastleStats };
}

/** Kingswear's inns: a point inside the footprint, the bearing its board faces, its name. */
export const INNS: readonly [number, number, number, string][] = [
  // Gull Britannia: (the lead) its north-west end, on the lane down to the Square: the only wall of the four that is
  // open. It was given 0 and the board went on the north-east wall, which is a party wall inside the next house.
  [76.1, 56.2, 315, 'SHIP INN'],
  // Gull Britannia: (the lead; owner, 23 Dec 2026, O-84) in the row on Fore Street that faces the station, not the
  // corner house at the foot of the street (./inns.ts STEAM_PACKET).
  [STEAM_PACKET.at[0], STEAM_PACKET.at[1], STEAM_PACKET.face, STEAM_PACKET.text],
];

/**
 * (ground10, B-16) Where the Higher Ferry's toll board stands at Dartmouth: on the left of a driver who comes down to the
 * slip, between it and Sandquay Road. It stood on the right, 2 m from the place File 5 gives the Marshal's car
 * (src/gull/game/m5.ts), and hid the car's bonnet from the ferry.
 */
export const HIGHER_TOLL_BOARD: readonly [number, number] = [-247.5, 953];

/** A board on two posts standing on the ground at (e, n), its face looking along `faceDeg`. */
const boards: { text: string; e: number; n: number; h: number }[] = [];

function standingBoard(kit: Kit, signs: Placed[], e: number, n: number, faceDeg: number, ground: number, spec: SignSpec, lift = 1.0): void {
  boards.push({ text: spec.lines[0]!.text, e: Math.round(e * 10) / 10, n: Math.round(n * 10) / 10, h: Math.round(ground * 10) / 10 });
  const t = (faceDeg * Math.PI) / 180;
  // The wall a→b runs to the right of the face's direction, so the board's outward side is `faceDeg`.
  const ue = -Math.cos(t);
  const un = Math.sin(t);
  const hw = spec.w / 2;
  const F = new Front([e - ue * hw, n - un * hw], [e + ue * hw, n + un * hw]);
  // The posts stand just beyond the board's ends, so they hide no lettering on either face.
  for (const u of [-0.06, spec.w + 0.06]) F.box(kit, u, ground - 0.2, -0.09, 0.1, lift + spec.h + 0.2, 0.1, 0x2a2a2a);
  F.box(kit, hw, ground + lift - 0.05, -0.09, spec.w + 0.1, spec.h + 0.1, 0.008, 0x2a2a2a);
  signs.push({ spec, m: F.m(hw, ground + lift + spec.h / 2, -0.09), twoSided: true });
}

/** Whether (e, n) is inside the ring or within `margin` of its edge. */
function insideOrNear(r: readonly (readonly [number, number])[], e: number, n: number, margin: number): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) inside = !inside;
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / l2));
    if (Math.hypot(ax + dx * u - e, ay + dy * u - n) < margin) return true;
  }
  return inside;
}

/** Walk from a ferry route's end away from the water until the ground is above `level` (m ODN); undefined if never. */
function slipHead(route: [number, number][], atStart: boolean, ground: (e: number, n: number) => number, level = 3.2): [number, number, number] | undefined {
  const p = atStart ? route[0]! : route[route.length - 1]!;
  const q = atStart ? route[1]! : route[route.length - 2]!;
  const len = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
  const de = (p[0] - q[0]) / len;
  const dn = (p[1] - q[1]) / len;
  for (let d = 0; d < 60; d += 1) {
    const e = p[0] + de * d;
    const n = p[1] + dn * d;
    if (ground(e, n) >= level) return [e, n, (Math.atan2(-de, -dn) * 180) / Math.PI];
  }
  return undefined;
}

export function buildLandmarks67(input: Landmarks67Input): Landmarks67 {
  const kit = new Kit();
  // Gull Britannia (kingswear): thin things (signals, lamps, seats) go to a second kit drawn as `landmark-fine`, which
  // the collision bake leaves out by name; their posts are listed for the plan of posts (./kingswearYard.ts POSTS).
  kit.fine = new Kit();
  kit.dress(input.close); // Gull Britannia: (fronts)
  const signs: Placed[] = [];
  const group = new THREE.Group();
  group.name = 'landmarks67';
  let lights: ReturnType<typeof stationLights>; // Gull Britannia (kingswear3)
  boards.length = 0;
  const byId = new Map<string, (typeof input.buildings)[number]>();
  for (const b of input.buildings) {
    const id = landmarkFor(b.r)?.id;
    if (id && !byId.has(id)) byId.set(id, b);
  }
  const modelled: string[] = [];

  // The Butterwalk, on its four footprints.
  const bw = ['butterwalk-1', 'butterwalk-2', 'butterwalk-3', 'butterwalk-4'].map((id) => byId.get(id));
  if (bw.every(Boolean)) {
    kit.dressed = kit.fine.dressed = false; // Gull Britannia: (fronts) the Butterwalk names its own (./butterwalk.ts)
    buildButterwalk(kit, bw.map((b) => ccw(b!.r)), signs);
    kit.dress(input.close);
    modelled.push('butterwalk');
  }
  // The bandstand.
  const bs = byId.get('bandstand');
  if (bs) {
    const r = bs.r;
    const c: [number, number] = [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];
    buildBandstand(kit, c, Math.max(bs.b, input.ground(c[0], c[1])));
    modelled.push('bandstand');
  }
  // Gull Britannia: (the lead, O-11) the list's small monuments (./monuments.ts), each where its neighbour is drawn.
  if (bs) {
    buildMemorial(kit, input.ground);
    modelled.push('war-memorial');
    // Gull Britannia: (fronts) the building record's small landmarks (R-14, R-17, R-32, R-33, R-39 to R-41, R-51).
    modelled.push(...buildRecord(kit, input.buildings, input.ground, signs));
    modelled.push(...buildOutworks(kit, input.ground, input.street)); // Gull Britannia: (bays, R-50, R-52, R-53, R-57)
  }
  if (byId.has('st-saviours')) {
    buildSavioursShaft(kit, input.ground);
    modelled.push('st-saviours-shaft');
    buildSavioursApron(kit, input.ground); // Gull Britannia: (ground11, C-11)
    modelled.push('st-saviours-apron');
  }
  if (byId.has('st-petrox')) {
    buildPetroxShaft(kit, input.ground);
    petroxDoorway(kit, PETROX_TOWER, input.ground); // Gull Britannia: (fronts, R-49)
    modelled.push('st-petrox-shaft');
  }
  if (byId.has('pannier-market')) {
    buildTrough(kit, input.ground);
    modelled.push('horse-trough');
  }
  // Gull Britannia: (bays) the working sheds' doors, lights and gutters (./sheds.ts): drawing only.
  for (const s of SHEDS) {
    const b = byId.get(s.id);
    const lines = b && input.storeys?.(b);
    if (!b || !lines) continue;
    const near = input.buildings.filter((x) => x !== b && Math.abs(x.r[0]![0] - b.r[0]![0]) < 90 && Math.abs(x.r[0]![1] - b.r[0]![1]) < 90);
    dressShed(kit, s, b.r, lines.eaves, input.ground, near);
    modelled.push(`${s.id}-doors`);
  }
  // Gull Britannia: (landmarks4, D86) Warfleet's west lime kiln (./warfleet.ts), on the data's outline.
  const kiln = byId.get(WARFLEET_KILN.id);
  if (kiln) {
    buildWarfleetKiln(kit, kiln.r, input.ground);
    modelled.push(WARFLEET_KILN.id);
  }
  // Gull Britannia: (waterside, O-41) Kingswear's boat house, on the data's outline, with its hard and its slip.
  const boathouse = byId.get(BOATHOUSE.id);
  if (boathouse) {
    buildBoathouse(kit, boathouse.r);
    modelled.push(BOATHOUSE.id);
  }
  if (byId.has('royal-dart-hotel')) {
    buildLychgate(kit, input.ground);
    buildKingswearWalls(kit, input.ground); // Gull Britannia: (kingswear7, O-83)
    buildMilepost(kit, input.ground);
    modelled.push('lychgate', 'milepost');
  }
  // Kingswear: the booking office, the platform's boards, the signal box, the unit.
  const bo = byId.get('kingswear-booking-office');
  if (bo) {
    const c = bo.r.reduce((a, p) => [a[0] + p[0] / bo.r.length, a[1] + p[1] / bo.r.length], [0, 0]);
    // Gull Britannia (station67): its platform side's doors open on the platform's level.
    const kp = input.railway ? kingswearPlatform(input.railway, input.ground) : undefined;
    const top = kp?.platform ? platformLevel(kp.main, kp.prof, kp.platform) : undefined;
    buildBookingOffice(kit, bo.r, Math.max(bo.b, input.ground(c[0]!, c[1]!)), bo.t, signs, top);
    modelled.push('kingswear-booking-office');
  }
  // Gull Britannia: (oldtown) the Seven Stars and the Cherub (./oldtown.ts, docs/1967/oldtown.md).
  const ss = byId.get(SEVEN_STARS.id);
  if (ss) {
    buildSevenStars(kit, ss, input.ground, signs);
    modelled.push(SEVEN_STARS.id);
  }
  const cb = byId.get(CHERUB.id);
  if (cb) {
    buildCherub(kit, cb, input.ground, signs);
    modelled.push(CHERUB.id);
  }
  // Gull Britannia: (the lead, O-104) the Old Post Office says what it is (./oldHouses.ts; the record's R-24).
  const po = byId.get('old-post-office');
  if (po) postOfficeBoard(kit, ccw(po.r), POST_OFFICE, signs);
  // Gull Britannia: (landmarks3) Dartmouth Castle's gun tower (./castle.ts, docs/1967/castle.md), and the Ministry's
  // notice by the path up to it (wording A: the Ministry of Public Building and Works had the castle from 1962).
  let castle: CastleStats | undefined;
  if (byId.get('dartmouth-castle')) {
    castle = buildDartmouthCastle(kit, input.ground, (e, n, face, g) =>
      standingBoard(kit, signs, e, n, face, g, {
        ...STYLE.notice,
        lines: [
          { text: 'MINISTRY OF PUBLIC BUILDING AND WORKS', size: 0.75, font: 'serif' },
          { text: 'DARTMOUTH CASTLE', size: 1.3, font: 'serif' },
          { text: 'ANCIENT MONUMENT  ·  OPEN DAILY', size: 0.75, bold: false },
          { text: 'ADMISSION 1s  ·  CHILDREN 6d', size: 0.75, bold: false },
        ],
        w: 1.8,
        h: 1.1,
      }),
    );
    modelled.push('dartmouth-castle');
  }
  // Gull Britannia: (landmarks3) the Guildhall's date, carved in its front gable (BLB 1218299: "the date 1849").
  const gh = byId.get('guildhall');
  if (gh) {
    const [a, b] = facingDir(ccw(gh.r), 340, 40);
    const F = new Front(a, b);
    signs.push({ spec: { lines: [{ text: '1849', size: 1, font: 'serif' }], fg: '#4a4134', w: 1.3, h: 0.55 }, m: F.m(F.length / 2, 10.4 + 0.82, 0.08) });
  }
  // Gull Britannia: (landmarks3) the Pannier Market's ranges, its gate onto Victoria Road and the Market Court House.
  // Gull Britannia: (market) its open parts (arcades, carriageways, the Court House's arcade, the stalls) are drawn as
  // `market`, which the bake leaves out: what is solid of them is the plan's list (src/gull/game/market.ts marketList).
  if (byId.has(MARKET.ranges.id)) {
    const open = new Kit();
    open.fine = kit.fine;
    const plain = new Kit();
    kit.dressed = kit.fine.dressed = false; // Gull Britannia: (fronts) and so does the market (./market.ts)
    buildMarket(kit, open, input.ground, signs, plain);
    kit.dress(input.close);
    modelled.push('pannier-market');
    if (open.pos.length) group.add(open.mesh('market'));
    // Gull Britannia: (things) the stalls, whole within `STALLS_FAR_M` of the yard's middle and plain beyond. Drawing
    // only, as they were in `market` (the bake leaves `market-day` out too: src/gull/view/heightCapture.ts).
    const near = new Kit();
    drawStalls(near, input.ground, true);
    const [me, mn] = marketAt(MARKET_PLAN.W / 2, MARKET_PLAN.W / 2);
    const day = new THREE.LOD();
    day.name = 'market-day';
    day.position.set(me, input.ground(me, mn), -mn);
    for (const [k, name, from] of [[near, MARKET_DAY_NEAR, 0], [plain, 'market-day-far', STALLS_FAR_M]] as const) {
      const m = k.mesh(name);
      m.position.copy(day.position).negate();
      day.addLevel(m, from);
    }
    group.add(day);
  }
  const innBoards = buildInnBoards(kit, input.buildings, INN_BOARDS, signs, { storeys: input.storeys, ground: input.ground });
  // Gull Britannia: (market, O-66) the George & Dragon's hanging sign and the garrison's notice by its door.
  if (buildGeorge(kit, input.buildings, signs, input.ground, innBoards.find((x) => x.text === GEORGE.text)?.h, (b) => input.storeys?.(b as Landmarks67Input['buildings'][number]))) modelled.push('george & dragon');
  if (input.railway) {
    const k = buildKingswearRailway(kit, input.railway, input.ground, signs, input.train ?? true, input.street, input.buildings.map((b) => b.r));
    if (k.train) group.add(k.train);
    modelled.push('kingswear-railway');
    // handoff: (kingswear3) Gull Britannia: the platform lamps lit at dusk (stationLights below; DartScene.setDaylight).
    lights = stationLights([...(modelled.includes('butterwalk') ? walkLamps() : []), ...(modelled.includes('pannier-market') ? [gateLamp(input.ground)] : [])]); // (finish12)
    if (lights) group.add(lights.group);
  }
  // Gull Britannia (kingswear): Kingswear's two inns by their names on plain boards (no brewery's mark): the Ship Inn on
  // Higher Street by the church and the Steam Packet Inn in the row on Fore Street over the station (the Ship's
  // footprint from today's address, A; the Steam Packet's from three map positions, E; both traded under these
  // names long before 1967, docs/1967/kingswear.md §3).
  const innHouse = (b: Landmarks67Input['buildings'][number], e: number, n: number, face: number) => {
    const h = input.houses?.(b)?.find((x) => insideOrNear(x.ring, e, n, 0));
    const front = h && houseFront(h, face);
    return h && front ? { h, front } : undefined;
  };
  for (const [e, n, face, text] of INNS) {
    const b = input.buildings.find((x) => insideOrNear(x.r, e, n, 0));
    if (!b) continue;
    const hidden = (pe: number, pn: number) => input.buildings.some((x) => x !== b && insideOrNear(x.r, pe, pn, 0));
    // (One house of a row: the board on that house's own front, between its own rows of windows.)
    const house = innHouse(b, e, n, face);
    const at = innBoard(kit, signs, house?.front ?? ccw(b.r), house?.h.base ?? b.b, face, text, { lines: house?.h.lines ?? input.storeys?.(b), ground: input.ground, hidden });
    if (at) {
      modelled.push(text.toLowerCase());
      boards.push({ text, e: Math.round(at.e * 10) / 10, n: Math.round(at.n * 10) / 10, h: Math.round(at.y * 10) / 10 });
    }
  }
  // Gull Britannia: (the lead, O-69) every inn's painted sign on its bracket, a lamp and a blackboard; the Dolphin's
  // painted-out board and the landlord's notice (./inns.ts). Drawing only.
  const innSigns = buildInnSigns(kit, input.buildings, signs, input.ground, (text) => (innBoards.find((x) => x.text === text) ?? boards.find((x) => x.text === text))?.h, (b) => input.storeys?.(b)?.eaves, (b, inn) => { // (and, last, the storey lines: walls12)
    const own = innHouse(b, inn.at[0], inn.at[1], inn.face);
    // (Before a house of a row the pavement is what is underfoot: the street's surface where it is over the ground.)
    return own && { front: own.front, eaves: own.h.lines.eaves, lines: own.h.lines, ground: (e: number, n: number) => Math.max(input.ground(e, n), input.street?.(e, n) ?? -Infinity) };
  }, (b) => input.storeys?.(b));

  // ---- Lettering on buildings drawn elsewhere.
  // Gull Britannia: (hall) Kingswear Hall's name, its lower hall's and the bills on its board (drawn by the town's builder).
  if (input.houses && input.buildings.some((b) => (b as { k?: number }).k === HALL_ROW)) signs.push(...hallSigns((e, n) => Math.max(input.ground(e, n), input.street?.(e, n) ?? -Infinity)));
  // The former Dartmouth station (src/render/station.ts's frame): BRITISH RAILWAYS on the river side's frieze, and
  // DARTMOUTH on the landward canopy's valance.
  const stn = byId.get('dartmouth-station');
  if (stn) {
    const r = ccw(stn.r);
    const ce = r.reduce((a, p) => a + p[0], 0) / r.length;
    const cn = r.reduce((a, p) => a + p[1], 0) / r.length;
    const t = (longAxisDeg(r) * Math.PI) / 180;
    const W = (() => {
      const across = r.map(([e, n]) => (e - ce) * Math.cos(t) - (n - cn) * Math.sin(t));
      return Math.max(...across) - Math.min(...across);
    })();
    const g = input.ground(ce, cn);
    const top = g + STATION_DIMS.plinth + STATION_DIMS.wall;
    const frame = new THREE.Matrix4().compose(new THREE.Vector3(ce, g, -cn), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -t), new THREE.Vector3(1, 1, 1));
    const place = (x: number, y: number, yaw: number) => frame.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y - g, 0));
    signs.push({ spec: { ...STYLE.br, lines: [{ text: 'BRITISH  RAILWAYS', size: 1 }], w: 5.4, h: 0.4 }, m: place(W / 2 + 0.086, top - 0.36, Math.PI / 2) });
    kit.thin.add(new THREE.BoxGeometry(5.46, 0.46, 0.085), place(W / 2 + 0.043, top - 0.36, Math.PI / 2), 0x4a2a1c); // (signs) a board, not a skin 12 cm off the wall
    signs.push({ spec: { ...STYLE.br, lines: [{ text: 'DARTMOUTH', size: 1 }], w: 4.2, h: 0.36 }, m: place(-(W / 2 + STATION_DIMS.canopy + 0.07), top - 0.24 - STATION_DIMS.canopy * STATION_DIMS.canopySlope - 0.18, -Math.PI / 2) });
  }
  // Bayard's Cove: the Custom House's board, and 1739 painted under the Old Custom House's hood.
  const ch = byId.get('custom-house');
  if (ch) {
    const [a, b] = facingDir(ccw(ch.r), 90);
    const F = new Front(a, b);
    const base = ch.b;
    // Gull Britannia: (signs) between the door's case and the corner, on a backing (it hung across the door's overlight,
    // 7 cm off the plaster).
    const [u0, u1] = [F.length * 0.24 + 0.85, F.length];
    const w = Math.min(3.4, u1 - u0 - 0.3);
    F.box(kit.thin, (u0 + u1) / 2, base + 2.55, 0.055, w + 0.04, 0.36, 0.1, 0x1e2a3a);
    signs.push({ spec: { lines: [{ text: 'H.M. CUSTOMS AND EXCISE', size: 1, font: 'serif' }], fg: '#f1eee4', bg: '#1e2a3a', edge: true, w, h: 0.34 }, m: F.m((u0 + u1) / 2, base + 2.73, 0.105) });
  }
  const och = byId.get('old-custom-house');
  if (och) {
    const [a, b] = facingDir(ccw(och.r), 90);
    const F = new Front(a, b);
    signs.push({ spec: { lines: [{ text: '1739', size: 1, font: 'serif' }], fg: '#1d1f22', w: 0.6, h: 0.17, ppm: 300 }, m: F.m(F.length / 2, och.b + 0.1 + 2.64, 0.15) }); // (signs) on the lintel: it was behind it
  }
  // The Newcomen engine house: its plaque on the side to the gardens, over the glass (newcomenDetails).
  const nw = byId.get('newcomen-engine');
  if (nw) {
    const [a, b] = facingDir(ccw(nw.r), 147, 20);
    const F = new Front(a, b);
    signs.push({ spec: { lines: [{ text: 'NEWCOMEN MEMORIAL ENGINE', size: 1, font: 'serif' }, { text: 'ERECTED HERE 1963', size: 0.8, font: 'serif', bold: false }], fg: '#e8dcb0', bg: '#30332f', edge: true, w: 2.2, h: 0.6 }, m: F.m(F.length / 2, nw.b + 3.85, 0.04) });
  }
  // The ferries' boards at the heads of the slips, and the borough's name (Dartmouth was a borough until 1974; the
  // Lower Ferry was the council's from 1946; the Higher Ferry a shipbuilder's, whose name is not used (signs, D270)). Wording and tolls are assumptions (A).
  const ferry = (name: string) => input.ferries?.find((f) => f.name === name);
  // A board stands near a slip's head on open ground: the nearest spot (inland first, then to the side named, then
  // the other) that is above high water and on the slip's level, its ends 0.8 m clear of every building's footprint.
  const clear = (e: number, n: number, margin: number) => {
    for (const b of input.buildings) {
      const r = b.r;
      if (Math.abs(r[0]![0] - e) > 80 || Math.abs(r[0]![1] - n) > 80) continue;
      if (insideOrNear(r, e, n, margin)) return false;
    }
    return true;
  };
  const board = (head: [number, number, number] | undefined, sideSign: 1 | -1, spec: SignSpec, stand?: readonly [number, number]) => {
    if (!head) return;
    const [e0, n0, face] = head;
    // (ground10) A place of its own, where the first clear spot by the slip is somebody's.
    if (stand && clear(...stand, 0.8 + spec.w / 2)) {
      standingBoard(kit, signs, ...stand, face, input.ground(...stand), spec);
      return;
    }
    const t = (face * Math.PI) / 180;
    const s = t + Math.PI / 2;
    const g0 = input.ground(e0, n0);
    // A second, looser pass for a slip squeezed between buildings (the Dartmouth side of the Lower Ferry).
    for (const [margin, rise] of [[0.8, 1.5], [0.25, 2.5]] as const) {
      for (let d = 0; d <= 24; d += 1) {
        for (const k of [4, 6, 3, 8, 10, 2, -2, -4, -6, -8, -10, 0]) {
          const e = e0 - Math.sin(t) * d + Math.sin(s) * k * sideSign;
          const n = n0 - Math.cos(t) * d + Math.cos(s) * k * sideSign;
          const g = input.ground(e, n);
          if (g < 1.0 || Math.abs(g - g0) > rise || !clear(e, n, margin + spec.w / 2)) continue;
          standingBoard(kit, signs, e, n, face, g, spec);
          return;
        }
      }
    }
  };
  const lower = ferry('Dartmouth Lower Ferry');
  if (lower) {
    board(slipHead(lower.route, true, input.ground), 1, {
      ...STYLE.borough,
      lines: [
        { text: 'BOROUGH OF DARTMOUTH', size: 1.1, font: 'serif' },
        { text: 'LOWER FERRY', size: 1.3, font: 'serif' },
        { text: 'MOTOR CAR 2s 6d   ·   MOTOR CYCLE 1s', size: 0.8, bold: false },
        { text: 'FOOT PASSENGERS 3d', size: 0.8, bold: false },
        { text: 'BY ORDER  ·  TOWN CLERK', size: 0.6, bold: false },
      ],
      w: 2.4,
      h: 1.5,
    });
    board(slipHead(lower.route, false, input.ground), -1, {
      ...STYLE.borough,
      lines: [
        { text: 'DARTMOUTH BOROUGH COUNCIL', size: 1, font: 'serif' },
        { text: 'LOWER FERRY', size: 1.3, font: 'serif' },
        { text: 'VEHICLES WAIT HERE', size: 0.8, bold: false },
      ],
      w: 2.4,
      h: 1.1,
    });
  }
  const higher = ferry('Dartmouth Higher Ferry');
  if (higher) {
    board(slipHead(higher.route, true, input.ground, 2.6), 1, {
      ...STYLE.notice,
      lines: [
        { text: 'DARTMOUTH FLOATING BRIDGE', size: 1, font: 'serif' },
        { text: 'THE FERRY COMPANY', size: 0.8, font: 'serif', bold: false },
        { text: 'TOLLS PAYABLE ON BOARD', size: 0.8, bold: false },
      ],
      w: 2.4,
      h: 1.0,
    }, HIGHER_TOLL_BOARD);
  }
  // A harbour notice on the South Embankment, by the passenger ferry's landing (from the quay's edge).
  const pass = ferry('Dartmouth Pedestrian Ferry');
  if (pass) {
    board(slipHead(pass.route, false, input.ground, 1.0), 1, {
      ...STYLE.notice,
      lines: [
        { text: 'NOTICE', size: 1.3, font: 'serif' },
        { text: 'NO VESSEL TO LIE AT THESE STEPS', size: 0.8, bold: false },
        { text: 'LONGER THAN IS NEEDFUL', size: 0.8, bold: false },
        { text: 'BY ORDER  ·  HARBOUR MASTER', size: 0.7, bold: false },
      ],
      w: 1.6,
      h: 1.1,
    });
  }

  const mesh = kit.mesh('landmarks67');
  group.add(mesh);
  if (kit.fine.pos.length) group.add(kit.fine.mesh('landmark-fine'));
  const lettering = buildSigns(signs);
  group.add(lettering);
  let triangles = mesh.geometry.getAttribute('position').count / 3 + lettering.geometry.getAttribute('position').count / 3;
  const fineMesh = group.children.find((o) => o.name === 'landmark-fine');
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    // (The market's stalls are counted as they are drawn from anywhere but the yard.)
    if (m.isMesh && m !== mesh && m !== lettering && m !== fineMesh && m.name !== MARKET_DAY_NEAR) triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3;
  });
  triangles += kit.fine.pos.length / 9;
  const stats = { signs: signs.length, triangles: Math.round(triangles), modelled, boards: boards.splice(0), innBoards, innSigns, castle };
  group.userData.stats = stats;
  return { group, stats, setNight: lights?.setNight };
}

/** Gull Britannia: (finish12) a lantern lit at night, the ground its pool lies on, and a wall behind it that it lights. */
type NightLamp = { e: number; n: number; y: number; ground: number; back?: { e: number; n: number; turn: number } };

/**
 * Gull Britannia (kingswear3): Kingswear's platform lamps lit at dusk (the station worked the evening's trains): a glow
 * over each lantern's glass and a pool of light on the platform under it, added over the scene. Drawing only
 * (`landmark-fine`: the bake leaves it out); one draw, and none by day.
 */
function stationLights(more: readonly NightLamp[] = []): { group: THREE.Group; setNight: (x: number) => void } | undefined {
  if (!LAMP_GLASS.length) return undefined;
  const parts: THREE.BufferGeometry[] = [];
  // Each vertex's light: `k` at the middle, falling to nothing at `r` m out (a pool with no hard edge).
  const tint = (g: THREE.BufferGeometry, k: number, r = Infinity) => {
    const c = new THREE.Color(0xffc77a);
    const p = g.getAttribute('position');
    const col: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const f = k * Math.pow(Math.max(0, 1 - Math.hypot(p.getX(i), p.getZ(i)) / r), 1.6);
      col.push(c.r * f, c.g * f, c.b * f);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g.index ? g.toNonIndexed() : g;
  };
  for (const l of LAMP_GLASS) {
    const pool = tint(new THREE.CircleGeometry(4, 18).rotateX(-Math.PI / 2), 0.3, 4);
    parts.push(pool.translate(l.e, l.ground + 0.04, -l.n));
    parts.push(tint(new THREE.BoxGeometry(0.38, 0.54, 0.38), 1).rotateY(Math.PI / 4).translate(l.e, l.y + 0.25, -l.n));
  }
  // Gull Britannia: (finish12) the Butterwalk's and the market gate's, in the same draw: a smaller lantern, its pool and
  // the glow on the wall behind it.
  for (const l of more) {
    parts.push(tint(new THREE.CircleGeometry(3.4, 12).rotateX(-Math.PI / 2), 0.15, 3.4).translate(l.e, l.ground + 0.04, -l.n));
    parts.push(tint(new THREE.BoxGeometry(0.2, 0.3, 0.2), 0.9).translate(l.e, l.y + 0.2, -l.n));
    if (l.back) parts.push(tint(new THREE.CircleGeometry(2.6, 12).rotateX(-Math.PI / 2), 0.08, 2.6).rotateX(Math.PI / 2).rotateY(l.back.turn).translate(l.back.e, l.y + 0.1, -l.back.n));
  }
  const group = new THREE.Group();
  group.name = 'station-lights';
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(mergeGeometries(parts), mat);
  mesh.name = 'landmark-fine';
  mesh.visible = false;
  mesh.renderOrder = 1;
  group.add(mesh);
  return {
    group,
    setNight: (x: number) => {
      mat.opacity = x;
      mesh.visible = x > 0.02;
    },
  };
}

export { BUTTERWALK };
