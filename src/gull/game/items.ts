/**
 * Things a gull can carry in its beak: food (chips, a pasty, crusts…) and mission papers. One beak slot.
 * DOM-free (src/gull/game is checked by tsconfig.game.json).
 */
import { World, add, scale, v3, type V3 } from './world';

export type ItemKind = 'chip' | 'pasty' | 'crust' | 'fishhead' | 'bun' | 'dispatch' | 'document' | 'worm' | 'crab' | 'sandwich' | 'tin' | 'annex' | 'lid' | 'wheel' | 'potato' | 'film' | 'warrant' | 'mackerel' | 'sugar' | 'biscuit' | 'chips' | 'dossier' | 'carbon' | 'salmon' | 'loaf' | 'sausages' | 'glass' | 'knight' | 'cone' | 'minute' | 'binoculars' | 'mug' | 'draughtsman' | 'ticket' | 'paper_boat';

/** Taken: gone for good with someone who is not a guard (the courier has his dispatch back). */
export const ItemState = { Placed: 0, Held: 1, Loose: 2, CarriedByGuard: 3, Delivered: 4, Consumed: 5, Taken: 6 } as const;
export type ItemStateId = (typeof ItemState)[keyof typeof ItemState];

/**
 * `mission`: papers and the like (carried, delivered, never eaten). `shiny`: catches a spotter's eye (spotter.ts).
 * A kind with neither `food` nor `mission` is a thing: it can be carried and dropped, not eaten. `carried`: what the
 * status plate calls a file's thing in the beak when it is not paper ("carrying a tin"; without it, "carrying papers").
 */
export const ITEM_KINDS: Record<ItemKind, { name: string; food?: number; bonus?: number; bonusName?: string; mission?: boolean; shiny?: boolean; heavy?: boolean; plural?: boolean; carried?: string; heldScale: number }> = {
  chip: { name: 'Chip', food: 15, bonus: 25, bonusName: 'Chip bonus', heldScale: 1.3 },
  pasty: { name: 'Pasty', food: 30, bonus: 60, bonusName: 'Pasty bonus', heldScale: 0.75 },
  crust: { name: 'Bread crust', food: 6, heldScale: 1 },
  fishhead: { name: 'Mackerel head', food: 10, heldScale: 0.9 },
  bun: { name: 'Saffron bun', food: 12, heldScale: 0.8 },
  dispatch: { name: 'Courier’s dispatch', mission: true, heldScale: 0.55 },
  document: { name: 'Inspection Order', mission: true, heldScale: 0.5 },
  worm: { name: 'Lugworm', food: 8, heldScale: 1 },
  crab: { name: 'Shore crab', food: 14, bonus: 20, bonusName: 'Crab bonus', heldScale: 0.8 },
  sandwich: { name: 'Photographer’s sandwich', food: 25, bonus: 45, bonusName: 'Sandwich bonus', heldScale: 0.7 },
  tin: { name: 'Tobacco tin', mission: true, carried: 'a tin', heldScale: 0.6 },
  annex: { name: 'Annex A', mission: true, heldScale: 0.5 },
  lid: { name: 'Sardine-tin lid', shiny: true, heldScale: 0.7 },
  // File 4: a brass wheel from S-197's cipher machine (heavy: walked, or hopped, or flown slowly), and a potato.
  wheel: { name: 'Cipher wheel', mission: true, heavy: true, carried: 'a cipher wheel', heldScale: 0.75 },
  potato: { name: 'Potato', food: 10, bonus: 15, bonusName: 'Soviet Navy potato', heldScale: 0.8 },
  // File 5: the week's post to Rostock, on microfilm, in a brass canister on a dachshund's collar.
  film: { name: 'Microfilm canister', mission: true, shiny: true, carried: 'a canister', heldScale: 0.9 },
  // File 6: Private Borovsky's leave warrant, signed by the Marshal, from the Colonel's in-tray.
  // (W-1: named 'Leave warrant', its prompts read as orders: "Leave warrant nearby", "Set down leave warrant".)
  warrant: { name: 'Warrant', mission: true, heldScale: 0.5 },
  // File 1: a mackerel left on the Dorothy May's pot by a friend (lunch, if lunch is wanted), and the field kitchen's
  // sugar (a thing: carried, not eaten).
  mackerel: { name: 'Mackerel', food: 30, bonus: 40, bonusName: 'From a friend', heldScale: 0.7 },
  sugar: { name: 'Sugar bowl', heldScale: 0.7 },
  // handoff: (people) a tea biscuit, shared by the garrison off duty.
  biscuit: { name: 'Tea biscuit', food: 8, heldScale: 0.9 },
  // File 7: Mr Tozer's chips, in a page of the tide table, for a gull of the Baltic Fleet (the file's own: carried and
  // given, never eaten by the one who carries them).
  chips: { name: 'Chips in newspaper', mission: true, plural: true, carried: 'chips in newspaper', heldScale: 0.8 },
  // File 8: the garrison's file on the operative, in a buff folder tied with string, from the archivist's table.
  dossier: { name: 'File', mission: true, heldScale: 0.5 },
  // (sitting, D174) File 1's second sitting: the courier's own copy of his dispatch.
  carbon: { name: 'Carbon copy', mission: true, heldScale: 0.55 },
  // (sitting2) File 2's second sitting: the garrison's one pair of field glasses, signed for between two sentries.
  binoculars: { name: 'Field glasses', mission: true, plural: true, carried: 'field glasses', heldScale: 0.8 },
  // File 9: Private Kulik's one mug, with his tea in it (put in his dinghy, so that he goes in after it).
  mug: { name: 'Tin mug', mission: true, carried: 'a mug of tea', heldScale: 0.75 },
  // (enrich3) What the additions of 1967 have that a gull might want (additions67.ts ADDITION_THINGS): three to eat, and
  // two that are things (carried, not eaten).
  salmon: { name: 'Salmon', food: 30, heldScale: 0.85 },
  loaf: { name: 'Black loaf', food: 20, heldScale: 0.8 },
  sausages: { name: 'Sausages', food: 25, plural: true, heldScale: 0.85 },
  glass: { name: 'Glass of kvass', heldScale: 0.9 },
  knight: { name: 'White knight', heldScale: 1.15 },
  // (orders, O-117) The day's paper, in free flight: from the Dolphin's back roof to the day's dead drop (free.ts).
  minute: { name: 'Folded paper', mission: true, carried: 'a folded paper', heldScale: 0.5 },
  cone: { name: 'Ice-cream cone', food: 15, heldScale: 0.95 },
  // (cove, O-130) What there is to take in Bayard's Cove in free flight (cove.ts).
  draughtsman: { name: 'Red draughtsman', heldScale: 1.1 },
  ticket: { name: 'Impound ticket', heldScale: 0.9 },
  paper_boat: { name: 'Paper boat', heldScale: 0.6 },
};

export class Item {
  readonly kind: ItemKind;
  readonly name: string;
  readonly isMission: boolean;
  /** What the status plate calls it in the beak (ITEM_KINDS.carried): "papers" unless the kind says. */
  readonly carried: string;
  readonly isFood: boolean;
  /** Catches the light: a spotter's glass goes to it (spotter.ts). */
  readonly shiny: boolean;
  /** Heavy: it weighs the gull down (File 4's wheel; the mission decides how). */
  readonly heavy: boolean;
  /** (seventh, X-12) Its name is plural ("Chips in newspaper"): a line about it says "go", not "goes". */
  readonly plural: boolean;
  readonly food: number;
  readonly bonus: number;
  readonly bonusName: string;
  readonly heldScale: number;
  state: ItemStateId = ItemState.Placed;
  pos: V3;
  yaw: number;
  readonly home: { pos: V3; yaw: number };
  vel: V3 = v3();
  spin = 0;
  onWater = false;
  timesDropped = 0;
  /** Somebody minds this (a pasty on its sill): a gull at it, or just away with it, is thieving. */
  watched = false;
  /** Something has been put on top of it: the first pull knocks that off, noisily; the second takes it. */
  covered = false;
  /** Out of reach for now (a tin in a pot with its lid down): it cannot be taken until the mission says so. */
  locked = false;
  /** (enrich3) While it lies where it was first put, the scenery's own model of it is what is drawn (additionsPlay.ts). */
  inScenery = false;
  /**
   * (O-105) A townsperson tossed it and it lies where it fell (townsfolkPlay.ts). It plays as any food does; the view
   * draws it so that it is seen: scattered, no smaller to the eye for being further off, with a glint (view/items.ts).
   */
  tossed = false;
  /** handoff: m5. Nobody tidies it away when it lies loose (File 5's wheel and film: their home is on a moving ferry). */
  untidied = false;
  /** Where it was taken from, for the HUD ("the clerk's chips"). */
  sourceLabel: string;
  /** Seconds since the start (for bobbing on the water). */
  private t = 0;

  constructor(
    readonly id: string,
    kind: ItemKind,
    pos: V3,
    yaw = 0,
    sourceLabel = '',
  ) {
    const k = ITEM_KINDS[kind];
    this.kind = kind;
    this.name = k.name;
    this.isMission = !!k.mission;
    this.carried = k.carried ?? 'papers';
    this.isFood = !k.mission && k.food !== undefined;
    this.shiny = !!k.shiny;
    this.heavy = !!k.heavy;
    this.plural = !!k.plural;
    this.food = k.food ?? 0;
    this.bonus = k.bonus ?? 0;
    this.bonusName = k.bonusName ?? '';
    this.heldScale = k.heldScale;
    this.pos = { ...pos };
    this.yaw = yaw;
    this.home = { pos: { ...pos }, yaw };
    this.sourceLabel = sourceLabel;
  }

  isGrabbable(): boolean {
    return (this.state === ItemState.Placed || this.state === ItemState.Loose) && !this.locked;
  }

  hold(): void {
    this.state = ItemState.Held;
    this.onWater = false;
    this.vel = v3();
  }

  drop(vel: V3 = v3()): void {
    this.state = ItemState.Loose;
    this.vel = { ...vel };
    this.spin = (Math.sin(this.timesDropped * 12.9898 + this.pos.e) * 0.5) * 12;
    this.timesDropped++;
  }

  pickUpByGuard(): void {
    this.state = ItemState.CarriedByGuard;
    this.covered = false;
  }

  /** Someone who is not a guard walks off with it: the mission moves it with him from here on. */
  take(): void {
    this.state = ItemState.Taken;
    this.covered = false;
    this.onWater = false;
    this.vel = v3();
  }

  placeHome(): void {
    this.state = ItemState.Placed;
    this.onWater = false;
    this.pos = { ...this.home.pos };
    this.yaw = this.home.yaw;
    this.vel = v3();
  }

  consume(): void {
    this.state = ItemState.Consumed;
  }

  deliverTo(p: V3): void {
    this.state = ItemState.Delivered;
    this.pos = { ...p };
    this.vel = v3();
  }

  /** Loose items fall, slide to a stop and float; held ones follow `follow` (the beak or a hand). */
  step(dt: number, world: World, follow?: { pos: V3; yaw: number }): void {
    this.t += dt;
    if (this.state === ItemState.Held || this.state === ItemState.CarriedByGuard) {
      if (follow) {
        this.pos = { ...follow.pos };
        this.yaw = follow.yaw;
      }
      return;
    }
    if (this.state !== ItemState.Loose) return;
    if (this.onWater) {
      this.pos.h = world.waterLevel + 0.04 + Math.sin(this.t * 1.8) * 0.04;
      this.yaw += dt * 0.2;
      return;
    }
    if (this.vel.e === 0 && this.vel.n === 0 && this.vel.h === 0) {
      // Resting: check the ground is still there (a boat may have moved on).
      const s = world.supportUnder(this.pos, 0.02, 0.3);
      if (this.pos.h - s.h > 0.1) this.vel = v3(0, 0, -0.1);
      return;
    }
    this.vel.h -= 9.8 * dt;
    this.vel.e = moveToward(this.vel.e, 0, 1.5 * dt);
    this.vel.n = moveToward(this.vel.n, 0, 1.5 * dt);
    const from = add(this.pos, v3(0, 0, 0.05));
    const to = add(this.pos, scale(this.vel, dt));
    const hit = world.raycast(from, to);
    if (hit) {
      this.pos = add(hit.point, v3(0, 0, hit.water ? 0 : 0.02));
      this.onWater = hit.water;
      this.vel = v3();
      return;
    }
    this.pos = to;
    this.yaw += this.spin * dt;
    if (this.pos.h < world.waterLevel - 3) {
      this.pos.h = world.waterLevel;
      this.onWater = true;
      this.vel = v3();
    }
  }
}

function moveToward(a: number, b: number, d: number): number {
  return Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d;
}
