/**
 * The people as drawn (src/gull/view/figures.ts): a whole cast is one mesh, every look builds, every gesture the game
 * asks for poses without a NaN, and the named characters get their own looks. No renderer is needed.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Cast, FIG_RIG, LOOKS, figureGeometry, lookFor, newFigureState, poseFigure, type FigurePose } from '../../src/gull/view/figures';
import { RigPose } from '../../src/gull/view/rig';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { OPERATION_IDS, createMission } from '../../src/gull/game/operations';
import { castFor } from '../../src/gull/game/story';
import { realTown } from './realtown';

/** Every `anim` the game sets: guard.ts (GuardAnim), parade.ts, m1.ts, m1watch.ts, m2.ts. */
const ANIMS = ['idle', 'sip', 'outrage', 'scrub', 'shoo', 'look_up', 'look_around', 'point', 'throw', 'salute', 'march', 'read', 'attention', 'stretch', 'sit', 'flail', 'stir', 'glass'];
const BASE: FigurePose = { anim: 'idle', phase: 0, moving: false, running: false, time: 0, headYaw: 0, headPitch: 0 };

describe('the people as drawn', () => {
  it('draws a whole cast as one mesh', () => {
    const cast = new Cast(Object.values(LOOKS));
    let meshes = 0;
    cast.mesh.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes++;
    });
    expect(meshes).toBe(1);
    expect(cast.figures.length).toBe(Object.keys(LOOKS).length);
    cast.dispose();
  });

  it('builds every look: well formed, the height of a person, light enough to draw seventeen of', () => {
    for (const look of Object.values(LOOKS)) {
      const g = figureGeometry(look);
      expect(g.position.every(Number.isFinite), look.id).toBe(true);
      expect(g.normal.every(Number.isFinite), look.id).toBe(true);
      expect(Math.max(...g.skinIndex), look.id).toBeLessThan(FIG_RIG.count);
      expect(Math.max(...g.index), look.id).toBeLessThan(g.position.length / 3);
      let top = 0;
      let low = 1;
      for (let i = 1; i < g.position.length; i += 3) {
        top = Math.max(top, g.position[i]!);
        low = Math.min(low, g.position[i]!);
      }
      // The reference figure is 1.75 m to the crown; a cap or a cook's hat adds to it.
      expect(top, look.id).toBeGreaterThan(1.74);
      expect(top, look.id).toBeLessThan(2.0);
      expect(low, look.id).toBeGreaterThan(-0.01);
      expect(low, look.id).toBeLessThan(0.02);
      expect(g.index.length / 3, look.id).toBeLessThan(3200);
    }
  });

  it('poses every gesture the game asks for, standing, walking and running, without a NaN', () => {
    const rig = new RigPose(FIG_RIG);
    const out = new Float32Array(FIG_RIG.count * 16);
    for (const look of [LOOKS.soldier!, LOOKS.marcher!, LOOKS.voronova!, LOOKS.clerk!, LOOKS.baker!, LOOKS.borovsky!, LOOKS.sorokin!, LOOKS.skipper!, LOOKS.photographer!, LOOKS.borovsky_net!]) {
      for (const anim of ANIMS) {
        for (const [moving, running] of [[false, false], [true, false], [true, true]] as const) {
          const st = newFigureState(0.4);
          const p: FigurePose = { ...BASE, anim, moving, running, mug: anim === 'sip' };
          poseFigure(rig, st, { ...BASE }, look, 0);
          for (let i = 0; i < 40; i++) {
            p.time += 1 / 60;
            if (moving) p.phase += 0.11;
            poseFigure(rig, st, p, look, 1 / 60);
            rig.solve();
            rig.write(out, 0);
            expect(out.every(Number.isFinite), `${look.id} ${anim}`).toBe(true);
          }
        }
      }
    }
  });

  it('gives the named characters their own looks, and the parade its rifles', () => {
    expect(lookFor('borovsky', 'soldier').right).toBe('mug');
    expect(lookFor('borovsky', 'soldier').belly).toBeGreaterThan(0.8);
    expect(lookFor('corporal', 'soldier').rifle).toBe(true);
    expect(lookFor('voronova', 'officer').left).toBe('clipboard');
    expect(lookFor('grushkov', 'officer').moustache).toBe(2);
    expect(lookFor('general', 'officer').coat).toBe('greatcoat');
    expect(lookFor('clerk', 'civilian').left).toBe('newspaper');
    expect(lookFor('courier', 'soldier').satchel).toBe(true);
    expect(lookFor('baker', 'civilian').apron).toBe(true);
    // File 3: the skipper's flask, the tower's binoculars, the photographer's camera, the Anti-Gull Section's net.
    expect(lookFor('skipper', 'sailor').right).toBe('flask');
    expect(lookFor('sorokin', 'soldier').left).toBe('binoculars');
    expect(lookFor('photographer', 'civilian').left).toBe('camera');
    expect(lookFor('borovsky_net', 'soldier').right).toBe('net');
    expect(lookFor('marcher-2-1', 'marcher').rifle).toBe(true);
    // Anyone unnamed is drawn by their style; an unknown style is still somebody.
    expect(lookFor('kulik', 'soldier').coat).toBe('tunic');
    expect(lookFor('stranger', 'civilian').id).toBe('civilian');
    expect(lookFor('nobody', 'no-such-style').coat).toBe('tunic');
  });

  it('dresses every person every file puts on screen, and the named ones apart from the rank and file', () => {
    const generic = new Set(['soldier', 'soldier2', 'soldier3', 'marcher', 'marcher2', 'marcher3', 'civilian', 'sailor', 'officer']);
    let parade = 0;
    for (const id of OPERATION_IDS) {
      const m = createMission(id, realTown(), 1);
      const people: [string, string][] = [...m.guards.map((g) => [g.id, g.style] as [string, string]), ...m.npcs.map((n) => [n.id, n.style] as [string, string]), ...m.marchers.map((x) => [x.id, 'marcher'] as [string, string])];
      for (const [pid, style] of people) {
        const look = lookFor(pid, style);
        expect(LOOKS[look.id], `${id} ${pid}`).toBe(look);
        // Anyone the story names (CAST gameIds, or its own id) has a look of their own.
        const cast = castFor(pid);
        if (cast && cast !== 'garrison' && cast !== 'crew') expect(generic.has(look.id), `${id} ${pid} → ${look.id}`).toBe(false);
        // Nobody in the town wears a uniform's shoulder boards, and nobody in the garrison goes without.
        if (style === 'soldier' || style === 'officer') expect(look.boards !== undefined || look.coat === 'whites' || look.coat === 'jersey' || look.coat === 'blouse' || look.coat === 'flanelka', `${pid}`).toBe(true);
        if (id === 'm2') parade += figureGeometry(look).index.length / 3;
      }
      // S-197's crew on the casing (File 6) are sailors, not fishermen.
      if (id === 'm6') expect(lookFor('crew0', 'sailor').coat).toBe('flanelka');
    }
    // The cost: File 2's parade (nineteen people) was 45,500 triangles before the 1967 dress; at most 15 % more.
    // handoff: (parade2) File 2 is an occasion now: the column, a band of nine and two companies lining the road (sixty
    // people, 115,800 triangles, one draw call a pass, as before); at most 10 % more than that.
    expect(parade).toBeLessThan(115842 * 1.1);
    // The band leads the column.
    expect(lookFor('marcher-0-0', 'marcher').instrument).toBe('sidedrum');
    expect(lookFor('marcher-0-2', 'marcher').instrument).toBe('bassdrum');
  });

  it('draws the same person every time: no chance in the clothes', () => {
    const src = readFileSync(join(__dirname, '../../src/gull/view/figures.ts'), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    const a = new Cast([LOOKS.grushkov!, LOOKS.crew2!, LOOKS.baker!]);
    const b = new Cast([LOOKS.grushkov!, LOOKS.crew2!, LOOKS.baker!]);
    const ca = a.mesh.geometry.getAttribute('color').array;
    const cb = b.mesh.geometry.getAttribute('color').array;
    expect(Array.from(ca)).toEqual(Array.from(cb));
    expect(lookFor('marcher-3-1', 'marcher')).toBe(lookFor('marcher-3-1', 'marcher'));
    a.dispose();
    b.dispose();
  });

  it('sits down, and holds out a hand for what is carried', () => {
    const cast = new Cast([LOOKS.clerk!, LOOKS.soldier!]);
    const at = new THREE.Vector3(5, 2, -3);
    const [clerk, soldier] = cast.figures as [Cast['figures'][0], Cast['figures'][0]];
    soldier.pose(at, 0, { ...BASE }, 0);
    const standing = cast.batch.matrices[(FIG_RIG.count + FIG_RIG.index.pelvis) * 16 + 13]!;
    expect(soldier.hand.y).toBeGreaterThan(at.y + 0.5);
    expect(soldier.hand.y).toBeLessThan(at.y + 1.2);
    expect(soldier.hand.distanceTo(at)).toBeLessThan(1.3);
    clerk.pose(at, 0, { ...BASE, anim: 'sit' }, 0);
    const seated = cast.batch.matrices[FIG_RIG.index.pelvis * 16 + 13]!;
    expect(seated).toBeLessThan(standing - 0.25);
    soldier.hide();
    const o = FIG_RIG.count * 16;
    expect(cast.batch.matrices.slice(o, o + FIG_RIG.count * 16).every((x) => x === 0)).toBe(true);
    cast.dispose();
  });
});
