# Brief: File 6's night, three darker versions for the owner to choose from (agent skies, second task; O-131 part 5c; D662)

The owner's message of 29 December is in `reports/agents/briefs/o128-owner.md`, word for word. Yours is **5c**:

> File 6's night. The story hides the gull from a searchlight under a sky that still looks like evening at the start.
> The sun's pace was changed on purpose, so study that decision first. Then show me two or three darker versions that
> keep the gull and the route readable, and let me choose.

**This is a set of pictures and a recommendation, not a change to the game.** The owner chooses; nothing a player
sees changes until they have. Build the versions so that each is one switch (see below), leave the switch on today's
sky, and hand back the pictures.

## The decision to study first

- `src/gull/game/m6.ts`, the comment over `M6_SUN_RATE = 6.5`: the sun's clock ran at the fiction's rate (4) and the
  town at the last train was barely darker than at the gate (the fourth review, rows T-14 and U-11 in
  `reports/backlog.md`); agent `look3` made it run half as fast again (`reports/agents/look3.md`: 2.4 degrees up at
  the start, about −1.8 at the broadcast, −5.6 at 600 s, −6.1 at the last train): "the end of civil twilight: the
  lamps and windows lit, the sky deep blue, the castle and the river's mouth still to be read". Drawing only: the
  guards' dark is `Mission6.darkness` and reads nothing of the sun. Read how the controller turns the file's clock
  into the sun's (`src/gull/app/game.ts`, about line 1032: `sunRate`, `sunLag`, `skyRate`), what the file's story
  says the hour is (22.15 at the gate; `src/gull/game/story/m6.ts`, `docs/story/missions/m6.md`) and what the real
  sun does at Dartmouth on a June evening at that hour (work it out from the game's own sun, `S.sky()` and the
  scene's `sunAt`; say the figure).
- Say plainly what that decision bought and what it left: the file **starts** with the sun still up, and the story
  has a searchlight looking for a gull.
- Since then the sky has a table of light, a moon, lamps that light the town (`reports/agents/cinema.md`), and your
  own moonlit clouds (`MOON_ON_CLOUD`): the means for a readable dark are better than they were on 11 December.

## The versions

Three, each a whole evening for the file (its start, its middle and its end), darker than today in different ways,
so that the choice is a real one. For instance (improve on these): **late dusk** (the sun already under at the gate,
the afterglow low in the north-west, full dark by the broadcast); **moonlight** (night from the start, a moon high
enough to put a path on the river and a rim on the roofs, the town by its lamps and windows); **a dark night under
cloud** (no moon to speak of, the lamps, the windows, the searchlight and the water's sheen do the work). For each:

- the gull must be found at a glance from the chase camera in every frame (measure it: the difference in
  brightness between the bird and the ring of picture round it; say the least over the flight), without an outline
  (the owner had it taken off): moonlight or lamplight on its back, its own pale against the dark, is the truth of
  it;
- **the route must be readable**: from each place the file sends the player, the next place can be picked out (the
  Embankment's lamps, the lit window, the castle against the sky, the Dorothy May's lamp, the chain). Play the
  file's route (`tests/gull/m6pilot.ts` has it; `src/gull/game/m6route.ts`) and take the frame at each leg's start;
- the searchlight reads as a searchlight (a beam in the air, a pool on the roofs) and the dark it searches reads as
  somewhere to hide;
- on Smooth, Balanced and once on Ultra; with the HUD on in two frames (plates at 4.5:1 still, by their own solid
  plates); under mist and under the gale's lid if the file can have them;
- the evening still **moves** (U-11's point): the start and the end must not look the same.

Make each version one value of one switch that only the page can set (a constant table in the file's view of the sky
and a hook on `window.__gull` for your tool, not a setting and not a query a player would meet), default as today.
Nothing in `src/gull/game/` changes but, if you need it, a `sunLag` or a table of the sun's angles the mission
already hands the controller: the guards' dark (`Mission6.darkness`) is not touched, and `tests/gull/m6.test.ts`,
`m6pilot.test.ts`, `m6end.test.ts` and `turns.test.ts` pass as they do today.

## Hand back

Add a section "File 6's night (5c)" to `reports/agents/skies.md`: what the decision of 11 December was and why; the
real sun at that hour; the three versions, each in three sentences; **one sheet a version** (today's beside it:
start, the first climb, the middle, the end; from the player's camera; 960 by 540 frames) plus one sheet of the three
side by side at the start, in `docs/screenshots/night6/`; the gull's least contrast and the route's legs read or
not, by version, in a table; what each costs a frame (count; a darker sky should cost nothing); **your
recommendation and why**. Commit and push on `agent/skies` (merge `origin/lead/b10` first; your clouds are merged by
the lead on `lead/yard` and not yet on `lead/b10`, so keep them on your branch as they are). Your final message: the
three versions in a line each, the table, where the sheets are, your recommendation, tests run, the CI run, anything
refused.
