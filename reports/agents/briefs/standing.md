# Brief: nobody in the town is a statue (agent standing)

Branch `agent/standing`, preview port 4373, decisions D296 to D299. Read `CLAUDE.md` and `reports/agents/briefs/dec14.md` first, then `reports/agents/castlefolk.md` (section 4 is why you exist).

The owner, 24 December 2026 (O-96), in their words:

> In free flight, when entering the castle, I need people to be moving - at the moment they are like statues.

## Why

At the castle the owner had met one man who was literally still, and agent `castlefolk` put ten people on rounds there. It also measured the rest of the town and found the owner's complaint waiting: the street's standing people (about a thousand of them: the crowd, the queues, the sitters, the garrison's pairs, the lookouts, the permit checks, the additions' sellers and players) shift their weight 4 cm over 17 s, swing an arm 2 cm, and turn the head slowly a third of the time. From a gull at 10 m that is four pixels over eight seconds. They read as statues, and the owner flies low over them every time. Walkers walk well (`src/render/gait.ts`); it is the people who stand and sit that this brief is for. This is decision D266, recommended by `castlefolk` and taken up: yes, as a brief of its own.

## What to do, in this order

1. **Measure what is there.** Three or four places a player meets a crowd (the Embankment's benches and deckchairs, the ferry's queue, the market, the kvass barrel's queue and the chess tables in Royal Avenue Gardens, a garrison barrier): pairs of frames a second apart and five seconds apart with the camera still, on Balanced and Smooth, and how many pixels of each standing figure change. Those are your "before".

2. **Give a standing person things to do.** Every so often by the person's own seed (6 to 12 s is `castlefolk`'s suggestion; tune it by eye so a crowd is never in step and never twitching), one of a small repertoire that fits who they are and what they are doing, large enough to be seen from a gull at 25 m:
   - anyone standing: a look round (the head 40 degrees or more each way, the shoulders following a little), a real shift of weight (the pelvis over the other foot, some 12 cm, the free knee easing), a hand to the hat or the hair, a look at a wristwatch, arms folded and unfolded, hands into pockets, rocking on the heels;
   - `chat`: one talks with a hand while the other nods, then they change over; a laugh (the shoulders);
   - `hold`: the cup or the cone to the mouth and down again; `fish`: the rod lifted and let down; `lean`: a change of elbow, a look along the rail;
   - `sit` and `lounge`: a page turned, a leg crossed or uncrossed, the head back in the sun, a look up at a gull overhead;
   - a queue: the look past the person in front, the shuffle of weight; a child fidgets more than anyone;
   - the garrison on duty stands stiller than the town, and is bored: a glance at the watch, a boot scuffed, a yawn behind a hand, and straight again when an officer is in the pair. A lookout's `watch` keeps his glasses still.
   Feet stay where the plan put them: every standing person is a solid post where they stand, and `tests/gull/peopleTown.test.ts` holds everyone's feet to the drawn ground. Nothing here is game logic and nothing is solid: it is drawing, and no bake.

3. **How, and what it may cost.** The walk is worked once a person a frame on the CPU and reaches the shader as sixteen numbers in four instance attributes (`gaitInto`, `StreetLife.stepGait`, `iGaitA` to `iGaitD`); for someone standing those sixteen are all nothing, and the band on the bandstand already uses them for its players' poses (`bandGait`, `bandPose`, `src/render/population.ts`). That is the likely road: a standing person's pose worked once a frame and sent the same way, only for people within the near form's reach (60 m; 35 m on Smooth), the far form keeping the cheap movement it has. `CLAUDE.md` says why not the other road: worked a vertex at a time the walk was some eighty sines and square roots a vertex, which a software renderer pays for; and a program has sixteen attribute slots of which the people use fifteen. Whatever you choose:
   - under the reader's "reduce motion" (`peopleIdle`, `src/render/flagMotion.ts`) everybody holds still, each in a natural pose of their own seed, as now;
   - a person answering the gull (`ACT.run` to `shield`), getting up from a seat (`Folk.up`) or walking keeps exactly the movement they have; the idle fades out as they set off and in as they stop, with no jump;
   - anything held turns with its holder (`src/render/period/crowdProps.ts`: the lead mended this for the batteries' crews; cups, cones, rods, papers, field glasses);
   - the movement runs on the people's clock (`peopleTime`), so a frozen script sees a still town and two frames a second apart differ;
   - the same on both presets within reach, and no cap of the `budget` suite is raised (it counts draws and triangles; you add neither). Say what the street's step costs before and after on this machine (a timing of `StreetLife`'s frame work over a minute of free flight on the real town, in a unit probe you delete), and keep the added cost under a tenth of it.

4. **Prove it.** `tests/gull/idle.test.ts` (new): the pose function is pure and deterministic by seed and clock; nobody's feet move; no joint jumps between frames (the rule `tests/gull/gait.test.ts` has for knees); a crowd of fifty is not in step (no two start an act in the same half second more often than chance); under reduced motion nothing moves; someone walking or answering is untouched. Then the "after" pairs of step 1 at the same cameras, with the pixel counts beside the "before", in `docs/screenshots/standing/` (small JPEGs), and one strip of six frames half a second apart of the busiest place so the lead can see it move.

## What binds you

- Everything in `dec14.md`. You bake nothing and nothing of yours should need a bake; if a test says the solid street changed, you have moved somebody: undo it.
- Your ground: `src/render/people.ts`, `src/render/population.ts` (the standing people's frame work only: not the plans, not the streams, not who stands where), `src/render/gait.ts` or a new file beside it, `src/render/period/crowdProps.ts` where a held thing must follow a hand. Mark every edit to vendored code with a `// Gull Britannia:` comment as the files already do.
- Not yours: the castle's people (`src/gull/game/castleFolk.ts`, `src/gull/view/figures.ts`: the cast is another rig), the additions' models and plans (`src/render/additions67/`, `src/gull/game/additions67.ts`: agent `enrich3` is at work there and will choose which act each of its people holds; make every act come to life and its people do), the band (`bandGait`: leave its players theirs), the game's logic.
- These pass before you hand back, each run alone: `tests/gull/gait.test.ts`, `sitting.test.ts`, `people.test.ts`, `peopleTown.test.ts`, `townsfolk.test.ts`, `streams.test.ts`, `folkBand.test.ts`, `lookouts.test.ts`, `platformFolk.test.ts`, `samCrew.test.ts`, `additions.test.ts`, `additionsStreet.test.ts`, `bodies.test.ts`, and `npm run e2e -- --only budget` on both presets. A shader that does not compile fails silently (a town with no people): look at a picture after every shader edit, and grep your picture log for "Shader Error" and "not valid".
- Decisions you take for the owner are D296 to D299: build what you recommend and record each as open in `reports/backlog.md` (rows are single lines; add yours after D295's place, or after the last D row if D290 to D295 are not there yet, and touch no other row).

## Hand back

`reports/agents/standing.md` as `dec14.md` sets out: the repertoire by kind of person, how it is worked and sent, the before and after pixel counts place by place, the street's step's cost before and after, the tests and their results, what the budget suite said on both presets, what still stands too still (and where: the far form, the garrison by design), every `// handoff:`, and anything the owner must decide. Your last commit runs CI: wait for it and say what it said.
