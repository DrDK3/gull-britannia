/**
 * (O-129) The flights the pictures in docs/screenshots/mischief/ are taken on: each starts a chain and then goes where a
 * player would to see what comes of it. They fly with the tests' own pilots, so by the player's inputs only, and call
 * `snap(name)` where a picture is wanted. tools/mischief/mk.cjs bundles them for the page (drive.js records a flight,
 * then flies it again stopping at each picture). The flights themselves were tried first in a unit test.
 */
import { CHECKPOINTS, checkpointSpots } from '../../src/gull/game/checkpoints';
import { ItemState, type Item } from '../../src/gull/game/items';
import { Mode } from '../../src/gull/game/gull';
import type { V3 } from '../../src/gull/game/world';
import { dive } from '../../tests/gull/boldPilot';
import { CovePilot, type Flight as One } from '../../tests/gull/m1pilot';
import { ParadePilot, type Flight as Two } from '../../tests/gull/m2real';
import { behind, bomb, bombByEye, callTheMob, eat, stealPasty } from '../../tests/gull/troublePilot';

type Snap = (name: string) => void;
type Any = One['m'] | Two['m'];

const v3 = (e: number, n: number, h: number): V3 => ({ e, n, h });

/** On a perch, or wherever it is, looking at a place until something is so, and then for `s` seconds more. */
function watch(p: One['p'] | Two['p'], at: () => V3, seconds: number, until: () => boolean = () => false, more = 0): boolean {
  let left = more;
  let is = false;
  for (let i = 0; i < seconds * 60; i++) {
    is ||= until();
    if (is && (left -= 1 / 60) <= 0) return true;
    p.lookAt(at(), false);
    p.step();
  }
  return is;
}
const perch = (m: Any, id: string) => m.perches.find((x) => x.id === id)!;
const shown = (m: Any, id: string) => m.props.some((x) => x.id === id && x.visible !== false);
const head = (g: { pos: V3 }) => v3(g.pos.e, g.pos.n, g.pos.h + 1.2);

function begin(m: One['m']): One {
  const p = new CovePilot(m);
  p.takeOff();
  return { m, p };
}

export const FLIGHTS: Record<string, (m: never, snap: Snap) => string[]> = {
  /** The pasty: she runs out; the statement; the table alone. */
  pasty(m: One['m'], snap) {
    const f = begin(m);
    const { p } = f;
    stealPasty(f);
    snap('1a-pasty-taken');
    eat(f);
    p.landOn(perch(m, 'brixham:mast'), 30);
    const b = m.watch.baker;
    watch(p, () => head(b), 25, () => m.trouble!.log.has('pasty.statement'), 2.5);
    snap('1b-pasty-statement');
    watch(p, () => v3(m.dispatch.home.pos.e, m.dispatch.home.pos.n, m.dispatch.home.pos.h), 1.5);
    snap('1c-pasty-table-alone');
    return p.log;
  },

  /** The kerb: pointing, water, the board. */
  kerb(m: One['m'], snap) {
    const f = begin(m);
    const { p } = f;
    const K = m.trouble!.kerb.pos;
    const k = v3(K.e, K.n, K.h);
    bomb(f, k);
    p.landOn(perch(m, 'chimney'), 30);
    watch(p, () => k, 2);
    snap('3a-kerb-spoilt');
    watch(p, () => head(m.sentry), 30, () => m.sentry.anim === 'scrub', 1.5);
    snap('3b-kerb-water');
    watch(p, () => head(m.sentry), 30, () => Math.hypot(m.sentry.pos.e - k.e, m.sentry.pos.n - k.n) < 2.5, 1.5);
    snap('3c-kerb-carried');
    for (let i = 0; i < 2; i++) {
      p.takeOff();
      behind(f);
      p.circle(45, 30);
      bomb(f, k);
    }
    p.landOn(perch(m, 'chimney'), 30);
    watch(p, () => k, 25, () => shown(m, 'wet-paint'), 2);
    snap('3d-kerb-board');
    return p.log;
  },

  /** The mob: bait and its mark, the gulls down, the cook, the courier up. */
  mob(m: One['m'], snap) {
    const f = begin(m);
    const { p } = f;
    const c = m.chips.find((x: Item) => x.state === ItemState.Placed)!;
    p.cruiseTo(v3(c.pos.e, c.pos.n, c.pos.h + 2.5), 14, 60, 24);
    p.pressWhen(/Snatch chip/, v3(c.pos.e, c.pos.n, c.pos.h + 0.5), 30);
    p.cruiseTo(v3(-368, 95, 32), 18, 60, 32);
    callTheMob(f, { e: -334.5, n: 81.5 });
    watch(p, () => c.pos, 1);
    snap('5a-mob-bait-and-call');
    p.takeOff();
    p.climbOut(p.g.yaw, 22, 5);
    p.landOn(perch(m, 'chimney'), 30);
    const cook = m.npcs.find((x) => x.id === 'cook')!;
    watch(p, () => head(cook), 12, () => cook.anim === 'shoo', 0.8);
    snap('5b-mob-cook');
    return p.log;
  },

  /** Boldness: the notice, the chair, the mug. */
  bold(m: One['m'], snap) {
    const f = begin(m);
    const { p } = f;
    const T = m.dispatch.home.pos;
    const s = m.sentry;
    const calm = () => s.state === 0;
    for (let k = 1; k <= 5; k++) {
      dive(f);
      if (k === 5) {
        behind(f);
        p.circle(45, 30);
      }
      p.landOn(perch(m, 'brixham:mast'), 40);
      if (k === 3) {
        watch(p, () => T, 60, () => shown(m, 'no-gulls'), 1);
        snap('6a-bold-notice');
      }
      if (k === 4) {
        watch(p, () => T, 90, () => calm() && s.anim === 'sit', 0.8);
        snap('6b-bold-chair');
        watch(p, () => T, 12, () => calm() && s.anim !== 'sit' && s.pos.n < T.n - 0.9, 0);
        snap('6c-bold-round-the-table');
      }
      watch(p, () => T, 40, calm, 3);
      p.takeOff();
    }
    p.landOn(perch(m, 'brixham:mast'), 40);
    watch(p, () => T, 60, () => m.watch.covered && s.anim === 'sit', 0.8);
    snap('6d-bold-mug');
    return p.log;
  },

  /** The permits (free flight): the list begun again, and lunch. */
  permits(m: One['m'], snap) {
    const p = new CovePilot(m);
    p.takeOff();
    const spots = checkpointSpots(CHECKPOINTS.find((c) => c.id === 'station')!);
    const at = (k: number) => v3(spots[k]!.e, spots[k]!.n, m.world.footAt(spots[k]!.e, spots[k]!.n));
    p.cruiseTo(v3(spots[0]!.e + 60, spots[0]!.n + 10, 32), 15, 60, 40);
    bombByEye(p, at(0), Math.PI);
    const log = (m as unknown as { permits: { log: { has(w: string): boolean } } }).permits.log;
    // Round, and in low over the river side, looking at them.
    const mid = at(1);
    p.cruiseTo(v3(mid.e + 16, mid.n + 12, mid.h + 8), 5, 20, mid.h + 10);
    snap('8a-permits-again');
    p.circle(8, mid.h + 9, () => log.has('permits.lunch'));
    const bun = m.items.find((i) => i.kind === 'bun' && i.state === ItemState.Placed);
    if (bun) {
      p.cruiseTo(v3(bun.pos.e + 9, bun.pos.n - 6, bun.pos.h + 5), 4, 20, bun.pos.h + 6);
      for (let i = 0; i < 25; i++) {
        p.lookAt(bun.pos);
        p.step({ back: true });
      }
      snap('8b-permits-lunch');
    }
    return p.log;
  },

  /** The count (File 2). */
  count(m: Two['m'], snap) {
    const p = new ParadePilot(m);
    const g = p.g;
    const v = m.voronova;
    for (let i = 0; i < 10 * 60 && !v.tagged; i++) {
      p.lookAt(v.headPosition());
      p.step({ scout: true });
    }
    const c = m.items.find((i) => i.kind === 'crust' && i.home.pos.n > 320)!.pos;
    p.takeOff();
    p.flyTo(v3(c.e + 9, c.n + 8, c.h + 7), 4, 40);
    for (let i = 0; i < 20 * 60 && g.mode !== Mode.Ground; i++) {
      p.lookAt(v3(c.e + 0.8, c.n + 0.8, c.h));
      p.step({ land: true });
    }
    for (let i = 0; i < 6 * 60 && Math.hypot(g.pos.e - c.e, g.pos.n - c.n) > 3; i++) {
      p.lookAt(c);
      p.step({ forward: true });
    }
    snap('9a-count-the-crust');
    m.signal();
    p.takeOff();
    p.flyTo(v3(-262, 326, 12), 6, 20);
    p.landOn(perch(m, 'canopy'), 30);
    const log = m.count!.log;
    watch(p, () => head(v), 20, () => v.pos.n > 322.5 && v.anim === 'point', 0.6);
    snap('9b-count-she-counts');
    watch(p, () => c, 10, () => log.has('count.numbered'), 1.6);
    snap('9c-count-they-number-off');
    watch(p, () => head(v), 12, () => v.anim === 'outrage', 0.8);
    snap('9d-count-not-you');
    return p.log;
  },
};

/** Which file each is flown in. */
export const FILES: Record<string, string> = { pasty: 'm1', kerb: 'm1', mob: 'm1', bold: 'm1', permits: 'free', count: 'm2' };
