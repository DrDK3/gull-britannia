/**
 * (jets5; the owner, 24 Dec 2026: "Please improve jet sounds as they approach from down river") A low pass is heard from
 * where the aircraft are (src/gull/app/sound/fx/jets.ts): it is there from the warning on and never stops before they
 * have gone, it swells and brightens as they close, its note falls as they go by, and it is as loud overhead as the
 * owner approved on 22 December. Rendered by tools/foley/jets.ts, which mixes it as the engine does.
 */
import { describe, expect, it } from 'vitest';
import { bakeTexture } from '../../src/gull/app/sound/fx/beds';
import { JET_CAPTIONS, JET_LAYERS, JET_TEX, PassCaptions, crowdGain, hearJet, jetAir, type AirborneJet } from '../../src/gull/app/sound/fx/jets';
import { bandShare, momentaryMax } from '../../src/gull/app/sound/fx/loudness';
import { overTime, peak } from '../../tools/foley/heard';
import { EARS, hearPass, loudestAt } from '../../tools/foley/jets';

/** An aircraft going south at 110 m/s on a line 60 m to the east of the ear, 40 m up, `n` m north of it. */
const jet = (n: number, type = 'mig21'): AirborneJet => ({ key: 'a', at: { e: 60, n, h: 44 }, vel: { e: 0, n: -110, h: 0 }, type });
const EAR = { e: 0, n: 0, h: 4 };
const hear = (n: number, type?: string) => hearJet(jet(n, type), EAR, 0);

describe('how one aircraft is heard', () => {
  it('swells and brightens as it closes, its low end first and its whine and roar after', () => {
    let last = hear(2400);
    // Two kilometres and more off there is the rumble and next to nothing else.
    expect(last.rumble).toBeGreaterThan(2 * (last.roar + last.whine));
    expect(last.lp).toBeLessThan(700);
    for (let n = 2300; n >= 100; n -= 100) {
      const h = hear(n);
      for (const k of JET_LAYERS) expect(h[k], `${k} at ${n}`).toBeGreaterThan(last[k]);
      expect(h.lp).toBeGreaterThan(last.lp);
      last = h;
    }
    expect(last.roar).toBeGreaterThan(last.rumble);
    expect(jetAir(50)).toBeGreaterThan(9000);
  });

  it('is heard from where it was: loudest after it has gone over, and its note falls as it goes by', () => {
    const at = (n: number) => hear(n).roar;
    const best = Array.from({ length: 81 }, (_, i) => 200 - i * 5).reduce((a, b) => (at(b) > at(a) ? b : a));
    expect(best).toBeLessThan(0);
    // 110 m/s against 343: 1.47 of its note coming, 0.76 going.
    expect(hear(1500).rate).toBeCloseTo(1 / (1 - 110 / 343), 1);
    expect(hear(-1500).rate).toBeCloseTo(1 / (1 + 110 / 343), 1);
    let last = Infinity;
    for (let n = 600; n >= -600; n -= 20) {
      const r = hear(n).rate;
      expect(r).toBeLessThan(last);
      last = r;
    }
  });

  it('comes from its own side, whines before it and roars behind it, and each type has its own note', () => {
    expect(hear(0).pan).toBeGreaterThan(0.4);
    expect(hearJet(jet(0), EAR, Math.PI).pan).toBeLessThan(-0.4);
    expect(hear(300).whine / hear(300).roar).toBeGreaterThan(2 * (hear(-300).whine / hear(-300).roar));
    expect(hear(200, 'mig17').rate).toBeGreaterThan(hear(200).rate);
    expect(hear(200, 'su7').rate).toBeLessThan(hear(200).rate);
  });

  it('has its echo off the water close on it as it nears, and part from it as it goes', () => {
    // (From the air: with the ear at the water's edge there is nothing between the two.)
    const up = { e: 0, n: 0, h: 30 };
    const lag = (n: number) => hearJet(jet(n), up, 0).lag;
    expect(lag(0)).toBeGreaterThan(5 * lag(600));
    expect(lag(-900)).toBeLessThan(lag(0) / 4);
  });

  it('five are louder than one and not five times as loud', () => {
    const power = (n: number) => 10 * Math.log10(n * crowdGain(n) ** 2);
    expect(power(1)).toBe(0);
    expect(power(3)).toBeGreaterThan(0.8);
    expect(power(5)).toBeGreaterThan(power(3));
    expect(power(5)).toBeLessThan(4);
  });

  it('has loops with next to nothing where a small speaker plays nothing', () => {
    for (const k of JET_LAYERS) {
      const t = bakeTexture(JET_TEX[k]);
      expect(bandShare(t.chans[0]!, t.sr, 0, 80), k).toBeLessThan(0.12);
      // All three together, for as long as they last: under a sixtieth of the store.
      expect(t.chans[0]!.length * 4).toBeLessThan(1_000_000);
    }
  });
});

describe('a whole pass, as heard', () => {
  it.each([['singleton', 'river', 'embankment'], ['vic of five', 'river', 'river'], ['vic of five', 'sea', 'castle']] as const)('%s from the %s at the %s: there from the warning to the end, swelling, and at the approved level overhead', (shape, from, place) => {
    const p = hearPass(shape, from, EARS[place]!);
    const s = overTime(p.ch, 48000);
    const by = Math.round(Math.max(...p.by));
    const first = Math.min(...p.by);
    // Never silent from the first second to ten seconds after the last has gone by (it was, for eight seconds and for twenty).
    for (let i = 1; i < by + 10; i++) expect(s[i]!.lufs, `at ${i} s`).toBeGreaterThan(-46);
    // It swells: the ten seconds before they are there, two at a time.
    const over = (a: number) => (s[a]!.lufs + s[a + 1]!.lufs) / 2;
    for (let i = Math.floor(first) - 10; i + 3 < first; i += 2) expect(over(i + 2), `at ${i + 2} s`).toBeGreaterThan(over(i) - 0.5);
    expect(over(Math.floor(first) - 1) - over(Math.max(0, Math.floor(first) - 12))).toBeGreaterThan(8);
    // It brightens.
    expect(s[Math.round(first)]!.hz).toBeGreaterThan(2.5 * s[Math.max(1, Math.round(first) - 12)]!.hz);
    // Loudest as they go by, within two decibels of the level the owner approved (-11.6 to -12.2 LUFS), and unclipped.
    expect(loudestAt(p.ch)).toBeGreaterThan(first - 1.2);
    expect(loudestAt(p.ch)).toBeLessThan(by + 1.2);
    const most = momentaryMax(p.ch, 48000);
    console.log(`${shape} from the ${from} at the ${place}: loudest ${most.toFixed(1)} LUFS at ${loudestAt(p.ch).toFixed(1)} s, peak ${peak(p.ch).toFixed(1)} dBTP`);
    expect(most).toBeGreaterThan(-14);
    expect(most).toBeLessThan(-9.7);
    expect(peak(p.ch)).toBeLessThan(0);
  }, 120_000);
});

describe('what a deaf player reads of a pass', () => {
  const fly = (from: 'river' | 'sea', backs: number[]) => {
    const c = new PassCaptions();
    const said: string[] = [];
    for (let t = 0; t < 40; t += 1 / 60) {
      const jets = backs.map((b, i) => ({ ...jet(2000 - 110 * t + b), key: String(i) }));
      const s = c.step(1, from, jets, EAR);
      if (s) said.push(s);
    }
    c.step(undefined, from, [], EAR);
    expect(c.step(2, from, [], EAR)).toBe(JET_CAPTIONS[from].coming);
    return said;
  };

  it('coming, over and away, once each, by the way they come', () => {
    for (const from of ['river', 'sea'] as const) expect(fly(from, [0, 50, 330])).toEqual(Object.values(JET_CAPTIONS[from]));
    for (const w of Object.values(JET_CAPTIONS)) for (const s of Object.values(w)) expect(s).toMatch(/^[A-Z][a-z ]+$/);
  });
});
