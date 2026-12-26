/**
 * The field book (src/gull/game/fieldbook.ts, O-114): the rule of a sighting, the book as kept, the badges and lists
 * computed from the registry, and proof that a sighting changes nothing of a file. The last block flies free flight on
 * the real town to a rare find and has its badge.
 */
import { describe, expect, it } from 'vitest';
import {
  AFTER_LESSONS_S,
  AGAIN_S,
  badgeCount,
  badges,
  emptyBook,
  enter,
  enteredCount,
  entryOf,
  FieldWatch,
  inPicture,
  isBadge,
  LOOK_PASSING_S,
  LOOK_S,
  membersOf,
  nameOf,
  onPage,
  pageOf,
  PAGES,
  reachOf,
  readBook,
  REMARK,
  SELF,
  SETS,
  SET_MIN,
  type FieldBook,
} from '../../src/gull/game/fieldbook';
import { Mode } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import type { Mission } from '../../src/gull/game/mission';
import { createMission } from '../../src/gull/game/operations';
import { beat } from '../../src/gull/game/story';
import { SPECIES, speciesOf, type Creature, type Species } from '../../src/gull/game/wildlife';
import { RARE, TRAITS } from '../../src/gull/game/wildlifePlan';
import { v3 } from '../../src/gull/game/world';
import { figure, hasFigure } from '../../src/gull/ui/silhouettes';
import { flightHooks, unseenRoute } from './m1pilot';
import { m1World } from './m1world';
import { Pilot } from './pilot';
import { realTown } from './realtown';

const DT = 1 / 60;
const HIGH = 120;

/** A mission past its lessons, the gull held high over the town looking north, with only these creatures about. */
function stage(book: FieldBook = emptyBook(), op = 1) {
  const m = new Mission1(m1World(), op).init();
  m.start();
  m.skipTutorial();
  const g = m.gull;
  g.mode = Mode.Air;
  g.pos = v3(-300, 200, HIGH);
  g.yaw = 0;
  g.pitch = 0;
  m.elapsed = 100;
  const creatures: Creature[] = [];
  Object.defineProperty(m, 'wildlife', { value: { creatures, step: () => undefined }, configurable: true });
  const w = new FieldWatch(m, book);
  /** One of these, so far ahead (and to the side, and up). */
  const put = (species: string, ahead: number, side = 0, up = 0, state: Creature['state'] = 'standing'): Creature => {
    const c = { id: creatures.length, species, pos: v3(g.pos.e + side, g.pos.n + ahead, g.pos.h + up), yaw: 0, state, phase: 0, size: speciesOf(species)?.size ?? 0.5 } as unknown as Creature;
    creatures.push(c);
    return c;
  };
  /** Look for so long, the gull where it is. */
  const look = (s: number) => {
    for (let i = 0; i < Math.round(s * 60); i++) {
      m.elapsed += DT;
      w.step(DT);
    }
    return Object.keys(w.book.seen).filter((k) => k !== SELF);
  };
  return { m, g, w, put, look, creatures };
}

describe('the rule of a sighting', () => {
  it('has a reach by size: a sparrow from ten metres or so, a heron from fifty, a porpoise from a hundred and fifty', () => {
    expect(reachOf(0.15)).toBeCloseTo(10, 5);
    expect(reachOf(0.95)).toBeCloseTo(50, 5);
    expect(reachOf(1.5)).toBeCloseTo(150, 5);
    expect(reachOf(3)).toBe(150);
    for (let s = 0.05; s < 3; s += 0.05) expect(reachOf(s + 0.05)).toBeGreaterThanOrEqual(reachOf(s));
    expect(reachOf(0.15, 'house-sparrow')).toBeLessThan(12);
    // And of every species, from outside the distance it keeps; a shy one, by a second of flying.
    for (const s of SPECIES) expect(reachOf(s.size, s.id), s.id).toBeGreaterThan(Math.max(TRAITS[s.id]?.flush ?? 0, TRAITS[s.id]?.shy ?? 0) * 1.3);
    expect(reachOf(speciesOf('kingfisher')!.size, 'kingfisher')).toBeGreaterThan(20);
  });

  it('enters a small, a middling and a large creature inside its reach, and not outside it', () => {
    for (const id of ['house-sparrow', 'grey-heron', 'porpoise']) {
      const r = reachOf(speciesOf(id)!.size, id);
      const near = stage();
      near.put(id, r - 1);
      expect(near.look(LOOK_S + 0.3), id).toEqual([id]);
      const far = stage();
      far.put(id, r + 1);
      expect(far.look(5), id).toEqual([]);
    }
  });

  it('wants a second and a half of looking, and less of a thing on the wing', () => {
    const a = stage();
    a.put('grey-heron', 30);
    expect(a.look(LOOK_S - 0.2)).toEqual([]);
    expect(a.look(0.4)).toEqual(['grey-heron']);
    const b = stage();
    b.put('swift', 15, 0, 0, 'flying');
    expect(b.look(LOOK_PASSING_S - 0.2)).toEqual([]);
    expect(b.look(0.4)).toEqual(['swift']);
  });

  it('adds up glimpses close together, and forgets one long past', () => {
    const a = stage();
    const c = a.put('porpoise', 80);
    for (let i = 0; i < 3; i++) {
      c.seen = true;
      a.look(0.6);
      c.seen = false;
      a.look(4);
    }
    expect(Object.keys(a.w.book.seen)).toContain('porpoise');
    const b = stage();
    const d = b.put('porpoise', 80);
    for (let i = 0; i < 5; i++) {
      d.seen = true;
      b.look(0.6);
      d.seen = false;
      b.look(9);
    }
    expect(Object.keys(b.w.book.seen)).not.toContain('porpoise');
  });

  it('enters nothing outside the picture, behind, above or to the side', () => {
    for (const [ahead, side, up] of [[-20, 0, 0], [5, 30, 0], [5, 0, 28], [5, -30, 0]] as const) {
      const s = stage();
      s.put('grey-heron', ahead, side, up);
      expect(s.look(4), `${ahead} ${side} ${up}`).toEqual([]);
    }
    const s = stage();
    // The picture follows the view: looking down, what is below is in it.
    expect(inPicture({ pos: s.g.pos, yaw: 0, pitch: -1 }, v3(-300, 210, HIGH - 16))).toBe(true);
    expect(inPicture({ pos: s.g.pos, yaw: 0, pitch: 0.6 }, v3(-300, 210, HIGH - 16))).toBe(false);
  });

  it('enters nothing through a wall, in a tumble, in a dark room, in a lesson, or that is not to be seen', () => {
    const wall = stage();
    wall.put('grey-heron', 30);
    let blocked = true;
    const clear = wall.m.world.lineOfSight.bind(wall.m.world);
    wall.m.world.lineOfSight = (a, b, ...r) => !blocked && clear(a, b, ...r);
    expect(wall.look(4)).toEqual([]);
    blocked = false;
    expect(wall.look(2)).toEqual(['grey-heron']);

    const fall = stage();
    fall.put('grey-heron', 30);
    fall.g.mode = Mode.Tumble;
    expect(fall.look(4)).toEqual([]);

    const dark = stage();
    dark.put('grey-heron', 30);
    dark.m.world.rooms.push({} as never);
    dark.m.world.roomAt = () => ({}) as never;
    expect(dark.look(4)).toEqual([]);

    const under = stage();
    under.put('grey-seal', 60).seen = false;
    expect(under.look(6)).toEqual([]);

    const taught = stage();
    taught.put('grey-heron', 30);
    let lessons = true;
    taught.m.inLessons = () => lessons;
    expect(taught.look(5)).toEqual([]);
    lessons = false;
    expect(taught.look(AFTER_LESSONS_S - 1)).toEqual([]);
    expect(taught.look(4)).toEqual(['grey-heron']);
  });

  it('counts a species again only once it has been out of view a while', () => {
    const s = stage();
    const c = s.put('grey-heron', 30);
    s.look(200);
    expect(s.w.book.seen['grey-heron']!.n).toBe(0);
    c.seen = false;
    s.look(AGAIN_S + 2);
    c.seen = true;
    s.look(3);
    expect(s.w.book.seen['grey-heron']!.n).toBe(1);
    expect(s.w.run.seen).toEqual(['grey-heron']);
    expect(s.w.run.fresh).toEqual([{ kind: 'species', id: 'grey-heron' }]);
  });

  it('lets every species in the registry be entered, and says where and in which file', () => {
    for (const x of SPECIES) {
      if (x.id === SELF) continue;
      const s = stage();
      s.put(x.id, reachOf(x.size, x.id) * 0.6);
      expect(s.look(3), x.id).toEqual([x.id]);
      expect(s.w.book.seen[x.id]!.first).toBe('m1');
      expect(s.w.book.seen[x.id]!.at!.length).toBeGreaterThan(3);
      expect(s.w.take().some(isBadge), x.id).toBe(x.rarity === 'rare');
      expect(s.w.take()).toEqual([]);
    }
  });

  it('has Mother remark on a rare find, as colour, once in three minutes, and not to a hunted gull', () => {
    const s = stage();
    const said: string[] = [];
    s.m.sayLine = ((id: string, n: number, v: Record<string, string>) => said.push(`${id} ${n} ${v.what}`)) as never;
    s.m.radioQuiet = () => true;
    s.put('grey-heron', 30);
    s.look(3);
    expect(said).toEqual([]);
    s.put('peregrine', 30);
    s.look(3);
    expect(said).toEqual([`${REMARK} 0 ${speciesOf('peregrine')!.name}`]);
    s.put('fox', 30);
    s.look(60);
    expect(said.length).toBe(1);
    s.look(130);
    s.put('otter', 30);
    s.look(3);
    expect(said.length).toBe(2);
    const loud = stage();
    loud.m.sayLine = (() => said.push('x')) as never;
    loud.m.radioQuiet = () => false;
    loud.put('fox', 30);
    loud.look(40);
    loud.m.radioQuiet = () => true;
    loud.look(5);
    expect(said.length).toBe(2);
    const names = badges().map((b) => b.name);
    for (const l of beat(REMARK).lines) {
      expect(l.priority).toBe('flavour');
      for (const n of names) expect(l.text.replace('%what%', n).length, l.text).toBeLessThan(140);
    }
  });
});

describe('the book as kept', () => {
  it('has the operative on its first page from the start', () => {
    expect(emptyBook().seen).toEqual({ [SELF]: { first: 'self', n: 0 } });
    expect(PAGES[0]!.id).toBe('gulls');
    expect(onPage('gulls')[0]!.id).toBe(SELF);
    expect(enteredCount(emptyBook())).toBe(1);
  });

  it('is read leniently: nothing is thrown on, bad entries are left out, unknown species are kept', () => {
    for (const bad of [null, undefined, 3, 'x', [], {}, { version: 2, seen: { fox: { first: 'free', n: 1 } } }, { version: 1, seen: [], sets: 4 }]) expect(readBook(bad)).toEqual(emptyBook());
    const b = readBook({
      version: 1,
      seen: { fox: { first: 'm3', at: 'The Quay', n: 2.7 }, otter: { first: 'nowhere', at: 9, n: -4 }, 'Bad Id': { first: 'free', n: 1 }, rook: null, 'white-tailed-plover': { first: 'free', n: 1 }, [SELF]: { first: 'm1', n: 5 } },
      sets: { gulls: 'm1', river: 7, 'No!': 'm1' },
    });
    expect(b.seen).toEqual({ [SELF]: { first: 'self', n: 5 }, fox: { first: 'm3', at: 'The Quay', n: 2 }, otter: { first: 'free', n: 0 }, 'white-tailed-plover': { first: 'free', n: 1 } });
    expect(b.sets).toEqual({ gulls: 'm1', river: 'free' });
    expect(readBook(JSON.parse(JSON.stringify(b)))).toEqual(b);
  });

  it('is only ever added to: a second sighting keeps the first, and a badge once sewn on stays', () => {
    let b = emptyBook();
    b = enter(b, 'fox', 'm3', 'The Quay').next;
    const again = enter(b, 'fox', 'free', 'Kingswear');
    expect(again.fresh).toEqual([]);
    expect(again.next.seen.fox).toEqual({ first: 'm3', at: 'The Quay', n: 1 });
    expect(b.seen.fox!.n).toBe(0);
    // A list completed, then lengthened by a new species: the badge stays.
    for (const s of onPage('gulls')) b = enter(b, s.id, 'free').next;
    expect(b.sets.gulls).toBe('free');
    const extra: Species = { ...SPECIES[0]!, id: 'ivory-gull', name: 'Ivory Gull', rarity: 'common' };
    expect(enter(b, 'fox', 'free', undefined, [...SPECIES, extra]).next.sets.gulls).toBe('free');
    expect(entryOf(b, 'constructor')).toBeUndefined();
  });
});

describe('the pages, the badges and the lists', () => {
  it('put every species on one page, none of them empty', () => {
    const all = PAGES.flatMap((p) => onPage(p.id));
    expect(all.length).toBe(SPECIES.length);
    expect(new Set(all).size).toBe(SPECIES.length);
    for (const p of PAGES) expect(onPage(p.id).length, p.id).toBeGreaterThanOrEqual(3);
  });

  it('give every rare species a badge, and every list its own when its last line is entered', () => {
    expect(badges().map((s) => s.id)).toEqual(SPECIES.filter((s) => s.rarity === 'rare').map((s) => s.id));
    for (const set of SETS) {
      const on = membersOf(set);
      expect(on.length, set.id).toBeGreaterThanOrEqual(SET_MIN);
      let b = emptyBook();
      delete b.seen[SELF];
      for (const s of on.slice(0, -1)) {
        const r = enter(b, s.id, 'free');
        b = r.next;
        expect(r.fresh.some((f) => f.id === set.id), set.id).toBe(false);
      }
      const last = enter(b, on.at(-1)!.id, 'free');
      expect(last.fresh, set.id).toContainEqual({ kind: 'set', id: set.id });
      expect(nameOf({ kind: 'set', id: set.id })).toBe(set.name);
    }
    let whole = emptyBook();
    for (const s of SPECIES) if (s.id !== SELF) whole = enter(whole, s.id, 'free').next;
    expect(Object.keys(whole.sets).sort()).toEqual(SETS.map((s) => s.id).sort());
    expect(badgeCount(whole)).toBe(badges().length + SETS.length);
  });

  it('take in a species added to the registry with no line changed: its page, its badge, its figure, its lists', () => {
    const smew: Species = { id: 'smew', name: 'Smew', rarity: 'rare', note: 'A note.', kind: 'bird', haunt: 'Somewhere', size: 0.4 };
    const table = [...SPECIES, smew];
    expect(PAGES.some((p) => onPage(p.id, table).includes(smew))).toBe(true);
    expect(pageOf(smew, [{ species: 'smew', e: -1075, n: 1385, r: 9, count: 1, on: 'water' } as never])).toBe('river');
    expect(badges(table)).toContain(smew);
    expect(membersOf(SETS.find((s) => s.id === 'whole')!, table)).toContain(smew);
    let b = emptyBook();
    for (const s of SPECIES) if (s.id !== SELF) b = enter(b, s.id, 'free', undefined, table).next;
    expect(b.sets.whole).toBeUndefined();
    expect(enter(b, 'smew', 'free', undefined, table).next.sets.whole).toBe('free');
    expect(hasFigure('smew')).toBe(false);
    expect(figure('smew', 'bird').length).toBeGreaterThan(3);
    // (fieldbookAdded.test.ts plays with it in the registry, and draws its page and its badge.)
  });

  it('have a figure for every species of today, inside its box', () => {
    for (const s of SPECIES) {
      expect(hasFigure(s.id), s.id).toBe(true);
      for (const p of figure(s.id, s.kind)) {
        expect(p.d, s.id).not.toMatch(/NaN|Infinity/);
        const nums = [...p.d.matchAll(/-?[\d.]+/g)].map((x) => +x[0]);
        expect(Math.min(...nums), s.id).toBeGreaterThan(-8);
        expect(Math.max(...nums), s.id).toBeLessThan(108);
      }
    }
  });
});

describe('a file is not changed by it', () => {
  it('File 1 flown to its sheet is the same file to the last step with the book open or shut', () => {
    const run = (watch: boolean) => {
      let w: FieldWatch | undefined;
      flightHooks.onBegin = (m) => void (w = watch ? new FieldWatch(m, emptyBook()).attach() : undefined);
      try {
        const f = unseenRoute(m1World());
        const m = f.m;
        return { w, at: JSON.stringify([m.gull.pos, m.gull.yaw, m.elapsed, f.p.results, m.alert.level, m.alert.peak, m.stats, m.objectives.map((o) => [o.id, o.state]), m.wildlife.creatures.map((c) => c.pos)]) };
      } finally {
        flightHooks.onBegin = undefined;
      }
    };
    const a = run(true);
    const b = run(false);
    expect(a.at).toBe(b.at);
    // It did see something: the proof is not an empty one.
    expect(a.w!.run.seen.length).toBeGreaterThan(0);
    // And the same flight fills the same book.
    expect(run(true).w!.book).toEqual(a.w!.book);
  });
});

describe('free flight on the real town', () => {
  it('has a rare find for a gull that flies to its haunt and looks: Fares, at Kingswear station', { timeout: 240000 }, () => {
    const town = realTown();
    let m: Mission | undefined;
    for (let seed = 1; seed < 12; seed++) {
      m = createMission('free', town, seed);
      if (m.wildlife.wild.some((c) => c.species === 'cat-station')) break;
    }
    const cat = m!.wildlife.wild.find((c) => c.species === 'cat-station')!;
    expect(cat).toBeDefined();
    const w = new FieldWatch(m!, emptyBook()).attach();
    m!.start();
    const p = new Pilot(m!);
    const g = m!.gull;
    const seen = () => !!entryOf(w.book, 'cat-station');
    for (let i = 0; i < 150 * 60 && !seen(); i++) {
      // Up, over the river, and round over the cat, the view on it as a player's would be.
      const d = Math.hypot(cat.pos.e - g.pos.e, cat.pos.n - g.pos.n);
      const over = d > 45 ? 38 : 16;
      if (d > 14) p.look(Math.atan2(cat.pos.e - g.pos.e, cat.pos.n - g.pos.n), Math.max(-0.6, Math.min(0.5, d > 45 ? (over - g.pos.h) / 40 : Math.atan2(cat.pos.h - g.pos.h, d))));
      p.step({ flap: g.pos.h < over });
    }
    expect(seen()).toBe(true);
    expect(w.run.fresh).toContainEqual({ kind: 'species', id: 'cat-station' });
    expect(w.book.seen['cat-station']!.first).toBe('free');
    expect(RARE.map((r) => r.species)).toContain('cat-station');
  });
});
