/**
 * The wildlife of the Dart in June 1967 (the owner, 26 December 2026: "please also add other geographically
 * appropriate birds and animals (inclusing cats) - I also want spotter badges for rare finds"; O-112, O-113).
 *
 * This file is the registry (`SPECIES`: what may be seen, how rare it is and the one line the book has on it) and the
 * population (`Wildlife`: who is about in this file, where, and what each does when a gull comes by). The player's book
 * is kept by a species' `id`: an id is never renamed and never taken out.
 *
 * DOM-free, deterministic: no wall clock, no Math.random.
 */
import { banksBeside, inBank } from './banks';
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { Rng } from './rng';
import { WildCalls, type WildCall } from './wildlifeCalls';
import { findSpot, placeSeed, Wild, type WildContext } from './wildlifeHabits';
import { BANKS, HERDS } from './wildlifeHerds';
import { CAT_CLEAR_M, HAUNTS, KEEP_OFF_FREE_M, KEEP_OFF_M, keeps, RARE, TRAITS, WILDLIFE_POLICY, type Haunt, type Policy } from './wildlifePlan';
import { v3, type V3, type World } from './world';

export type Rarity = 'common' | 'uncommon' | 'rare';
export type Kind = 'bird' | 'mammal' | 'fish' | 'other';

export interface Species {
  /** Stable for ever: the player's book is kept by it. */
  id: string;
  /** As the player reads it: the British name of 1967. */
  name: string;
  rarity: Rarity;
  /** One dry line in the book's voice, under 140 characters, no key letters. */
  note: string;
  kind: Kind;
  /** Where to look, in a few words (the book's hint). */
  haunt: string;
  /** Metres, nose to tail (or wing tip to tip for a bird seen on the wing): what `Creature.size` starts from. */
  size: number;
}

const sp = (id: string, name: string, kind: Kind, rarity: Rarity, size: number, haunt: string, note: string): Species => ({ id, name, rarity, note, kind, haunt, size });

/** Every species the game knows, in the book's order: the gulls, the town, the river, the hills, the cats, the rest. */
export const SPECIES: readonly Species[] = [
  // The gulls: the flock's own (ambient.ts). Each of its birds has one of these and an age.
  sp('herring-gull', 'Herring Gull', 'bird', 'common', 0.6, 'Everywhere there is lunch', 'You are one. So is nearly everybody else. This is the whole basis of the operation.'),
  sp('great-black-backed-gull', 'Great Black-backed Gull', 'bird', 'uncommon', 0.72, 'The highest perch in sight', 'The largest gull there is. It has the best perch because nobody has asked for it back.'),
  sp('lesser-black-backed-gull', 'Lesser Black-backed Gull', 'bird', 'uncommon', 0.55, 'Among the herring gulls', 'Winters in Portugal and will tell you so. Yellow legs, for which there is no allowance.'),
  sp('black-headed-gull', 'Black-headed Gull', 'bird', 'uncommon', 0.38, 'Low over the water', 'Small, and the head is brown. The name was approved by a committee.'),
  // The town.
  sp('pigeon', 'Town Pigeon', 'bird', 'common', 0.33, 'Roofs, ledges, under café tables', 'Lives in the open, eats in public, is never questioned. Study it.'),
  sp('jackdaw', 'Jackdaw', 'bird', 'common', 0.33, 'Chimneys and church towers', 'Pale eye, grey nape, light fingers. Two applications to Section G, both signed with other names.'),
  sp('house-sparrow', 'House Sparrow', 'bird', 'common', 0.15, 'Gutters, quays, crumbs', 'Travels in committees. No meeting has yet been known to reach a decision.'),
  sp('starling', 'Starling', 'bird', 'common', 0.21, 'Lawns and roof ridges', 'Does impressions. One on Higher Street does the Colonel’s telephone.'),
  sp('swift', 'Swift', 'bird', 'common', 0.42, 'Round St Saviour’s tower', 'Eats, sleeps and files its paperwork on the wing. Screams throughout.'),
  sp('swallow', 'Swallow', 'bird', 'common', 0.33, 'Low over the river and the slips', 'Arrives in April from Africa with no papers at all. Nobody has raised it.'),
  sp('house-martin', 'House Martin', 'bird', 'common', 0.28, 'Under the eaves by the water', 'Builds in mud under a private house without permission. White rump, clear conscience.'),
  sp('blackbird', 'Blackbird', 'bird', 'common', 0.25, 'Garden walls', 'Sings from the wall at dusk. The garrison logs it as an unlicensed broadcast.'),
  sp('robin', 'Robin', 'bird', 'common', 0.14, 'Gardens and churchyards', 'Will fight anything its own size. Fortunately for the garrison, nothing in it is.'),
  // The river and the shore.
  sp('cormorant', 'Cormorant', 'bird', 'common', 0.9, 'Channel marks, wings out to dry', 'A diving bird whose feathers are not waterproof. It has written to the manufacturer.'),
  sp('shag', 'Shag', 'bird', 'uncommon', 0.72, 'The rocks under the castle', 'A cormorant with a green eye and a smaller chin. It does not care to have the matter discussed.'),
  sp('grey-heron', 'Grey Heron', 'bird', 'uncommon', 0.95, 'The mud, at low water', 'Stands on one leg for an hour and is thought wise. Sentries who do it are put on a charge.'),
  sp('mute-swan', 'Mute Swan', 'bird', 'common', 1.5, 'The Boat Float and the creek', 'Property of the Crown. Nobody has told the swan about the occupation and nobody will volunteer.'),
  sp('mallard', 'Mallard', 'bird', 'common', 0.56, 'The Boat Float', 'The drake has the green head. The duck does the work. The form has one line for both.'),
  sp('oystercatcher', 'Oystercatcher', 'bird', 'uncommon', 0.43, 'The foreshore, at low water', 'Black, white and a carrot. Raises the alarm for everybody and has never seen an oyster.'),
  sp('rock-pipit', 'Rock Pipit', 'bird', 'uncommon', 0.17, 'Bayard’s Cove and the castle rocks', 'Small, brown, streaked, on a rock. The ideal agent, had it any interest.'),
  sp('gannet', 'Gannet', 'bird', 'uncommon', 1.75, 'The Range, over mackerel', 'Enters the water at sixty miles an hour, beak first, for a fish. Section G does not recommend this.'),
  // The hills.
  sp('buzzard', 'Buzzard', 'bird', 'uncommon', 1.25, 'Over the woods, going round', 'Goes round and round and looks very grand. It is looking for worms.'),
  sp('kestrel', 'Kestrel', 'bird', 'uncommon', 0.75, 'Still in the air above rough grass', 'Hangs in one place and watches the grass. The helicopters are said to be copied from it, badly.'),
  sp('rook', 'Rook', 'bird', 'common', 0.46, 'The fields above the town', 'A crow with a bare face and trousers. If there are several, they are rooks and it is a parish meeting.'),
  sp('carrion-crow', 'Carrion Crow', 'bird', 'common', 0.47, 'Fields and the foreshore', 'A rook on its own is a crow. The remainder of the subject is opinion.'),
  // Cats.
  sp('cat-tabby', 'Tabby Cat', 'mammal', 'common', 0.75, 'Walls and quays', 'Believes it owns the wall. The deeds have been checked and it does.'),
  sp('cat-black', 'Black Cat', 'mammal', 'common', 0.75, 'Walls and doorsteps', 'Lucky, or not, by which way it is walking. It is generally walking towards the fish.'),
  sp('cat-ginger', 'Ginger Cat', 'mammal', 'common', 0.78, 'Wherever the sun is', 'One thought at a time, and it is about you.'),
  sp('cat-black-white', 'Black and White Cat', 'mammal', 'common', 0.75, 'Walls by the water', 'In evening dress at all hours. Has not been invited anywhere.'),
  sp('cat-tortoiseshell', 'Tortoiseshell Cat', 'mammal', 'uncommon', 0.72, 'Walls in the old town', 'Three colours, none of them neutral.'),
  sp('cat-station', 'Fares, the Station Cat', 'mammal', 'rare', 0.8, 'Kingswear station', 'On the strength since 1961 at a herring a day. Outranks the porter by eight months.'),
  sp('cat-dolphin', 'Bitters, the Dolphin’s Cat', 'mammal', 'rare', 0.8, 'The Dolphin in Market Street', 'Sleeps on the plotting table at headquarters. Four operations have been planned round her.'),
  sp('cat-ship', 'Starshina Vaska', 'mammal', 'rare', 0.8, 'The cruiser’s forecastle', 'Ship’s cat, petty officer’s rations. The one member of the crew who has never signed for anything.'),
  // The fields.
  sp('south-devon-cattle', 'South Devon Cow', 'mammal', 'common', 2.3, 'The fields above the town', 'The largest breed in the country and the colour of a good biscuit. Has seen a gull before.'),
  sp('sheep', 'Sheep', 'mammal', 'common', 1.2, 'The fields above the town', 'Counted nightly by a Corporal who has never once got to the end.'),
  sp('horse', 'Horse', 'mammal', 'uncommon', 2.4, 'A paddock on the hill', 'Requisitioned in 1964 and returned the same afternoon with a covering letter.'),
  sp('rabbit', 'Rabbit', 'mammal', 'common', 0.42, 'The turf by the castle', 'Extensive tunnels under a military position. The engineers admire the work.'),
  // The shore and the water.
  sp('shore-crab', 'Shore Crab', 'other', 'common', 0.09, 'The mud, when the tide is out', 'Goes sideways, as does most business in the Harbour Office.'),
  sp('grey-mullet', 'Grey Mullet', 'fish', 'uncommon', 0.5, 'A shadow in the Boat Float', 'A long grey shadow by the wall. Nobody has ever caught one and everybody nearly has.'),
  sp('mackerel', 'Mackerel', 'fish', 'uncommon', 0.35, 'Breaking the surface in the Range', 'When the water boils and the gannets come, it is mackerel. It is never good news for the mackerel.'),
  // The rare finds.
  sp('kingfisher', 'Kingfisher', 'bird', 'rare', 0.17, 'Old Mill Creek', 'A blue streak and an argument about whether you saw it. You did. It is entered.'),
  sp('peregrine', 'Peregrine', 'bird', 'rare', 1.0, 'The College’s cupola, or the castle', 'Hardly a pair left in Devon. Do not be the reason it feels better.'),
  sp('grey-seal', 'Grey Seal', 'mammal', 'rare', 2.1, 'The castle rocks and the outer buoy', 'Mistaken for a frogman on three occasions. Has been asked for its papers on two.'),
  sp('porpoise', 'Harbour Porpoise', 'mammal', 'rare', 1.5, 'The Range, off the mouth', 'A small dark back, a puff, and gone. The cruiser has it down as a contact and is still looking.'),
  sp('otter', 'Otter', 'mammal', 'rare', 1.15, 'Old Mill Creek, well up it', 'A line of bubbles, a flat head, a tail. Works nights and keeps no records. We should all be so good.'),
  sp('cirl-bunting', 'Cirl Bunting', 'bird', 'rare', 0.16, 'A hedge above either town', 'South Devon’s own: yellow, green and a black chin. Seldom seen by anyone who has not brought sandwiches.'),
  sp('barn-owl', 'Barn Owl', 'bird', 'rare', 0.9, 'Rough grass above either town', 'White, silent, and has been reported to the garrison as a ghost, a flare and a Colonel.'),
  sp('fox', 'Fox', 'mammal', 'rare', 1.1, 'Rough ground above Sandquay and Kingswear', 'Crosses a field as though it had signed for it. Has never been seen to hurry, or to pay.'),
  sp('hedgehog', 'Hedgehog', 'mammal', 'rare', 0.24, 'The Gardens, or St Saviour’s churchyard', 'Sounds like a Sergeant looking for his glasses. Is smaller, and finds things.'),
  sp('greater-horseshoe-bat', 'Greater Horseshoe Bat', 'mammal', 'rare', 0.37, 'Over the river, in the dark', 'Navigates by shouting and listening for the answer. The signals section has requested the manual.'),
];

const BY_ID: ReadonlyMap<string, Species> = new Map(SPECIES.map((s) => [s.id, s]));
/** A species by its id (undefined for one the registry has not got). */
export const speciesOf = (id: string): Species | undefined => BY_ID.get(id);

/** One creature as the view and the book need it. */
/** How old a gull is: the brown of its first summer, the patchwork of its second, or the grey and white. */
export type GullAge = 'adult' | 'second' | 'first';

/** One of them, as the view draws it and the book reads it. Its species' `id` is `species`. */
export interface Creature {
  id: string;
  /** Its species' id (SPECIES). */
  species: string;
  /** Metres east, north, height above datum: its feet, or its middle on the wing and in the water. */
  pos: V3;
  /** Heading (rad, 0 north, clockwise). */
  yaw: number;
  /** 'perched', 'flying', 'swimming', 'walking', 'sitting', … (wildlifeHabits.ts). */
  state: string;
  /** For the drawing's cycle (wings, legs): cycles, advanced by time or by the ground covered. */
  phase: number;
  /** Metres, nose to tail or wing tip to tip as it is now: what the book's "near enough" reads. */
  size: number;
  /** False while it cannot be seen at all (under water, in a hole, not about at this hour). */
  seen?: boolean;
  /** Its own number, 0 to 1: the coat it has, the cock or the hen. */
  look?: number;
  /** A gull's age. */
  age?: GullAge;
  /** Where its head is turned from its body (rad, to its right). */
  head?: number;
  /** On the wing: nose up and right wing down (rad), and how much it is beating them (0 glides). */
  pitch?: number;
  bank?: number;
  beat?: number;
}

export interface WildlifeInput {
  world: World;
  /** The file's seed: who of the rare finds is about this time. */
  seed: number;
  /** The file ('m1' to 'm8', 'free'); anything else has nobody about. */
  file: string;
  /** The file's own things (its perches, props, people, items): nobody of ours stands by them. */
  keepOff?: readonly V3[];
  /** The file's flock (ambient.ts), whose birds each have a species and an age here. */
  flock?: readonly FlockBird[];
}

/** What this needs of a bird of the flock. */
export interface FlockBird {
  id: string;
  pos: V3;
  yaw: number;
  airborne: boolean;
  behaviour?: string;
  walking?: boolean;
  flapPhase: number;
}

/** What the wildlife is told of the gull in a step. */
export interface WildlifeContext {
  gull: { pos: V3; vel: V3; onFoot: boolean };
  /** The file's lessons are on: no cat stalks. */
  lessons?: boolean;
  /** The sun is down: the barn owl screeches. */
  dark?: boolean;
}

/** Two heights only the real town has: St Saviour's tower and the College's cupola. A stand-in town has no wildlife. */
const TOWN_MARKS = [
  [-411.25, 346, 28.9],
  [-640, 1001, 88.1],
] as const;

/** A gull's species and age from its number: a third are brown birds, one in nine a lesser black-back, one in twelve a black-headed. */
export function gullOf(id: string): { species: string; age: GullAge; look: number } {
  const r = new Rng(placeSeed(id, 0, 0, 7));
  const a = r.next();
  const b = r.next();
  const age: GullAge = a < 0.2 ? 'first' : a < 0.33 ? 'second' : 'adult';
  const species = age !== 'adult' ? 'herring-gull' : b < 0.17 ? 'lesser-black-backed-gull' : b < 0.29 ? 'black-headed-gull' : 'herring-gull';
  return { species, age, look: r.next() };
}

/** Everything further from the gull than this is stepped every FAR_STEP-th step (m). */
const FAR_M = 160;
const FAR_STEP = 6;

/** The wildlife about in a file: laid out once when the file is, stepped after the movers and before the gull. */
export class Wildlife {
  /** Its own creatures, and the flock's as they are seen here (by id). */
  readonly wild: Wild[] = [];
  /** The grazing beasts, which are solid. */
  readonly beasts = new WildBeasts();
  readonly policy: Policy | undefined;
  private list: Creature[] = [];
  private readonly gulls = new Map<string, Creature>();
  private readonly keepCats: readonly V3[];
  private k = 0;
  private hunter?: Wild;
  /** A cat's swipe, for the mission to carry out this step. */
  private push?: V3;
  /** Swipes that told, for the tests. */
  swipes = 0;
  /** What was said in this step, for the mission to send on (wildlifeCalls.ts). */
  calls: readonly WildCall[] = [];
  private readonly voices: WildCalls;

  constructor(readonly input: WildlifeInput) {
    const { world: w, file, seed } = input;
    this.voices = new WildCalls(new Rng(placeSeed('calls', seed, 0, 53)));
    this.keepCats = file === 'free' ? [] : (input.keepOff ?? []);
    this.policy = WILDLIFE_POLICY[file];
    if (this.policy && TOWN_MARKS.every(([e, n, h]) => Math.abs(w.footAt(e, n) - h) < 1.5)) this.settle(w, seed);
    if (input.flock) this.meetFlock(input.flock);
    this.list = [...this.gulls.values(), ...this.wild];
  }

  /** Everything alive in this file, the flock's gulls among them, about or not (`seen`). */
  get creatures(): readonly Creature[] {
    return this.list;
  }

  /**
   * The rare finds turned out afresh for this sitting (the controller, before the file is drawn), as the jets' passes
   * are: which are about today, and at which of their haunts. Everything else alive stays as the file's seed has it.
   */
  turnOut(seed: number): void {
    if (!this.wild.length) return;
    for (let i = this.wild.length - 1; i >= 0; i--) if (this.rare.has(this.wild[i]!)) this.wild.splice(i, 1);
    this.rare.clear();
    this.layRare(seed);
    this.list = [...this.gulls.values(), ...this.wild];
  }
  private readonly rare = new Set<Wild>();

  private layRare(seed: number): void {
    const { light } = this.policy!;
    for (const r of RARE) {
      const rng = new Rng(placeSeed(r.species, seed, 0, 31));
      const about = rng.next() < r.odds;
      const at = r.at.filter((h) => keeps(h.hours, light));
      const n = this.wild.length;
      if (about && at.length) this.lay(at[Math.floor(rng.next() * at.length)]!, seed);
      for (const x of this.wild.slice(n)) this.rare.add(x);
    }
  }

  /** One haunt's creatures, each at a spot of its own. */
  private lay(h: Haunt, seed: number): void {
    const w = this.input.world;
    const free = this.input.file === 'free';
    const off = this.input.keepOff ?? [];
    const keep = free ? KEEP_OFF_FREE_M : KEEP_OFF_M;
    if (!keeps(h.hours, this.policy!.light) || (h.free && !free)) return;
    const spec = speciesOf(h.species)!;
    const trait = TRAITS[h.species]!;
    const rng = new Rng(placeSeed(h.species, h.e, h.n, 977));
    const cat = trait.habit === 'cat';
    const graze = trait.habit === 'graze';
    const clear = (p: V3) => h.on === 'air' || (!graze || !inBank(BANKS, h.species, p.e, p.n)) && !off.some((q) => Math.hypot(q.e - p.e, q.n - p.n) < (cat && !free ? CAT_CLEAR_M : keep) && Math.abs(q.h - p.h) < 12);
    // As many spots as it has creatures and half as many again, so that one put up has somewhere to go.
    const want = trait.habit === 'wheel' ? h.count : trait.habit === 'perch' || trait.habit === 'bolt' ? h.count + Math.max(3, Math.ceil(h.count / 2)) : h.count;
    const spots: V3[] = [];
    const apart = Math.max(0.35, Math.min(3, spec.size * 1.3));
    for (let i = 0; i < want; i++) {
      const p = findSpot(w, h, rng, spots, apart, clear);
      if (p) spots.push(p);
    }
    if (!spots.length) return;
    const used = new Set<number>();
    for (let i = 0; i < Math.min(h.count, spots.length); i++) this.wild.push(new Wild(`${h.species}:${Math.round(h.e)},${Math.round(h.n)}:${i}`, h, spots, i, spec.size, used, seed));
  }

  private settle(w: World, seed: number): void {
    for (const h of HAUNTS) this.lay(h, seed);
    this.layRare(seed);
    for (const a of HERDS) this.beasts.add(new Wild(`${a.species}:${a.e},${a.n}`, { species: a.species, e: a.e, n: a.n, r: 6, count: 1, on: 'ground', hours: 'any' }, [v3(a.e, a.n, w.footAt(a.e, a.n))], 0, speciesOf(a.species)!.size, new Set(), seed), a.yaw);
    for (const x of this.wild) if (x.trait.habit === 'graze') this.beasts.add(x);
    for (const b of this.beasts.wild) if (!this.wild.includes(b)) this.wild.push(b);
    // Each gull of a free flight has its age; the great black-backs and the black-headed are all grown.
    for (const x of this.wild) if (x.species === 'herring-gull') x.age = gullOf(x.id).age;
    this.beasts.world = w;
    if (this.beasts.wild.length) w.movers.add(this.beasts);
  }

  /** The flock's birds, each with its species and age by its own number; the highest that stands about is the great black-back. */
  private meetFlock(flock: readonly FlockBird[]): void {
    const first = this.gulls.size === 0;
    let top: FlockBird | undefined;
    if (first) for (const b of flock) if (!b.airborne && b.behaviour === 'loaf' && (!top || b.pos.h > top.pos.h)) top = b;
    for (const b of flock) {
      if (this.gulls.has(b.id)) continue;
      const g = gullOf(b.id);
      const species = b === top ? 'great-black-backed-gull' : g.species;
      this.gulls.set(b.id, { id: b.id, species, age: b === top ? 'adult' : g.age, look: g.look, pos: b.pos, yaw: b.yaw, state: 'perched', phase: 0, size: speciesOf(species)!.size, seen: true });
    }
  }

  /** The species and age of a bird of the flock (the view's plumage). */
  gull(id: string): Creature | undefined {
    return this.gulls.get(id);
  }

  step(dt: number, ctx: WildlifeContext): void {
    this.push = undefined;
    this.calls = [];
    this.k++;
    this.followFlock();
    if (!this.wild.length) return;
    const w = this.input.world;
    const g = ctx.gull;
    const fears = this.k % 15 === 1 ? (this.fears = fearsOf(w, g.pos)) : this.fears;
    const stalk = this.policy!.cats && !ctx.lessons;
    let swiped: Wild | undefined;
    let now: Wild | undefined;
    const c: WildContext = {
      gull: g,
      dt,
      far: false,
      fears,
      hunter: this.hunter,
      mayStalk: (p) => stalk && !this.keepCats.some((q) => Math.hypot(q.e - p.e, q.n - p.n) < CAT_CLEAR_M),
      shove: (p) => {
        this.push = p;
        this.swipes++;
        swiped = now;
      },
    };
    this.wild.forEach((x, i) => {
      if (x.trait.habit === 'graze') return; // (its driver moves it, with the other movers)
      const d = Math.hypot(x.pos.e - g.pos.e, x.pos.n - g.pos.n);
      c.far = d > FAR_M;
      if (c.far) {
        if ((i + this.k) % FAR_STEP) return;
        c.dt = dt * FAR_STEP;
      } else c.dt = dt;
      now = x;
      x.step(w, c);
    });
    this.hunter = c.hunter;
    this.calls = this.voices.step(this.wild, { dt, gull: g, dark: ctx.dark ?? false, dogs: this.fears.flatMap((f) => (f.dog ? [{ id: f.dog, pos: f.pos }] : [])), swiped });
  }
  private fears: Fear[] = [];

  /** A cat has swiped at the gull this step: which way it goes (m/s), for the mission. */
  get shove(): V3 | undefined {
    return this.push;
  }

  private followFlock(): void {
    const flock = this.input.flock;
    if (!flock) return;
    if (flock.some((b) => !this.gulls.has(b.id))) {
      this.meetFlock(flock);
      this.list = [...this.gulls.values(), ...this.wild];
    }
    for (const c of this.gulls.values()) c.seen = false;
    for (const b of flock) {
      const c = this.gulls.get(b.id)!;
      c.pos = b.pos;
      c.yaw = b.yaw;
      c.state = b.airborne ? 'flying' : b.walking ? 'walking' : 'perched';
      c.phase = b.flapPhase;
      c.seen = true;
    }
  }
}

/** The dogs of the street and the garrison's tank, near the gull. */
interface Fear {
  pos: V3;
  r: number;
  /** A dog, by its mover. */
  dog?: string;
}
function fearsOf(w: World, at: V3): Fear[] {
  const out: Fear[] = [];
  const folk = w.movers.driver('people') as unknown as { folk?: readonly { prop?: string; mover: { id: string; pose: V3; active: boolean } }[] } | undefined;
  for (const f of folk?.folk ?? []) if (f.prop === 'dog' && f.mover.active && Math.hypot(f.mover.pose.e - at.e, f.mover.pose.n - at.n) < 90) out.push({ pos: f.mover.pose, r: 4, dog: f.mover.id });
  const tank = w.movers.driver('garrison');
  for (const m of tank?.movers ?? []) if (m.active) out.push({ pos: m.pose, r: 9 });
  return out;
}

/**
 * The beasts too big to fly or walk through: each a solid that hides nothing from a guard, moved with the other
 * movers (kind 'beast': alive, so no place to land by itself, though a gull may stand on one).
 */
export class WildBeasts implements MoverDriver {
  readonly name = 'wildlife';
  readonly movers: Mover[] = [];
  readonly wild: Wild[] = [];
  world?: World;
  private k = 0;

  add(x: Wild, yaw = x.yaw): void {
    const [l, wd, hh] = x.trait.solid!;
    const s = x.size / l;
    const m = new Mover({ id: `beast:${x.id}`, kind: 'beast', tag: 'beast', sight: false, shape: { boxes: [], posts: [-0.3, 0, 0.3].map((z) => ({ x: 0, z: z * l * s, r: (wd / 2) * s, y0: 0, y1: hh * s })) } });
    x.yaw = yaw;
    x.others = (e, n, self) => this.wild.some((o) => o !== self && Math.hypot(o.pos.e - e, o.pos.n - n) < 1.6);
    x.banks = banksBeside(BANKS, x.home.e, x.home.n);
    m.teleport(x.pos.e, x.pos.n, x.pos.h, x.yaw);
    this.wild.push(x);
    this.movers.push(m);
  }

  step(dt: number, ctx: MoverContext): void {
    const g = ctx.gull;
    if (!g || !this.world) return;
    this.k++;
    const c: WildContext = { gull: { pos: g.pos, vel: g.vel ?? v3(), onFoot: g.onFoot }, dt, far: false, fears: [], mayStalk: () => false, shove: () => {} };
    this.wild.forEach((x, i) => {
      const m = this.movers[i]!;
      const far = Math.hypot(x.pos.e - g.pos.e, x.pos.n - g.pos.n) > FAR_M;
      if (far && (i + this.k) % FAR_STEP) return;
      c.dt = far ? dt * FAR_STEP : dt;
      const was = x.state;
      x.step(this.world!, c);
      if (x.state === 'walking' || was === 'walking') m.place(x.pos.e, x.pos.n, x.pos.h, x.yaw);
    });
  }
}
