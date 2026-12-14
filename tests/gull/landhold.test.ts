/**
 * U-2 (the fourth fresh-eyes review): holding {land} must never climb. In free flight's breeze, with the view on a
 * spot 30 to 40 m off and below and {land} held, the gull rose from 15 m to 150 m in 90 s, in both styles: {land} is
 * also the brake, and the brake held into a headwind hung the gull at the wind's speed, where the flare (speed into
 * height) never ran out. Now, while {land} is held (and not {flap}), it rises no more than the flare's metre over the
 * lowest it has been, and with nothing in reach to land on it comes down onto whatever is below.
 *
 * Every wind the game has (free flight's three, each file's own as it starts, File 6's gale), from 15 m and 40 m,
 * at four bearings to the wind, in both styles, over the town and over the river.
 */
import { describe, expect, it } from 'vitest';
import { Mode, type FlightStyle } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';
import { createMission } from '../../src/gull/game/operations';
import { WEATHER_IDS } from '../../src/gull/game/weather';
import { Pilot } from './pilot';
import { realTown } from './realtown';
import { FILE_WATER } from './stranger';

/** The winds: free flight's three weathers and each file's own. */
const WINDS: { name: string; make: () => Mission }[] = [
  ...WEATHER_IDS.map((w) => ({ name: `free ${w}`, make: () => createMission('free', realTown(FILE_WATER.free), 1, w) })),
  ...['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'].map((id) => ({ name: id, make: () => createMission(id, realTown(FILE_WATER[id]), 1) })),
];
/** Over the town (the review's spot, by the station) and over the river off the South Embankment. */
const PLACES = [
  { name: 'town', e: -226, n: 349 },
  { name: 'river', e: -120, n: 330 },
];

interface Held {
  rise: number;
  down: number | undefined;
}

/** Fly level at cruise, then hold {land} with the view on a spot 35 m off along `yaw` and below, for 25 s. */
function holdLand(m: Mission, style: FlightStyle, e: number, n: number, above: number, yaw: number): Held {
  const w = m.world;
  const g = m.gull;
  m.start();
  g.flight = style;
  const ground = Math.max(w.footAt(e, n), w.waterLevel);
  const h0 = ground + above;
  g.spawn({ e, n, h: h0 }, yaw, 0);
  g.setMode(Mode.Air);
  g.launched = true;
  g.airSpeed = 12;
  g.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 };
  g.vel = { e: g.flyDir.e * 12, n: g.flyDir.n * 12, h: 0 };
  const spot = { e: e + Math.sin(yaw) * 35, n: n + Math.cos(yaw) * 35, h: Math.max(w.footAt(e + Math.sin(yaw) * 35, n + Math.cos(yaw) * 35), w.waterLevel) };
  const p = new Pilot(m);
  let top = h0;
  for (let i = 0; i < 25 * 60; i++) {
    p.lookAt(spot, false);
    p.step({ land: true });
    if (g.mode === Mode.Air || g.mode === Mode.Snap) top = Math.max(top, g.pos.h);
    if (g.mode === Mode.Ground || g.mode === Mode.Water) return { rise: top - h0, down: i / 60 };
  }
  return { rise: top - h0, down: undefined };
}

describe('holding {land} (U-2)', () => {
  for (const wind of WINDS)
    it(`never climbs, and comes down within 25 s: ${wind.name}`, () => {
      const bad: string[] = [];
      let worstRise = 0;
      let slowest = 0;
      for (const style of ['steady', 'natural'] as const)
        for (const place of PLACES)
          for (const above of [15, 40])
            for (let k = 0; k < 4; k++) {
              const m = wind.make();
              const spec = m.world.windSpec;
              const from = ((spec?.fromDeg ?? 0) * Math.PI) / 180;
              // Into the wind, across it either way, and with it.
              const yaw = from + (k * Math.PI) / 2;
              const r = holdLand(m, style, place.e, place.n, above, yaw);
              worstRise = Math.max(worstRise, r.rise);
              slowest = Math.max(slowest, r.down ?? Infinity);
              if (r.rise > 1.5 || r.down === undefined) bad.push(`${style} ${place.name} ${above} m, ${k * 90}° off the wind: rose ${r.rise.toFixed(1)} m, down ${r.down?.toFixed(1) ?? 'never'}`);
            }
      if (process.env.FM_REPORT) console.log(`${wind.name}: worst rise ${worstRise.toFixed(2)} m, slowest down ${slowest.toFixed(1)} s`);
      expect(bad).toEqual([]);
    });
});
