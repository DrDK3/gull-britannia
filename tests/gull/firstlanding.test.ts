/**
 * (O-128, 1a; agent landfall) The owner's own test of File 1's first landing: {flap} held for 0.5 to 6 s from the nest,
 * with and without looking around, on the real town. Every one is shown the landing instruction within 3 s of coming
 * within reach of the station's roof; one that has gone over is told to come round; and one that does as it is told is
 * down on the roof.
 *
 * Before: "steer" was learnt only by turning the view and bringing it back, and "land" waited behind it, so none of the
 * eight holds made without looking was ever told to land in 45 s, though each passed within 21 to 27 m of the spot.
 */
import { describe, expect, it } from 'vitest';
import { COME_ROUND, Coach, roofInReach } from '../../src/gull/game/coach';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';
import { layFile } from './stranger';

const DT = 1 / 60;
const HOLDS = [0.5, 1, 1.5, 2, 2.75, 3.5, 4.5, 6];
/** A person's time to read an order and begin on it (s). */
const READS_S = 1;
const LAND = /^Hold \{land\}/;

interface Flown {
  reach: number;
  told: number;
  down: number;
  round: number;
  prompts: string[];
}

/** Hold {flap}, then do nothing (`obeys` false), or do what the prompt says once it has been read. */
function fly(hold: number, looks: boolean, obeys: boolean, seconds: number): Flown {
  const { m } = layFile('m1', { seed: 1000 });
  const coach = new Coach(m);
  m.start();
  const roof = m.perches.find((p) => p.id === 'station')!.pos;
  const out: Flown = { reach: -1, told: -1, down: -1, round: -1, prompts: [] };
  let was = '';
  let since = 0;
  for (let i = 0; i < seconds * 60; i++) {
    const t = i * DT;
    const text = coach.prompt()?.text ?? '';
    since = text === was ? since + DT : 0;
    if (text !== was) out.prompts.push(text);
    was = text;
    const c = { ...NO_CONTROLS, flap: t < hold };
    const read = obeys && t > hold && since > READS_S;
    if (read && /yellow marker|roof/.test(text)) lookAt(m, roof);
    // Looking about: 0.5 rad to each side of the way it is going, as a player who has just found the mouse does.
    else if (looks && t > 0.5) m.gull.look((Math.cos((t - 0.5) * 2) * DT), 0);
    if (read && LAND.test(text)) c.land = true;
    if (read && /^[^{]*\{flap\}/.test(text)) c.flap = true;
    if (read && /^[^{]*\{forward\}/.test(text)) c.forward = true;
    m.step(DT, c, false);
    coach.step(DT);
    const now = coach.prompt()?.text ?? '';
    if (out.reach < 0 && roofInReach(m)) out.reach = i * DT;
    if (out.told < 0 && LAND.test(now)) out.told = i * DT;
    if (out.round < 0 && now === COME_ROUND) out.round = i * DT;
    if (!m.inLessons()) {
      out.down = i * DT;
      break;
    }
  }
  return out;
}

/** The view turned towards a point at an ordinary hand's rate. */
function lookAt(m: Mission, at: { e: number; n: number; h: number }): void {
  const g = m.gull;
  const eye = g.eye();
  const yaw = Math.atan2(at.e - eye.e, at.n - eye.n) - g.yaw;
  const pitch = Math.atan2(at.h - eye.h, Math.max(Math.hypot(at.e - eye.e, at.n - eye.n), 0.1)) - g.pitch;
  const r = 2 * DT;
  g.look(Math.max(-r, Math.min(r, Math.atan2(Math.sin(yaw), Math.cos(yaw)))), Math.max(-r, Math.min(r, pitch)));
}

describe('File 1, the first landing: however long {flap} was held (O-128 1a)', () => {
  for (const looks of [false, true]) {
    for (const hold of HOLDS) {
      it(`{flap} for ${hold} s, ${looks ? 'looking about' : 'not looking'}: told to land within 3 s of the reach, and to come round once over`, () => {
        const f = fly(hold, looks, false, 14);
        if (process.env['TABLE']) process.stderr.write(`ROW ${hold} ${looks} reach ${f.reach.toFixed(1)} told +${(f.told - f.reach).toFixed(2)} round ${f.round.toFixed(1)}\n`);
        expect(f.reach, 'comes within reach').toBeGreaterThan(0);
        expect(f.told, f.prompts.join(' | ')).toBeGreaterThan(0);
        expect(f.told - f.reach).toBeLessThanOrEqual(3);
        // Hands off, it flies on over: then the way back is on the screen, not the lesson it had already passed.
        expect(f.round, f.prompts.join(' | ')).toBeGreaterThan(f.told);
        expect(f.prompts.slice(f.prompts.indexOf(COME_ROUND) + 1)).not.toContain('Hold {forward} to fly faster.');
      }, 120_000);
    }
  }
  for (const looks of [false, true]) {
    for (const hold of HOLDS) {
      it(`{flap} for ${hold} s, ${looks ? 'looking about' : 'not looking'}, then as told: down on the roof`, () => {
        const f = fly(hold, looks, true, 45);
        if (process.env['TABLE']) process.stderr.write(`DOWN ${hold} ${looks} ${f.down.toFixed(1)}  ${f.prompts.join(' | ')}\n`);
        expect(f.down, f.prompts.join(' | ')).toBeGreaterThan(0);
        expect(f.down).toBeLessThan(30);
      }, 120_000);
    }
  }
});
