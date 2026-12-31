/**
 * (cove, O-130) What is left lying about in Bayard's Cove in free flight (src/gull/game/cove.ts): the impounded dinghy,
 * upturned and afloat; the draughts; the washing with its red cloth; the old nest; the lieutenant's paper boats. Drawing
 * only, and props of the mission's: none of it is fixed scenery, and the bake never sees it. All in the matt props'
 * one material (no program of its own). The frame is the thing's: −z along the quay up river, +x to the river.
 */
import * as THREE from 'three';
import type { Prop } from '../game/mission';
import { laid, layOn, lettering, mix, speck, sweep, tinted, type P3 } from '../../render/period/smallShapes';
import { PAL } from './palette';
import { buildCrate, buildNest, Mesher, propGroup, type PropShop } from './props';

const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

export const COVE_PROPS = new Set(['cove_hull', 'cove_afloat', 'cove_box', 'cove_tablecloth', 'cove_chain', 'cove_board', 'cove_seat', 'cove_line', 'cove_nest', 'cove_paper']);

/** The dinghy's paint: a river blue on the topsides, red oxide on the bottom. Both are seen from the air. */
const BLUE = 0x2f6f9c;
const OXIDE = 0xa8402c;
const WOOD = 0x9a7446;
const RED = 0xb3261e;

/** A mesh from rows of points, wound to face `out` (1) or in (−1), its colour by row and place. */
function skin(rows: readonly (readonly P3[])[], colour: (i: number, j: number) => number, out: 1 | -1): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const C = new THREE.Color();
  const put = (p: P3, c: number) => {
    pos.push(p[0], p[1], p[2]);
    C.setHex(c, THREE.SRGBColorSpace);
    col.push(C.r, C.g, C.b);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i]!.length; j++) {
    const [a, b, c, d] = [rows[i]![j]!, rows[i + 1]![j]!, rows[i + 1]![j + 1]!, rows[i]![j + 1]!];
    const k = colour(i, j);
    for (const p of out > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) put(p, k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

const LEN = 3.1;
const DEEP = 0.58;
const STRAKES = 6;
/** Her sections from the stem (−z) to the transom, bottom up as she lies on the quay: the sheer at 0, the keel at DEEP. */
function sections(grow: number): P3[][] {
  const out: P3[][] = [];
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const z = -LEN / 2 + LEN * s;
    const half = (0.62 * Math.pow(Math.sin(Math.min(1, s * 1.35 + 0.02) * Math.PI * 0.5), 0.75) * (1 - 0.16 * Math.max(0, s - 0.7) / 0.3)) + 0.012 + grow;
    const top = DEEP * (0.78 + 0.22 * Math.min(1, s * 5)) + grow;
    const row: P3[] = [];
    for (let j = 0; j <= STRAKES * 2; j++) {
      const a = (j / (STRAKES * 2)) * Math.PI;
      const c = Math.cos(a);
      // Round in the bilge, flatter in the bottom, and a lap at each strake.
      row.push([half * Math.sign(c) * Math.pow(Math.abs(c), 0.72), top * Math.pow(Math.sin(a), 0.62), z]);
    }
    out.push(row);
  }
  return out;
}

function dinghy(m: Mesher, at: THREE.Matrix4, inside: boolean): void {
  const outer = sections(0);
  const strake = (j: number) => Math.min(j, STRAKES * 2 - 1 - j);
  m.add(skin(outer, (i, j) => {
    const k = strake(j);
    const paint = k === 0 ? BLUE : k === 1 ? 0xe9e4d4 : OXIDE;
    return mix(paint, 0x6d5a44, 0.28 * speck(i * 3 + 1, j) + (k % 2) * 0.1);
  }, -1), null, at.clone(), { flat: true });
  // The transom, varnished once.
  const last = outer[outer.length - 1]!;
  const mid: P3 = [0, 0, last[0]![2]];
  m.add(skin([last, last.map(() => mid)], () => 0x7a5730, -1), null, at.clone(), { flat: true });
  // The keel and the rubbing strakes.
  m.add(new THREE.BoxGeometry(0.05, 0.06, LEN - 0.35), 0x6e3a2a, at.clone().multiply(M4(0, DEEP - 0.025, 0.1)), { flat: true });
  for (const s of [0, STRAKES * 2]) m.add(sweep(outer.map((r) => [r[s]![0] * 1.02, r[s]![1] + 0.03, r[s]![2]] as P3), () => 0.022, 5), WOOD, at.clone());
  if (!inside) return;
  m.add(skin(sections(-0.03), (i, j) => mix(0xb08b5a, 0x7d5f3c, speck(i, j) * 0.7), 1), null, at.clone(), { flat: true });
  for (const z of [-0.65, 0.25, 1.15]) m.add(new THREE.BoxGeometry(1.0, 0.035, 0.24), WOOD, at.clone().multiply(M4(0, 0.2, z)), { flat: true });
  for (const x of [-0.17, 0.17]) {
    m.add(sweep([[x, 0.13, -1.05], [x * 1.2, 0.13, 1.25]], () => 0.022, 6), 0xc9a36a, at.clone());
    m.add(new THREE.BoxGeometry(0.13, 0.02, 0.5), 0xe9e4d4, at.clone().multiply(M4(x * 1.2, 0.13, 1.2)), { flat: true });
  }
}

/** A cloth on the line: its foot wavers, and it hangs from y 0. */
function cloth(w: number, h: number, c: number, seed: number, stripe?: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, 0.012, 6, 5, 1).translate(0, -h / 2, 0);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    p.setZ(i, p.getZ(i) + (-y / h) * 0.05 * Math.sin(x * 7 + seed) + 0.02 * Math.sin(y * 5 + seed * 2));
  }
  return tinted(g, (x, y) => (stripe !== undefined && Math.round((x + y) * 8 + 100) % 2 ? stripe : mix(c, 0x9aa3ad, 0.12 * Math.max(0, Math.sin(x * 9 + seed)))));
}

/** The men: draughts on the dark squares, three rows a side, some of them already off. */
function men(m: Mesher, whole: boolean): void {
  const S = 0.058;
  const put = (f: number, r: number, c: number) => {
    const [x, z] = [(f - 3.5) * S, (r - 3.5) * S];
    m.add(new THREE.CylinderGeometry(0.023, 0.024, 0.016, 10), c, M4(x, 0.036, z));
  };
  for (const [f, r] of [[1, 0], [3, 0], [7, 0], [0, 1], [4, 1], [6, 1], [3, 2], [5, 2], [2, 3]] as const) put(f, r, 0xe9dfc6);
  for (const [f, r] of [[0, 7], [2, 7], [6, 7], [1, 6], [5, 6], [7, 6], [0, 5], [4, 5]] as const) put(f, r, RED);
  // The twelfth red man, or what stands in for him.
  if (whole) put(3, 4, RED);
  else {
    m.add(new THREE.CylinderGeometry(0.017, 0.022, 0.009, 14), 0xb9bec2, M4(-0.029, 0.033, 0.029));
    m.add(new THREE.CylinderGeometry(0.012, 0.012, 0.002, 10), 0x2f6b3c, M4(-0.029, 0.0385, 0.029));
  }
}

/** A boat folded from a foolscap form, 1 m long: the caller scales it. The typing shows, and half a red stamp. */
export function paperBoat(m: Mesher, k: number): void {
  const at = M4(0, 0, 0).multiply(new THREE.Matrix4().makeScale(k, k, k));
  const paper = (i: number, j: number) => mix(0xf4efe0, 0xd9d2bf, speck(i, j) * 0.5);
  // The hull: two sides from stem to stern, leaning out, with a turned-up brim, each side drawn both ways.
  for (const s of [1, -1]) {
    const rows: P3[][] = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      const x = -0.5 + u;
      const b = Math.sin(u * Math.PI);
      rows.push([[x * 0.62, 0, 0], [x * 0.8, 0.14 + 0.06 * (1 - b), s * 0.1 * b], [x, 0.24 + 0.1 * (1 - b), s * 0.17 * b]]);
    }
    m.add(skin(rows, paper, 1), null, at.clone(), { flat: true });
    m.add(skin(rows, paper, -1), null, at.clone(), { flat: true });
  }
  // The sail of it, folded to a point.
  // (secondlook) Half of it is the form's red margin: all white, a line of them on the river was taken for gulls.
  const flag = (i: number, j: number) => (i === 1 ? PAL.red : paper(i, j));
  const sail: P3[][] = [[[-0.24, 0.1, 0], [0, 0.52, 0]], [[0, 0.1, 0.04], [0, 0.52, 0]], [[0.24, 0.1, 0], [0, 0.52, 0]]];
  for (const s of [1, -1]) {
    const r = sail.map((q) => q.map(([x, y, z]) => [x, y, z * s] as P3));
    m.add(skin(r, flag, 1), null, at.clone(), { flat: true });
    m.add(skin(r, flag, -1), null, at.clone(), { flat: true });
  }
  for (let i = 0; i < 3; i++) m.add(new THREE.BoxGeometry(0.2 - i * 0.05, 0.012, 0.004), 0x77777c, at.clone().multiply(M4(0, 0.2 + i * 0.06, 0.036 - i * 0.006, -0.09)), { flat: true });
  m.add(new THREE.CylinderGeometry(0.035, 0.035, 0.004, 10).rotateX(Math.PI / 2), PAL.red, at.clone().multiply(M4(0.07, 0.17, 0.032, -0.09)));
}

/** The red draughtsman, larger than life, as a gull carries it: two rings turned in its face. */
export function draughtsman(m: Mesher): void {
  const prof: [number, number][] = [[0, 0.002], [0.011, 0.002], [0.012, 0], [0.025, 0], [0.027, 0.003], [0.027, 0.011], [0.025, 0.014], [0.019, 0.014], [0.018, 0.012], [0.013, 0.012], [0.012, 0.014], [0, 0.014]];
  m.add(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 18), RED);
}

/** The impound ticket: buff card, a red seal, a signature nobody has been able to read, and its string. */
export function ticket(m: Mesher): void {
  const lie = (x: number, z: number) => 0.0012 + 0.006 * (x + 0.07) + 0.002 * Math.sin(z * 30);
  m.add(laid([[-0.07, -0.043], [0.07, -0.043], [0.07, 0.043], [-0.07, 0.043]], 6, 3, 0.0012, lie), 0xf3ecd6);
  m.add(layOn(lettering('IMPOUNDED', 0.013, 0.18), 0.004, -0.024, 0.0022, lie), 0x2c2a2a);
  for (let i = 0; i < 3; i++) m.add(laid([[-0.045, -0.004 + i * 0.011], [0.028 - i * 0.012, -0.004 + i * 0.011], [0.028 - i * 0.012, -0.0015 + i * 0.011], [-0.045, -0.0015 + i * 0.011]], 3, 1, 0.0021, lie), 0x55555c);
  m.add(new THREE.CylinderGeometry(0.013, 0.015, 0.004, 14), PAL.red, M4(0.046, 0.0042, 0.018));
  m.add(sweep([[-0.06, 0.003, 0], [-0.075, 0.005, 0.006], [-0.083, 0.003, 0.0], [-0.075, 0.003, -0.007], [-0.061, 0.004, -0.001]], () => 0.0014, 5), 0xb79a63);
}

/** Build one of the cove's props. */
export function buildCoveProp(p: Prop, shop: PropShop): THREE.Object3D | undefined {
  const one = (make: (m: Mesher) => void, parts?: Parameters<typeof propGroup>[3]) => propGroup(shop, p.kind, make, parts);
  switch (p.kind) {
    case 'cove_hull':
      return one((m) => {
        dinghy(m, M4(), false);
        // The chain round her and through the ring, for form's sake.
        const c: P3[] = [];
        for (let i = 0; i <= 10; i++) c.push([Math.cos((i / 10) * Math.PI) * 0.66, 0.03 + Math.sin((i / 10) * Math.PI) * 0.6, 1.05]);
        m.add(sweep(c, () => 0.014, 5), 0x4b4d50);
        m.box(0xb98f3e, 0.07, 0.09, 0.035, 0.6, 0.18, 1.08);
      });
    case 'cove_afloat':
      return one((m) => {
        dinghy(m, M4(0, 0.42, 0, 0, 0, Math.PI), true);
        // Her painter, up to the quay.
        m.add(sweep([[0, 0.38, -1.5], [-0.5, 0.45, -1.7], [-1.3, 1.45, -1.8]], () => 0.013, 5), 0xc8b27c);
      });
    case 'cove_box':
      return one((m) => buildCrate(m, 0.84, 0.58, 0.72));
    case 'cove_tablecloth':
      return one((m) => {
        const hang = (w: number, x: number, z: number, ry: number) => m.add(cloth(w, 0.34, RED, x * 3 + z), null, M4(x, 0.598, z, 0.06, ry));
        m.add(new THREE.BoxGeometry(0.9, 0.012, 0.78), RED, M4(0, 0.596, 0), { flat: true });
        hang(0.88, 0, 0.395, 0);
        hang(0.88, 0, -0.395, Math.PI);
        hang(0.76, 0.455, 0, Math.PI / 2);
        hang(0.76, -0.455, 0, -Math.PI / 2);
      });
    case 'cove_chain':
      return one((m) => {
        for (let i = 0; i < 16; i++) {
          const a = i * 0.42;
          const r = 0.16 + i * 0.014;
          m.add(new THREE.TorusGeometry(0.032, 0.0085, 5, 8).scale(1.4, 1, 1), 0x4b4d50, M4(Math.cos(a) * r, 0.014 + (i % 2) * 0.012, Math.sin(a) * r, i % 2 ? Math.PI / 2 : 0.5, -a + Math.PI / 2));
        }
        // The padlock, open.
        m.box(0xb98f3e, 0.09, 0.03, 0.075, 0.5, 0.016, 0.1);
        m.add(new THREE.TorusGeometry(0.032, 0.008, 5, 10, 4).rotateX(Math.PI / 2), 0xaeb4b8, M4(0.57, 0.016, 0.1));
      });
    case 'cove_board':
      return one(
        (m) => {
          m.box(0x5a3c22, 0.53, 0.022, 0.53, 0, 0.012, 0);
          for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) m.box((f + r) % 2 ? 0x3a2a1c : 0xd9c08a, 0.057, 0.006, 0.057, (f - 3.5) * 0.058, 0.026, (r - 3.5) * 0.058);
          // Two mugs of tea, one of them the garrison's.
          for (const [x, z, c] of [[-0.36, 0.2, 0xe9e4d4], [0.36, -0.16, 0x5b6a58]] as const) m.add(new THREE.CylinderGeometry(0.034, 0.03, 0.075, 12), c, M4(x, 0.04, z));
        },
        { short: { at: [0, 0, 0], make: (m) => men(m, false) }, whole: { at: [0, 0, 0], make: (m) => men(m, true) } },
      );
    case 'cove_seat':
      return one((m) => buildCrate(m, 0.44, 0.42, 0.4));
    case 'cove_line': {
      const L = (p.data?.['len'] as number) ?? 5;
      const Y = 2.05;
      const y = (z: number) => Y - 0.16 * (1 - (2 * z / L) ** 2);
      const parts: Record<string, { at: readonly [number, number, number]; make: (m: Mesher) => void }> = {};
      const hang: readonly [number, number, number, number, number?][] = [[-0.36, 1.15, 1.1, 0xf2f1ec], [-0.13, 0.5, 0.62, 0x6f9bc4, 0xf2f1ec], [0.03, 0.44, 0.95, 0xe6d9a8], [0.17, 0.3, 0.5, 0xf2f1ec], [0.34, 1.1, 1.05, 0xf2f1ec]];
      // The washing in one piece, blown together about the line.
      parts['washing'] = { at: [0, Y - 0.1, 0], make: (m) => hang.forEach(([u, w, h, k, s], i) => m.add(cloth(w, h, k, i * 1.7, s), null, M4(0, y(u * L) - Y + 0.1, u * L, 0, Math.PI / 2))) };
      // The red cloth goes up on the pole itself, over everything: it is meant to be seen from the fort.
      parts['red'] = { at: [0, 0, L / 2], make: (m) => m.add(cloth(1.5, 1.1, RED, 2.2, 0xc9382e), null, M4(0, 0, 0.78, 0, Math.PI / 2)) };
      return one((m) => {
        m.rod(0x6e5a40, 0.035, [0, 0, -L / 2], [0, 2.15, -L / 2]);
        m.rod(0x6e5a40, 0.04, [0, 0, L / 2], [0, 3.7, L / 2]);
        const rope: P3[] = [];
        for (let i = 0; i <= 8; i++) rope.push([0, y((i / 8 - 0.5) * L), (i / 8 - 0.5) * L]);
        m.add(sweep(rope, () => 0.008, 4), 0xc8b27c);
        // The basket, and its pegs.
        m.add(new THREE.CylinderGeometry(0.27, 0.21, 0.26, 14), 0xa98a54, M4(0.55, 0.13, -0.5));
        m.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), 0xf2f1ec, M4(0.55, 0.265, -0.5));
      }, parts);
    }
    case 'cove_nest':
      return one((m) => buildNest(m));
    case 'cove_paper':
      return one((m) => paperBoat(m, 0.36));
    default:
      return undefined;
  }
}

/** How far off each is drawn (m): the dinghy and the washing are landmarks from the river. */
const SEEN_M: Readonly<Record<string, number>> = { cove_hull: 320, cove_afloat: 320, cove_line: 320, cove_box: 160, cove_tablecloth: 220, cove_paper: 170, cove_nest: 90, cove_chain: 60 };

const PAPER_NEAR_M = 13;
const PAPER_MOST = 4;

/** Each frame: whose man is on the board, how high the red cloth is, and the washing in the breeze. */
export function syncCoveProp(o: THREE.Object3D, p: Prop, t: number, windMs: number, still: boolean, far = 0): void {
  // The small things are nothing to the eye from over the river, and cost no draw there.
  if (far > (SEEN_M[p.kind] ?? 110)) {
    o.visible = false;
    return;
  }
  // A paper boat is no smaller to the eye for being across the river: white on dark water is what leads to the fort.
  if (p.kind === 'cove_paper') o.scale.setScalar(Math.min(PAPER_MOST, Math.max(1, far / PAPER_NEAR_M)));
  else if (p.kind === 'cove_board') {
    const whole = p.data?.['whole'] === true;
    for (const c of o.children) if (c.name === 'whole' || c.name === 'short') c.visible = (c.name === 'whole') === whole;
  } else if (p.kind === 'cove_line') {
    const k = still ? 0 : Math.min(1, windMs / 9);
    for (const c of o.children) {
      if (c.name === 'red') {
        const r = (p.data?.['red'] as number) ?? 0;
        c.visible = r > 0.01;
        c.position.y = 0.9 + 2.75 * Math.max(0, r);
        c.rotation.z = 0.12 * k + Math.sin(t * 3.1) * 0.12 * k;
        c.rotation.y = Math.sin(t * 2.3) * 0.16 * k;
      } else if (c.name === 'washing') c.rotation.z = 0.2 * k + Math.sin(t * 2.4) * 0.13 * k;
    }
  }
}
