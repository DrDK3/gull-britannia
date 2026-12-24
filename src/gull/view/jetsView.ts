/**
 * Round "jets": the Air Regiment's low passes drawn where the game has them (src/gull/game/jets.ts), between the last
 * two steps as everything that moves is. One mesh for an aircraft's body (its type and nose number in one geometry,
 * jetModels.ts, built when a flight begins) and one for its glass, a plain aircraft in their place beyond JET_FAR_M (a
 * THREE.LOD), a dull glow in each jet pipe after dark (one instanced mesh), the navigation lights at dusk (one set of points), the smoke of an aircraft that met a
 * gull (one instanced mesh) and the feathers of a strike or a straggler (one instanced mesh, src/gull/game/jetsPlay.ts
 * Puff). Nothing is drawn while nothing flies; nothing here is in the fixed scenery, and the bake never sees it.
 */
import * as THREE from 'three';
import type { Jets } from '../game/jets';
import type { MoverPose } from '../game/movers';
import { JetsPlay, type Puff } from '../game/jetsPlay';
import { JET_FAR_M, jetFar, jetModel, jetPoints, type JetPoints } from './jetModels';

const Z = new THREE.Vector3(0, 0, 1);

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

/** Smoke puffs an aircraft that met a gull leaves behind it, and how long each lasts (s). */
const SMOKE_N = 48;
const SMOKE_S = 2.4;
/** A puff of smoke every this many metres of a smoking aircraft's way. */
const SMOKE_STEP = 5;
/**
 * Gull Britannia (the lead): the exhaust every aircraft trails. The engines of 1967 smoke at full power, and a thin
 * dark line 240 m long is what lets a gull across the harbour (or one the aircraft are coming straight at) see a pale
 * aeroplane against a pale sky. Lengths of TRAIL_STEP m, each lasting TRAIL_S s: one instanced mesh, 12 triangles a
 * length, drawn only while a flight is about.
 * (look3, review 4 U-10) It was drawn as hard grey rods. Now each length is soft (TRAIL_GLSL): it fades to nothing at
 * its edges as seen from wherever the eye is, thins as it ages and is gone at TRAIL_S, each length a little unlike its
 * neighbours (its own seed), and it drifts downwind with the file's wind as it spreads.
 * (look4, review 5 V-15) Close to, 350 m of it still read as four long grey rods. Now it lasts TRAIL_S (0.9 s: about
 * 100 m at 110 m/s, six or seven aircraft lengths), each length shrinks as it ages so that gaps open along the line,
 * every other length (by its seed) is gone by half its life, and the rest scatter a little either side as they thin.
 */
const TRAIL_STEP = 6;
const TRAIL_S = 0.9;
const TRAIL_N = 3 * 60;
/** The exhaust's darkness at the nozzle (its alpha before it thins), and its colour by day. */
const TRAIL_ALPHA = 0.66;
const TRAIL_DAY = new THREE.Color(0x4f4c46);

/**
 * The exhaust's shader: an open tube per length, lit by nothing (smoke at this size has no shading worth the cost),
 * its alpha the length's age and seed times how square-on the tube's wall is to the eye, so its outline melts away.
 * Fog as the scene's (FogExp2). Per instance: aLife (0 new … 1 gone) and aSeed (0 … 1).
 */
const TRAIL_VERT = /* glsl */ `
  attribute float aLife;
  attribute float aSeed;
  varying float vAlpha;
  varying float vEdge;
  #include <fog_pars_vertex>
  void main() {
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vec3 nrm = normalize(normalMatrix * mat3(instanceMatrix) * vec3(position.xy, 0.0));
    vEdge = abs(dot(nrm, normalize(-mvPosition.xyz)));
    // In fast, thinning slowly, gone at the end; a length's own seed makes the line a little patchy.
    float life = clamp(aLife, 0.0, 1.0);
    vAlpha = smoothstep(0.0, 0.06, life) * pow(1.0 - life, 1.6) * (0.62 + 0.38 * aSeed);
    // (look4) Broken up: about half the lengths (by seed) thin out early, so the line ends in a few puffs, not a cut.
    vAlpha *= 1.0 - smoothstep(0.2, 0.55, life) * step(aSeed, 0.5);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const TRAIL_FRAG = /* glsl */ `
  uniform vec3 uColour;
  uniform float uAlpha;
  varying float vAlpha;
  varying float vEdge;
  #include <fog_pars_fragment>
  void main() {
    float a = uAlpha * vAlpha * smoothstep(0.05, 0.85, vEdge);
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColour, a);
    #include <fog_fragment>
  }`;

/**
 * A light as a round, soft point (the owner, 14 December: from up-river each aircraft had "a white square in front" of
 * it. A point is drawn square, and the landing lamp was five pixels of it at any distance: larger than the aircraft a
 * kilometre off). `sizeM` is the glow's width in the world (0: a fixed size, `maxPx`), drawn between `minPx` and
 * `maxPx` across, in CSS pixels: far off it is a pinpoint, close to a small glare. Colours per point with `colours`.
 * With `aimed`, each point has the way its lamp looks (the attribute `aim`, in the points' own frame) and is seen only
 * from in front of it: a landing lamp throws its beam ahead, and from behind the aircraft there is nothing to see.
 */
/** The cosine of the angle off a lamp's beam at which it is whole, and at which it is gone. */
export const AIM_WHOLE = 0.64;
export const AIM_GONE = 0.17;
const GLOW_VERT = /* glsl */ `
  uniform float uHalfH;
  uniform float uPx;
  uniform float uSizeM;
  uniform float uMin;
  uniform float uMax;
  uniform vec3 uColour;
  varying vec3 vColour;
  varying float vSeen;
  #ifdef AIMED
    attribute vec3 aim;
  #endif
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float across = uSizeM > 0.0 ? uSizeM * uHalfH * projectionMatrix[1][1] / max(-mvPosition.z, 0.1) : uMax * uPx;
    gl_PointSize = clamp(across, uMin * uPx, uMax * uPx);
    vColour = uColour;
    #ifdef USE_COLOR
      vColour *= color;
    #endif
    vSeen = 1.0;
    #ifdef AIMED
      vec3 at = (modelMatrix * vec4(position, 1.0)).xyz;
      float facing = dot(normalize(cameraPosition - at), normalize(mat3(modelMatrix) * aim));
      // Whole within about 50 degrees of the beam, gone by 80: from abeam and from behind the lamp is not seen.
      vSeen = smoothstep(${AIM_GONE.toFixed(2)}, ${AIM_WHOLE.toFixed(2)}, facing);
      if (vSeen <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #endif
  }`;
const GLOW_FRAG = /* glsl */ `
  uniform float uAlpha;
  varying vec3 vColour;
  varying float vSeen;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = uAlpha * vSeen * (1.0 - smoothstep(0.45, 1.0, d));
    if (a < 0.02) discard;
    gl_FragColor = vec4(vColour, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const GLOW_SIZE = new THREE.Vector2();

export function glowPoints(
  geometry: THREE.BufferGeometry,
  o: { sizeM: number; minPx: number; maxPx: number; colour: number; alpha: number; colours?: boolean; aimed?: boolean },
): THREE.Points {
  const material = new THREE.ShaderMaterial({
    defines: o.aimed ? { AIMED: '' } : {},
    uniforms: {
      uHalfH: { value: 360 },
      uPx: { value: 1 },
      uSizeM: { value: o.sizeM },
      uMin: { value: o.minPx },
      uMax: { value: o.maxPx },
      uColour: { value: new THREE.Color(o.colour) },
      uAlpha: { value: o.alpha },
    },
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    vertexColors: !!o.colours,
    transparent: true,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  // The picture's own height and pixel ratio, whichever picture it is (the view, or the water's mirror).
  points.onBeforeRender = (renderer) => {
    const target = renderer.getRenderTarget();
    material.uniforms.uHalfH!.value = (target ? target.height : renderer.getDrawingBufferSize(GLOW_SIZE).y) / 2;
    material.uniforms.uPx!.value = target ? 1 : renderer.getPixelRatio();
    material.uniformsNeedUpdate = true;
  };
  return points;
}

/** Feathers a puff throws. */
const FEATHERS = 16;

/**
 * The aircraft's skin: each vertex says how it shines (aGloss, jetModels.ts): 0 matt (soot, the anti-glare panel), a half
 * bare aluminium, 1 glass. One face is drawn: the models are wound to face outwards (tests/gull/jetsSkin.test.ts).
 * (look3, review 4 U-10) The metal is a tone darker than polished aluminium is, so that an aircraft reads against a pale
 * sky from across the harbour.
 */
export function jetMaterial(o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, ...o });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGloss;\nvarying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = aGloss;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGloss;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = vGloss < 0.5 ? mix( roughnessFactor, ${METAL_ROUGH.toFixed(2)}, vGloss * 2.0 ) : mix( ${METAL_ROUGH.toFixed(2)}, 0.1, vGloss * 2.0 - 1.0 );`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor = ${METAL_SHARE.toFixed(2)} * ( 1.0 - abs( vGloss * 2.0 - 1.0 ) );`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${CASCADE_SHINE_GLSL}`);
  };
  m.customProgramCacheKey = () => 'jet';
  return m;
}
/**
 * What a surface needs to shine at all under the cascaded shadows (`scenery: 'high'`: balanced and up). three.js 0.186
 * works these two out in `lights_fragment_begin`, and the copy of that chunk its CSM addon puts in its place
 * (examples/jsm/csm/CSMShader.js) has not got the lines: left at nothing, they take every mirror of the sky and every
 * glint of the sun off a standard material, and bare aluminium was a dull blue-grey there and metal on performance. Only
 * the jets' own skin is put right here: the rest of the game has the same want (reports/agents/jets2.md).
 */
const CASCADE_SHINE_GLSL = /* glsl */ `
#ifdef USE_CSM
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, saturate( dot( normal, normalize( vViewPosition ) ) ) ) ).rg;
	material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / ( material.dfg.x + material.dfg.y ) - 1.0 );
#endif`;

/** Bare aluminium's roughness, and how much of a metal it is drawn as (weathered and oxidised: not a mirror). */
export const METAL_ROUGH = 0.38;
export const METAL_SHARE = 0.55;
/** The glow in a jet pipe after dark: how far in it lies (m), and its colour at its brightest. It is steady.
 * Like the navigation lights it waits on the mission's `darkness`, which no file with jets has yet (File 6 alone, a gale). */
const GLOW_IN = 1.15;
const GLOW_COLOUR = new THREE.Color(0.1, 0.022, 0.006);

/** One aircraft's place in the view: as itself near to, plain beyond JET_FAR_M. */
interface Slot {
  lod: THREE.LOD;
  body: THREE.Mesh;
  glass: THREE.Mesh;
  far: THREE.Mesh;
  key: string;
  /** What is still to be built of it: 2 both, 1 the near one. */
  todo: number;
  points: JetPoints;
}

export class JetsView {
  readonly group = new THREE.Group();
  private readonly slots: Slot[] = [];
  private readonly glow: THREE.InstancedMesh;
  private readonly lights: THREE.Points;
  private readonly smoke: THREE.InstancedMesh;
  private readonly smokeAt: { p: THREE.Vector3; t: number }[] = [];
  private smokeNext = 0;
  private readonly feathers: THREE.InstancedMesh;
  private readonly trail: THREE.InstancedMesh;
  /** Gull Britannia (the lead): a landing lamp under each nose, lit for the pass: what a gull looking up-river sees first. */
  private readonly lamps: THREE.Points;
  private readonly trailAt: { p: THREE.Vector3; q: THREE.Quaternion; t: number }[] = [];
  /** (look3) Each exhaust length's age (0 new … 1 gone) and its own seed, per instance (TRAIL_VERT). */
  private readonly trailLife = new THREE.InstancedBufferAttribute(new Float32Array(TRAIL_N), 1);
  private readonly trailSeed = new THREE.InstancedBufferAttribute(new Float32Array(TRAIL_N), 1);
  private readonly slotSeed = new Float32Array(TRAIL_N);
  private readonly trailMat: THREE.ShaderMaterial;
  /** (look3) Where the wind blows the exhaust (scene x, z; m/s at the aircraft's height): `sync` sets it. */
  private readonly drift = new THREE.Vector2();
  private trailNext = 0;
  /** Where each aircraft's tail was last drawn, for its exhaust. */
  private readonly wakes = [0, 1, 2].map(() => ({ p: new THREE.Vector3(), ok: false, carry: 0 }));
  private readonly aq = new THREE.Quaternion();
  private readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  private readonly m4 = new THREE.Matrix4();
  private readonly spot = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly eul = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);
  private clock = 0;
  /** Where each aircraft's tail was last drawn, for the smoke laid along its way. */
  private readonly tails = [0, 1, 2].map(() => ({ p: new THREE.Vector3(), ok: false, carry: 0 }));

  constructor(private readonly jets: Jets) {
    this.group.name = 'jets';
    const [skin, glass] = [jetMaterial(), jetMaterial({ transparent: true, opacity: 0.42, depthWrite: false })];
    const part = (material: THREE.Material, shadow: boolean) => {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
      mesh.name = 'jets';
      mesh.castShadow = shadow;
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = false;
      return mesh;
    };
    for (let i = 0; i < jets.movers.length; i++) {
      const lod = new THREE.LOD();
      const near = new THREE.Group();
      const slot: Slot = { lod, body: part(skin, true), glass: part(glass, false), far: part(skin, true), key: '', todo: 0, points: jetPoints('mig21') };
      near.add(slot.body, slot.glass);
      for (const g of [lod, near]) {
        g.name = 'jets';
        g.matrixAutoUpdate = false;
      }
      lod.addLevel(near, 0);
      lod.addLevel(slot.far, JET_FAR_M, 0.05);
      lod.visible = false;
      this.slots.push(slot);
      this.group.add(lod);
    }
    // The glow deep in the pipes: a disc an aircraft, facing aft, seen only by looking in.
    this.glow = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12), new THREE.MeshBasicMaterial({ color: GLOW_COLOUR }), jets.movers.length);
    this.glow.name = 'jets';
    this.glow.count = 0;
    this.glow.frustumCulled = false;
    this.group.add(this.glow);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(jets.movers.length * 3 * 3), 3));
    const lc = new Float32Array(jets.movers.length * 3 * 3);
    for (let i = 0; i < jets.movers.length; i++) lc.set([1, 0.12, 0.1, 0.15, 1, 0.3, 1, 1, 0.95], i * 9);
    lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
    this.lights = glowPoints(lg, { sizeM: 0, minPx: 3.5, maxPx: 3.5, colour: 0xffffff, alpha: 1, colours: true });
    this.lights.name = 'jets';
    this.lights.frustumCulled = false;
    this.lights.visible = false;
    this.group.add(this.lights);
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x323438, transparent: true, opacity: 0.6, depthWrite: false }), SMOKE_N);
    this.smoke.name = 'jets';
    this.smoke.count = 0;
    this.smoke.frustumCulled = false;
    this.group.add(this.smoke);
    for (let i = 0; i < SMOKE_N; i++) this.smokeAt.push({ p: new THREE.Vector3(), t: -1 });
    const fg = new THREE.PlaneGeometry(0.14, 0.05);
    this.feathers = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ color: 0xf2f0ea, side: THREE.DoubleSide }), FEATHERS * 6);
    this.feathers.name = 'jets';
    this.feathers.count = 0;
    this.feathers.frustumCulled = false;
    this.group.add(this.feathers);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(jets.movers.length * 3), 3));
    pg.setAttribute('aim', new THREE.Float32BufferAttribute(new Float32Array(jets.movers.length * 3), 3));
    // A glare 1.8 m across, seen from ahead of the aircraft only: a pinpoint from a kilometre down the river, six
    // pixels at most close to, and nothing at all from up the river as the flight goes away.
    this.lamps = glowPoints(pg, { sizeM: 1.8, minPx: 2, maxPx: 6, colour: 0xfff6d8, alpha: 0.95, aimed: true });
    this.lamps.name = 'jets';
    this.lamps.frustumCulled = false;
    this.lamps.visible = false;
    this.group.add(this.lamps);
    // The exhaust: an open tube lying along the aircraft's way (z), scaled to each length's width.
    const tg = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2);
    tg.setAttribute('aLife', this.trailLife);
    tg.setAttribute('aSeed', this.trailSeed);
    for (let i = 0; i < TRAIL_N; i++) {
      const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
      this.slotSeed[i] = x - Math.floor(x);
    }
    this.trailMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColour: { value: TRAIL_DAY.clone() }, uAlpha: { value: TRAIL_ALPHA } }]),
      vertexShader: TRAIL_VERT,
      fragmentShader: TRAIL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
    });
    this.trail = new THREE.InstancedMesh(tg, this.trailMat, TRAIL_N);
    this.trail.name = 'jets';
    this.trail.count = 0;
    this.trail.frustumCulled = false;
    this.group.add(this.trail);
    for (let i = 0; i < TRAIL_N; i++) this.trailAt.push({ p: new THREE.Vector3(), q: new THREE.Quaternion(), t: -1 });
  }

  private matrixOf(p: MoverPose, toScene: ToScene): THREE.Matrix4 {
    toScene(p.e, p.n, p.h, this.v);
    this.eul.set(p.pitch, -p.heading, p.roll, 'YXZ');
    this.q.setFromEuler(this.eul);
    return this.m4.compose(this.v, this.q, this.one);
  }

  /**
   * Place everything between the last two steps (`alpha`); `dark` 0 day to 1 night; `dt` the frame's seconds; the
   * feathers in the air (`puffs`, with the mission's clock `now`); `still` under reduced motion (the feathers fall
   * without fluttering); `wind` the file's wind, if any (speed at 10 m, m/s; where from, deg), which carries the exhaust.
   */
  sync(alpha: number, toScene: ToScene, dark: number, dt: number, puffs?: readonly Puff[], now = 0, still = false, wind?: { speed: number; fromDeg: number }): void {
    // The wind at the aircraft's height (a fifth up on the 10 m figure), blowing towards fromDeg + 180.
    const to = (((wind?.fromDeg ?? 0) + 180) * Math.PI) / 180;
    const ws = (wind?.speed ?? 0) * 1.2;
    this.drift.set(Math.sin(to) * ws, -Math.cos(to) * ws);
    // The smoke ages on the game's clock (`now`), so a paused game holds it as it is.
    const step = Math.max(0, now - this.clock);
    // A new file (its clock begins again): nothing of the last file's smoke or exhaust is left in the air.
    if (now < this.clock) {
      for (const sp of this.smokeAt) sp.t = -1;
      for (const tp of this.trailAt) tp.t = -1;
      for (const w of this.wakes) w.ok = false;
    }
    this.clock = now;
    const air = this.jets.aircraft;
    let any = false;
    const lp = this.lights.geometry.getAttribute('position') as THREE.BufferAttribute;
    let li = 0;
    const pp = this.lamps.geometry.getAttribute('position') as THREE.BufferAttribute;
    const pa = this.lamps.geometry.getAttribute('aim') as THREE.BufferAttribute;
    let pi = 0;
    let gi = 0;
    let built = false;
    this.slots.forEach((slot, i) => {
      const a = air[i];
      const at = slot.lod;
      if (!a || a.gone || !a.mover.active) {
        at.visible = false;
        this.tails[i]!.ok = false;
        this.wakes[i]!.ok = false;
        return;
      }
      any = true;
      const key = `${a.type.id}:${a.number}`;
      if (slot.key !== key) {
        slot.key = key;
        slot.points = jetPoints(a.type.id);
        slot.todo = 2;
      }
      // A flight is built a piece a frame, each aircraft's plain one first (all that is seen of it for some seconds):
      // three aircraft in one frame were a hitch of a tenth of a second.
      if (slot.todo && !built) {
        built = true;
        if (slot.todo === 2) {
          slot.far.geometry.dispose();
          slot.far.geometry = jetFar(a.type.id);
        } else {
          slot.body.geometry.dispose();
          slot.glass.geometry.dispose();
          const made = jetModel(a.type.id, a.number);
          slot.body.geometry = made.body;
          slot.glass.geometry = made.glass;
        }
        slot.todo--;
      }
      slot.body.visible = slot.glass.visible = slot.todo < 1;
      a.mover.drawn(alpha, this.pose);
      at.matrix.copy(this.matrixOf(this.pose, toScene));
      at.matrixWorldNeedsUpdate = true;
      at.visible = true;
      const nl = slot.points;
      // The jet pipe's mouth: the smoke, the exhaust and the glow begin there.
      this.m4.copy(at.matrix).multiply(this.spot.makeScale(nl.pipeR * 0.86, nl.pipeR * 0.86, 1).setPosition(0, 0, nl.pipe.z - GLOW_IN));
      this.glow.setMatrixAt(gi++, this.m4);
      for (const p of [nl.red, nl.green, nl.white]) {
        this.s.copy(p).applyMatrix4(at.matrix);
        lp.setXYZ(li++, this.s.x, this.s.y, this.s.z);
      }
      // The landing lamp, under the nose (an aircraft that met a gull has other things on its mind, and puts it out).
      if (!a.smoking) {
        // It looks the way the aircraft goes (the model's nose is at -z), a little down.
        this.s.set(0, -0.12, -1).normalize().transformDirection(at.matrix);
        pa.setXYZ(pi, this.s.x, this.s.y, this.s.z);
        this.s.copy(nl.lamp).applyMatrix4(at.matrix);
        pp.setXYZ(pi++, this.s.x, this.s.y, this.s.z);
      }
      // Smoke from the tail of an aircraft that met a gull: a puff every SMOKE_STEP m of its way, laid along the way it
      // came (so a slow frame draws a trail, not a heap, and a held game lays none).
      const tail = this.s.copy(nl.pipe).applyMatrix4(at.matrix);
      const last = this.tails[i]!;
      if (a.smoking && last.ok) {
        const d = tail.distanceTo(last.p);
        let k = 0;
        for (let u = SMOKE_STEP - last.carry; u <= d && k < SMOKE_N; u += SMOKE_STEP, k++) {
          const sp = this.smokeAt[this.smokeNext]!;
          sp.p.copy(last.p).lerp(tail, d > 0 ? u / d : 1);
          sp.t = now - step * (1 - (d > 0 ? u / d : 1));
          this.smokeNext = (this.smokeNext + 1) % SMOKE_N;
        }
        last.carry = (last.carry + d) % SMOKE_STEP;
      }
      last.p.copy(tail);
      last.ok = a.smoking;
      // The exhaust: a length every TRAIL_STEP m of its way, lying as the aircraft lay (a held game lays none).
      const wake = this.wakes[i]!;
      if (wake.ok) {
        const d = tail.distanceTo(wake.p);
        // The newest lengths only (a frame that took seconds leaves the old ones unlaid: they would be gone by now).
        const first = TRAIL_STEP - wake.carry;
        const n = d >= first ? Math.floor((d - first) / TRAIL_STEP) + 1 : 0;
        // Each length lies along the way the tail came (which is the aircraft's own way, and holds for a long frame).
        if (n > 0) this.aq.setFromUnitVectors(Z, this.v.copy(tail).sub(wake.p).normalize());
        for (let j = Math.max(0, n - TRAIL_N / 3); j < n; j++) {
          const u = first + j * TRAIL_STEP;
          const tp = this.trailAt[this.trailNext]!;
          tp.p.copy(wake.p).lerp(tail, d > 0 ? u / d : 1);
          tp.q.copy(this.aq);
          tp.t = now - step * (1 - (d > 0 ? u / d : 1));
          this.trailNext = (this.trailNext + 1) % TRAIL_N;
        }
        wake.carry = (wake.carry + d) % TRAIL_STEP;
      }
      wake.p.copy(tail);
      wake.ok = true;
    });
    this.glow.count = dark > 0.25 ? gi : 0;
    this.glow.instanceMatrix.needsUpdate = this.glow.count > 0;
    lp.needsUpdate = true;
    this.lights.geometry.setDrawRange(0, li);
    this.lights.visible = any && dark > 0.25;
    pp.needsUpdate = true;
    pa.needsUpdate = true;
    this.lamps.geometry.setDrawRange(0, pi);
    this.lamps.visible = pi > 0;
    // The smoke: grows and thins as it ages; drawn while any of it is young.
    let k = 0;
    for (const sp of this.smokeAt) {
      const age = now - sp.t;
      if (sp.t < 0 || age < 0 || age > SMOKE_S) continue;
      const r = 0.8 + age * 2.2;
      this.v.copy(sp.p);
      this.v.y += age * 0.6;
      this.m4.compose(this.v, this.q.identity(), this.s.set(r, r, r));
      this.smoke.setMatrixAt(k++, this.m4);
    }
    this.smoke.count = k;
    this.smoke.instanceMatrix.needsUpdate = k > 0;
    // The exhaust: thin at the nozzle, spreading as it ages and drifting downwind, its alpha (TRAIL_VERT) thinning to
    // nothing by TRAIL_S. Each length keeps its slot's seed, so the line's patches stay where they were laid.
    let tk = 0;
    for (let i = 0; i < TRAIL_N; i++) {
      const tp = this.trailAt[i]!;
      const age = now - tp.t;
      if (tp.t < 0 || age < 0 || age > TRAIL_S) continue;
      const u = age / TRAIL_S;
      const seed = this.slotSeed[i]!;
      const r = (0.5 + 2.2 * u) * (0.85 + 0.3 * seed);
      // (look4) Scattered a little either way as it thins (by its seed), and shorter as it ages, so gaps open.
      const side = (this.slotSeed[(i + 7) % TRAIL_N]! - 0.5) * 1.6 * u;
      this.v.set(tp.p.x + this.drift.x * age + side, tp.p.y + (seed - 0.5) * 1.2 * u, tp.p.z + this.drift.y * age - side);
      this.trail.setMatrixAt(tk, this.m4.compose(this.v, tp.q, this.s.set(r, r, TRAIL_STEP * (1.06 - 0.5 * u))));
      this.trailLife.setX(tk, u);
      // The seed travels with the length into whichever instance draws it.
      this.trailSeed.setX(tk, seed);
      tk++;
    }
    this.trail.count = tk;
    this.trail.instanceMatrix.needsUpdate = tk > 0;
    if (tk > 0) {
      this.trailLife.needsUpdate = true;
      this.trailSeed.needsUpdate = true;
      // Darker as the light goes (the smoke is lit by the sky).
      (this.trailMat.uniforms['uColour']!.value as THREE.Color).copy(TRAIL_DAY).multiplyScalar(1 - 0.65 * Math.min(1, Math.max(0, dark)));
    }
    // Feathers: each puff throws FEATHERS, out along the aircraft's way and falling, turning as they go.
    let f = 0;
    for (const p of puffs ?? []) {
      const age = now - p.t;
      if (age < 0 || age > JetsPlay.PUFF_S) continue;
      const base = toScene(p.at.e, p.at.n, p.at.h, new THREE.Vector3());
      const n = p.big ? FEATHERS : Math.round(FEATHERS * 0.6);
      for (let i = 0; i < n && f < FEATHERS * 6; i++) {
        const a = i * 2.39996;
        const sp = 1.5 + (i % 5) * 0.7;
        const out = Math.min(age, 1.2);
        const x = Math.cos(a) * sp * out + p.dir.e * 4 * out;
        const z = -(Math.sin(a) * sp * out + p.dir.n * 4 * out);
        const y = ((i % 3) - 1) * 0.6 * out - 0.35 * age * age + (still ? 0 : Math.sin(age * 5 + i) * 0.1);
        this.v.set(base.x + x, base.y + y, base.z + z);
        const turn = still ? 0 : age;
        this.eul.set(turn * (3 + (i % 4)), a + turn * 2, turn * (2 + (i % 3)), 'YXZ');
        this.q.setFromEuler(this.eul);
        const fade = 1 - Math.max(0, (age - JetsPlay.PUFF_S + 0.6) / 0.6);
        this.s.set(fade, fade, fade);
        this.feathers.setMatrixAt(f++, this.m4.compose(this.v, this.q, this.s));
      }
    }
    this.feathers.count = f;
    this.feathers.instanceMatrix.needsUpdate = f > 0;
    this.group.visible = any || k > 0 || f > 0 || tk > 0;
  }
}
