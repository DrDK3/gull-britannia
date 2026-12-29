/**
 * (landfall, O-128 1c) A calmer screen under alert: what the danger is and when it has passed (danger.ts), what the
 * coach and the mission's prompt keep to while it lasts, and that each alert is said in one place.
 */
import { describe, expect, it } from 'vitest';
import { MessageBus } from '../../src/gull/app/messages';
import { Coach } from '../../src/gull/game/coach';
import { DANGER_PASSED_S, Danger, type InDanger } from '../../src/gull/game/danger';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import type { MissionEvent } from '../../src/gull/game/mission';
import { v3 } from '../../src/gull/game/world';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_SETTINGS } from '../../src/gull/app/settings';
import { Hud } from '../../src/gull/ui/Hud';
import { m1World } from './m1world';

const DT = 1 / 60;

const calm = (over: Partial<InDanger> = {}): InDanger => ({ running: true, completed: false, elapsed: 100, tension: 0, alert: { log: [] }, inLessons: () => false, standingEasy: () => false, ...over });
const at = (over: Partial<InDanger>, d = new Danger()) => {
  d.step(calm(over));
  return d.on;
};

describe('the danger, and when it has passed', () => {
  it('is a soldier roused or an incident, and passes some seconds after the last of either', () => {
    const d = new Danger();
    expect(at({}, d)).toBe(false);
    expect(at({ elapsed: 101, tension: 1 }, d)).toBe(true);
    expect(at({ elapsed: 101 + DANGER_PASSED_S - 0.1 }, d)).toBe(true);
    expect(at({ elapsed: 101 + DANGER_PASSED_S }, d)).toBe(false);
    const log = [{ t: 98, kind: 'question' as const, add: 20, heat: 20 }];
    expect(at({ alert: { log } })).toBe(true);
    expect(at({ elapsed: 98 + DANGER_PASSED_S, alert: { log } })).toBe(false);
  });

  it('is not a long call, nor the rung the ladder still stands on, nor anything in the lessons or at the end', () => {
    expect(at({ alert: { log: [{ t: 99, kind: 'call', add: 4, heat: 4 }] } })).toBe(false);
    expect(at({ elapsed: 400, alert: { log: [{ t: 98, kind: 'spotted', add: 30, heat: 50 }] } })).toBe(false);
    expect(at({ tension: 1, inLessons: () => true })).toBe(false);
    expect(at({ tension: 1, standingEasy: () => true })).toBe(false);
    expect(at({ tension: 1, completed: true })).toBe(false);
  });
});

/** File 1 after its lessons: the gull on its feet in the sentry's sight, with lunch a few metres off. */
function seen() {
  const m = new Mission1(m1World(), 7).init();
  m.skipTutorial();
  m.start();
  const coach = new Coach(m);
  const sentry = m.guards.find((g) => g.id === 'borovsky')!;
  const food = m.items.find((x) => x.isFood && x.isGrabbable())!;
  const h = m.world.groundAt(-310, 330);
  food.pos = v3(-310, 330, h + 0.1);
  for (const o of [...m.items]) if (o.isFood && o !== food) m.items.splice(m.items.indexOf(o), 1);
  m.gull.spawn(v3(-310, 326, h + 0.35), 0, 0);
  m.gull.setMode(Mode.Ground);
  const events: MissionEvent[] = [];
  const run = (s: number, hold?: () => void) => {
    for (let i = 0; i < s / DT; i++) {
      hold?.();
      m.step(DT, NO_CONTROLS);
      coach.step(DT);
      events.push(...m.takeEvents());
    }
  };
  return { m, coach, sentry, events, run };
}

describe('the prompt under alert, in File 1', () => {
  it('puts the lesson about lunch away while the sentry is roused, and brings it back when it has passed', () => {
    const { m, coach, sentry, events, run } = seen();
    run(1);
    expect(coach.prompt()?.id).toBe('snatch');
    sentry.state = GuardState.Suspicious;
    m.onGuardState(sentry, GuardState.Routine, GuardState.Suspicious);
    run(3, () => { if (sentry.state !== GuardState.Suspicious) sentry.state = GuardState.Suspicious; });
    expect(m.danger.on).toBe(true);
    expect(coach.prompt()?.kind, JSON.stringify(coach.prompt())).not.toBe('lesson');
    expect(coach.prompt()?.text ?? '').not.toMatch(/snatch|nearby/i);
    sentry.state = GuardState.Routine;
    for (const g of m.guards) g.suspicion = 0;
    run(DANGER_PASSED_S + 1, () => { sentry.state = GuardState.Routine; sentry.suspicion = 0; });
    expect(m.danger.on).toBe(false);
    expect(coach.learned()).not.toContain('snatch');
    expect(coach.prompt()?.id).toBe('snatch');
    // The ladder still remembers: the rung is not the test.
    expect(m.alert.level).toBeGreaterThan(0);
    // The rung's two banners say what the ladder's plate says, and are marked so.
    const banners = events.filter((e) => e.type === 'banner');
    expect(banners.map((b) => b.text)).toEqual(expect.arrayContaining(['SUSPICIOUS', 'ALERT: SUSPICIOUS']));
    for (const b of banners) if (/SUSPICIOUS/.test(b.text)) expect(b.rung, b.text).toBe(true);
  });

  it('a snatch in reach is still offered', () => {
    const { m, coach, run } = seen();
    m.gull.pos = v3(-310, 329.2, m.gull.pos.h);
    run(0.5);
    m.danger.on = true;
    expect(m.prompt()).toMatch(/Snatch/);
    m.gull.pos = v3(-310, 326, m.gull.pos.h);
    expect(m.prompt()).toBe('');
    expect(coach).toBeDefined();
  });
});

describe('an alert the ladder already shows', () => {
  it('goes into the log and onto no other plate', () => {
    const bus = new MessageBus();
    bus.note('alert', 'ALERT: SUSPICIOUS');
    bus.step(0);
    expect(bus.view.stamp).toBeUndefined();
    expect(bus.view.feed).toEqual([]);
    expect(bus.log.map((l) => l.text)).toEqual(['ALERT: SUSPICIOUS']);
  });
});

/** The HUD as it is drawn, with what is only read aloud taken out. */
function drawn(danger: boolean, o: { fullHud?: boolean; gust?: number; level?: number } = {}): { shown: string; html: string } {
  const level = o.level ?? 1;
  const hud = {
    speedKmh: 20, height: 12, altitude: 8, mode: '', payload: 0, maxPayload: 3, heading: 0, danger, radioHelp: false, noticers: [],
    conspicuous: { level: 'just a gull', reason: 'just a gull', value: 0 }, alert: { level, name: ['calm', 'suspicious'][level], progress: 0.2 },
    wind: { kn: 12, word: 'Breeze', sheltered: false, fromRel: 0, worth: true, gustIn: o.gust }, place: { id: 'cove', name: 'Bayard\u2019s Cove', town: 'Dartmouth' },
  };
  const st = { hud, msg: { feed: [] }, gate: 'flying', objectives: [], operationTitle: '', inputMode: 'keys', settings: { ...DEFAULT_SETTINGS, fullHud: !!o.fullHud }, overlays: [], medals: {} };
  const html = renderToStaticMarkup(createElement(Hud, { game: { label: (x: string) => x } as never, st: st as never }));
  return { html, shown: html.replace(/<(div|span) class="gb-sr".*?<\/\1>/gs, '') };
}

describe('the quiet HUD in danger', () => {
  it('puts away the height, the place and the wind, for a screen reader still there, and has them back when it has passed', () => {
    const calmOne = drawn(false);
    for (const x of [/>Height</, /Cove/, /Breeze/]) expect(calmOne.shown).toMatch(x);
    const hot = drawn(true);
    for (const x of [/>Height</, /Cove/, /Breeze/]) {
      expect(hot.shown).not.toMatch(x);
    }
    for (const x of [/>Height</, /Cove/, /breeze/]) expect(hot.html).toMatch(x);
    expect(hot.shown).toMatch(/Beak:/);
    // A gust on its way is a danger of its own; and the player who asked for the full HUD keeps it.
    expect(drawn(true, { gust: 2 }).shown).toMatch(/Gust in/);
    for (const x of [/>Height</, /Cove/, /Breeze/]) expect(drawn(true, { fullHud: true }).shown).toMatch(x);
  });

  it('shows the alert once, and says it once to a screen reader', () => {
    const { shown, html } = drawn(true);
    expect(shown.match(/suspicious/gi)).toHaveLength(1);
    expect(html.match(/role="alert"/g)).toHaveLength(1);
    expect(html).toMatch(/data-alert-said="[^"]*">Alert: suspicious</);
    expect(drawn(false, { level: 0 }).html).toMatch(/data-alert-said="[^"]*"></);
  });
});
