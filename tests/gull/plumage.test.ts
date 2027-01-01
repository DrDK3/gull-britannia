/**
 * The player's gull close to (agent portrait; src/gull/view/plumage.ts): what each vertex is, the feathers it has, and that no
 * line is drawn round it. No renderer: the shader itself is looked at in pictures and by the browser suites' `watchShaders`.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GULL_SIZE, coated, plumage } from '../../src/gull/view/fauna/flockPlumage';
import { COATS, COAT_STEP, coatNumber, flockMaterial } from '../../src/gull/view/fauna/flockSkin';
import { GullFlock, GullModel, gullGeometry, type GullAnim } from '../../src/gull/view/gullModel';
import { PAL } from '../../src/gull/view/palette';
import { rigMaterial } from '../../src/gull/view/rig';
import { AGAINST_SKY, FEATHER, GULL_LIGHT, MARK, PLUME, WING_PATTERN, againstSky, featherShown, gullMaterial, markShown, wingShown } from '../../src/gull/view/plumage';

const BASE: GullAnim = { time: 0, airborne: false, flapPhase: 0, flapping: false, braking: false, diving: false, tumbling: false, walk: 0, walkPhase: 0, floating: false, yawRate: 0, speed: 0 };
const hero = gullGeometry('hero');
const kindOf = (i: number) => hero.plume![i * 4 + 3]!;

describe("the player's gull close to", () => {
  it('knows what every part of it is', () => {
    const seen = new Map<number, number>();
    for (let i = 0; i < hero.position.length / 3; i++) seen.set(kindOf(i), (seen.get(kindOf(i)) ?? 0) + 1);
    for (const [name, k] of Object.entries(PLUME)) if (name !== 'plain') expect(seen.get(k) ?? 0, name).toBeGreaterThan(50);
    expect(seen.get(PLUME.plain) ?? 0).toBe(0);
  });

  it('has no line round it: no second skin, and fewer vertices than when it had one', () => {
    // (With the hairline's shell: 15,422 vertices and 6,822 triangles.)
    expect(hero.position.length / 3).toBeLessThan(15422);
    expect(hero.index.length / 3).toBeLessThan(6822);
    expect('outline' in PAL).toBe(false);
  });

  it('has a tail of twelve feathers, and the same number of flight feathers on each wing', () => {
    const of = (kind: number, side?: number) => {
      const ids = new Set<number>();
      for (let i = 0; i < hero.position.length / 3; i++) if (kindOf(i) === kind && (side === undefined || Math.sign(hero.position[i * 3]!) === side)) ids.add(hero.plume![i * 4 + 2]!);
      return ids.size;
    };
    expect(of(PLUME.tail)).toBe(12);
    expect(of(PLUME.flight, 1)).toBe(27);
    expect(of(PLUME.flight, -1)).toBe(27);
  });

  it('numbers each wing feather so that its pattern is found: ten primaries and seventeen secondaries a side', () => {
    const at = [new Set<number>(), new Set<number>()];
    for (let i = 0; i < hero.position.length / 3; i++) if (kindOf(i) === PLUME.flight) at[hero.position[i * 3]! < 0 ? 0 : 1]!.add(hero.plume![i * 4 + 2]!);
    for (const [side, ids] of at.entries()) {
      const n = [...ids].map((x) => x - side * FEATHER.wing).sort((a, b) => a - b);
      expect(n).toEqual(Array.from({ length: 27 }, (_, i) => FEATHER.primary + i));
    }
    expect(FEATHER.primary + 10).toBe(FEATHER.secondary);
    // Each side of a vane is one colour: its bands are the shader's, or they are cut a triangle at a time and dash.
    const tones = new Set<string>();
    for (let i = 0; i < hero.position.length / 3; i++) if (kindOf(i) === PLUME.flight) tones.add([0, 1, 2].map((c) => hero.color[i * 3 + c]!.toFixed(3)).join());
    expect(tones.size).toBe(2);
  });

  it('has the herring gull\'s own pattern: a white trailing edge, black outer primaries tipped white, mirrors on the last two', () => {
    const P = WING_PATTERN.primaries;
    expect(P.length).toBe(10);
    for (const [j, [grey, from, to, tip]] of P.entries()) {
      expect(tip - grey > 0.1, `primary ${j} has black`).toBe(j >= 4);
      expect(to > from, `primary ${j} has a mirror`).toBe(j >= 8);
      if (j >= 8) { expect(from).toBeGreaterThan(grey); expect(to).toBeLessThan(tip); }
      if (j > 4) expect(grey).toBeLessThan(P[j - 1]![0]);
    }
    expect(WING_PATTERN.secondary).toBeGreaterThan(0.75);
  });

  it('has a back as grey as a herring gull\'s, a clear step from her white and her black, and cooler than either', () => {
    const c = (hex: number) => new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
    const L = (hex: number) => { const q = c(hex); return 116 * Math.cbrt(0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b) - 16; };
    expect(L(PAL.mantleHers)).toBeGreaterThan(50);
    expect(L(PAL.mantleHers)).toBeLessThan(60);
    expect(L(PAL.gullWhite) - L(PAL.mantleHers)).toBeGreaterThan(35);
    expect(L(PAL.mantleHers) - L(PAL.primary)).toBeGreaterThan(40);
    const grey = c(PAL.mantleHers);
    expect(grey.b / grey.r).toBeGreaterThan(1.2);
    expect(grey.b / grey.r).toBeLessThan(1.7);
  });

  it('draws no mark finer than its pixels: whole close to, next to nothing at a pixel, and never a jump between', () => {
    expect(markShown(8, MARK.tip)).toBe(1);
    expect(markShown(1, MARK.tip)).toBeLessThan(0.15);
    expect(markShown(1, MARK.mirror)).toBeLessThan(0.5);
    expect(featherShown(12)).toBe(1);
    expect(featherShown(2.5)).toBe(0); // (2.5 pixels: a secondary from the chase camera)
    for (let px = 0.5; px < 14; px += 0.1) {
      expect(markShown(px + 0.1, MARK.tip)).toBeGreaterThanOrEqual(markShown(px, MARK.tip));
      expect(markShown(px + 0.1, MARK.tip) - markShown(px, MARK.tip)).toBeLessThan(0.05);
      expect(featherShown(px + 0.1)).toBeGreaterThanOrEqual(featherShown(px));
      expect(featherShown(px + 0.1) - featherShown(px)).toBeLessThan(0.1);
    }
  });

  it('is one tone across a wing that is a line, and has her pattern wherever there is a wing to have it on', () => {
    expect(wingShown(0.05, 0.011)).toBeLessThan(0.05); // (edge on, from the chase camera: two and a half pixels)
    expect(wingShown(0.3, 0.03)).toBe(0); // (49 pixels across, at File 6's end)
    expect(wingShown(0.6, 0.011)).toBe(1); // (over the roofs)
    for (let a = 0; a < 1; a += 0.01) expect(Math.abs(wingShown(a + 0.01, 0.011) - wingShown(a, 0.011))).toBeLessThan(0.05);
  });

  it('measures each vane from its shaft to its edges, and the eye from its middle to its ring', () => {
    for (let i = 0; i < hero.position.length / 3; i++) {
      const [a, b] = [hero.plume![i * 4]!, hero.plume![i * 4 + 1]!];
      if (kindOf(i) === PLUME.flight || kindOf(i) === PLUME.tail) {
        expect(a).toBeGreaterThanOrEqual(-1e-6);
        expect(a).toBeLessThanOrEqual(1 + 1e-6);
        expect(Math.abs(b)).toBeLessThanOrEqual(1 + 1e-6);
      } else if (kindOf(i) === PLUME.eye) expect(Math.hypot(a, b)).toBeLessThan(1.01);
    }
  });

  it('blinks seldom, and not at all under reduced motion; its eye goes up when the player looks up', () => {
    const at = new THREE.Vector3();
    const run = (still: boolean, pitch: number) => {
      const m = new GullModel();
      m.still = still;
      m.watch({ pitch });
      let shut = 0;
      for (let i = 0; i < 60 * 60; i++) {
        m.pose(at, 0, 0, { ...BASE, time: i / 60 }, 1 / 60);
        if (GULL_LIGHT.blink.value > 0.5) shut++;
      }
      return shut;
    };
    const shut = run(false, 0.3);
    expect(shut).toBeGreaterThan(40); // (about thirteen in a minute, each shut for an eighth of a second)
    expect(shut).toBeLessThan(180);
    expect(run(true, 0.3)).toBeLessThan(shut);
    const up = new GullModel();
    up.watch({ pitch: 0.6 });
    up.pose(at, 0, 0, { ...BASE, airborne: true, speed: 12 }, 1 / 60);
    const high = GULL_LIGHT.gaze.value.y;
    up.watch({ pitch: -0.6 });
    up.pose(at, 0, 0, { ...BASE, airborne: true, speed: 12 }, 1 / 60);
    expect(high).toBeGreaterThan(GULL_LIGHT.gaze.value.y);
  });

  it('lays its soles on the slope it stands on', () => {
    const foot = (ahead: number) => {
      const m = new GullModel();
      for (let i = 0; i < 60; i++) m.pose(new THREE.Vector3(), 0, 0, { ...BASE, slopeAhead: ahead }, 1 / 60);
      const rig = (m as unknown as { rig: { def: { index: Record<string, number> }; world: THREE.Matrix4[] } }).rig;
      const e = rig.world[rig.def.index.footR!]!.elements;
      return Math.asin(-e[9]! / Math.hypot(e[8]!, e[9]!, e[10]!));
    };
    expect(foot(0.4) - foot(0)).toBeCloseTo(0.4, 1);
  });

  it('is one material for the page', () => {
    expect(gullMaterial(PAL)).toBe(gullMaterial(PAL));
  });

  it('is dark before a bright sky and nowhere else: what is behind her is read from the lens', () => {
    const flat = () => 0;
    const hill = (e: number) => (e > 200 ? 150 : 0);
    const gull = { e: 0, n: 0, h: 30 };
    // From behind and above, as the chase camera has her: the ground is behind her. From under her: the sky, or a hill.
    expect(againstSky({ e: -5, n: 0, h: 31.5 }, gull, flat)).toBe(0);
    expect(againstSky({ e: -5, n: 0, h: 28.5 }, gull, flat)).toBe(1);
    expect(againstSky({ e: -5, n: 0, h: 29.2 }, gull, hill)).toBe(0);
    // At the horizon a part of it.
    const part = againstSky({ e: -5, n: 0, h: 30 }, gull, flat);
    expect(part).toBeGreaterThan(0.2);
    expect(part).toBeLessThan(0.8);
    for (const v of AGAINST_SKY) expect(v).toBeLessThan(0.5);
  });
});

describe('the other gulls (agent flock): the same rule, and no dash on them either', () => {
  const geo = gullGeometry('flock');
  const kind = (i: number) => geo.plume![i * 4 + 3]!;
  const all = Array.from({ length: geo.position.length / 3 }, (_, i) => i);
  const tone = (c: Float32Array, i: number) => [0, 1, 2].map((k) => c[i * 3 + k]!.toFixed(3)).join();
  const COAT_LIST = Object.keys(COATS).map((k) => { const [species, age] = k.split(':'); return { species: species!, age: age as 'adult' | 'first' | 'second' }; });

  it('have every flight feather one colour to a side, in every coat: its marks are the shader\'s, by the pixels they have', () => {
    for (const w of COAT_LIST) {
      const c = plumage(geo, w);
      for (const below of [false, true]) {
        const tones = new Set(all.filter((i) => kind(i) === PLUME.flight && geo.plume![i * 4 + 2]! >= FEATHER.below === below).map((i) => tone(c, i)));
        // (A black-headed gull's hand is a white blade: its inner primaries' roots are white too.)
        expect(tones.size, `${w.species} ${w.age} ${below ? 'under' : 'over'}`).toBeLessThanOrEqual(w.species === 'black-headed-gull' && !below ? 2 : 1);
      }
      // The coverts and the black of the folded wing are not painted a triangle at a time.
      expect(new Set(all.filter((i) => kind(i) === PLUME.folded && geo.position[i * 3 + 2]! > 0.119).map((i) => tone(c, i))).size).toBe(1);
    }
  });

  it('number their feathers as hers are, with the underside told apart', () => {
    for (const below of [0, FEATHER.below]) {
      const ids = new Set(all.filter((i) => kind(i) === PLUME.flight && (geo.plume![i * 4 + 2]! >= FEATHER.below) === below > 0).map((i) => (geo.plume![i * 4 + 2]! - below) % FEATHER.wing));
      expect([...ids].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => FEATHER.primary + i));
    }
    for (const i of all) if (kind(i) === PLUME.flight || kind(i) === PLUME.tail) expect(Math.sign(geo.normal[i * 3 + 1]!)).toBe(geo.plume![i * 4 + 2]! >= FEATHER.below ? -1 : 1);
  });

  it('have a coat for every species and age the game sends, and wearing one changes no other bird', () => {
    for (const species of Object.keys(GULL_SIZE)) expect(COATS[`${species}:adult`], species).toBeDefined();
    for (const age of ['first', 'second']) expect(COATS[`herring-gull:${age}`]).toBeDefined();
    const fl = new GullFlock(3);
    fl.wear(1, { species: 'great-black-backed-gull', age: 'adult' });
    const a = fl.mesh.geometry.getAttribute('aPlume');
    const n = a.count / 3;
    const coat = (i: number) => Math.floor(a.getW(i) / COAT_STEP);
    expect([0, n, 2 * n].map(coat)).toEqual([0, coatNumber('great-black-backed-gull:adult'), 0]);
    expect(Array.from(coated(geo, { species: 'herring-gull', age: 'adult' }))).toEqual(Array.from(geo.plume!));
    fl.dispose();
  });

  it('keep their own paler grey, so that hers is told apart, and are one material with nothing drawn round them', () => {
    expect(COATS['herring-gull:adult']!.back).toBe(PAL.mantle);
    expect(COATS['herring-gull:adult']!.back).not.toBe(PAL.mantleHers);
    expect(new GullFlock(2).mesh.material).toBe(flockMaterial());
    expect(flockMaterial()).not.toBe(rigMaterial());
  });

  it('cost no more corners than when their marks were cut in triangles', () => {
    expect(all.length).toBeLessThanOrEqual(7134);
    expect(geo.index.length / 3).toBeLessThanOrEqual(3140);
  });
});
