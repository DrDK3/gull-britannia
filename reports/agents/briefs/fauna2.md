# Brief: the animals heard where they are seen, and what the first sitting left (agent fauna2)

Read `CLAUDE.md` in full, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand
back: all of it binds; its list of the owner's requests is history), then this brief and what it names.

- Branch: `agent/fauna2`. Preview port: 4335. Scratch: the path the lead gives you.
- Decisions you take for the owner: D418 to D422. Build what you recommend and record each as open.
- You bake nothing and commit nothing under `public/geo/`. Nothing you make may change the bake: every mesh of the
  wildlife is named in `SKIP` (`src/gull/view/heightCapture.ts`), and the lead's trial bake must change no cell and
  no list.

## Why

The owner, 26 December 2026, in their own words:

> Please maximise the graphic fidelity of all animals and wildlife in the game; please also add other
> geographically appropriate birds and animals (inclusing cats) - I also want spotter badges for rare finds.

Agent `fauna` built the wildlife (O-112, O-113: `reports/agents/fauna.md`, and CLAUDE.md's "The wildlife is a
registry, a plan and one mesh": read both, and `docs/1967/wildlife.md`) and it is live. Agent `badges` has the
spotter's book (O-114). This sitting finishes what the first left, in the order below: what a stranger would see is
wrong first, then what was never looked at close to, then the thing nobody has done at all: fifty species and not
one of them makes a sound of its own. The owner said of the sound, earlier (O-80), that it was "repetative", that
"the sounds don't change enough across various parts of land and water" and that bells dominated: CLAUDE.md's "Every
effect is baked from a model" and "A place is heard as what it is, and nothing in a bed goes on for ever" are the
law for part 4, every sentence of them.

## What to do, in this order (a commit for each; push after each)

1. **No beast in a hedge.** The fields' herds (`planHerds`, `src/render/green/placeGreen.ts`) and the field hedges
   (`planHedges`, the same file; a bank 2.6 m across at the foot with the hedge on it to about 2 m, `hedgeShape` in
   `src/render/green/townGreen.ts`) are planned apart, and a cow at (−1279, −744) grazes with its head in a hedge
   bank (the lead's picture; as a box it did the same before). Count first: how many of the plan's animals, and how
   many of the game's 174 (`HERDS`, `src/gull/game/wildlifeHerds.ts`), stand with any of their body within a bank.
   Then: the plan leaves out or moves a spot whose body would reach a bank (the hedges are planned first and the
   herds told of them); the frozen copy is taken again; and a grazing beast does not walk into one (the game needs
   the banks inside the play area for that: a frozen list beside the herds', made the same way and held to the plan
   by a test that fails when the green's plan changes, which today nothing does for `HERDS` either: add it). Proof: a
   test on the real town that walks every beast for ten minutes and finds no body within a bank, and pictures of
   three herds near a hedge, before and after. The herds beyond the play area are the scenery's alone and must be
   clear too.
2. **The cruiser's cat keeps to the deck.** Starshina Vaska's haunt stands on a "mark" (the top of something
   afloat: `spotHeight`, `src/gull/game/wildlifeHabits.ts`), and of the spots it finds it takes the highest, which
   on the cruiser is as readily a gun barrel as the forecastle (the first sitting's own picture has the cat sitting
   on a barrel). A cat stands on something at least as broad as itself: say so in the haunt (a footing that asks for
   the same top a cat's length each way), keep a cormorant on its post as it is, and hold it by a test over forty
   sittings. D-number if you think the barrel should stay as a joke: the lead thinks a deck, a turret's roof or a
   boat's cover is where a ship's cat is found.
3. **What was never seen close to.** The first sitting's report says it: the heron was seen only from a distance;
   no picture worth keeping of the rook, the swift, the house martin or the peregrine on the College's cupola; File
   7's gull at the gunport was not looked at. Take each near to on Balanced and on Smooth (`tools/fauna/shots.cjs`:
   read its header), with the bat in File 6 and the cirl bunting, which the lead has not seen close to either, and
   put right what a stranger would call wrong (a shape, a coat, a leg through the ground, a wing that does not
   fold). The frame has little room: the `budget` suite's roofs view on Smooth was at 3.60 M of 3.65 M triangles by
   the first sitting's count. Measure `budget` and `gate` before and after and raise no cap.
4. **Heard where they are seen.** Today the animals' calls are the places' beds: a jackdaw is heard about a tower
   and a cow on the hill whether or not one is in sight (`habitats`, `src/gull/game/soundscape.ts`;
   `src/gull/app/sound/fx/beds.ts`; the calls themselves in `src/gull/app/sound/fx/defs/birds.ts`: sparrow,
   blackbird, wood pigeon, swifts, jackdaw, rook, buzzard, owl, oystercatcher, heron, sheep, cow and more). To do:
   - A creature near the gull is the one that calls. Where a bed would scatter a call of a species that
     `Mission.wildlife` has within hearing, the call comes from that creature's own place (and it is drawn calling:
     a beak that opens, a head thrown up, if its rig can); where none is near, the bed is as it was. No place gets
     louder and none gets busier: the spell rules, the takes and the levels stand.
   - The calls that do not exist, each a one-shot in takes made as that file makes its others, set to a loudness
     and never a loop: the cat's hiss with its swipe (today only the gull squawks) and nothing else from a cat; the
     swan's hiss when the gull comes close on the water; the mallard's quack; the pigeon's coo and the clap of its
     wings as it goes up; the kingfisher's whistle as it passes; the peregrine's scold; the seal's snort; the
     porpoise's puff; the hedgehog's snuffle; the horse's snort; the barn owl's screech (after sunset only); a
     street dog's single bark when the gull lands beside it. Choose which of the rest are worth having; say which
     you left and why.
   - Each new sound has its caption (`recipes.ts`), plain and short, for a player who cannot hear it. These are the
     only words for the player you add: British English, no key letters, no exclamation marks.
   - A sound the player hears often is the one that grates: count how often each new sound plays in ten minutes of
     free flight over the town, the creek and the hill with a `SoundWatch` beside the game, give the table, and cap
     what comes more than about once in 20 s from the same species. Nothing rings; nothing is made louder to be
     richer; the wind bed is the yardstick.
   - Nobody building this can hear. Every level is set by measurement: `tools/measure-sound.cjs`, `npx tsx
     tools/foley/render.ts <dir> scene <name> 60` before and after for the scenes a change touches, and
     `tools/foley/audition.sh` for the journey; `tests/gull/foley.test.ts`, `tests/gull/sound.test.ts` and the
     `sound` browser suite pass.

## Rules for every commit

- The registry's ids are the spotter's book's: add, never rename or remove. A haunt moved or a spot's rule changed
  moves creatures: say which, and run `tests/gull/wildlife.test.ts`, `wildlifeGround.test.ts`, `faunaView.test.ts`
  and, if a haunt on the ground moved, `FAUNA_WRITE=1 npx vitest run tests/gull/wildlifeGround.test.ts`.
- Agent `badges` is at work or has just handed back: `src/gull/game/fieldbook.ts`, `src/gull/ui/FieldBook.tsx`,
  `src/gull/app/progress.ts` and `tests/e2e/book.e2e.cjs` are its files. Merge `lead/b10` before you begin part 2 and
  again before your last run, and keep its tests passing: a creature that changes its haunt may change what the
  book can tick.
- Game logic stays deterministic and DOM-free (`src/gull/game/`: no three.js, no DOM, no `Math.random`, no wall
  clock). What calls, when, is the game's (an event the controller drains, as every other sound); how it sounds is
  the app's.
- No file's flight may change: the flock does what it did (the first sitting's test holds every bird's place over
  40 s of File 1), no creature stands within 25 m of a file's points, and all eight pilots pass.
- Reduced motion: a creature drawn calling does nothing that flashes; it may simply not move.
- No real person, firm or brand; nobody's real cat.

## Verify and hand back

As `dec14.md`. For each part: the counts before and after; the tests you ran, each alone, with their counts and
exit codes; pictures on Balanced and Smooth (and one on Ultra and one after sunset for part 3) in
`docs/screenshots/fauna2/`; for part 4 the table of every new sound (peak, loudness, length, takes), the scenes'
levels before and after, and how often each played in the ten minutes. The `budget`, `gate` and `sound` suites'
figures before and after. What your last commit's CI run said. Then `reports/agents/fauna2.md`: what changed, the
interfaces others need, how it was verified, what is left, D418 to D422, every `// handoff:`, any command that was
refused, and a paragraph for CLAUDE.md at its foot (you do not edit CLAUDE.md).
