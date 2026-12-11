/**
 * Round "garrison": what the garrison's tank does about the gull, carried out by the mission (the driver,
 * tankPatrol.ts, decides; this does it). DOM-free and deterministic.
 *
 * - **Seen**: Mother speaks once a file, the first time the gull is near it. Everything else is the garrison's paperwork.
 * - **A whistle**: the commander blows his whistle at a gull standing in the road. It is only a whistle.
 * - **A shoo**: a gull riding it for a few seconds is waved off it (Gull.shove), never hurt.
 * - **A report**: the commander writes it down. A toast with the form's number; nothing else comes of it.
 * - **A splat**: the gull's droppings on the tank are an incident with a form number.
 */
import { Mode } from './gull';
import type { Mission } from './mission';
import type { GarrisonEvent } from './movers';
import type { TankPatrol } from './tankPatrol';
import type { V3 } from './world';

/** The tank's number, painted on its turret (src/render/period/vehicles.ts). */
export const TANK_NUMBER = '217';
/** The garrison's form for a gull on a vehicle of the garrison, and for what a gull left on one. */
export const FORM_RIDE = 'Form 36-T';
export const FORM_SPLAT = 'Form 36-T(b)';

export class GarrisonPlay {
  readonly stats = { seen: 0, whistles: 0, shooed: 0, reports: 0, splats: 0 };

  constructor(private readonly m: Mission) {}

  get driver(): TankPatrol | undefined {
    return this.m.world.movers.driver<TankPatrol>('garrison');
  }

  onEvent(ev: GarrisonEvent): void {
    const m = this.m;
    switch (ev.what) {
      case 'seen':
        this.stats.seen++;
        m.sfx('whistle', ev.at, -14, 0.8);
        m.sayLineOnce('garrison_seen', 'common.garrison_tank');
        return;
      case 'whistle':
        this.stats.whistles++;
        m.sfx('whistle', ev.at, -4, 1.1);
        if (this.stats.whistles === 1) m.toast(`Tank ${TANK_NUMBER} waits for a gull in the road`, 'info');
        return;
      case 'shoo': {
        const g = m.gull;
        if (g.mode !== Mode.Ground) return;
        if (ev.push) g.shove(ev.push);
        m.sfx('whistle', ev.at, -3, 1.2);
        m.sfx('squawk', g.pos, -6, 1.25);
        this.stats.shooed++;
        return;
      }
      case 'report':
        this.stats.reports++;
        m.toast(`Tank ${TANK_NUMBER} reports a gull aboard. ${FORM_RIDE}, in triplicate`, 'info');
        return;
    }
  }

  /** The gull's droppings came down on (e, n, h): on the tank? */
  splat(at: V3): boolean {
    const d = this.driver;
    if (!d?.splatAt(at)) return false;
    this.stats.splats++;
    if (this.stats.splats === 1) this.m.toast(`Tank ${TANK_NUMBER}: incident, gull, one. ${FORM_SPLAT}. The pigeons are blamed`, 'info');
    return true;
  }
}
