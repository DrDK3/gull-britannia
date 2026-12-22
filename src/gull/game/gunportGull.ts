/**
 * (finder, Y-1) A gull of the town who lives in the Old Battery: it circles off the battery's face, goes in at the
 * north-east gunport, stands a while on the casemate's floor and comes out again, round and round. It is there to be
 * seen: a stranger at the harbour's mouth who sees a gull go into a hole in a wall may follow it (the eighth review:
 * "a bird going in would do it without words"). Drawn as one of the town's gulls (Mission.ambient); nothing of it is
 * solid, nobody answers it, and it is not company for the conspicuousness rule.
 *
 * Its round is a path in time, read from the mission's clock: deterministic, no state but the wing's phase.
 */
import type { AmbientGull } from './ambient';
import { STAND } from './ambient';
import { EMBRASURES, PASSAGES, PASSAGES_YAW, passageAt } from './passages';
import { v3 } from './world';

/** The round (s): a circle off the face, the glide in, the stand inside, the way out. */
export const GUNPORT_GULL = { circle: 12, inward: 2.6, stand: 8, outward: 3, radius: 18, gate: 20, gateUp: 5, circleUp: 9 } as const;
/** The whole round's length (s). */
export const GUNPORT_GULL_ROUND = GUNPORT_GULL.circle + GUNPORT_GULL.inward + GUNPORT_GULL.stand + GUNPORT_GULL.outward;

const X = EMBRASURES[2]!;
const UC = (X.u0 + X.u1) / 2;
/** Seaward (−i) is to the right of `u` along the face: the compass bearing out of the gunport. */
const OUTWARD = PASSAGES_YAW + Math.PI / 2;

const at = (i: number, h: number) => {
  const [e, n] = passageAt(UC, i);
  return v3(e, n, h);
};

/** Where the gunport's gull is, and what it is doing, `t` seconds into the mission. */
export function gunportGull(t: number, g: AmbientGull = { id: 'gunport-gull', pos: v3(), yaw: 0, airborne: true, flapping: false, flapPhase: 0, calling: false }): AmbientGull {
  const G = GUNPORT_GULL;
  let s = ((t % GUNPORT_GULL_ROUND) + GUNPORT_GULL_ROUND) % GUNPORT_GULL_ROUND;
  const gate = at(-G.gate, PASSAGES.sill + G.gateUp);
  const mouth = at(-0.3, PASSAGES.sill + 0.6);
  const floor = at(PASSAGES.front + 0.9, PASSAGES.floor + STAND);
  const lerp = (a: { e: number; n: number; h: number }, b: { e: number; n: number; h: number }, f: number) => {
    g.pos.e = a.e + (b.e - a.e) * f;
    g.pos.n = a.n + (b.n - a.n) * f;
    g.pos.h = a.h + (b.h - a.h) * f;
  };
  g.walking = false;
  g.calling = false;
  if (s < G.circle) {
    // Round a circle out to sea, the gate on its landward side, climbing over its far side and down to the gate.
    const a = (s / G.circle) * Math.PI * 2;
    const [ce, cn] = passageAt(UC, -G.gate - G.radius);
    const toGate = OUTWARD + Math.PI;
    const b = toGate + a;
    g.pos.e = ce + Math.sin(b) * G.radius;
    g.pos.n = cn + Math.cos(b) * G.radius;
    g.pos.h = gate.h + (G.circleUp - G.gateUp) * Math.sin(a / 2);
    g.yaw = b + Math.PI / 2;
    g.airborne = true;
    g.flapping = s % 4 < 1.2;
    g.bank = 0.35;
    g.pitch = 0;
  } else if ((s -= G.circle) < G.inward) {
    // Gliding in at the gunport, and onto the floor.
    const f = s / G.inward;
    if (f < 0.85) lerp(gate, mouth, f / 0.85);
    else lerp(mouth, floor, (f - 0.85) / 0.15);
    g.yaw = OUTWARD + Math.PI;
    g.airborne = true;
    g.flapping = f > 0.75;
    g.bank = 0;
    g.pitch = -0.15;
  } else if ((s -= G.inward) < G.stand) {
    // Standing inside, looking out; a call halfway.
    lerp(floor, floor, 0);
    g.yaw = OUTWARD;
    g.airborne = false;
    g.flapping = false;
    g.calling = s > G.stand * 0.45 && s < G.stand * 0.45 + 1.2;
  } else {
    s -= G.stand;
    // Out at the gunport, beating, and up to the gate.
    const f = s / G.outward;
    if (f < 0.15) lerp(floor, mouth, f / 0.15);
    else lerp(mouth, gate, (f - 0.15) / 0.85);
    g.yaw = OUTWARD;
    g.airborne = true;
    g.flapping = true;
    g.bank = 0;
    g.pitch = 0.2;
  }
  if (g.flapping) g.flapPhase = (t * 3.2) % 1;
  return g;
}
