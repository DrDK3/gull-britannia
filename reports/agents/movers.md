# Round "movers": what moves is solid (DRAFT, kept up to date as the work goes)

Owner, 10 December 2026: "Moving traffic, walkers and ferries under way should be solid." and "Moorings, boats should
change with the stream." Branch `agent/movers`.

## The design chosen

**One home for everything that moves: `src/gull/game/movers.ts`** (pure, deterministic, no three.js, no DOM).

- A `Mover` is one solid thing that moves: `id`, `kind`, a `Shape` in its own frame (the same kind of shape the
  scenery's solids use, `src/gull/game/scenery.ts`, measured from the drawn model), its `pose` now and `prev` (the
  step before), `vel`, `active` (about at all: drawn and solid), `hidden` (a file draws its own), a plan `radius`,
  and its `platform` (so that whatever stands on it is carried, as on File 5's ferry).
- A `MoverDriver` owns movers and sets each one's pose in `step(dt, ctx)`. `ctx` gives the movers' clock, the water
  level and the gull (where, and whether on its feet or afloat), and `emit` for a horn.
- `World.movers` (a `Movers`) holds the drivers. `Mission.step` steps it after `World.tick` and before the gull. Its
  solids join the scenery's in `World.sceneryNear` and `World.sceneryAlong`, so collision, standing, sight lines,
  drops (`raycast`, with the mover's motion ahead taken into account) and the chase camera (`solidAt`, which already
  read `sceneryNear`) all meet a mover where its pose says, with no new code paths in those callers.
- Cost: only movers whose plan circle comes within reach of a query are looked at, and a mover's solids are worked
  out for its pose only when something first asks in a step (in place, no allocation).
- Carrying: each mover's `platform` is in `world.platforms`; `Movers.step` sets its `delta`, `turn` (about where it
  was) and `vel` from the pose change, so `Gull.riding`, `World.carried` and `Mission.carryOnPlatforms` work as they
  did for File 5. A move of more than `JUMP_M` (4 m) in a step is a jump (a new trip) and carries nothing.
- Nobody is pinned: after the gull's step, `Mission.freeFromMovers` looks for a gull caught well inside a mover's
  solid and puts it up into the air above it, going the mover's way.

## Interface for the rounds to come

To add a new kind of mover (a train, a tank, a person):

```ts
class Trains implements MoverDriver {
  readonly name = 'trains';
  readonly dmu = new Mover({ id: 'dmu', kind: 'train', shape: DMU_SHAPE, tag: 'train', sight: true });
  readonly movers = [this.dmu];
  step(dt: number, ctx: MoverContext): void {
    const p = timetablePoint(ctx.t); // a pure function of the clock, or state stepped here
    if (!p) { this.dmu.active = false; return; }
    this.dmu.active = true;
    this.dmu.place(p.e, p.n, p.h, p.heading, p.pitch);
  }
}
world.movers.add(new Trains());
// The view: for each mover, draw at m.drawn(alpha) (interpolated between steps, as the gull is).
```

## Changed lines in `src/gull/game/gull.ts` (for flight2)

In `step()` only: one line before the mode `switch` (`const rode = ...`) and two after it (a gull leaving a moving
deck takes its velocity). Nothing in the airborne flight, take-off or landing code.

## Done so far

- (a) The framework, `World` and `Mission` hooks, and `tests/gull/movers.test.ts` (8 tests: same poses from the same
  clock; solids where the pose says; a wall to walk into; carried on a roof and off with its speed; turned round on a
  swinging boat; never pinned; drawn between steps; left out for a file that draws its own).

## Next

(b) road vehicles; (c) ferries and river traffic; (d) swinging moorings; (e) walkers.
