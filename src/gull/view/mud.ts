/**
 * The Boat Float's floor at low water, drawn as mud: a sheet laid just over the town's ground inside the basin, with
 * ripple marks, a channel winding from the arch, puddles that hold the sky, weed at the foot of the walls, and the
 * marks of anyone who has walked on it. Scenery for a mission only (it has no collision: the gull stands on the
 * ground under it, a few centimetres lower). One mesh, one material, one draw call.
 *
 * Built in metres above datum (x = e, y = h, z = −n); the caller lifts it with the scene's water level.
 */
import * as THREE from 'three';
import { shared } from '../../render/dispose';
import { boatfloatStoneAt } from '../../render/boatfloatPlan';
import { DETAIL_GLSL, detailNear, readDetail } from '../../render/ground67/detail'; // (paving)
import { GROUND_UNIFORMS } from '../../render/ground67/uniforms'; // (paving)

/** A box round the basin's floor (e, n): what is sampled. */
export interface MudArea {
  eMin: number;
  eMax: number;
  nMin: number;
  nMax: number;
}

/** The basin of the Boat Float (src/render/boatfloatPlan.ts BOATFLOAT_RIM: a box round its four walls). */
export const BOAT_FLOAT_MUD: MudArea = { eMin: -348, eMax: -288, nMin: 360, nMax: 426 };

/** Where the tide comes in under the Embankment's bridge (boatfloatPlan.ts BOATFLOAT_BRIDGE), and how the channel winds. */
const ARCH: readonly [number, number] = [-290, 402];
const CHANNEL: readonly (readonly [number, number])[] = [
  [-290, 402],
  [-298, 401],
  [-305, 397.2],
  [-313, 397.4],
  [-321, 396.4],
  [-329, 392],
  [-334, 386],
  [-337, 379],
];

/** Distance from (e, n) to the channel's line. */
function channelDist(e: number, n: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < CHANNEL.length; i++) {
    const [e0, n0] = CHANNEL[i]!;
    const [e1, n1] = CHANNEL[i + 1]!;
    const le = e1 - e0;
    const ln = n1 - n0;
    const t = Math.max(0, Math.min(1, ((e - e0) * le + (n - n0) * ln) / (le * le + ln * ln)));
    best = Math.min(best, Math.hypot(e0 + le * t - e, n0 + ln * t - n));
  }
  return best;
}

/** Footprints a mud flat can show at once (the oldest go first). */
const PRINTS = 160;

export class MudFlat {
  readonly mesh: THREE.Mesh;
  /** Footprints pressed into the mud: one instanced mesh. */
  readonly prints: THREE.InstancedMesh;
  private printNext = 0;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly up = new THREE.Vector3(0, 1, 0);
  /** The floor's height (m ODN) on the sampled grid, to put prints on it. */
  private readonly hgt: Float32Array;
  private readonly nx: number;
  private readonly ny: number;

  /**
   * `top(e, n)`: the top of the town at (e, n) (World.cellTop). The floor is what lies within a metre and a bit of the
   * basin's lowest ground; walls, steps and quays are left out.
   */
  constructor(top: (e: number, n: number) => number, area: MudArea = BOAT_FLOAT_MUD, cell = 1) {
    const nx = Math.round((area.eMax - area.eMin) / cell);
    const ny = Math.round((area.nMax - area.nMin) / cell);
    this.nx = nx;
    this.ny = ny;
    const raw = new Float32Array((nx + 1) * (ny + 1));
    const hs: number[] = [];
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        // The slip's and the steps' stone is not mud (src/render/boatfloatPlan.ts): left out, as the walls are.
        const h = boatfloatStoneAt(area.eMin + i * cell, area.nMin + j * cell) ? 99 : top(area.eMin + i * cell, area.nMin + j * cell);
        raw[j * (nx + 1) + i] = h;
        hs.push(h);
      }
    }
    hs.sort((a, b) => a - b);
    const floor = hs[Math.floor(hs.length * 0.2)] ?? 0;
    // The floor and the banks of mud against the walls, but not the walls, the steps or the quays (2.6 m and up).
    const limit = Math.min(floor + 3.2, 2.2);
    // Smooth the floor (the grid steps), over floor cells only.
    const hgt = new Float32Array(raw.length);
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        let sum = 0;
        let w = 0;
        for (let dj = -2; dj <= 2; dj++) {
          for (let di = -2; di <= 2; di++) {
            const ii = Math.min(nx, Math.max(0, i + di));
            const jj = Math.min(ny, Math.max(0, j + dj));
            const h = raw[jj * (nx + 1) + ii]!;
            if (h > limit) continue;
            sum += h;
            w++;
          }
        }
        hgt[j * (nx + 1) + i] = w ? sum / w : raw[j * (nx + 1) + i]!;
      }
    }
    this.hgt = hgt;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const at = new Int32Array((nx + 1) * (ny + 1)).fill(-1);
    const C = new THREE.Color();
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const k = j * (nx + 1) + i;
        if (raw[k]! > limit) continue;
        const e = area.eMin + i * cell;
        const n = area.nMin + j * cell;
        const ch = channelDist(e, n);
        // The channel is a shallow groove; the mud lies a few centimetres over the town's own ground.
        const groove = ch < 2.2 ? 0.16 * (1 - ch / 2.2) ** 2 : 0;
        at[k] = pos.length / 3;
        pos.push(e, hgt[k]! + 0.05 - groove, -n);
        // Vertex colour: how near a wall (weed), how wet (the channel): read by the shader.
        let wall = 99;
        for (let d = 1; d <= 3; d++) {
          for (const [di, dj] of [[d, 0], [-d, 0], [0, d], [0, -d]] as const) {
            const ii = i + di;
            const jj = j + dj;
            if (ii < 0 || jj < 0 || ii > nx || jj > ny || raw[jj * (nx + 1) + ii]! > limit) wall = Math.min(wall, d * cell);
          }
        }
        C.setRGB(Math.max(0, 1 - wall / 3.2), Math.max(0, 1 - ch / 3), 0);
        col.push(C.r, C.g, C.b);
      }
    }
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = at[j * (nx + 1) + i]!;
        const b = at[j * (nx + 1) + i + 1]!;
        const c = at[(j + 1) * (nx + 1) + i]!;
        const d = at[(j + 1) * (nx + 1) + i + 1]!;
        // Up is +y; the grid runs east (x) and north (−z).
        if (a >= 0 && b >= 0 && c >= 0) idx.push(a, b, c);
        if (b >= 0 && d >= 0 && c >= 0) idx.push(b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, mudMaterial());
    this.mesh.name = 'mud';
    this.mesh.receiveShadow = true;
    // Footprints: a sole and a heel, darker and wet, pressed in.
    const print = new THREE.CircleGeometry(1, 10);
    print.rotateX(-Math.PI / 2);
    this.prints = new THREE.InstancedMesh(print, PRINT_MATERIAL(), PRINTS);
    this.prints.name = 'mud-prints';
    this.prints.count = 0;
    this.prints.frustumCulled = false;
    this.prints.receiveShadow = true;
    this.mesh.add(this.prints);
    this.area = area;
  }

  private readonly area: MudArea;

  /** The mud's surface at (e, n), m ODN, or undefined off it. */
  heightAt(e: number, n: number): number | undefined {
    const fi = (e - this.area.eMin) / ((this.area.eMax - this.area.eMin) / this.nx);
    const fj = (n - this.area.nMin) / ((this.area.nMax - this.area.nMin) / this.ny);
    if (fi < 0 || fj < 0 || fi >= this.nx || fj >= this.ny) return undefined;
    const i = Math.floor(fi);
    const j = Math.floor(fj);
    const h = this.hgt;
    const w = this.nx + 1;
    const tx = fi - i;
    const ty = fj - j;
    const a = h[j * w + i]! * (1 - tx) + h[j * w + i + 1]! * tx;
    const b = h[(j + 1) * w + i]! * (1 - tx) + h[(j + 1) * w + i + 1]! * tx;
    return a * (1 - ty) + b * ty + 0.05;
  }

  /** Press a footprint at (e, n, h ODN), along compass `yaw`; `side` ±1 for the left or right foot. */
  print(e: number, n: number, h: number, yaw: number, side: number, size = 1): void {
    const sx = 0.075 * size;
    const sz = 0.15 * size;
    const off = side * 0.1;
    this.p.set(e + Math.cos(yaw) * off, h + 0.012, -(n - Math.sin(yaw) * off));
    this.q.setFromAxisAngle(this.up, -yaw);
    this.s.set(sx, 1, sz);
    this.m.compose(this.p, this.q, this.s);
    this.prints.setMatrixAt(this.printNext % PRINTS, this.m);
    this.printNext++;
    this.prints.count = Math.min(this.printNext, PRINTS);
    this.prints.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.prints.geometry.dispose();
    this.prints.dispose();
  }
}

let MUD: THREE.MeshStandardMaterial | undefined;
/**
 * The mud: grey-brown silt, rippled across the ebb, darker and glossy where it is wet (the channel and the puddles,
 * which catch the sky), green and brown with weed at the walls' feet. Worked out in the fragment shader from the
 * world position, so it costs no texture. Shared between missions.
 */
export function mudMaterial(): THREE.MeshStandardMaterial {
  if (MUD) return MUD;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = (shader) => {
    // (paving) the silt's own lumps and crumbs, near to, from the ground's detail (src/render/ground67/detail.ts).
    shader.uniforms.uDetail = GROUND_UNIFORMS.uDetail;
    shader.uniforms.uDetailTile = GROUND_UNIFORMS.uDetailTile; // Gull Britannia (swatch)
    shader.uniforms.uWet = GROUND_UNIFORMS.uWet;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMudW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMudW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
varying vec3 vMudW;
float mudHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float mudNoise( vec2 p ) {
	vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mudHash( i ), mudHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( mudHash( i + vec2( 0.0, 1.0 ) ), mudHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
float mudFbm( vec2 p ) { return 0.55 * mudNoise( p ) + 0.3 * mudNoise( p * 2.3 + 7.1 ) + 0.15 * mudNoise( p * 5.1 + 3.7 ); }
${DETAIL_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
	vec2 mp = vMudW.xz;
	vec2 mdx = dFdx( mp ); vec2 mdy = dFdy( mp );
	float mudNear = ${detailNear('length( vViewPosition )')};
	vec4 md = vec4( 0.0, 0.0, 0.5, 0.0 );
	if ( mudNear > 0.0 ) md = ${readDetail('earth', 'vec2( mp.x, -mp.y )', 'vec2( mdx.x, -mdx.y )', 'vec2( mdy.x, -mdy.y )')};
	float weed = vColor.r;
	float chan = vColor.g;
	// Ripple marks across the ebb, a hand's breadth apart, bent by a slow noise; faded out where they would be finer
	// than a pixel.
	float bend = mudFbm( mp * 0.15 ) * 9.0;
	float phase = ( mp.x * 0.62 + mp.y * 0.78 ) * 15.0 + bend;
	float fade = clamp( 1.6 - fwidth( phase ) * 0.9, 0.0, 1.0 );
	float rip = sin( phase );
	float ripples = smoothstep( -0.2, 1.0, rip ) * ( 0.5 + 0.5 * mudNoise( mp * 0.7 ) ) * fade;
	// Puddles: hollows that hold water, and the channel.
	float hollow = mudFbm( mp * 0.19 + 3.0 );
	float puddle = smoothstep( 0.63, 0.67, hollow );
	float pool = max( puddle, smoothstep( 0.55, 0.85, chan ) );
	float damp = smoothstep( 0.5, 0.63, hollow ) * 0.6 + smoothstep( 0.2, 0.6, chan ) * 0.5;
	// handoff: (surfaces) for the lead's review of File 3. Rills: runnels a hand's breadth wide draining the floor to the gap
	// under the arch, closer together as they gather towards it, broken here and there; each fades to its mean where it
	// would be finer than a pixel.
	vec2 ad = mp - vec2( ${ARCH[0].toFixed(1)}, ${(-ARCH[1]).toFixed(1)} );
	float rq = atan( ad.y, -ad.x ) * 8.0 + ( mudFbm( mp * 0.12 + 5.0 ) - 0.5 ) * 4.0;
	float rillN = 1.0 - abs( 2.0 * mudNoise( vec2( rq, length( ad ) * 0.04 ) ) - 1.0 );
	float rillW = max( fwidth( rillN ), 1e-3 );
	float rill = mix( 0.06, smoothstep( 0.86 - rillW, 0.93 + rillW, rillN ), 1.0 - smoothstep( 0.08, 0.3, rillW ) );
	rill *= smoothstep( 0.2, 0.4, mudNoise( mp * 0.25 + 9.0 ) ) * ( 1.0 - smoothstep( 0.2, 0.5, weed ) ) * smoothstep( 2.0, 5.0, length( ad ) );
	float wet = clamp( max( max( damp, pool ), rill ), 0.0, 1.0 );
	// (groundwork) An estuary's silt, grey-brown and dark with water, not beach sand; and where the last of the ebb drains off it, a
	// film that holds the sky, from hollow to hollow.
	float film = smoothstep( 0.4, 0.58, hollow ) * ( 1.0 - 0.6 * ripples );
	vec3 silt = mix( vec3( 0.05, 0.043, 0.033 ), vec3( 0.088, 0.075, 0.057 ), mudFbm( mp * 0.6 + 1.3 ) );
	silt *= 1.0 - 0.12 * ripples * ( 1.0 - rill );
	silt = mix( silt, silt * 0.6, wet );
	// (paving) Lumps and crumbs; worm casts, a coil thrown up here and there in companies, a hollow beside each.
	silt *= 1.0 + 0.9 * md.w * mudNear;
	vec2 cc = floor( mp / 0.23 );
	float cH = mudHash( cc + 29.0 );
	vec2 cp = ( fract( mp / 0.23 ) - 0.5 ) * 0.23 - ( vec2( fract( cH * 17.0 ), fract( cH * 43.0 ) ) - 0.5 ) * 0.12;
	float worm = step( cH, 0.34 * smoothstep( 0.4, 0.7, mudNoise( mp * 0.5 + 21.0 ) ) ) * ( 1.0 - pool ) * mudNear * ( 1.0 - smoothstep( 0.01, 0.03, length( mdx ) + length( mdy ) ) );
	float coil = smoothstep( 0.032, 0.02, length( cp ) + 0.012 * mudNoise( mp * 60.0 ) );
	float castH = worm * coil;
	silt *= 1.0 - 0.3 * castH - 0.35 * worm * smoothstep( 0.02, 0.01, length( cp - vec2( 0.062, 0.02 ) ) );
	// The sky a place at a wall's foot sees is half a sky.
	silt *= 1.0 - 0.3 * weed;
	// Stones: a pebble or a lump of fallen rubble every few metres, more of them under the walls, paler, dry-topped.
	vec2 sc = floor( mp / 0.55 );
	vec2 sf = fract( mp / 0.55 ) - 0.5 + 0.25 * ( vec2( mudHash( sc + 3.0 ), mudHash( sc + 7.0 ) ) - 0.5 );
	float sK = 1.0 - smoothstep( 0.1, 0.25, length( fwidth( mp ) ) / 0.55 );
	float stone = mix( 0.03, step( 0.93 - 0.12 * weed, mudHash( sc + 17.0 ) ) * ( 1.0 - smoothstep( 0.14, 0.24, length( sf ) ) ), sK ) * ( 1.0 - pool );
	silt = mix( silt, vec3( 0.2, 0.19, 0.17 ) * ( 0.7 + 0.6 * mudHash( sc + 5.0 ) ), stone * 0.8 );
	// Weed at the wall foot: bladderwrack brown-green, in clumps, its edge on the mud ragged.
	float clump = smoothstep( 0.35, 0.7, mudFbm( mp * 1.7 + 11.0 ) );
	float weedLine = smoothstep( 0.15, 0.7, weed + 0.3 * ( mudNoise( mp * 0.9 + 2.0 ) - 0.5 ) );
	silt = mix( silt, mix( vec3( 0.022, 0.032, 0.01 ), vec3( 0.06, 0.05, 0.016 ), clump ), weedLine * ( 0.55 + 0.45 * clump ) );
	// Standing water: darker silt under a skin that holds the sky (below).
	diffuseColor.rgb = mix( silt, silt * 0.3, max( pool, rill * 0.85 ) );`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `#include <roughnessmap_fragment>
	// The whole floor is wet at low water (a sheen), the runnels and pools wetter; the stones' tops and the weed less so.
	// (paving) the hollows between the lumps hold the wet, their crowns have begun to dry.
	roughnessFactor = mix( 0.62 - 0.14 * film, 0.34, clamp( wet + mudNear * 1.2 * ( 0.45 - md.z ), 0.0, 1.0 ) );
	roughnessFactor = mix( roughnessFactor, 0.08, max( pool, rill * 0.7 ) );
	roughnessFactor = mix( roughnessFactor, 0.75, max( stone, weedLine * 0.5 ) );`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
#if NUM_HEMI_LIGHTS > 0
	{
		// The sky in the water, strongest at a low angle (as from the steps or a roof).
		float facing = abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) );
		float sheen = pow( 1.0 - facing, 2.5 ) * 0.6 + 0.06;
		totalEmissiveRadiance += hemisphereLights[ 0 ].skyColor * sheen * ( max( pool, rill * 0.8 ) + wet * 0.08 + 0.3 * film * ( 1.0 - pool ) ) * ( 1.0 - stone ) * ( 1.0 - 0.7 * weedLine );
	}
#endif`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
	{
		// The ripples tilt the surface a little (not where water lies flat in them).
		float dr = cos( phase ) * ( 1.0 - max( pool, rill ) ) * 0.14 * fade;
		normal = normalize( normal + ( viewMatrix * vec4( 0.62 * dr, 0.0, 0.78 * dr, 0.0 ) ).xyz );
		if ( mudNear > 0.0 ) normal = gTilt( normal, mudNear * ( 1.0 - max( pool, rill ) ) * ( 0.9 * md.xy + castH * 14.0 * vec2( -cp.x, cp.y ) ) );
	}`,
      );
  };
  m.customProgramCacheKey = () => 'mud-5';
  MUD = shared(m);
  return m;
}

let PRINT: THREE.MeshStandardMaterial | undefined;
function PRINT_MATERIAL(): THREE.MeshStandardMaterial {
  return (PRINT ??= shared(new THREE.MeshStandardMaterial({ color: 0x2a221a, roughness: 0.3, metalness: 0, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
}

/** Is the basin dry enough at this water level (m ODN) for its floor to be mud? */
export const mudShows = (waterLevel: number, floor = 0.4) => waterLevel < floor;

export { ARCH as MUD_ARCH };
