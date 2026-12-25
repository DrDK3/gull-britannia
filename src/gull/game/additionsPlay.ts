/**
 * (D284) The additions of 1967 in play (their plans: additions67.ts). So far one of them answers the gull: the
 * Premier's bust in Royal Avenue Gardens, which the garrison washes at nine and again at two. A dropping of the
 * operative's own that lands on the bronze itself (his shoulders, his head or his hat: not the plinth, its steps or
 * the chain's posts) is a wash the timetable did not have. The corporal with the clipboard enters it (a toast with the
 * form's number), Mother says one line the first time in a file, and it earns the garrison's form (medals.ts,
 * `g.wash`). It is no incident: nobody at the bust is on duty against gulls, and the alert ladder is not touched. The
 * flock's droppings are not the operative's and are not entered.
 *
 * Deterministic and DOM-free. The bust is found in the world's own scenery (the bake's `additions` list, group
 * 'bust'), so a town without it (a tests' stand-in town, a file that clears its ground) has nothing to hit.
 */
import { BU, BUST } from './additions67';
import type { Mission } from './mission';
import type { V3 } from './world';

/** The form the corporal enters an unscheduled wash on. */
export const FORM_WASH = 'Form 1/3';
/** A hit is on the bronze within this of the bust's axis on the plan (m): his shoulders' half-width and a hand. */
export const ON_HIM_M = BU.shoulders.w + 0.12;
/** He is washed twice a day by the timetable, so the operative's first is the third. */
const WASHES_BY_TIMETABLE = 2;

export class AdditionsPlay {
  readonly stats = { washes: 0 };

  constructor(private readonly m: Mission) {}

  /** The bust's foot (m ODN) as it stands in this world, or undefined where there is no bust. */
  bustFoot(): number | undefined {
    let top = -Infinity;
    for (const s of this.m.world.sceneryNear(BUST.e, BUST.n, 0)) if (s.group === 'bust') top = Math.max(top, s.h1);
    return top > -Infinity ? top - BU.hat : undefined;
  }

  /** A dropping came down on something solid at `at`: on the Premier? `own`: the operative's, not the flock's. */
  splat(at: V3, own: boolean): boolean {
    if (!own || Math.hypot(at.e - BUST.e, at.n - BUST.n) > ON_HIM_M) return false;
    const foot = this.bustFoot();
    // A hit is given at the top of the part it met (World.raycast): his shoulders, head and hat are over the plinth's.
    if (foot === undefined || at.h < foot + BU.top + 0.05) return false;
    const n = ++this.stats.washes;
    if (n === 1) {
      this.m.toast(`The Premier’s bust: incident, gull, one. ${FORM_WASH}. A third wash is ordered`, 'info');
      this.m.sayLine('additions.bust_hit');
    } else {
      this.m.toast(`The Premier’s bust: wash ${n + WASHES_BY_TIMETABLE} of the day. ${FORM_WASH}, continued`, 'info');
    }
    return true;
  }
}
