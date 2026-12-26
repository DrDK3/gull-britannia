/**
 * The houses stand as they were (agent houses): the grids under every gull, perch and scripted flight were baked from
 * the walls, roofs, stacks and ridge tiles this pass builds, so what is done to their looks must not move a vertex of
 * them. The positions of those meshes on the real town, hashed; the figures were recorded on 1998b39, before the first
 * change. A change that means to move one is a bake, and records its own figures here with it.
 */
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildTown } from './facadeAudit';

const hash = (meshes: THREE.Mesh[]) => {
  const h = createHash('sha256');
  let vertices = 0;
  for (const m of meshes) {
    const p = m.geometry.getAttribute('position').array as Float32Array;
    vertices += p.length / 3;
    h.update(Buffer.from(p.buffer, p.byteOffset, p.byteLength));
  }
  return { vertices, sha: h.digest('hex').slice(0, 16) };
};

describe('the houses stand as they were baked', () => {
  const built = buildTown();
  const named = (name: string) => {
    const out: THREE.Mesh[] = [];
    built.fixed.traverse((o) => {
      if (o.name === name && (o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh);
    });
    return out;
  };

  it('moves no wall, roof, stack, pot or ridge tile', () => {
    const got = { buildings: hash(named('buildings')), stacks: hash(named('roofscape-stacks')), details: hash(named('landmark-details')) };
    console.log(JSON.stringify(got));
    // (ground11, C-11) St Saviour's own walls and steps reach 0.16 m further down, to the apron cut at its east end: 80
    // vertices of the walls and 737 of the details, all within that church (reports/agents/ground11.md); a bake.
    // (fronts, R-1 to R-4) York House, No. 1 the Quay and Nos 2 to 5 South Embankment as their entries have them, and
    // (R-48) the Guildhall's bay, buttresses, steps and balcony: nothing else moved.
    // (storeys, O-104) the old streets' ordinary houses have their street's storeys (src/render/fabric/streets67.ts): walls,
    // roofs and stacks go up with them, and Duke Street's three fronts of the 1950s have flat roofs; a bake.
    // (bays, R-26) canted bays on three ordinary fronts of the South Embankment and a gable on the eaves of two more
    // (src/render/fabric/listed.ts HUNG_HOUSES): 1,464 vertices of the details; no wall, roof or stack moved; a bake.
    // (blocks, D371) four flat-topped blocks of the old streets as twelve pitched ranges (src/render/layout67/plan.ts
    // TOWN_BLOCKS: 3077, 2646, 2644, 2478): their walls, roofs, ridge tiles and stacks; no detail moved; a bake.
    // (blocks, D372) Noss's brick shed (3173) stands on its yard: its walls and its ridge tiles go up 4.6 m; a bake.
    expect(got).toEqual({
      buildings: { vertices: 313725, sha: '95326e0c69cac92f' },
      stacks: { vertices: 1392744, sha: 'c3b455dc38ed426b' },
      details: { vertices: 333228, sha: '2a2984ace6fd6c6f' },
    });
  });
});
