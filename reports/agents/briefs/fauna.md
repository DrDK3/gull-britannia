# Brief: the wildlife of the Dart in June 1967, and every animal already here drawn as well as it can be (agent fauna)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then this brief and what it names.

- Branch: `agent/fauna`. Preview port: 4335. Scratch: the path the lead gives you.
- Decisions you take for the owner: D397 to D402. Build what you recommend and record each as open.
- You bake nothing and commit nothing under `public/geo/`. **Nothing you make may reach the bake** (see "The bake").

## Why

The owner, 26 December 2026, in their own words:

> Please maximise the graphic fidelity of all animals and wildlife in the game; please also add other geographically
> appropriate birds and animals (inclusing cats) - I also want spotter badges for rare finds.

The game today has herring gulls (the player; the flock of `src/gull/game/ambient.ts`; File 7's defector; the gunport
gull), one kind of dog on a lead (`src/render/period/streetDog.ts`, a prop of the crowd) and Comrade Coco the dachshund
(`src/gull/view/dachshund.ts`, File 5). There is no other bird over a harbour that in life has a dozen kinds in view at
once, no cat on any wall, nothing on the mud, nothing in the fields. A second agent (`badges`, after you) will build
the spotter's book and its badges **on the registry you make**: the registry is the first thing you commit and push,
and its shape is in this brief so that both of you can rely on it.

## Part 1 (first, small, pushed within your first hour): the registry

`src/gull/game/wildlife.ts`, DOM-free and deterministic like everything in that directory.

```ts
export type Rarity = 'common' | 'uncommon' | 'rare';
export interface Species {
  id: string;            // 'cormorant', 'cat-tabby', 'kingfisher': stable for ever (the player's book is kept by id)
  name: string;          // as the player reads it: 'Cormorant'. British names of 1967.
  rarity: Rarity;
  note: string;          // one dry line in Mother's or the book's voice, under 140 characters, no key letters
  kind: 'bird' | 'mammal' | 'fish' | 'other';
}
export const SPECIES: readonly Species[];
/** One creature as the view and the book need it. */
export interface Creature {
  id: string; species: string;
  pos: V3; yaw: number;                // metres east, north, height above datum, as the rest of the game
  state: string;                        // 'perched' | 'flying' | 'swimming' | 'walking' | 'sitting' | ... (yours)
  phase: number;                        // for the drawing's cycle (wings, legs), advanced by distance or time
  size: number;                         // metres, nose to tail or wing tip to tip: what the book's "near enough" reads
  seen?: boolean;                       // false while it cannot be seen at all (under water, in a hole)
}
export class Wildlife {
  constructor(input: WildlifeInput);    // the world, the seed, the file's policy, the places
  step(dt: number, ctx: ...): void;     // after the movers, before the gull, as Mission.people is
  readonly creatures: readonly Creature[];
}
```

Keep to these names (`SPECIES`, `Species`, `Rarity`, `Creature`, `Wildlife`, `creatures`, and the fields above); add
what you need. `Mission` owns one (`Mission.wildlife`), in every file and in free flight. Push this part, with a test
that the table's ids are unique and every note is in the rules for the player's text, before you draw anything, and
say in the commit message that the registry is in.

## Part 2: the census, and every animal here drawn as well as it can be (O-112)

List every animal the game draws today (the paragraph above is the lead's list; find the rest), with a picture of each
from 3 m and from 30 m on Balanced and on Smooth, before. Then raise each where it falls short of the best thing near
it in the same picture: silhouette first, then plumage or coat, eye, bill, legs and feet, then how it moves (a walk
that keeps pace with the ground, a head that turns, a preen, a wing stretch, a tail). In particular:

- **The flock** (`ambient.ts`; drawn in `src/gull/view/missionView.ts` from `src/gull/view/gullModel.ts`): every
  gull is the same adult herring gull. In June a third of a flock is brown first- and second-summer birds, and among
  the herring gulls are great black-backed (bigger, black back, on the highest perch), lesser black-backed and
  black-headed gulls (small, chocolate hood, red legs). Give each of the flock's birds a species and an age from its
  own number (the registry's ids), with its size and paint; **change nothing of what the flock does or where**: the
  player's cover counts on it (`companyOf`, `conspicuous.ts`), and the files' scripted flights fly among it.
  **The player's own bird is not yours** (the owner's request O-76, done).
- **The street's dog**: one terrier. Dogs of 1967 (a collie, a labrador, a spaniel, a mongrel) by the holder's own
  number; a tail that moves. It is a prop of the crowd and stays one (no person, bench or dog moves: the crowd's plan
  is solid for its benches and seeded by place).
- **Comrade Coco** was improved for the owner's request O-87: look, and leave her unless something is plainly wrong.

## Part 3: what lived here (O-113)

Research first, briefly (`en.wikipedia.org` is allowed from this machine, one request at a time, two seconds apart, a
generic client name; nothing copied; and `docs/1967/` has the place): what a person on the Embankment, on the river
and on the cliffs by the castle saw in June 1967, and how often. Write it as `docs/1967/wildlife.md`: each species,
where, how common **then** (the peregrine was nearly gone from Devon in 1967 and the little egret had not come; the
cirl bunting and the greater horseshoe bat are South Devon's own), and what is read and what is guessed.

Then build it, the most seen first. The lead's list to start from; yours may differ where the research says so:

- **Cats, which the owner asks for by name.** On walls, window sills, doorsteps, the quays by the crab boats, the
  roofs at night: tabby, black, ginger, black and white, tortoiseshell. A cat watches a gull, crouches and stalks one
  that is on its feet within about 8 m, and springs or swipes inside a metre: a shove, as a townsperson's (never a
  tumble, the beak never emptied, never an incident on the alert ladder). It runs from a dog and from the tank. Named
  cats are rare finds and jokes in the game's voice, three at most: the station cat at Kingswear, the inn's cat at the
  Dolphin (the Resistance's headquarters), the ship's cat on the cruiser's forecastle.
- **Town birds**: feral pigeons and jackdaws on the roofs and towers, house sparrows and starlings in the streets,
  swifts screaming round St Saviour's and swallows and house martins low over the water (a June sky without them is
  empty), a blackbird on a garden wall, a robin. Small birds may be very cheap shapes, but each is a creature with a
  species.
- **The river and the shore**: cormorants and shags drying their wings on the channel marks and the rocks under the
  castle, a grey heron on the mud of the Boat Float and Old Mill Creek at low water, mute swans and mallard, an
  oystercatcher on the foreshore, a rock pipit on the fort's wall, shore crabs on the mud, a mullet's shadow in the
  Boat Float, mackerel breaking the surface in the Range with gulls and gannets over them.
- **The hills**: a buzzard soaring over the woods, a kestrel hovering, rooks and crows on the fields, rabbits on the
  castle's turf, South Devon cattle and sheep in the fields the play area reaches (the hill west of the town and the
  slopes over Kingswear), a horse in a paddock.
- **Rare finds** (for the badges; each in one or two fixed haunts, there only some sittings or some hours, by the
  file's seed): a kingfisher in Old Mill Creek, a peregrine on the castle's cliff, a grey seal off the castle rocks or
  hauled out on a mooring buoy, porpoises or dolphins in the Range, an otter in the creek at dusk, a cirl bunting on a
  hedge above Kingswear, a barn owl at dusk, a fox and a hedgehog in Royal Avenue Gardens at night, a greater
  horseshoe bat over the river in File 6's dark. Twenty-five species or more in all, a quarter of them rare.

**Rules of behaviour.** Every creature answers the gull as the thing itself would (small birds flush at 6 m, pigeons
shuffle aside, a heron lifts off heavily at 15 m, a seal slides in, cattle only look), by a seeded draw from who it is
and where, as the people's answers are (`src/gull/game/townsfolk.ts`: read it; one creature answers at a time). None
is a hazard but the cat. **Nothing the gull can reach is a statue**: it has an idle that moves (the owner, on the
castle's people: "at the moment they are like statues").

**Nothing the gull can fly or walk through.** A bird gets out of the way before the gull arrives. Anything of a
dog's size or more that does not get out of the way (cattle, sheep, a horse, a hauled-out seal) is solid as the
street's people are: a post-shaped mover of a new driver in `World.movers` (`reports/agents/movers.md` has the worked
example; add its kind to `ALIVE_KINDS`, `src/gull/game/movers.ts`, so the landing assist looks through it), the same
on both presets. Say which each species is.

**Where they are is a plan, by place.** Each haunt has its own random stream (`placeRng`,
`src/render/period/streams.ts`), the same on both presets, so a change to one haunt moves nothing elsewhere. A
creature's feet are on what is drawn (`World.footAt`, `standOn`; water birds on the water as it is now; the mud only
when the tide has left it). Nothing stands in a carriageway, on the rails or within 2.6 m of a running road's centre
line, in the tank's sweep, inside a solid, on a perch a file names, or within 6 m of a file's own things. Nothing
soars where the jets fly (44 m over the river's line) or within 30 m of a helicopter's station.

## The files

Wildlife is in every file, as the flock is, but a file is not to be changed by it. `WILDLIFE_POLICY` by file, as
`JET_POLICY` and `GUN_POLICY` are: free flight has everything; in a file no cat springs during the lessons or within
25 m of a keyed point of that file (your scratch directory has `points.json`, 430 keyed points of every file), no
creature takes, moves, hides or eats a file's thing, none draws a guard's eye or makes a fuss a soldier hears, and
none stands where a scripted flight lands. **Every file's pilot must pass as it does today** (`tests/gull/m1pilot`
to `m8pilot`, the strangers, `firststarts1`, `firststarts2`, `openings`): run them before you begin and after each
part, each alone.

## The drawing, and what it may cost

- **One mesh a kind of body, instanced; no new material and no new shader program at the title.** The `gate` suite
  holds the title on Smooth to 56 programs and 55 are used, to 7,730,000 vertices (about 7,470,000 used when you
  start: measure) and to a count of things made. Use a material the scene already compiles (the flock's, the
  figures', or a standard one with vertex colours that shares a program already there), and prove it with the suite.
- **The frame.** `tests/e2e/budget.e2e.cjs` caps draw calls and triangles at fixed views, and **File 6's opening on
  Balanced has about 50,000 triangles to spare** (shadow passes count). Draw a creature only when it is near enough
  to be seen (a small bird beyond 120 m is nothing; a cow is a few triangles at 400 m), cast shadows only from the
  near ones, and keep a near body to a few hundred triangles (a cat, a cormorant) or less (a sparrow). Measure
  `tools/budget.cjs` at the suite's views before you begin and after each part. **Raise no cap**: if one cannot be
  kept, say which, by how much and why, and leave it to the lead.
- **Whatever can be spotted must be drawn, on every preset.** The book will tick a species when the gull has it in
  view within a distance that goes with its `size`; on Smooth a creature inside that distance is drawn like any other.
- Reduced motion: creatures stand, sit or glide; nothing flaps or flashes.
- Night: an eye may shine, nothing else glows. No new light.

## The bake

**The bake takes everything drawn in the fixed scenery as solid.** Your meshes are not fixed scenery: draw them in
groups of the mission's view, name every group in the bake's `SKIP` or `notSolid`
(`src/gull/view/heightCapture.ts`), and add a line to the test that holds the street's meshes to it
(`tests/gull/townsfolk.test.ts`) or one of your own. The lead runs a trial bake when you hand back and it must
change no cell and no list.

## Sound

Nobody building this can hear, and every effect is baked from a model and set by measurement
(`docs/sound/effects.md`). No new sound in this sitting unless it is one of the existing recipes used again; list
what each species wants (a miaow, a heron's croak, swifts' screaming) in your report for a later sitting.

## Rules for every commit

- Game logic in `src/gull/game/` is deterministic and DOM-free: no `Math.random`, no wall clock, `Rng` only.
- British English for the player; dry; no exclamation marks; no key letters; under 140 characters a line. After any
  change to the player's text run `tests/gull/story.test.ts` and `tests/gull/text.test.ts`.
- No real person, firm or brand is named. The jokes are about paperwork and rank, never about Russians as people.
- Free tools and assets only: every model is made in code here; nothing is downloaded.
- Type check, lint, your tests and the ones your change touches, each alone, before every push; look at a picture
  after every change to what is drawn, on Balanced and on Smooth, once on Ultra and once at night.

## Verify and hand back

- `tests/gull/wildlife.test.ts`: the same creatures from the same seed, the same on both presets; every one on its
  footing as drawn, outside every solid, off the roads, the rails and the files' points; each species' answer to the
  gull; the cat's shove (never a tumble, never the beak, never in a file's lessons); the rare finds' haunts and how
  often each is there over a hundred seeds; the solid ones as movers. And the flock: what it does and where is as it
  was, to the number, with species and ages added.
- The files' pilots and strangers as above; `solids`, `townsfolk`, `peopleTown`, `streams`, `tankPatrol`, `jets`,
  `helicopters`, `trains`, `medals`.
- `npm run e2e -- --only budget` and `--only gate`, before and after, with the figures in your report.
- Pictures in `docs/screenshots/fauna/`: the census before and after, every new species near and at its usual
  distance, the harbour from the Embankment with what is now in the air, a cat stalking, the rare finds, Smooth,
  Ultra, night.
- `reports/agents/fauna.md` as `dec14.md` sets out, with: the registry as built (every id, name, rarity and haunt in
  a table: the next agent builds on it), what each species costs, what is read and what is guessed, the paragraph for
  `CLAUDE.md` at its foot, and D397 to D402.

If time runs short: the registry, the flock's species, cats and the ten most seen birds, verified and pushed, are
worth more than thirty species begun.
