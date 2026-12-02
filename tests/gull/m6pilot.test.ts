/**
 * File 6's routes, each flown by a pilot with the player's inputs only (m6pilot.ts) on the real, baked town in the
 * rising gale: up the river against the wind to the College, down it with the wind to the pontoon and the mouth, and
 * home against it at the end. Each way to the warrant (the doze, the tea, asking the Adjutant), each way with the light
 * (the moon side, the glass, the Wing), and the file Compromised (by doing nothing about the light, and by doing
 * nothing at all), which still ends with the ring in the pot.
 */
import { describe, expect, it } from 'vitest';
import { askVoronova, fresh, intoHisHand, review, theBlessing, theDoze, theGlass, theMoonSide, theRing, theTea, theWing, toWimbush, type Flight } from './m6pilot';

function flown(route: (f: Flight) => boolean, seed?: number): Flight {
  const f = fresh(seed);
  const ok = route(f) && review(f);
  if (!ok) console.log(f.p.log.join('\n'));
  expect(ok).toBe(true);
  return f;
}

/** The quiet way: the doze, the warrant into his hand, the moon side, the castle, home with the ring. */
const quiet = (f: Flight) => theDoze(f) && intoHisHand(f) && theMoonSide(f) && theRing(f);

describe('File 6, flown', () => {
  it('the doze and the moon side: unseen, a Ghost, and every thread paid off', () => {
    const f = flown(quiet);
    const r = f.p.results!;
    expect(r.outcome).toBe('complete');
    expect(f.m.warrantHow).toBe('doze');
    expect(f.m.moonSide).toBe(true);
    expect(f.m.heldCount).toBe(0);
    expect(f.m.chainAt).toBeGreaterThan(0);
    expect(f.m.atCastle).toBe(true);
    expect(r.approach?.title, f.p.log.join('\n')).toBe('Ghost');
    expect(f.m.earned()).toEqual(expect.arrayContaining(['m6.on_time', 'm6.contribution', 'm6.fasting']));
    for (const b of ['m6.start', 'm6.got_warrant', 'm6.given', 'm6.wimbush', 'm6.broadcast', 'm6.resign', 'm6.pinhay', 'm6.chain', 'm6.ferry', 'm6.marshal', 'm6.ring', 'm6.widger']) expect(f.m.hasPlayed(b), b).toBe(true);
  });

  it('the tea: a drop on the orderly, the Colonel out shouting, a Saboteur', () => {
    const f = flown((x) => theTea(x) && intoHisHand(x) && theMoonSide(x) && theRing(x));
    const r = f.p.results!;
    expect(r.outcome).toBe('complete');
    expect(f.m.warrantHow).toBe('tea');
    expect(r.approach?.title).toBe('Saboteur');
  });

  it('asking the Adjutant, and the Wing over the bridge: loud, and it scores below the quiet way', () => {
    const f = flown((x) => askVoronova(x) && intoHisHand(x) && theWing(x) && theRing(x));
    const r = f.p.results!;
    expect(r.outcome).toBe('complete');
    expect(f.m.warrantHow).toBe('asked');
    expect(f.m.earned()).toContain('m6.asked');
    expect(f.m.wingPass).toBe(true);
    expect(f.m.heldCount).toBe(0);
    expect(r.approach?.title).toBe('Hooligan');
    const unseen = flown(quiet);
    expect(unseen.p.results!.total).toBeGreaterThan(r.total);
  });

  it('the glass: a drop on the searchlight from astern, then a ride on S-197 to the boom', () => {
    const f = flown((x) => theDoze(x) && intoHisHand(x) && theBlessing(x) && theGlass(x) && theRing(x));
    const r = f.p.results!;
    expect(r.outcome).toBe('complete');
    expect(f.m.glassHits).toBe(1);
    expect(f.m.earned()).toContain('m6.dark');
    expect(f.m.blessed).toBe(true);
    // Aboard her when she met the boom: at the castle.
    expect(f.m.atCastle).toBe(true);
  });

  it('Compromised by the light: the key too late, the boat sails with her file, and the story still ends with the ring', () => {
    const f = flown((x) => theDoze(x) && intoHisHand(x) && toWimbush(x) && x.p.wait(300, () => x.m.boomDecided) && theRing(x));
    const r = f.p.results!;
    expect(r.outcome).toBe('compromised');
    expect(f.m.lostTo).toBe('key');
    expect(f.m.heldCount).toBeGreaterThan(0);
    expect(f.m.hasPlayed('m6.compromised')).toBe(true);
    // Borovsky went home all the same, and Mother on the ferry.
    expect(f.m.givenAt).toBeGreaterThan(0);
    expect(f.m.onFerryNow).toContain(f.m.mother);
    expect(f.m.hasPlayed('m6.ferry')).toBe(true);
    expect(f.m.ringAt).toBeGreaterThan(0);
  });

  it('Compromised by doing nothing: the ferry goes without Borovsky; the ring all the same', () => {
    const f = flown((x) => x.p.wait(900, () => x.m.objectiveState('ring') === 'active') && theRing(x));
    expect(f.p.results!.outcome).toBe('compromised');
    expect(['ferry', 'key']).toContain(f.m.lostTo);
    expect(f.m.hasPlayed('m6.ferry')).toBe(true);
    expect(f.m.hasPlayed('m6.compromised')).toBe(true);
  });
});
