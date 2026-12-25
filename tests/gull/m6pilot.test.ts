/**
 * File 6's routes, each flown by a pilot with the player's inputs only (m6pilot.ts) on the real, baked town in the
 * rising gale: up the river against the wind to the College, down it with the wind to the pontoon and the mouth, and
 * home against it at the end. Each way to the warrant (the doze, the tea, asking the Adjutant), each way with the light
 * (the moon side, the glass, the Wing), and the file Compromised: by doing nothing about the light, which still ends
 * with the ring in the pot, and by doing nothing at all, which is lost at the last ferry (V-4).
 */
import { describe, expect, it } from 'vitest';
import { RULES } from '../../src/gull/game/awards';
import { T_FERRY } from '../../src/gull/game/m6route';
import { M6_STORY } from '../../src/gull/game/story';
import { askVoronova, fresh, intoHisHand, review, theBlessing, theDoze, theGlass, theMoonSide, theRing, theTea, theWing, toWimbush, type Flight } from './m6pilot';

/** The distances astern of S-197's lamp the pilot may come at the glass from, in the order tried. */
const GLASS_ASTERN = [6, 7, 5, 8];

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
    // (V-4) The ending, once, to the player who earned it; none of the lost file's lines.
    for (const ending of ['m6.ferry', 'm6.voronova', 'm6.ring']) expect(f.m.hasPlayed(ending), ending).toBe(true);
    for (const lost of ['m6.lost_ferry', 'm6.compromised']) expect(f.m.hasPlayed(lost), lost).toBe(false);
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
    // The drop is a matter of a second, and which distances astern fly it clean moves with every bake, because the
    // wind reads the baked roofs (7 m on the road joints' bake, where 5.5 and 6 were caught in the light; 5 to 6.5
    // and 8 on the old streets' storeys, where 7 was). So the pilot does what a player does and tries again: the
    // route must fly clean at two of these four, and the first that does is held to the file's figures.
    const clean: Flight[] = [];
    const tried: string[] = [];
    for (const astern of GLASS_ASTERN) {
      const x = fresh();
      const ok = theDoze(x) && intoHisHand(x) && theBlessing(x) && theGlass(x, astern) && theRing(x) && review(x);
      const hit = ok && x.p.results!.outcome === 'complete' && x.m.glassHits === 1;
      tried.push(`${astern} m ${hit ? 'clean' : 'not'}`);
      if (hit) clean.push(x);
      if (clean.length === 2) break;
    }
    expect(clean.length, tried.join(', ')).toBe(2);
    const f = clean[0];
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

  it('Compromised by doing nothing: the ferry goes without Borovsky, and the file is lost there, with its sheets (V-4)', () => {
    // (V-4, the fifth review; D42) Before, the file played its ending to a gull that never left the nest (the skipper,
    // the Adjutant, "Thank you, Scrumpy") and then ran on for ever with its first order open.
    const f = flown((x) => x.p.wait(900, () => x.m.ferryGone));
    const r = f.p.results!;
    expect(r.outcome).toBe('compromised');
    expect(f.m.lostTo).toBe('ferry');
    expect(f.m.elapsed).toBeLessThan(T_FERRY + 12);
    expect(f.m.hasPlayed('m6.lost_ferry')).toBe(true);
    for (const ending of ['m6.ferry', 'm6.voronova', 'm6.compromised', 'm6.ring', 'm6.marshal', 'm6.chain']) expect(f.m.hasPlayed(ending), ending).toBe(false);
    expect(f.m.objectiveState('given')).toBe('failed');
    // Its own sheets: the gate's return, and the Committee on the warrant, not on a ring that never came home.
    expect(r.debrief).toBe(M6_STORY.debrief.compromised);
    expect(r.remarks.some((x) => /leave warrant/.test(x))).toBe(true);
    expect(r.remarks.some((x) => /wireless ring/.test(x))).toBe(false);
    expect(RULES.m6!.intercept!(f.m, {} as never, r)).toBe(1);
  });
});
