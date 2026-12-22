/**
 * How loud a bed is expected to be, worked out and not rendered: each layer's texture through its filter at the bed's
 * tone, and each scattered sound's energy by how often it comes, how much of the time its spells are on and how far
 * off it is. So two places can be compared without the luck of who happened to sing (tests/gull/soundPlaces.test.ts).
 */
import { bakeAll } from './bake';
import { BED_DEFS, bakeTexture, farAt, farGain } from './beds';
import { Svf } from './dsp';
import { FX } from './index';
import { airAt } from './mix';
import { dutyOf, heardAt } from './strew';

const dB = (x: number) => Math.pow(10, x / 20);
const energies = new Map<string, number[]>();
const EDGES = [2000, 4000, 8000, 18000];

/** The energy of a sound's takes on the average (its square summed over its length, s), through one of a few of the air's low-passes. */
function energyOf(name: string, lp: number): number {
  let e = energies.get(name);
  if (!e) {
    const takes = bakeAll(name, FX[name]!);
    e = EDGES.map((f) => {
      let sum = 0;
      for (const t of takes) {
        for (const c of t.chans) {
          const s = new Svf(t.sr, Math.min(f, t.sr * 0.45), 0.707);
          for (let i = 0; i < c.length; i++) {
            s.tick(c[i]!);
            sum += (s.lp * s.lp) / t.sr / t.chans.length;
          }
        }
      }
      return sum / takes.length;
    });
    energies.set(name, e);
  }
  const k = EDGES.findIndex((f) => lp <= f);
  return e[k < 0 ? EDGES.length - 1 : k]!;
}

/** A bed's expected level (dB RMS at gain 1, over both ears) at a tone. */
export function reckonBed(name: string, tone = 0): number {
  const def = BED_DEFS[name]!;
  let power = 0;
  for (const L of def.layers) {
    const t = bakeTexture(L.tex);
    const g = dB(L.db + ((L.dbTone ?? L.db) - L.db) * tone);
    let sum = 0;
    for (const c of t.chans) {
      const f = L.filter ? Math.min(t.sr * 0.45, L.filter.f + ((L.filter.fTone ?? L.filter.f) - L.filter.f) * tone) : 0;
      const s = L.filter ? new Svf(t.sr, f, L.filter.q ?? 0.707) : undefined;
      for (let i = 0; i < c.length; i++) {
        let v = c[i]!;
        if (s) {
          s.tick(v);
          v = L.filter!.type === 'lowpass' ? s.lp : L.filter!.type === 'highpass' ? s.hp : s.bp;
        }
        sum += (v * v) / c.length / t.chans.length;
      }
    }
    power += sum * g * g * (t.chans.length > 1 ? 1 : 0.5);
  }
  for (const e of def.events ?? []) {
    if (!heardAt(e, tone)) continue;
    const perSecond = (2 / (e.every[0] + e.every[1])) * (e.burst ? (e.burst[0] + e.burst[1]) / 2 : 1) * dutyOf(e);
    let one = 0;
    const spots = e.far ? 5 : 1;
    for (let i = 0; i < spots; i++) {
      const d = e.far ? farAt(e.far, (i + 0.5) / spots) : 0;
      one += (energyOf(e.name, e.far ? airAt(d) : 18000) * (e.far ? farGain(d, e.far[0]) : 1) ** 2) / spots;
    }
    // A mono sound is panned at equal power, so its energy is shared between two ears.
    power += one * dB(e.gainDb) ** 2 * perSecond * 0.5;
  }
  return 10 * Math.log10(power + 1e-12);
}
