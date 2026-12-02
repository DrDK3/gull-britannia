/**
 * One incident, one rung (alert.ts), measured: a clumsy player who drops on the soldiers every few seconds, in Files 1
 * to 3. Each separate mistake costs at most a rung, Mother warns at "alarmed" before the top, each climb is announced
 * once, and a player who keeps at it is still Compromised in every file that can be lost (File 2 cannot).
 *
 * The numbers before the rule (commit ab6ab67, by the same script) are in reports/agents/qa.md. Set MEASURE_OUT to a
 * file to have each run written there.
 */
import { appendFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { INCIDENT_SPELL } from '../../src/gull/game/alert';
import { Mission1 } from '../../src/gull/game/m1';
import { Mission2 } from '../../src/gull/game/m2';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import type { Mission } from '../../src/gull/game/mission';
import { line } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { clumsy, type Clumsy } from './clumsy';
import { m1World } from './m1world';
import { realTown } from './realtown';

const out = process.env['MEASURE_OUT'];
const log = (...a: unknown[]) => {
  if (out) appendFileSync(out, a.join(' ') + '\n');
};

function park(m: Mission) {
  const n = m.perches.find((p) => p.id === 'nest');
  if (n) return v3(n.pos.e, n.pos.n, n.pos.h + 0.35);
  return v3(-396, 346, m.world.cellTop(-396, 346) + 0.35);
}

function show(name: string, c: Clumsy, m: Mission) {
  const { results, radio, ...rest } = c;
  void radio;
  log(name, JSON.stringify(rest), results?.total ?? '', results?.grade ?? '');
  log(m.alert.log.map((l) => `  ${l.t.toFixed(1)} ${l.kind} +${l.add} -> ${l.heat}`).join('\n'));
}

/** What the rule promises, whatever the file. */
function holds(c: Clumsy, m: Mission, warning: string) {
  // It reached the top, through "alarmed", with a separate incident in between, and Mother said so first.
  expect(c.topAt).toBeDefined();
  expect(c.alarmedAt).toBeDefined();
  expect(c.topAt! - c.alarmedAt!).toBeGreaterThanOrEqual(INCIDENT_SPELL - 0.05);
  const said = c.radio.map((r) => r.replace(/^[^:]*: /, ''));
  expect(said).toContain(warning);
  // Calm to the top is four climbs at the least: three banners ("ALERT: …"), one a rung, and four incidents or more.
  expect(c.climbs).toBe(3);
  expect(c.incidentsToTop).toBeGreaterThanOrEqual(4);
  // No incident climbed two rungs.
  const byIncident = new Map<number, number>();
  let n = 0;
  let open = -Infinity;
  for (const r of m.alert.log) {
    if (r.t - open >= INCIDENT_SPELL) {
      n++;
      open = r.t;
    }
    byIncident.set(n, r.heat);
  }
  let prev = 0;
  for (const heat of byIncident.values()) {
    const rung = (h: number) => (h >= 80 ? 3 : h >= 50 ? 2 : h >= 20 ? 1 : 0);
    expect(rung(Math.min(heat, 99)) - rung(Math.min(prev, 99))).toBeLessThanOrEqual(1);
    prev = heat;
  }
}

describe('One incident, one rung: the clumsy player', () => {
  it.each([2.5, 6])('File 1, a drop on the sentry every %s s: Compromised, after a warning, a rung a mistake', (every) => {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    m.skipTutorial();
    m.sentry.jumpToStep(2);
    const c = clumsy(m, [m.sentry], park(m), every, 400);
    show(`F1@${every}`, c, m);
    holds(c, m, line('m1.alarmed'));
    expect(c.outcome).toBe('compromised');
    expect(m.watch.courierRecalled).toBe(true);
    // It used to take three hits and 11 s to the top (24 s to Compromised); it takes five or more now.
    expect(c.hitsToTop).toBeGreaterThanOrEqual(5);
  });

  it.each([2.5, 6])('File 2, a drop on the stand’s sentries every %s s: alarmed, warned, at the top; File 2 cannot be lost', (every) => {
    const m = new Mission2(m1World(), 11).init();
    m.start();
    const c = clumsy(m, [m.kulik, m.osipov], park(m), every, 120);
    show(`F2@${every}`, c, m);
    holds(c, m, line('m2.alarmed'));
    expect(c.outcome).toBeUndefined();
    expect(c.hitsToTop).toBeGreaterThanOrEqual(5);
  });

  it.each([2.5, 6])('File 3, a drop on the search party every %s s: Lockdown, after a warning; Compromised', (every) => {
    const m = new Mission3(realTown(M3_WATER), 7).init();
    m.start();
    m.skipTutorial();
    const c = clumsy(m, [m.watch.voronova, m.watch.corporal, ...m.watch.party], park(m), every, 400);
    show(`F3@${every}`, c, m);
    holds(c, m, line('m3.alarmed'));
    expect(m.watch.lockdown).toBe(true);
    expect(c.outcome).toBe('compromised');
    expect(c.hitsToTop).toBeGreaterThanOrEqual(5);
  });
});
