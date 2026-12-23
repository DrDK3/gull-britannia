/**
 * The jets as drawn (agent jets2, 23 December 2026): a skin that is whole and faces outwards, so that one face is drawn;
 * the size each type is measured by; and the paint on it. Before, every body of revolution was wound with its faces to
 * its axis (the near wall of a fuselage was missing when one face was drawn), and before that the stars and numbers
 * were flat shapes held off the skin, a number's strokes 8 to 15 cm out in the air (the helicopters' fault, which the
 * owner saw: "the star beneath it appears to be floating"). Painted, a marking is the skin's own triangles.
 */
import * as THREE from 'three';
import { CSMShader } from 'three/examples/jsm/csm/CSMShader.js';
import { describe, expect, it } from 'vitest';
import { JET_TYPES, Jets, type JetTypeId } from '../../src/gull/game/jets';
import { AIRCRAFT, GLOSS_METAL, JET_FAR_M, jetFar, jetModel, jetPoints } from '../../src/gull/view/jetModels';
import { JetsView, METAL_ROUGH, jetMaterial } from '../../src/gull/view/jetsView';
import { MARK_RED, MARK_WHITE } from '../../src/gull/view/skin';

const IDS = Object.keys(JET_TYPES) as JetTypeId[];
const count = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;

function triangles(g: THREE.BufferGeometry): { tri: THREE.Triangle; box: THREE.Box3; rgb: [number, number, number] }[] {
  const p = g.getAttribute('position');
  const c = g.getAttribute('color');
  const v = (i: number) => new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
  const out: { tri: THREE.Triangle; box: THREE.Box3; rgb: [number, number, number] }[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const tri = new THREE.Triangle(v(i), v(i + 1), v(i + 2));
    out.push({ tri, box: new THREE.Box3().setFromPoints([tri.a, tri.b, tri.c]).expandByScalar(0.02), rgb: [c.getX(i), c.getY(i), c.getZ(i)] });
  }
  return out;
}

const is = (rgb: readonly number[], k: readonly number[]) => Math.abs(rgb[0]! - k[0]!) + Math.abs(rgb[1]! - k[1]!) + Math.abs(rgb[2]! - k[2]!) < 0.01;

/**
 * Parallel rays at the model along `dir`, `step` m apart: how many meet it, and those that meet the back of a face
 * first (with no front within 8 mm behind it: at an edge seen end on the two are the same place).
 */
function castAt(g: THREE.BufferGeometry, dir: THREE.Vector3, step: number): { met: number; back: string[] } {
  const w = dir.clone().normalize();
  const u = new THREE.Vector3().crossVectors(w, Math.abs(w.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  const v = new THREE.Vector3().crossVectors(u, w);
  const N = Math.ceil(22 / step);
  const front = new Float32Array(N * N).fill(Infinity);
  const back = new Float32Array(N * N).fill(Infinity);
  const pos = g.getAttribute('position');
  const [q, t] = [new THREE.Vector3(), new THREE.Triangle()];
  for (let i = 0; i < pos.count; i += 3) {
    const s = [0, 1, 2].map((k) => {
      q.fromBufferAttribute(pos, i + k);
      return [(q.dot(u) + 11.0137) / step, (q.dot(v) + 11.0071) / step, q.dot(w)] as const;
    });
    const [a, b, c] = [s[0]!, s[1]!, s[2]!];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    // A back seen edge on (within 3 degrees) is not seen: it is the 4 mm a line is laid proud of the skin.
    const whole = t.setFromAttributeAndIndices(pos, i, i + 1, i + 2).getArea();
    if (Math.abs(area) < 1e-9 || (area < 0 && (-area * step * step) / 2 < whole * 0.05)) continue;
    // u to the right, v up, the ray into the page: a face wound to look at the eye is anticlockwise.
    const into = area > 0 ? front : back;
    const lo = (k: 0 | 1) => Math.max(0, Math.ceil(Math.min(a[k], b[k], c[k])));
    const hi = (k: 0 | 1) => Math.min(N - 1, Math.floor(Math.max(a[k], b[k], c[k])));
    for (let y = lo(1); y <= hi(1); y++) for (let x = lo(0); x <= hi(0); x++) {
      const e = (m: readonly number[], n: readonly number[]) => ((n[0]! - m[0]!) * (y - m[1]!) - (x - m[0]!) * (n[1]! - m[1]!)) / area;
      const [l0, l1, l2] = [e(b, c), e(c, a), e(a, b)];
      if (l0 < 0 || l1 < 0 || l2 < 0) continue;
      const d = l0 * a[2] + l1 * b[2] + l2 * c[2];
      if (d < into[y * N + x]!) into[y * N + x] = d;
    }
  }
  const out = { met: 0, back: [] as string[] };
  for (let i = 0; i < N * N; i++) {
    if (front[i] === Infinity && back[i] === Infinity) continue;
    out.met++;
    if (back[i]! < front[i]! - 0.008) {
      const at = u.clone().multiplyScalar((i % N) * step - 11.0137).addScaledVector(v, Math.floor(i / N) * step - 11.0071).addScaledVector(w, back[i]!);
      out.back.push(at.toArray().map((x) => x.toFixed(2)).join(' '));
    }
  }
  return out;
}

describe('the jets’ skin', () => {
  it('is whole and faces outwards: no ray from outside meets the back of a face first, near model or plain', { timeout: 120_000 }, () => {
    const dirs: THREE.Vector3[] = [];
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) dirs.push(new THREE.Vector3(x + 0.013, y + 0.007, z - 0.011));
    for (const id of IDS) {
      for (const [what, g] of [['near', jetModel(id, '27').body], ['far', jetFar(id)]] as const) {
        for (const d of dirs) {
          const r = castAt(g, d, 0.03);
          expect(r.met, `${id} ${what}`).toBeGreaterThan(2000);
          // (One ray in five thousand may slip along the very edge that two parts share, rounded either way.)
          expect(r.back.length, `${id} ${what} along ${d.toArray().map((q) => q.toFixed(0))}: ${r.back.length} of ${r.met} rays, at ${r.back.slice(0, 3).join('; ')}`).toBeLessThanOrEqual(r.met / 5000);
        }
      }
    }
  });

  it('is drawn with one face, and natural metal shines while soot and the panel before the screen do not', () => {
    const m = jetMaterial();
    expect(m.side).toBe(THREE.FrontSide);
    expect(m.flatShading).toBe(false);
    // Under the cascaded shadows (balanced and up) the skin works out for itself what three.js's CSM chunk leaves out, or
    // nothing of it shines. If this fails after a new three.js, see whether CSMShader.js now has `material.dfg`.
    const sh = { vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader, uniforms: {} };
    m.onBeforeCompile(sh as THREE.WebGLProgramParametersWithUniforms, undefined as unknown as THREE.WebGLRenderer);
    expect(sh.fragmentShader).toContain('#ifdef USE_CSM\n\tmaterial.dfg = ');
    expect(CSMShader.lights_fragment_begin).not.toContain('material.dfg');
    expect(THREE.ShaderChunk.lights_physical_pars_fragment).toContain('vec3 multiScatteringCompensation;');
    // CLAUDE.md: what shines is under 0.55, what is matt 0.85 or more (src/gull/view/finish.ts).
    expect(METAL_ROUGH).toBeLessThan(0.55);
    expect(m.roughness).toBeGreaterThanOrEqual(0.85);
    for (const id of IDS) {
      const g = jetModel(id, '27').body;
      const gloss = g.getAttribute('aGloss');
      let [metal, matt] = [0, 0];
      for (let i = 0; i < gloss.count; i += 3) {
        if (Math.abs(gloss.getX(i) - GLOSS_METAL) < 0.01) metal++;
        if (gloss.getX(i) < 0.02) matt++;
      }
      expect(metal, id).toBeGreaterThan(1500);
      expect(matt, id).toBeGreaterThan(300);
      // Every normal is a unit, and lies on its face's own side.
      const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
      const [t, f, q] = [new THREE.Triangle(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < p.count; i += 3) {
        t.setFromAttributeAndIndices(p, i, i + 1, i + 2).getNormal(f);
        // (A sliver under a square millimetre has no face to speak of.)
        if (t.getArea() < 1e-6) continue;
        let s = 0;
        for (let k = 0; k < 3; k++) s += q.fromBufferAttribute(n, i + k).dot(f);
        expect(s, id).toBeGreaterThan(-1e-3);
      }
    }
  });
});

describe('the jets’ size', () => {
  it('is their type’s own: nose, tail and tips where a strike is measured, and the plain one the same outline', () => {
    for (const id of IDS) {
      const { length, span } = JET_TYPES[id];
      const box = (g: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
      const [near, far] = [box(jetModel(id, '27').body), box(jetFar(id))];
      // (The boom ahead of the nose is not in a type's length: docs/1967/jets.md. The plain one has none.)
      for (const [what, got, want] of [
        ['nose', -far.min.z, length / 2], ['tail', near.max.z, length / 2], ['far tail', far.max.z, length / 2],
        ['port tip', -near.min.x, span / 2], ['starboard tip', near.max.x, span / 2], ['far tip', far.max.x, span / 2],
      ] as const) {
        expect(got, `${id} ${what}`).toBeLessThan(want + 0.005);
        expect(got, `${id} ${what}`).toBeGreaterThan(want - 0.05);
      }
      const a = AIRCRAFT[id];
      expect(a.intake.cone?.z ?? a.intake.z).toBeCloseTo(far.min.z, 3);
      expect(Math.abs(near.max.y - far.max.y), id).toBeLessThan(0.03);
      expect(Math.abs(near.min.y - far.min.y), id).toBeLessThan(0.05);
    }
  });

  it('puts its lights and its exhaust where the model has them', () => {
    for (const id of IDS) {
      const p = jetPoints(id);
      const { span } = JET_TYPES[id];
      expect(p.green.x).toBeCloseTo(span / 2, 2);
      expect(p.red.x).toBeCloseTo(-span / 2, 2);
      const skin = triangles(jetModel(id, '27', false).body);
      const q = new THREE.Vector3();
      const off = (at: THREE.Vector3) => Math.min(...skin.map((s) => s.tri.closestPointToPoint(at, q).distanceTo(at)));
      for (const k of ['red', 'green', 'white', 'lamp'] as const) expect(off(p[k]), `${id} ${k} off the skin`).toBeLessThan(0.1);
      // The lamp is outside the skin, under the nose: nothing of the aircraft is below it there.
      expect(castDown(skin, p.lamp), id).toBe(false);
      // The pipe's mouth: its rim is there, and there is nothing in the hole for half a metre.
      expect(off(p.pipe)).toBeGreaterThan(p.pipeR - 0.06);
      expect(off(p.pipe.clone().setZ(p.pipe.z - 0.4))).toBeGreaterThan(p.pipeR - 0.08);
    }
  });
});

/** Whether anything of the skin is right under a point. */
function castDown(skin: { tri: THREE.Triangle }[], at: THREE.Vector3): boolean {
  const ray = new THREE.Ray(at.clone().add(new THREE.Vector3(0.001, 0, 0.001)), new THREE.Vector3(0, -1, 0));
  const q = new THREE.Vector3();
  return skin.some(({ tri }) => ray.intersectTriangle(tri.a, tri.b, tri.c, false, q));
}

describe('the jets’ markings', () => {
  it('are on the skin: no star and no number stands off it or is sunk in it, and the skin is whole', () => {
    for (const id of IDS) {
      const bare = triangles(jetModel(id, '07', false).body);
      const all = triangles(jetModel(id, '07').body);
      // Bare, it has no marking's paint anywhere.
      expect(bare.some((t) => is(t.rgb, MARK_RED) || is(t.rgb, MARK_WHITE)), id).toBe(false);
      const marks = all.filter((t) => is(t.rgb, MARK_RED) || is(t.rgb, MARK_WHITE));
      const q = new THREE.Vector3();
      let worst = 0;
      for (const m of marks) {
        for (const corner of [m.tri.a, m.tri.b, m.tri.c]) {
          let d = Infinity;
          for (const s of bare) {
            if (!s.box.containsPoint(corner)) continue;
            s.tri.closestPointToPoint(corner, q);
            d = Math.min(d, q.distanceTo(corner));
            if (d < 1e-6) break;
          }
          worst = Math.max(worst, d);
        }
      }
      // Paint is the skin: the same surface to a tenth of a millimetre (it was 12 to 15 cm at the nose).
      expect(worst, `${id}: a marking's corner off the skin`).toBeLessThan(1e-4);
      // Painting neither adds skin nor takes any away.
      const area = (ts: { tri: THREE.Triangle }[]) => ts.reduce((a, t) => a + t.tri.getArea(), 0);
      expect(Math.abs(area(all) - area(bare)) / area(bare), id).toBeLessThan(1e-5);
    }
  });

  it('are all there: a star over and under each wing and on each face of the fin, the number on each side of the nose', () => {
    for (const id of IDS) {
      const all = triangles(jetModel(id, '07').body);
      const mid = (t: THREE.Triangle) => t.getMidpoint(new THREE.Vector3());
      const nrm = (t: THREE.Triangle) => t.getNormal(new THREE.Vector3());
      const red = all.filter((t) => is(t.rgb, MARK_RED));
      const white = all.filter((t) => is(t.rgb, MARK_WHITE));
      const L = JET_TYPES[id].length;
      // The number: red, on the nose's quarter, on its own side's wall, facing out.
      for (const side of [1, -1]) {
        const num = red.filter((t) => mid(t.tri).z < -L / 2 + 3.2 && mid(t.tri).x * side > 0.3 && nrm(t.tri).x * side > 0.5);
        expect(num.reduce((a, t) => a + t.tri.getArea(), 0), `${id}: the number, side ${side}`).toBeGreaterThan(0.03);
      }
      // The stars: red with a white outline, on six faces.
      const faces: [string, (t: THREE.Triangle) => boolean][] = [];
      for (const side of [1, -1]) {
        for (const up of [1, -1]) faces.push([`wing ${side} ${up}`, (t) => mid(t).x * side > 1.5 && nrm(t).y * up > 0.9]);
        faces.push([`fin ${side}`, (t) => Math.abs(mid(t).x) < 0.2 && mid(t).y > 0.6 && nrm(t).x * side > 0.9]);
      }
      for (const [what, on] of faces) {
        const r = red.filter((t) => on(t.tri)).reduce((a, t) => a + t.tri.getArea(), 0);
        const w = white.filter((t) => on(t.tri)).reduce((a, t) => a + t.tri.getArea(), 0);
        // A five-pointed star of radius 0.34 to 0.52 m is 0.13 to 0.31 m²; its outline about half as much again.
        expect(r, `${id}: the red of the star, ${what}`).toBeGreaterThan(0.12);
        expect(w, `${id}: its white outline, ${what}`).toBeGreaterThan(0.05);
        expect(w / r, `${id}: a whole outline, ${what}`).toBeCloseTo(0.5625, 1);
      }
    }
  });
});

describe('what the jets cost', () => {
  it('an aircraft is 7,000 triangles in two draws near to, and a plain one in one draw beyond JET_FAR_M', () => {
    for (const id of IDS) {
      // (The numbers with the most strokes in them.)
      for (const num of ['07', '86', '68', '48']) {
        const { body, glass } = jetModel(id, num);
        expect(count(body) + count(glass), `${id} ${num}`).toBeLessThan(7000);
        expect(count(glass), id).toBeGreaterThan(80);
      }
      expect(count(jetFar(id)), `${id} far`).toBeLessThan(1400);
    }
    const lods: THREE.LOD[] = [];
    new JetsView(new Jets()).group.traverse((o) => {
      if ((o as THREE.LOD).isLOD) lods.push(o as THREE.LOD);
    });
    expect(lods.length).toBe(3);
    for (const lod of lods) {
      expect(lod.levels.map((l) => l.distance)).toEqual([0, JET_FAR_M]);
      const draws = lod.levels.map((l) => {
        let n = 0;
        l.object.traverse((o) => (n += (o as THREE.Mesh).isMesh ? 1 : 0));
        return n;
      });
      expect(draws).toEqual([2, 1]);
      // Left out of the bake, every part of it.
      lod.traverse((o) => expect(o.name).toBe('jets'));
    }
  });

  it('is built a piece a frame, and each is whole by the time it is near', () => {
    const jets = new Jets();
    const view = new JetsView(jets);
    jets.reset('free', 3);
    let f = jets.begin({ t: 0, emit: () => undefined });
    for (let i = 0; i < 40 && f.aircraft.length < 3; i++) {
      jets.flight = undefined;
      f = jets.begin({ t: 0, emit: () => undefined });
    }
    expect(f.aircraft.length).toBe(3);
    for (const a of f.aircraft) a.mover.active = true;
    const lods: THREE.LOD[] = [];
    view.group.traverse((o) => {
      if ((o as THREE.LOD).isLOD) lods.push(o as THREE.LOD);
    });
    const parts = () => lods.map((l) => {
      const [body, glass] = l.levels[0]!.object.children as THREE.Mesh[];
      const far = l.levels[1]!.object as THREE.Mesh;
      const n = (m: THREE.Mesh) => (m.visible && m.geometry.getAttribute('position') ? count(m.geometry) : 0);
      return [n(body!), n(glass!), n(far)];
    });
    let last = 0;
    for (let frame = 1; frame <= 6; frame++) {
      view.sync(1, (e, n, h, out) => (out ?? new THREE.Vector3()).set(e, h, -n), 0, 1 / 60);
      const done = parts().flatMap(([b, , p]) => [b!, p!]).filter((n) => n > 0).length;
      expect(done, `frame ${frame}`).toBe(last + 1);
      last = done;
    }
    for (const [b, g, p] of parts()) {
      expect(b).toBeGreaterThan(5000);
      expect(g).toBeGreaterThan(80);
      expect(p).toBeGreaterThan(900);
    }
  });
});
