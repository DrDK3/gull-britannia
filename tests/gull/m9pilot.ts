/**
 * File 9, flown by a pilot with the player's inputs only (pilot.ts) on the real, baked town, with the game's own jets and
 * helicopters: up off the Dorothy May, out to Mother's bearing, a call, down on the periscope; in through the lights; the
 * watchman's mug into his dinghy and the painter let go; the mark; and out again to the bay. It does what the screen says
 * (`subKey` and the marker), as a player who has read the briefing does. Nothing is placed: not the gull, not her.
 */
import { Mode } from '../../src/gull/game/gull';
import { Helicopters } from '../../src/gull/game/helicopters';
import { Jets } from '../../src/gull/game/jets';
import { LIGHTER9, M9_WATER, Mission9, NEAR_M, type Stage9, type SubKey } from '../../src/gull/game/m9';
import type { Results } from '../../src/gull/game/mission';
import type { V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { realTown } from './realtown';
import { jetSeed } from './stranger';

/** How the pilot flies her: careful (stands on her, or stops her), one who only ever calls, or one who minds no light. */
export type Style = 'careful' | 'caller' | 'careless';

export class BayPilot extends Pilot {
  declare readonly m: Mission9;
  log: string[] = [];
  said: string[] = [];
  toasts: string[] = [];
  results: Results | undefined;
  private callWait = 0;
  private was: SubKey | undefined;

  note(s: string): void {
    const m = this.m;
    this.log.push(`${m.elapsed.toFixed(1)}s ${this.g.modeName()} sub (${m.sub.e.toFixed(0)}, ${m.sub.n.toFixed(0)}) ${m.sub.v.toFixed(1)} along ${m.along.toFixed(0)}: ${s}`);
  }

  override step(c: Parameters<Pilot['step']>[0] = {}, poop = false): void {
    super.step(c, poop);
    this.callWait -= 1 / 60;
    const k = this.m.subKey();
    if (k !== this.was) this.note(`${this.was} > ${k}`);
    this.was = k;
    for (const e of this.m.takeEvents()) {
      if (e.type === 'finished') this.results = e.results;
      if (e.type === 'radio') this.said.push(`${this.m.elapsed.toFixed(0)} ${e.speaker}: ${e.text}`);
      if (e.type === 'toast') {
        this.toasts.push(e.text);
        this.note(`[${e.text}]`);
      }
    }
  }

  call(): void {
    if (this.callWait > 0) return;
    this.callWait = 1.2;
    this.m.press('call');
  }

  /** One step of flying at a point. */
  to(p: V3): void {
    this.flyTo(p, -1, 1 / 60);
  }

  /** Down on a place with {land}, looking at it; true once on its feet within `reach` of it. */
  down(at: () => V3, seconds: number, reach = 1.6): boolean {
    for (let i = 0; i < seconds * 60 && this.m.running; i++) {
      const t = at();
      const g = this.g;
      const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      if (g.mode === Mode.Ground && flat < reach) return true;
      if (g.mode === Mode.Air && flat > 17) this.to({ e: t.e, n: t.n, h: t.h + 4 });
      else if (g.mode === Mode.Air) {
        this.lookAt(t, false);
        this.step({ land: true });
      } else if (g.mode === Mode.Ground || g.mode === Mode.Water) this.step({ flap: true });
      else this.step();
    }
    return false;
  }
}

export interface Run9 {
  m: Mission9;
  p: BayPilot;
}

export function fresh9(seed = 1967, from: Stage9 = 'bay'): Run9 {
  const w = realTown(M9_WATER);
  const m = new Mission9(w, seed, from).init();
  const jets = new Jets();
  w.movers.add(jets);
  jets.reset('m9', jetSeed('m9', 1, seed));
  const helis = new Helicopters();
  w.movers.add(helis);
  helis.reset('m9', jetSeed('m9', 1, seed));
  m.start();
  m.gull.controlsEnabled = true;
  return { m, p: new BayPilot(m) };
}

/** Act 1: up, to the mark, a call, and down on her. */
export function findHer(r: Run9): boolean {
  const { m, p } = r;
  p.takeOff();
  for (let i = 0; i < 150 * 60 && m.running; i++) {
    const d = Math.hypot(m.sub.e - p.g.pos.e, m.sub.n - p.g.pos.n);
    if (d < NEAR_M) break;
    const t = m.currentTarget()!;
    p.to({ e: t.e, n: t.n, h: m.world.waterLevel + 28 });
  }
  p.note('near her');
  p.call();
  p.step();
  if (m.objectiveState('board') !== 'active') return false;
  const ok = p.down(() => m.scopeTop(), 60, 0.8);
  p.hold(0.5);
  p.note(`on her: ${ok}`);
  return ok && m.times.found >= 0;
}

/** Acts 2 and 5: she is led, whatever the lights do, until she is no longer being led. */
export function lead(r: Run9, style: Style = 'careful', seconds = 420): boolean {
  const { m, p } = r;
  let onto = false;
  for (let i = 0; i < seconds * 60 && m.running && !m.completed; i++) {
    if (!m.led) return true;
    const k = m.subKey();
    const g = p.g;
    const mark = m.leadMark();
    if (style === 'careless') {
      if (g.mode === Mode.Air) {
        const s = m.sub;
        void s;
        p.to(k === 'light' || k === 'stand' || k === 'late' ? { ...m.scopeTop(), h: mark.h + 1 } : mark);
      } else p.step({ flap: true });
      continue;
    }
    if (k === 'light' || k === 'late') {
      onto = false;
      p.call();
    }
    if (k === 'stand' && style === 'careful') onto = true;
    if (k === 'stand' && style === 'caller' && m.nextLight() < 4) p.call();
    if (onto && k !== 'stand' && k !== 'stay' && k !== 'light' && g.mode === Mode.Air) onto = false;
    if (g.mode === Mode.Ground || g.mode === Mode.Water) {
      if (k === 'stay') p.step();
      else p.step({ flap: true });
      if (k !== 'stay') onto = false;
    } else if (onto && g.mode === Mode.Air) {
      const t = m.scopeTop();
      if (Math.hypot(t.e - g.pos.e, t.n - g.pos.n) > 17) p.to({ e: t.e, n: t.n, h: t.h + 4 });
      else {
        p.lookAt(t, false);
        p.step({ land: true });
      }
    } else if (g.mode === Mode.Air) p.to(k === 'late' || k === 'light' ? { ...m.scopeTop(), h: mark.h } : mark);
    else p.step();
  }
  return !m.led;
}

/** Act 3: the mug, the dinghy, the painter. */
export function watchman(r: Run9): boolean {
  const { m, p } = r;
  if (p.g.mode !== Mode.Air) p.takeOff();
  if (!p.down(() => m.mug.pos, 60)) return false;
  for (let i = 0; i < 240 && m.beak !== m.mug; i++) {
    m.interact();
    p.hold(0.5);
  }
  p.note(`mug: ${m.beak === m.mug}`);
  p.takeOff();
  // Up and round, so as to come down on it from a little way off.
  p.hold(1.2, { flap: true });
  if (!p.down(() => m.dinghyDrop.pos, 60, 3)) return false;
  for (let i = 0; i < 10 && m.objectiveState('dinghy') === 'active'; i++) {
    m.interact();
    p.hold(0.5);
  }
  p.note(`in the dinghy: ${m.objectiveState('dinghy')}`);
  p.hold(12, {}, () => m.aboard());
  for (let i = 0; i < 10 && m.objectiveState('painter') === 'active'; i++) {
    m.interact();
    p.hold(0.5);
  }
  p.note(`painter: ${m.objectiveState('painter')}`);
  return m.objectiveState('painter') === 'done';
}

/** Act 4: back to her, then along the line to the lighter, and call. */
export function shot(r: Run9): boolean {
  const { m, p } = r;
  if (p.g.mode !== Mode.Air) p.takeOff();
  for (let k = 0; k < 14 && m.running && m.times.fired < 0; k++) {
    p.flyTo({ e: m.sub.e, n: m.sub.n, h: m.world.waterLevel + 6 }, 12, 40);
    for (let i = 0; i < 20 * 60 && m.running && m.times.fired < 0; i++) {
      const l = m.onLine();
      if (l.gull && l.bow && m.clear()) p.call();
      if (Math.hypot(p.g.pos.e - LIGHTER9.e, p.g.pos.n - LIGHTER9.n) < 60) break;
      p.to({ e: LIGHTER9.e, n: LIGHTER9.n, h: m.world.waterLevel + 6 });
    }
  }
  if (m.times.fired < 0) return false;
  // Clear of it, back towards her; then round again, wide, with an eye on the lighter, until she asks to be taken out.
  let round = false;
  for (let i = 0; i < 60 * 60 && m.running && !m.led; i++) {
    if (m.hailing) {
      p.to(m.leadMark());
      continue;
    }
    const d = Math.hypot(p.g.pos.e - LIGHTER9.e, p.g.pos.n - LIGHTER9.n);
    round = round ? d > 80 : d > 125;
    p.to(round ? { e: LIGHTER9.e, n: LIGHTER9.n, h: m.world.waterLevel + 12 } : { e: m.sub.e, n: m.sub.n, h: m.world.waterLevel + 12 });
  }
  p.note(`burst: ${m.times.burst.toFixed(1)}`);
  return m.times.burst >= 0 && m.led;
}

/** The end: down on her once more, and the file out. */
export function farewell(r: Run9): boolean {
  const { m, p } = r;
  p.down(() => m.scopeTop(), 50, 0.8);
  p.hold(40, {}, () => m.finished);
  return m.finished && m.outcome === 'complete';
}

/** The whole file. */
export function play9(seed: number, style: Style = 'careful', watch?: (m: Mission9) => void): Run9 & { ok: boolean; why: string } {
  const r = fresh9(seed);
  watch?.(r.m);
  const acts: [string, () => boolean][] = [
    ['find', () => findHer(r)],
    ['in', () => lead(r, style)],
    ['watchman', () => watchman(r)],
    ['shot', () => shot(r)],
    ['out', () => lead(r, style)],
    ['bye', () => farewell(r)],
  ];
  for (const [name, act] of acts) {
    if (!act() || r.m.outcome === 'compromised') return { ...r, ok: false, why: `${name}${r.m.lostTo ? ` (${r.m.lostTo})` : ''}` };
  }
  return { ...r, ok: true, why: '' };
}
