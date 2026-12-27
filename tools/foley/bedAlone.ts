/** (soundstage) One bed by itself in Node, at one tone and full level, by the engine's rules: its textures and its scattered sounds. */
import { bakeAll, type Baked } from '../../src/gull/app/sound/fx/bake';
import { BED_DEFS, bakeTexture } from '../../src/gull/app/sound/fx/beds';
import { Svf } from '../../src/gull/app/sound/fx/dsp';
import { FX } from '../../src/gull/app/sound/fx/index';
import { nextPiece, type Piece } from '../../src/gull/app/sound/stage/strand';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { TakeBag, firstGap, gapOf, heardAt, spellFrom, strew } from '../../src/gull/app/sound/fx/strew';

const dB = (x: number) => Math.pow(10, x / 20);
const tex = new Map<string, Baked>();
const fx = new Map<string, Baked[]>();

export function renderBed(name: string, secs: number, sr: number, tone: number, seed: number): [Float32Array, Float32Array] {
  const def = BED_DEFS[name]!;
  const r = rng(seed);
  const n = Math.round(secs * sr);
  const out: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  for (const L of def.layers) {
    let b = tex.get(L.tex);
    if (!b) tex.set(L.tex, (b = bakeTexture(L.tex)));
    const len = b.chans[0]!.length;
    const g = dB(L.db + ((L.dbTone ?? L.db) - L.db) * tone);
    const step = ((L.rateTone ? 1 + (L.rateTone - 1) * tone : 1) * b.sr) / sr;
    // The strand's pieces, as the engine lays them (stage/strand.ts): when each begins, and where in the texture.
    const pieces: { t: number; p: Piece }[] = [];
    for (let t = 0, was: number | undefined; t < secs; ) {
      const p = nextPiece(len / b.sr, r, was, L.rateTone !== undefined);
      pieces.push({ t, p });
      was = p.from;
      t += p.lasts;
    }
    for (let c = 0; c < 2; c++) {
      const x = b.chans[c] ?? b.chans[0]!;
      const f = L.filter ? new Svf(sr, Math.min(sr * 0.45, L.filter.f + ((L.filter.fTone ?? L.filter.f) - L.filter.f) * tone), L.filter.q ?? 0.707) : undefined;
      const y = new Float32Array(n);
      pieces.forEach(({ t, p: q }, k) => {
        const nx = pieces[k + 1];
        const i0 = Math.round(t * sr);
        const i1 = Math.min(n, nx ? Math.round((nx.t + nx.p.fade) * sr) : n);
        let p = q.from * b!.sr;
        for (let i = i0; i < i1; i++, p += step) {
          const at = p % len;
          const j = Math.floor(at);
          const s = i / sr - t;
          const up = k && s < q.fade ? Math.sin((s / q.fade) * (Math.PI / 2)) : 1;
          const down = nx && i / sr > nx.t ? Math.cos(((i / sr - nx.t) / nx.p.fade) * (Math.PI / 2)) : 1;
          y[i]! += (x[j]! + (x[(j + 1) % len]! - x[j]!) * (at - j)) * up * down * dB(q.db);
        }
      });
      for (let i = 0; i < n; i++) {
        let v = y[i]!;
        if (f) {
          f.tick(v);
          v = L.filter!.type === 'lowpass' ? f.lp : L.filter!.type === 'highpass' ? f.hp : f.bp;
        }
        out[c as 0 | 1][i]! += v * g;
      }
    }
  }
  const bag = new TakeBag();
  for (const e of def.events ?? []) {
    let takes = fx.get(e.name);
    if (!takes) fx.set(e.name, (takes = bakeAll(e.name, FX[e.name]!)));
    const spread = FX[e.name]!.spread;
    let sp = spellFrom(e, 0, r, true);
    for (let t = firstGap(e, r); t < secs; t += gapOf(e, r)) {
      while (t >= sp.until) sp = spellFrom(e, sp.until, r, false, sp.on);
      if (!sp.on || !heardAt(e, tone)) continue;
      for (const s of strew(e, sp, 0, r)) {
        const b = takes[bag.next(s.name, takes.length, r)]!;
        const rate = s.rate * (1 + (r() * 2 - 1) * (spread?.rate ?? 0));
        const g = dB(s.gainDb + (r() * 2 - 1) * (spread?.gain ?? 0));
        const step = (rate * b.sr) / sr;
        const i0 = Math.round((t + s.dt) * sr);
        for (let c = 0; c < 2; c++) {
          const x = b.chans[c] ?? b.chans[0]!;
          const k = g * Math.sqrt(1 + (c ? s.pan : -s.pan));
          for (let i = 0, p = 0; i + i0 < n && p < x.length - 1; i++, p += step) {
            const j = Math.floor(p);
            out[c as 0 | 1][i + i0]! += (x[j]! + (x[j + 1]! - x[j]!) * (p - j)) * k;
          }
        }
      }
    }
  }
  return out;
}
