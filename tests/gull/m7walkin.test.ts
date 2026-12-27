/**
 * File 7's first act, the walk-in (src/gull/game/m7.ts, decode.ts), on the real, baked town: Mr Tozer's chips at the
 * lead's feet, the gull on the punt under the cruiser's bows where nothing bears, the chips handed over, his signal's
 * sheet wanted once and again on request, the orders once it is read; chips lost to the sea come back, chips are not
 * lunch; a lead who leaves him tapping can still stop the tea. Then the whole of it flown with the player's inputs.
 */
import { describe, expect, it } from 'vitest';
import { CRUISER, GALLEY_VENT, HALF_LENGTH, inCruiser } from '../../src/gull/game/cruiser';
import { Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import { ITEM_KINDS, Item, ItemState, type ItemKind } from '../../src/gull/game/items';
import { CHASE, CHIPS_BACK_S, ENDING, M7_WATER, Mission7, PUNT } from '../../src/gull/game/m7';
import type { MissionEvent, Results } from '../../src/gull/game/mission';
import { M7_STORY } from '../../src/gull/game/story';
import { M7_DECODE } from '../../src/gull/game/story/m7decode';
import { v3, type V3 } from '../../src/gull/game/world';
import { climbAndDrop, fresh, readSignal, runFromPunt, toTheEnd, walkIn, type Run } from './m7pilot';
import { realTown } from './realtown';

const DT = 1 / 60;

interface Play {
  m: Mission7;
  said: string[];
  toasts: string[];
  results?: Results;
}

function play(seed = 7): Play {
  const m = new Mission7(realTown(M7_WATER), seed).init();
  m.start();
  m.gull.controlsEnabled = true;
  return { m, said: [], toasts: [] };
}

function take(x: Play): void {
  for (const e of x.m.takeEvents() as MissionEvent[]) {
    if (e.type === 'radio') x.said.push(e.text);
    if (e.type === 'toast') x.toasts.push(e.text);
    if (e.type === 'finished') x.results = e.results;
  }
}

function run(x: Play, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    x.m.step(DT, { ...NO_CONTROLS, ...c });
    take(x);
    if (until?.()) return true;
    if (x.m.finished) break;
  }
  return until ? until() : true;
}

function standing(x: Play, at: V3, yaw = 0): void {
  x.m.gull.spawn(v3(at.e, at.n, at.h + RADIUS + 0.02), yaw);
}

const line = (id: string, n = 0) => M7_STORY.radio.find((b) => b.id === id)!.lines[n]!.text;
const toast = (k: string) => M7_STORY.toasts![k]!;
const punt = (m: Mission7) => m.perches.find((p) => p.id === 'punt')!;

/** The opening lines heard (the radio holds a new line back while more than twelve seconds of reading wait). */
const OPENING_S = 30;

/** The chips in the beak and the lead on the punt, as a player who has flown them out. */
function onThePunt(x: Play): void {
  run(x, OPENING_S);
  x.m.interact();
  expect(x.m.beak).toBe(x.m.chips);
  standing(x, punt(x.m).pos, CRUISER.heading + Math.PI);
  run(x, 0.5);
  expect(x.m.atPunt()).toBe(true);
}

/** His signal read with no help. */
function read(m: Mission7): void {
  const d = m.takeDecode()!;
  d.turnTo(d.key);
  d.set();
  while (!d.solved) {
    const v = d.view();
    d.choose(v.word!.options.findIndex((o) => o.text === M7_DECODE.words[v.index]!.en));
  }
  m.decodeClosed();
}

describe('File 7: the walk-in', () => {
  it('opens with his chips at the lead’s feet and one order that can be acted on: take them to the gull under her bows', () => {
    const x = play();
    const m = x.m;
    expect(m.met).toBe(false);
    expect(m.read).toBe(false);
    expect(m.objectiveState('chips')).toBe('active');
    for (const id of ['bows', 'side', 'vent']) expect(m.objectiveState(id), id).not.toBe('active');
    expect(m.chips.state).toBe(ItemState.Placed);
    expect(Math.hypot(m.chips.pos.e - m.gull.pos.e, m.chips.pos.n - m.gull.pos.n)).toBeLessThan(1.5);
    run(x, 30);
    for (const [id, n] of [['m7.start', 0], ['m7.start', 1], ['m7.gull', 0], ['m7.gull', 1]] as const) expect(x.said, `${id} ${n}`).toContain(line(id, n));
    // The rule of the guns is his to give: Mother does not have it yet.
    expect(x.said).not.toContain(line('m7.rule'));
    expect(m.takeDecode()).toBeUndefined();
    m.interact();
    expect(m.beak).toBe(m.chips);
  });

  it('the punt lies seven metres off her stem, low and dead ahead, where nothing bears: ten seconds on it and no gun lays', () => {
    const x = play();
    const m = x.m;
    const q = inCruiser(m.puntDrop.pos.e, m.puntDrop.pos.n);
    expect(q.z).toBeLessThan(-HALF_LENGTH - 4);
    expect(q.z).toBeGreaterThan(-HALF_LENGTH - 12);
    const wl = m.world.waterLevel;
    for (const y of [1, 3, 6]) expect(m.sightOf(m.at(PUNT.x, PUNT.z, y)), `${y} m over it`).toBe('ahead');
    expect(m.sightOf(m.at(PUNT.x, PUNT.z, 9))).toBe('seen');
    // It is something to stand on, and he stands on it.
    standing(x, punt(m).pos);
    run(x, 10);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.gull.pos.h - RADIUS).toBeCloseTo(wl + PUNT.top, 1);
    expect(m.tally.bursts).toBe(0);
    expect(m.sight).not.toBe('seen');
    const c = inCruiser(m.baklanov.pos.e, m.baklanov.pos.n);
    expect(Math.abs(c.x - PUNT.x)).toBeLessThan(PUNT.halfW);
    expect(Math.abs(c.z - PUNT.z)).toBeLessThan(PUNT.halfL);
    expect(m.baklanov.pos.h - wl).toBeGreaterThan(PUNT.top);
    expect(m.baklanov.pos.h - wl).toBeLessThan(PUNT.top + 0.5);
    expect(m.allies).toContain(m.baklanov);
  });

  it('handed over on the punt, the sheet is wanted once; put away unread he is still tapping, and the same press has it up again', () => {
    const x = play();
    const m = x.m;
    onThePunt(x);
    m.interact();
    run(x, 0.2);
    expect(m.met).toBe(true);
    expect(m.beak).toBeUndefined();
    expect(m.objectiveState('chips')).toBe('done');
    expect(m.objectiveState('code')).toBe('active');
    expect(x.toasts).toContain(toast('met'));
    const d = m.takeDecode();
    expect(d).toBe(m.decoder);
    expect(m.takeDecode()).toBeUndefined();
    // Put away with the wheel not set.
    m.decodeClosed();
    expect(m.read).toBe(false);
    run(x, 6);
    expect(x.said).toContain(line('m7.unread'));
    expect(m.prompt()).toMatch(/\{interact\}/);
    m.interact();
    expect(m.takeDecode()).toBe(m.decoder);
    // The sheet kept its place.
    d!.turnTo(d!.key);
    d!.set();
    m.decodeClosed();
    expect(m.read).toBe(false);
    m.interact();
    expect(m.takeDecode()!.stage).toBe('mime');
  });

  it('read, the way in is the orders: her port side, under the booms, the ladder; and the reading is paid for', () => {
    const x = play();
    const m = x.m;
    onThePunt(x);
    m.interact();
    run(x, 0.2);
    read(m);
    expect(m.read).toBe(true);
    expect(m.objectiveState('code')).toBe('done');
    expect(m.objectiveState('bows')).toBe('done');
    expect(m.objectiveState('side')).toBe('active');
    run(x, 14);
    expect(x.said).toContain(line('m7.read'));
    expect(x.said).toContain(line('m7.read', 1));
    expect(m.prompt()).toMatch(/\{flap\}/);
    // Read already, the press on the punt is an ordinary press again.
    m.interact();
    expect(m.takeDecode()).toBeUndefined();
    expect(m.decoder.helped).toBe(0);
  });

  it('chips knocked into the sea are not the end of it: Mr Tozer puts more on the wheelhouse', () => {
    const x = play();
    const m = x.m;
    const home = { ...m.chips.pos };
    m.interact();
    expect(m.beak).toBe(m.chips);
    m.knockGull(m.gull.pos, v3(1, 0, 0.2), 4, false);
    expect(m.beak).toBeUndefined();
    expect(m.chips.state).toBe(ItemState.Loose);
    expect(run(x, CHIPS_BACK_S + 3, {}, () => m.chips.state === ItemState.Placed)).toBe(true);
    expect(Math.hypot(m.chips.pos.e - home.e, m.chips.pos.n - home.n)).toBeLessThan(0.01);
    expect(x.toasts).toContain(toast('more'));
  });

  it('his chips are not lunch', () => {
    const x = play();
    const m = x.m;
    run(x, OPENING_S);
    m.interact();
    m.eat();
    run(x, 12);
    expect(m.beak).toBe(m.chips);
    expect(x.said).toContain(line('m7.eat'));
  });

  it('a lead who leaves him tapping can still stop the tea: those orders are not done, and he comes over all the same', () => {
    const x = play(5);
    const m = x.m;
    const g = m.gull;
    const at = m.at(GALLEY_VENT.x - 26, GALLEY_VENT.z, GALLEY_VENT.top + 2.6);
    const yaw = CRUISER.heading + Math.PI / 2;
    g.spawn(at, yaw, 0);
    g.setMode(Mode.Air);
    g.flyDir = v3(Math.sin(yaw), Math.cos(yaw), 0);
    g.airSpeed = 12;
    g.vel = v3(12 * Math.sin(yaw), 12 * Math.cos(yaw), 0);
    g.launched = true;
    let letGo = false;
    for (let i = 0; i < 4 * 60 && !m.hit; i++) {
      const on: boolean = !letGo && !!m.dropPrediction()?.onTarget;
      m.step(DT, { ...NO_CONTROLS }, on);
      letGo ||= on;
      take(x);
    }
    expect(run(x, 3, {}, () => m.hit)).toBe(true);
    expect(m.objectiveState('vent')).toBe('done');
    expect(m.objectiveState('chips')).toBe('failed');
    expect(m.objectiveState('code')).toBe('failed');
    // (homeward, D94) Never fed, Baklanov is not at the ladder: her gulls give up by themselves (at her range, or
    // for lunch), and he comes over to the Dorothy May after them.
    expect(run(x, CHASE.delay + CHASE.max + 2, {}, () => m.chase === 'over')).toBe(true);
    expect(m.seenOff).toBe(false);
    expect(m.gaveUp).toBe(true);
    run(x, ENDING.cap + 2, {}, () => m.finished);
    expect(x.said).toContain(M7_STORY.radio.find((b) => b.id === 'm7.giveUp')!.lines[0]!.text);
    expect(x.results?.outcome).toBe('complete');
    expect(x.results?.lines.find((l) => l[0] === 'A signal from a gull, read')?.[1] ?? 0).toBe(0);
    expect(m.earned()).not.toContain('m7.walkin');
    expect(m.debriefText()).toBe(`${M7_STORY.debrief.standard} ${M7_STORY.debrief.alt![2]!.text}`);
    // He has left the punt for the Dorothy May.
    expect(Math.hypot(m.baklanov.pos.e - m.puntDrop.pos.e, m.baklanov.pos.n - m.puntDrop.pos.n)).toBeGreaterThan(5);
    // The sheet is never wanted afterwards.
    expect(m.takeDecode()).toBeUndefined();
  });
});

function must(r: Run, ok: boolean, what: string): void {
  if (!ok) console.log(r.p.log.join('\n'));
  expect(ok, what).toBe(true);
}

describe('File 7, the walk-in flown', () => {
  it.each([1967, 2, 3])('seed %i: the chips taken out low and dead ahead, the signal read, the run made from the punt', (seed) => {
    const r = fresh(seed, true);
    const { m, p } = r;
    must(r, walkIn(r), 'the chips to the punt');
    // He came in where nothing bears: not a burst on the way.
    expect(m.tally.bursts, p.log.join('\n')).toBe(0);
    expect(m.objectiveState('chips')).toBe('done');
    must(r, readSignal(r), 'the signal read');
    expect(m.objectiveState('side')).toBe('active');
    must(r, runFromPunt(r), 'the run from the punt');
    expect([...p.inLane], p.log.join('\n')).toEqual(['under']);
    expect(p.laneKnocks).toBe(0);
    must(r, climbAndDrop(r), 'the drop');
    must(r, p.hold(3, {}, () => m.hit), 'the hit');
    expect(m.hitPass).toBe(1);
    must(r, toTheEnd(r), 'the end');
    const res = p.results!;
    expect(res.outcome).toBe('complete');
    expect(['A+', 'A']).toContain(res.grade);
    expect(res.lines.find((l) => l[0] === 'A signal from a gull, read')?.[1]).toBe(100);
    expect(m.earned()).toEqual(expect.arrayContaining(['m7.tea', 'm7.first', 'm7.walkin', 'm7.ownwork']));
    expect(m.debriefText()).toBe(`${M7_STORY.debrief.standard} ${M7_STORY.debrief.alt![1]!.text}`);
    for (const [id, n] of [['m7.gull', 0], ['m7.read', 0], ['m7.read', 1], ['m7.ladder', 0]] as const) expect(p.said, `${id} ${n}`).toContain(line(id, n));
    // (seventh, X-12) The chips were taken at once: "at your feet" is never said after that.
    expect(p.said).not.toContain(line('m7.gull', 1));
    expect(p.said).not.toContain(line('m7.rule'));
    expect(p.said).not.toContain(line('m7.compromised'));
  }, 120_000);
});

// (seventh, X-12) The review heard "The chips in newspaper goes to the gull on the punt". The verb agrees with the
// thing, for every file's own: each file's thing named in the generic delivery prompt.
describe('the delivery prompt agrees with its thing (X-12)', () => {
  it('File 7: the chips go to the gull on the punt', () => {
    const x = play();
    const m = x.m;
    m.interact();
    m.step(DT, NO_CONTROLS, false);
    expect(m.beak).toBe(m.chips);
    expect(m.prompt()).toBe('Hold {flap} to take off. The chips in newspaper go to the gull on the punt.');
  });

  it('every file’s own thing: "go" for the plural one, "goes" for the rest', () => {
    const verbs = Object.fromEntries(
      (Object.entries(ITEM_KINDS) as [ItemKind, (typeof ITEM_KINDS)[ItemKind]][])
        .filter(([, k]) => k.mission)
        .map(([kind]) => [kind, new Item('x', kind, v3(0, 0, 0)).plural ? 'go' : 'goes']),
    );
    expect(verbs).toEqual({ dispatch: 'goes', document: 'goes', tin: 'goes', annex: 'goes', wheel: 'goes', film: 'goes', warrant: 'goes', chips: 'go', dossier: 'goes', carbon: 'goes', binoculars: 'go', minute: 'goes', mug: 'goes' }); // handoff: (sitting2) File 2's glasses; (archive) File 8's file; (sitting) File 1's carbon; (orders) the day's folded paper; (periscope) File 9's mug
  });
});

