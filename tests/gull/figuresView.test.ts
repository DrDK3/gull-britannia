/**
 * The people as drawn (src/gull/view/figures.ts): a whole cast is one mesh, every look builds, every gesture the game
 * asks for poses without a NaN, and the named characters get their own looks. No renderer is needed.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Cast, FIG_RIG, LOOKS, figureGeometry, lookFor, newFigureState, poseFigure, type FigureLook, type FigurePose } from '../../src/gull/view/figures';
import { PAL } from '../../src/gull/view/palette';
import { RigPose } from '../../src/gull/view/rig';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { OPERATION_IDS, createMission } from '../../src/gull/game/operations';
import { castFor } from '../../src/gull/game/story';
import { realTown } from './realtown';

/** Every `anim` the game sets: guard.ts (GuardAnim), parade.ts, m1.ts, m1watch.ts, m2.ts. */
const ANIMS = ['idle', 'sip', 'outrage', 'scrub', 'shoo', 'look_up', 'look_around', 'point', 'throw', 'salute', 'march', 'read', 'attention', 'stretch', 'sit', 'flail', 'stir', 'glass', 'polish', 'file', 'wind', 'phone', 'pour', 'ponder', 'draught', 'guard', 'fold'];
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
      expect(g.index.length / 3, look.id).toBeLessThan(4500);
    }
  });

  it('poses every gesture the game asks for, standing, walking and running, without a NaN', () => {
    const rig = new RigPose(FIG_RIG);
    const out = new Float32Array(FIG_RIG.count * 16);
    for (const look of [LOOKS.soldier!, LOOKS.marcher!, LOOKS.voronova!, LOOKS.clerk!, LOOKS.baker!, LOOKS.borovsky!, LOOKS.sorokin!, LOOKS.skipper!, LOOKS.photographer!, LOOKS.borovsky_net!, LOOKS.archivist!, LOOKS.castle_signals!]) {
      for (const anim of ANIMS) {
        for (const [moving, running] of [[false, false], [true, false], [true, true]] as const) {
          const st = newFigureState(0.4);
          const p: FigurePose = { ...BASE, anim, moving, running, mug: anim === 'sip', held: anim === 'read' || anim === 'phone' };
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

  // Reviews 6 and 7 (W-7, X-13): "the garrison's men are still one man; Voronova still does not read as a woman".
  it('tells Lt Voronova from the officers beside her: a beret, a skirt of another colour, stockings and shoes', () => {
    const v = lookFor('voronova', 'officer');
    expect(v.hat).toBe('beret');
    expect(v.legs).toBe('skirt');
    expect(v.legColour).not.toBe(v.coatColour);
    expect(v.crown).toBe(v.legColour);
    // Nobody else on File 2's stand shares her cap or wears a skirt.
    for (const id of ['grushkov', 'general', 'staff', 'officer']) {
      expect(LOOKS[id]!.hat, id).toBe('peaked');
      expect(LOOKS[id]!.legs, id).not.toBe('skirt');
    }
    // As built: the skirt's blue from the knee to the tunic's hem, a stocking below the knee, and no boot's shaft.
    const g = figureGeometry(v);
    const c = new THREE.Color();
    const is = (i: number, hex: number) => {
      c.setHex(hex, THREE.SRGBColorSpace);
      return Math.abs(g.color[i]! - c.r) + Math.abs(g.color[i + 1]! - c.g) + Math.abs(g.color[i + 2]! - c.b) < 0.004;
    };
    let blue = 0;
    let stocking = 0;
    let shaft = 0;
    let beret = 0;
    for (let i = 0; i < g.position.length; i += 3) {
      const y = g.position[i + 1]!;
      if (y > 0.49 && y < 0.88 && is(i, v.legColour)) blue++;
      if (y > 0.11 && y < 0.5 && is(i, 0xc9a58c)) stocking++;
      if (y > 0.2 && y < 0.47 && is(i, PAL.boot)) shaft++;
      if (y > 1.72 && is(i, v.crown!)) beret++;
    }
    expect(blue).toBeGreaterThan(20);
    expect(stocking).toBeGreaterThan(10);
    expect(shaft).toBe(0);
    expect(beret).toBeGreaterThan(40);
    // A man's uniform has no such leg: tall boots under breeches, as before.
    const s = figureGeometry(LOOKS.soldier!);
    let boots = 0;
    for (let i = 0; i < s.position.length; i += 3) if (s.position[i + 1]! > 0.2 && s.position[i + 1]! < 0.47 && Math.abs(s.color[i]! - c.setHex(PAL.boot, THREE.SRGBColorSpace).r) < 0.002) boots++;
    expect(boots).toBeGreaterThan(10);
  });

  it('tells the men of the garrison apart: any two differ in two things seen from the chase camera, and in the face', () => {
    const men = ['borovsky', 'corporal', 'kulik', 'osipov', 'sorokin', 'filin', 'lapin', 'soldier', 'soldier2', 'soldier3'].map((id) => LOOKS[id]!);
    /** What tells two men apart from behind and above, at fifteen metres. */
    const apart = (a: FigureLook, b: FigureLook) =>
      [
        Math.abs(a.height - b.height) >= 0.07,
        Math.abs(a.girth - b.girth) >= 0.15,
        a.hair !== b.hair || !!a.cropped !== !!b.cropped,
        (a.armband !== undefined) !== (b.armband !== undefined),
        !!a.roll !== !!b.roll,
        !!a.rolledSleeves !== !!b.rolledSleeves,
        (a.capBack ?? 0) > 0.2 !== (b.capBack ?? 0) > 0.2,
        !!a.rifle !== !!b.rifle,
        (a.right === 'net') !== (b.right === 'net'),
        a.left !== b.left,
        a.coatColour !== b.coatColour,
        !!a.mapCase !== !!b.mapCase,
      ].filter(Boolean).length;
    /** A head, as it is built. */
    const head = (L: FigureLook) => [L.nose ?? 1, L.jaw ?? 1, L.ears ?? 1, !!L.jowl, !!L.stubble, !!L.cheeks, !!L.cropped, L.moustache, L.face ?? 1, L.hair, L.skin].join(' ');
    for (let i = 0; i < men.length; i++) {
      for (let j = i + 1; j < men.length; j++) {
        expect(apart(men[i]!, men[j]!), `${men[i]!.id} and ${men[j]!.id}`).toBeGreaterThanOrEqual(2);
        expect(head(men[i]!), `${men[i]!.id} and ${men[j]!.id}`).not.toBe(head(men[j]!));
      }
    }
    // (castlefolk) And the men at the castle in free flight, who are seen together.
    const castle = ['archivist', 'castle_gunner', 'castle_tea', 'castle_signals', 'castle_sentry', 'castle_lookout', 'castle_patrol0', 'castle_patrol1'].map((id) => LOOKS[id]!);
    for (let i = 0; i < castle.length; i++) {
      for (let j = i + 1; j < castle.length; j++) {
        expect(apart(castle[i]!, castle[j]!), `${castle[i]!.id} and ${castle[j]!.id}`).toBeGreaterThanOrEqual(2);
        expect(head(castle[i]!), `${castle[i]!.id} and ${castle[j]!.id}`).not.toBe(head(castle[j]!));
      }
    }
    // The marks themselves are drawn: the corporal's armband on his left arm, the sergeant's roll across his body.
    const red = new THREE.Color().setHex(LOOKS.corporal!.armband!, THREE.SRGBColorSpace);
    const cg = figureGeometry(LOOKS.corporal!);
    let band = 0;
    for (let i = 0; i < cg.position.length; i += 3) if (cg.position[i]! < -0.15 && cg.position[i + 1]! > 1.28 && cg.position[i + 1]! < 1.38 && Math.abs(cg.color[i]! - red.r) + Math.abs(cg.color[i + 1]! - red.g) + Math.abs(cg.color[i + 2]! - red.b) < 0.004) band++;
    expect(band).toBeGreaterThan(8);
    expect(figureGeometry(LOOKS.sorokin!).index.length - figureGeometry({ ...LOOKS.sorokin!, id: 'sorokin-no-roll', roll: false }).index.length).toBeGreaterThan(300);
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

describe('the cast on the same feet', () => {
  /** A man walks 9 m, stands, turns about and walks back: the worse of his feet's slides while each bears him (mm/s), and how far his soles are off the ground. */
  function beat(look: FigureLook): { slid: number; low: number; high: number } {
    const cast = new Cast([look]);
    const f = cast.figures[0]!;
    const pos = new THREE.Vector3();
    let [e, yaw, phase] = [0, Math.PI / 2, 0];
    const soles = () => [-1, 1].flatMap((s) => [0.159, -0.0945].map((z) => cast.rig.point(s < 0 ? 'footL' : 'footR', s * 0.097, 0, -z, new THREE.Vector3())));
    let was: THREE.Vector3[] | undefined;
    let [slid, frames, low, high] = [0, 0, 1, 0];
    for (let i = 0; i < 60 * 20; i++) {
      const t = i / 60;
      const v = t < 1 ? 0 : t < 8 ? 1.25 : t < 11 ? 0 : t < 18 ? 1.25 : 0;
      if (t > 9.5) yaw = Math.min(Math.PI * 1.5, yaw + 3 / 60);
      e += (v / 60) * Math.sin(yaw);
      phase += (v / 60) * 3.6;
      f.pose(pos.set(e, 0, 0), yaw, { ...BASE, moving: v > 0, phase, time: t }, 1 / 60);
      const now = soles();
      if (was && t > 1) {
        const moved = now.map((p, k) => p.distanceTo(was![k]!));
        slid += Math.min(...moved);
        frames++;
        const least = Math.min(...now.map((p) => p.y));
        low = Math.min(low, least);
        high = Math.max(high, least);
      }
      was = now;
    }
    cast.dispose();
    return { slid: (slid / frames) * 60_000, low, high };
  }
  // (On the two sines they walked on before: 560 mm/s.)
  it('a soldier, an officer and a townsman each keep a foot where it is put, on the ground', () => {
    for (const look of [LOOKS.soldier!, LOOKS.voronova!, LOOKS.skipper!]) {
      const b = beat(look);
      expect(b.slid, look.id).toBeLessThan(30);
      expect(b.low, look.id).toBeGreaterThan(-0.015);
      expect(b.high, look.id).toBeLessThan(0.01);
    }
  });
});
