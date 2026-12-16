# Practice rounds (O-74): built by the lead

The owner, 16 December 2026: "Please enable random testing of SAM missiles against gulls." The brief
(`reports/agents/briefs/volley.md`) was written for an agent; the lead built its first item itself while both agent
places were taken. This is what was built, what others need of it, how it was checked and what was left.

## What changed

- **`src/gull/game/samPractice.ts`** (new): the driver `SamPractice` ('sam' in `World.movers`). A seeded schedule by
  file (`SAM_POLICY`), a run a site (`SamRun`: rest, watch, tracking, away, smoke, stow, empty), the launcher's
  traverse and lift, the round's flight (a boost where the rail pointed, then pursuit at a limited turn while it is
  guided, a burst at its echo or at burn-out), and the practice launcher's missiles as its own movers.
- **`src/gull/game/samPlay.ts`** (new): `SamPlay` (`Mission.sam`). What the radar sees (`radarSees`), what the driver
  is told each step (`watch`), the round met against the world and the gull (`follow`), the plate's line (`cue`), the
  siren, Mother's lines, the tumble and the rung (`onEvent`), the sheet's remark (`remarks`).
- **`src/gull/game/battery.ts`**: one launcher a site is the practice launcher (`Piece.practice`,
  `BatterySite.practice`); its missiles are no longer in `pieceSolids`, so the bake's `battery` list is 365 things,
  not 386. `railAxis` gives a rail's line for any bearing and lift.
- **`src/gull/game/movers.ts`**: `MoverSpec.tilt` (a mover's boxes pitched about its point), `SamEvent` in
  `MoverEvent`.
- **`src/gull/game/mission.ts`**, **`jetsPlay.ts`**, **`helicoptersPlay.ts`**, **`garrisonPlay.ts`**: the mission's
  part and the interlocks both ways (no aircraft, helicopter or gun while the battery is busy, and no practice while
  any of their warnings is up).
- **`src/gull/game/story/common.ts`**: Mother's five lines (`sam.warn`, `sam.hid`, `sam.missed`, `sam.marked`,
  `sam.echo`) and three remarks for the sheet. **`src/gull/game/medals.ts`**: the garrison's Form 9/5, "Notice of
  Target Lost" (`g.sam`), for losing a battery's radar.
- **`src/render/battery/index.ts`**: the practice launcher's turning parts are drawn apart from the site's static
  mesh (`buildPracticeLauncher`, `practiceLaunchers`), under the near level so that a scene without the game still
  shows a whole launcher. **`src/render/dart.ts`**: `DartScene.practiceLaunchers` (marked `// Gull Britannia:`).
- **`src/gull/view/samView.ts`** (new): lays the launcher, hides the rail's round while it is away, draws the round,
  its flame, the smoke it leaves, the smoke at the launcher and the chalk or the spray. **`src/gull/app/game.ts`**:
  the driver, the view, the seed, the plate. **`src/gull/app/sound/recipes.ts`**: `sam_siren`, `sam_launch`,
  `sam_pass`.
- **`docs/1967/sam.md`**: "Practice firings": what the record has (from one reading of the English Wikipedia's
  article on the S-75, each row marked E or A) and why the game's round is not the record.

## What others need

- **The policy** is `SAM_POLICY` by file id: `first` and `every` (seconds, seeded between the two figures), `most`
  (practices a file), `sites`. A file not named has none. `SAM_QUIET_S` is the quiet after a file's lessons.
- **The interlock.** A new hazard asks `m.sam.busy()` before it starts and is named in `SamPlay.allowed()`.
- **The beak's rule.** A gull carrying a thing of the file (`beak.isMission`) is never taken up. A file whose route
  crosses the park's beam empty-beaked, above three degrees and within 360 m of (-292, 812), meets the hazard.
- **The practice launcher** is `site.at[site.practice]`. Its missiles are movers named `sam:<site>:rail-<n>`; rail 0
  is the round that is fired. A change to which launcher practises, or to a launcher's missiles, is a bake of the
  lists.
- **A test that wants a quiet sky** has no driver unless it adds one (the tests' towns add none); on the real game
  set `driver.allowed = false` or reset it with a file that has no policy.

## The rule the player is told

"When the battery's siren sounds, get behind a roof." The radar holds only a flying gull it can see, three degrees and
more over its own horizon. Measured with a flown gull on four seeds each (a probe, not kept): a gull that flies on
(across, away or in a gentle circle) is marked nearly every time, 7.0 s from the warning to the round and two to four
seconds of flight after; a gull that dives to the water at the siren is lost and the battery stands down about 5.5 s
after the warning.

## How it was checked

- `npm run typecheck` and `npm run lint`: clean.
- `tests/gull/samPractice.test.ts`: 20 tests, about 7 s. The schedule by seed and by file; an echo's practice at both
  sites through to the reload; a held gull warned first, fired on no sooner than `TRACK_S` after and the round within
  `MARKED_M`; every reason to stand down; the bake's list without the practice missiles and the driver's movers in
  their place; the rail's solid along `railAxis` at rest and brought round. On the real town: a marked gull tumbles,
  loses its breath and takes one rung with the file going on, and the ladder's top is never reached; going low loses
  the radar and Mother says so; a gull behind the hill, out of reach, under three degrees or carrying a thing of the
  file is not in the beam; the round flies straight on when the gull hides; a gull on its feet is never touched; no
  practice under an aircraft's or a helicopter's warning; Files 1's and 3's ground beyond reach and File 4's roof
  under the horizon; a gull that lands on the practice round fouls the practice; twelve echo rounds (six seeds at each
  site) all burst in the sky at their echo.
- The older tests the change touches, each alone after the bake: `battery` 7, `solids` 24, `sound` 28, `medals` 17,
  `story` 15, `text` 6, `jets` 35, `helicopters` 18, `tankGun` 12, `inns` 6, all passing.
- **The bake** (the lead's, for `main`): the scenery's `battery` list changed (shapes 3 of 25, things 339 of 365), as
  planned. Four single cells changed besides, one each at the Market Inn, the Ship in Dock, the Ship Inn and by the
  market, 0.7 to 1.25 m up at a pub's front: the pubs' work of the same day drew something there and no bake had
  taken it yet.
- **Pictures** (the lead's own, the built game, 960 x 540): the higher preset at the park: the launcher whole at rest,
  laid on a gull held 180 m off at 12 degrees, the round leaving with flame and smoke at the launcher, the chalk
  round the gull (the script's stats: one practice, one round, marked), the rail empty and stowed. The lower preset: the plate
  ("Battery tracking you · get behind a roof · 5 s") over Mother's line in the gull's own view, the round with its
  three red bands and its flame, the smoke in a line from the launcher to the burst, the hill's launcher at rest, and
  under reduced motion the hill's round leaving with no flame and the smoke standing.
- CI on the branch (run 49808812031, the commit with the bake): all 22 jobs passed, the three parts of the unit
  tests, `budget`, `campaign`, `missions`, `medals` and the four accessibility suites among them.

## What is left

- **X-4** (the brief's item 2): the hazards were not measured over twenty starts and no other hazard's policy was
  changed. The practice adds a hazard that is seen and heard in Files 1, 3 and 4 and met in free flight.
- **X-16** (item 3) in part: the practice round's own form is built; the three older hazard medals' reach waits on
  X-4.
- The S-125's figures in the doc are from memory (its article was not read again).
- The battery's older drawing code builds some boxes on left-handed frames (cheeks and fins inside out, unnoticed at
  a gull's distance): not changed here.

## For the owner

- **D118**: which files have practice firings, and how often. Built: free flight every three to five minutes at the
  nearer battery; Files 1, 3 and 4 the park's battery twice at most; none in Files 2, 5, 6 and 7.
- **D119**: what a round costs a gull it marks. Built as an aircraft's strike: a tumble, the beak emptied, the breath
  gone, one rung and never the top one.
