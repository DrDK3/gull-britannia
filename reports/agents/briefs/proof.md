# Brief: the picture, second review: a proof print (agent proof)

Read `CLAUDE.md` in full ("The picture" at its head is why you are here), then `reports/agents/briefs/dec14.md`
(the rules of the machine, how to verify and hand back: all of it binds; its list of the owner's requests is
history), then `reports/agents/cinema.md` (all of it: the first review, its twenty frames and its ranked list of
twelve), then what each sitting on that list did and left: `patina.md`, `tide.md`, `paving.md`, `swatch.md`,
`canopy.md`, `portrait.md` and `trifles.md` in `reports/agents/`, then `docs/perf/budget-after.md` and
`reports/backlog.md` row C-23. Then this brief.

- Branch: `agent/proof`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D530 to D535. Build what you recommend and record each as open.
- The owner's request this serves: O-118.

## Why

The owner, 26 December 2026, in their own words (O-118; it binds everything drawn from here on):

> From here on out, I need you to Achieve the highest possible graphical fidelity within the capabilities of
> available free development technologies and practical target hardware. The graphical ambition should be
> comparable to a modern, premium independent game. Prioritise photorealistic and cinematic presentation. Do not
> default to cartoon graphics or generic low-poly scenery simply because they are easier to generate.

The first review (agent `cinema`, 27 December) ranked twelve things that said "computer picture", and each has had
a sitting: the light, the air and the lens; the sky; walls, panes and roofs; the river; the ground close to, made
and then photographed; woods and hedges; people and the gull; the small things. Eight agents each looked at their
own part. Nobody has looked at the whole picture since. You are that look: a printer's proof before the run. You
did none of the work and owe none of it a kind word.

## Part 1: look, and say what a stranger would (commit it before you change a line)

1. **The same frames.** `tools/cinema/frames.cjs` with `tools/cinema/frames.json` (the twenty and the four extras),
   on Ultra, Balanced and Smooth, 960×540, beside the first review's own pictures of 27 December before any sitting
   (`docs/screenshots/cinema/`). For each frame: is it nearer a photograph than it was, and what now says "computer
   picture" first, second and third. Where a sitting made something worse (a colour that fights its neighbour, a
   texture that repeats, a surface that now glitters, an edge that crawls), say so and name the frame.
2. **Twelve new frames at the distances a player really sees things.** The twenty are mostly views. A player lands
   on a windowsill, walks a quay and stands beside a car. Take, on all three presets: a shopfront from 3 m on the
   pavement; a front door and its step from 2 m; a parked car from 2 m at a gull's eye (0.4 m); a moored boat from
   5 m at the water; the quay's edge where stone meets water at low tide; a lamp column and a bench from 3 m; a
   churchyard's wall and grass from 2 m; Kingswear's platform under the canopy; a person from 1.5 m; a guard at his
   post from 3 m; the gull on a perch from the chase camera, as every player sees it for the whole game; and the
   nest's view at the title. Add them to a `tools/proof/frames.json` of your own so that every later sitting takes
   them too.
3. **In motion.** A still hides what moves. Fly File 1's first minute and thirty seconds of free flight along the
   Embankment by the pilot's inputs, taking a frame every half second (`tools/shoot.cjs`), on Balanced: say what
   pops in, what swims (a texture that slides under a moving camera, a shadow's edge that crawls, a level of detail
   that changes in view), and what the eye is pulled to that it should not be.
4. **The interface on it.** With the HUD on, at noon, dusk and night: is every plate, marker, ring and prompt read
   at a glance over the new picture, and does the picture's finish make the page's plates look like another game's?
5. **One list for the lead**, ranked by how much of the screen each fault spoils and how often, each with: the
   frames it is seen in; whether it was on the first list (and so which sitting left it) or is new; the remedy; what
   the remedy costs on each preset, measured where you can and reckoned, marked (E), where you cannot; and whether
   it is drawing only or moves something solid (a bake). Write it to be handed to agents: each of its first six
   items should read as the kernel of a brief.

The lead's own notes from 27 December's frames, for you to test and not to take on trust: in the open (the
Embankment, the park) the ground is a few very large plain shapes of paving and tar with hard, arbitrary diagonal
edges and no kerb, joint or wear where they meet; a shop's window is still flat paint behind its glass at 3 m; the
gull close to reads as a toy beside the town it flies over; and the clouds low on the horizon are still smears.

## Part 2: what it costs to draw (the lead needs this before the next sitting is sent)

Eight sittings in a day each added a little to every pixel. On CI's software renderer the same eighteen browser
suites took 130 to 155 minutes in all before them and 137 to 181 after (`reports/backlog.md`, C-23): the machines
differ by twenty minutes from run to run, so the drift is not proved, and nobody has timed a frame on purpose.

1. A tool, `tools/proof/times.cjs`, that takes the twenty frames on a preset three times and prints the median time
   of each and of all (the frames tool already prints a frame's time), and says how quiet the machine was while it
   ran (other agents share its four cores: take it when their browsers are idle, with `tools/cinema/quiet.sh`).
2. The table for today's `main` on all three presets, and for `main` as it was before the first sitting
   (a copy of the tree at 3352474 in your scratch directory, by `git archive`, built there and never pushed), so that the whole day's cost is
   one number a preset.
3. Where the time goes on Smooth and on Balanced: which pass and which material (turn each off in the page, one a
   run, and time the frame). If one thing costs more than a tenth of a frame for less than it shows, say so; if it
   can be had cheaper with the same picture, do it, a commit for each, with the frames before and after.
   Begin with what is known (the lead, 28 December; C-23): the woods' near leaves. With the two builds taken turn
   about in one sitting on Balanced, a frame under a crown took 2.58 s before `canopy` and 4.39 s after, a wood's
   edge that fills the frame 2.37 s and 3.47 s, and a street with no tree near 4.42 s and 4.03 s. Every card reads
   the leaves' sheet three times (`leafSpray`, `src/render/green/leafCards.ts`): see whether a layer can fall away
   with distance, or the cards behind be had cheaper, with the same picture. The second known cost is the clouds'
   shadow and the smoke (`trifles`; C-23): five frames on Balanced turn about, 18.94 s on the build before and
   21.21 s after, with fewer draw calls and the same triangles, so it is paid in the pixels: `CLOUDS` reads the
   noise tile once in every lit pixel (`src/gull/view/cloudShade.ts`). Find which part is the shadow's (switch it
   off alone) and whether it can be had cheaper with the same picture. And two sittings hours apart cannot
   be compared (frames with no tree in them rose 10 to 80 per cent between two of the lead's): your tool must take
   the builds it compares turn about in one sitting.
4. A paragraph for `CLAUDE.md` giving the rule a later sitting must keep (what to run, and what rise it must
   report).

## Part 3: mend the first two or three of your list that are nobody's

Whatever your list's head is, if it is drawing only and no agent at work has the files, it is yours: a commit for
each, the frames before and after on all three presets. Leave what needs a bake, a new asset or a whole sitting to
the list.

## What holds while you do it

- **Three presets, three budgets.** Ultra is the photograph. Balanced is a laptop's built-in graphics. Smooth is a
  telephone and a software renderer: its picture must be the same picture, and nothing new there may cost. The
  `budget` suite caps draw calls and triangles at fixed views and the `gate` suite the title on Smooth (56 shader
  programs; vertices; things made): no cap is raised without the figures and the reason in your report.
- **The river binds.** The owner found the river "too shimmery and almost mirror like" (O-94): measure the shimmer
  as `tide.md` did after anything that touches the water, the sky or the tone curve.
- **Nothing solid, nothing moved** in what you mend: the trial bake the lead runs must change nothing.
- **A shader that does not compile fails silently**: look at a picture after every shader edit.
- **Photographed textures are allowed** (the owner, 27 December: "Use CC0 textures"), from ambientCG and Poly Haven
  only, CC0 only, each entered in `SOURCES.md` and the ledger as `swatch.md` did; about 1.5 MB was agreed and 0.6 MB
  is spent. A remedy that wants more than the rest goes on the list with its size, not into the build.
- **Say what you see, not what was meant.** If a sitting's report says a thing was done and the frame says
  otherwise, the frame is right.
- Other agents may be at work; the lead's launch text names them. A change outside your own tool directory and the
  files your Part 3 needs is the smallest that will do, marked `// handoff:`.

## Verify and hand back

As `dec14.md`. The frames of parts 1 and 2 in `docs/screenshots/proof/` (JPEG; contact sheets for the sets, pairs
for the eight that say most); the list; the tables of time; for anything you changed, the `budget`, `gate`,
`settings`, `launch` and `a11y` suites, the unit tests it reaches, each alone, with counts and exit codes, and what
your last commit's CI run said. Then `reports/agents/proof.md`: the list in full, the tables, what you mended and
what you tried and took out, D530 to D535, every `// handoff:`, any command that was refused, and the paragraph for
`CLAUDE.md` at its foot (you do not edit `CLAUDE.md`).
