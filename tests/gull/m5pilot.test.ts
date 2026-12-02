/**
 * File 5's routes, each flown by a pilot with the player's inputs only (m5pilot.ts) on the real, baked town: landing on
 * the moving ferry and riding her, the exchange mid-river, and the four ways to the film, each found by watching the
 * dog; and the file lost, by doing nothing and by staying in the circle.
 */
import { describe, expect, it } from 'vitest';
import { borovskysGate, fresh, krullsCoat, review, takeTheWheel, boardTheFerry, theExchange, thePadre, thePasty, type Flight } from './m5pilot';

function flown(route: (f: Flight) => boolean, seed?: number): Flight {
  const f = fresh(seed);
  const ok = route(f) && review(f);
  if (!ok) console.log(f.p.log.join('\n'));
  expect(ok).toBe(true);
  return f;
}

describe('File 5, flown', () => {
  it('Borovsky’s gate: quiet and kind, a Ghost', () => {
    const f = flown(borovskysGate);
    const r = f.p.results!;
    expect(r.outcome).toBe('complete');
    expect(f.m.filmHow).toBe('borovsky');
    expect(f.m.earned()).toContain('m5.good_dog');
    expect(r.approach?.title, f.p.log.join('\n')).toBe('Ghost');
    expect(f.m.hasPlayed('m5.borovsky_hold')).toBe(true);
  });

  it('Krull’s coat: a drop, the dog off the lead, a Saboteur', () => {
    const f = flown(krullsCoat);
    const r = f.p.results!;
    expect(r.outcome).toBe('complete');
    expect(f.m.filmHow).toBe('coat');
    expect(r.approach?.title).toBe('Saboteur');
  });

  it('the Padre’s service: from Krull’s arms, under his nose, a Hooligan; and it scores below the quiet way', () => {
    const f = flown(thePadre);
    const r = f.p.results!;
    expect(r.outcome).toBe('complete');
    expect(f.m.filmHow).toBe('padre');
    expect(r.approach?.title).toBe('Hooligan');
    const quiet = flown(borovskysGate);
    expect(quiet.p.results!.total).toBeGreaterThan(r.total);
  });

  it('Mrs Pascoe’s pasty: lunch for the dog, the film while he eats', () => {
    const f = flown(thePasty);
    const r = f.p.results!;
    expect(r.outcome).toBe('complete');
    expect(f.m.filmHow).toBe('pasty');
    expect(f.m.earned()).toContain('m5.pastry');
    expect(f.m.pastyTaken).toBe(true);
    // Quiet: unseen, at most a question from the escort as it leaves.
    expect(r.stats.spotted, f.p.log.join('\n')).toBe(0);
    expect(['Ghost', 'Shadow']).toContain(r.approach?.title);
  });

  it('is lost by staying in the circle: paragraph six', () => {
    const f = fresh();
    expect(takeTheWheel(f) && boardTheFerry(f)).toBe(true);
    const { m, p } = f;
    p.wait(400, () => m.midRiver());
    // In the circle, and stay there.
    expect(p.settleAt(() => m.circle.pos, 30) && p.walkTo(() => m.circle.pos, 0.6, 6)).toBe(true);
    expect(p.press(/chalk circle/)).toBe(true);
    p.wait(8, () => false);
    expect(m.kulikNetted).toBe(true);
    expect(review(f)).toBe(true);
    expect(p.results!.outcome).toBe('compromised');
    void theExchange;
  });

  it('is lost by doing nothing: mid-river passes without the wheel', () => {
    const f = fresh();
    expect(review(f, 300)).toBe(true);
    expect(f.p.results!.outcome).toBe('compromised');
    expect(f.m.lostTo).toBe('exchange');
  });
});
