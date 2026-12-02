/**
 * Take a mission's alert ladder up to a rung (or over the top) the way the rule allows: one incident a rung
 * (alert.ts, "one incident, one rung"), each one a scripted raise to the foot of the next rung, and the mission run on
 * through the incident's spell between them. Tests that used to put the ladder at a rung with a single raise use this.
 */
import { ALERT_RUNGS, ALERT_TOP, INCIDENT_SPELL, type AlertLevelId } from '../../src/gull/game/alert';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';

const DT = 1 / 60;

/** Climb to `level` (0 to 3), or to the top with 4. Returns the seconds the mission was run for. */
export function climbTo(m: Mission, level: AlertLevelId | 4, drain = true): number {
  let ran = 0;
  while (level === 4 ? !m.alert.toppedOut : m.alert.level < level) {
    if (m.alert.isOpen(m.elapsed)) {
      const steps = Math.ceil((INCIDENT_SPELL - (m.elapsed - m.alert.incident!.t)) / DT) + 1;
      for (let i = 0; i < steps; i++) {
        m.step(DT, NO_CONTROLS);
        if (drain) m.takeEvents();
      }
      ran += steps * DT;
    }
    const next = m.alert.level >= 3 ? ALERT_TOP : ALERT_RUNGS[m.alert.level + 1]!;
    m.raiseAlert('script', Math.max(next - m.alert.heat, 1));
  }
  return ran;
}
