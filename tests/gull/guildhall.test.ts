/**
 * The Guildhall as itself (agent grounds): its footprint takes the landmark's look, and the survey's station stands on
 * the flat top of the stack on its east gable (src/render/landmarks.ts GUILDHALL_STACK), not on the old flat roof.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { STATIONS } from '../../src/gull/game/survey';
import { GUILDHALL_STACK, landmarkFor, longAxisDeg } from '../../src/render/landmarks';

const f = JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures;

describe('the Guildhall', () => {
  const hall = f.buildings.filter((b) => landmarkFor(b.r)?.id === 'guildhall');

  it('is one footprint, the one the map names, with a pitched slate roof', () => {
    expect(hall.length).toBe(1);
    expect(hall[0]!.n).toBe('The Guildhall');
    const spec = landmarkFor(hall[0]!.r)!;
    expect(spec.shape).toBe('g');
    expect(spec.heights!.top - spec.heights!.eaves).toBeGreaterThan(3);
  });

  it('has its survey station on the east gable stack', () => {
    const r = hall[0]!.r;
    const ce = r.reduce((a, p) => a + p[0], 0) / r.length;
    const cn = r.reduce((a, p) => a + p[1], 0) / r.length;
    const t = (longAxisDeg(r) * Math.PI) / 180;
    const e = ce + Math.sin(t) * GUILDHALL_STACK.station;
    const n = cn + Math.cos(t) * GUILDHALL_STACK.station;
    const s = STATIONS.find((x) => x.id === 'guildhall')!;
    expect(Math.hypot(s.e - e, s.n - n)).toBeLessThan(0.3);
    // On the stack's outer half: within its length of the gable end, and east of the middle.
    expect(GUILDHALL_STACK.station - GUILDHALL_STACK.along).toBeLessThan(GUILDHALL_STACK.l / 2 - 0.2);
    expect(s.e).toBeGreaterThan(ce);
  });
});
