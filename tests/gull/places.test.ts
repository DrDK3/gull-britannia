import { describe, expect, it } from 'vitest';
import { PLACES, PlaceWatch, SHORE_NAME, outside, placeAt, shoreAt } from '../../src/gull/game/places';

/** The map the town's data covers (public/geo/manifest.json). */
const DOMAIN = { eMin: -3200, eMax: 3600, nMin: -5200, nMax: 4560 };

describe('the gazetteer of 1967', () => {
  it('gives every place one id, a name, a reach, and a position on the map', () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    for (const p of PLACES) {
      expect(p.name.trim().length, p.id).toBeGreaterThan(2);
      expect(p.r, p.id).toBeGreaterThanOrEqual(10);
      expect(p.at.length, p.id).toBeGreaterThan(0);
      for (const [e, n] of p.at) {
        expect(e > DOMAIN.eMin && e < DOMAIN.eMax, p.id).toBe(true);
        expect(n > DOMAIN.nMin && n < DOMAIN.nMax, p.id).toBe(true);
      }
    }
  });

  it('names nothing that was not there in 1967, and no key', () => {
    for (const p of PLACES) {
      expect(p.name, p.id).not.toMatch(/marina|darthaven|haven|apartments|park ?& ?ride|leisure|visitor/i);
      expect(p.name, p.id).not.toMatch(/[{}]/);
    }
  });

  it('puts each town’s places on that town’s side of the river', () => {
    for (const p of PLACES) {
      if (p.shore !== 'dartmouth' && p.shore !== 'kingswear') continue;
      // Away from the water's edge, the land a place stands on is its own town's (or the country beyond it).
      for (const [e, n] of p.at) {
        const s = shoreAt(e, n, false);
        expect(s === p.shore || s === 'country', `${p.id} at ${e}, ${n} reads ${s}`).toBe(true);
      }
    }
  });

  it('names the places a player meets first', () => {
    expect(placeAt(-318, 60)?.id).toBe('bayards-cove');
    expect(placeAt(-317, 394)?.id).toBe('boat-float');
    // The station stands between the Boat Float and the Embankment: the most particular name wins.
    expect(placeAt(-277, 372)?.id).toBe('dartmouth-station');
    expect(placeAt(-397, 346)?.id).toBe('st-saviours');
    // The Butterwalk stands on Duke Street, off the north-west corner of the Boat Float (docs/1967/landmarks.md).
    expect(placeAt(-383, 420)?.id).toBe('butterwalk');
    expect(placeAt(-306, 452)?.id).toBe('bandstand');
    expect(placeAt(60, 88)?.id).toBe('kingswear-station');
    expect(placeAt(535, -670)?.id).toBe('dartmouth-castle');
    expect(placeAt(960, -661)?.id).toBe('kingswear-castle');
    expect(placeAt(240, 262)?.id).toBe('goods-yard');
    expect(placeAt(-382, 558)?.id).toBe('bus-park');
    expect(placeAt(-443, 522)?.id).toBe('cinema');
    // The two old inns are named on their own roofs; Higher Street keeps its name beside the Cherub, and the church
    // keeps its own across Church Close from the Seven Stars.
    expect(placeAt(-387, 321)?.id).toBe('seven-stars');
    expect(placeAt(-376, 265)?.id).toBe('cherub');
    expect(placeAt(-376, 280)?.id).toBe('higher-street');
    expect(placeAt(-397, 346)?.id).toBe('st-saviours');
    // The middle of the river off the Embankment has no name of its own.
    expect(placeAt(-130, 230)).toBeUndefined();
  });

  it('names Start Bay south of the Range, where File 9 looks for its periscope', () => {
    // The Dorothy May, where the file begins, lies in the Range; the bay's own water has the bay's name.
    expect(placeAt(872, -1440)).toBeUndefined();
    expect(SHORE_NAME[shoreAt(872, -1440, true)]).toBe('The Range');
    for (const [e, n] of [[1030, -1700], [700, -1900], [1380, -2000], [1030, -2280]] as const) expect(placeAt(e, n)?.name).toBe('Start Bay');
  });

  it('falls back to the town, the river, the sea or the country', () => {
    expect(shoreAt(-560, 250, false)).toBe('dartmouth');
    expect(shoreAt(320, 20, false)).toBe('kingswear');
    expect(shoreAt(-130, 230, true)).toBe('river');
    expect(shoreAt(900, -1300, true)).toBe('sea');
    expect(shoreAt(-2900, 3000, false)).toBe('country');
    expect(shoreAt(3000, 2500, false)).toBe('country');
    for (const s of ['dartmouth', 'kingswear', 'river', 'sea', 'country'] as const) expect(SHORE_NAME[s].length).toBeGreaterThan(3);
  });

  it('lets a place hold on a little past its edge, so a boundary does not flicker', () => {
    const cove = PLACES.find((p) => p.id === 'bayards-cove')!;
    // A point just outside the cove's reach, to the south-west, where no other place reaches.
    let e = -318;
    let n = 62;
    while (outside(cove, e, n) < 4) {
      e -= 1;
      n -= 0.2;
    }
    expect(placeAt(e, n)?.id).not.toBe('bayards-cove');
    expect(placeAt(e, n, cove)?.id).toBe('bayards-cove');
    expect(placeAt(e - 30, n, cove)?.id).not.toBe('bayards-cove');
  });
});

describe('the place watch', () => {
  const DT = 0.1;

  it('names where the gull starts at once, with the town', () => {
    const w = new PlaceWatch();
    const r = w.step(-318, 60, false, 0);
    expect(r).toMatchObject({ id: 'bayards-cove', name: "Bayard's Cove", town: 'Dartmouth', since: 0 });
  });

  it('gives the river and the towns no second name', () => {
    const w = new PlaceWatch();
    expect(w.step(-130, 230, true, 0)).toMatchObject({ id: 'river', name: 'The River Dart', town: undefined });
    const v = new PlaceWatch();
    expect(v.step(-560, 250, false, 0)).toMatchObject({ id: 'dartmouth', name: 'Dartmouth', town: undefined });
  });

  it('does not change its mind for a gull that only clips a corner', () => {
    const w = new PlaceWatch();
    w.step(-130, 230, true, 0);
    // Three tenths of a second over the Lower Ferry slip, then back over the river.
    for (let i = 0; i < 3; i++) expect(w.step(-296, 104, false, DT).id).toBe('river');
    expect(w.step(-130, 230, true, DT).id).toBe('river');
    // The clip does not count towards the next change.
    for (let i = 0; i < 5; i++) expect(w.step(-296, 104, false, DT).id).toBe('river');
    expect(w.step(-296, 104, false, DT).id).toBe('lower-ferry-dartmouth');
  });

  it('counts the time since the name changed, and starts again at each change', () => {
    const w = new PlaceWatch();
    w.step(-318, 60, false, 0);
    for (let i = 0; i < 20; i++) w.step(-318, 60, false, DT);
    expect(w.step(-318, 60, false, DT).since).toBeCloseTo(2.1, 5);
    let r = w.step(-317, 394, true, DT);
    for (let i = 0; i < 10 && r.id !== 'boat-float'; i++) r = w.step(-317, 394, true, DT);
    expect(r).toMatchObject({ id: 'boat-float', name: 'The Boat Float', town: 'Dartmouth', since: 0 });
  });

  it('holds still while the clock does', () => {
    const w = new PlaceWatch();
    w.step(-130, 230, true, 0);
    for (let i = 0; i < 50; i++) expect(w.step(-317, 394, true, 0).id).toBe('river');
  });

  it('is the same every time', () => {
    const fly = () => {
      const w = new PlaceWatch();
      const seen: string[] = [];
      // Up the Embankment from Bayard's Cove to Coronation Park at 12 m/s.
      for (let i = 0; i <= 700; i++) {
        const id = w.step(-290 + 15 * Math.sin(i / 40), 0 + i * 1.2, false, DT).id;
        if (seen[seen.length - 1] !== id) seen.push(id);
      }
      return seen;
    };
    const a = fly();
    expect(a).toEqual(fly());
    expect(a[0]).toBe('bayards-fort');
    expect(a).toContain('south-embankment');
    expect(a).toContain('dartmouth-station');
    expect(a[a.length - 1]).toBe('coronation-park');
  });
});
