/**
 * Draws Kingswear's 1967 track plan as the game has it (docs/1967/kingswear-plan.svg): the roads numbered as in
 * docs/1967/kingswear.md, the platform, the shed and canopy, the turntable, the signal box, the signals, the footbridge,
 * the bridge over Waterhead Creek. From the game's own data only (no map is copied).
 *   npx tsx tools/kingswear/plan-svg.ts   (from the repository root)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { DartFeatures } from '../../src/app/geoLoader';
import { features1967 } from '../../src/gull/view/era1967';
import { FOOTBRIDGE, SIGNAL_BOX, SIGNALS } from '../../src/render/landmarks67/kingswearYard';
import { SIDINGS, TURNTABLE } from '../../src/render/layout67/plan';
import { DISCS, KEEP_CLEAR, kingswearTrackPlan } from '../../src/render/layout67/kingswearTrack';
import { WATERHEAD_BRIDGE } from '../../src/render/railway';
import { ROADS } from './roads';

const f = features1967(JSON.parse(readFileSync('public/geo/features.json', 'utf8')) as DartFeatures);
const [E0, N0, E1, N1] = [-10, 40, 290, 420];
const S = 2;
const X = (e: number) => ((e - E0) * S).toFixed(1);
const Y = (n: number) => ((N1 - n) * S).toFixed(1);
const pl = (l: readonly (readonly [number, number])[]) => l.map(([e, n]) => `${X(e)},${Y(n)}`).join(' ');
const out: string[] = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${(E1 - E0) * S}" height="${(N1 - N0) * S}" viewBox="0 0 ${(E1 - E0) * S} ${(N1 - N0) * S}" font-family="sans-serif" font-size="11">`);
out.push(`<rect width="100%" height="100%" fill="#f6f3ea"/>`);
for (let e = 0; e <= E1; e += 50) out.push(`<line x1="${X(e)}" y1="0" x2="${X(e)}" y2="${(N1 - N0) * S}" stroke="#d8d2c2"/><text x="${+X(e) + 2}" y="12" fill="#8a8270">e ${e}</text>`);
for (let n = 50; n <= N1; n += 50) out.push(`<line x1="0" y1="${Y(n)}" x2="${(E1 - E0) * S}" y2="${Y(n)}" stroke="#d8d2c2"/><text x="2" y="${+Y(n) - 2}" fill="#8a8270">n ${n}</text>`);
const st = f.railway!.stations.find((s) => /kingswear/i.test(s.name))!;
for (const p of st.platforms) out.push(`<polygon points="${pl(p)}" fill="#c9c2b0" stroke="#8d8676"/>`);
for (const b of st.buildings) out.push(`<polygon points="${pl(b)}" fill="#a0806a"/>`);
// Every road: today's lines kept for 1967 and the yard's sidings, numbered.
const all: Record<string, readonly (readonly [number, number])[]> = {};
f.railway!.lines.forEach((l, i) => (all[`osm${i}`] = l.line));
for (const s of SIDINGS) all[s.id] = s.line;
for (const r of ROADS) {
  const l = all[r.src];
  if (!l) continue;
  const clip = l.filter(([e, n]) => e > E0 && e < E1 && n > N0 && n < N1);
  if (clip.length < 2) continue;
  out.push(`<polyline points="${pl(clip)}" fill="none" stroke="${r.colour}" stroke-width="${r.width}"/>`);
  const m = clip[Math.floor(clip.length / 2)]!;
  out.push(`<text x="${+X(m[0]) + 4}" y="${+Y(m[1]) - 3}" fill="#222" font-weight="bold">${r.no}</text>`);
}
const t = TURNTABLE;
out.push(`<circle cx="${X(t.e)}" cy="${Y(t.n)}" r="${t.r * S}" fill="none" stroke="#333" stroke-width="2"/>`);
const b = SIGNAL_BOX;
out.push(`<rect x="${+X(b.e) - b.width}" y="${+Y(b.n) - b.length}" width="${b.width * S}" height="${b.length * S}" fill="#8e4a38" transform="rotate(${b.bearing} ${X(b.e)} ${Y(b.n)})"/><text x="${+X(b.e) + 8}" y="${Y(b.n)}" fill="#8e4a38">signal box</text>`);
for (const s of SIGNALS) out.push(`<circle cx="${X(s.e)}" cy="${Y(s.n)}" r="3" fill="#a8231c"/><text x="${+X(s.e) + 5}" y="${+Y(s.n) + 4}" fill="#a8231c">${s.id}</text>`);
out.push(`<line x1="${X(FOOTBRIDGE.a[0])}" y1="${Y(FOOTBRIDGE.a[1])}" x2="${X(FOOTBRIDGE.b[0])}" y2="${Y(FOOTBRIDGE.b[1])}" stroke="#3f4a44" stroke-width="5" stroke-opacity="0.6"/><text x="${+X(FOOTBRIDGE.a[0]) + 6}" y="${Y(FOOTBRIDGE.a[1])}" fill="#3f4a44">footbridge</text>`);
// Gull Britannia (kingswear2): the track plan's points (rings), buffers (squares) and discs, and the places kept clear
// for the garrison (green).
const plan = kingswearTrackPlan(f.railway!.lines, st.platforms[0]);
for (const p of plan.points) out.push(`<circle cx="${X(p.e)}" cy="${Y(p.n)}" r="2.5" fill="none" stroke="#222"/>`);
for (const p of plan.buffers) out.push(`<rect x="${+X(p.e) - 3}" y="${+Y(p.n) - 3}" width="6" height="6" fill="#222"/>`);
for (const d of DISCS) out.push(`<circle cx="${X(d.e)}" cy="${Y(d.n)}" r="2" fill="#e6e2d6" stroke="#a8231c"/>`);
for (const k of KEEP_CLEAR) out.push(`<circle cx="${X(k.e)}" cy="${Y(k.n)}" r="${k.r * S}" fill="#2f7d6d" fill-opacity="0.25" stroke="#2f7d6d"/><text x="${+X(k.e) + k.r * S + 2}" y="${+Y(k.n) + 4}" fill="#2f7d6d">${k.id}</text>`);
const w = WATERHEAD_BRIDGE;
out.push(`<rect x="${+X(w.e) - (w.width / 2) * S}" y="${Y(w.n1)}" width="${w.width * S}" height="${(w.n1 - w.n0) * S}" fill="none" stroke="#55595c" stroke-width="2"/><text x="${+X(w.e) + 14}" y="${Y((w.n0 + w.n1) / 2)}" fill="#55595c">Waterhead bridge</text>`);
out.push(`<text x="${X(30)}" y="${Y(60)}" fill="#5a3a2a">station</text>`);
out.push('</svg>');
writeFileSync('docs/1967/kingswear-plan.svg', out.join('\n') + '\n');
console.log('wrote docs/1967/kingswear-plan.svg');
