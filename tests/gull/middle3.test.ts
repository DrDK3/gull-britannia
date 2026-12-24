/**
 * (play10, B-5) File 3's first sitting has a middle: Lt Voronova's list and the ledge under the Embankment wall while the
 * glass is on the Boat Float, before the boat; the ledge again with the tin, which is opened, gone through and shut there;
 * and Pte Borovsky's net over it. (The tenth review: the tin at 10 s, home at 32 s, the file over at 56 s.)
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { M3, M3_FIRST, M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { M3_STORY, SECOND } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { realTown } from './realtown';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

const DT = 1 / 60;
const T = M3_STORY.toasts!;

function onTheLedge(sitting: 1 | 2 = 1) {
  const m = new Mission3(realTown(M3_WATER), 7, sitting).init();
  m.start();
  m.skipTutorial();
  const step = (s: number) => {
    for (let i = 0; i < s * 60; i++) m.step(DT, NO_CONTROLS);
  };
  step(0.1);
  m.tin.locked = false;
  m.tin.hold();
  m.beak = m.tin;
  (m as unknown as { onItemGrabbed(i: unknown): void }).onItemGrabbed(m.tin);
  const p = m.perches.find((x) => x.id === 'wall')!;
  m.gull.spawn(v3(p.pos.e, p.pos.n, p.pos.h + 0.31), 0);
  m.gull.mode = Mode.Ground;
  m.borovsky.offDuty = true;
  step(0.2);
  return { m, step };
}

describe('File 3, first sitting: the tin gone through under the wall', () => {
  it('is opened, looked through a layer at a time, and shut; then the way home is said, and only then does the nest take it', () => {
    const { m, step } = onTheLedge();
    expect(m.objectiveState('count')).toBe('active');
    expect(m.objectiveState('home')).toBe('hidden');
    const nest = m.home.pos;
    const was = { ...m.gull.pos };
    m.gull.pos = v3(nest.e, nest.n, nest.h + 0.35);
    expect(m.dropInRange(m.tin), 'not to the nest unlooked in').toBeUndefined();
    m.gull.pos = was;
    const seen: string[] = [];
    for (let k = 1; k <= M3_FIRST.layers; k++) {
      expect(m.prompt()).toBe(T[k === 1 ? 'countOpen' : 'countNext']);
      m.interact();
      seen.push(m.prompt());
      expect(m.prompt()).toBe(T[`countLook${k}`]);
      // Pressed again while it is looking, nothing is skipped.
      m.interact();
      expect(m.prompt()).toBe(T[`countLook${k}`]);
      step(M3_FIRST.layerS + 0.1);
    }
    expect(new Set(seen).size).toBe(M3_FIRST.layers);
    expect(m.prompt()).toBe(T['countShut']);
    m.interact();
    expect([m.objectiveState('count'), m.objectiveState('home')]).toEqual(['done', 'active']);
    expect([T['homeWaitWall'], T['homeGo'], T['homeOff']]).toContain(m.prompt());
  });

  it('waits for Borovsky to walk on with his net', () => {
    const { m } = onTheLedge();
    m.counted = true;
    m.homeClear = () => true;
    m.borovsky.offDuty = false;
    m.borovsky.pos = v3(M3.ledge.e - 3, M3.ledge.n, m.borovsky.pos.h);
    expect(m.prompt()).toBe(T['netWait']);
    m.borovsky.pos = v3(M3.ledge.e - 3, M3.ledge.n - 30, m.borovsky.pos.h);
    expect(m.prompt()).toBe(T['homeGo']);
  });

  it('is the first sitting’s own: the second’s stop there is the shine, in the second’s words', () => {
    const { m } = onTheLedge(2);
    expect(m.needsCount()).toBe(false);
    expect(m.objectives.some((o) => o.id === 'count')).toBe(false);
    expect(m.prompt()).toBe(SECOND.m3!.toasts!['dullRub']);
    const second = new Set(Object.values(SECOND.m3!.toasts!));
    for (const [k, v] of Object.entries(T)) if (/^(count|list|planBoat|planWait|netWait)/.test(k)) expect(second.has(v), k).toBe(false);
  });
});

describe('File 3, first sitting, by the literal stranger', () => {
  it('reads the list, watches the glass from under the wall, and is a minute and a half and more about it, unseen', () => {
    for (const k of [1, 6]) {
      const m = layFile('m3', { seed: REVIEW_SEEDS[k]! }).m as Mission3;
      const s = new Stranger(m);
      let last = '';
      let since = 0;
      let longest = 0;
      let waited = false;
      s.each = () => {
        const p = s.coach.prompt()?.text ?? '';
        if (p !== last) since = m.elapsed;
        last = p;
        if (p && !m.delivered) longest = Math.max(longest, m.elapsed - since);
        if (p === T['planWait'] && m.onLedge()) waited = true;
      };
      m.start();
      s.play(400);
      expect(m.outcome).toBe('complete');
      expect([m.objectiveState('scout'), waited, m.counted]).toEqual(['done', true, true]);
      expect(m.deliveredAt).toBeGreaterThan(80);
      expect(longest).toBeLessThan(30);
      expect(m.stats.spotted).toBe(0);
    }
  }, 600_000);
});
