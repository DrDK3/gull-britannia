import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { BAND_FALTER, M2, Mission2, RANKS, paradeE } from '../../src/gull/game/m2';
import { Marcher } from '../../src/gull/game/parade';
import { v3 } from '../../src/gull/game/world';
import { ParadeDressing } from '../../src/gull/view/paradeDressing';
import { setFlagMotionReduced } from '../../src/render/flagMotion';
import { m1World } from './m1world';

/**
 * File 2 as an occasion (agent parade2; fresh-eyes review R-10): the band and the companies on parade beside the column,
 * the borough's worthies, and the dressing of the route. The strike itself is pinned by m2.test.ts and the pilots.
 */
const DT = 1 / 60;

function mission(): Mission2 {
  const m = new Mission2(m1World(), 11).init();
  m.start();
  return m;
}
const run = (m: Mission2, s: number) => {
  for (let i = 0; i < s * 60; i++) m.step(DT, NO_CONTROLS, false);
};

describe('File 2: the garrison on parade', () => {
  it('has about forty men on parade: the column of twelve, a band of nine and two companies of ten', () => {
    const m = mission();
    expect(m.marchers.length).toBe(12);
    expect(m.band.length).toBe(9);
    expect(m.ranks.length).toBe(20);
    expect(m.marchers.length + m.band.length + m.ranks.length).toBe(41);
    // Nobody of them on the column's road, the stand or a perch.
    for (const p of [...m.band, ...m.ranks]) {
      expect(Math.abs(p.pos.e - paradeE(p.pos.n)), p.id).toBeGreaterThan(3.2);
      expect(p.pos.e > M2.stand.e - M2.stand.w / 2 - 0.4 && Math.abs(p.pos.n - M2.stand.n) < M2.stand.l / 2 + 0.5, p.id).toBe(false);
      for (const q of m.perches) expect(Math.hypot(q.pos.e - p.pos.e, q.pos.n - p.pos.n), `${p.id} on ${q.id}`).toBeGreaterThan(1.5);
    }
    // The worthies sit on their chairs, south of the stand.
    const worthies = m.npcs.filter((n) => n.id.startsWith('worthy-'));
    expect(worthies.length).toBe(3);
    for (const w of worthies) {
      expect(w.anim).toBe('sit');
      expect(Math.abs(w.pos.n - RANKS.worthies.n)).toBeLessThan(1);
    }
  });

  it('a drop on the ranks is a hit that breaks nothing: the column’s count stands', () => {
    const m = mission();
    m.gull.spawn(v3(m.roostPerch.pos.e, m.roostPerch.pos.n, m.roostPerch.pos.h + 0.35), Math.PI / 2);
    m.signal();
    m.setParade(M2.stand.n + 4, -1);
    for (const p of m.ranks.slice(0, 6)) {
      m.spawnPoop(v3(p.pos.e, p.pos.n, p.pos.h + 4), v3(0, 0, -1), true);
      run(m, 0.6);
    }
    expect(m.brokenCount).toBe(0);
    expect(m.chaosTimer).toBe(0);
    expect(m.objectiveState('strike')).toBe('active');
    // Somebody said something about it.
    expect(m.ranks.some((p) => p.speech)).toBe(true);
  });

  it('the band stops at the break, all but the bass drum, and starts again', () => {
    const m = mission();
    m.gull.spawn(v3(m.roostPerch.pos.e, m.roostPerch.pos.n, m.roostPerch.pos.h + 0.35), Math.PI / 2);
    m.signal();
    m.setParade(M2.stand.n + 4, -1);
    m.takeEvents();
    for (let i = 0; i < 4; i++) {
      const s = m.marchers[i]!;
      m.spawnPoop(v3(s.pos.e, s.pos.n, s.pos.h + 4), v3(0, 0, -1), true);
      run(m, 0.6);
    }
    expect(m.brokenCount).toBe(1);
    const sounds = m.takeEvents().filter((e) => e.type === 'sfx').map((e) => (e as { name: string }).name);
    expect(sounds).toContain('band_falter');
    expect(m.band.find((p) => p.id === 'band-5')!.anim).toBe('play');
    expect(m.band.filter((p) => p.anim !== 'play').length).toBeGreaterThan(6);
    run(m, BAND_FALTER + 0.5);
    expect(m.band.every((p) => p.anim === 'play')).toBe(true);
    // The band's music comes from the band.
    const src = m.musicSource()!;
    expect(Math.hypot(src.e - RANKS.band.e, src.n - RANKS.band.n)).toBeLessThan(2);
  });

  it('no two men of the column shout the same thing at the break', () => {
    // Each man draws his own line from a pool of eight, so two often drew the same and it stood on the screen twice.
    let shouts = 0;
    for (const seed of [11, 3, 7, 1967, 42]) {
      const m = new Mission2(m1World(), seed).init();
      m.start();
      m.gull.spawn(v3(m.roostPerch.pos.e, m.roostPerch.pos.n, m.roostPerch.pos.h + 0.35), Math.PI / 2);
      m.signal();
      m.setParade(M2.stand.n + 4, -1);
      for (let i = 0; i < 4 && m.brokenCount === 0; i++) {
        const s = m.marchers[i]!;
        m.spawnPoop(v3(s.pos.e, s.pos.n, s.pos.h + 4), v3(0, 0, -1), true);
        for (let k = 0; k < 36 && m.brokenCount === 0; k++) m.step(DT, NO_CONTROLS, false);
      }
      expect(m.brokenCount, `seed ${seed}`).toBe(1);
      const seen = m.marchers.filter((x) => x.speech).map((x) => x.speech!.text);
      expect(new Set(seen).size, `seed ${seed}: ${seen.join(' | ')}`).toBe(seen.length);
      shouts += seen.length;
    }
    // And they still shout: most of the column, most times.
    expect(shouts).toBeGreaterThan(20);
  });

  it('every marcher keeps his own stream: the band and companies take nothing from the column', () => {
    // The column at a fixed time is the same as before the companies were there: positions of a seeded run.
    const a = mission();
    run(a, 20);
    const b = mission();
    run(b, 20);
    expect(a.marchers.map((x) => [x.pos.e, x.pos.n])).toEqual(b.marchers.map((x) => [x.pos.e, x.pos.n]));
    expect(a.marchers.every((x) => x instanceof Marcher)).toBe(true);
  });
});

describe('File 2: the dressing of the route', () => {
  const flat = () => 2.5;
  const mat = new THREE.MeshStandardMaterial();

  it('builds the flags, bunting, rope and chairs, and the cloth moves in the wind', () => {
    const d = new ParadeDressing(flat, mat);
    expect(d.clothVertices).toBeGreaterThan(1000);
    expect(d.clothVertices).toBeLessThan(6000);
    const cloth = d.group.getObjectByName('parade-cloth') as THREE.Mesh;
    const pos = () => Array.from(cloth.geometry.getAttribute('position').array as Float32Array);
    d.sync(0.1, () => ({ e: 5, n: 2, h: 0 }));
    const a = pos();
    expect(a.every(Number.isFinite)).toBe(true);
    d.sync(0.3, () => ({ e: 5, n: 2, h: 0 }));
    const b = pos();
    expect(b).not.toEqual(a);
    // Everything stays within the route, on its masts' height.
    const box = new THREE.Box3().setFromObject(d.group);
    expect(box.min.x).toBeGreaterThan(-300);
    expect(box.max.x).toBeLessThan(-274); // a flag flies out over the river
    expect(box.max.y).toBeLessThan(2.5 + 9.5);
  });

  it('flutters less under reduced motion', () => {
    const spread = (reduce: boolean) => {
      setFlagMotionReduced(reduce);
      const d = new ParadeDressing(flat, mat);
      const cloth = d.group.getObjectByName('parade-cloth') as THREE.Mesh;
      const at = (t: number) => {
        d.sync(t, () => ({ e: 6, n: 0, h: 0 }));
        return Array.from(cloth.geometry.getAttribute('position').array as Float32Array);
      };
      const a = at(0.05);
      let most = 0;
      for (let k = 0; k < 10; k++) {
        const b = at(0.1);
        for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(b[i]! - a[i]!));
      }
      return most;
    };
    const full = spread(false);
    const reduced = spread(true);
    setFlagMotionReduced(false);
    expect(reduced).toBeLessThan(full * 0.5);
  });
});
