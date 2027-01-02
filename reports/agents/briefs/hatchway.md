# Brief: File 4 by thumb fails on CI more often than it passes (agent `hatchway`, B-43)

Branch `agent/hatchway`, from `lead/b10`. Port 4620. Decisions D727 to D730 if you need any.

## Why

The browser suite `touch3` (`tests/e2e/touch3.e2e.cjs`, the literal player with two thumbs in `tests/e2e/thumbs.cjs`) plays File 4 at 844×390. On CI it failed three attempts of four on `agent/flock` (run 53207357243), once on `lead/b10` (run 53175043151) and once on `agent/plumage`, always the same way; here it passes. Nothing reaches `main` until every check is green, so every merge now waits on re-runs. B-41 in `reports/backlog.md` is the earlier mend in the same place: read its row first.

## What the logs show (a failing and a passing attempt of run 53207357243)

Failing (job 164769090855), the trail the suite prints:

```
6 s, air at -250.3,1150.4,8.1: Borovsky turns his back on the hatch to take each crate. Watch him from her bow first.
8 s, landing at -222.4,1150.7,4.5:
9 s, feet at -222,1150.8,3.6: Nobody below looks up. Onto the pipe run, to port: hold {forward} to walk.
9 s, feet at -221.4,1150.8,3.7: Along the pipe run to the wireless office: hold {forward} to walk. The pipes are quiet.
18 s, feet at -221.1,1171.8,3.7: Golubev will hear the wheel come off. From the pipe over his desk, {poop} on his log: he takes it aft.
19 s, feet at -221.1,1171.9,3.7: Golubev has not looked at his log yet. Wait: when he does, he takes it aft.
42 s, feet at -228.7,1158.3,4.7:
43 s, feet at -228.7,1158.3,4.7: On foot. Hold {forward} to walk where you look.
48 s, feet at -228.7,1158.3,4.7, no buttons:          (compromised)
```

Passing (job 164784749340): the player watches from the bow, waits for Borovsky's back, goes in by the hatch, and finishes in 155 s. The scan counted 30 rules in every failing run and 28 in both passing ones, so the two flights already differ when Go first comes up.

So there are two flights, chosen by the machine in the first seconds (`start` in `thumbs.cjs` says why it freezes the clock: "a few frames' real time before it, and each run was another flight"; something still gets through). In the failing one the gull comes down straight in the hatch at 8 s, drops on the log at 18 s, is told to wait, and between 19 s and 42 s is 7 m away on its feet at (−228.7, 1158.3, 4.7), outside the pipe run, where it is seen and the file is lost at 48 s.

## What to find, in this order

1. **Make the failing flight happen here, every time.** Find what differs in the first seconds (the player's first look, the first landing, a frame of real time before the freeze, the scan's moment) and force it. Do not go on until you can choose either flight.
2. **Say what happens between 19 s and 42 s.** How does a gull told to wait on the pipe over the desk come to stand at (−228.7, 1158.3, 4.7)? Is it the game (put out, carried, a hop) or the player (`thumbs.cjs` acting on an empty prompt or on "Wait")? Why was the drop not taken aft in 23 s (B-41's `logUnseen`)?
3. **Mend what is at fault, and only that.** If a real player who goes straight in by the hatch and does as the screen says is lost, that is the game's fault: mend it in `src/gull/game/` with a unit test that fails on the old rule (`tests/gull/planprompt34.test.ts`, `m4pilot.ts` on twenty seeds must still pass). If the thumb player did something no screen asked for, mend the player. If the start is not the script's from the first step, mend `start`. More than one may be true.
4. **Prove it.** Both flights finish File 4 here, each three times running; then your branch's CI run with `touch3` green at the first attempt, and re-run that one job twice more (`gh api -X POST repos/DrDK3/gull-britannia/actions/jobs/<id>/rerun`): three of three.

## Rules

- Never loosen a check, lengthen a limit or add a retry to make it pass. The suite must fail if a player who does as told is lost.
- Game logic stays deterministic and DOM-free, with its test. No new dependency. Every player-facing line by `CLAUDE.md`'s rules (no key letters, under 140 characters, Mother's voice).
- One browser at a time on this machine; others share it. Never `playwright install`. The built game is served at the root: `npx vite preview --port 4620 --strictPort`.
- Nobody pushes to `main`. Push only `agent/hatchway`, small and often.
- `.github/workflows/ci.yml` is not to be changed.

## Report (`reports/agents/hatchway.md`)

The cause of each of the two flights; what happened between 19 s and 42 s; what was mended and the test that holds it; the counts of step 4; what is left; a paragraph for `CLAUDE.md` if a rule changed; refused commands, if any (say them; do not ask the lead to run them).
