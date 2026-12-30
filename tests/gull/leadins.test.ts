/**
 * (O-129) What a stranger has been told before each chain of trouble could be of use (docs/design/trouble.md): a line of
 * colour each, never an instruction, never a marker. The seen things beside them (Pte Lapin at his kerb, the pasty on
 * its sill, the queue at the barrier) are held by the files' own tests.
 */
import { describe, expect, it } from 'vitest';
import { CHECKPOINTS } from '../../src/gull/game/checkpoints';
import { FreeFlight } from '../../src/gull/game/free';
import { Narrator } from '../../src/gull/game/narrator';
import { v3 } from '../../src/gull/game/world';
import { begin, CovePilot } from './m1pilot';
import { fresh } from './m2real';
import { realTown } from './realtown';
import { eat, offTheCove, stealPasty } from './troublePilot';

describe('before the trouble', () => {
  it('File 1: food on the ground and a call bring the river, says Gristle, once the operative has eaten alone', () => {
    const f = begin(realTown(), 7);
    new Narrator(f.m).attach();
    f.p.takeOff();
    expect(stealPasty(f)).toBe(true);
    eat(f);
    offTheCove(f);
    f.p.circle(40, 30);
    const said = f.p.events.filter((x) => x.type === 'radio').map((x) => (x.type === 'radio' ? x.text : ''));
    expect(said.filter((t) => t.includes('call over it')).length).toBe(1);
  }, 60_000);

  it('File 2: the Adjutant counts things, says Mother, once she is tagged', () => {
    const { m, p } = fresh(7);
    const { beats } = new Narrator(m).attach();
    for (let i = 0; i < 10 * 60 && !m.voronova.tagged; i++) {
      p.lookAt(m.voronova.headPosition());
      p.step({ scout: true });
    }
    expect(beats.played).not.toContain('m2.counts');
    p.wait(20, () => false);
    expect(beats.played).toContain('m2.counts');
  }, 60_000);

  it('free flight: the queue has brought lunch, says Mother, the first time by a permit check', () => {
    const world = realTown();
    const m = new FreeFlight(world, 'calm', 7).init();
    m.start();
    const p = new CovePilot(m as never);
    p.takeOff();
    const c = CHECKPOINTS.find((x) => x.id === 'station')!;
    p.cruiseTo(v3(c.e + 30, c.n + 10, 30), 12, 60, 40);
    p.circle(60, 26);
    expect(p.events.filter((x) => x.type === 'radio' && x.text.includes('all brought lunch')).length).toBe(1);
    expect(m.permits.log.entries).toEqual([]);
  }, 60_000);
});
