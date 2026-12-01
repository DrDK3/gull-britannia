/** Free flight: the harbour with nothing to do but fly, perch and poop, in the weather the player chose. */
import { windOf } from './flight/wind';
import { Mode } from './gull';
import { M1_CONDITIONS } from './m1';
import { Mission } from './mission';
import { WEATHERS, weatherWind, type WeatherId } from './weather';
import { v3, type World } from './world';

/** How far in from the edge of the play area the weather slackens (world.windEdge, m). */
const WIND_EDGE = 220;

export class FreeFlight extends Mission {
  /** The weather chosen (undefined: File 1's day, as the older tests fly it). */
  readonly weather?: WeatherId;

  constructor(world: World, weather?: WeatherId, seed = 1) {
    super(world, seed);
    this.weather = weather;
    // handoff: flight. Free flight has Mission 1's day, and its wind (flight/wind.ts), unless a weather was chosen.
    world.setWind(weather ? weatherWind(WEATHERS[weather], seed) : windOf(M1_CONDITIONS, 1));
    world.windEdge = weather ? WIND_EDGE : 0;
  }

  protected setup(): void {
    this.id = 'free';
    this.title = this.weather ? `Free flight: ${WEATHERS[this.weather].name.toLowerCase()}` : 'Free flight';
    // Over the river off the Embankment, heading for the old town.
    this.gull.spawn(v3(-200, 230, 28), -1.75, -0.12);
    this.gull.setMode(Mode.Air);
    this.gull.flyDir = this.gull.lookDir();
    this.gull.airSpeed = 12;
    this.addPerch('station', v3(-277, 372, this.world.cellTop(-277, 372)), 'Station roof');
    this.addPerch('fort', this.world.highestNear(-290, -8.2, 1.5), 'Fort parapet');
  }

  protected override onStart(): void {
    this.music('free');
  }
}
