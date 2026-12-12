/**
 * File 3's ways through, flown by a pilot with the player's inputs only (m3pilot.ts), on the real, baked town at low
 * water: under the wall, in company, the list, the glint and the Wing; a loud run; and two Compromised runs.
 */
import { describe, expect, it } from 'vitest';
import { ItemState } from '../../src/gull/game/items';
import { compromisedByClock, compromisedByReading, inCompany, loudRoute, theGlint, theList, theWing, underTheWall, type Flight } from './m3pilot';

const line = (f: Flight, start: string) => f.p.results?.lines.find((l) => l[0].startsWith(start))?.[1];
const story = (f: Flight) => f.p.log.join('\n');

/** Home with the tin, never seen and never read. */
function expectUnseen(f: Flight): void {
  const { p, m } = f;
  const r = p.results;
  expect(r, story(f)).toBeDefined();
  expect(r!.outcome, story(f)).toBe('complete');
  expect(m.delivered, story(f)).toBe(true);
  expect(m.stats.spotted, story(f)).toBe(0);
  expect(m.readByTower, story(f)).toBe(false);
  expect(m.stats.carryingSeen).toBe(false);
  expect(line(f, 'Stealth: never spotted')).toBe(300);
  expect(line(f, 'Clean escape: never seen')).toBe(200);
  // The set piece played before the review: the skipper walked off with them.
  expect(m.watch.pieceDone()).toBe(true);
}

describe('File 3, flown by a pilot with the player’s inputs only, on the real town', () => {
  it('under the wall: out of the tower’s reach by the river, in when the glass is away; a Ghost, the best score', () => {
    const f = underTheWall();
    expectUnseen(f);
    const r = f.p.results!;
    expect(f.m.stats.questions, story(f)).toBe(0);
    expect(f.m.inGlassEver, story(f)).toBe(false);
    expect(r.approach?.id).toBe('ghost');
    expect(line(f, 'Approach: Ghost')).toBe(400);
    expect(r.grade).toBe('A+');
    expect(f.m.earned()).toContain('m3.under_the_wall');
  });

  it('in company: among the gulls feeding by the Dorothy May the glass passes over; a Ghost', () => {
    const f = inCompany();
    expectUnseen(f);
    expect(f.m.spotter.passedOver, story(f)).toBeGreaterThan(0);
    expect(f.m.stats.questions, story(f)).toBe(0);
    expect(f.p.results!.approach?.id).toBe('ghost');
    expect(f.m.earned()).toContain('m3.different_legs');
  });

  it('the list: Annex A off the bollard behind her back and into the river; the search waits for the carbon', () => {
    const f = theList();
    expectUnseen(f);
    const m = f.m;
    expect(m.watch.listDrowned, story(f)).toBe(1);
    expect(m.stats.theftDiscovered, story(f)).toBe(false);
    expect(m.watch.carbonsSent).toBe(1);
    expect(f.p.results!.approach?.id).toBe('saboteur');
    expect(m.earned()).toContain('m3.carbon');
  });

  it('the glint: a sardine-tin lid on the station roof takes the glass while the tin is taken', () => {
    const f = theGlint();
    expectUnseen(f);
    expect(f.m.glintUsed, story(f)).toBe(true);
    expect(f.m.sardineLid.state).toBe(ItemState.Loose);
    expect(f.p.results!.approach?.id).toBe('saboteur');
    expect(f.m.earned()).toContain('m3.magpie');
  });

  it('the Wing: two pulls on the peg, and in while they mob the search party; loud, so a rung up the ladder', () => {
    const f = theWing();
    expectUnseen(f);
    expect(f.m.watch.wingFree).toBe(true);
    expect(f.m.alert.peak).toBeGreaterThanOrEqual(1);
    expect(f.p.results!.approach?.id).toBe('saboteur');
    expect(f.p.results!.remarks.some((x) => /net, Kommandatura issue/.test(x))).toBe(true);
  });

  it('an unseen run outscores a loud one (read, then the tin taken anyway)', () => {
    const loud = loudRoute();
    expect(loud.p.results?.outcome, story(loud)).toBe('complete');
    expect(loud.m.readByTower).toBe(true);
    expect(loud.p.results!.approach?.id).toBe('hooligan');
    const quiet = [underTheWall(), inCompany(), theList(), theGlint(), theWing()];
    for (const q of quiet) expect(q.p.results!.total, story(q)).toBeGreaterThan(loud.p.results!.total);
    expect(quiet[0]!.p.results!.total).toBeGreaterThanOrEqual(1600);
  });

  it('Compromised by the clock: the party reaches the Dorothy May at boat nine and the tin goes to the College', () => {
    const f = compromisedByClock();
    const { p, m } = f;
    const r = p.results;
    expect(r, story(f)).toBeDefined();
    expect(r!.outcome).toBe('compromised');
    expect(r!.gradeTitle).toBe('Compromised');
    expect(m.watch.tinTaken).toBe(true);
    expect(m.tin.state).toBe(ItemState.Taken);
    // Boat nine at about 13.14: nine minutes, the set piece, then the review.
    expect(r!.time).toBeGreaterThan(540);
    expect(r!.time).toBeLessThan(600);
    expect(r!.debrief).toMatch(/under the Adjutant’s arm/);
    expect(m.stats.spotted).toBe(0);
  });

  it('a single read is a warning, not the end: the loud run still brings the tin home', () => {
    const f = loudRoute();
    expect(f.m.spotter.reads, story(f)).toBe(1);
    expect(f.p.results!.outcome).toBe('complete');
  });

  it('Compromised by reads: look after look on the mast, a rung each, until Lockdown brings them to boat nine', () => {
    const f = compromisedByReading();
    const { p, m } = f;
    const r = p.results;
    expect(r, story(f)).toBeDefined();
    expect(r!.outcome).toBe('compromised');
    // One incident, one rung (alert.ts): a read after the ladder has cooled climbs one rung, not back to its own. Five
    // reads, or four and the search party sure of the gull knocked down among them (middles: with Osipov at number
    // nine, a man more is on the mud by the mast's boat).
    expect(f.reads.length, story(f)).toBeGreaterThanOrEqual(4);
    expect(f.reads.length, story(f)).toBeLessThanOrEqual(5);
    expect(m.watch.lockdown).toBe(true);
    expect(m.alert.peak).toBe(3);
    // Five reads take a few sweeps of the glass; the review well before the clock's 9.7 minutes.
    expect(f.reads[3]! - f.reads[0]!).toBeGreaterThan(40);
    expect(r!.time).toBeLessThan(300);
    expect(r!.remarks.some((x) => /wireless ring has been identified/.test(x))).toBe(true);
    console.log(`Compromised by reads: reads at ${f.reads.map((t) => t.toFixed(0)).join(', ')} s; review at ${r!.time.toFixed(0)} s`);
  });
});
