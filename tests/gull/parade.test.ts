/**
 * File 2's parade: the men march smoothly, turn about in place, re-form after chaos; and a strike counts exactly when
 * the column is between the white lines in front of the stand (or its drops are still falling from a release there).
 */
import { describe, expect, it } from 'vitest';
import { M2, Mission2, ZONE_GRACE } from '../../src/gull/game/m2';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { MarchState } from '../../src/gull/game/parade';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';

const DT = 1 / 60;

function mission(seed = 11): Mission2 {
  const m = new Mission2(m1World(), seed).init();
  m.start();
  return m;
}

/** Four of the Wing's drops onto four men, one a step apart (they land within a second). */
function hitFour(m: Mission2): void {
  for (let i = 0; i < 4; i++) {
    const s = m.marchers[i * 3]!;
    m.spawnPoop(v3(s.pos.e, s.pos.n, s.pos.h + 2.4), v3(0, m.marchVelocity().n, -1), true);
    for (let k = 0; k < 6; k++) m.step(DT, NO_CONTROLS);
  }
  for (let k = 0; k < 30; k++) m.step(DT, NO_CONTROLS);
}

describe('File 2: the parade', () => {
  it('while the column marches, no man stops: each keeps its pace, through two full beats and four about turns', () => {
    const m = mission();
    let marching = 0;
    let slowest = Infinity;
    let fastest = 0;
    let turns = 0;
    let dir = m.dir;
    for (let i = 0; i < 300 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      if (m.dir !== dir) {
        turns++;
        dir = m.dir;
      }
      // A step after the column steps off, every man is walking at its pace, give or take his correction.
      if (m.marchVelocity().n !== 0) {
        marching++;
        if (marching > 30) {
          for (const mm of m.marchers) {
            slowest = Math.min(slowest, mm.speed);
            fastest = Math.max(fastest, mm.speed);
            expect(mm.anim === 'march' || mm.anim === 'flail').toBe(true);
          }
        }
      } else marching = 0;
    }
    expect(turns).toBeGreaterThanOrEqual(4);
    expect(slowest).toBeGreaterThan(M2.speed * 0.55);
    expect(fastest).toBeLessThan(M2.speed + 1.05);
  });

  it('turns about where it stands: nobody walks through the ranks', () => {
    const m = mission();
    m.setParade(M2.routeSouth + 0.5, -1);
    const before = m.marchers.map((mm) => ({ ...mm.pos }));
    let worst = 0;
    for (let i = 0; i < 4 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      m.marchers.forEach((mm, k) => (worst = Math.max(worst, Math.hypot(mm.pos.e - before[k]!.e, mm.pos.n - before[k]!.n))));
    }
    expect(m.dir).toBe(1);
    // Each man moved no more than the half metre the column marched before it halted (and a few paces since).
    expect(worst).toBeLessThan(1.6);
    // The head is the old rear rank: 5.4 m back from where the old head halted.
    expect(m.anchorN).toBeGreaterThan(M2.routeSouth + 5);
  });

  it('after the chaos the section re-forms, halted, then marches on at its pace', () => {
    const m = mission();
    m.setParade(M2.stand.n, -1);
    for (let k = 0; k < 10; k++) m.step(DT, NO_CONTROLS);
    hitFour(m);
    expect(m.brokenCount).toBe(1);
    let reformed = false;
    let marchedAfter = false;
    for (let i = 0; i < 60 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      if (m.marchers.some((x) => x.state === MarchState.Reform)) {
        reformed = true;
        expect(m.marchVelocity().n).toBe(0);
      } else if (reformed && m.marchVelocity().n !== 0) marchedAfter = true;
    }
    expect(reformed && marchedAfter).toBe(true);
    for (const mm of m.marchers) expect(Math.hypot(mm.pos.e - mm.target.e, mm.pos.n - mm.target.n)).toBeLessThan(0.5);
  });
});

describe('File 2: where and when a strike counts', () => {
  it('the zone is the middle of the column between the white lines, and holds on the whole of each pass', () => {
    const m = mission();
    let on = 0;
    let wasOn = false;
    let longest = 0;
    let run = 0;
    for (let i = 0; i < 150 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      const z = m.inZone();
      if (z) {
        on++;
        run++;
        longest = Math.max(longest, run);
        expect(m.columnN()).toBeGreaterThanOrEqual(M2.zoneSouth);
        expect(m.columnN()).toBeLessThanOrEqual(M2.zoneNorth);
      } else run = 0;
      wasOn = z;
    }
    void wasOn;
    // A pass: 40 m at 1.3 m/s.
    expect(longest / 60).toBeGreaterThan(29);
    expect(on / 60).toBeGreaterThan(55);
  });

  it('a strike landing while the cue is on breaks the formation; one landing well after it is off does not', () => {
    // In the zone (just before the column leaves it).
    const a = mission();
    a.setParade(M2.zoneSouth - 2.7 + 1.5, -1);
    a.step(DT, NO_CONTROLS);
    expect(a.inZone()).toBe(true);
    hitFour(a);
    expect(a.brokenCount).toBe(1);
    // Released in the zone, landing just after it leaves (within the grace): still counts.
    const b = mission();
    b.setParade(M2.zoneSouth - 2.7 + 0.4, -1);
    b.step(DT, NO_CONTROLS);
    expect(b.inZone()).toBe(true);
    for (let k = 0; k < 40; k++) b.step(DT, NO_CONTROLS);
    expect(b.inZone()).toBe(false);
    hitFour(b);
    expect(b.brokenCount).toBe(1);
    // Out of the zone for longer than a drop takes to fall: the formation holds.
    const c = mission();
    c.setParade(M2.zoneSouth - 2.7 + 0.4, -1);
    for (let k = 0; k < (ZONE_GRACE + 1.5) * 60; k++) c.step(DT, NO_CONTROLS);
    expect(c.inZone()).toBe(false);
    hitFour(c);
    expect(c.brokenCount).toBe(0);
  });

  it('the HUD cue is live exactly while a strike counts, and its countdown is right', () => {
    const m = mission();
    // Nothing to cue until the Wing is to be signalled.
    expect(m.cue()).toBeUndefined();
    m.gull.spawn(v3(m.roostPerch.pos.e, m.roostPerch.pos.n, m.roostPerch.pos.h + 0.35), Math.PI / 2);
    m.signal();
    expect(m.objectiveState('strike')).toBe('active');
    let promised: number | undefined;
    let whistles = 0;
    let opened = 0;
    let was = m.inZone();
    for (let i = 0; i < 160 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      const cue = m.cue()!;
      expect(cue).toBeDefined();
      expect(cue.live).toBe(m.inZone());
      expect(cue.live).toBe(m.strikeCounts() && m.inZone());
      if (cue.live && !was) {
        opened++;
        // It opens when the countdown said it would (to the step of the forecast).
        expect(Math.abs(promised! - m.elapsed)).toBeLessThan(0.15);
      }
      if (!cue.live) promised = m.elapsed + m.zoneForecast(true);
      expect(cue.text).toMatch(/\d+ s$/);
      whistles += m.takeEvents().filter((e) => e.type === 'sfx' && e.name === 'whistle').length;
      was = cue.live;
    }
    expect(opened).toBeGreaterThanOrEqual(2);
    expect(whistles).toBe(opened);
  });
});
