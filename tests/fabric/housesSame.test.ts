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
    // (roofs12) the thirteen buildings of Townstal's 1970s are out (H-7); and a hipped roof over an inner corner has a ridge to
    // each range and a valley between (H-5, src/render/fabric/hipSkeleton.ts), its stack on the longest ridge: no wall moved,
    // 313,725 vertices to 318,300, the stacks' by those that moved; a bake.
    // (roofs12) A long ridge has a stack at both ends, and sheds and works have none (H-11, H-9: src/render/fabric/stacks.ts): the
    // stacks' alone, 1,391,592 to 1,181,574 at full detail (some 2,200 more stacks; a shaft's
    // hidden top is no longer drawn, and a stack 250 m or more outside the play area has no pots); a bake.
    // (plots12, D389) loose pavements gone: the feet of a few walls beside Lower Street follow the ground by under 0.1 mm.
    // (plots12) and six flat blocks of the old town gone or drawn as ranges, twenty-four stacks on them; a bake.
    // (level12, H-1) 213 rows on level ground from Townstal to the river are drawn as their 810 houses (src/render/fabric/levelRows.ts):
    // their walls, roofs and stacks. No other building moved a vertex, and no eaves moved but on six flat tops; a bake.
    // (noss2, D517) seven of today's outlines at Noss are out and the ground under the two kept is the shore of 1967's: 492
    // vertices of the walls and 426 of the stacks fewer. Beyond Noss every triangle is where it was (reports/agents/noss2.md); a bake.
    // (the lead, E-32) The tests' town stands on the game's hardstandings (tests/fabric/realData.ts): it had seven of its own
    // under Sandquay's sheds of 1967, which the game never had, so this record was of walls the game does not draw. Those
    // sheds' walls, all between (-342, 1094) and (-276, 1210), now reach the ground as the game has it, inside the yard's
    // own quay: 30 vertices more, and the game's walls measured in the page are these (a foot at -3.80 m ODN at
    // (-318, 1190) in both). Nothing the game draws moved, so no bake.
    expect(got).toEqual({
      buildings: { vertices: 339150, sha: '82499e24d561cf5d' },
      stacks: { vertices: 1178184, sha: 'a4a7a86e136b0c9d' },
      details: { vertices: 333228, sha: '2a2984ace6fd6c6f' },
    });
  });
});
