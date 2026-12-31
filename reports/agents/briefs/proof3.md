# Brief: the picture, third review (agent proof3)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here), then `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is
history), then `reports/agents/proof.md` (all of it: the second review, its frames, its ranked list of fifteen and
its tables of what a frame costs), then what each sitting since did and left, in `reports/agents/`: `farwood.md`,
`skies.md`, `leads.md`, `vitrine.md`, `limewash.md`, `nearlens.md`, `interiors.md`, `windscreen.md`, `manner.md`,
`goods.md`, `floats.md`, `cove.md` and `night6.md`; then `docs/perf/budget-after.md`, `docs/perf/memory.md` and
`reports/backlog.md` rows O-118, O-130, O-131 and C-23. Then this brief.

- Branch: `agent/proof3`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D687 to D692. Build what you recommend and record each as open.
- The owner's requests this serves: O-118, and the parts of O-130 and O-131 that are about the picture.

## Why

The owner, 26 December 2026, in their own words (O-118; it binds everything drawn from here on):

> From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of
> available free development technologies and practical target hardware. The graphical ambition should be
> comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not
> default to cartoon graphics or generic low-poly scenery simply because they are easier to generate.

And on 29 December, after people had played it (O-130, O-131; the whole message is in
`reports/agents/briefs/o128-owner.md`):

> From above the town can read as an even grey mass, and the white gull can be lost against pale things. Fix both
> without losing truth.

> Interiors. Bring them to the standard of the town outside […] Replace flat, even colour with real materials,
> wear, contact shadow and motivated light from lamps, hatches and windows.

The second review (agent `proof`, 28 and 29 December) ranked fifteen things that still said "computer picture".
Each of its first eleven has since had a sitting or a mend: paths across open ground, aerials and the slip's ribs
(`proof` itself); the far woods (`farwood`); the clouds (`skies`); the roofs a file opens on (`leads`); shop
windows (`vitrine`); the town's paint, the park's lawns and the shore (`limewash`); people beside the lens
(`nearlens`). Beside those the owner asked for, and has, car windows (`windscreen`), people's manners (`manner`),
Kingswear's yard at work (`goods`), a seaplane (`floats`), Bayard's Cove's discoveries (`cove`), four rooms done
again (`interiors`) and File 6 under late dusk (`night6`; the owner chose it, D662). Every one of those agents
looked at its own part and timed its own part against the build before it. Nobody has looked at the whole
picture since 29 December, and nobody has timed the whole. You are that look. You did none of the work and owe
none of it a kind word.

## Part 1: look, and say what a stranger would (commit it before you change a line)

1. **The same frames.** `tools/cinema/frames.cjs` with `tools/cinema/frames.json` (the twenty and the four extras)
   and with `tools/proof/frames.json` (the twelve at a player's distance), on Ultra, Balanced and Smooth, 960×540,
   beside the second review's own pictures (`docs/screenshots/proof/`). For each frame: is it nearer a photograph
   than it was on 29 December, and what now says "computer picture" first, second and third. Where a sitting made
   something worse (a colour that fights its neighbour, a texture that repeats, a surface that glitters, an edge
   that crawls, a thing that is now the only crude thing in a fine frame), say so and name the frame.
2. **Frames of what neither set has**, added to a file of your own beside the twelve (`tools/proof/third.json`), so
   that every later sitting takes them too. On all three presets:
   - the four rooms from the player's own camera, with the gull in the frame: S-197 below decks (File 4), the
     Colonel's office (File 6), the Old Battery (File 6) and the ferry's deck (File 5);
   - File 6 under its dusk at three stops of its route (its opening is in the twenty as `x2_m6_opening`; take the
     queue at the ferry, the chain and the last minute as well);
   - File 9's Start Bay with the periscope in view, and File 7's run beside the cruiser;
   - Bayard's Cove from the fort's wall and from the quay at a gull's eye;
   - Kingswear's yard at work from platform 1, and Noss from the river;
   - the town from straight above at 120 m and at 250 m, at noon and under cloud (the owner's "even grey mass");
   - the gull from the chase camera against a pale wall, against cloud and against the river in low sun (the
     owner's "lost against pale things"): say in each whether the eye finds the gull at once;
   - a parked car from 2 m with its glass towards the camera, and a moving bus as it passes.
3. **In motion.** `tools/proof/motion.cjs` writes the steps of the second review's two flights for `tools/shoot.cjs`,
   a picture every half second: File 1's first minute and thirty seconds along the Embankment. Fly both again, and
   add a walk below decks in File 4 and thirty seconds over the far woods towards the castle, on Balanced: say what pops in, what swims, what changes its level of
   detail in view, and what the eye is pulled to that it should not be. Compare with the second review's two strips.
4. **The interface on it.** With the HUD on, at noon, at File 6's dusk and in a room: is every plate, marker, ring
   and prompt read at a glance over the picture as it is now, and does anything of the page look like another
   game's beside it?
5. **One list for the lead**, ranked by how much of the screen each fault spoils and how often, each with: the
   frames it is seen in; whether it was on the second list (and so which sitting left it) or is new; the remedy;
   what the remedy costs on each preset, measured where you can and reckoned, marked (E), where you cannot; and
   whether it is drawing only or moves something solid (a bake). Write it to be handed to agents: each of its
   first six items should read as the kernel of a brief.

Things that reports and the lead's own record say were left. They are for you to test, not to take on trust, and
some may be nothing: the second list's 9 (the gull from behind in flight), 12 (a door's step, the platform's
slabs, moss that ignores the stones), 14 (no shade under Kingswear's canopy on Balanced and Smooth) and 15; a
crown at 60 to 120 m "still painted softly", and a lone tree or a wood's edge on "a bare pole" (`farwood.md`, §6);
within about 2 m and well aslant, a smear at a thing's edge in a shop window (`vitrine.md`), and no depth in a
window on Smooth (the lead's record of that sitting); gold lines on File 6's first roof on Smooth and pale trunks
at night (the lead's record of `leads` and of `canopy`; neither looked into); dark square patches on the inner
face of Bayard's Cove Fort's wall on Smooth in one picture (`docs/screenshots/secondlook/cove-yard-smooth.jpg`;
not looked into).

## Part 2: what the whole costs now (the lead needs this before the next sitting is sent)

Each sitting since the second review gave its own figure against the build before it (between 0.98 and 1.04 times
a frame, by their reports and the backlog's rows). Nobody has taken the sum, and sums of small figures taken hours
apart prove nothing (`reports/backlog.md`, C-23).

1. `tools/proof/times.cjs` takes two or more builds turn about in one browser. Take today's branch against the
   tree as the second review left it (`main` at 1fccec5, by `git archive` into your scratch directory, built there
   and never pushed), on Smooth and on Balanced, at the twenty frames and the twelve: one number a preset for the
   two days, and the frames that moved most.
2. Where the time goes now on Smooth and on Balanced (`PARTS=tools/proof/parts.js` with the times tool switches
   each part off in the page for a drawing or two):
   the table of the second review's §7 made again, so the two can be read side by side. If one thing costs more
   than a tenth of a frame for less than it shows, say so; if it can be had cheaper with the same picture, do it,
   a commit for each, with the frames before and after.
3. The start: `tools/measure-load.cjs` on both builds, turn about, three runs each; and the heap at the title by
   `tools/memory/heap.cjs` (`docs/perf/memory.md` says how it was measured on 30 December). Report both; mend
   neither unless the cause is plain and the mend small.

## Part 3: mend the first two or three of your list that are nobody's

Whatever your list's head is, if it is drawing only and it can be done whole in what is left of your sitting, it is
yours: a commit for each, the frames before and after on all three presets, the time before and after turn about.
Leave what needs a bake, a new asset or a whole sitting to the list.

## What holds while you do it

- **Three presets, three budgets.** Ultra is the photograph. Balanced is a laptop's built-in graphics. Smooth is a
  telephone and a software renderer: its picture must be the same picture, and nothing new there may cost. The
  `budget` suite caps draw calls and triangles at fixed views and the `gate` suite what the title makes: no cap is
  raised without the figures and the reason in your report.
- **The river binds.** The owner found the river "too shimmery and almost mirror like" (O-94): measure the shimmer
  as `tide.md` did after anything that touches the water, the sky or the tone curve.
- **File 6's dusk is the owner's choice** (D662). You may say what you see in it; you do not relight it.
- **The close camera has rules** (`CLAUDE.md`; `nearlens.md`): a person beside the lens fades, the gull is never
  hidden for more than half a second. A mend of yours keeps them.
- **Nothing solid, nothing moved** in what you mend: the trial bake the lead runs must change no cell and no list.
- **A shader that does not compile fails silently**, and a pixel that is not a number is a black speck on every
  preset (`CLAUDE.md` has both paragraphs): look at a picture after every shader edit.
- **Photographed textures are allowed** (the owner, 27 December: "Use CC0 textures"), from ambientCG and Poly Haven
  only, CC0 only, each entered in `SOURCES.md` and the ledger as `swatch.md` did. Read the ledger for what is
  spent before you add one; a remedy that wants more than a little goes on the list with its size, not into the
  build.
- **Say what you see, not what was meant.** If a sitting's report says a thing was done and the frame says
  otherwise, the frame is right.
- A change outside your own tool files and the files your Part 3 needs is the smallest that will do, marked
  `// handoff:`.

## Verify and hand back

As `dec14.md`. The frames of parts 1 and 2 in `docs/screenshots/proof3/` (JPEG; contact sheets for the sets, pairs
against the second review's for the eight that say most); the list; the tables of time; for anything you changed,
the `budget`, `gate`, `settings`, `launch` and `a11y` suites and the unit tests it reaches, each alone, with counts
and exit codes, and what your last commit's CI run said. Then `reports/agents/proof3.md`: the list in full, the
tables, what you mended and what you tried and took out, D687 to D692, every `// handoff:`, any command that was
refused, and a paragraph for `CLAUDE.md` at its foot if a later sitting needs a new rule (you do not edit
`CLAUDE.md`).
