/**
 * Round "movers": the river's timetabled boats (the Lower Ferry's floats and their tugs, the Higher Ferry, the
 * passenger ferry, the Dittisham launch, the Totnes boat) as movers (src/gull/game/movers.ts): solid where they are
 * drawn, carrying what stands on them, on both presets the same.
 *
 * The timetable is SailSim's (src/sim/env/traffic.ts RiverTraffic, the same the view drew from before): a pure
 * function of the clock, so the game reads it at the file's own time each step (`epoch0` + the movers' clock ×
 * `rate`, as the controller's epochMs) and the view draws the game's states between the last two steps
 * (`drawnStates`). Each hull floats on the water as it is now; her shape is measured from her drawn model
 * (src/gull/game/moverShapes.json). A cable ferry is double-ended and never turns: she lies along her cables, as the
 * view draws her (src/render/traffic.ts).
 *
 * A file that draws a vessel itself (File 5's floating bridge, File 6's quiet river) leaves her out by her service's
 * name (Mission.hiddenVessels: the mover's group), as the view does.
 */
import type { FerryRoute } from '../../sim/env/ferries';
import type { PierFeature } from '../../sim/env/marinas';
import { RiverTraffic, type VesselState } from '../../sim/env/traffic';
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { shapeFromData, type ShapeData } from './scenery';

export interface RiverTrafficInput {
  /** The geodata's ferry routes (features.ferries). */
  routes: readonly FerryRoute[];
  /** The piers, for where the river boats lie at their landings (as the view's ferryStates). */
  piers?: readonly PierFeature[];
  /** src/gull/game/moverShapes.json: each vessel's shape by her id, the Lower Ferry's tugs by the float's. */
  shapes: { vessels: Readonly<Record<string, ShapeData>>; tugs: Readonly<Record<string, ShapeData>> };
}

interface Hull {
  body: Mover;
  tug?: Mover;
  /** Her cables' bearing, for a cable ferry (she lies along them whichever way she goes). */
  cable?: number;
}

export class RiverMovers implements MoverDriver {
  readonly name = 'river';
  readonly movers: Mover[] = [];
  /** The file's clock: the epoch (ms) at the movers' nought, and how fast the sky runs (Mission.skyRate). */
  epoch0 = 0;
  rate = 1;
  /** The vessels as of the latest step, and the step before (the view draws between them). */
  states: VesselState[] = [];
  private before = new Map<string, VesselState>();
  /** (crew) Whether each vessel is at a slip or away from one, and since when (s, by the timetable): what her people do goes by it (./crew.ts). */
  private readonly spells = new Map<string, { phase: string; at: number }>();
  private now = 0;
  private readonly timetable: RiverTraffic;
  private readonly hulls = new Map<string, Hull>();

  constructor(input: RiverTrafficInput) {
    this.timetable = new RiverTraffic(input.routes, input.piers ? { piers: input.piers } : {});
    for (const f of input.routes) {
      const cable = /Higher Ferry/.test(f.name) && f.route.length >= 2 ? Math.atan2(f.route[f.route.length - 1]![0] - f.route[0]![0], f.route[f.route.length - 1]![1] - f.route[0]![1]) : undefined;
      // (A shuttle runs two units whatever the route says; those never about have no shape and are left out.)
      for (let u = 0; u < Math.max(2, f.units); u++) {
        const id = `${f.name}#${u}`;
        const data = input.shapes.vessels[id];
        if (!data) continue; // a service that never sails in the files' hours (tools/movers-shapes.ts measures those that do)
        const body = new Mover({ id: `river:${id}`, kind: 'ferry', shape: shapeFromData(data), tag: 'vessel', sight: true, group: f.name });
        const t = input.shapes.tugs[id];
        const tug = t ? new Mover({ id: `river:${id}:tug`, kind: 'tug', shape: shapeFromData(t), tag: 'vessel', sight: true, group: f.name }) : undefined;
        this.hulls.set(id, { body, tug, cable });
        this.movers.push(body);
        if (tug) this.movers.push(tug);
      }
    }
    for (const m of this.movers) m.active = false;
  }

  /** The epoch (ms) at a time on the movers' clock. */
  epochAt(t: number): number {
    return this.epoch0 + t * 1000 * this.rate;
  }

  /** Start a file's day: the clock's nought at `epoch0` (ms), its sky running at `rate`; every boat where she is then. */
  reset(epoch0: number, rate = 1, waterLevel = 0, t = 0): void {
    this.epoch0 = epoch0 - t * 1000 * rate;
    this.rate = rate;
    this.spells.clear();
    this.now = this.epochAt(t) / 1000;
    this.place(this.timetable.states(this.epochAt(t)), waterLevel, true);
    this.before = new Map(this.states.map((s) => [s.id, s]));
  }

  step(_dt: number, ctx: MoverContext): void {
    this.before = new Map(this.states.map((s) => [s.id, s]));
    this.now = this.epochAt(ctx.t) / 1000;
    this.place(this.timetable.states(this.epochAt(ctx.t)), ctx.waterLevel, false);
  }

  /** The vessels to draw, between the step before (alpha 0) and now (1): the game's own poses. */
  drawnStates(alpha: number): VesselState[] {
    const t = Math.max(0, Math.min(1, alpha));
    return this.states.map((s) => {
      const a = this.before.get(s.id);
      if (!a || t >= 1 || Math.hypot(s.e - a.e, s.n - a.n) > 4) return s;
      const turn = (x: number, y: number) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * t;
      const tug = s.tug && a.tug ? { e: a.tug.e + (s.tug.e - a.tug.e) * t, n: a.tug.n + (s.tug.n - a.tug.n) * t, heading: turn(a.tug.heading, s.tug.heading) } : s.tug;
      return { ...s, e: a.e + (s.e - a.e) * t, n: a.n + (s.n - a.n) * t, heading: turn(a.heading, s.heading), tug };
    });
  }

  /** (crew) How long she has lain at her slip, or been away from one (s; an hour, if she was when the file began), `alpha` of a step ago. */
  phaseFor(id: string, alpha = 1): number {
    const s = this.spells.get(id);
    return s ? Math.max(0, this.now - s.at - ((1 - alpha) * this.rate) / 60) : 0;
  }

  /** A vessel's movers by her id ('Dartmouth Lower Ferry#0'). */
  hull(id: string): { body: Mover; tug?: Mover } | undefined {
    return this.hulls.get(id);
  }

  private place(states: VesselState[], waterLevel: number, jump: boolean): void {
    this.states = states;
    const seen = new Set<string>();
    for (const s of states) {
      const h = this.hulls.get(s.id);
      if (!h) continue;
      seen.add(s.id);
      const spell = this.spells.get(s.id);
      const about = s.phase === 'berthed' ? 'there' : 'away';
      if (!spell || spell.phase !== about) this.spells.set(s.id, { phase: about, at: jump ? this.now - 3600 : this.now });
      const go = jump || !h.body.active ? h.body.teleport.bind(h.body) : h.body.place.bind(h.body);
      go(s.e, s.n, waterLevel, h.cable ?? s.heading);
      h.body.active = true;
      if (h.tug) {
        if (s.tug) {
          const gt = jump || !h.tug.active ? h.tug.teleport.bind(h.tug) : h.tug.place.bind(h.tug);
          gt(s.tug.e, s.tug.n, waterLevel, s.tug.heading);
        }
        h.tug.active = !!s.tug;
      }
    }
    for (const [id, h] of this.hulls) {
      if (seen.has(id)) continue;
      h.body.active = false;
      if (h.tug) h.tug.active = false;
    }
  }
}
