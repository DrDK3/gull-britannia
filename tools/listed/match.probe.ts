// The lead: match the two parishes' list entries to the game's buildings (docs/1967/listed-index.md). To run it, copy it to
// tests/gull/_probe.test.ts, set SP to where tools/listed/parse.py wrote listed.json and fit.json, run it with vitest, delete it.
import { readFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { realTownData } from '../fabric/realData';
import { insideRing, landmarkFor } from '../../src/render/landmarks';

const SP = '/tmp/claude-0/s/115872963749/scratchpad/lm';

function distToRing(ring: readonly (readonly [number, number])[], e: number, n: number): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((e - a[0]) * dx + (n - a[1]) * dy) / l2));
    best = Math.min(best, Math.hypot(e - a[0] - dx * t, n - a[1] - dy * t));
  }
  return best;
}

it('matches the list entries to the buildings', () => {
  const t = realTownData();
  const listed = JSON.parse(readFileSync(`${SP}/listed.json`, 'utf8')) as { id: string; title: string; grade: string; E: number; N: number; name: string; text: string }[];
  const fit = JSON.parse(readFileSync(`${SP}/fit.json`, 'utf8')) as { E0: number; N0: number; a: number; b: number; te: number; tn: number };
  const bs = t.features.buildings;
  const out: unknown[] = [];
  for (const L of listed) {
    // The grid reference in the game's frame: grid north is 1.21 degrees off true north here; then the mean shift
    // onto the map's footprints (fitted on ten named buildings).
    const dE = L.E - fit.E0;
    const dN = L.N - fit.N0;
    const e = fit.a * dE - fit.b * dN + fit.te - 5.7;
    const n = fit.b * dE + fit.a * dN + fit.tn - 0.7;
    let hit = -1;
    let hd = Infinity;
    bs.forEach((b, i) => {
      const d = insideRing(b.r, e, n) ? 0 : distToRing(b.r, e, n);
      if (d < hd) {
        hd = d;
        hit = i;
      }
    });
    const b = hit >= 0 ? bs[hit]! : undefined;
    let dims: [number, number] | undefined;
    let centre: [number, number] | undefined;
    if (b) {
      const xs = b.r.map((p) => p[0]);
      const ys = b.r.map((p) => p[1]);
      centre = [+(xs.reduce((a, c) => a + c, 0) / xs.length).toFixed(1), +(ys.reduce((a, c) => a + c, 0) / ys.length).toFixed(1)];
      dims = [+(Math.max(...xs) - Math.min(...xs)).toFixed(1), +(Math.max(...ys) - Math.min(...ys)).toFixed(1)];
    }
    out.push({ id: L.id, name: L.name, grade: L.grade, e: +e.toFixed(0), n: +n.toFixed(0), ground: +t.groundAt(e, n).toFixed(1), d: +hd.toFixed(1), k: b?.k ?? hit, bname: b?.n ?? null, cls: b?.c ?? null, b: b?.b, eaves: b?.e, top: b?.t, shape: b?.s, floors: b?.f, centre, dims, landmark: b ? (landmarkFor(b.r)?.id ?? null) : null });
  }
  writeFileSync(`${SP}/match.json`, JSON.stringify(out, null, 1));
}, 300000);
