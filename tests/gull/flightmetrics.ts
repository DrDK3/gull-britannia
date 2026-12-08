/**
 * Prints the flight laboratory's numbers (tests/gull/flightlab.ts) as a table, one column for each style of flight
 * (gull.ts FlightStyle): `npx tsx tests/gull/flightmetrics.ts`. Run it before and after a change to the flight model;
 * reports/agents/flight.md and reports/agents/steadywing.md keep the columns. tests/gull/flightstyle.test.ts asserts
 * the headline figures for both.
 */
import type { FlightStyle } from '../../src/gull/game/gull';
import { brake, brakeStall, climb, cruise, flapSpeed, glidePolar, snapTurnRate, stall, swoop, takeOff, turn180, wallTest, withFlight } from './flightlab';

const f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : String(x));

function measure(): [string, string][] {
  const rows: [string, string][] = [];
  const row = (k: string, v: string) => rows.push([k, v]);
  const p = glidePolar();
  row('Best glide ratio (view pitch, speed)', `${f(p.best.ratio)}:1 (${f(p.best.pitchDeg)}°, ${f(p.best.speed)} m/s)`);
  row('Slowest sink (view pitch, speed)', `${f(p.minSink.sink, 2)} m/s (${f(p.minSink.pitchDeg)}°, ${f(p.minSink.speed)} m/s)`);
  row('Hands off, view level: speed, sink, ratio', `${f(p.level.speed)} m/s, ${f(p.level.sink, 2)} m/s, ${f(p.level.ratio)}:1`);
  const cr = cruise(-0.15);
  row('Hands off, view 8.6° down (as spawned): speed, sink', `${f(cr.speed)} m/s, ${f(cr.sink, 2)} m/s`);
  const s = stall();
  row('Stall: lowest speed, fastest descent', `${f(s.minSpeed)} m/s, ${f(s.maxSink)} m/s`);
  row('Stall: recovered, time from levelling, height lost', `${s.recovered}, ${f(s.recoverTime, 2)} s, ${f(s.heightLost)} m`);
  const bs = brakeStall();
  row('Brake to a stop, let go: height lost until flying', `${f(bs.heightLost)} m in ${f(bs.time, 2)} s`);
  for (const how of ['sweep', 'look', 'key'] as const) {
    const t = turn180(13, how, { forward: true });
    row(`180° turn at 13 m/s flapping (${how}): time, radius, end speed, bank`, `${f(t.time, 2)} s, ${f(t.radius)} m, ${f(t.endSpeed)} m/s, ${f((t.maxRoll * 180) / Math.PI, 0)}°`);
  }
  for (const how of ['sweep', 'look', 'key'] as const) {
    const t = turn180(11.5, how);
    row(`180° turn at 11.5 m/s hands off (${how}): time, radius, end speed, height`, `${f(t.time, 2)} s, ${f(t.radius)} m, ${f(t.endSpeed)} m/s, ${f(t.heightChange)} m`);
  }
  for (const v of [8, 13, 20, 28]) {
    const t = turn180(v, 'look');
    row(`180° turn hands off from ${v} m/s (look): time, radius, end speed`, `${f(t.time, 2)} s, ${f(t.radius)} m, ${f(t.endSpeed)} m/s`);
  }
  row('Fastest path turn after a 90° flick at 3 m/s / 13 m/s', `${f(snapTurnRate(3), 2)} / ${f(snapTurnRate(13), 2)} rad/s`);
  const sw = swoop();
  row('Swoop (45° dive 2 s, zoom 40°): lost, regained, recovery, top speed', `${f(sw.lost)} m, ${f(sw.regained)} m, ${f(sw.recovery * 100, 0)}%, ${f(sw.topSpeed)} m/s`);
  const sw2 = swoop(60, 3, 50);
  row('Swoop (60° dive 3 s, zoom 50°): lost, regained, recovery, top speed', `${f(sw2.lost)} m, ${f(sw2.regained)} m, ${f(sw2.recovery * 100, 0)}%, ${f(sw2.topSpeed)} m/s`);
  const fs = flapSpeed();
  row('Flap for speed, level: after 3 s from 10 m/s, top speed', `${f(fs.after3)} m/s, ${f(fs.top)} m/s`);
  const c = climb();
  row('Climb: flap for height (view level); flap for speed (view 20° up)', `${f(c.flap, 2)} m/s at ${f(c.flapSpeed)} m/s; ${f(c.forward20, 2)} m/s at ${f(c.forward20Speed)} m/s`);
  const up = cruise(0.35);
  const steep = cruise(0.9);
  row('Hands off, view 20° / 52° up: climb, speed', `${f(-up.sink, 2)} m/s at ${f(up.speed)} m/s; ${f(-steep.sink, 2)} m/s at ${f(steep.speed)} m/s, lowest ${f(steep.minSpeed)} m/s`);
  const b = brake();
  row('Brake from 15 m/s to 4.5: time, distance; sink held; with flap', `${f(b.time, 2)} s, ${f(b.distance)} m; ${f(b.sink, 2)} m/s; ${f(b.hoverSink, 2)} m/s`);
  const to = takeOff();
  row('Take-off, still air: height after 1 s, 2 s; speed', `${f(to.h1)} m, ${f(to.h2)} m; ${f(to.speed)} m/s`);
  const tu = takeOff(8, 0);
  const td = takeOff(8, 180);
  row('Take-off in 8 m/s: into wind / downwind, height after 2 s', `${f(tu.h2)} m / ${f(td.h2)} m`);
  for (const [deg, v] of [[0, 32], [60, 32], [80, 32]] as const) {
    const r = wallTest((deg * Math.PI) / 180, v);
    row(`0.5 m wall at ${v} m/s, ${deg}° off square: furthest past the near face`, `${f(r.beyond, 2)} m (${r.tumbled ? 'tumbled' : 'slid'})`);
  }
  return rows;
}

const styles: FlightStyle[] = ['steady', 'natural'];
const cols = styles.map((st) => withFlight(st, measure));
const w = Math.max(...cols[0]!.map((r) => r[0].length));
console.log(`| ${'Measure'.padEnd(w)} | ${styles.join(' | ')} |`);
console.log(`| ${'---'.padEnd(w)} | ${styles.map(() => '---').join(' | ')} |`);
cols[0]!.forEach(([k], i) => console.log(`| ${k.padEnd(w)} | ${cols.map((c) => c[i]![1]).join(' | ')} |`));
