# padmenus: the whole game with a gamepad alone

Branch `agent/padmenus`. A player holding only a gamepad can now go title → file list → briefing (and the full
dossier) → Ready gate → flight → pause and its pages → settings (tabs, sliders, lists, check boxes, the remap screen) →
intercept, debrief, (epilogue), review, share card, Form 7G → title, and on to the next file. No key, no mouse.

## What changed

| File | What |
| --- | --- |
| `src/gull/app/padMenu.ts` (new, pure) | Every decision: `nearest`/`moveFocus` (spatial focus from rectangles and a direction), `RepeatTimer` (first move at once, repeat after 0.4 s, then every 0.12 s, `dt` in), `stickDir` (dead zone 0.5 on, 0.3 off: hysteresis), `padDirection` (D-pad wins over the stick), `scrollStep` (right stick, dead zone 0.2, up to 900 px/s), `sideways` (left/right on a slider, list, tab or choice group), `acceptAction`, `backAction`, `stepRange`, `cycleIndex`, `ListenGuard` (the remap screen's rule) |
| `src/gull/ui/padNav.ts` (new) | The thin DOM layer, `PadMenus`: finds the card on top, its controls and their rectangles, applies the decisions with `element.focus()`, `element.click()` and a control's own value plus `input`/`change` events. It sends no keyboard or mouse event of its own |
| `src/gull/game/actions.ts` | Two actions of a new kind `menu`: `accept` (verb "choose") and `cancel` ("go back") |
| `src/gull/app/input.ts` | Pad defaults A and B for them; on the keyboard they are fixed to Enter and Escape (not remappable, not loaded from a saved file); on the pad they are remappable, never to the D-pad, never left without a button. A menu action and a flight action on the same button are **not** a clash (`conflicts`, `clashes`, `bind().sharedWith` compare within flight or within menus); `press()` never returns menu actions, so they never fire in flight. A "Menus" group in `actionGroups()`. `MENU_MOVE_LABEL` ("D-pad"), `MENU_SCROLL_LABEL` ("Right stick") for the fixed movement |
| `src/gull/app/game.ts` | The pad is polled only after `gamepadconnected` (before: every frame, pad or not). Polled once a frame, and by a 30 Hz timer whenever no frame has polled for 30 ms (frames are slow on a software renderer and stopped on the error card and during `still()`); never on the loading screen. Not flying: Menu at the Ready gate flies, Menu in pause resumes (as before); other buttons go to `padMenu.press`, and the pad's state to `padMenu.poll` each poll. `padCapture` became `padListen` (down/up/tick); a wait that begins during a poll takes only buttons pressed after it. `GameState.device` and `setDevice()` |
| `src/gull/ui/dialog.ts` | Each open card registers its close (`dialogCloser`), so B does exactly what Escape does |
| `src/gull/ui/App.tsx`, `EndOfFile.tsx`, `keys.tsx` | `PadHints` (prompt line) on every card while the pad is the device; `gb-pad` class on the root; the Ready gate's fly button is `data-pad-begin`; its note now takes its labels from the bindings (it had "Esc" and "A" written in) |
| `src/gull/ui/Remap.tsx` | The pad rule (below), stated on the screen; menu actions' keyboard slots shown fixed |
| `src/gull/ui/gull.css` | Focus ring 4 px stamp red (was 3 px; 6:1 on paper) for keyboard and pad; a ring inside the edge for a focusable scrolling body; the Ready gate's ring white (19:1 on the plate, and distinct from the yellow fly button it rings, which it previously matched); prompt line styles |
| `tests/gull/padMenu.test.ts` (new) | 23 tests of the above |
| `tests/e2e/padmenus.e2e.cjs` (new) | The walk with a fake pad, 93 checks |

## Interfaces others need

- `game.padMenu?: PadMenuDriver` (`press(code)`, `poll(pad, codes, dt)`), set by `App`; `game.padListen?: PadListener` (`down`, `up`, `tick`) for anything that wants raw pad buttons for a while; `game.setDevice('keys' | 'pad')`; `GameState.device`.
- Mark a new control that should fly with the pad `data-pad-begin`; a new overlay that is not a `role="dialog"` but should take the pad's focus `data-pad-layer`. A new card using `useDialog(ref, onClose)` gets B = `onClose` for free; put `<PadHints back={!!onClose} />` in it.
- Player-facing text naming the pad's choose/back uses `{accept}` / `{cancel}` with a pad label (`game.input.label(id, 'pad')`).

## Moving, acting

- D-pad or left stick: to the nearest control that way on the card on top only. A checkbox, slider or list counts as its whole label line; a tab list with a roving tab is one stop; a control scrolled out of sight in a scrolling part counts as just beyond that part's edge (so moving that way meets it next, and it is scrolled into view, instantly: no animation at all, so reduced motion is honoured). Down past the last control goes to the first, up past the first to the last (as Tab wraps); left/right with nothing that way stay put. A focusable sheet body is not a stop (the right stick scrolls it).
- Left/right: a slider steps (its own step, clamped), a list (select) moves to the next choice (stops at the ends), a tab or a pressed-button group (the camera choice) selects its neighbour.
- A: as Enter or a click. On a list it moves on to the next choice, wrapping (a pad cannot open the browser's list). On the Ready gate's fly button it flies with the pad profile; with the focus off the Ready card A still flies, as before.
- Right stick: scrolls the scrolling part nearest the focus (else the sheet body, else the card).
- While the pad is the device, focus that falls off the card on top (content replaced, as when Restart opens its confirmation) is put back on the card's `[data-autofocus]` control, else its first: what a keyboard player gets on opening. A real key press or pointer press hands the device (and the prompts) back to the keyboard.

## The rule for B on each screen

B does what Escape does on the card on top, and nothing where Escape does nothing. Nothing destructive: abandoning or restarting still goes through the same confirmation, where B cancels.

| Screen | B |
| --- | --- |
| Title, main menu | nothing |
| Title: free-flight weather, settings, controls, credits | back to the menu |
| Form 7G (from the title or the review) | close it |
| Briefing | back to the title (nothing is lost; as Escape) |
| Ready gate | nothing |
| Pause menu | back to the Ready gate (as Escape); in a Restart/Abandon confirmation, cancel it |
| Intercept, debrief, epilogue | skip to the review (as Escape) |
| Review | to the title (the run is already filed; as Escape) |
| Remap screen, waiting for a pad button | see below; never closes the settings |
| Error card, "picture has gone" | nothing |

## The remap screen with a pad

A on a binding starts the wait; that A is never the binding (the game hands the wait only buttons pressed after it began). Then: any button binds; **a tap of B leaves it as it was; holding B for 0.8 s gives it B**. The intro paragraph and the waiting line say so in words with the bound labels ("Tap B to leave it as it was, or hold B to use it."). While a keyboard binding waits, a pad button is refused with the existing reason, B cancels. Clearing a binding is still keyboard-only (Delete); "Reset to defaults" works with A.

## Verified

- `npm run typecheck`, `npm run lint`: clean. `npm test`: see the final count below (padMenu.test.ts 23 tests; input/actions tests unchanged and passing).
- Browser suite `padmenus` on CI: **93 of 93** on run 47233080141 (commit 4246010), job 2 min 37 s, the walk itself 34 s. It sends no key or mouse event until its last check (counted in the page: trusted keyboard, mouse and pointer events, 0); at every step an element has the focus, it is inside the card on top and has an outline of 3 px or more, with the ring's contrast measured (6.0:1 on paper, 18.9:1 at the Ready gate). It covers: no polling before `gamepadconnected`; title moves, credits open/scroll/close; briefing, full dossier, right-stick scroll; Ready gate (B does nothing, A flies with the pad profile); Menu pause; the notebook's Settings tab; Sound tab, a slider stepped; Accessibility tab, the subtitle background changed with right and with A; B to the Ready gate; A flies; Menu pause and Menu resume; the end of File 1 (completed as a11yends does) intercept → debrief → review, share card saved, Form 7G opened and closed with B, B to the title, File 2 open and reachable; remap: wait, tap B, bind X, hold B to bind B, reset; a real key hands the prompts back. Only File 1 is built.
- Screenshots in `docs/screenshots/padmenus/`, all looked at: `01_title_pad_focus` (640×360: ring round Free flight, the prompts on their own plate under the card), `02_briefing_pad_prompts`, `03_settings_slider_focused`, `04_remap_listening_pad` (1280×720, the B rule visible above the table), `05_review_pad`.
- The other browser suites (a11y ×4, settings, keyboard, gate...) on CI: see the final summary.

## Found and fixed on the way

- The prompts were first a sticky strip inside the card, and covered the focused control: they are now on a plate under the card, which is made shorter while the pad is in use (`.gb-pad .gb-card`), and the focus is scrolled into view again once the card has shrunk.
- Unselected settings tabs (tabindex −1) were stops; a smooth scroll lagged behind slow frames and left the focus out of sight. Both fixed.

## Left over, and not verified

- Not tried with a real controller here (none attached); only the standard mapping is read. A pad with a non-standard mapping falls back to the first connected pad with the same indices.
- At 640×360 the cards are cramped with the prompts (the review's body shows only its share row; a ring at a scroller's edge can be cut by a pixel or two, seen on the remap screen at 1280×720). Fine at 1280×720 and above.
- Clearing a single binding needs the keyboard (Delete); reset works by pad.
- `ControlsList` (title and pause "Controls" pages) still lists keyboard bindings only.
- B on the briefing returns to the title, matching Escape; if the owner would rather B do nothing there, it is one line in `Card`'s `onClose`.

## For the owner

- Decide whether the hold-B-to-bind-B rule is the one wanted (alternative: B always cancels and B can never be given to a flight action through the remap screen).
- Movement on the cards (D-pad, left stick) and scrolling (right stick) are fixed and not in the remap screen; choose and go back are remappable on the pad, fixed on the keyboard.
