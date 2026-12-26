/**
 * Honours and awards (src/gull/game/medals.ts): the table, the rules (every medal earned by a tally and not earned by
 * one that falls just short), the case as kept between visits (its round trip, an old save, bad values), the watch's
 * reading of a run, and File 1 flown by the pilot to its sheet earning its medal.
 */
import { BATTERY_LINES } from '../../src/gull/game/battery';
import { describe, expect, it } from 'vitest';
import { Mode, RADIUS } from '../../src/gull/game/gull';
import { CRUISER, cruiserAt, deckAt } from '../../src/gull/game/cruiser';
import { Mission1 } from '../../src/gull/game/m1';
import {
  BOOK_AT,
  CAMPAIGN_FILES,
  CUPOLA,
  FORM_RU,
  MEDALS,
  MedalWatch,
  PLUMB_M,
  RIDE_S,
  SEASON_AT,
  LOAN_AT, SORTIE_AT,
  SURVEY_AT,
  backfill,
  emptyCase,
  emptyTally,
  earned,
  enterAwards,
  heldCount,
  readCase,
  rideKind,
  titleOf,
  type Tally,
} from '../../src/gull/game/medals';
import { STATIONS } from '../../src/gull/game/survey';
import { v3, type Platform } from '../../src/gull/game/world';
import { flightHooks, unseenRoute } from './m1pilot';
import { m1World } from './m1world';

const tally = (op: string, set: Partial<Tally> = {}): Tally => ({ ...emptyTally(op), ...set });
const classOf = (t: Tally, id: string) => earned(t).find((a) => a.id === id)?.cls ?? 0;
const done = (op: string, set: Partial<Tally> = {}) => tally(op, { outcome: 'complete', filesDone: [op], ...set });

/**
 * For every medal: a tally that earns it (at its highest class), and one just short of it. Each pair differs in one
 * thing, so that the test says what the rule turns on.
 */
const CASES: Record<string, { earns: Tally; cls: number; short: Tally[] }> = {
  ...Object.fromEntries(
    (['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'] as const).map((f) => [
      `file.${f}`,
      { earns: done(f), cls: 3, short: [tally(f), done(f, { outcome: 'compromised' }), done(f === 'm1' ? 'm2' : 'm1')] },
    ]),
  ),
  campaign: { earns: done('m6', { filesDone: [...CAMPAIGN_FILES] }), cls: 1, short: [done('m6', { filesDone: ['m1', 'm2', 'm3', 'm4', 'm6'] }), tally('m6', { filesDone: [...CAMPAIGN_FILES] })] },
  survey: { earns: tally('free', { surveyFixed: STATIONS.length }), cls: 3, short: [tally('free', { surveyFixed: SURVEY_AT[0]! - 1 }), tally('m1', { surveyFixed: STATIONS.length })] },
  cupola: { earns: tally('m4', { cupola: true }), cls: 1, short: [tally('m4')] },
  'g.battery': { earns: tally('free', { passages: true }), cls: 1, short: [tally('free'), tally('m6', { passages: true })] },
  forecastle: { earns: tally('free', { focsle: true }), cls: 1, short: [tally('free')] },
  batteries: { earns: tally('free', { batteries: ['s75', 's125'] }), cls: 1, short: [tally('free', { batteries: ['s75'] })] },
  tunnel: { earns: tally('m5', { trainRoofOff: true }), cls: 1, short: [tally('m5', { rode: ['train'] })] },
  season: { earns: tally('free', { rode: ['ferry', 'steamer', 'road', 'train', 'tank'] }), cls: 3, short: [tally('free', { rode: ['ferry'] })] },
  // (badges, O-114) The field book's medal, for how many species are in it.
  fieldbook: { earns: tally('free', { species: BOOK_AT[2]! }), cls: 3, short: [tally('free', { species: BOOK_AT[0]! - 1 })] },
  sortie: { earns: tally('free', { longestWing: SORTIE_AT[2] }), cls: 3, short: [tally('free', { longestWing: SORTIE_AT[0] - 0.1 })] },
  plumb: { earns: tally('m1', { longestFall: PLUMB_M }), cls: 1, short: [tally('m1', { longestFall: PLUMB_M - 0.5 })] },
  crumb: { earns: tally('m1', { fed: 1 }), cls: 1, short: [tally('m1', { kicked: 1, stolen: 1 })] },
  boot: { earns: tally('m1', { kicked: 1 }), cls: 1, short: [tally('m1', { swatted: 1, fed: 1 })] },
  colleague: { earns: tally('free', { stolen: 1 }), cls: 1, short: [tally('free', { fed: 1 })] },
  loan: { earns: tally('free', { helped: LOAN_AT[2] }), cls: 3, short: [tally('free', { fed: 1, washes: 1 })] },
  hatstand: { earns: tally('free', { swatted: 1 }), cls: 1, short: [tally('free', { kicked: 1 })] },
  'g.chalked': { earns: tally('free', { chalked: 1 }), cls: 1, short: [tally('free', { jetStrikes: 1 })] },
  'g.parade': { earns: tally('m2', { paradeBroken: 1 }), cls: 1, short: [tally('m2'), tally('m1', { paradeBroken: 1 })] },
  'g.passenger': { earns: tally('m1', { rode: ['tank'] }), cls: 1, short: [tally('m1', { rode: ['road', 'train'] })] },
  'g.jet': { earns: tally('m4', { jetStrikes: 1 }), cls: 1, short: [tally('m4', { heliStrikes: 1 })] },
  'g.rotor': { earns: tally('m4', { heliStrikes: 1 }), cls: 1, short: [tally('m4', { jetStrikes: 1 })] },
  'g.sam': { earns: tally('m4', { samLost: 1 }), cls: 1, short: [tally('m4', { jetStrikes: 1 })] },
  'g.wash': { earns: tally('free', { washes: 1 }), cls: 1, short: [tally('free', { chalked: 1 })] },
  'g.carried': { earns: tally('m5', { carriedOff: true, outcome: 'compromised' }), cls: 1, short: [tally('m5', { rode: ['train'] })] },
  'g.counted': { earns: tally('m3', { counted: 1 }), cls: 1, short: [tally('m3'), tally('m4', { counted: 1 })] },
};

describe('the medals', () => {
  it('number between two dozen and thirty-four, with unique ids and names, and each a case below', () => {
    expect(MEDALS.length).toBeGreaterThanOrEqual(24);
    expect(MEDALS.length).toBeLessThanOrEqual(34); // (badges, O-114) thirty-two, the field book's (a collection of its own asks for one medal in the case) and File 9's, as every file has one
    expect(new Set(MEDALS.map((m) => m.id)).size).toBe(MEDALS.length);
    expect(new Set(MEDALS.map((m) => m.name.toLowerCase())).size).toBe(MEDALS.length);
    expect(Object.keys(CASES).sort()).toEqual(MEDALS.map((m) => m.id).sort());
  });

  it('are each earned by one tally, at their highest class, and not by another just short of it', () => {
    for (const m of MEDALS) {
      const c = CASES[m.id]!;
      expect(classOf(c.earns, m.id), m.id).toBe(c.cls);
      expect(c.cls, m.id).toBe(m.classes?.length ?? 1);
      for (const s of c.short) expect(classOf(s, m.id), `${m.id} short`).toBe(0);
    }
  });

  it('earn nothing from a run that did nothing', () => {
    for (const op of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free']) expect(earned(tally(op))).toEqual([]);
  });

  it('give each class of a file medal for what the review praises: closed, unseen, no question raised', () => {
    expect(classOf(done('m3', { spotted: 2 }), 'file.m3')).toBe(1);
    expect(classOf(done('m3', { questions: 4 }), 'file.m3')).toBe(2);
    expect(classOf(done('m3', { watcherHits: 1 }), 'file.m3')).toBe(2);
    expect(classOf(done('m3'), 'file.m3')).toBe(3);
  });

  it('give the classes of the survey, the Season Ticket and the Long Sortie at their thresholds', () => {
    expect(SURVEY_AT).toEqual([8, 15, 22]);
    expect(SURVEY_AT.map((n) => classOf(tally('free', { surveyFixed: n }), 'survey'))).toEqual([1, 2, 3]);
    expect(SEASON_AT.map((n) => classOf(tally('free', { rode: ['ferry', 'steamer', 'road', 'train', 'tank', 'submarine'].slice(0, n) as Tally['rode'] }), 'season'))).toEqual([1, 2, 3]);
    expect(SORTIE_AT.map((s) => classOf(tally('m1', { longestWing: s }), 'sortie'))).toEqual([1, 2, 3]);
  });

  it('read in plain words: short citations and hints, no key letters, Russian only in the forms’ heading', () => {
    for (const m of MEDALS) {
      expect(m.name.length, m.id).toBeLessThanOrEqual(36);
      expect(m.citation.length, m.id).toBeLessThanOrEqual(110);
      expect(m.citation, m.id).toMatch(/^[A-Z].*\.$/);
      if (m.hint !== null) expect(m.hint.length, m.id).toBeLessThanOrEqual(100);
      for (const s of [m.name, m.citation, m.hint ?? '', ...(m.classes ?? []), m.form ?? '']) {
        expect(s, m.id).not.toMatch(/!/);
        expect(s, m.id).not.toMatch(/[Ѐ-ӿ]/);
        // No key letters: a capital standing alone (CLAUDE.md rule 6), as tests/gull/text.test.ts reads them.
        expect(s.replace(/Section G\b/g, ''), m.id).not.toMatch(/(?<![\p{L}\p{N}’'.-])[B-HJ-Z](?![\p{L}\p{N}’'-])/u);
      }
      expect(m.ribbon.length, m.id).toBeGreaterThanOrEqual(3);
      for (const [c, w] of m.ribbon) {
        expect(c, m.id).toMatch(/^#[0-9a-f]{6}$/);
        expect(w, m.id).toBeGreaterThan(0);
      }
      expect(m.issuer === 'garrison', m.id).toBe(m.shape === 'form');
      expect(!!m.form, m.id).toBe(m.issuer === 'garrison');
    }
    expect(FORM_RU).toBe('ФОРМА');
    // A few are secret, and both sides keep some.
    const secret = MEDALS.filter((m) => m.hint === null);
    expect(secret.length).toBeGreaterThanOrEqual(3);
    expect(secret.length).toBeLessThanOrEqual(5);
    expect(MEDALS.filter((m) => m.issuer === 'garrison').length).toBeGreaterThanOrEqual(6);
    expect(titleOf(MEDALS.find((m) => m.id === 'sortie')!, 2)).toBe('The Long Sortie, Five Minutes');
    expect(titleOf(MEDALS.find((m) => m.id === 'cupola')!, 1)).toBe('The Cupola Clasp');
  });
});

describe('the medal case, as kept', () => {
  it('enters an award once, raises its class, and never lowers it', () => {
    let c = emptyCase();
    let e = enterAwards(c, [{ id: 'sortie', cls: 1 }], 'm1');
    expect(e.fresh).toEqual([{ id: 'sortie', cls: 1, raised: false }]);
    c = e.next;
    e = enterAwards(c, [{ id: 'sortie', cls: 1 }], 'free');
    expect(e.fresh).toEqual([]);
    expect(e.next).toBe(c);
    e = enterAwards(c, [{ id: 'sortie', cls: 3 }], 'free');
    expect(e.fresh).toEqual([{ id: 'sortie', cls: 3, raised: true }]);
    expect(e.next.held['sortie']).toEqual({ cls: 3, first: 'm1', raised: 'free' });
    // Failing later loses nothing: a lower class changes nothing.
    expect(enterAwards(e.next, [{ id: 'sortie', cls: 1 }], 'm2').next.held['sortie']!.cls).toBe(3);
    // The old case is not touched.
    expect(c.held['sortie']).toEqual({ cls: 1, first: 'm1' });
    expect(heldCount(e.next)).toBe(1);
  });

  it('goes through storage and back, and reads an old save, nothing, or a bad one, without throwing', () => {
    const { next } = enterAwards(emptyCase(), [{ id: 'file.m1', cls: 2 }, { id: 'g.chalked', cls: 1 }, { id: 'survey', cls: 1 }], 'm1');
    expect(readCase(JSON.parse(JSON.stringify(next)))).toEqual(next);
    // Before medals there was nothing under the key.
    for (const raw of [null, undefined, 'medals', 7, [], {}, { version: 2, held: {} }, { version: 1 }, { version: 1, held: [] }]) expect(readCase(raw)).toEqual(emptyCase());
    // A bad entry is ignored; the good ones beside it stand.
    const r = readCase({ version: 1, held: { 'file.m1': { cls: 9, first: 'm1' }, sortie: { cls: 'two' }, crumb: { cls: 0 }, nope: { cls: 1, first: 'm1' }, plumb: { cls: 1, first: 'Atlantis', raised: 3 } } });
    expect(r.held).toEqual({ 'file.m1': { cls: 3, first: 'm1' }, plumb: { cls: 1, first: 'free' } });
  });

  it('enters what an old save’s progress proves, quietly, and lowers nothing', () => {
    const c = backfill(emptyCase(), [...CAMPAIGN_FILES, 'free'], 15);
    expect(Object.keys(c.held).sort()).toEqual(['campaign', 'file.m1', 'file.m2', 'file.m3', 'file.m4', 'file.m5', 'file.m6', 'survey']);
    expect(c.held['file.m4']).toEqual({ cls: 1, first: 'm4' });
    expect(c.held['survey']).toEqual({ cls: 2, first: 'free' });
    const kept = enterAwards(emptyCase(), [{ id: 'file.m1', cls: 3 }], 'm1').next;
    expect(backfill(kept, ['m1'], 0)).toBe(kept);
    expect(backfill(emptyCase(), [], 7)).toEqual(emptyCase());
  });
});

describe('the watch', () => {
  /** A File 1 run on the stand-in town, started, with a watch (the case as given). */
  function run(held = emptyCase()) {
    const m = new Mission1(m1World(), 3).init();
    m.start();
    const w = new MedalWatch(m, { filesDone: [], held });
    return { m, w, g: m.gull };
  }

  it('hears what the town and the garrison count, on the mission’s clock, once each', () => {
    const { m, w } = run();
    w.step(1 / 60);
    expect(w.take()).toEqual([]);
    m.people.stats.fed = 1;
    m.garrison.stats.chalked = 1;
    m.jets.stats.strikes = 2;
    w.step(1 / 60);
    expect(w.take().map((a) => a.id)).toEqual(['crumb', 'g.chalked', 'g.jet']);
    w.step(1 / 60);
    expect(w.take()).toEqual([]);
    m.people.stats.kicked = 1;
    m.people.stats.swatted = 1;
    m.people.stats.stolen = 1;
    m.helis.stats.strikes = 1;
    m.sam.stats.hid = 1;
    m.carriedOff = true;
    w.step(1 / 60);
    expect(w.take().map((a) => a.id)).toEqual(['boot', 'colleague', 'hatstand', 'g.rotor', 'g.sam', 'g.carried']);
  });

  it('gives nothing again that the case already held at that class', () => {
    const { m, w } = run(enterAwards(emptyCase(), [{ id: 'crumb', cls: 1 }], 'free').next);
    m.people.stats.fed = 3;
    w.step(1 / 60);
    expect(w.take()).toEqual([]);
    expect(w.runAwards()).toEqual([{ id: 'crumb', cls: 1, fresh: false }]);
  });

  it('times the wing without a touch, and starts again on landing', () => {
    const { g, w } = run();
    g.setMode(Mode.Air);
    for (let i = 0; i < 119 * 60; i++) w.step(1 / 60);
    expect(w.take()).toEqual([]);
    g.setMode(Mode.Ground);
    w.step(1 / 60);
    g.setMode(Mode.Air);
    for (let i = 0; i < 60 * 60; i++) w.step(1 / 60);
    expect(w.tally.longestWing).toBeCloseTo(119, 0);
    for (let i = 0; i < 61 * 60; i++) w.step(1 / 60);
    expect(w.take()).toEqual([{ id: 'sortie', cls: 1 }]);
  });

  it('knows a landing on the College cupola and on the cruiser’s forecastle, and not one beside them', () => {
    const { m, g, w } = run();
    const W = m.world;
    const top = Math.max(...[-0.25, 0, 0.25].flatMap((de) => [-0.25, 0, 0.25].map((dn) => W.footAt(CUPOLA.e + de, CUPOLA.n + dn))));
    g.setMode(Mode.Ground);
    g.pos = v3(CUPOLA.e + 6, CUPOLA.n, top + RADIUS);
    w.step(1 / 60);
    g.pos = v3(CUPOLA.e + 1, CUPOLA.n, top - 3 + RADIUS);
    w.step(1 / 60);
    expect(w.tally.cupola).toBe(false);
    g.pos = v3(CUPOLA.e + 1, CUPOLA.n - 1, top + RADIUS);
    w.step(1 / 60);
    expect(w.take()).toEqual([{ id: 'cupola', cls: 1 }]);
    // The forecastle: ahead of A turret on her deck; not on her quarterdeck, and not in the air over it.
    const aft = cruiserAt(0, 80);
    g.pos = v3(aft.e, aft.n, W.waterLevel + deckAt(80) + RADIUS);
    w.step(1 / 60);
    const fwd = cruiserAt(1, -88);
    g.setMode(Mode.Air);
    g.pos = v3(fwd.e, fwd.n, W.waterLevel + deckAt(-88) + 6);
    w.step(1 / 60);
    expect(w.tally.focsle).toBe(false);
    g.setMode(Mode.Ground);
    g.pos = v3(fwd.e, fwd.n, W.waterLevel + deckAt(-88) + RADIUS);
    w.step(1 / 60);
    expect(w.take()).toEqual([{ id: 'forecastle', cls: 1 }]);
    expect(Math.hypot(fwd.e - CRUISER.e, fwd.n - CRUISER.n)).toBeGreaterThan(80);
  });

  it('sees the two missile batteries in free flight only, each within its own radius', () => {
    const { m, g, w } = run();
    g.setMode(Mode.Air);
    const [hill, park] = BATTERY_LINES;
    g.pos = v3(hill!.at[0], hill!.at[1], 60);
    w.step(1 / 60);
    expect(w.tally.batteries).toEqual([]); // File 1: not counted
    (m as unknown as { id: string }).id = 'free';
    g.pos = v3(hill!.at[0] + hill!.r + 1, hill!.at[1], 60);
    w.step(1 / 60);
    expect(w.tally.batteries).toEqual([]);
    g.pos = v3(hill!.at[0] + hill!.r - 1, hill!.at[1], 60);
    w.step(1 / 60);
    expect(w.take()).toEqual([]);
    g.pos = v3(park!.at[0], park!.at[1] - park!.r + 1, 60);
    w.step(1 / 60);
    expect(w.take()).toEqual([{ id: 'batteries', cls: 1 }]);
  });

  it('counts a ride only under way, standing, for long enough; and a train’s roof left by the gull herself', () => {
    const { m, g, w } = run();
    const ferry: Platform = { id: 'ferry', solids: [], delta: v3(0, 0, 0), vel: v3(0, 0, 0) };
    g.setMode(Mode.Ground);
    g.riding = ferry;
    for (let i = 0; i < 10 * 60; i++) w.step(1 / 60);
    expect(w.tally.rode).toEqual([]);
    ferry.vel = v3(2, 0, 0);
    for (let i = 0; i < (RIDE_S - 0.5) * 60; i++) w.step(1 / 60);
    expect(w.tally.rode).toEqual([]);
    for (let i = 0; i < 60; i++) w.step(1 / 60);
    expect(w.tally.rode).toEqual(['ferry']);
    // A train: on her roof, under way, then off into the air with nobody putting her off.
    const train = { id: 'train:dmu-motor:0', kind: 'dmu-motor', vel: v3(8, 0, 0), pose: { e: 0, n: 0, h: 3, heading: 0, pitch: 0, roll: 0 }, data: {} as Record<string, unknown> };
    const pl = { id: train.id, solids: [], delta: v3(0, 0, 0), vel: train.vel, mover: train } as unknown as Platform;
    m.world.platforms.push(pl);
    g.riding = pl;
    g.pos = v3(-300, 200, 3 + 3.9 + RADIUS);
    for (let i = 0; i < (RIDE_S + 1) * 60; i++) w.step(1 / 60);
    expect(w.tally.rode).toEqual(['ferry', 'train']);
    // Put off at the tunnel by the mission: no clasp.
    train.data['alight'] = true;
    g.riding = undefined;
    g.setMode(Mode.Air);
    w.step(1 / 60);
    expect(w.tally.trainRoofOff).toBe(false);
    // Again, and off by herself while the train runs on.
    train.data['alight'] = false;
    g.setMode(Mode.Ground);
    g.riding = pl;
    for (let i = 0; i < (RIDE_S + 1) * 60; i++) w.step(1 / 60);
    g.riding = undefined;
    g.setMode(Mode.Air);
    w.step(1 / 60);
    expect(w.tally.trainRoofOff).toBe(true);
    expect(w.take().map((a) => a.id)).toEqual(['season', 'tunnel']);
  });

  it('names the conveyances as the Season Ticket counts them', () => {
    expect(rideKind('river:Lower Ferry#0', 'ferry')).toBe('ferry');
    expect(rideKind('ferry')).toBe('ferry');
    expect(rideKind('steamer:duke', 'ferry')).toBe('steamer');
    expect(rideKind('road:4:van', 'car')).toBe('road');
    expect(rideKind('road:9:bus', 'bus')).toBe('road');
    expect(rideKind('train:loco:0', 'loco')).toBe('train');
    expect(rideKind('train:dmu-motor:0:doors:l', 'train-doors')).toBeUndefined();
    expect(rideKind('garrison:tank', 'tank')).toBe('tank');
    expect(rideKind('s197')).toBe('submarine');
    expect(rideKind('moorings:12', 'boat')).toBeUndefined();
    expect(rideKind('walker:3', 'person')).toBeUndefined();
  });
});

describe('File 1, flown to its sheet', () => {
  it('earns the Bayard’s Cove Medal on the unseen route, entered as new, and the class is kept', () => {
    let w: MedalWatch | undefined;
    flightHooks.onBegin = (m) => (w = new MedalWatch(m, { filesDone: [], held: emptyCase() }).attach());
    try {
      const f = unseenRoute(m1World());
      const r = f.p.results!;
      expect(r.outcome).toBe('complete');
      w!.finish(r);
      const got = w!.runAwards();
      const medal = got.find((a) => a.id === 'file.m1');
      // Unseen at least (the review's approach says how): the Second Class, or the First with no question raised.
      expect(medal?.cls, JSON.stringify(got)).toBe(r.stats.spotted > 0 ? 1 : r.stats.questions === 0 && r.stats.watcherHits === 0 ? 3 : 2);
      expect(medal!.cls).toBeGreaterThanOrEqual(2);
      expect(medal!.fresh).toBe(true);
      expect(w!.tally.filesDone).toEqual(['m1']);
      // Entered on the case, it is held; the same run again earns nothing new.
      const { next } = enterAwards(emptyCase(), got, 'm1');
      expect(next.held['file.m1']).toEqual({ cls: medal!.cls, first: 'm1' });
      expect(enterAwards(next, got, 'm1').fresh).toEqual([]);
    } finally {
      flightHooks.onBegin = undefined;
    }
  }, 120_000);
});
