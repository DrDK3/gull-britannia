# interface: one designed interface (finding R-14)

Branch `agent/interface`, from `b4f3528`. The fresh-eyes review (row 14) found two looks in every frame: cream
typewriter paper in the menus, a dark modern sans-serif plate at the Ready gate and in the HUD. This branch makes it one
set of stationery, issued by Section G in 1967, from the loading screen to the end-of-file sheet.

## The style rules (also at the top of `src/gull/ui/gull.css`)

- **Type.** One typewriter face for everything, cards and HUD alike: *Courier Prime* (SIL OFL 1.1), regular and bold,
  shipped with the game (`src/gull/ui/fonts/`), so it is the same on every machine. Mother's hand (Cedarville Cursive)
  only where someone has written by hand. No sans-serif anywhere. Figures are bold. Italic is the browser's slant of
  the regular (not shipped, to keep the weight down).
- **Material: two, and only two.** *Paper* (`--paper`, ink type) for what is handed to the operative: every card, the
  Ready gate, the HUD's stamp, the speech of people in the town. *Ink plates* (`--plate`: the dossier's own ink,
  `#1d1c19` at 0.94, with paper-coloured type) for the instruments in flight. Never a third.
- **Shapes.** Square corners on every plate, card, button and key. Plates are ruled like a form: a fine paper rule
  round the edge; the main ones (status, watch, orders: `.gb-ruled`) a second rule inside. Field labels in capitals,
  letter-spaced (`.gb-label`: BEAK, HEIGHT, WIND). Heads in capitals with a rule under them (card `.gb-h`, the orders'
  title). Urgent things are stamped: a 3 px box with an inner rule in the tone's colour, capitals, turned 1.5° and
  still (it fades in; it never moves).
- **Colour.** The tokens in `:root` and nothing else. On paper: `--ink`, `--ink-soft`, `--stamp` and the dark tones
  `--p-good/food/warn/bad/info`. On a plate: `--hud-ink`, `--hud-soft`, `--accent` (a pencil yellow) and the light
  tones `--good/food/warn/bad/info`. A tone is never the only sign: each keeps its mark (○ ◇ △ ▲, ✓ + ? !).
- **Keys.** `.gb-key`: a typewriter key, square (2 px), ruled in the text's colour and heavier along the bottom; on
  paper it is lighter paper, in flight it takes the accent. The pad's prompts use the same cap with the pad's label.
- **Focus.** One ring: 4 px of stamp red outside the control with 2 px of paper between, on every card, the Ready gate
  and the landing page (6.0:1 on paper; 6.9:1 on a paper button).
- **Buttons.** Paper (`--paper-light`) ruled in `--rule`; the one to press is inked (`--ink`, paper type). Square,
  44 px tall or more. Sliders, boxes and radio buttons in the cards' ink (`accent-color`), not the browser's blue.
- **Sizes.** Unchanged: every HUD text on a plate at 4.5:1 or better whatever is behind it, and 16 px or more on a
  1080-line screen.

## Ink plate or paper plate in flight

PENDING_CHOICE

## What changed, screen by screen

- **Every screen**: the face (Courier Prime instead of whatever `'Courier New'` falls back to on each machine:
  Liberation Mono here, something else on Android); one set of tokens; square buttons; one focus ring; card heads
  ruled; inputs inked.
- **Loading, title, briefing, pause, settings, remapping, credits, end-of-file sheets, Form 7G**: already paper; now
  the shipped face, ruled heads, square controls, inked sliders and boxes. Nothing on the loading screen moves (the
  stamp's angle is static, as before).
- **The Ready gate** (`App.tsx` ReadyGate, `.gb-ready-card`): was a dark plate with a yellow button; now a slip of
  dossier paper with the file's red stamp beside its title (`SECTION G / FILE 1`, from `BRIEFINGS[id].file`; none in
  free flight), the dateline under a rule, the first order, the inked *Click to fly* and the three lesser buttons. Its
  buttons, keys and focus ring are the cards' own.
- **The HUD** (`Hud.tsx`): ink plates with paper type, square and ruled; field labels BEAK, HEIGHT, WIND in
  letter-spaced capitals (CSS capitals: the words are unchanged); the payload as a form's tick boxes; the orders'
  title ruled; the speaker on the radio in capitals, as a transcript names one; the stamp (alerts and banners) on paper
  in the dark tone of its kind; the marker and the edge arrow in the accent; speech bubbles on square paper.
- **Settings' subtitle sample**: no longer sans-serif; its speaker styled as on the radio. The three backgrounds
  (`SubtitleBg`: dark plate, solid black, paper) still work and now match the HUD's materials.
- **Landing page** (`landing.css`): the shipped face, square buttons, the 4 px ring.
- **The result card** drawn on canvas (`cardCanvas.ts`): the shipped face too.

No wording was changed. CSS `text-transform` puts some labels in capitals; the text read by a screen reader is as it was.

## Interfaces for others

- Tokens (`:root` in `gull.css`): `--paper --paper-light --paper-edge --rule --ink --ink-soft --stamp`,
  `--p-good --p-food --p-warn --p-bad --p-info`, `--plate --plate-solid --plate-edge --hud-ink --hud-soft --accent`,
  `--good --food --warn --bad --info`, `--type`, `--hand-type`.
- Classes: `.gb-plate` (an ink plate), `.gb-ruled` (its inner rule), `.gb-label` (a field label on a plate),
  `.gb-plate-head` (a ruled head on a plate), `.gb-key`, `.gb-stamp` (paper), `.gb-stamp-hud` (the HUD's paper stamp).
- `.gb-ready-card` no longer has `.gb-plate`; it has `.gb-ready-head` (stamp and title) inside. All `data-hud`,
  `data-*` hooks, roles and the class names the suites use are unchanged.
- `body.gb-hud-paper` turns the HUD's plates to paper (the trial; not reachable from the game).

## The Ready card's footprint

PENDING_FOOTPRINT

## How it was verified

PENDING_VERIFY

## What is left, and what still looks like two games

PENDING_LEFT

## For the owner to decide

PENDING_DECIDE

## Notes

- Port 4209 was held by another worktree's `vite preview` (agent/roads) when I began, so my previews ran on 4219
  (before) and 4220 (after).
- A first copy of `dist` went into the shared scratchpad's existing `dist-before/dist` (another agent's folder) by
  mistake before I gave mine its own folder; whatever was in `scratchpad/dist-before/dist` was overwritten by a build
  of `b4f3528`.
