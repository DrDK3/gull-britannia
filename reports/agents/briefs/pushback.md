# Brief: the town and the garrison push back in the files (agent pushback)

Read `CLAUDE.md`, then `reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all
of it binds), then in `reports/backlog.md` the rows W-6, Y-2, X-4, X-16 and Y-7 and the decisions D38, D47, D55 and
D146, then `reports/agents/people.md`, `reports/agents/beats.md` (what was tried for File 4's second way out and
for File 1's hazard, and why each was dropped: the patch is in that report), `reports/agents/volley.md`,
`reports/agents/launchers.md`, `reports/agents/walkout.md` and `reports/agents/middles.md` (how a file's beats,
hazards, prompts and tests are made here: copy the shape).

- Branch: `agent/pushback`. Preview port: 4311. Scratch: the path the lead gives you.
- Your ground: the people's answers (`src/gull/game/townsfolk.ts`, `townsfolkPlay.ts`), the hazards' play where a
  file meets one (`garrisonPlay.ts`, `tankPatrol.ts`, `jetsPlay.ts`, `helicoptersPlay.ts`, the batteries' play),
  File 1 and File 4 (`m1.ts`, `m4.ts`, `m4watch.ts` and their story files), the medals' reach (`medals.ts`) and the
  tests of all of them. No scenery, no ground, no bake, no shader and no sound are yours: agent `groundeye` has
  the drawn ground.
- Decision numbers: yours are D163 to D166.

## The owner's words that govern

> "people should act in random (real) ways to a gull approaching them, from running away, to trying to kick them,
> throwing things at them, feeding them, or waving their arms to frighten them."
>
> "I also wanto add random Russian jets from the era flying down the river on a low pass - this introduces the risk
> of bird strikes. Keep the humour, but introduce it as a risk for the gulls."
>
> "Please have tanks attempt to fire at gulls if they are seen."

## Why

All of that is built and is met in free flight. In the files it is hardly met at all: three reviews running have
said that a stranger who plays only the campaign sees the town answer about once in five minutes (one duck a run in
File 1, 2.2 answers in File 5, none in File 6), meets no hazard in sixty starts of Files 1, 3 and 4, and carries
File 4's wheel out for a hundred seconds with no decision to make. The campaign is the game most people will play.
Judge every change by: would a stranger notice it, enjoy it, and still finish the file?

## What to build, in this order

Stop after a whole numbered item, verified and pushed, and say which are not built.

1. **The town answers on the files' own routes** (W-6). First the figures: with the literal stranger
   (`tests/gull/stranger.ts`) on twenty starts of each of Files 1, 3, 5 and 6, count the answers met in the first
   five minutes, by kind, and where on the route each was met. Then raise them where the route already passes
   people: who answers a gull low overhead, on a perch above them or walking by, and from how far (a point, a
   duck, a wave, a shout up at a gull on a lamp cost nothing and are seen); the files' own stages (File 1's quay,
   File 5's gate and deck, File 6's queue). Aim: a stranger meets four to eight answers of at least three kinds in
   File 1's first five minutes and no file has none, with no more than the tests of the first minutes allow
   (`firststarts1.test.ts`, `firststarts2.test.ts`: the busiest 20 s; `ANSWER_GAP_S`, `THIEF_GAP_S`, `FUSS_S`
   stay), and nobody is added, moved or taken away: the people's plan is the same on both presets and its benches
   are baked (`peopleTown.test.ts`, `townsfolk.test.ts`, `streams.test.ts`). A fuss in a soldier's earshot is
   still one incident and must not make any file harder to finish: the literal stranger finishes every file on
   twenty of twenty before and after. Say the figures before and after.
2. **File 1 meets the garrison once** (Y-2, X-4, X-16). Decide it and say so (D163). The lead's recommendation:
   File 1 stays the short, kind file (D47), so its hazard is seen, heard and felt and cannot cost the file: once,
   after the lessons and over the stranger's own route, the tank that already crosses the player's view halts and
   lays its gun with the whole warning (the plate, the whistle, the turret's whine, Mother's line), and its first
   round of the campaign is a ranging shot that is wide by rule (a shove and a remark, never a tumble, never the
   beak emptied); after that round the gun is as live as in free flight. Agent `beats` found that the gun's
   policy alone lays on nobody in File 1 (the tank is near the gull only during the lessons), so this is a beat
   of the file with its own seeded moment, not a retuned policy. If your own play says even that spoils the first
   file, leave it out, say why and close X-4 for File 1. Then the three older hazard medals (chalking, bird
   strike, rotor: `medals.ts`; `medals.test.ts` needs a `CASES` row a medal): say in how many of sixty starts each
   is in a stranger's reach in the files, and whether any should be free flight's alone. Sixty starts of Files 1,
   3 and 4 as the eighth review flew them: how many met a hazard before (none) and after, and how many finished
   (all of them, or the item is not done).
3. **File 4's walk out has a decision in it** (Y-7). Agent `beats` tried a second way past Ilyin and dropped it:
   the literal stranger stepped off the pipe short of the place, rang the plates, and was compromised on five of
   five starts. Either give that way what it lacked (its own way down off the pipe, a lesson that gives way to the
   action, the plan on the screen as "wait" and "go" from the same test the men's eyes use) or build a different
   beat of the boat's own people and place. It never shows "go" while an eye is on the thing
   (`planprompt34.test.ts`), it is lost only in a way the player was told of, and the pilot and the stranger both
   finish twenty of twenty (`m4pilot.ts`, `strangerFinishes34.test.ts`). Say the stranger's time from the wheel to
   the pot before (about 100 s) and after, and what they decided on the way.

## The rules of this ground

- Nothing here changes scenery, ground or a baked list. If you find you need to, stop and say so in your report.
- Game logic is deterministic: `Rng` on the mission's own stream, no wall clock. A hazard's sitting seed is 0
  under a web driver and in tests: a test that wants a hazard forces it, as `jetsFiles.test.ts` does.
- Every line said goes through `Mission.say`, `sayLine` or `sayTurn`; the radio's rule holds (`openings.test.ts`:
  under 12 s of reading waiting). No key letters in text: tokens. British English, dry; Section G never explains
  a joke and uses no exclamation mark; the townspeople and the garrison are human, a bit bored, fond of tea, and
  the joke is never on Russians as people. After any change to player-facing text run
  `npx vitest run tests/gull/story.test.ts tests/gull/text.test.ts`.
- A new sound is not yours to make: use the cues that exist (`src/gull/app/sound/`), and say in your report what
  you would have liked.
- You should not need a browser. If you do, the rule in `dec14.md` holds: one browser on the machine at a time,
  waited for by process name; agent `groundeye` takes pictures all day.
- The long tests are long: run a file's own tests and pilots after each item, and the full `npm test` once before
  you hand back. A test that times out under load is load: run it again alone. A test of the people, the tank or
  the traffic that fails by its own numbers is a fault.

## Hand back

`reports/agents/pushback.md`: what was built and what was not, the figures for each item (of twenty or of sixty,
before and after; answers by kind; times), every new player-facing line, the tests added, and decisions D163 to
D166 with your recommendation for each.
