/**
 * Gull Britannia: (roofs12, H-5) a hipped roof over an outline with an inner corner. The rule for a plain house (hipRidge,
 * src/render/dart.ts) lays one straight ridge down the middle of the outline and runs every eave to it: over an L or a T the
 * slopes on the wings' inner walls then stand on end, or lean out over the yard. Here each range has its own ridge, a hip at
 * each outer corner and a valley at each inner one, all at one pitch: the roof a carpenter cuts, which is the outline's
 * straight skeleton (the eaves drawn inwards at an even pace; where they meet is a hip, a valley or a ridge).
 *
 * Plan geometry only: no three.js, no randomness. The walls, the eaves and the outline are the caller's, unchanged.
 */

export type P2 = readonly [number, number];

/** A corner of the roof on the plan: where, and how far in from the eaves (its height is that times the pitch's tangent). */
export interface RoofNode {
  at: [number, number];
  in: number;
}
/** The slope over one wall of the outline: wall `edge` runs from corner `edge` to the next, and `nodes` starts with those two. */
export interface RoofFace {
  edge: number;
  nodes: number[];
}
export interface HipRoof {
  /** The first ones are the outline's corners, in its order; the rest are the skeleton's. */
  nodes: RoofNode[];
  faces: RoofFace[];
  /** Its level ridges (pairs of nodes), longest first. */
  ridges: [number, number][];
  /** How far in the highest point is (m): half the width of the widest range. */
  most: number;
}

interface Line {
  /** Unit normal into the house, and its offset: a point is `x·n − c` metres in. */
  nx: number;
  ny: number;
  c: number;
}
interface Mover {
  /** The walls it runs between: the one before it round the outline and the one after. */
  l: number;
  r: number;
  /** Where it is at the inset `t0`, and how it moves for each metre of inset. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  t0: number;
  from: number;
}

const area2 = (ring: readonly P2[]): number => ring.reduce((a, p, i) => a + p[0] * ring[(i + 1) % ring.length]![1] - ring[(i + 1) % ring.length]![0] * p[1], 0);

/** Has the outline (counter-clockwise) an inner corner that a roof must turn: more than `deg` degrees back, both its walls 0.3 m or more? */
export function innerCorner(ring: readonly P2[], deg = 12): boolean {
  const s = Math.sin((deg * Math.PI) / 180);
  return ring.some((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length]!;
    const b = ring[(i + 1) % ring.length]!;
    const [ux, uy, vx, vy] = [p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]];
    const [lu, lv] = [Math.hypot(ux, uy), Math.hypot(vx, vy)];
    return lu > 0.3 && lv > 0.3 && ux * vy - uy * vx < -s * lu * lv;
  });
}

/** The roof over a counter-clockwise outline, or undefined where it cannot be worked (the caller then keeps what it had). */
export function hipSkeleton(ring: readonly P2[]): HipRoof | undefined {
  // Two events at one instant (a square, a symmetrical T) can leave a face unclosed: a millimetre's nudge parts them.
  for (let k = 0; k < 6; k++) {
    const nudged = k === 0 ? ring : ring.map((p, i): P2 => [p[0] + 0.0012 * k * Math.sin(i * 2.4 + k), p[1] + 0.0012 * k * Math.cos(i * 1.7 + k * 2)]);
    const roof = work(nudged);
    if (roof) {
      ring.forEach((p, i) => (roof.nodes[i]!.at = [p[0], p[1]]));
      return roof;
    }
  }
  return undefined;
}

function work(ring: readonly P2[]): HipRoof | undefined {
  const n = ring.length;
  if (n < 3 || !(area2(ring) > 0.5)) return undefined;
  const lines: Line[] = ring.map((p, i) => {
    const q = ring[(i + 1) % n]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = -(q[1] - p[1]) / l;
    const ny = (q[0] - p[0]) / l;
    return { nx, ny, c: nx * p[0] + ny * p[1] };
  });
  const nodes: RoofNode[] = ring.map((p) => ({ at: [p[0], p[1]], in: 0 }));
  const node = (x: number, y: number, t: number): number => {
    for (let i = n; i < nodes.length; i++) if (Math.hypot(nodes[i]!.at[0] - x, nodes[i]!.at[1] - y) < 0.004 && Math.abs(nodes[i]!.in - t) < 0.01) return i;
    nodes.push({ at: [x, y], in: t });
    return nodes.length - 1;
  };
  /** The roof's lines: from node to node, and the two slopes that meet there. */
  const arcs: { a: number; b: number; l: number; r: number }[] = [];
  const arc = (a: number, b: number, l: number, r: number) => {
    if (a !== b && l !== r) arcs.push({ a, b, l, r });
  };
  const mover = (l: number, r: number, x: number, y: number, t0: number, from: number): Mover => {
    const [A, B] = [lines[l]!, lines[r]!];
    const k = 1 + A.nx * B.nx + A.ny * B.ny;
    // (Two walls that face each other: it runs along the ridge between them, and `run` meets that case first.)
    return { l, r, x, y, vx: k < 1e-7 ? NaN : (A.nx + B.nx) / k, vy: k < 1e-7 ? NaN : (A.ny + B.ny) / k, t0, from };
  };
  const where = (m: Mover, t: number): [number, number] => [m.x + m.vx * (t - m.t0), m.y + m.vy * (t - m.t0)];

  const loops: Mover[][] = [ring.map((p, i) => mover((i + n - 1) % n, i, p[0], p[1], 0, i))];
  if (loops[0]!.some((m) => Number.isNaN(m.vx))) return undefined;
  let budget = 40 * n;
  while (loops.length) {
    const loop = loops.pop()!;
    let now = Math.max(...loop.map((m) => m.t0));
    for (;;) {
      if (budget-- < 0) return undefined;
      if (loop.length < 3) {
        // What is left has closed on itself: a ridge between its two ends.
        if (loop.length === 2) {
          const [a, b] = loop as [Mover, Mover];
          const [p, q] = [Number.isNaN(a.vx) ? ([a.x, a.y] as const) : where(a, now), Number.isNaN(b.vx) ? ([b.x, b.y] as const) : where(b, now)];
          const [i, j] = [node(p[0], p[1], now), node(q[0], q[1], now)];
          arc(a.from, i, a.l, a.r);
          arc(b.from, j, b.l, b.r);
          arc(i, j, a.r, b.r);
        }
        break;
      }
      // A corner between two walls that face each other: the ridge runs back to the nearer of its neighbours.
      const spike = loop.findIndex((m) => Number.isNaN(m.vx));
      if (spike >= 0) {
        const m = loop[spike]!;
        const prev = (spike + loop.length - 1) % loop.length;
        const next = (spike + 1) % loop.length;
        const [A, B] = [loop[prev]!, loop[next]!];
        if (Number.isNaN(A.vx) || Number.isNaN(B.vx)) return undefined;
        const [pa, pb] = [where(A, now), where(B, now)];
        const back = Math.hypot(pa[0] - m.x, pa[1] - m.y) <= Math.hypot(pb[0] - m.x, pb[1] - m.y);
        const [N, p] = back ? [A, pa] : [B, pb];
        const id = node(p[0], p[1], now);
        arc(m.from, id, m.l, m.r);
        arc(N.from, id, N.l, N.r);
        const made = back ? mover(A.l, m.r, p[0], p[1], now, id) : mover(m.l, B.r, p[0], p[1], now, id);
        loop[spike] = made;
        loop.splice(back ? prev : next, 1);
        continue;
      }
      // The next thing to happen: a wall's eave shrinks to nothing, or an inner corner runs into a wall across the house.
      let at = Infinity;
      let shut = -1;
      let split: { m: number; e: number } | undefined;
      for (let i = 0; i < loop.length; i++) {
        const a = loop[i]!;
        const b = loop[(i + 1) % loop.length]!;
        const L = lines[a.r]!;
        const [dx, dy] = [L.ny, -L.nx];
        const [pa, pb] = [where(a, now), where(b, now)];
        const long = (pb[0] - pa[0]) * dx + (pb[1] - pa[1]) * dy;
        const pace = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy;
        const t = long <= 1e-7 ? now : pace < -1e-9 ? now - long / pace : Infinity;
        if (t < at) [at, shut, split] = [t, i, undefined];
      }
      for (let i = 0; i < loop.length; i++) {
        const m = loop[i]!;
        const [A, B] = [lines[m.l]!, lines[m.r]!];
        if (A.nx * B.ny - A.ny * B.nx > -1e-6) continue; // only an inner corner cuts the house in two
        const p = where(m, now);
        for (let j = 0; j < loop.length; j++) {
          const a = loop[j]!;
          const b = loop[(j + 1) % loop.length]!;
          if (a === m || b === m) continue;
          const L = lines[a.r]!;
          const gap = p[0] * L.nx + p[1] * L.ny - L.c - now; // how far in from that wall's eave it is
          const pace = m.vx * L.nx + m.vy * L.ny - 1;
          if (gap < -1e-6 || pace > -1e-9) continue;
          const t = now + Math.max(0, gap) / -pace;
          if (t >= at - 1e-9) continue;
          const [q, pa, pb] = [where(m, t), where(a, t), where(b, t)];
          const [dx, dy] = [L.ny, -L.nx];
          if ((q[0] - pa[0]) * dx + (q[1] - pa[1]) * dy < -1e-6 || (pb[0] - q[0]) * dx + (pb[1] - q[1]) * dy < -1e-6) continue;
          [at, shut, split] = [t, -1, { m: i, e: j }];
        }
      }
      if (!Number.isFinite(at)) return undefined;
      now = Math.max(now, at);
      if (split) {
        const m = loop[split.m]!;
        const p = where(m, now);
        const id = node(p[0], p[1], now);
        arc(m.from, id, m.l, m.r);
        const wall = loop[split.e]!.r;
        const from = (i: number, j: number): Mover[] => {
          const out: Mover[] = [];
          for (let k = i; ; k = (k + 1) % loop.length) {
            out.push(loop[k]!);
            if (k === j) return out;
          }
        };
        const len = loop.length;
        loops.push([mover(m.l, wall, p[0], p[1], now, id), ...from((split.e + 1) % len, (split.m + len - 1) % len)]);
        loops.push([mover(wall, m.r, p[0], p[1], now, id), ...from((split.m + 1) % len, split.e)]);
        break;
      }
      const a = loop[shut]!;
      const j = (shut + 1) % loop.length;
      const b = loop[j]!;
      const [pa, pb] = [where(a, now), where(b, now)];
      const p = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2] as const;
      const id = node(p[0], p[1], now);
      arc(a.from, id, a.l, a.r);
      arc(b.from, id, b.l, b.r);
      loop[shut] = mover(a.l, b.r, p[0], p[1], now, id);
      loop.splice(j, 1);
    }
  }

  // Each wall's slope: its eave, and the roof's lines round it, end to end.
  const faces: RoofFace[] = [];
  let sum = 0;
  for (let e = 0; e < n; e++) {
    const left = arcs.filter((x) => x.l === e || x.r === e);
    const chain = [e, (e + 1) % n];
    while (chain[chain.length - 1] !== e) {
      const end = chain[chain.length - 1]!;
      const i = left.findIndex((x) => x.a === end || x.b === end);
      if (i < 0) return undefined;
      const [x] = left.splice(i, 1);
      chain.push(x!.a === end ? x!.b : x!.a);
    }
    chain.pop();
    if (left.length || chain.length < 3) return undefined;
    const L = lines[e]!;
    for (const k of chain) if (Math.abs(nodes[k]!.at[0] * L.nx + nodes[k]!.at[1] * L.ny - L.c - nodes[k]!.in) > 0.02) return undefined;
    const a = area2(chain.map((k) => nodes[k]!.at)) / 2;
    if (a < -1e-4) return undefined;
    sum += a;
    faces.push({ edge: e, nodes: chain });
  }
  if (Math.abs(sum - area2(ring) / 2) > 0.001 * sum + 0.02) return undefined;
  const long = ([a, b]: readonly [number, number]) => Math.hypot(nodes[a]!.at[0] - nodes[b]!.at[0], nodes[a]!.at[1] - nodes[b]!.at[1]);
  const ridges = arcs.filter((x) => x.a >= n && x.b >= n && Math.abs(nodes[x.a]!.in - nodes[x.b]!.in) < 0.03 * long([x.a, x.b])).map((x): [number, number] => [x.a, x.b]).sort((p, q) => long(q) - long(p));
  return { nodes, faces, ridges, most: Math.max(...nodes.map((x) => x.in)) };
}
