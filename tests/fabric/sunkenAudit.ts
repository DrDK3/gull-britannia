/**
 * Sunken houses, counted by house (agent ways; the owner, 16 December 2026: "Please check for 'sunken houses' and
 * correct"). The buildings pass of src/render/dart.ts is built headless (facadeAudit.ts `buildTown`) and every wall it
 * drew is read against the ground as the terrain draws it, half a metre out from the wall (`feetInput`: the town grid's
 * triangles, snapped to the walls). A house is sunken when, on any wall of 3 m or more:
 *
 * - a **door** is drawn and the ground before it (its middle and jambs; platforms) is more than 0.1 m over its ground floor (the wall's
 *   datum, where its storeys are counted from) and over the ground the wall was drawn for;
 * - the ground anywhere along it stands more than 0.3 m over the ground the wall was drawn for (`aGround`, which the
 *   facade shader keeps every window's **sill** and every door clear of): the turf over what is drawn as clear of it;
 * - less than 1.8 m of it **shows** between the ground and the eaves anywhere along it.
 *
 * Each house is reported once, by its worst wall: how far the drawn ground stands over the ground its wall was drawn
 * for (`over`), and how little of a wall shows (`shows`). Walls with a road or a pavement before them are read too: a house under a road's bank
 * is the commonest case. Read for what each thing is; nothing here changes the town.
 */
import type { Built, Piece } from './facadeAudit';
import type { RealTown } from './realData';
import { drawnGroundOf, inPlay } from './wayAudit';
import { baysFor } from '../../src/render/fabric/bays';

export interface Sunken {
  num: number;
  e: number;
  n: number;
  /** The worst: metres of drawn ground over the ground its wall was drawn for (positive: the turf over it). */
  over: number;
  /** The least of any wall that shows over the ground (m). */
  shows: number;
  door: boolean;
  sill: boolean;
  low: boolean;
  /** The wall's middle and the way it faces (e, n), for a picture. */
  wall: { e: number; n: number; oe: number; on: number };
}

function inRing(r: readonly (readonly [number, number])[], e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ei, ni] = r[i]!;
    const [ej, nj] = r[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
}

/**
 * (platforms) The ground the wall was drawn for at `s` m along it: the quad's own, between its ends. A run of wall is
 * drawn in quads between the points of the ground's profile along it (src/render/dart.ts `faceProfile`), and read as a
 * straight line from the run's first end to its last it put a wall that follows a knee in the hill 2 m under its turf.
 */
function ownGround(p: Piece, s: number, f: number): number {
  for (const q of p.quads) {
    if (q.ga === undefined || q.gb === undefined) break;
    const sa = Math.hypot(q.a[0] - p.p0[0], q.a[1] - p.p0[1]);
    const sb = Math.hypot(q.b[0] - p.p0[0], q.b[1] - p.p0[1]);
    if (s >= sa - 1e-6 && s <= sb + 1e-6) return q.ga + ((q.gb - q.ga) * (s - sa)) / (sb - sa || 1);
  }
  return p.g0 + (p.g1 - p.g0) * f;
}

export function sunkenHouses(b: Built, t: RealTown): Sunken[] {
  const ground = drawnGroundOf(t);
  const idx = new Map<string, Built['jobs'][number][]>();
  for (const j of b.jobs) {
    const es = j.ring.map((p) => p[0]);
    const ns = j.ring.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...es) / 20); i <= Math.floor(Math.max(...es) / 20); i++) for (let k = Math.floor(Math.min(...ns) / 20); k <= Math.floor(Math.max(...ns) / 20); k++) {
      const key = `${i},${k}`;
      (idx.get(key) ?? idx.set(key, []).get(key)!).push(j);
    }
  }
  const jobAt = (e: number, n: number) => (idx.get(`${Math.floor(e / 20)},${Math.floor(n / 20)}`) ?? []).find((j) => inRing(j.ring, e, n));
  // handoff: (level12) a level row's houses (Terrace.stand) stand where their one long house stood, and are counted as it was: once.
  const rowOf = new Map(b.houses.filter((h) => h.stand).map((h) => [h.num, h.idx]));
  const by = new Map<Built['jobs'][number] | number, Sunken>();
  for (const p of b.pieces as Piece[]) {
    const L = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]);
    if (L < 3) continue;
    const me = (p.p0[0] + p.p1[0]) / 2;
    const mn = (p.p0[1] + p.p1[1]) / 2;
    if (!inPlay(me, mn)) continue;
    const ue = (p.p1[0] - p.p0[0]) / L;
    const un = (p.p1[1] - p.p0[1]) / L;
    // Outward: right of the wall's run (the rings are wound counter-clockwise; facadeAudit reads the same side).
    let oe = un;
    let on = -ue;
    let job = jobAt(me - oe * 0.4, mn - on * 0.4);
    if (!job) {
      job = jobAt(me + oe * 0.4, mn + on * 0.4);
      if (!job) continue;
      [oe, on] = [-oe, -on];
    }
    // Not a wall with another building straight against it (a party wall).
    if (jobAt(me + oe * 0.6, mn + on * 0.6)) continue;
    let over = -Infinity;
    let shows = Infinity;
    for (let s = 0.25; s <= L - 0.25 + 1e-6; s += 0.5) {
      const f = s / L;
      const e = p.p0[0] + ue * s + oe * 0.5;
      const n = p.p0[1] + un * s + on * 0.5;
      const g = ground(e, n);
      const top = p.top0 + (p.top1 - p.top0) * f;
      const own = ownGround(p, s, f);
      over = Math.max(over, g - own);
      shows = Math.min(shows, top - g);
    }
    // (platforms) A door is under the ground where the ground before it, at its middle or either jamb, stands more than
    // 0.1 m over its threshold (the datum) and over the ground the wall was drawn for. (It read the wall's middle
    // fifth, door or none there: a house raised onto its hill was given a door at its low end and counted for its
    // high middle.) The run's bays as the shader counts them (baysFor, src/render/fabric/bays.ts).
    let door = false;
    if (p.doors > 0 && Math.abs(p.u1 - p.u0) > 1e-6) {
      const { n: bays, w } = baysFor(p.len);
      for (let k = 0; k < Math.min(bays, 23) && !door; k++) {
        if (Math.floor(p.doors / 2 ** k) % 2 === 0) continue;
        const uc = (k + 0.5) * w;
        if (uc < Math.min(p.u0, p.u1) || uc > Math.max(p.u0, p.u1)) continue;
        const sc = ((uc - p.u0) / (p.u1 - p.u0)) * L;
        for (const d of [-0.45, 0, 0.45]) {
          const s = Math.min(L, Math.max(0, sc + d));
          const g = ground(p.p0[0] + ue * s + oe * 0.5, p.p0[1] + un * s + on * 0.5);
          if (g - Math.max(p.datum, ownGround(p, s, s / L)) > 0.1) door = true;
        }
      }
    }
    // (platforms) A blank wall (a party wall with no neighbour drawn against it: no windows, no door) has nothing drawn
    // clear of the ground: the turf up its foot is a house built into its slope, and only how little of it shows counts.
    const sillUnder = p.flag !== 0 && over > 0.3;
    const low = shows < 1.8;
    if (!door && !sillUnder && !low) continue;
    const it = rowOf.get(job.num) ?? job;
    const prev = by.get(it);
    const ce = job.ring.reduce((a, q) => a + q[0], 0) / job.ring.length;
    const cn = job.ring.reduce((a, q) => a + q[1], 0) / job.ring.length;
    if (!prev) by.set(it, { num: job.num, e: Math.round(ce * 10) / 10, n: Math.round(cn * 10) / 10, over, shows, door, sill: sillUnder, low, wall: { e: me, n: mn, oe, on } });
    else {
      if (over > prev.over) {
        prev.over = over;
        prev.wall = { e: me, n: mn, oe, on };
      }
      prev.shows = Math.min(prev.shows, shows);
      prev.door ||= door;
      prev.sill ||= sillUnder;
      prev.low ||= low;
    }
  }
  return [...by.values()].map((s) => ({ ...s, over: Math.round(s.over * 100) / 100, shows: Math.round(s.shows * 100) / 100 })).sort((a, b) => b.over - a.over);
}

export function sunkenCounts(l: Sunken[]): Record<string, number> {
  return {
    houses: l.length,
    'a door under the ground': l.filter((s) => s.door).length,
    'the turf over what is drawn clear of it': l.filter((s) => s.sill).length,
    'under 1.8 m showing': l.filter((s) => s.low).length,
    'the turf 1 m or more over it': l.filter((s) => s.over >= 1).length,
  };
}
