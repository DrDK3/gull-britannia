/** (soundstage) What stands between a sound and the ear, and what the place answers, on the real town. */
import { describe, expect, it } from 'vitest';
import { BANDSTAND } from '../../src/render/landmarks67/bandstand';
import { underRoof } from '../../src/gull/app/sound/driver';
import { ROOMS, impulse, type Room } from '../../src/gull/app/sound/fx/hall';
import { Barriers, CLEAR, DULLEST_HZ, KEPT, RAYS_A_LOOK, RAYS_BETWEEN, STREET_DB, detour, lossOf } from '../../src/gull/app/sound/stage/between';
import { ANSWERS, COMES_BACK, echoAfter, echoDb, facesAbout, roomOf } from '../../src/gull/app/sound/stage/place';
import { STILL } from '../../src/gull/app/sound/stage/scenes';
import { RECIPES } from '../../src/gull/app/sound/recipes';
import { v3 } from '../../src/gull/game/world';
import { WIRELESSES, wirelessAt } from '../../src/gull/app/sound/scoreWatch';
import { realTown } from './realtown';

const w = realTown();
const top = (e: number, n: number) => w.drawnTop(e, n);
const band = v3(BANDSTAND.at[0], BANDSTAND.at[1], 5.6);

describe('what stands between', () => {
  it('is nothing in the open, and more the deeper the way is under the roofs', () => {
    expect(lossOf(0)).toBe(CLEAR);
    let was = lossOf(0.01);
    for (const l of [0.05, 0.2, 0.8, 3, 10]) {
      const b = lossOf(l);
      expect(b.db).toBeLessThan(was.db);
      expect(b.lp).toBeLessThanOrEqual(was.lp);
      expect(b.hall).toBeGreaterThan(was.hall);
      was = b;
    }
    expect(was.db).toBeGreaterThan(STREET_DB);
    expect(was.lp).toBe(DULLEST_HZ);
  });
  it('goes by a wall as a barrier does, and forgives a thing its own roof', () => {
    const wall = (e: number) => (e > 9 && e < 11 ? 8 : 0);
    const d = detour(wall, v3(0, 0, 2), v3(20, 0, 2));
    expect(d).toBeCloseTo(2 * Math.hypot(10, 6) - 20, 0);
    expect(detour(() => 0, v3(0, 0, 2), v3(20, 0, 2))).toBe(0);
    expect(detour((e) => (e > 18 ? 4 : 0), v3(0, 0, 2), v3(20, 0, 2))).toBe(0);
  });
  it('has the band clear from the lawn and the air, and dull from behind the houses', () => {
    const heard = (e: number, n: number, h: number) => lossOf(detour(top, v3(e, n, h), band));
    // The gardens' side, twenty metres off, and from high over the river.
    const lawn = heard(band.e - 14, band.n - 14, w.drawnTop(band.e - 14, band.n - 14) + 1.5);
    const high = heard(band.e + 60, band.n + 30, 40);
    let dull = { db: 0, lp: 20000, e: 0, n: 0 };
    for (let a = 0; a < 360; a += 10) for (const d of [60, 80, 100]) {
      const e = band.e + d * Math.sin((a * Math.PI) / 180);
      const n = band.n + d * Math.cos((a * Math.PI) / 180);
      const b = heard(e, n, w.groundAt(e, n) + 1.2);
      if (b.db < dull.db) dull = { ...b, e, n };
    }
    console.log('band: lawn', lawn, 'air', high, 'dullest at 60 to 100 m', dull);
    expect(lawn.db).toBeGreaterThan(-3);
    expect(high).toBe(CLEAR);
    expect(dull.db).toBeLessThan(-8);
    expect(dull.lp).toBeLessThan(2500);
  });
  it('has each wireless clear within four metres of where it is heard from, on two sides at least, and dull behind its house', () => {
    for (const x of WIRELESSES) {
      const from = x.from ?? x;
      const at = (d: number, a: number) => {
        const e = from.e + d * Math.sin((a * Math.PI) / 180);
        const n = from.n + d * Math.cos((a * Math.PI) / 180);
        return v3(e, n, Math.max(w.groundAt(e, n), w.drawnTop(from.e, from.n), 0.2) + 1.2);
      };
      const ring = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => lossOf(detour(top, at(4, a), from)).db);
      expect(ring.filter((db) => db > -1).length, `${x.id} ${ring}`).toBeGreaterThanOrEqual(4);
      expect(w.drawnTop(from.e, from.n), x.id).toBeLessThan(from.h);
      expect(wirelessAt(at(4, 0), 0, false).id).toBe(x.id);
      expect(wirelessAt(at(4, 0), 0, false).at).toBe(from);
    }
    const pub = WIRELESSES.find((x) => x.id === 'dolphin')!;
    const behind = lossOf(detour(top, v3(pub.e + 20, pub.n, 4), pub.from!));
    expect(behind.db).toBeLessThan(-6);
  });
  it('asks a few ways at a look and never all at once, and comes round to each', () => {
    const b = new Barriers();
    b.top = top;
    const ear = v3(-300, 400, 6);
    const at = (k: number) => v3(-300 + 30 * Math.cos(k), 400 + 30 * Math.sin(k), 6);
    let most = 0;
    for (let i = 0; i < 100; i++) {
      const r0 = b.rays;
      b.look(ear, i * 0.1);
      for (let k = 0; k < 20; k++) b.of(`s${k}`, at(k), ear, i * 0.1);
      for (let k = 0; k < 5; k++) b.once(v3(-200 + k * 9, 500, 6), ear);
      most = Math.max(most, b.rays - r0);
    }
    expect(most).toBeLessThanOrEqual(RAYS_A_LOOK + RAYS_BETWEEN);
    expect(KEPT / RAYS_A_LOOK).toBeLessThan(4);
    const t0 = performance.now();
    for (let i = 0; i < 2000; i++) lossOf(detour(top, ear, at(i)));
    console.log(`a way of 30 m: ${((performance.now() - t0) / 2).toFixed(1)} µs`);
  });
});

describe('what the place answers', () => {
  it('names the kind of place, and none high up', () => {
    const s = { ...STILL, built: 0, quay: 0 };
    expect(roomOf({ ...s, indoors: 'steel' })).toBe('hull');
    expect(roomOf({ ...s, indoors: 'room' })).toBe('stone');
    expect(roomOf({ ...s, indoors: 'room' }, { open: true })).toBe('carriage');
    expect(roomOf(s, { roof: true })).toBe('shed');
    expect(roomOf({ ...s, clear: 60 })).toBe('high');
    expect(roomOf({ ...s, clear: 44 }, {}, 'high')).toBe('high');
    expect(roomOf({ ...s, clear: 44 })).not.toBe('high');
    expect(roomOf({ ...s, built: 0.8, clear: 3 })).toBe('street');
    expect(roomOf({ ...s, quay: 0.9, shore: 0.8, waterNear: 0.4, built: 0.4, clear: 3 })).toBe('quay');
    expect(roomOf({ ...s, waterNear: 1, clear: 3 })).toBe('water');
    expect(roomOf({ ...s, clear: 20 })).toBe('open');
  });
  it('finds the train shed by its roof, and nothing over the platform beyond it or the river', () => {
    let under = 0;
    for (const s of w.sceneryNear(20, 60, 200)) if (s.tag === 'roof') under += underRoof(w, v3(s.e, s.n, s.h0 - 2)) ? 1 : 0;
    expect(under).toBeGreaterThan(20);
    expect(underRoof(w, v3(-150, 400, 4))).toBe(false);
    expect(underRoof(w, v3(-396, 346, 6))).toBe(false);
  });
  it('has a call come back off the cliffs between the castles, late and quiet', () => {
    const ear = v3(585, -600, 12);
    const faces = facesAbout(top, ear);
    console.log('between the castles', faces.map((f) => `${f.d} m, ${echoDb(f.d, f.good).toFixed(1)} dB, ${echoAfter(f.at, ear, ear).toFixed(2)} s`));
    expect(faces.length).toBeGreaterThan(0);
    for (const f of faces) {
      expect(echoAfter(f.at, ear, ear)).toBeCloseTo((2 * Math.hypot(f.d, 5)) / 343, 1);
      expect(echoDb(f.d, f.good)).toBeLessThan(-10);
    }
    expect([...COMES_BACK].filter((n) => !RECIPES[n])).toEqual([]);
    expect(ANSWERS.has('street') || ANSWERS.has('hull')).toBe(false);
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) facesAbout(top, ear);
    console.log(`a look for faces: ${((performance.now() - t0) / 20).toFixed(2)} ms`);
  });
  it('gives each its own length by octave, and never the two sides against each other', () => {
    const sr = 48000;
    const rows: string[] = [];
    for (const room of Object.keys(ROOMS) as Room[]) {
      if (room === 'high') continue;
      const c = impulse(room, sr).chans;
      const rt = [250, 1000, 4000].map((f) => rt60(c[0]!, sr, f));
      let [a, b, x] = [0, 0, 0];
      for (let i = 0; i < c[0]!.length; i++) [a, b, x] = [a + c[0]![i]! ** 2, b + c[1]![i]! ** 2, x + c[0]![i]! * c[1]![i]!];
      const corr = x / Math.sqrt(a * b);
      rows.push(`${room}: ${rt.map((v) => v.toFixed(2)).join(' / ')} s; sides ${corr.toFixed(2)}`);
      const want = ROOMS[room].rt;
      expect(rt[1]!, room).toBeGreaterThan(want[1] * 0.75);
      expect(rt[1]!, room).toBeLessThan(want[1] * 1.3);
      expect(corr, room).toBeGreaterThan(-0.1);
    }
    console.log(rows.join('\n'));
  });
});

/** Schroeder's backward sum in an octave, −5 to −25 dB, doubled out to 60. */
function rt60(x: Float32Array, sr: number, f: number): number {
  const y = octave(x, sr, f);
  const back = new Float64Array(y.length);
  let s = 0;
  for (let i = y.length - 1; i >= 0; i--) back[i] = s += y[i]! ** 2;
  const at = (db: number) => back.findIndex((v) => 10 * Math.log10(v / back[0]!) < db);
  return ((at(-25) - at(-5)) / sr) * 3;
}
function octave(x: Float32Array, sr: number, f: number): Float32Array {
  const y = Float32Array.from(x);
  for (const kind of ['hp', 'lp'] as const) {
    for (let pass = 0; pass < 2; pass++) {
      const w0 = (2 * Math.PI * (kind === 'hp' ? f / Math.SQRT2 : f * Math.SQRT2)) / sr;
      const al = Math.sin(w0) / 1.414;
      const c = Math.cos(w0);
      const b0 = (kind === 'lp' ? 1 - c : 1 + c) / 2;
      const b1 = kind === 'lp' ? 1 - c : -(1 + c);
      let [x1, x2, y1, y2] = [0, 0, 0, 0];
      for (let i = 0; i < y.length; i++) {
        const v = y[i]!;
        const o = (b0 * v + b1 * x1 + b0 * x2 + 2 * c * y1 - (1 - al) * y2) / (1 + al);
        [x2, x1, y2, y1] = [x1, v, y1, o];
        y[i] = o;
      }
    }
  }
  return y;
}
