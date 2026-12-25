/**
 * O-105 (the owner, 25 December): "Please ensure the player can see food (e.g. chips) when it is thrown on the
 * ground". Food a townsperson tosses is marked by the game, and the view draws it to be seen: scattered (a few chips,
 * a crust and its crumbs, biscuits by twos), no smaller to the eye for being further off, with a glint until the gull
 * stands over it. In the bill it is the one thing it always was.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ItemState } from '../../src/gull/game/items';
import { Mission1 } from '../../src/gull/game/m1';
import type { Thrown } from '../../src/gull/game/mission';
import { SEEN, buildItem, holdItem, seenScale } from '../../src/gull/view/items';
import { MissionView } from '../../src/gull/view/missionView';
import { PropShop } from '../../src/gull/view/props';
import { m1World } from './m1world';

const across = (o: THREE.Object3D): number => {
  const b = new THREE.Box3().setFromObject(o);
  return Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z);
};
const showing = (o: THREE.Object3D): THREE.Object3D[] => o.children.filter((c) => c.visible);

describe('O-105: food a townsperson tosses can be seen', () => {
  it('lies scattered, each thing its real size, and is one thing in the bill', () => {
    const shop = new PropShop([]);
    for (const kind of ['chip', 'crust', 'biscuit'] as const) {
      const one = buildItem(kind, shop);
      const tossed = buildItem(kind, shop, true);
      expect(one.children.length, kind).toBe(1);
      expect(tossed.children.length, kind).toBe(2);
      // Lying: the scatter alone shows, well wider than the one thing and still a beakful, on the ground and not in it.
      expect(showing(tossed).map((c) => c.name), kind).toEqual([kind]);
      const lying = showing(tossed)[0]!;
      expect(across(lying), kind).toBeGreaterThan(across(one) * 1.6);
      expect(across(lying), kind).toBeGreaterThan(0.2);
      expect(across(lying), kind).toBeLessThan(0.42);
      const box = new THREE.Box3().setFromObject(lying);
      expect(box.min.y, kind).toBeGreaterThan(-0.004);
      expect(box.max.y, kind).toBeLessThan(0.07);
      // In the bill: the one thing, the size it always was.
      holdItem(tossed, true);
      expect(showing(tossed).map((c) => c.name), kind).toEqual(['held']);
      expect(across(showing(tossed)[0]!), kind).toBeCloseTo(across(one), 5);
      holdItem(tossed, false);
      expect(showing(tossed).map((c) => c.name), kind).toEqual([kind]);
    }
    // What was never tossed is drawn as it was (File 1's chip on its plate), asked for either way.
    expect(buildItem('pasty', shop, true).children.length).toBe(1);
  });

  it('is no smaller to the eye for being further off, up to three times life', () => {
    expect(seenScale(0.5)).toBe(1);
    expect(seenScale(SEEN.near)).toBe(1);
    for (let d = SEEN.near; d <= SEEN.near * SEEN.most; d += 0.5) expect(seenScale(d) / d).toBeCloseTo(1 / SEEN.near, 9);
    expect(seenScale(40)).toBe(SEEN.most);
    for (let d = 0; d < 60; d += 0.25) expect(seenScale(d + 0.25)).toBeGreaterThanOrEqual(seenScale(d));
  });

  it('is marked by the game where it lands, drawn at once, and glints until the gull stands over it', () => {
    const m = new Mission1(m1World(), 7).init();
    const water = m.world.waterLevel;
    const toScene = (e: number, n: number, h: number, out = new THREE.Vector3()) => out.set(e, h - water, -n);
    const view = new MissionView(m, toScene);
    const camera = new THREE.PerspectiveCamera();
    const g = m.gull.pos;
    const eye = (e: number, n: number, h: number) => camera.position.copy(toScene(e, n, h));
    eye(g.e, g.n - 4, g.h + 1.5);
    view.sync(1 / 60, camera);
    const before = m.items.length;
    // A chip lands 8 m north of the gull, as the mission's own step hands it over (Mission.stepThrown).
    const at = { e: g.e, n: g.n + 8, h: m.world.footAt(g.e, g.n + 8) };
    const t: Thrown = { pos: { ...at }, vel: { e: 0, n: 0, h: -3 }, life: 3, spin: 0, landed: true, what: 'chip', food: true, aimed: false };
    expect(m.people.landed(t, at)).toBe(true);
    expect(m.items.length).toBe(before + 1);
    const chip = m.items[m.items.length - 1]!;
    expect(chip.kind).toBe('chip');
    expect(chip.tossed).toBe(true);
    expect(chip.state).toBe(ItemState.Placed);
    // A rolled newspaper that lands is not food, and nothing lies there.
    expect(m.people.landed({ ...t, what: 'paper', food: false }, at)).toBe(false);
    expect(m.items.length).toBe(before + 1);

    view.sync(1 / 60, camera);
    const where = toScene(at.e, at.n, at.h);
    const drawn = view.group.children.filter((o) => o.name === 'item:chip' && Math.hypot(o.position.x - where.x, o.position.z - where.z) < 0.05);
    expect(drawn.length).toBe(1);
    const obj = drawn[0]!;
    expect(obj.visible).toBe(true);
    expect(showing(obj).map((c) => c.name)).toEqual(['chip']);
    // 12.1 m from the eye: larger than life by the rule, and so more than 0.6 m across to an eye that far off.
    const far = camera.position.distanceTo(obj.position);
    expect(far).toBeGreaterThan(11);
    expect(obj.scale.x).toBeCloseTo(seenScale(far), 6);
    expect(obj.scale.x).toBeGreaterThan(2.9);
    const glints = () => view.group.children.filter((o) => o instanceof THREE.Mesh && o.geometry instanceof THREE.OctahedronGeometry && Math.hypot(o.position.x - where.x, o.position.z - where.z) < 0.05);
    expect(glints().length).toBe(1);
    expect(glints()[0]!.visible).toBe(true);
    expect(glints()[0]!.position.y).toBeGreaterThan(obj.position.y + 0.15);
    // Its glint holds its size to the eye further than the food does, and a soft shade lies under it, as large as it.
    expect(glints()[0]!.scale.x).toBeCloseTo(seenScale(far, SEEN.glint), 6);
    expect(glints()[0]!.scale.x).toBeGreaterThanOrEqual(obj.scale.x);
    const shade = view.group.children.find((o) => o.name === 'shade:chip')!;
    expect(shade.visible).toBe(true);
    expect(shade.scale.x).toBe(obj.scale.x);
    expect(shade.position.y).toBeGreaterThan(obj.position.y);
    expect(shade.position.y).toBeLessThan(obj.position.y + 0.02);

    // The gull stands over it: its own size, and the glint is out.
    m.gull.spawn({ e: at.e, n: at.n - 0.6, h: at.h }, 0, 0);
    eye(at.e, at.n - 3, at.h + 1.2);
    view.sync(1 / 60, camera);
    expect(obj.scale.x).toBe(1);
    expect(glints()[0]!.visible).toBe(false);

    // Taken: the one chip, at the bill's size; eaten: gone, and its glint with it.
    chip.state = ItemState.Held;
    view.sync(1 / 60, camera, 1, { pos: toScene(at.e, at.n, at.h + 0.3), yaw: 0 });
    expect(showing(obj).map((c) => c.name)).toEqual(['held']);
    expect(obj.scale.x).toBeCloseTo(chip.heldScale, 6);
    expect(shade.visible).toBe(false);
    chip.state = ItemState.Consumed;
    view.sync(1 / 60, camera);
    expect(obj.visible).toBe(false);
    expect(glints()[0]!.visible).toBe(false);
    expect(shade.visible).toBe(false);
  });
});
