/**
 * (secondlook) What the first hour's play-through left (reports/agents/shakedown.md, rows 18 to 28), each fault first
 * seen here and then mended, by a player's inputs on the real town. reports/agents/secondlook.md has the figures.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { COVE, COVE_LINES, COVE_MORE, noCove, type CoveRecord } from '../../src/gull/game/cove';
import { Coach } from '../../src/gull/game/coach';
import { FreeFlight } from '../../src/gull/game/free';
import { MessageBus } from '../../src/gull/app/messages';
import type { MissionEvent } from '../../src/gull/game/mission';
import { M1, type Mission1 } from '../../src/gull/game/m1';
import { M1_STORY } from '../../src/gull/game/story/m1';
import type { Mission5 } from '../../src/gull/game/m5';
import { createMission } from '../../src/gull/game/operations';
import { Mode } from '../../src/gull/game/gull';
import { dist, v3, wrapAngle, type V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { layFile, REVIEW_SEEDS, Stranger } from './stranger';
import { realTown } from './realtown';

const world = realTown();
beforeEach(() => void world.solids.splice(0, world.solids.length));

function visit(r: CoveRecord = noCove()): { m: FreeFlight; p: Pilot; said: MissionEvent[] } {
  const m = createMission('free', world, 1, 'calm') as FreeFlight;
  m.cove!.load(r);
  m.start();
  const said: MissionEvent[] = [];
  const p = new Pilot(m);
  const step = p.step.bind(p);
  p.step = (c, poop) => {
    step(c, poop);
    said.push(...m.events.splice(0));
    m.radioCleared();
  };
  return { m, p, said };
}
/** From the air at `from`, looking at `at` with {land} held until the gull is down. */
function downAt(m: FreeFlight, p: Pilot, from: V3, at: V3): V3 {
  m.gull.spawn(from, Math.atan2(at.e - from.e, at.n - from.n), Math.atan2(at.h - from.h, Math.hypot(at.e - from.e, at.n - from.n)));
  m.gull.setMode(Mode.Air);
  m.gull.launched = true;
  m.gull.airSpeed = 11;
  for (let k = 0; k < 20 * 60 && (m.gull.isAirborne() || k < 5); k++) {
    p.lookAt(at);
    p.step({ land: true });
  }
  return m.gull.pos;
}

describe('the cove is easier to find things in (row 19)', () => {
  it('{land} held at the fort’s yard comes down in the yard, and at the parapet on the parapet', () => {
    const wall = visit().m.perches.find((x) => x.id === 'fort' || /parapet/i.test(x.name))!.pos;
    const yard = [v3(-287, -14, 3.7), v3(-289, -17, 3.7), v3(-286.5, -17.5, 3.7)];
    let flown = 0;
    for (const from of [v3(-271, -27, 12.8), v3(-268, -12, 14), v3(-272, 0, 13)]) {
      for (const at of yard) {
        // (A look right through the perch itself is a look at the perch.)
        const [de, dn, dh] = [at.e - from.e, at.n - from.n, at.h - from.h];
        const [pe, pn, ph] = [wall.e - from.e, wall.n - from.n, wall.h + 0.4 - from.h];
        const k = (pe * de + pn * dn + ph * dh) / (de * de + dn * dn + dh * dh);
        if (Math.hypot(pe - de * k, pn - dn * k, ph - dh * k) < 1.3) continue;
        flown++;
        const { m, p } = visit();
        const g = downAt(m, p, from, at);
        expect(g.h, `yard ${JSON.stringify(at)} from ${JSON.stringify(from)}`).toBeLessThan(5);
        expect(Math.hypot(g.e + 288, g.n + 16)).toBeLessThan(8);
      }
      const { m, p } = visit();
      const g = downAt(m, p, from, v3(wall.e, wall.n, wall.h + 0.6));
      expect(Math.hypot(g.e - wall.e, g.n - wall.n), `the wall from ${JSON.stringify(from)}`).toBeLessThan(1.6);
    }
    expect(flown).toBeGreaterThanOrEqual(6);
  });

  it('a press at the ticket under his hand is told of the hand, and not that nothing is there', () => {
    const { m, p, said } = visit();
    const t = m.cove!.ticket;
    m.gull.spawn(v3(t.pos.e + 0.75, t.pos.n - 0.55, world.footAt(t.pos.e + 0.75, t.pos.n - 0.55) + 0.05), 0, 0);
    m.gull.setMode(Mode.Ground);
    expect(p.hold(20, {}, () => t.locked)).toBe(true);
    m.interact();
    p.hold(0.8);
    expect(said.flatMap((e) => (e.type === 'toast' ? [e.text] : []))).toEqual([expect.stringMatching(/hand/)]);
    expect(m.beak).toBeUndefined();
  });

  it('one of the two at the board points up at the old nest, again and again, whoever is near', () => {
    for (const gull of [v3(-294, 34, 4), v3(-300.6, 31.6, 4), v3(-280, 60, 14)]) {
      const { m, p } = visit();
      m.gull.spawn(gull, 0, 0);
      const nest = m.cove!.piece.pos;
      const at = m.cove!.private.npc;
      let s = 0;
      let times = 0;
      let was = false;
      for (let k = 0; k < 60 * 60; k++) {
        m.cove!.step(1 / 60);
        const now = at.anim === 'roofward';
        if (now) {
          s += 1 / 60;
          if (!was) times++;
        }
        was = now;
        if (now && s > 1.2 && times === 1) expect(Math.abs(wrapAngle(Math.atan2(nest.e - at.pos.e, nest.n - at.pos.n) - at.yaw))).toBeLessThan(0.6);
      }
      expect(times, JSON.stringify(gull)).toBeGreaterThanOrEqual(2);
      expect(s).toBeGreaterThan(4);
      void p;
    }
    // The set whole, there is nothing to point at.
    const { m } = visit({ piece: true, ticket: false, boats: false });
    for (let k = 0; k < 60 * 60; k++) {
      m.cove!.step(1 / 60);
      expect(m.cove!.private.npc.anim).not.toBe('roofward');
    }
  });

  it('after the first find, and only the first, Mother says that there is more, and not where', () => {
    for (const [r, more] of [[noCove(), 1], [{ piece: true, ticket: false, boats: false }, 0]] as const) {
      const { m, p, said } = visit({ ...r });
      m.gull.spawn(v3(COVE.yard[0] - 2.4, COVE.yard[1] + 1.4, 3.9), 0, 0);
      m.gull.setMode(Mode.Ground);
      expect(p.hold(60, {}, () => m.cove!.record().boats)).toBe(true);
      p.hold(40);
      const radio = said.flatMap((e) => (e.type === 'radio' ? [e.text] : []));
      expect(radio.filter((x) => x === COVE_LINES.boats)).toHaveLength(1);
      expect(radio.filter((x) => x === COVE_MORE)).toHaveLength(more);
    }
    expect(COVE_MORE).not.toMatch(/nest|roof|ticket|boat|dinghy|fort|yard|two|three|\d/i);
  });
});

/** The roofs and walls round the cove 28 to 33 m from the courier's table that the table can be seen from, one a bearing. */
function roofsRound(m: Mission1): V3[] {
  const d = m.dispatch.pos;
  const out: V3[] = [];
  for (let a = 0; a < 360; a += 6) {
    for (const r of [29, 30.5, 32]) {
      const e = d.e + r * Math.sin((a * Math.PI) / 180);
      const n = d.n + r * Math.cos((a * Math.PI) / 180);
      const h = m.world.footAt(e, n);
      if (h < 7 || h > 20 || !Number.isFinite(h)) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([x, y]) => Math.abs(m.world.footAt(e + x! * 0.5, n + y! * 0.5) - h) < 0.6);
      if (!near || !m.world.lineOfSight(v3(e, n, h + 0.9), v3(d.e, d.n, d.h + 0.35))) continue;
      out.push(v3(e, n, h));
      break;
    }
  }
  return out;
}

describe('File 1: the table can be had from a roof (row 18)', () => {
  it('whoever does what "go" names, from 28 to 33 m off, is down at the table before the sentry looks back', () => {
    const go = [M1_STORY.toasts!.planGo!, M1_STORY.toasts!.planGoAir!];
    let landed = 0;
    let had = 0;
    const log: string[] = [];
    for (const [i, seed] of REVIEW_SEEDS.entries()) {
      const m = layFile('m1', { seed }).m as Mission1;
      m.start();
      m.skipTutorial();
      m.lessonsSkipped = true;
      m.sentry.tagged = true;
      m.completeObjective('scout');
      const roofs = roofsRound(m);
      const at = roofs[i % roofs.length]!;
      const p = new Pilot(m);
      const coach = new Coach(m);
      const said = () => (coach.step(1 / 60), coach.prompt()?.text ?? '');
      m.gull.spawn(v3(at.e, at.n, at.h + 0.4), Math.atan2(m.dispatch.pos.e - at.e, m.dispatch.pos.n - at.n), -0.2);
      // It waits for the word, as told; then what the word names, half a second later, and nothing else.
      let since = 0;
      p.hold(80, {}, () => (since = go.includes(said()) ? since + 1 / 60 : 0) > 0.5);
      let wasUp = false;
      let eyed = false;
      for (let k = 0; k < 14 * 60 && !(wasUp && !m.gull.isAirborne()) && !eyed; k++) {
        p.lookAt(m.dispatch.pos);
        wasUp ||= m.gull.isAirborne();
        p.step(m.gull.isAirborne() ? { land: true } : { flap: true });
        eyed = m.tableWatched();
      }
      const down = !eyed && dist(m.gull.pos, m.dispatch.pos) < 1.5;
      if (down) landed++;
      m.interact();
      p.hold(0.3);
      if (down && m.beak === m.dispatch && !m.tableWatched()) had++;
      log.push(`${seed} ${roofs.length} from ${at.e.toFixed(0)},${at.n.toFixed(0)},${at.h.toFixed(0)}: ${m.gull.perch?.id ?? ''} ${dist(m.gull.pos, m.dispatch.pos).toFixed(1)} eyed ${eyed} beak ${m.beak?.name}`);
    }
    expect(landed, log.join('\n')).toBeGreaterThanOrEqual(19);
    expect(had, log.join('\n')).toBeGreaterThanOrEqual(19);
  }, 900_000);
});

describe('File 5: the wait for mid-river (row 20)', () => {
  it('the stranger has a thing to do within a minute, and the exchange soon after two', () => {
    for (const k of [0, 7]) {
      const { m } = layFile('m5', { seed: REVIEW_SEEDS[k]! });
      const m5 = m as Mission5;
      const s = new Stranger(m);
      let called = -1;
      s.each = () => {
        if (called < 0 && m5.watch.netSlow) called = m.elapsed;
      };
      m.start();
      while (m.running && m5.exchangeAt < 0 && m.elapsed < 200) s.think();
      // (Before: the call at 78 s and mid-river at 149 s.)
      expect(called).toBeGreaterThan(0);
      expect(called).toBeLessThan(62);
      expect(m5.exchangeAt).toBeGreaterThan(0);
      expect(m5.exchangeAt).toBeLessThan(135);
    }
  }, 300_000);

  it('the briefing is read out all the same: two minutes of waiting are not the clock’s last two minutes', () => {
    const { m } = layFile('m5', { seed: 1000 });
    const s = new Stranger(m);
    m.start();
    while (m.elapsed < 60) s.think();
    for (const l of [/^Morning, Scrumpy/, /^The skipper for the wheel/]) expect(s.aired.filter((a) => l.test(a.text)), String(l)).toHaveLength(1);
    expect(s.aired.filter((a) => a.t < 20 && a.priority === 'urgent')).toEqual([]);
  }, 300_000);

  it('the circle is before the gull when the screen asks for it, and the look is the player’s after that', () => {
    const { m } = layFile('m5', { seed: 1000 });
    const m5 = m as Mission5;
    m.start();
    const p = new Pilot(m);
    p.hold(12, {}, () => false);
    m.interact();
    p.hold(1);
    expect(m.beak?.kind).toBe('wheel');
    p.hold(20);
    const box = m.perches.find((x) => x.id === 'paddlebox')!;
    m.gull.spawn(v3(box.pos.e, box.pos.n, box.pos.h + 0.4), 0, 0.2);
    const off = () => {
      const eye = m.gull.eye();
      const c = m5.circle.pos;
      const d = v3(c.e - eye.e, c.n - eye.n, c.h - eye.h);
      const l = m.gull.lookDir();
      return Math.acos((d.e * l.e + d.n * l.n + d.h * l.h) / Math.hypot(d.e, d.n, d.h));
    };
    // Up the river, away from it, for the whole of the wait.
    p.hold(120, {}, () => {
      if (!m5.midRiver()) p.look(m5.watch.dog.yaw - Math.PI / 2, 0.1);
      return m5.midRiver();
    });
    p.hold(0.2);
    expect(m5.midRiver()).toBe(true);
    expect(off()).toBeLessThan(0.4);
    // And the marker stands on it, over the box's own roof, which hides the chalk from the box.
    expect(dist(m.gull.pos, m5.circle.pos)).toBeLessThan(6);
    expect(m5.markerNear()).toBeLessThan(2);
    const faced = m.gull.faced;
    p.hold(6, {}, () => (p.look(m.gull.yaw + 2, 0), false));
    expect(m.gull.faced).toBe(faced);
  }, 300_000);
});

describe('what is said when its moment has passed (rows 24, 25 and 27)', () => {
  it('a line whose point goes while it is being read comes down after two seconds, and is in the log', () => {
    const bus = new MessageBus();
    let done = false;
    const text = 'That banner is held up by one rope and a clove hitch. The Army ties a poor clove hitch. {interact} would see to it.';
    bus.radio('Mother', text, 'normal', () => done);
    for (let i = 0; i < 60; i++) bus.step(1 / 60);
    expect(bus.view.radio?.text).toBe(text);
    done = true;
    bus.step(1 / 60);
    // Up a second: never a flash of words.
    expect(bus.view.radio?.text).toBe(text);
    for (let i = 0; i < 65; i++) bus.step(1 / 60);
    expect(bus.view.radio).toBeUndefined();
    expect(bus.log.some((l) => l.text === text)).toBe(true);
    // Not one whose point stands.
    bus.radio('Mother', text, 'normal', () => false);
    for (let i = 0; i < 5 * 60; i++) bus.step(1 / 60);
    expect(bus.view.radio?.text).toBe(text);
  });

  it('File 1: the pasty is not offered to a gull with a chip in its beak', () => {
    for (const chip of [false, true]) {
      const m = layFile('m1', { seed: 1000 }).m as Mission1;
      m.start();
      m.skipTutorial();
      const p = new Pilot(m);
      const said: string[] = [];
      const run = (s: number) => {
        for (let i = 0; i < s * 60; i++) {
          p.step({});
          for (const e of m.takeEvents()) if (e.type === 'radio' && !e.moot?.()) said.push(e.text);
        }
      };
      run(4);
      if (chip) {
        const c = m.chips[0]!;
        m.gull.spawn(v3(c.pos.e + 0.4, c.pos.n, c.pos.h + 0.3), 0, 0);
        run(0.5);
        m.interact();
        expect(m.beak?.kind).toBe('chip');
      }
      run(18);
      expect(said.some((x) => /pasty cooling on her sill/.test(x)), `chip ${chip}`).toBe(!chip);
    }
  });

  it('a thing nobody wants is offered to be set down when it is taken, and not all the way across the town', () => {
    const { m, p } = visit();
    const t = m.cove!.ticket;
    m.gull.spawn(v3(t.pos.e, t.pos.n, t.pos.h + 9), 0, 0);
    t.locked = false;
    t.pos = v3(m.gull.pos.e, m.gull.pos.n, m.gull.pos.h - 0.3);
    m.gull.setMode(Mode.Air);
    m.interact();
    expect(m.beak).toBe(t);
    expect(m.prompt()).toMatch(/Set down/);
    p.hold(14, { flap: true });
    expect(m.gull.isAirborne()).toBe(true);
    expect(m.beak).toBe(t);
    expect(m.prompt()).toBe('');
  });

  it('File 1: between two dives at the sentry the prompt does not send the gull to the cove it is in', () => {
    const m = layFile('m1', { seed: 1000 }).m as Mission1;
    m.start();
    m.skipTutorial();
    m.completeObjective('lunch');
    const p = new Pilot(m);
    const at = (d: number) => {
      m.gull.spawn(v3(M1.table.e + d, M1.table.n, 14), Math.PI / 2, 9);
      m.gull.setMode(Mode.Air);
      p.step({});
      return m.wayPrompt();
    };
    // On the way in, to 30 m; and then not again within 80 m.
    expect(at(60)).toMatch(/^South along the river/);
    expect(at(20)).toBe('');
    expect(at(60)).toBe('');
    expect(at(120)).toMatch(/^South along the river/);
  });

  it('under "Stand easy" nothing is "nearby"', () => {
    const m = layFile('m1', { seed: 1000 }).m as Mission1;
    m.start();
    m.skipTutorial();
    const c = m.chips[0]!.pos;
    m.gull.spawn(v3(c.e + 3.5, c.n, c.h + 1), 0, 0);
    expect(m.prompt()).toMatch(/nearby/);
    for (const o of m.objectives) if (!o.optional && o.state !== 'done') o.state = 'done';
    expect(m.standingEasy()).toBe(true);
    expect(m.prompt()).toBe('');
  });
});
