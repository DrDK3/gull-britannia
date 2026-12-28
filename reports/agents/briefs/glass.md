# Brief: the whole game by thumb (agent glass)

Read `CLAUDE.md` in full ("A finger flies File 1 and free flight, and no more, until its buttons say so", "On a
phone the prompt wins the middle of the glass", "The radio has a rule", "After the lessons the plates arrive one at
a time", "After the tag, the plan is on screen", "A delivery lands", "Holding `{land}` never climbs", "There are two
styles of flight, and one bird", and every file's own paragraph bind every line you write), then
`reports/agents/briefs/dec14.md` (the rules of the machine, how to verify and hand back: all of it binds; its list of
the owner's requests is history), then `reports/agents/thumbs.md` (the first sitting on the glass: all of it),
`reports/agents/pad.md` (a whole file at a slow turn rate, and what that found), `reports/agents/firstweek.md` (a
file played before its design was read: the model for how you play), and the code: `src/gull/app/touch.ts`,
`src/gull/app/input.ts` (`TOUCH_LABELS`, `touchCode`, `PAD_LOOK_RATE`), `src/gull/ui/Thumbs.tsx`, `Hud.tsx`
(`giveWay`), `keys.tsx` (`ON_THE_GLASS`), `App.tsx` (`forThumb`, the Ready card), `EndOfFile.tsx` (`noKeys`),
`src/gull/app/ordersDesk.ts`, `src/gull/game/coach.ts` (`Coach.can`), `src/gull/game/actions.ts`, and the tests:
`tests/gull/touch.test.ts`, `stranger.ts`, the `strangerFinishes*.test.ts` files, `tests/e2e/touch.e2e.cjs` and
`tests/e2e/lib.cjs`. Then this brief.

- Branch: `agent/glass`. Preview port: the one the lead gives you. Scratch: the path the lead gives you.
- Decisions you take for the owner: D542 to D547. Build what you recommend and record each as open.
- The owner's words, of the whole game: "I need to transform this project into a playable, extended, multi-level
  game. Graphics are poor at the moment, as are the physics, UI and UX. The story is good, but this game really
  needs to be a best-in-class experience". And of whom it is for: "I'm giving this as a free gift to the Dartmouth
  community", shared on social media. The guide's own test of every change: would a stranger notice it, enjoy it,
  and finish the level?

## Why you are here

A link shared in a town is opened on a telephone. Today a thumb is offered **File 1 and free flight, and no more**
(`GLASS_FILES`, `src/gull/app/touch.ts`): the glass has a stick, Flap, Land, Scout, one button that is whatever the
prompt names, and Pause. It cannot flap for speed, walk by choice, brake, dive, drop, signal, give the long call,
call up the orders or the log, hear a line again, or change the camera. So Files 2 to 9 are listed and not offered,
the sheet at the end of File 1 sends a thumb to free flight (`noKeys`), and the orders' desk counts only those two
as open to a thumb (`openedNow`, `ordersDesk.ts`). Eight files of nine, the campaign's whole story after its first
chapter, the second sittings and most of what was built this month to keep a player are for a keyboard alone. The
first sitting said so itself: "Files 2 to 8 on the glass, and dropping" is the first line of what it left.

You are to make the whole game playable by thumb, file by file, each held by a test before it is offered, and
change nothing for anyone at a keyboard, a trackpad or a pad.

**Nobody here has a telephone.** Every result of yours is an emulated finger in a desktop browser on a software
renderer. Say so wherever you report a result, and never write that something "works on a phone": write what was
measured. The list at the foot of `thumbs.md` ("Only a real telephone can say") still stands and is not yours to
close.

## Order of work

1. **Measure before you design.** For each of Files 2 to 9 and each second sitting: which actions its lessons,
   prompts, plans, orders and radio lines name (every line the file can say, through `actionsIn`), and which the
   literal stranger and the file's pilot actually press on the review's twenty seeds. One table, file by action,
   in your report, with the count of presses. From it: what the glass must gain, and what no file needs (leave
   that off the glass). Then try File 2 today with an emulated finger in the browser, forced past the door, and
   write down where it stops being playable and why.
2. **Design the glass for the whole game, on paper first.** A drawing in your report at 844×390 and at 667×375 of
   every state of the buttons, before a line of code. What binds it:
   - The right thumb has at most **five** buttons under it at any moment, each **64 px or more** (the first
     sitting's own floor) and 8 px from the next; the left thumb keeps its stick. Nothing lies on a plate and no
     plate lies on a button, at both sizes, in every state (`giveWay` and the `touch` suite hold this now: your new
     buttons join the same check).
   - **A button is there when the file has taught it, and not before** (the coach's lesson brings it in), or when
     the prompt names it; a button with nothing to do is dashed, as Beak is. A thumb must never have to find a
     button it was not shown.
   - What is not flying is not under the thumb: the orders, the log, the last line again, the camera and the sound
     go behind Pause or in one small drawer at the head of the glass. Say which, and why (a decision).
   - Walking, braking, flapping for speed and diving are four actions and one thumb: decide what each is on the
     glass (a second stick's push, a held button, a double press: your choice, measured by the stranger at the
     thumb's rate and by your own emulated play) and record it as a decision. The default flight is the steady
     style, which holds height and a cruise: that is the thumb's friend, and nothing you add may need the natural
     style.
   - Dropping needs an aim. A keyboard's player aims with the view and presses; say how a thumb does (File 2 is
     a strike on a marching column, File 4 one drop from a pipe on a bearing log), and if you give the thumb any help
     a keyboard has not got, that is a rule of the game: record it as a decision, keep it in `src/gull/game/`
     behind the device, deterministic, with a test, and say what it does to the file's difficulty.
   - Every warning's advice can be followed by thumb: the jets ("go low"), the helicopter ("go round it"), the
     tank's gun (a roof between, height, keep crossing), File 6's gale (low, and hold on), the carriage's doors.
     Check each.
3. **File by file, in this order: 2, 3, 4, 5, 9, then 6, 7, 8, then the second sittings.** For each:
   - the literal stranger with the glass's actions alone, its words alone and the thumb's rate of turn, as
     `tests/gull/touch.test.ts` flies File 1 (`fly`), on the review's twenty seeds: it finishes, it is never asked
     for an action the glass has not got, and its time is set beside the keyboard stranger's for the same seeds
     (a thumb's file that takes half as long again is a finding, not a pass);
   - then the file in the browser by emulated finger, each act from its own start, with a picture of every prompt
     and every button state at the moment it mattered, at both sizes;
   - then, and only then, the file joins `GLASS_FILES`, and the words on the pages change with it (`PLAYBILL`,
     `tests/gull/playbill.test.ts`, the landing page, the title, `noKeys`).
   A file a thumb cannot finish stays out, and your report says exactly why and what would let it in. **Files 6, 7
   and 8 are being played and mended by another agent (`latefiles`) as you work**: change nothing in
   `src/gull/game/m6.ts`, `m6route.ts`, `m7.ts`, `m8.ts`, `passages.ts` or their story files; take them last,
   after you have merged `origin/lead/b10` (if that agent's work has landed there by then, play its version); and
   where one of those files needs a change for the glass, leave a `// handoff:` with a line of explanation and say
   so in your report.
4. **Everything that is not flying, by finger, at 667×375 and 844×390:** File 7's decoding card (`Decode.tsx`), the
   briefing and every end sheet (`SheetBody`: "More below"), the orders' paper, the field book, the medal case, the
   log book, the last carbon, the settings (every row reachable, nothing cut off, a value changed and kept), the
   remap screen (which a thumb should not be sent to), the share card, the credits. A table: reached, read,
   operated, or not, with a picture of each that was mended.
5. **The orders of the day and the first week on the glass.** With more files on the glass the desk deals a thumb
   more (`ordersDesk.ts`): play the first three days as a thumb's player would meet them (the `firstweek` report
   has how) and say whether each order dealt can be done with the buttons that are there.
6. **The smallest glass.** `reports/backlog.md`, O-107, left: on 667×375 a ladder with a cue and a clock, four
   lines of Mother's and a four-line prompt do not fit, and nothing more gives way. With more buttons there is
   less room, not more. Find the tallest stack each newly offered file can raise (the jets' warning over a plan's
   prompt over a tagged man's plate is one) and make it fit or give way in an order you can defend. Upright, the
   game still pauses under its card.
7. **The door.** What a telephone's visitor is told on the landing page and the title must be true the day you
   hand back: which files a thumb can play, said once, plainly, with no apology. A second sitting of File 1 was
   never offered to a thumb: offer it if the stranger finishes it.

## What you must not change

- **Nothing a keyboard, a trackpad or a pad sees or does.** The HUD away from the glass is byte for byte what it
  was: the `layout`, `fold`, `keyboard`, `padmenus`, `onboarding` and four accessibility suites pass as they did,
  and you name each result. No file is made easier or harder for anyone but a thumb, and for a thumb only by a
  recorded decision.
- **No shader, nothing under `src/render/`, nothing drawn in the fixed scenery**: you bake nothing, and the lead's
  trial bake after you must change no cell and no list.
- **`src/gull/game/` stays deterministic and DOM-free.** The glass is `src/gull/app/` and `src/gull/ui/`; the game
  learns of it only through seams like `Coach.can`. A rule of the game for a thumb (step 2's aim) is the one
  exception, as that step sets out.
- **Accessibility is a requirement** (the guide's rule 5): every button has a name a screen reader says, sits on a
  solid plate at 4.5:1 or better, is 64 px or more, and does nothing under reduced motion that flashes or slides;
  what a button does is never said by colour alone. No key letters in anything a player reads (rule 6): a thumb
  reads the button's own word, through `glassWords`.
- **Mother's voice.** Any line you reword for the glass is still hers: brisk, dry, under 140 characters, no
  exclamation marks, British English. Run `tests/gull/story.test.ts` and `tests/gull/text.test.ts` after any
  change to a line, and `playbill.test.ts` when a page's figures change.

## The suites

The `touch` suite took 8 to 11 minutes on CI and is not to grow: your browser checks go in **a second suite**,
`tests/e2e/touch2.e2e.cjs` (CI runs every `tests/e2e/*.e2e.cjs` as its own job, so a new file is picked up by
itself; keep it under 12 minutes on CI, build at most one file in it, step the game's clock by the script as the
other suites do, and put any axe scan through `scanner()` in `tests/e2e/lib.cjs`). A unit test of yours that takes
over a minute goes into the `HEAVY` list of `tools/unit-parts.cjs` with its seconds; the stranger's twenty seeds a
file are run in full by you with an environment variable (as `THUMBS_ALL` does) and four of them on CI.

## What to hand back

`reports/agents/glass.md`: the table of files by actions; the drawing of the glass and why it is so; for each file
the stranger's twenty by thumb (finished, seconds, and the keyboard stranger's seconds beside them), what you saw
playing it by emulated finger and what you changed; the table of everything that is not flying; the first three
days' orders by thumb; the smallest glass's tallest stacks before and after; every suite's result and time before
and after; pictures in `docs/screenshots/glass/` (JPEG, at the two sizes, small); what is left, in order of what a
player would notice; "never held on a real telephone" said plainly at the head; your decisions D542 to D547 as open
rows for the lead; every `// handoff:`; and at the foot a paragraph for `CLAUDE.md` to replace "A finger flies File
1 and free flight, and no more, until its buttons say so" (the lead adds it).

If time runs short: Files 2 and 3 on the glass, held by tests and offered, are worth more than eight files half
done. Stop at a verified, pushed state after each file.
