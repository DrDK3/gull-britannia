/**
 * Radio priority: a story line keeps the priority it was written with (urgent, normal, flavour) on its way to the
 * radio event, and every line a mission says from the story carries one.
 */
import { describe, expect, it } from 'vitest';
import { Mission1 } from '../../src/gull/game/m1';
import type { MissionEvent } from '../../src/gull/game/mission';
import { beat } from '../../src/gull/game/story';
import { unseenRoute } from './m1pilot';
import { m1World } from './m1world';

type Radio = Extract<MissionEvent, { type: 'radio' }>;
const radios = (ev: MissionEvent[]) => ev.filter((e): e is Radio => e.type === 'radio');

describe('radio priority', () => {
  it('passes the story’s priority and speaker label through Mission.sayLine', () => {
    const m = new Mission1(m1World()).init();
    m.sayLine('m1.courier');
    m.sayLine('common.spotted', 0, { who: 'Pte. Borovsky' });
    m.sayLine('m1.perched', 1);
    const [a, b, c] = radios(m.takeEvents());
    expect(a).toMatchObject({ speaker: 'Mother', priority: 'flavour' });
    expect(b).toMatchObject({ speaker: 'Mother', priority: 'urgent' });
    expect(b!.text).toContain('Pte. Borovsky has seen you');
    expect(c).toMatchObject({ priority: beat('m1.perched').lines[1]!.priority, text: beat('m1.perched').lines[1]!.text });
  });

  it('says once with sayLineOnce', () => {
    const m = new Mission1(m1World()).init();
    m.sayLineOnce('k', 'm1.gutter');
    m.sayLineOnce('k', 'm1.gutter');
    expect(radios(m.takeEvents())).toHaveLength(1);
  });

  it('gives every line in a flown File 1 a priority', () => {
    const f = unseenRoute(m1World());
    const seen = radios(f.p.events);
    expect(f.p.results?.outcome).toBe('complete');
    expect(seen.length).toBeGreaterThan(5);
    for (const r of seen) expect(r.priority, r.text).toMatch(/^(urgent|normal|flavour)$/);
  });
});
