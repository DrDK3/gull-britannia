/**
 * File 9's props and effects as drawn (src/gull/view/m9props.ts, m9effects.ts), against the mission they draw: the post a
 * gull stands on is as high as the game's, the lighter's deck and stack are where its solids are, every kind of prop is
 * drawn, and the burst, its paper and the reduced-motion rule are a function of the mission's clock.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DANS, LIGHTER9, M9_WATER, Mission9 } from '../../src/gull/game/m9';
import { SUB } from '../../src/gull/game/m9sub';
import { M9Effects } from '../../src/gull/view/m9effects';
import { M9_PROPS, buildM9Prop } from '../../src/gull/view/m9props';
import { hasStrokes } from '../../src/render/period/smallShapes';
import { realTown } from './realtown';

const mission = () => new Mission9(realTown(M9_WATER), 7).init();
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);
const toScene = (e: number, n: number, h: number, out = new THREE.Vector3()) => out.set(e, h - 2.07, -n);

function made() {
  const m = mission();
  const fx = new M9Effects(m, toScene);
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(60, 8, 380);
  const by = (n: string) => {
    let hit: THREE.Object3D | undefined;
    fx.group.traverse((o) => (hit ??= o.name === n ? o : undefined));
    return hit!;
  };
  const burst = (t: number, still = false) => {
    m.props.find((p) => p.id === 'burst')!.data!['since'] = t;
    fx.sync(1 / 60, cam, still, { speed: 3, fromDeg: 225 });
  };
  return { m, fx, by, burst };
}

describe('File 9 as drawn', () => {
  it('draws every kind of prop the mission has', () => {
    const { m } = made();
    const kinds = new Set(m.props.map((p) => p.kind).filter((k) => M9_PROPS.has(k)));
    expect([...kinds].sort()).toEqual([...M9_PROPS].sort());
    for (const p of m.props) if (['periscope', 'records_lighter', 'dinghy', 'guard_launch', 'water_light'].includes(p.kind)) expect(buildM9Prop(p).children.length, p.kind).toBeGreaterThan(0);
  });
  it('the head of her periscope is where the gull stands', () => {
    const { m } = made();
    const b = box(buildM9Prop(m.props.find((p) => p.kind === 'periscope')!));
    expect(b.max.y).toBeCloseTo(SUB.scope, 2);
    expect(b.min.y).toBeLessThan(-2);
  });
  it('the lighter is as long, as wide and as high as its solids', () => {
    const { m } = made();
    const b = box(buildM9Prop(m.props.find((p) => p.kind === 'records_lighter')!));
    expect(b.max.z - b.min.z).toBeGreaterThan(LIGHTER9.half * 2 - 1);
    expect(b.max.z - b.min.z).toBeLessThan(LIGHTER9.half * 2 + 1.2);
    expect(Math.abs(b.max.x - LIGHTER9.beam)).toBeLessThan(0.5);
    expect(hasStrokes('ШТРАФЫ')).toBe(true);
  });
  it('the burst: a flash, water, smoke and paper; and all of it over in time', () => {
    const { by, burst } = made();
    burst(-1);
    for (const n of ['burst-flash', 'm9-smoke', 'paper', 'burst-ring', 'burst-planks']) expect(by(n).visible, n).toBe(false);
    burst(0.2);
    for (const n of ['burst-flash', 'm9-spray', 'm9-smoke', 'paper', 'burst-ring', 'burst-planks']) expect(by(n).visible, n).toBe(true);
    burst(30);
    expect(by('burst-flash').visible).toBe(false);
    expect(by('m9-smoke').visible).toBe(true);
    burst(200);
    expect(by('m9-smoke').visible).toBe(false);
    expect(by('paper').visible).toBe(true);
  });
  it('under reduced motion nothing flashes and nothing burns: the smoke stands', () => {
    const { by, burst } = made();
    burst(0.2, true);
    for (const n of ['burst-flash', 'burst-glow', 'burst-planks', 'burst-ring']) expect(by(n).visible, n).toBe(false);
    const s = by('m9-smoke') as THREE.InstancedMesh;
    expect(s.count).toBeGreaterThan(20);
    const at = s.instanceMatrix.array.slice(0, 160);
    burst(9, true);
    expect([...s.instanceMatrix.array.slice(0, 160)]).toEqual([...at]);
    const glow = s.geometry.getAttribute('aPuff');
    for (let i = 0; i < s.count; i++) expect(glow.getZ(i)).toBe(0);
  });
  it('forty buoys, and no gull on them until the Wing is there', () => {
    const { m, fx, by, burst } = made();
    burst(-1);
    expect((by('dan-buoys') as THREE.InstancedMesh).count).toBe(DANS.length);
    const gulls = fx.group.children.at(-1)!;
    expect(gulls.visible).toBe(false);
    m.props.find((p) => p.id === 'dans')!.data!['since'] = 12;
    burst(-1);
    expect(gulls.visible).toBe(true);
  });
});
