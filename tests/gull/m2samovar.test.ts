/**
 * File 2's samovar (beat m2.samovar, Design C2.2): a hit in the Marshal's samovar and Lt Voronova fetches fresh tea
 * herself, carrying it off the stand; the lectern is unattended for about ten seconds. Rules on their own, then a
 * bombing run flown with the player's inputs only.
 */
import { describe, expect, it } from 'vitest';
import { fileRecord } from '../../src/gull/game/awards';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { LAP, M2, Mission2, SAMOVAR } from '../../src/gull/game/m2';
import type { MissionEvent, Results } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { line } from '../../src/gull/game/story';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { CovePilot } from './m1pilot';
import { m1World } from './m1world';
import { realTown } from './realtown';

const DT = 1 / 60;
const radio = (ev: MissionEvent[]) => ev.flatMap((e) => (e.type === 'radio' ? [e.text] : []));

function mission(world: World = m1World()): Mission2 {
  const m = new Mission2(world, 11).init();
  m.start();
  return m;
}

/** A drop let go just over the samovar's crown, as if from a low pass (not from the Wing). */
function hitTheSamovar(m: Mission2): void {
  const s = m.samovar.pos;
  m.spawnPoop(v3(s.e, s.n, s.h + SAMOVAR.top + 0.7), v3(0, 0, -2));
}

const onDeck = (m: Mission2) => Math.abs(m.voronova.pos.h - m.deckTop) < 0.05 && Math.abs(m.voronova.pos.e - M2.stand.e) <= M2.stand.w / 2 && Math.abs(m.voronova.pos.n - M2.stand.n) <= M2.stand.l / 2;

describe('the Marshal’s samovar', () => {
  it('stands on the refreshment table, a prop of its own (the table is drawn without it)', () => {
    const m = mission();
    const t = m.props.find((p) => p.kind === 'refreshments')!;
    expect(t.data?.['samovar']).toBe(false);
    const home = m.samovar.pos;
    expect(Math.hypot(home.e - M2.refreshments.e, home.n - M2.refreshments.n)).toBeLessThan(0.6);
    expect(home.h).toBeCloseTo(m.deckTop + SAMOVAR.at.y, 5);
    expect(m.samovarTarget.active!()).toBe(true);
    // Under the canopy (deck + 3): the way in is low, from the side.
    expect(home.h + SAMOVAR.top + SAMOVAR.radius).toBeLessThan(m.deckTop + 3);
  });

  it('a hit sends Voronova for fresh tea herself: she carries it off the stand and back, ten seconds and more away', () => {
    const m = mission();
    const ev: MissionEvent[] = [];
    const step = () => {
      m.step(DT, NO_CONTROLS);
      ev.push(...m.takeEvents());
    };
    for (let i = 0; i < 60; i++) step();
    const level = m.alert.level;
    hitTheSamovar(m);
    for (let i = 0; i < 60; i++) step();
    expect(m.stats.teaHits).toBe(1);
    expect(m.voronova.state).toBe(GuardState.Distracted);
    expect(m.voronova.distractionKind()).toBe('tea');
    expect(radio(ev)).toContain(line('m2.samovar'));
    expect(m.objectiveState('document')).toBe('active');
    // One incident, one rung (a hit in the tea is bad luck).
    expect(m.alert.level - level).toBeLessThanOrEqual(1);
    let carried = 0;
    let offStand = 0;
    let away = 0;
    let lowest = Infinity;
    for (let i = 0; i < 40 * 60 && m.voronova.distractionKind() === 'tea'; i++) {
      step();
      away += DT;
      if (m.samovar.data?.['carried']) {
        carried += DT;
        // In her hands, wherever she is.
        expect(Math.hypot(m.samovar.pos.e - m.voronova.pos.e, m.samovar.pos.n - m.voronova.pos.n)).toBeLessThan(0.5);
        expect(m.samovar.data?.['moving']).toBe(true);
      }
      if (!onDeck(m)) offStand += DT;
      lowest = Math.min(lowest, m.voronova.pos.h);
    }
    expect(m.voronova.distractionKind()).toBe('');
    // Down the steps to the pavement, and back.
    expect(lowest).toBeLessThan(m.deckTop - 1);
    expect(offStand).toBeGreaterThan(8);
    expect(carried).toBeGreaterThan(10);
    expect(away).toBeGreaterThan(14);
    // Set down where it stood.
    expect(m.samovar.data?.['carried']).toBe(false);
    expect(m.samovar.pos.n).toBeCloseTo(M2.refreshments.n - SAMOVAR.at.z, 5);
    expect(m.samovarTarget.active!()).toBe(true);
    // A second hit is no accident: no second errand.
    hitTheSamovar(m);
    for (let i = 0; i < 60; i++) step();
    expect(m.voronova.distractionKind()).not.toBe('tea');
    expect(radio(ev).filter((t) => t === line('m2.samovar'))).toHaveLength(1);
  });

  it('the Order taken while she is off with it: delivered, a Saboteur, and Fresh Tea', () => {
    const m = mission();
    const n = new Narrator(m).attach();
    for (let i = 0; i < 60; i++) m.step(DT, NO_CONTROLS);
    hitTheSamovar(m);
    for (let i = 0; i < 12 * 60 && onDeck(m); i++) m.step(DT, NO_CONTROLS);
    expect(onDeck(m)).toBe(false);
    m.gull.spawn(v3(M2.lectern.e + 0.6, M2.lectern.n, m.deckTop + 1.4), -Math.PI / 2);
    m.gull.setMode(Mode.Air);
    m.interact();
    expect(m.beak).toBe(m.document);
    expect(m.orderTakenDuring).toBe('samovar');
    m.gull.spawn(v3(m.pot.pos.e, m.pot.pos.n + 0.5, m.pot.pos.h + 2), 0);
    m.gull.setMode(Mode.Air);
    m.interact();
    expect(m.document.state).toBe(ItemState.Delivered);
    let r: Results | undefined;
    for (let i = 0; i < (LAP.cap + 5) * 60 && !r; i++) {
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) if (e.type === 'finished') r = e.results;
    }
    expect(r).toBeDefined();
    expect(m.approach().id).toBe('saboteur');
    const rec = fileRecord(m, n.chronicle.facts, r!)!;
    expect(rec.awarded.map((a) => a.id)).toContain('m2.fresh_tea');
    expect(rec.awarded.map((a) => a.id)).not.toContain('m2.glory_to');
  });
});

// ------------------------------------------------------------------ flown

export interface TeaFlight {
  p: CovePilot;
  m: Mission2;
  n: Narrator;
}

/** Fly at a point, slowing as it nears, until `done` (pressWhen's flying, without the press). */
function approach(p: CovePilot, to: () => V3, done: () => boolean, seconds: number): boolean {
  const g = p.g;
  for (let i = 0; i < seconds * 60; i++) {
    if (done()) return true;
    const t = to();
    if (i % 60 === 0) p.note(`  at ${g.pos.e.toFixed(1)} ${g.pos.n.toFixed(1)} h ${g.pos.h.toFixed(1)} mode ${g.mode} air ${g.airSpeed.toFixed(1)}`);
    const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
    const dh = t.h - g.pos.h;
    p.look(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), Math.max(-1.3, Math.min(0.6, Math.atan2(dh, Math.max(flat, 0.5)))));
    if (g.mode !== Mode.Air) p.step({ flap: i % 20 < 10 });
    else {
      // (Braking from 13 m out, not 10: the bird sheds its speed more slowly than the old gull did, and from 10 m it
      // went round the lectern and came in again from the east.)
      const near = flat < 13;
      // (Slowing for a turn on to it, as well: since December 2026 the gull turns as tightly as a herring gull at its
      // speed and no tighter, and at cruise its circle took it wide of the lectern and round again.)
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(t.e - g.pos.e, t.n - g.pos.n) - Math.atan2(g.vel.e, g.vel.n)), Math.cos(Math.atan2(t.e - g.pos.e, t.n - g.pos.n) - Math.atan2(g.vel.e, g.vel.n))));
      const wide = off > 0.9 && g.airSpeed > 7.5;
      p.step({ back: (near && g.airSpeed > 5) || wide, forward: !near && !wide && g.airSpeed < 10, flap: dh > 0.6 && g.airSpeed < 12 });
    }
  }
  return done();
}

/**
 * From St Saviour's roof, out over the river behind the stand (nobody on it looks that way), and a low run in from the
 * east under the canopy's edge, releasing when the drop marker sits on the samovar; away east and round while she
 * carries it off; in along the front to the lectern once she is off the stand; and away to the Dorothy May.
 */
export function teaRun(world: World, seed = 11, wait = 0): TeaFlight {
  const m = new Mission2(world, seed).init();
  const n = new Narrator(m).attach();
  m.start();
  const p = new CovePilot(m as never);
  const g = p.g;
  // handoff: (parade2) the file starts on the station roof now, close to the stand: the pilot may watch a while first.
  if (wait) p.hold(wait);
  p.takeOff();
  const home = m.samovar.pos;
  const aim = v3(home.e, home.n, home.h + SAMOVAR.top);
  const runH = m.deckTop + 2.35;
  let hit = false;
  for (let pass = 0; pass < 5 && !hit; pass++) {
    // Out over the river, well east, then in at the height of the run.
    p.cruiseTo(v3(aim.e + 40, aim.n - 6, runH + 8), 6, 90, 30);
    // (At the entry and down at the height of the run: a gull that crosses the entry still high has not arrived, and
    // comes round to it again.)
    approach(p, () => v3(aim.e + 16, aim.n, runH), () => Math.hypot(g.pos.e - aim.e - 16, g.pos.n - aim.n) < 2 && Math.abs(g.pos.h - runH) < 1.5, 20);
    p.note(`  entry ${g.pos.e.toFixed(1)} ${g.pos.n.toFixed(1)} h+${(g.pos.h - m.deckTop).toFixed(2)} mode ${g.mode}`);
    for (let i = 0; i < 10 * 60 && g.pos.e > aim.e + 1.2 && !hit; i++) {
      // Steer so that the drop marker runs down the line of the samovar, hold the height, keep it slow.
      const mark = m.dropPrediction();
      const off = mark ? aim.n - mark.point.n : aim.n - g.pos.n;
      p.fly(-Math.PI / 2 + Math.max(-0.5, Math.min(0.5, off * 0.4)), Math.max(-0.3, Math.min(0.3, (runH - g.pos.h) * 0.4)));
      const go = !!mark?.onTarget && Math.hypot(mark.point.e - aim.e, mark.point.n - aim.n) < 0.8;
      if (i % 15 === 0) p.note(`  run ${g.pos.e.toFixed(1)} ${g.pos.n.toFixed(1)} h+${(g.pos.h - m.deckTop).toFixed(2)} v ${g.airSpeed.toFixed(1)} mark ${mark ? `${mark.point.e.toFixed(1)} ${mark.point.n.toFixed(1)} ${(mark.point.h - m.deckTop).toFixed(2)} ${mark.onTarget}` : '-'}`);
      p.step({ back: g.airSpeed > 6.5, forward: g.airSpeed < 5, flap: g.pos.h < runH - 0.3 }, go);
      if (go) p.note(`released at ${g.pos.e.toFixed(1)} ${g.pos.n.toFixed(1)} h ${(g.pos.h - m.deckTop).toFixed(1)} over the deck`);
      if (go) break;
    }
    // Away: back east and up, before the canopy's edge.
    p.climbOut(Math.PI / 2, m.deckTop + 10, 6);
    p.hold(2, {}, () => m.stats.teaHits > 0);
    hit = m.stats.teaHits > 0;
    p.note(`pass ${pass}: tea hits ${m.stats.teaHits}; Voronova ${m.voronova.distractionKind() || m.voronova.state}; spotted ${m.stats.spotted}`);
  }
  // Round and in along the front of the stand to the lectern, once she is off the deck with it.
  p.cruiseTo(v3(M2.stand.e - 9, M2.stand.n - 9, m.deckTop + 5), 3, 30, 12);
  p.circle(14, m.deckTop + 5, () => m.voronova.pos.h < m.deckTop - 0.5);
  p.note(`she is off the stand: ${m.voronova.pos.h < m.deckTop - 0.5}`);
  // (Round once more, 4 s, while she gets on with it: the bird is slower to brake in to the lectern and slower to
  // climb away than the old gull, and straight in it had the platform party's eyes on it as it left.)
  p.circle(4, m.deckTop + 5);
  p.note(`she is at ${m.voronova.pos.e.toFixed(0)} ${m.voronova.pos.n.toFixed(0)}`);
  const doc = () => m.document.pos;
  // (landmarks4) 1.3 m off the stand's edge, not 1.0: with Town Jetty's head gone the bird came in over the canopy's
  // edge, stood on it over the Order and was seen as Voronova came back.
  const front = () => v3(M2.stand.e - M2.stand.w / 2 - 1.3, doc().n - 0.6, doc().h + 0.4);
  approach(p, front, () => Math.hypot(g.pos.e - front().e, g.pos.n - front().n) < 1.2, 12);
  const got = p.pressWhen(/Snatch/, v3(doc().e, doc().n, doc().h + 0.2), 10);
  p.note(`snatched: ${got} (${m.beak?.name ?? 'nothing'}); taken during ${m.orderTakenDuring}; spotted ${m.stats.spotted}`);
  // Away low and fast to the west for 3 s, then round to the pot. (The bird climbs at about 2.5 m/s: a climb straight
  // out kept it in the platform party's view for four seconds with the Order in its beak.)
  for (let i = 0; i < 3 * 60; i++) {
    p.look(-Math.PI / 2, 0.15);
    p.step(g.mode === Mode.Air ? { forward: true, flap: true } : { flap: i % 20 < 10 });
  }
  p.note(`away to ${(g.pos.h - m.deckTop).toFixed(1)} m over the deck; spotted ${m.stats.spotted}`);
  const pot = m.pot.pos;
  p.cruiseTo(v3(pot.e, pot.n, pot.h + 3), 16, 90);
  p.note(`delivered: ${p.pressWhen(/Deliver/, pot, 30)}`);
  p.hold(LAP.cap + 5, {}, () => !!p.results); // (W-11) the flight home, then the sheet
  return { p, m, n };
}

describe('the samovar, flown with the player’s inputs only', () => {
  for (const [name, world] of [
    ['the stand-in town', m1World],
    ['the real town', realTown],
  ] as const) {
    it(`on ${name}: a low run in under the canopy, the samovar hit, the Order taken while she is off with it; Fresh Tea`, () => {
      // (parade2) Six seconds on the station roof first: the delivery then meets the sentries as it did from St Saviour’s.
      const { p, m, n } = teaRun(world(), 11, 6);
      const story = p.log.join('\n');
      expect(m.stats.teaHits, story).toBe(1);
      expect(m.orderTakenDuring, story).toBe('samovar');
      expect(m.delivered, story).toBe(true);
      expect(p.results, story).toBeDefined();
      expect(m.stats.spotted, story).toBe(0);
      expect(p.results!.lines.some((l) => l[0].startsWith('Approach: Saboteur')), story).toBe(true);
      const rec = fileRecord(m, n.chronicle.facts, p.results!)!;
      expect(rec.awarded.map((a) => a.id)).toContain('m2.fresh_tea');
    });
  }
});
