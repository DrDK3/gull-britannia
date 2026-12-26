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
import type { V3, World } from './world';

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
  sp('peregrine', 'Peregrine', 'bird', 'rare', 1.0, 'The castle’s cliff', 'Hardly a pair left in Devon. Do not be the reason it feels better.'),
  sp('grey-seal', 'Grey Seal', 'mammal', 'rare', 2.1, 'The castle rocks and the outer buoy', 'Mistaken for a frogman on three occasions. Has been asked for its papers on two.'),
  sp('porpoise', 'Harbour Porpoise', 'mammal', 'rare', 1.5, 'The Range, off the mouth', 'A small dark back, a puff, and gone. The cruiser has it down as a contact and is still looking.'),
  sp('otter', 'Otter', 'mammal', 'rare', 1.15, 'Old Mill Creek, at dusk', 'A line of bubbles, a flat head, a tail. Works nights and keeps no records. We should all be so good.'),
  sp('cirl-bunting', 'Cirl Bunting', 'bird', 'rare', 0.16, 'A hedge above Kingswear', 'South Devon’s own: yellow, green and a black chin. Seldom seen by anyone who has not brought sandwiches.'),
  sp('barn-owl', 'Barn Owl', 'bird', 'rare', 0.9, 'Rough grass, at dusk', 'White, silent, and has been reported to the garrison as a ghost, a flare and a Colonel.'),
  sp('fox', 'Fox', 'mammal', 'rare', 1.1, 'Royal Avenue Gardens, at night', 'Attends the bandstand after dark. Does not hold with the music.'),
  sp('hedgehog', 'Hedgehog', 'mammal', 'rare', 0.24, 'Royal Avenue Gardens, at night', 'Sounds like a Sergeant looking for his glasses. Is smaller, and finds things.'),
  sp('greater-horseshoe-bat', 'Greater Horseshoe Bat', 'mammal', 'rare', 0.37, 'Over the river, in the dark', 'Navigates by shouting and listening for the answer. The signals section has requested the manual.'),
];

const BY_ID: ReadonlyMap<string, Species> = new Map(SPECIES.map((s) => [s.id, s]));
/** A species by its id (undefined for one the registry has not got). */
export const speciesOf = (id: string): Species | undefined => BY_ID.get(id);

/** One creature as the view and the book need it. */
export interface Creature {
  id: string;
  /** Its species' id (SPECIES). */
  species: string;
  /** Metres east, north, height above datum: its feet, or its middle on the wing and in the water. */
  pos: V3;
  /** Heading (rad, 0 north, clockwise). */
  yaw: number;
  /** 'perched', 'flying', 'swimming', 'walking', 'sitting', … (WildState). */
  state: string;
  /** For the drawing's cycle (wings, legs): cycles, advanced by time or by the ground covered. */
  phase: number;
  /** Metres, nose to tail or wing tip to tip as it is now: what the book's "near enough" reads. */
  size: number;
  /** False while it cannot be seen at all (under water, in a hole, not about at this hour). */
  seen?: boolean;
}

export interface WildlifeInput {
  world: World;
  /** The file's seed: who of the rare finds is about this time. */
  seed: number;
  /** The file ('m1' to 'm8', 'free'). */
  file: string;
}

/** What the wildlife is told of the gull in a step. */
export interface WildlifeContext {
  gull: { pos: V3; vel: V3; onFoot: boolean };
}

/** The wildlife about in a file: laid out once when the file is, stepped after the movers and before the gull. */
export class Wildlife {
  protected readonly list: Creature[] = [];

  constructor(readonly input: WildlifeInput) {}

  /** Everything alive in this file, the flock's gulls among them, about or not (`seen`). */
  get creatures(): readonly Creature[] {
    return this.list;
  }

  step(_dt: number, _ctx: WildlifeContext): void {}
}
