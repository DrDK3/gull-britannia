/**
 * Gull Britannia: (the lead; owner, 16 Dec 2026, O-69) "Please add the Floating Bridge pub, and any others that were
 * open in 1967 - Make the Dolphin Pub the HQ for the local resistance."
 *
 * Every licensed house the research can vouch for in June 1967 already had its name on a board on its own wall
 * (`INN_BOARDS`, ./oldtownPlan.ts; Kingswear's two in ./index.ts `INNS`), and from a gull's height a board is a dark
 * strip: none of them read as a public house. Here each gets what a pub of the 1960s had on its street: a painted
 * sign hung on a wrought-iron bracket at the first floor, a lamp on a swan neck beside it, and a blackboard leaned by
 * the wall. All of it is drawing only (`kit.thin`: nothing is solid, so no bake) and hangs on the wall the name board
 * is on, found by the same rule.
 *
 * The pictures are the game's own, in flat colours like a painted board; no brewery, no mark, no real arms (the two
 * houses called "Arms" carry shields that belong to nobody). The Seven Stars and the George & Dragon have their own
 * signs (./oldtown.ts, ./george.ts). The Cherub was a members' club in 1967 and is not signed as a pub
 * (research_notes, "Pubs and hotels").
 *
 * The Dolphin in Market Street is Section G's headquarters (the story's cast: Mother's back room). The research has
 * the house as the Royal Union Inn in 1967: in this June the Kommandatura's licensing officer has returned the licence
 * with "Union" struck out (there is one Union), the landlord has put up a new board and a dolphin over the door, and
 * everybody calls it the Dolphin (decision D120). "Royal" he let pass: the Royal Castle and the Royal Dart keep theirs.
 * The old board is still up behind the new one, painted out, and being the longer it shows at each end.
 *
 * Two fronts have their joinery drawn here as well (`InnSign.joinery`: drawing only). The Dolphin's door is round the
 * corner in Union Street by the wall's own rule (the pavement before its Market Street front is a hand too high for
 * one, and the bay at that end has no window either): a house with a new sign over a blank bay did not read as open.
 * The Floating Bridge's bar by the slip stands with its floor 0.4 to 1 m under the ground about it in the data, so the
 * wall's rule draws no window and no door on it at all: it has a door under its name and a sash in every other bay
 * until its heights are put right at a bake (reports/backlog.md, O-69).
 * Kingswear's Steam Packet is a house of a row drawn level up a rising street: where it stands the pavement is over
 * a metre above the row's ground floor, so the wall's rule draws it no door and no ground-floor window. It has a door
 * up from the pavement in the pier between its two windows (`door: 'pier'`) and a bar window either side of it, each
 * stopped under the sills of the wall's own windows above (`SASH_UNDER_M`).
 */
import * as THREE from 'three';
import { baysFor } from '../fabric/bays';
import { SILL_F } from '../fabric/streetFit';
import { insideRing, type Kit } from '../landmarks';
import { Front, ccw } from './front';
import { pubFront } from './innFronts'; // Gull Britannia: (walls12)
import type { Placed, SignSpec } from './signs';

export type InnPicture = 'ferry' | 'dolphin' | 'basket' | 'shield' | 'ship-shield' | 'dock' | 'packet' | 'ship' | 'hotel';

export interface InnSign {
  /** The name on its board (the key: `INN_BOARDS`' text, or Kingswear's). */
  text: string;
  /** A point inside its outline and the bearing its front faces: as its name board's. */
  at: readonly [number, number];
  face: number;
  picture: InnPicture;
  /** What is chalked on the blackboard by the wall: two or three short lines. */
  chalk: readonly string[];
  /**
   * Joinery drawn on the front where the wall's own rule draws none: a door in the bay at the sign's end, in the
   * middle bay, or in the pier between the two middle bays (where the next floor's windows come down past a door's
   * head), in this paint, and a sash in every other bay (`sashes`). The bays are the wall's own (fabric/bays.ts).
   */
  joinery?: { door: 'end' | 'middle' | 'pier'; paint: number; sashes?: boolean };
  /** (walls12, H-10) An inn's front (./innFronts.ts): the bay of its door, counted from the front's left as its ring runs, and its paint. */
  pub?: { bay: number; paint: number };
}

/** The name painted out on the Dolphin's old board. */
export const DOLPHIN_OLD_NAME = 'ROYAL UNION INN';
export const DOLPHIN = { at: [-473, 444] as [number, number], face: 250, text: 'THE DOLPHIN' } as const;

/** Kingswear's Steam Packet Inn: a point inside its house of the Fore Street row, and the bearing its front faces. */
export const STEAM_PACKET = { at: [95.6, 91.0] as [number, number], face: 325, text: 'STEAM PACKET INN' } as const;

/** The landlord's notice beside the Dolphin's door. */
export const DOLPHIN_NOTICE: SignSpec = {
  lines: [
    { text: 'PUBLIC BAR', size: 1.0, font: 'serif', bold: true },
    { text: 'THE BACK ROOM IS RESERVED', size: 0.62, font: 'sans' },
    { text: 'FOR A PRIVATE FUNCTION.', size: 0.62, font: 'sans' },
    { text: 'IT HAS BEEN SINCE 1963.', size: 0.62, font: 'sans' },
  ],
  fg: '#1b1b1b',
  bg: '#f1eee4',
  edge: true,
  w: 0.62,
  h: 0.46,
};

export const INN_SIGNS: readonly InnSign[] = [
  { text: 'FLOATING BRIDGE INN', at: [-269, 957], face: 90, picture: 'ferry', chalk: ['PASTIES', 'CRAB TEAS', 'FERRY QUEUE SERVED'], joinery: { door: 'middle', paint: 0x1d2420, sashes: true }, pub: { bay: 2, paint: 0x24332c } },
  { ...DOLPHIN, picture: 'dolphin', chalk: ['DARTS THURSDAY', 'DOMINOES', 'NO WIRELESS'], joinery: { door: 'end', paint: 0x1f3a2b }, pub: { bay: 0, paint: 0x1f3a2b } },
  { text: 'MARKET INN', at: [-459.3, 402.1], face: 250, picture: 'basket', chalk: ['MARKET DAYS', 'OPEN ALL DAY', 'PIES'], pub: { bay: 1, paint: 0x3b2418 } },
  { text: 'SEALE ARMS', at: [-543, 380], face: 160, picture: 'shield', chalk: ['SKITTLES', 'SNUG AT REAR'], pub: { bay: 1, paint: 0x4a1c1a } },
  { text: 'COMMERCIAL HOTEL', at: [-505, 362], face: 340, picture: 'hotel', chalk: ['LUNCHEONS', 'BEDS', 'TRAVELLERS WELCOME'], pub: { bay: 1, paint: 0x2a2f33 } },
  { text: 'DARTMOUTH ARMS', at: [-333, 89], face: 60, picture: 'ship-shield', chalk: ['CRAB', 'MACKEREL', 'CIDER'], pub: { bay: 0, paint: 0x1f2a4a } },
  { text: 'SHIP IN DOCK', at: [-303, 709], face: 0, picture: 'dock', chalk: ['YARD DINNERS', '12 TO 2'], pub: { bay: 0, paint: 0x33401f } },
  // Gull Britannia: (the lead; owner, 23 Dec 2026, O-84) "the steampacket in Kingswear is in the wrong place". It hung
  // on the corner house at the foot of Fore Street, from the address alone. The open map's own point for the inn, a
  // pub guide's and a travel guide's all fall in the terrace on the hill side of Fore Street that faces the station,
  // 60 m up from the Square (docs/1967/kingswear.md §3): the house of that row between the two points (E: which
  // house of the row to within one; the row is cut by rule, not by its real party walls).
  { ...STEAM_PACKET, picture: 'packet', chalk: ['TRAIN TEAS', 'BEDS'], joinery: { door: 'pier', paint: 0x1c2b3f, sashes: true } },
  // (review 10, B-18) Euchre, the West Country's card game: a pub quiz is a thing of the 1970s.
  { text: 'SHIP INN', at: [76.1, 56.2], face: 315, picture: 'ship', chalk: ['CRAB', 'CIDER', 'EUCHRE FRIDAY'] },
];

const IRON = 0x1c1c1c;
const GILT = 0xb08c3e;
const WHITE = 0xf2efe6;
const RED = 0xb02a26;
const SKY = 0x9fc3d9;
const SEA = 0x3f6f8a;
const TIMBER = 0x4a2f1f;
const JOINERY = 0xece8dd;
/** A drawn pane: a grey that takes the sky's blue in shade, as the walls' own painted panes read (a navy read as a hole). */
const GLASS = 0x6a7078;
const STEP = 0x9a968d;
const BRASS = 0xb9953f;
/** A drawn door's leaf (m) and a drawn sash (its sill over the ground, its height at the most and the least). */
export const JOINERY_DOOR = { w: 0.9, h: 1.98, step: 0.1 } as const;
export const JOINERY_SASH = { w: 1.05, sill: 0.85, h: 1.25, least: 0.8 } as const;
/** A drawn sash's head stops this far (m) under the sills of the wall's own windows over it. */
export const SASH_UNDER_M = 0.25;

/**
 * The sills (m ODN) of the lowest row of the wall's own windows that stands whole over ground at `g`: the wall draws
 * no window whose sill the ground has reached (src/render/fabric/facade.ts), so a drawn sash goes under this row.
 */
export function rowOver(lines: { datum: number; storey: number }, g: number): number {
  const k = Math.ceil((g + 0.3 - lines.datum) / lines.storey - SILL_F);
  return lines.datum + (k + SILL_F) * lines.storey;
}

/**
 * The board hangs square to the wall: its picture is `wide` across (out from the wall) and `high`, its middle `out`
 * from the wall, its foot `drop` under the name board's and `clear` or more over the pavement. The arm it hangs from
 * is `arm` over its foot, and under the eaves: on a low front the board comes down with the arm, to `low` over the
 * pavement at the least (a hand over a tall man's hat).
 */
export const SIGN = { wide: 0.95, high: 0.86, out: 0.62, drop: 0.2, clear: 2.3, arm: 1.35, low: 1.95 } as const;
/** The name board's height (./kingswearYard.ts BOARD.h). */
const BOARD_H = 0.62;

/**
 * A house of a terrace as the town's builder draws it (src/render/fabric/terrace.ts House): its outline
 * counter-clockwise, which of its edges are cuts between two houses, its base and its own storey lines.
 */
export interface TerraceHouse {
  ring: readonly (readonly [number, number])[];
  cut: readonly boolean[];
  base: number;
  lines: { datum: number; storey: number; eaves: number };
}

/** A row's wall may turn by a hand along one house's front: vertices this far (m) off the front's line are on it. */
export const FRONT_BULGE_M = 0.15;

/**
 * The street front of one house of a row, as two points in the outline's order (so that a Front built on them faces
 * out): the longest run of its own walls (not cuts) that face within 60° of `faceDeg` and lie in one line to within
 * FRONT_BULGE_M, set out to the outermost vertex of the run, so that nothing hung on it is behind the wall. An inn
 * that is one house of a terrace hangs its board, sign and lamp on this, not across its neighbours.
 */
export function houseFront(h: TerraceHouse, faceDeg: number): [[number, number], [number, number]] | undefined {
  const n = h.ring.length;
  const faces = (i: number) => {
    if (h.cut[i]) return false;
    const F = new Front(h.ring[i]!, h.ring[(i + 1) % n]!);
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    return Math.abs(((az - faceDeg + 540) % 360) - 180) < 60;
  };
  let best: { a: number; len: number; out: number; F: Front } | undefined;
  for (let i = 0; i < n; i++) {
    if (!faces(i)) continue;
    for (let k = 1; k <= n - 1 && faces((i + k - 1) % n); k++) {
      const F = new Front(h.ring[i]!, h.ring[(i + k) % n]!);
      let out = 0;
      let ok = true;
      for (let j = 1; j < k; j++) {
        const v = F.uv(...(h.ring[(i + j) % n]! as [number, number]))[1];
        if (Math.abs(v) > FRONT_BULGE_M) ok = false;
        out = Math.max(out, v);
      }
      if (!ok) break;
      if (F.length >= 3 && (!best || F.length > best.len)) best = { a: i, len: F.length, out, F };
    }
  }
  if (!best) return undefined;
  return [best.F.en(0, best.out), best.F.en(best.len, best.out)];
}

/** The front the name board is on: the longest wall within 60° of the bearing that is not against a neighbour. */
export function innFront(ring: readonly (readonly [number, number])[], faceDeg: number, hidden?: (e: number, n: number) => boolean): Front | undefined {
  let best: Front | undefined;
  for (let i = 0; i < ring.length; i++) {
    const F = new Front(ring[i]!, ring[(i + 1) % ring.length]!);
    if (F.length < 3) continue;
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    if (Math.abs(((az - faceDeg + 540) % 360) - 180) >= 60 || (best && F.length <= best.length)) continue;
    if (hidden?.(...F.en(F.length / 2, 1.5))) continue;
    best = F;
  }
  return best;
}

/**
 * A piece of a picture on the hanging board: centre (x out from the wall, y up, from the board's middle), size,
 * colour, turn (rad; positive dips its outer end), layer (each layer stands a hair proud of the last, on both faces).
 */
type Piece = (x: number, y: number, w: number, h: number, hex: number, r?: number, layer?: number) => void;

function shield(P: Piece, hex: number): void {
  P(0, 0.06, 0.5, 0.4, hex, 0, 1);
  P(0, -0.14, 0.354, 0.354, hex, Math.PI / 4, 1);
}

const PICTURES: Record<InnPicture, { field: number; draw: (P: Piece) => void }> = {
  // The Higher Ferry, the floating bridge: a flat deck with a prow at each end on its two chains, a car aboard.
  ferry: {
    field: SKY,
    draw: (P) => {
      P(0, -0.08, 0.95, 0.1, 0x5d7a4a);
      P(0, -0.28, 0.95, 0.3, SEA);
      P(0, -0.3, 0.95, 0.012, IRON, 0, 1);
      P(0, -0.2, 0.56, 0.07, 0x2b2b2b, 0, 2);
      P(-0.33, -0.165, 0.16, 0.035, 0x2b2b2b, 0.45, 2);
      P(0.33, -0.165, 0.16, 0.035, 0x2b2b2b, -0.45, 2);
      P(0.1, -0.11, 0.16, 0.11, 0xe8e2d0, 0, 2);
      P(0.1, 0.0, 0.055, 0.12, RED, 0, 2);
      P(0.1, 0.07, 0.055, 0.03, IRON, 0, 3);
      P(-0.14, -0.135, 0.13, 0.06, 0x2f6b2f, 0, 3);
      P(-0.14, -0.09, 0.07, 0.04, 0x2f6b2f, 0, 3);
    },
  },
  // A dolphin leaping over a green sea.
  dolphin: {
    field: 0x7fb8c4,
    draw: (P) => {
      const grey = 0x4f6474;
      P(0, -0.33, 0.95, 0.2, 0x1f6a6a);
      for (const x of [-0.3, 0, 0.3]) P(x, -0.225, 0.2, 0.03, WHITE, 0, 1);
      P(-0.17, -0.03, 0.26, 0.12, grey, -0.6, 2);
      P(0.03, 0.09, 0.26, 0.14, grey, 0, 2);
      P(0.22, 0.0, 0.24, 0.11, grey, 0.7, 2);
      P(0.33, -0.13, 0.12, 0.045, grey, 0.7, 2);
      P(-0.3, -0.15, 0.16, 0.045, grey, 0.35, 2);
      P(-0.31, -0.18, 0.05, 0.14, grey, -0.5, 2);
      P(0.02, 0.19, 0.09, 0.09, grey, Math.PI / 4, 2);
      P(0.05, 0.05, 0.22, 0.04, 0xdfe6ea, 0, 3);
      P(0.24, 0.03, 0.025, 0.025, 0x111111, 0, 3);
    },
  },
  // A pannier of apples, for the market.
  basket: {
    field: 0xe6dcc0,
    draw: (P) => {
      const cane = 0x9a6a32;
      const dark = 0x6f4a22;
      P(-0.2, 0.08, 0.04, 0.26, dark, 0, 1);
      P(0.2, 0.08, 0.04, 0.26, dark, 0, 1);
      P(0, 0.21, 0.44, 0.04, dark, 0, 1);
      P(-0.13, 0.02, 0.11, 0.11, RED, 0, 1);
      P(0.01, 0.035, 0.11, 0.11, 0x7a9a3a, 0, 1);
      P(0.14, 0.02, 0.11, 0.11, RED, 0, 1);
      P(0, -0.16, 0.52, 0.28, cane, 0, 2);
      P(0, -0.1, 0.52, 0.03, dark, 0, 3);
      P(0, -0.21, 0.52, 0.03, dark, 0, 3);
    },
  },
  // Arms that are nobody's: a white chevron and three gilt squares on blue.
  shield: {
    field: 0x6a1f1f,
    draw: (P) => {
      shield(P, 0x1f3a6a);
      P(-0.1, 0.02, 0.3, 0.06, WHITE, -0.6, 2);
      P(0.1, 0.02, 0.3, 0.06, WHITE, 0.6, 2);
      P(-0.14, 0.17, 0.07, 0.07, 0xd8b45a, 0, 2);
      P(0.14, 0.17, 0.07, 0.07, 0xd8b45a, 0, 2);
      P(0, -0.16, 0.07, 0.07, 0xd8b45a, 0, 2);
    },
  },
  // A ship under one sail on a red shield.
  'ship-shield': {
    field: 0x1f2a4a,
    draw: (P) => {
      shield(P, 0x8a2a22);
      P(0, -0.04, 0.3, 0.07, 0xd8b45a, 0, 2);
      P(0, 0.1, 0.022, 0.22, 0xd8b45a, 0, 2);
      P(0, 0.1, 0.17, 0.13, WHITE, 0, 3);
      P(0, -0.12, 0.36, 0.03, WHITE, 0, 2);
    },
  },
  // A hull shored up in a dry dock.
  dock: {
    field: SKY,
    draw: (P) => {
      const stone = 0x7a7a72;
      P(0, -0.38, 0.95, 0.1, 0x5a5a54);
      P(-0.4, -0.2, 0.15, 0.36, stone, 0, 1);
      P(0.4, -0.2, 0.15, 0.36, stone, 0, 1);
      P(0, -0.2, 0.5, 0.2, TIMBER, 0, 2);
      P(0, -0.12, 0.5, 0.03, WHITE, 0, 3);
      P(-0.12, 0.12, 0.025, 0.42, 0x3a2a1a, 0, 2);
      P(0.12, 0.1, 0.025, 0.38, 0x3a2a1a, 0, 2);
      P(-0.12, 0.22, 0.2, 0.02, 0x3a2a1a, 0, 2);
      P(0.12, 0.19, 0.18, 0.02, 0x3a2a1a, 0, 2);
      P(-0.29, -0.2, 0.15, 0.022, 0x6b4a2a, -0.6, 3);
      P(0.29, -0.2, 0.15, 0.022, 0x6b4a2a, 0.6, 3);
    },
  },
  // The mail packet: a paddle steamer with a buff funnel.
  packet: {
    field: SKY,
    draw: (P) => {
      P(0, -0.33, 0.95, 0.2, SEA);
      P(0, -0.2, 0.62, 0.08, IRON, 0, 1);
      P(-0.17, -0.12, 0.16, 0.07, 0xe8e2d0, 0, 1);
      P(0.02, 0.0, 0.075, 0.22, 0xd8b45a, 0, 1);
      P(0.02, 0.12, 0.075, 0.04, IRON, 0, 2);
      P(-0.25, 0.0, 0.02, 0.26, 0x3a2a1a, 0, 1);
      P(0.0, -0.17, 0.2, 0.15, WHITE, 0, 3);
      P(0.0, -0.17, 0.12, 0.02, IRON, 0, 4);
      P(0.15, 0.19, 0.18, 0.06, 0xc9ccd0, -0.3, 1);
      P(0.3, 0.26, 0.14, 0.05, 0xdadcdf, -0.2, 1);
    },
  },
  // A ship of three masts under square sail.
  ship: {
    field: 0x86b4cf,
    draw: (P) => {
      P(0, -0.34, 0.95, 0.18, 0x2f5f7a);
      P(0, -0.21, 0.52, 0.1, TIMBER, 0, 1);
      P(0.3, -0.19, 0.12, 0.03, TIMBER, -0.4, 1);
      for (const x of [-0.16, 0, 0.16]) {
        P(x, 0.03, 0.02, 0.4, 0x3a2a1a, 0, 1);
        P(x, -0.03, 0.13, 0.12, WHITE, 0, 2);
        P(x, 0.12, 0.1, 0.1, WHITE, 0, 2);
      }
      P(0.035, 0.25, 0.07, 0.025, RED, 0, 2);
    },
  },
  // No picture: a lettered board (the name is on the wall).
  hotel: { field: 0x1e1f1d, draw: () => undefined },
};

/** The bracket and the framed board at `u` along the front: the board's foot at `y`, the arm it hangs from at `arm`. */
function hang(kit: Kit, F: Front, u: number, y: number, arm: number, picture: InnPicture, signs: Placed[]): void {
  const t = kit.thin;
  F.box(t, u, arm, 0.58, 0.06, 0.06, 1.16, IRON);
  F.box(t, u, arm - 0.6, 0.05, 0.08, 0.7, 0.1, IRON);
  F.box(t, u, arm - 0.33, 0.32, 0.04, 0.04, 0.75, IRON, new THREE.Euler(0.62, 0, 0));
  const top = y + 0.12 + SIGN.high + 0.05;
  for (const dv of [-0.3, 0.3]) F.box(t, u, top, SIGN.out + dv, 0.04, arm - top, 0.04, IRON);
  const pic = PICTURES[picture];
  F.box(t, u, y + 0.12, SIGN.out, 0.075, SIGN.high + 0.06, SIGN.wide + 0.06, GILT);
  F.box(t, u, y + 0.15, SIGN.out, 0.08, SIGN.high, SIGN.wide, pic.field);
  const cy = y + 0.15 + SIGN.high / 2;
  // Painted on both faces: a flat piece a face (a box each was three times the triangles for edges nobody sees).
  const P: Piece = (x, py, w, h, hex, r = 0, layer = 0) => {
    for (const s of [1, -1]) {
      const m = F.m(u + s * (0.046 + layer * 0.006), cy + py, SIGN.out + x, r ? new THREE.Euler(r, 0, 0) : undefined);
      t.add(new THREE.PlaneGeometry(w, h), m.multiply(new THREE.Matrix4().makeRotationY((s * Math.PI) / 2)), hex);
    }
  };
  pic.draw(P);
  if (picture === 'hotel') {
    // Lettered on both faces: the faces look along the wall.
    const spec: SignSpec = { lines: [{ text: 'HOTEL', size: 1, font: 'serif', bold: true }], fg: '#f0e2b0', bg: '#1e1f1d', edge: true, w: SIGN.wide - 0.06, h: 0.36 };
    for (const s of [1, -1]) signs.push({ spec, m: F.m(u + s * 0.05, cy, SIGN.out, new THREE.Euler(0, (s * Math.PI) / 2, 0)) });
  }
}

/** A lamp on a swan neck over the pavement, its lantern at `y`. */
function lamp(kit: Kit, F: Front, u: number, y: number): void {
  const t = kit.thin;
  F.box(t, u, y + 0.35, 0.03, 0.05, 0.05, 0.06, IRON);
  F.box(t, u, y + 0.35, 0.3, 0.04, 0.04, 0.6, IRON);
  F.box(t, u, y + 0.1, 0.58, 0.035, 0.28, 0.035, IRON);
  F.box(t, u, y - 0.22, 0.58, 0.2, 0.3, 0.2, 0xe9dfb4);
  F.box(t, u, y + 0.08, 0.58, 0.26, 0.04, 0.26, IRON);
  F.box(t, u, y - 0.25, 0.58, 0.22, 0.03, 0.22, IRON);
}

/** A blackboard leaned against the wall on the pavement at `u`, its foot on the ground at `g`. */
function blackboard(kit: Kit, F: Front, u: number, g: number, chalk: readonly string[], signs: Placed[], out = 0.2): void {
  const t = kit.thin;
  const lean = -0.16;
  const w = 0.6;
  const h = 0.95;
  F.box(t, u, g, out, w + 0.06, h + 0.06, 0.03, 0x5b3d22, new THREE.Euler(lean, 0, 0));
  const spec: SignSpec = { lines: chalk.map((text) => ({ text, size: 1, font: 'painted' as const })), fg: '#e9e6da', bg: '#20241f', w, h: h - 0.08 };
  const c = 0.03 + h / 2;
  signs.push({ spec, m: F.m(u, g + c * Math.cos(lean), out + c * Math.sin(lean) + 0.02, new THREE.Euler(lean, 0, 0)) });
}

/** A flat piece on the wall, `v` proud of it: the middle of its foot at (u, y). */
function flat(kit: Kit, F: Front, u: number, y: number, v: number, w: number, h: number, hex: number): void {
  kit.thin.add(new THREE.PlaneGeometry(w, h), F.m(u, y + h / 2, v), hex);
}

/** A panelled door in its frame on a stone step, drawn on the wall (nothing solid): the ground before it at `g`. */
function door(kit: Kit, F: Front, u: number, g: number, paint: number): void {
  const { w, h, step } = JOINERY_DOOR;
  const y = g + step;
  F.box(kit.thin, u, g - 0.12, 0.24, w + 0.5, 0.12 + step, 0.48, STEP);
  flat(kit, F, u, y, 0.03, w + 0.22, h + 0.11, JOINERY);
  flat(kit, F, u, y, 0.045, w, h, paint);
  const panel = new THREE.Color(paint).multiplyScalar(0.7).getHex();
  for (const s of [-1, 1]) {
    flat(kit, F, u + s * 0.215, y + 0.16, 0.055, 0.3, 0.62, panel);
    flat(kit, F, u + s * 0.215, y + 0.96, 0.055, 0.3, 0.86, panel);
  }
  F.box(kit.thin, u + 0.34, y + 0.98, 0.07, 0.05, 0.05, 0.05, BRASS);
}

/** A sash window of two lights with a stone sill, drawn on the wall: its sill at `sill`, `h` high. */
function sashOn(kit: Kit, F: Front, u: number, sill: number, h: number): void {
  const w = JOINERY_SASH.w;
  flat(kit, F, u, sill - 0.07, 0.03, w + 0.16, h + 0.15, JOINERY);
  flat(kit, F, u, sill, 0.045, w, h, GLASS);
  flat(kit, F, u, sill + h / 2 - 0.025, 0.055, w, 0.05, JOINERY);
  flat(kit, F, u, sill, 0.055, 0.03, h, JOINERY);
  F.box(kit.thin, u, sill - 0.13, 0.06, w + 0.3, 0.07, 0.12, STEP);
}

/**
 * An inn's own house of a row: its street front (houseFront), its eaves, its storey lines, and what is drawn under
 * foot before it (the pavement, which is a hand to a foot over the ground it lies on: a door stood on the ground
 * alone was sunk in the paving).
 */
export interface InnHouse {
  front: [[number, number], [number, number]];
  eaves: number;
  lines?: { datum: number; storey: number };
  ground?: (e: number, n: number) => number;
}

export interface InnSite {
  r: readonly (readonly [number, number])[];
  b: number;
}

/** A sign as hung: where its board's middle is (e, n), its foot (h, m ODN) and its outer edge over the street. */
export interface InnSignPlaced {
  text: string;
  e: number;
  n: number;
  h: number;
  out: [number, number];
  /** Where its drawn door stands at the wall and the ground before it, and how many sashes are drawn (`InnSign.joinery`). */
  door?: { e: number; n: number; g: number; head?: number };
  /** How many broad windows of an inn's front (./innFronts.ts). */
  broad?: number;
  sashes?: number;
}

/**
 * Hang every inn's sign. `boardFeet` gives the foot of each name board by its text (from buildInnBoards and
 * Kingswear's boards), so that the sign hangs beside it; an inn whose outline or front cannot be found is left out.
 * Returns the names done and where each sign's bracket leaves the wall (for the tests).
 */
export function buildInnSigns<B extends InnSite>(
  kit: Kit,
  buildings: readonly B[],
  signs: Placed[],
  ground: (e: number, n: number) => number,
  boardFeet: (text: string) => number | undefined,
  eavesOf?: (b: B) => number | undefined,
  /** The inn's own house where its outline is drawn as a row of houses: its front (./inns.ts houseFront) and eaves. */
  houseOf?: (b: B, inn: InnSign) => InnHouse | undefined,
  /** (walls12) The storey lines of an inn that is a building of its own. */
  linesOf?: (b: B) => { datum: number; storey: number } | undefined,
): InnSignPlaced[] {
  const done: InnSignPlaced[] = [];
  for (const inn of INN_SIGNS) {
    const site = buildings.find((b) => insideRing(b.r, inn.at[0], inn.at[1]));
    if (!site) continue;
    const hidden = (e: number, n: number) => buildings.some((x) => x !== site && insideRing(x.r, e, n));
    const own = houseOf?.(site, inn);
    const F = own ? new Front(own.front[0], own.front[1]) : innFront(ccw(site.r), inn.face, hidden);
    if (!F) continue;
    const foot = own?.ground ?? ground;
    const L = F.length;
    // The end of the front the sign hangs at: the one whose board, 1.1 m out over the street, is over no neighbour.
    // It hangs clear of the name board's end: 1.2 m in from the corner on a long front, a foot in on a short one
    // (the Dartmouth Arms' front is 3.8 m, and the sign hung before its own name).
    const inFrom = Math.max(0.3, Math.min(1.2, (L - (Math.min(L - 1.2, 5.5) + 0.12)) / 2 - 0.4));
    const ends = [inFrom, L - inFrom];
    const u = ends.find((x) => !hidden(...F.en(x, SIGN.out + SIGN.wide / 2))) ?? ends[0]!;
    const other = u === ends[0] ? ends[1]! : ends[0]!;
    const gFoot = foot(...F.en(u, 0.8));
    const eaves = own?.eaves ?? eavesOf?.(site);
    let y = Math.max(gFoot + SIGN.clear, (boardFeet(inn.text) ?? site.b + 2.95) - SIGN.drop);
    let arm = y + SIGN.arm;
    if (eaves !== undefined && arm > eaves - 0.12) {
      // A low front: the arm under the eaves and the board close under the arm.
      arm = Math.max(eaves - 0.12, gFoot + SIGN.low + 1.07);
      y = Math.min(y, arm - 1.07);
    }
    hang(kit, F, u, y, arm, inn.picture, signs);
    // The lamp at the front's other end, under the eaves.
    const gLamp = foot(...F.en(other, 0.6));
    const lantern = Math.min(Math.max(gLamp + 2.7, y + 0.6), (eaves ?? Infinity) - 0.5);
    if (!inn.pub && !hidden(...F.en(other, 0.7))) lamp(kit, F, other, lantern);
    // Drawn joinery: the door in its bay, a sash in every other bay under the name board, the blackboard by the door.
    const by = boardFeet(inn.text);
    const { n: bays } = baysFor(L);
    const bw = L / Math.max(1, bays);
    const inward = u < L / 2 ? 1 : -1;
    let doorAt: InnSignPlaced['door'];
    let sashes = 0;
    let doorU: number | undefined;
    let broad = 0;
    // Gull Britannia: (walls12, H-10) an inn's own front: the wide door, the light over it, the two broad windows.
    if (inn.pub) {
      const lines = own?.lines ?? linesOf?.(site);
      const board = by ?? foot(...F.en(L / 2, 0.6)) + 2.6;
      // The Dolphin's door is at the sign's end, whichever that is.
      const bay = inn.joinery?.door === 'end' ? (u < L / 2 ? 0 : bays - 1) : Math.min(inn.pub.bay, bays - 1);
      const got = pubFront(kit, F, { paint: inn.pub.paint, bay, lines, board, ground: foot });
      doorU = got.door.u;
      const [de, dn] = F.en(doorU, 0);
      doorAt = { e: Math.round(de * 10) / 10, n: Math.round(dn * 10) / 10, g: Math.round(got.door.g * 100) / 100, head: got.door.head };
      broad = got.windows.length;
      if (inn.joinery?.sashes) {
        for (let k = 0; k < bays; k++) {
          const us = (k + 0.5) * bw;
          if (k === bay || got.windows.some((x) => Math.abs(x.u - us) < 1)) continue;
          const sill = Math.max(...[-0.5, 0.5].map((d) => foot(...F.en(us + d, 0.3)))) + JOINERY_SASH.sill;
          const h = Math.min(JOINERY_SASH.h, board - 0.2 - sill);
          if (h < JOINERY_SASH.least) continue;
          sashOn(kit, F, us, sill, h);
          sashes++;
        }
      }
    } else if (inn.joinery && bays) {
      const bay = inn.joinery.door === 'end' ? (u < L / 2 ? 0 : bays - 1) : Math.floor(bays / 2);
      const ud = inn.joinery.door === 'pier' && bays > 1 ? Math.round(bays / 2) * bw : (bay + 0.5) * bw;
      doorU = ud;
      const gD = Math.max(...[-0.45, 0, 0.45].map((d) => foot(...F.en(ud + d, 0.3))));
      door(kit, F, ud, gD, inn.joinery.paint);
      const [de, dn] = F.en(ud, 0);
      doorAt = { e: Math.round(de * 10) / 10, n: Math.round(dn * 10) / 10, g: Math.round(gD * 100) / 100 };
      if (inn.joinery.sashes) {
        for (let k = 0; k < bays; k++) {
          if (k === bay && ud === (bay + 0.5) * bw) continue;
          const us = (k + 0.5) * bw;
          const gs = Math.max(...[-0.5, 0.5].map((d) => foot(...F.en(us + d, 0.3))));
          const sill = gs + JOINERY_SASH.sill;
          // Under the name board, and under the wall's own windows where a floor of them stands over this one.
          const under = own?.lines ? rowOver(own.lines, gs) - SASH_UNDER_M : Infinity;
          const h = Math.min(JOINERY_SASH.h, (by ?? Infinity) - 0.2 - sill, under - sill);
          if (h < JOINERY_SASH.least) continue;
          sashOn(kit, F, us, sill, h);
          sashes++;
        }
      }
    }
    // (walls12: by an inn's door, clear of its step.)
    const boardU = inn.pub && doorU !== undefined && inn.joinery?.door !== 'end' ? (L < 6 ? L - 0.45 : doorU + baysFor(L).w / 2) : doorU === undefined ? u + inward * 0.9 : inn.joinery?.door === 'end' ? doorU + inward * 1.95 : doorU - inward * 1.05;
    blackboard(kit, F, boardU, foot(...F.en(boardU, 0.3)), inn.chalk, signs, inn.joinery?.door === 'pier' ? 0.34 : 0.2); // (signs) clear of the sill it leans under; handoff: the leaning lettering is in the grids, so the next bake moves a cell or two at (94.8, 94.0)
    if (inn.text === DOLPHIN.text) {
      // The old board, painted out, behind the new one: it was longer, and its first and last letters still show
      // through the paint at each end (the new board's own box hides the rest; (signs) set apart, or none of it shows).
      if (by !== undefined) {
        const w = Math.min(L - 0.6, 0.6 + DOLPHIN_OLD_NAME.length * 0.27);
        F.box(kit.thin, L / 2, by, 0.015, w + 0.12, BOARD_H, 0.04, 0x2b2c29);
        signs.push({ spec: { lines: [{ text: DOLPHIN_OLD_NAME, size: 1, font: 'serif' }], fg: '#4b4d45', bg: '#2b2c29', spread: true, w, h: BOARD_H - 0.12 }, m: F.m(L / 2, by + BOARD_H / 2, 0.04) });
      }
      // The landlord's notice beside the door, at eye height.
      const un = doorU !== undefined ? doorU + inward * 1.17 : u < L / 2 ? Math.max(1.0, L - 2.4) : Math.min(L - 1.0, 2.4);
      const gN = foot(...F.en(un, 0.5));
      F.box(kit.thin, un, gN + 1.33, 0.01, DOLPHIN_NOTICE.w + 0.04, DOLPHIN_NOTICE.h + 0.04, 0.02, 0x3a3a34);
      signs.push({ spec: { ...DOLPHIN_NOTICE }, m: F.m(un, gN + 1.35 + DOLPHIN_NOTICE.h / 2, 0.025) });
    }
    const [e, n] = F.en(u, SIGN.out);
    done.push({ text: inn.text, e: Math.round(e * 10) / 10, n: Math.round(n * 10) / 10, h: Math.round(y * 10) / 10, out: F.en(u, SIGN.out + SIGN.wide / 2), door: doorAt, sashes: sashes || undefined, broad: broad || undefined });
  }
  return done;
}
