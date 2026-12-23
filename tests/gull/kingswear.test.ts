/** Kingswear as in June 1967 (agent kingswear; docs/1967/kingswear.md), built without a browser on the real map data. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { STATION_LINE } from '../../src/gull/game/m6route';
import { features1967 } from '../../src/gull/view/era1967';
import { landmarkFor } from '../../src/render/landmarks';
import { buildLandmarks67 } from '../../src/render/landmarks67';
import { HEAD_F, SILL_F } from '../../src/render/fabric/streetFit';
import { ALOFT, FOOTBRIDGE, POSTS, SIGNAL_BOX, SIGNALS, boardFoot } from '../../src/render/landmarks67/kingswearYard';
import { KINGSWEAR_ROOFS, SIDINGS, inside } from '../../src/render/layout67/plan';
import { TrackProfile, WATERHEAD_BRIDGE, trackGround } from '../../src/render/railway';
import { Railway, pathPoint } from '../../src/sim/env/railway';

const raw = JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures;
const f = features1967(raw);
const ground = () => 3.8;

/** Every track's middle line at Kingswear: today's lines kept for 1967 and the yard's sidings. */
const tracks: (readonly (readonly [number, number])[])[] = [...f.railway!.lines.map((l) => l.line), ...SIDINGS.map((s) => s.line)];
function toTrack(e: number, n: number, lines = tracks): number {
  let best = Infinity;
  for (const l of lines) {
    for (let i = 1; i < l.length; i++) {
      const [ae, an] = l[i - 1]!;
      const [be, bn] = l[i]!;
      const de = be - ae;
      const dn = bn - an;
      const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
      best = Math.min(best, Math.hypot(e - ae - de * t, n - an - dn * t));
    }
  }
  return best;
}

describe('Kingswear in 1967', () => {
  const lm = buildLandmarks67({ buildings: f.buildings, railway: f.railway, ferries: f.ferries, ground, train: false });

  it('stands the signal box between the running lines, clear of every track', () => {
    const t = (SIGNAL_BOX.bearing * Math.PI) / 180;
    for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) {
      const e = SIGNAL_BOX.e + Math.sin(t) * u * (SIGNAL_BOX.length / 2) + Math.cos(t) * v * (SIGNAL_BOX.width / 2);
      const n = SIGNAL_BOX.n + Math.cos(t) * u * (SIGNAL_BOX.length / 2) - Math.sin(t) * v * (SIGNAL_BOX.width / 2);
      // A carriage is 2.9 m wide: 1.45 m from its middle, and room to pass.
      expect(toTrack(e, n), `${e.toFixed(1)}, ${n.toFixed(1)}`).toBeGreaterThan(2.3);
    }
  });

  it('stands the footbridge’s trestles and stair foot clear of every track and of File 6’s last train', () => {
    const { a, b } = FOOTBRIDGE;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const station = STATION_LINE.pts.map((p) => [p.e, p.n] as const);
    for (const s of FOOTBRIDGE.trestles) {
      const e = a[0] + ((b[0] - a[0]) * s) / L;
      const n = a[1] + ((b[1] - a[1]) * s) / L;
      expect(toTrack(e, n), `trestle at ${s}`).toBeGreaterThan(3.5);
      expect(toTrack(e, n, [station]), `trestle at ${s}, File 6`).toBeGreaterThan(3.5);
    }
    expect(toTrack(...FOOTBRIDGE.stairTo)).toBeGreaterThan(3);
    // Its deck clears a carriage on the yard (rails about 4.1 m ODN, a carriage 4 m high).
    expect(FOOTBRIDGE.deck).toBeGreaterThan(4.1 + 4.3);
  });

  it('puts each signal post beside a track, not on one, and lists every post it draws', () => {
    for (const s of SIGNALS) {
      const d = toTrack(s.e, s.n);
      expect(d, s.id).toBeGreaterThan(1.7);
      expect(d, s.id).toBeLessThan(4);
    }
    expect(POSTS.filter((p) => p.what.startsWith('signal')).length).toBe(SIGNALS.length);
    expect(POSTS.length).toBeGreaterThanOrEqual(SIGNALS.length + 5);
    for (const p of POSTS) {
      expect(p.height, p.what).toBeGreaterThan(2);
      expect(toTrack(p.e, p.n), p.what).toBeGreaterThan(1.7);
      // At its drawn thickness: nothing here is thicker than the water crane's column.
      expect(p.radius, p.what).toBeLessThanOrEqual(0.3);
    }
    // The bracket's dolls stand on the bracket, above a train's roof (4 m over the rails), one for each arm.
    const home = SIGNALS.find((s) => s.arms > 1)!;
    expect(ALOFT.length).toBe(home.arms);
    for (const d of ALOFT) {
      expect(d.ground - ground(), d.what).toBeGreaterThan(4.2);
      expect(Math.hypot(d.e - home.e, d.n - home.n), d.what).toBeLessThan(1.5);
    }
  });

  it('carries the track over Waterhead Creek on the bridge’s deck', () => {
    const r = new Railway(f.railway!);
    // The creek's bed is near datum; the track's formation over the bridge stays at the deck.
    const creek = (e: number, n: number) => (n > 362 && n < 392 ? 0.3 : 3.9);
    const prof = new TrackProfile(r.main!, trackGround(creek));
    let lowest = Infinity;
    for (let s = 0; s < r.main!.length; s += 1) {
      const p = pathPoint(r.main!, s);
      if (p.n > WATERHEAD_BRIDGE.n0 + 4 && p.n < WATERHEAD_BRIDGE.n1 - 4) lowest = Math.min(lowest, prof.at(s));
    }
    expect(lowest).toBeGreaterThan(WATERHEAD_BRIDGE.formation + 0.2);
  });

  it('draws St Thomas’s as itself, and boards on both inns', () => {
    expect(f.buildings.filter((b) => landmarkFor(b.r)?.id === 'st-thomas-kingswear').length).toBe(1);
    expect(lm.stats.modelled).toEqual(expect.arrayContaining(['ship inn', 'steam packet inn']));
  });

  it('hangs each inn’s board on a wall that can be seen', () => {
    // The Ship Inn's first board went on its north-east wall, which is a party wall inside the next house.
    for (const name of ['SHIP INN', 'STEAM PACKET INN']) {
      const at = lm.stats.boards.find((x) => x.text === name);
      expect(at, name).toBeDefined();
      // A point 1.5 m in front of the board stands in the open.
      expect(f.buildings.some((b) => inside(b.r, at!.e, at!.n)), name).toBe(false);
    }
  });

  it('puts a name board in the blank band between two rows of windows', () => {
    // The board on the corner house at the foot of Fore Street (once taken for the Steam Packet) lay across its
    // windows: it hung 3 m above the building's lowest corner, and the house's storeys are counted from its street.
    for (const datum of [5.2, 7.1, 13.7]) {
      for (const storey of [2.4, 2.8, 3.1]) {
        for (const ground of [datum - 5.3, datum - 2.5, datum - 0.4, datum + 0.3]) {
          const lines = { datum, storey, eaves: datum + 2.6 * storey };
          const y = boardFoot(lines, ground);
          if (y === undefined) continue;
          expect(y).toBeGreaterThanOrEqual(ground + 2.2);
          expect(y + 0.62).toBeLessThanOrEqual(lines.eaves - 0.1);
          for (let k = -4; k < 4; k++) {
            const sill = datum + (k + SILL_F) * storey;
            const head = datum + (k + HEAD_F) * storey;
            expect(y + 0.62 <= sill || y >= head, `datum ${datum} storey ${storey} ground ${ground} row ${k}`).toBe(true);
          }
        }
      }
    }
    // A two-storey house on level ground takes it between the ground floor's heads and the first floor's sills.
    const y = boardFoot({ datum: 5, storey: 2.8, eaves: 11 }, 5);
    expect(y).toBeGreaterThan(5 + HEAD_F * 2.8);
    expect(y! + 0.62).toBeLessThan(5 + (1 + SILL_F) * 2.8);
    // That corner house as the town draws it: storeys from Fore Street behind it (9.4 m), the pavement in front at 5.6 m.
    // The board goes between the two rows of windows on that front, the upper of which is the datum's own.
    const sp = boardFoot({ datum: 9.4, storey: 2.8, eaves: 12.3 }, 5.58);
    expect(sp).toBeGreaterThan(9.4 - 2.8 + HEAD_F * 2.8);
    expect(sp! + 0.62).toBeLessThan(9.4 + SILL_F * 2.8);
  });

  it('roofs the terraces without taking a building out or renumbering one', () => {
    const plain = raw.buildings.length;
    expect(f.buildings.length).toBeLessThan(plain);
    for (const x of KINGSWEAR_ROOFS) {
      const b = f.buildings.find((y) => inside(y.r, x.at[0], x.at[1]));
      expect(b, x.what).toBeDefined();
      expect(b!.s, x.what).toBe('g');
      expect(b!.e!, x.what).toBeLessThan(b!.t);
      // The same top as today's data.
      const today = raw.buildings.find((y) => inside(y.r, x.at[0], x.at[1]))!;
      expect(b!.t).toBe(today.t);
    }
    // Numbers: every kept building's k is the same as without the roofs (they only change shape).
    const ks = f.buildings.map((b) => b.k);
    expect(new Set(ks).size).toBe(ks.length);
  });
});
