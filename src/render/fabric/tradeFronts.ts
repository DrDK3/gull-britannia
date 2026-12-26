import * as THREE from 'three';
import { facingDir, type Kit } from '../landmarks';
import { Front } from '../landmarks67/front';
import { buildSigns, type Placed } from '../landmarks67/signs';
import { FINISH, FLAG } from './facade';
import { WIN } from '../landmarks';
import { baysFor } from './bays';
import { facesBearing } from './listed';
import { WALK_TRADES, pieceCode, type Trade67 } from './trades67';
import { BUTTERWALK, walkShopPaint } from '../landmarks67/butterwalk';

/**
 * Gull Britannia: (trades, O-104) what the record's shops (./trades67.ts) have that the wall's own shader cannot give them
 * from the wall alone: a shopfront on a piece of a long wall (Kingswear's range on the Square, which is no shop by
 * rule), a garage's doors, a board over a front, and the carved frieze of No. 29 Fairfax Place. All of it is drawing
 * only: the sheets (`trade-fronts`, `trade-lettering`) are left out of the bake by name and the rest is the fine kit's.
 */

/** The shopfront's levels over its floor, in the shader's storey units (src/render/fabric/facade.ts, "the shopfront"). */
const FASCIA = { from: 2.08, to: 2.52, cornice: 2.64 } as const;
/** How far a sheet stands off its wall (m). */
const PROUD = 0.045;

type Pt = [number, number];

export interface TradeHouse {
  num: number;
  ring: readonly (readonly [number, number])[];
  datum: number;
  scale: number;
  eaves: number;
  seed: number;
  colour: readonly [number, number, number];
  /** The ground along a wall as the wall's own pieces read it (./streetFit.ts faceProfile). */
  profile: (a: Pt, b: Pt) => [number, number][];
}

/** A front on a house that is no shop by rule, for the tests: its trade, look, walls and door. */
export interface RecordFront {
  num: number;
  k: number;
  house?: number;
  trade: number;
  look: number;
  edges: (readonly [readonly [number, number], readonly [number, number]])[];
  door?: { edge: number; k: number };
  datum: number;
  scale: number;
}

/** A shopfront's board colour by its house's seed, as the shader takes it (linear; facade.ts `board`). */
function boardOf(seed: number): number {
  const f = (x: number) => x - Math.floor(x);
  const sh = f(seed * 0.173);
  const c = sh < 0.3 ? [0.04, 0.09, 0.06] : sh < 0.5 ? [0.17, 0.04, 0.04] : sh < 0.7 ? [0.035, 0.042, 0.07] : sh < 0.85 ? [0.03, 0.03, 0.03] : [0.62, 0.58, 0.48];
  // (The kit darkens what it is given by 0.72.)
  return new THREE.Color(...(c.map((x) => Math.min(1, x / 0.72)) as [number, number, number])).getHex(THREE.SRGBColorSpace);
}

/** A colour as the signs' sheet wants it. */
const css = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

/** A colour at half its strength (sRGB). */
const darker = (hex: number): number => ((hex >> 1) & 0x7f7f7f);

/**
 * (trades2) The words the record gives the Butterwalk's shops, on the fascias of their own fronts at the back of the walk
 * (src/render/landmarks67/butterwalk.ts walkShop, 70 m), hung beside them and seen from as near: words only, no front.
 * `rings` are its four footprints, west to east.
 */
export function walkBoards(rings: readonly (readonly [number, number])[][]): THREE.LOD {
  const F = new Front(BUTTERWALK.a, BUTTERWALK.b);
  const ends = rings.map((r) => r.map(([e, n]) => F.uv(e, n)).filter(([, v]) => v > -3).map(([u]) => u));
  const edge = (i: number) => (i <= 0 ? 0 : i >= rings.length ? F.length : (Math.max(...ends[i - 1]!) + Math.min(...ends[i]!)) / 2);
  const signs: Placed[] = WALK_TRADES.map((t) => {
    const mid = (edge(t.plot) + edge(t.plot + 1)) / 2;
    // Gull Britannia: (finish12) painted at 230 pixels to the metre, not the sheet's 96 (its letters were 18 pixels high and
    // grey on Smooth), a step darker than the joinery,
    // on a field of 0.34 m of the fascia's 0.4 m, the letters set apart: they are half as large again.
    // The fascia's cream field is 0.24 m high from 2.35 m over the walk, its face 0.228 m off the back wall's sheet.
    return { spec: { lines: [{ text: t.trade, size: 1, font: 'serif' }], fg: css(darker(walkShopPaint(t.plot).paint)), bg: css(walkShopPaint(t.plot).trim), w: Math.min(2.2, edge(t.plot + 1) - edge(t.plot) - 0.8), h: 0.34, ppm: 230, spread: true }, m: F.m(mid, BUTTERWALK.base + 0.05 + 2.3 + 0.12, -BUTTERWALK.walk + 0.1 + 0.232) };
  });
  const mesh = buildSigns(signs);
  mesh.name = 'near-walk-boards';
  const at = new THREE.LOD();
  at.name = 'near-things';
  const [e, n] = F.en(F.length / 2, -BUTTERWALK.walk);
  at.position.set(e, BUTTERWALK.base, -n);
  mesh.position.copy(at.position).negate();
  at.addLevel(mesh, 0);
  at.addLevel(new THREE.Object3D(), 70);
  return at;
}

export class TradeFronts {
  readonly fronts: RecordFront[] = [];
  readonly signs: Placed[] = [];
  private readonly sheet = { pos: [] as number[], nor: [] as number[], col: [] as number[], wall: [] as number[], gnd: [] as number[], face: [] as number[] };

  add(t: Trade67, h: TradeHouse, kit: Kit): void {
    if (t.on) this.pieces(t, h, kit.thin);
    if (t.garage) this.garage(t.garage, h, kit.thin);
    if (t.board === 'ices') this.board(h, t.faces?.[0] ?? 80, kit.thin, { text: 'ICES', w: 1.0, h: 0.34, fg: '#a3261b', bg: '#f3f0e6', back: 0xa3261b });
    if (t.board === 'steamers') this.board(h, t.faces![0]!, kit.thin, { text: 'STEAMER TICKETS', w: 3.8, h: 0.34, fg: '#f3efe2', bg: '#1d2b45', back: 0x16202f });
    if (t.board === 'stamp-office') this.frieze(h, kit.thin);
  }

  /** The wall of a house that faces `deg`. */
  private wall(h: TradeHouse, deg: number): Front {
    const ring = h.ring as Pt[];
    let best: [Pt, Pt] | undefined;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const b = ring[(i + 1) % ring.length]!;
      const brg = (Math.atan2(b[1] - a[1], -(b[0] - a[0])) * 180) / Math.PI;
      if (facesBearing(brg, deg) && (!best || Math.hypot(b[0] - a[0], b[1] - a[1]) > Math.hypot(best[1][0] - best[0][0], best[1][1] - best[0][1]))) best = [a, b];
    }
    return new Front(...(best ?? facingDir(ring, deg, 40)));
  }

  /**
   * Shopfronts on pieces of one wall, each a sheet a hand off it that carries the wall's own attributes for the wall's own
   * shader, so it has the same glass, goods, joinery and lettering as every other shop. The sheet takes whole bays of the
   * wall, so the house's windows either side are whole, and its door stands where the wall's was.
   */
  private pieces(t: Trade67, h: TradeHouse, K: Kit): void {
    const F = this.wall(h, t.on!.face);
    const { w } = baysFor(F.length);
    t.on!.fronts.forEach((x, i) => {
      const u0 = x.bay * w;
      const len = x.bays * w;
      const a = F.en(u0, PROUD) as Pt;
      const b = F.en(u0 + len, PROUD) as Pt;
      const prof = h.profile(a, b);
      const code = pieceCode(h.num, x.trade, i, x.large);
      const top = h.datum + FASCIA.cornice / h.scale;
      const S = this.sheet;
      for (let k = 1; k < prof.length; k++) {
        const [fa, ga] = prof[k - 1]!;
        const [fb, gb] = prof[k]!;
        const qa = [a[0] + (b[0] - a[0]) * fa, a[1] + (b[1] - a[1]) * fa] as const;
        const qb = [a[0] + (b[0] - a[0]) * fb, a[1] + (b[1] - a[1]) * fb] as const;
        const gA = (ga - h.datum) * h.scale;
        const gB = (gb - h.datum) * h.scale;
        const slope = fb - fa > 1e-6 ? (gB - gA) / ((fb - fa) * len) : 0;
        const ya = Math.min(ga, h.datum) - 0.15;
        const yb = Math.min(gb, h.datum) - 0.15;
        for (const [p, y, f, g] of [[qa, ya, fa, gA], [qb, yb, fb, gB], [qb, top, fb, gB], [qa, ya, fa, gA], [qb, top, fb, gB], [qa, top, fa, gA]] as const) {
          S.pos.push(p[0], y, -p[1]);
          S.nor.push(F.oe, 0, -F.on);
          S.col.push(...h.colour);
          S.wall.push(f * len, (y - h.datum) * h.scale, (h.eaves - h.datum) * h.scale, WIN.shopfront + ((h.seed + 31 * (i + 1)) % 97) / 100);
          S.gnd.push(g, slope, 1);
          S.face.push(FINISH.paint, FLAG.street | FLAG.noBoard, len, code);
        }
      }
      // Its cornice, and a cheek at each end down to the ground: the front is a thing of timber on the wall, not paint.
      const paint = 0xe2ddd0;
      F.box(K, u0 + len / 2, top - 0.03, 0.06, len + 0.12, 0.07, 0.12, paint);
      for (const u of [u0, u0 + len]) F.box(K, u, h.datum - 0.05, PROUD / 2 + 0.005, 0.05, top - h.datum + 0.05, PROUD + 0.01, paint);
      this.fronts.push({ num: h.num, k: t.k, trade: code % 64, look: Math.floor(code / 64), edges: [[a, b]], door: { edge: -1, k: 0 }, datum: h.datum, scale: h.scale });
    });
  }

  /**
   * The front of a shop made into a garage: a pair of boarded doors in one bay under the old front's fascia, which runs
   * on across the wall in the next house's paint, with a bracket at its end. The house's own door is the wall's.
   */
  private garage(g: NonNullable<Trade67['garage']>, h: TradeHouse, K: Kit): void {
    const F = this.wall(h, g.face);
    const L = F.length;
    const { w } = baysFor(L);
    const u = (g.bay + 0.5) * w;
    const foot = h.datum - 0.05;
    const y = (s: number) => h.datum + s / h.scale;
    const head = y(FASCIA.from);
    const flat = (at: number, y0: number, v: number, wide: number, tall: number, hex: number) => K.add(new THREE.PlaneGeometry(wide, tall).translate(0, tall / 2, 0), F.m(at, y0, v), hex);
    const DOOR = 0x3c4a40;
    const DARK = 0x222a25;
    const dw = w - 0.2;
    // The frame, the two leaves, their boards' joints, ledges, lights at the top, and the strap hinges.
    flat(u, foot, 0.03, w, head - foot, 0xcfc8b6);
    flat(u, foot, 0.05, dw, head - foot - 0.08, DOOR);
    const n = 10;
    for (let i = 1; i < n; i++) flat(u - dw / 2 + (dw * i) / n, foot + 0.04, 0.055, i === n / 2 ? 0.03 : 0.014, head - foot - 0.16, DARK);
    for (const s of [-1, 1]) {
      flat(u + (s * dw) / 4, head - 0.62, 0.062, dw / 2 - 0.3, 0.36, 0x1d2731);
      flat(u + (s * dw) / 4, head - 0.62, 0.066, 0.035, 0.36, DOOR);
      for (const q of [0.28, 1.35]) flat(u + s * (dw / 2 - 0.3), foot + q, 0.06, 0.56, 0.05, 0x1a1a1a);
    }
    flat(u + 0.1, foot + 0.95, 0.062, 0.05, 0.16, 0x1a1a1a);
    // The fascia across the wall, its cornice, and the bracket at the far end.
    const board = boardOf(g.fasciaOf * 37 % 97);
    F.box(K, L / 2, head, 0.045, L, (FASCIA.to - FASCIA.from) / h.scale, 0.09, board);
    F.box(K, L / 2, y(FASCIA.to), 0.07, L + 0.06, (FASCIA.cornice - FASCIA.to) / h.scale, 0.14, 0xe2ddd0);
    F.box(K, L - 0.12, head - 0.1, 0.07, 0.2, 0.62, 0.14, board);
  }

  /** A painted board on a wall, between the shop's cornice and the sills over it. */
  private board(h: TradeHouse, deg: number, K: Kit, o: { text: string; w: number; h: number; fg: string; bg: string; back: number }): void {
    const F = this.wall(h, deg);
    const y = h.datum + FASCIA.cornice / h.scale + 0.05;
    F.box(K, F.length / 2, y, 0.03, o.w + 0.08, o.h + 0.08, 0.06, o.back);
    this.signs.push({ spec: { lines: [{ text: o.text, size: 1, font: 'serif' }], fg: o.fg, bg: o.bg, edge: true, w: o.w, h: o.h, ppm: 160 }, m: F.m(F.length / 2, y + (o.h + 0.08) / 2, 0.06) });
  }

  /**
   * No. 29 Fairfax Place, refronted in 1901 for a Stamp Office (list entry 1208895): a timber frieze carved with strapwork
   * under the oriel, its two words in the middle, and the oriel's hipped roof of slate up to the second floor.
   */
  private frieze(h: TradeHouse, K: Kit): void {
    const F = this.wall(h, 268);
    const L = F.length;
    const storey = 2.8 / h.scale;
    const OAK = 0x3a2c1f;
    const CUT = 0x9c8258;
    const top = h.datum + storey - 0.03;
    const tall = 0.3;
    const y0 = top - tall;
    F.box(K, L / 2, y0, 0.075, L, tall, 0.15, OAK);
    // The words' panel, and the straps each side of it: crossing bands between two fillets.
    const panel = 1.9;
    this.signs.push({ spec: { lines: [{ text: 'STAMP OFFICE', size: 1, font: 'serif' }], fg: '#c9ad7a', bg: '#2e2218', w: panel, h: tall - 0.06, ppm: 220 }, m: F.m(L / 2, y0 + tall / 2, 0.15) });
    const strap = (u: number, y: number, len: number, turn: number) => K.add(new THREE.PlaneGeometry(len, 0.028), F.m(u, y, 0.155, new THREE.Euler(0, 0, turn)), CUT);
    const run = (L - panel) / 2 - 0.12;
    for (const s of [-1, 1]) {
      const mid = L / 2 + s * (panel / 2 + 0.06 + run / 2);
      for (const y of [y0 + 0.035, top - 0.035]) strap(mid, y, run, 0);
      const n = 4;
      for (let i = 0; i < n; i++) {
        const u = mid - run / 2 + (run * (i + 0.5)) / n;
        const d = Math.hypot(run / n, tall - 0.09);
        const a = Math.atan2(tall - 0.09, run / n);
        strap(u, y0 + tall / 2, d, a);
        strap(u, y0 + tall / 2, d, -a);
      }
    }
    // The oriel's roof: over its lead cap (./listed.ts bay, 2.8 m wide and 0.55 m out), three slopes to the wall.
    const y1 = h.datum + storey * 2 - 0.3 + 0.24;
    const eave: Pt[] = [[-1.44, 0], [-1.1, 0.58], [1.1, 0.58], [1.44, 0]];
    const ridge: Pt[] = [[-0.95, 0.02], [0.95, 0.02]];
    const p: number[] = [];
    const tri = (...v: [number, number, number][]) => v.forEach((q) => p.push(...q));
    const E = eave.map(([u, v]) => [u, 0, v] as [number, number, number]);
    const R = ridge.map(([u, v]) => [u, 0.34, v] as [number, number, number]);
    tri(E[0]!, E[1]!, R[0]!);
    tri(E[1]!, E[2]!, R[1]!, E[1]!, R[1]!, R[0]!);
    tri(E[2]!, E[3]!, R[1]!);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    K.add(geo, F.m(L / 2, y1, 0), 0x4a4743);
  }

  /** The sheets' mesh in the walls' material, and the boards' faces. */
  meshes(mat: THREE.Material): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    const S = this.sheet;
    if (S.pos.length) {
      const geo = new THREE.BufferGeometry();
      for (const [name, data, n] of [['position', S.pos, 3], ['normal', S.nor, 3], ['color', S.col, 3], ['aWall', S.wall, 4], ['aGround', S.gnd, 3], ['aFace', S.face, 4]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      mesh.name = 'trade-fronts';
      out.push(mesh);
    }
    if (this.signs.length) {
      const words = buildSigns(this.signs);
      words.name = 'trade-lettering';
      out.push(words);
    }
    return out;
  }
}
