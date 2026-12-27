/**
 * File 8, Casemate Closed (src/gull/game/m8.ts, story/m8.ts): the garrison's archive in the Old Battery. Held here on
 * the real, baked town: the file registered and found, not issued; where it opens; the archivist who cannot be alarmed;
 * the gun that sends him round by the passage and brings him back; the file taken back when he sees it, which is no
 * loss; a loose file filed again; the van, which loses the file only while it is still in the battery; the turn said
 * once the gull is down; and no hazard of the aircraft, the tank's gun or the missiles in the file.
 */
import { describe, expect, it } from 'vitest';
import { BRIEFINGS, OPERATIONS } from '../../src/gull/app/briefings';
import { RULES } from '../../src/gull/game/awards';
import { GUN_POLICY } from '../../src/gull/game/garrisonPlay';
import { GuardState } from '../../src/gull/game/guard';
import { NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import { HELI_POLICY } from '../../src/gull/game/helicopters';
import { ItemState } from '../../src/gull/game/items';
import { JET_POLICY, NO_JETS_WHY } from '../../src/gull/game/jets';
import { ENTRY_S, HEAVE_S, M8, M8_CONDITIONS, M8_WATER, Mission8, PEN_AT, SCRUB_S, SHOVE_S, VAN_S, m8At, m8Place } from '../../src/gull/game/m8';
import { OPERATION_IDS, conditionsFor, createMission } from '../../src/gull/game/operations';
import { PASSAGES, passageUI } from '../../src/gull/game/passages';
import { SAM_POLICY } from '../../src/gull/game/samPractice';
import { M8_STORY, STORY, beat } from '../../src/gull/game/story';
import { manualTide } from '../../src/sim/env/tide';
import { ArchivePilot } from './m8pilot';
import { DT } from './pilot';
import { realTown } from './realtown';

function fresh(seed = 1967): { m: Mission8; p: ArchivePilot; said: string[] } {
  const m = new Mission8(realTown(M8_WATER), seed).init();
  m.start();
  const p = new ArchivePilot(m);
  return { m, p, said: p.said };
}

const IN1 = [2.4, 4.1] as const;
const OUT1 = [2.4, 7.35] as const;
const IN2 = [5.6, 4.1] as const;
const OUT2 = [5.6, 7.35] as const;
const BESIDE = [3.75, 3.95] as const;

describe('File 8: registered, and found', () => {
  it('is an operation after File 7, on Wednesday 14 June 1967 at 15.24, an hour and a half into the ebb', () => {
    expect(OPERATION_IDS.indexOf('m8')).toBe(OPERATION_IDS.indexOf('m7') + 1);
    expect(conditionsFor('m8')).toBe(M8_CONDITIONS);
    expect(M8_CONDITIONS.startTime).toBe('1967-06-14T14:24:00Z');
    const tide = manualTide(Date.parse(M8_CONDITIONS.hwTime), M8_CONDITIONS.hwHeightM, M8_CONDITIONS.lwHeightM);
    const t0 = Date.parse(M8_CONDITIONS.startTime);
    expect(Math.abs(tide.at(t0).height - 2.62 - M8_WATER)).toBeLessThan(0.05);
    expect(createMission('m8', realTown(M8_WATER))).toBeInstanceOf(Mission8);
    expect(STORY.m8).toBe(M8_STORY);
    expect(BRIEFINGS['m8']!.orders.length).toBeGreaterThan(2);
    // Found, not issued: a row of its own, after the campaign's files and the postscript, never the campaign's next.
    const op = OPERATIONS.find((o) => o.id === 'm8')!;
    expect(op.found).toBe(true);
    expect(op.postscript).toBeFalsy();
    // (File 9, a second postscript, was added after it.)
    expect(OPERATIONS.at(-2)).toBe(op);
    expect(RULES.m8).toBeDefined();
  });

  it('opens in the gun’s casemate, the file on his table and him at it, the van at 15.28, the way led by the doorway', () => {
    const { m } = fresh();
    expect(m.hasRooms).toBe(true);
    expect(m8Place(m.gull.pos.e, m.gull.pos.n, m.gull.pos.h)).toBe('casemate-1');
    expect(m.dossier.state).toBe(ItemState.Placed);
    expect(m8Place(m.dossier.pos.e, m.dossier.pos.n, m.dossier.pos.h)).toBe('casemate-2');
    expect(m.archivist.state).toBe(GuardState.Routine);
    expect(m.deadline).toEqual({ label: M8_STORY.toasts!['plate'], clock: '15.28', at: VAN_S });
    expect(m.prompt()).toBe('The archivist is next door. Walk there: hold {forward}.');
    // The marker: the doorway of the gun's casemate first.
    const t = m.currentTarget()!;
    const [u, i] = passageUI(t.e, t.n);
    expect(Math.abs(u - 2.4)).toBeLessThan(0.05);
    expect(Math.abs(i - 4.1)).toBeLessThan(0.05);
    expect(t.h).toBeCloseTo(PASSAGES.floor, 3);
  });

  it('has no aircraft, helicopter, tank’s gun or missile: indoors, none of them could reach the gull', () => {
    expect(JET_POLICY['m8']).toBeUndefined();
    expect(NO_JETS_WHY['m8']).toBe('vault');
    expect(HELI_POLICY['m8']).toBeUndefined();
    expect(GUN_POLICY['m8']).toBeUndefined();
    expect(SAM_POLICY['m8']).toBeUndefined();
  });
});

describe('File 8: the archivist and his gun', () => {
  it('cannot be alarmed: a drop on him, a noise beside him, and he is still at his table, the ladder where it was', () => {
    const { m } = fresh();
    const a = m.archivist;
    a.onPooped('uniform', true);
    a.onPooped('uniform', true);
    a.onPooped('uniform', true);
    m.emitNoise(a.pos, 20, 'shout');
    m.longCall();
    for (let k = 0; k < 5 / DT; k++) m.step(DT, NO_CONTROLS);
    expect(a.state).toBe(GuardState.Routine);
    expect(m.alert.incidents).toBe(0);
  });

  it('the gun sends him round by the passage to square it, away long enough for the file; then he comes back, and again', () => {
    const { m, p } = fresh();
    expect(p.walkWay([BESIDE, M8.gunSpot])).toBe(true);
    // Before he is looked at, the gun is the gun: it sends him.
    expect(m.atGunSpot()).toBe(true);
    expect(m.prompt()).toBe('The archivist is next door. Walk there: hold {forward}.');
    m.interact();
    expect(m.gunUses).toBe(1);
    expect(m.away()).toBe(true);
    expect(m.objectiveState('gun')).toBe('done');
    expect(m.objectiveState('file')).toBe('active');
    p.step();
    expect(m.prompt()).toBe('Wait. Let him by.');
    // Pressed again while he is away: nothing.
    m.interact();
    expect(m.gunUses).toBe(1);
    expect(p.wait(20, () => m.atGun())).toBe(true);
    // (finder, Y-6) The first time, not yet: a few seconds in, he goes back to his table for his pen, and out again.
    expect(m.prompt()).toBe('Wait. Let him by.');
    expect(p.wait(PEN_AT[1] + 1, () => m.onPenTrip())).toBe(true);
    expect(m.prompt()).toBe('Wait. He has gone back for his pen.');
    expect(p.wait(40, () => m.atGun() && m.penFoundAt >= 0)).toBe(true);
    expect(p.said).toContain(beat('m8.pen').lines[1]!.text);
    expect(m.prompt()).toBe('Go. The file is on his table: hold {forward}.');
    const at = m.elapsed;
    expect(p.wait(60, () => !m.away())).toBe(true);
    expect(m.elapsed - at).toBeGreaterThan(SCRUB_S - PEN_AT[1] + ENTRY_S - 1);
    // Back from the gun with the file still on his table: Mother says so, and he walks home by the passage.
    expect(m.prompt()).toBe('Wait. He is coming back.');
    for (let k = 0; k < 30 / DT && !m.atDesk(); k++) {
      p.step();
      // Never through a wall: always in a room or a doorway.
      expect(m8Place(m.archivist.pos.e, m.archivist.pos.n, m.archivist.pos.h + 0.5)).not.toBe('outside');
    }
    expect(m.atDesk()).toBe(true);
    expect(m.missed).toBe(1);
    expect(p.said).toContain(beat('m8.back').lines[0]!.text);
    expect(m.prompt()).toBe('Put the gun out of true: {interact}.');
    m.interact();
    expect(m.gunUses).toBe(2);
  });

  it('the gun is seen to go: out of true at the shove, out while he walks round, square again under his hands', () => {
    const { m, p } = fresh();
    expect(m.gunTurn).toBe(0);
    expect(p.walkWay([BESIDE, M8.gunSpot])).toBe(true);
    expect(m.gunTurn).toBe(0);
    m.interact();
    // Out in the time of a shove, and no further.
    for (let k = 0; k < SHOVE_S / DT + 2; k++) p.step();
    expect(m.gunTurn).toBe(1);
    // It stands out of true all the way of his walk round.
    let least = 1;
    expect(p.wait(20, () => ((least = Math.min(least, m.gunTurn)), m.atGun()))).toBe(true);
    expect(least).toBe(1);
    // He heaves it square, steadily, within his squaring, and it is square before he turns to his book.
    const at = m.elapsed;
    let last = m.gunTurn;
    expect(
      p.wait(SCRUB_S + 30, () => {
        expect(m.gunTurn).toBeLessThanOrEqual(last);
        expect(last - m.gunTurn).toBeLessThan((2 * DT) / HEAVE_S);
        last = m.gunTurn;
        return m.gunTurn === 0;
      }),
    ).toBe(true);
    expect(m.elapsed - at).toBeGreaterThan(HEAVE_S - 1);
    // (finder) With his walk back for his pen between.
    expect(m.elapsed - at).toBeLessThan(SCRUB_S + 30);
    expect(m.atGun()).toBe(true);
    // And it stays square until it is put out again.
    expect(p.wait(60, () => m.atDesk())).toBe(true);
    expect(m.gunTurn).toBe(0);
    m.interact();
    expect(m.gunUses).toBe(2);
    for (let k = 0; k < SHOVE_S / DT + 2; k++) p.step();
    expect(m.gunTurn).toBe(1);
  });

  it('sees the gull with the file under his nose and has it back, with thanks: no loss, no rung, the gun again', () => {
    const { m, p } = fresh();
    expect(p.walkWay([IN1, OUT1, OUT2, IN2, M8.fileSpot])).toBe(true);
    expect(m.prompt()).toBe('Not under his nose. Back to the gun: hold {forward}.');
    m.interact();
    p.step();
    expect(m.caught).toBe(1);
    expect(m.beak).toBeUndefined();
    expect(m.dossier.state).toBe(ItemState.Placed);
    expect(m.objectiveState('unthanked')).toBe('failed');
    expect(m.objectiveState('file')).toBe('active');
    expect(m.alert.incidents).toBe(0);
    expect(m.completed).toBe(false);
    expect(m.earned()).not.toContain('m8.unthanked');
  });

  it('files a loose file again when he is at his table; one put down while he is at the gun waits', () => {
    const { m, p } = fresh();
    m.dossier.drop();
    for (let k = 0; k < 4 / DT && m.dossier.state !== ItemState.Placed; k++) p.step();
    expect(m.dossier.state).toBe(ItemState.Placed);
    p.hold(20, {}, () => p.said.includes(beat('m8.put').lines[0]!.text));
    expect(p.said).toContain(beat('m8.put').lines[0]!.text);
  });
});

describe('File 8: the van and the end', () => {
  it('is lost to the van at 15.28 while the file is still in the battery, and every order with it', () => {
    const { m, p } = fresh();
    m.elapsed = VAN_S - 1;
    p.hold(2);
    expect(m.lostToVan).toBe(true);
    expect(m.outcome).toBe('compromised');
    for (const id of ['gun', 'file', 'out']) expect(m.objectiveState(id)).toBe('failed');
    expect(p.said).toContain(beat('m8.compromised').lines[0]!.text);
  });

  it('is not lost to the van once the file is out of the battery: the van goes without it', () => {
    const { m, p } = fresh();
    // The gull on the battery's top over the south-west lobe with the file (a test's teleport: what is read is where
    // the file is).
    const top = m8At([-3, 1], PASSAGES.top + RADIUS + 0.03);
    m.gull.spawn(top, 0);
    m.dossier.hold();
    m.beak = m.dossier;
    m.elapsed = VAN_S - 1;
    p.hold(2);
    expect(m.vanGone).toBe(true);
    expect(m.lostToVan).toBe(false);
    expect(m.completed).toBe(false);
    expect(m.deadline).toBeUndefined();
  });

  it('ends on the turn: Mother reads the file once the gull is down and the radio quiet, and the file is complete', () => {
    const { m, p } = fresh();
    const top = m8At(M8.stairHead, PASSAGES.top + RADIUS + 0.03);
    m.gull.spawn(top, 0);
    m.dossier.hold();
    m.beak = m.dossier;
    m.completeObjective('scout');
    m.completeObjective('gun');
    m.completeObjective('file');
    m.setObjective('out', 'active');
    // Down on the Dorothy May beside the pot, and in it.
    const pot = m.pot.pos;
    m.gull.spawn({ e: pot.e + 0.6, n: pot.n, h: pot.h - 0.3 + RADIUS }, 0);
    p.hold(1);
    m.interact();
    expect(m.delivered).toBe(true);
    const read = beat('m8.read').lines.map((l) => l.text);
    p.hold(60, {}, () => m.completed);
    for (const t of read) expect(p.said.filter((s) => s === t)).toHaveLength(1);
    expect(m.completed).toBe(true);
    p.hold(5, {}, () => !!p.results);
    expect(p.results?.outcome).toBe('complete');
    expect(m.earned()).toEqual(expect.arrayContaining(['m8.own', 'm8.unthanked', 'm8.early']));
  });
});
