import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BANK_FOOT_M, BEAST_NOSE_M, banksBeside, toBank, type Bank } from '../../src/gull/game/banks';
import { createMission } from '../../src/gull/game/operations';
import { PLAY_BOUNDS } from '../../src/gull/game/playArea';
import { BANKS, HERDS } from '../../src/gull/game/wildlifeHerds';
import { HAUNTS, TRAITS } from '../../src/gull/game/wildlifePlan';
import { BEAST_REACH_M, HEDGE_FOOT_M } from '../../src/render/green/placeGreen';
import { realTownData } from '../fabric/realData';
import { realGreen } from './realGreen';
import { realTown } from './realtown';

type P3 = readonly [number, number, number];
interface Plan {
  cattle: P3[];
  sheep: P3[];
  hedges: Bank[];
}

/** The scenery's plan: the page's own (tools/fauna/plan-herds.cjs) when the frozen copy is being written, else the test's. */
function plan(own = false): Plan {
  if (process.env.FAUNA_PLAN && !own) return JSON.parse(readFileSync(process.env.FAUNA_PLAN, 'utf8')) as Plan;
  const green = realGreen();
  const herd = (name: string) => {
    const m = green.group.getObjectByName(name) as THREE.InstancedMesh;
    const x = new THREE.Matrix4();
    return Array.from({ length: m.count }, (_, i): P3 => {
      m.getMatrixAt(i, x);
      const a = x.elements;
      return [a[12]!, -a[14]!, (Math.PI / 2 - Math.atan2(-a[2]!, a[0]!) + Math.PI * 4) % (Math.PI * 2)];
    });
  };
  return { cattle: herd('herd-cattle'), sheep: herd('herd-sheep'), hedges: green.hedges.map((h) => h) };
}

const DIGEST = new URL('./wildlifeHerds.digest.json', import.meta.url);
/** The test's own plan in a few figures: it differs whenever any beast in play, or any bank, does. */
function digest(p: Plan) {
  const sum = (list: readonly (readonly number[])[]) => list.reduce((a, x) => (a * 31 + Math.round(x.reduce((b, y, i) => b + y * (i + 1), 0) * 2)) % 1000003, 7);
  return { cattle: [p.cattle.length, sum(p.cattle)], sheep: [p.sheep.length, sum(p.sheep)], hedges: [p.hedges.length, sum(p.hedges)] };
}

const inPlay = (e: number, n: number) => [PLAY_BOUNDS, ...PLAY_BOUNDS.also].some((b) => e >= b.eMin && e <= b.eMax && n >= b.nMin && n <= b.nMax);
const r2 = (x: number) => Math.round(x * 100) / 100;
const round = (list: readonly P3[]) => list.filter(([e, n]) => inPlay(e, n)).map((p) => p.map(r2) as unknown as P3);
/** The banks a grazing beast of the game could come to: beside each of the herds, and round the paddock. */
function beside(hedges: readonly Bank[], herds: readonly P3[]): Bank[] {
  const near = new Set<Bank>();
  for (const [e, n] of herds) for (const b of banksBeside(hedges, e, n)) near.add(b);
  for (const h of HAUNTS) if (TRAITS[h.species]!.habit === 'graze') for (const b of banksBeside(hedges, h.e, h.n, h.r + 11)) near.add(b);
  return hedges.filter((h) => near.has(h)).map((h) => h.map(r2) as unknown as Bank);
}

if (process.env.FAUNA_PLAN) {
  const p = plan();
  const cattle = round(p.cattle);
  const sheep = round(p.sheep);
  writeFileSync(DIGEST, `${JSON.stringify(digest(plan(true)))}\n`);
  const rows = (list: readonly (readonly number[])[], pad: string) => {
    let s = '';
    for (let i = 0; i < list.length; i += 8) s += `${pad}${list.slice(i, i + 8).map((x) => `[${x.join(', ')}]`).join(', ')},\n`;
    return s;
  };
  const head = readFileSync(new URL('../../src/gull/game/wildlifeHerds.ts', import.meta.url), 'utf8').split('export const HERDS')[0]!;
  mkdirSync(new URL('../../src/gull/game/', import.meta.url), { recursive: true });
  writeFileSync(
    new URL('../../src/gull/game/wildlifeHerds.ts', import.meta.url),
    `${head}export const HERDS: readonly HerdBeast[] = [\n  ...at('south-devon-cattle', [\n${rows(cattle, '    ')}  ]),\n  ...at('sheep', [\n${rows(sheep, '    ')}  ]),\n];\n\n/** The hedgebanks beside them and round the paddock, from the same plan: [e, n] to [e, n], each some 10 m. */\nexport const BANKS: readonly Bank[] = [\n${rows(beside(p.hedges, [...cattle, ...sheep]), '  ')}];\n`,
  );
}

/** A beast's box on the ground: its trunk's width, and as far each way as its nose. */
function bodyInBank(species: string, size: number, e: number, n: number, yaw: number, banks: readonly Bank[]): boolean {
  const [l, wd] = TRAITS[species]!.solid!;
  const s = size / l;
  const nose = BEAST_NOSE_M[species]! * Math.min(1, s);
  for (let z = -l * 0.4 * s; z <= nose; z += 0.1) for (const x of [-wd / 2, 0, wd / 2]) {
    const pe = e + Math.sin(yaw) * z + Math.cos(yaw) * x * s;
    const pn = n + Math.cos(yaw) * z - Math.sin(yaw) * x * s;
    if (banks.some((b) => toBank(b, pe, pn) < BANK_FOOT_M)) return true;
  }
  return false;
}

describe.skipIf(!!process.env.FAUNA_PLAN)('the herds and the hedgebanks (fauna2)', () => {
  it('has one measure of a bank and of a beast in the plan and in the game', () => {
    expect(BANK_FOOT_M).toBe(HEDGE_FOOT_M);
    expect(BEAST_NOSE_M['south-devon-cattle']).toBe(BEAST_REACH_M.cattle);
    expect(BEAST_NOSE_M.sheep).toBe(BEAST_REACH_M.sheep);
  });

  it('sets no beast of the scenery down in a bank, inside the play area or beyond it', () => {
    const p = plan();
    expect(p.cattle.length + p.sheep.length).toBeGreaterThan(250);
    expect(p.hedges.length).toBeGreaterThan(1200);
    for (const [species, list] of [['south-devon-cattle', p.cattle], ['sheep', p.sheep]] as const) {
      const near = list.filter(([e, n, yaw]) => bodyInBank(species, TRAITS[species]!.solid![0] * 1.1, e, n, yaw, p.hedges.filter((b) => toBank(b, e, n) < 6)));
      expect(near).toEqual([]);
    }
  });

  it('is what the scenery’s plan has (else: tools/fauna/plan-herds.cjs, and its head says how it is written)', () => {
    const p = plan();
    expect(digest(p)).toEqual(JSON.parse(readFileSync(DIGEST, 'utf8')));
    // The test's reading of the picture is a level or two off the browser's here and there, which moves a few: seven of 68 sheep when this was written.
    // So this is the coarse check, and the digest of the test's own plan, taken when the copy was, is the fine one.
    for (const [species, list] of [['south-devon-cattle', round(p.cattle)], ['sheep', round(p.sheep)]] as const) {
      const mine = HERDS.filter((h) => h.species === species);
      const has = (a: { e: number; n: number }, b: readonly (readonly [number, number, number])[]) => b.some(([e, n]) => Math.hypot(a.e - e, a.n - n) < 0.05);
      expect(mine.filter((h) => !has(h, list)).length, species).toBeLessThanOrEqual(mine.length * 0.12);
      expect(Math.abs(list.length - mine.length), species).toBeLessThanOrEqual(mine.length * 0.12);
    }
    const want = beside(p.hedges, HERDS.map((h) => [h.e, h.n, h.yaw]));
    const key = (b: Bank) => b.join();
    const mine = new Set(BANKS.map(key));
    const theirs = new Set(want.map(key));
    expect(want.filter((b) => !mine.has(key(b))).length).toBeLessThanOrEqual(want.length * 0.15);
    expect(BANKS.filter((b) => !theirs.has(key(b))).length).toBeLessThanOrEqual(BANKS.length * 0.15);
  });

  it('stands every one of the game’s on the ground and none on a tree’s crown, and nothing of the shore’s up on a wharf', () => {
    const w = realTown();
    const { groundAt } = realTownData();
    expect(HERDS.filter((h) => w.footAt(h.e, h.n) - groundAt(h.e, h.n) > 0.8)).toEqual([]);
    for (const f of ['free', 'm1', 'm5', 'm6']) for (const c of createMission(f, realTown(), 3).wildlife.wild) if (c.haunt.on === 'mud' && c.state !== 'flying') expect(c.pos.h, c.id).toBeLessThan(4);
  });

  it('walks every beast ten minutes and none of its body comes into a bank, with a gull among the sheep', () => {
    // The page's own banks (the frozen copy): the test's reading of the picture has a bank or two more or fewer.
    const hedges = BANKS;
    for (const seed of [1, 2]) {
      const m = createMission('free', realTown(), seed);
      const b = m.wildlife.beasts;
      expect(b.wild.length).toBeGreaterThan(HERDS.length);
      const near = new Map(b.wild.map((x) => [x, hedges.filter((h) => toBank(h, x.home.e, x.home.n) < 20)]));
      const flock = b.wild.filter((x) => x.species === 'sheep' && near.get(x)!.length);
      const walked = new Map(b.wild.map((x) => [x, 0]));
      const hits: string[] = [];
      for (let k = 0; k < 600 * 10; k++) {
        // On its feet beside one sheep after another that has a bank by it, and so none of them is far off.
        const s = flock[Math.floor(k / 80) % flock.length]!;
        const pos = { e: s.pos.e + Math.sin(k / 80) * 1.4, n: s.pos.n + Math.cos(k / 80) * 1.4, h: s.pos.h };
        const was = b.wild.map((x) => ({ ...x.pos }));
        b.step(0.1, { gull: { pos, vel: { e: 0, n: 0, h: 0 }, onFoot: true } } as never);
        b.wild.forEach((x, i) => {
          const d = Math.hypot(x.pos.e - was[i]!.e, x.pos.n - was[i]!.n);
          if (!d && k) return;
          walked.set(x, walked.get(x)! + d);
          if (bodyInBank(x.species, x.size, x.pos.e, x.pos.n, x.yaw, near.get(x)!)) hits.push(`${x.id} ${k}`);
        });
      }
      expect(hits).toEqual([]);
      expect([...walked.values()].filter((d) => d < 1).length).toBeLessThan(b.wild.length * 0.1);
    }
  }, 240000);
});
