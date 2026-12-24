/**
 * (the owner, 14 December: "the jets ... appear to have a white square in front of them when looking at them from up
 * river at a distance") A point is drawn square unless its shader rounds it, and the landing lamp was five pixels of it
 * at any distance. Every light on an aircraft is now a round, soft point, and the lamp's size comes from how far off it
 * is: a pinpoint a kilometre up the river, a small glare close to. And a landing lamp throws its beam ahead: from up
 * the river, behind a flight going away, it is not drawn at all.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Jets } from '../../src/gull/game/jets';
import { AIM_GONE, AIM_WHOLE, JetsView } from '../../src/gull/view/jetsView';
import type { MoverContext } from '../../src/gull/game/movers';
import { EVENING_LIGHTS } from '../../src/gull/game/m4';
import { createMission } from '../../src/gull/game/operations';
import { realTown } from './realtown';

function pointsOf(o: THREE.Object3D): THREE.Points[] {
  const out: THREE.Points[] = [];
  o.traverse((c) => {
    if ((c as THREE.Points).isPoints) out.push(c as THREE.Points);
  });
  return out;
}

describe('the lights on the Air Regiment’s aircraft', () => {
  const view = new JetsView(new Jets());
  const points = pointsOf(view.group);

  it('are round and soft: no point is left to the square it is drawn as', () => {
    expect(points.length).toBe(2);
    for (const p of points) {
      const m = p.material as THREE.ShaderMaterial;
      expect((m as unknown as { isPointsMaterial?: boolean }).isPointsMaterial, 'a plain point is a square').toBeFalsy();
      expect(m.isShaderMaterial).toBe(true);
      // Its alpha falls away from the middle of the point to nothing at its rim.
      expect(m.fragmentShader).toMatch(/gl_PointCoord/);
      expect(m.fragmentShader).toMatch(/smoothstep/);
      expect(m.transparent).toBe(true);
      expect(m.depthWrite).toBe(false);
      // Left out of the bake with the rest of the aircraft.
      expect(p.name).toBe('jets');
    }
  });

  it('the landing lamp is sized by its distance, and is never more than six pixels across', () => {
    const lamp = points.map((p) => p.material as THREE.ShaderMaterial).find((m) => (m.uniforms.uSizeM!.value as number) > 0)!;
    expect(lamp, 'a lamp with a size in the world').toBeDefined();
    const u = lamp.uniforms;
    const sizeM = u.uSizeM!.value as number;
    const min = u.uMin!.value as number;
    const max = u.uMax!.value as number;
    expect(max).toBeLessThanOrEqual(6);
    expect(min).toBeLessThanOrEqual(2);
    // As the shader works it (GLOW_VERT), on a picture 1080 lines high with the game's 70 degrees of view.
    const across = (dist: number) => Math.min(max, Math.max(min, (sizeM * 540 * (1 / Math.tan((70 * Math.PI) / 360))) / dist));
    // A fighter's fuselage is about 1.5 m deep: nose-on at a kilometre it is under two pixels, and so is its lamp's excess.
    expect(across(1000)).toBeLessThanOrEqual(2);
    expect(across(2000)).toBe(min);
    expect(across(150)).toBe(max);
    // The lamp was five pixels at every distance.
    expect(across(1000)).toBeLessThan(5);
  });

  it('the landing lamp is seen from ahead of its aircraft and not from behind it', () => {
    const jets = new Jets();
    const v = new JetsView(jets);
    jets.reset('free', 3);
    jets.allowed = true;
    jets.nextAt = jets.clock;
    let t = 0;
    const ctx = (): MoverContext => ({ t, waterLevel: 2, emit: () => undefined });
    // Through the warning, and three seconds into the pass.
    for (let i = 0; i < 40 * 60; i++) {
      t += 1 / 60;
      for (const m of jets.movers) Object.assign(m.prev, m.pose);
      jets.step(1 / 60, ctx());
      if (jets.flight?.aircraft[0]?.mover.active && jets.flight.aircraft[0].mover.pose.n < 1200) break;
    }
    const lead = jets.flight!.aircraft[0]!;
    expect(lead.mover.active, 'an aircraft on its pass').toBe(true);
    v.sync(1, (e, n, h, out) => (out ?? new THREE.Vector3()).set(e, h, -n), 0, 1 / 60);
    const lamp = pointsOf(v.group).find((p) => p.geometry.getAttribute('aim'))!;
    const m = lamp.material as THREE.ShaderMaterial;
    expect(m.defines?.AIMED, 'the lamp is an aimed light').toBeDefined();
    expect(m.vertexShader).toMatch(/cameraPosition/);
    expect(lamp.geometry.drawRange.count).toBeGreaterThan(0);
    const at = new THREE.Vector3().fromBufferAttribute(lamp.geometry.getAttribute('position'), 0);
    const aim = new THREE.Vector3().fromBufferAttribute(lamp.geometry.getAttribute('aim'), 0);
    expect(aim.length()).toBeCloseTo(1, 3);
    // The way the aircraft goes, in the scene (x east, z south).
    const hd = lead.mover.pose.heading;
    const way = new THREE.Vector3(Math.sin(hd), 0, -Math.cos(hd));
    expect(aim.dot(way), 'the lamp looks the way the aircraft goes').toBeGreaterThan(0.95);
    // As the shader works it: the cosine between the beam and the way to the eye.
    const facing = (eye: THREE.Vector3) => eye.clone().sub(at).normalize().dot(aim);
    // A gull a kilometre down the river and thirty metres below, in the aircraft's path.
    expect(facing(at.clone().addScaledVector(way, 1000).add(new THREE.Vector3(0, -30, 0)))).toBeGreaterThan(AIM_WHOLE);
    // The owner's view: from up the river, behind the flight, at any height.
    for (const dh of [-40, 0, 60]) expect(facing(at.clone().addScaledVector(way, -600).add(new THREE.Vector3(0, dh, 0)))).toBeLessThan(AIM_GONE);
    // And from abeam.
    expect(facing(at.clone().add(new THREE.Vector3(-way.z, 0, way.x).multiplyScalar(300)))).toBeLessThan(AIM_GONE);
    expect(AIM_GONE).toBeGreaterThan(0);
  });

  it('the navigation lights keep one small size, red, green and white', () => {
    const nav = points.find((p) => ((p.material as THREE.ShaderMaterial).uniforms.uSizeM!.value as number) === 0)!;
    const m = nav.material as THREE.ShaderMaterial;
    expect(m.vertexColors).toBe(true);
    expect(m.uniforms.uMax!.value).toBeLessThanOrEqual(4);
    const c = nav.geometry.getAttribute('color');
    expect([c.getX(0), c.getY(0), c.getZ(0)]).toEqual([1, expect.closeTo(0.12, 5), expect.closeTo(0.1, 5)]);
  });
});

// (the lead, D225) The navigation lights and the glow in the pipe waited for a file to say it was dark; the one file
// after dark has no aircraft, so no player ever saw either. File 4 is a June evening and says so for aircraft alone.
describe('the hour an aircraft lights up', () => {
  it('is File 4’s evening, and no file with aircraft by day; File 4 says no darkness of its own', () => {
    const lit = (dark: number) => {
      const jets = new Jets();
      const v = new JetsView(jets);
      jets.reset('free', 3);
      jets.allowed = true;
      jets.nextAt = jets.clock;
      let t = 0;
      const ctx = (): MoverContext => ({ t, waterLevel: 2, emit: () => undefined });
      // Through the warning, and into the pass.
      for (let i = 0; i < 40 * 60; i++) {
        t += 1 / 60;
        for (const m of jets.movers) Object.assign(m.prev, m.pose);
        jets.step(1 / 60, ctx());
        if (jets.flight?.aircraft[0]?.mover.active && jets.flight.aircraft[0].mover.pose.n < 1200) break;
      }
      expect(jets.flight?.aircraft[0]?.mover.active, 'an aircraft on its pass').toBe(true);
      v.sync(1, (e, n, h, out) => (out ?? new THREE.Vector3()).set(e, h, -n), dark, 1 / 60);
      const nav = pointsOf(v.group).find((p) => ((p.material as THREE.ShaderMaterial).uniforms.uSizeM!.value as number) === 0)!;
      return nav.visible && nav.geometry.drawRange.count > 0;
    };
    const town = realTown();
    const up = (id: string) => createMission(id, town, 3).lightsUp();
    expect(up('m4')).toBe(EVENING_LIGHTS);
    expect(createMission('m4', town, 3).darkness(), 'File 4’s lamps and windows are as they were').toBeUndefined();
    for (const id of ['m1', 'm3', 'free']) expect(up(id), id).toBe(0);
    const m6 = createMission('m6', town, 3);
    expect(m6.lightsUp()).toBe(m6.darkness());
    expect(lit(EVENING_LIGHTS), 'the navigation lights are drawn at File 4’s hour').toBe(true);
    expect(lit(0), 'and not by day').toBe(false);
  }, 120_000);
});
