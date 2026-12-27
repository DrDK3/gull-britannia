import { describe, expect, it } from 'vitest';
import { panAt } from '../../src/gull/app/sound/fx/mix';
import { hearJet } from '../../src/gull/app/sound/fx/jets';
import { BEHIND_SHELF_DB, EAR_MOST_M, SIZE_M, aboutEar, aboutHead, earOf, endsOf, placeFor, whereSaid, type Ear } from '../../src/gull/app/sound/stage/ear';
import { LOOPS } from '../../src/gull/app/sound/recipes';

const DEG = Math.PI / 180;
const ME: Ear = { at: { e: 10, n: 20, h: 5 }, yaw: 0, pitch: 0 };
const from = (bearing: number, up: number, d: number) => ({ e: 10 + Math.sin(bearing * DEG) * Math.cos(up * DEG) * d, n: 20 + Math.cos(bearing * DEG) * Math.cos(up * DEG) * d, h: 5 + Math.sin(up * DEG) * d });

describe('the ear', () => {
  it('is between the eye and the gull, and never far from the eye', () => {
    const eye = { e: 0, n: 0, h: 10 };
    expect(earOf(eye, { e: 0, n: 1, h: 0 }, { e: 0, n: 6, h: 10 }).at.n).toBeCloseTo(3);
    expect(earOf(eye, { e: 0, n: 1, h: 0 }, { e: 0, n: 200, h: 10 }).at.n).toBeCloseTo(EAR_MOST_M);
    expect(earOf(eye, { e: 0, n: 1, h: 0 }).at).toEqual(eye);
    expect(earOf(eye, { e: 0, n: 1, h: 0 }, eye).at).toEqual(eye);
  });
  it('faces as the picture does, up and down too, and keeps its bearing looking straight down', () => {
    const eye = { e: 0, n: 0, h: 10 };
    expect(earOf(eye, { e: 1, n: 0, h: 0 }).yaw).toBeCloseTo(Math.PI / 2);
    expect(earOf(eye, { e: 1, n: 0, h: -1 }).pitch).toBeCloseTo(-Math.PI / 4);
    expect(earOf(eye, { e: 0.001, n: 0, h: -1 }, undefined, 2).yaw).toBe(2);
  });
  it('knows ahead, right, over and behind, whichever way it looks', () => {
    const a = aboutEar(from(0, 0, 30), ME);
    expect([a.x, a.y, a.z].map((v) => Math.round(v * 100) / 100 + 0)).toEqual([0, 0, -1]);
    expect(aboutEar(from(90, 0, 30), ME).x).toBeCloseTo(1);
    expect(aboutEar(from(0, 90, 30), ME).y).toBeCloseTo(1);
    expect(aboutEar(from(180, 0, 30), ME).z).toBeCloseTo(1);
    // In a dive what is straight below is ahead.
    expect(aboutEar(from(0, -60, 30), { ...ME, pitch: -60 * DEG }).z).toBeCloseTo(-1);
    for (const yaw of [0, 1, 4]) for (const pitch of [-1, 0, 0.7]) expect(Math.hypot(...(({ x, y, z }) => [x, y, z] as const)(aboutHead(3, -4, 12, yaw, pitch)))).toBeCloseTo(1);
  });
});

describe('a place by how the player listens', () => {
  const side = (b: number, up: number, d: number) => (Math.atan2(placeFor('speakers', aboutEar(from(b, up, d), ME)).x, -placeFor('speakers', aboutEar(from(b, up, d), ME)).z) * 2) / Math.PI;
  it('on speakers is where the approved mix had it, on the level', () => {
    for (let b = 0; b < 360; b += 15) for (const d of [2, 6, 40]) expect(side(b, 0, d)).toBeCloseTo(panAt(b * DEG, 0, d), 5);
  });
  it('on speakers is duller behind, brighter overhead, and in neither side there', () => {
    const at = (b: number, up: number) => placeFor('speakers', aboutEar(from(b, up, 30), ME));
    expect(Math.abs(at(0, 0).db) + Math.abs(at(0, 0).shelf)).toBe(0);
    expect(at(180, 0).shelf).toBeCloseTo(BEHIND_SHELF_DB);
    expect(at(180, 0).db).toBeLessThan(-1);
    expect(at(90, 85).shelf).toBeGreaterThan(3);
    expect(Math.abs(side(90, 85, 30))).toBeLessThan(0.1);
    expect(at(90, -85).shelf).toBeLessThan(-2);
  });
  it('on headphones is all the way round, and does not jump at the ear', () => {
    for (const b of [0, 90, 180, 270]) {
      const p = placeFor('headphones', aboutEar(from(b, 0, 30), ME));
      expect(p.x).toBeCloseTo(Math.sin(b * DEG));
      expect(p.z).toBeCloseTo(-Math.cos(b * DEG));
    }
    let was = placeFor('headphones', aboutHead(-0.3, 0.3, 0, 0, 0));
    for (let e = -0.3; e <= 0.3; e += 0.02) {
      const p = placeFor('headphones', aboutHead(e, 0.3, 0, 0, 0));
      expect(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)).toBeLessThan(0.1);
      was = p;
    }
  });
  it('for one ear is nowhere', () => expect(placeFor('one', aboutEar(from(90, 20, 30), ME))).toEqual({ x: 0, y: 0, z: -1, db: 0, shelf: 0 }));
});

describe('a large thing', () => {
  it('fills the angle its size does, and never more than a third of the way round', () => {
    const wide = (d: number, size = 40) => {
      const [a, b] = endsOf(from(30, 0, d), size, ME).map((p) => aboutEar(p, ME));
      return Math.acos(a!.x * b!.x + a!.y * b!.y + a!.z * b!.z) / DEG;
    };
    expect(wide(200)).toBeCloseTo(11.4, 0);
    expect(wide(40)).toBeCloseTo(53, 0);
    expect(wide(3)).toBeLessThan(125);
    const [l, r] = endsOf(from(0, 90, 20), 20, ME);
    expect(aboutEar(l, ME).x).toBeLessThan(0);
    expect(aboutEar(r, ME).x).toBeGreaterThan(0);
  });
  it('is one of the beds', () => expect(Object.keys(SIZE_M).filter((k) => !LOOPS[k])).toEqual([]));
});

describe('where a caption says it is', () => {
  it('says nothing for what is ahead', () => {
    const said = (b: number, up: number) => whereSaid(aboutEar(from(b, up, 30), ME));
    expect([said(0, 0), said(180, 0), said(-90, 0), said(90, 0), said(0, 80), said(0, -80)]).toEqual(['', 'behind you', 'to your left', 'to your right', 'overhead', 'below you']);
  });
});

describe('a jet over the head', () => {
  it('goes from ahead, over, to behind', () => {
    const j = (s: number) => hearJet({ key: 'a', at: { e: 10, n: 420 - 110 * s, h: 44 }, vel: { e: 0, n: -110, h: 0 }, type: 'mig21' }, ME.at, 0);
    const at = (s: number) => {
      const f = j(s).from;
      return aboutHead(f.e, f.n, f.h, 0, 0);
    };
    expect(at(0).z).toBeLessThan(-0.9);
    expect(Math.max(...[3, 3.3, 3.6, 3.9, 4.2].map((s) => at(s).y))).toBeGreaterThan(0.9);
    expect(at(8).z).toBeGreaterThan(0.9);
  });
});
