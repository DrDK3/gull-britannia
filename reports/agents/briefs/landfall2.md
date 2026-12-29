# landfall, second stage: fewer papers (O-130)

The owner, 29 December (Phase 3 of the list in `o128-owner.md` beside this file):

> Fewer papers: hold the survey, field book and medals back from the title screen until File 1 is done. After a file, show the intercepted report and then one results page. Lose no saved progress.

It is yours because you have just had the title and File 1's first minutes in your hands. Start it when your first stage has been handed back; merge `origin/lead/b10` first.

## What is there today (read by the lead on 29 December; check each before you lean on it)

- **The title** (`Title` in `src/gull/ui/App.tsx`): the orders of the day (`OrdersPaper`, shown as `hasOrders` allows), the files, "Found in the field", and under them Free flight ("the harbour in the weather you choose, and a survey of the town for those who want one"), Form 7G (the personnel file and service record), Form 27G (the survey's logbook, with its count), the medal case and the field book (each with its count), then Controls, Settings and Credits. A stranger who has never flown is offered five papers and three counts of nought.
- **After a file** (`EndOfFile` in `src/gull/ui/EndOfFile.tsx`): the intercepted carbon, then the debrief, then (File 6 only: `STORY.m6.epilogue`) the epilogue, then the review; from the review, Form 7G, the medal case and the field book open as sheets of their own. Each of the first sheets has "on", "skip to the review" and "try again".
- **What is kept between visits** is seven records in the browser, each under its own name (`gull-britannia.fieldbook.v1`, `.medals.v1`, `.narrator.v1`, `.orders.v1`, `.personnel.v1`, `.settings.v2`, `.survey.v1`), and `cove` is adding one of its own.

## What to build

### 1. The title before File 1 is done

- Until `m1` is among the files done: no Form 27G, no medal case and no field book on the title, and Free flight's line does not speak of a survey. Nothing else moves for the sake of it: the files, Free flight, Controls, Settings and Credits are where a hand expects them, at 1280×720, at 960×540 and on a telephone on its side (667×375, 844×390).
- **Nothing is taken from anybody.** No record is renamed, reshaped, cleared or written to by this. A player who flew free flight first and has a station fixed, a species entered or a medal held keeps all of it; decide whether such a player sees that paper on the title at once (the lead's recommendation: a paper is offered once File 1 is done **or** it already has something in it; nobody loses sight of a thing they have used) (D664).
- Say what becomes of the two papers the owner did not name: the orders of the day and Form 7G. Read what `hasOrders` already holds back and from whom. The lead's recommendation: the same rule, since the purpose is a first screen with one thing to do (D665). Free flight itself stays open from the first visit (the owner's earlier wish that free flight be enjoyed).
- In play nothing changes: the pause sheet's tabs, the plates, the survey's memorandum.
- **When they arrive.** A line on File 1's results page that says what has been added to the folder, in the Section's voice, one sentence; no new sheet, no animation. On the title they are simply there (D666).

### 2. After a file: the intercepted report, then one results page

- Two pages, in that order, for every file, won or lost, first sitting or second. The intercepted report is the page it is (its picture, its heading, its body, its footnote); agent `mischief` is rewriting **what it says** so that it tells what the player did (O-129): do not change `rec.intercept` or the story's text, and if `EndOfFile.tsx` has moved on `lead/b10` under you, merge before you cut.
- **One results page** holds what the debrief and the review hold between them, in the order a player wants it: how it ended; Mother's debrief with the reveal's photograph; the figures the review shows today (change no reckoning and drop none); what is new (a medal, an entry in the service record, a species), each one line that opens its sheet; then the buttons. It scrolls in `SheetBody` with "More below" as the long sheets do; the first screenful at 960×540 has the ending, the debrief's first lines and the primary button's row in view or one scroll away.
- One primary button, with the focus on it: the next file when this one was won, "Try again" when it was lost; then the title; nothing called "skip", because there is nothing left to skip.
- **File 6's epilogue** is story, not a paper. The owner's words allow two pages; the lead's recommendation: the epilogue is the head of File 6's results page, in full, before Mother's debrief, and is still never shown when the file was lost at the ferry (`Mission6.lostAtTheFerry`; `tests/gull/turns.test.ts`, `m6.test.ts`). Build that, and show the other way (a third page for File 6 alone) in a picture (D667).
- Everything the sheets do today still happens: the photographs' rule (`END_PRINT_MIN_FPS`: nothing waits for the graphics card), "Second sitting", the `carried` remark, File 5's and File 6's lost endings, the last carbon after the campaign, the orders' stamp, the medal's sound, the share card.

### 3. No saved progress lost

- A test that writes each of the records as an earlier build left it (an empty browser; File 1 not done but a station fixed, a species entered and a medal held; File 1 done; the whole campaign done) and finds after a visit to the title and after a file's two pages that every record is byte for byte what it was or has only been added to.
- A save with File 1 done shows the title exactly as it is today (compare the buttons and their order).

## Proof

- Unit tests for the rule that decides which papers the title offers (keep it a pure function beside the other title logic, with the four saves above).
- The browser suites that step through these sheets or press these buttons will need their steps changed: `campaign`, `fold`, `a11yends`, `a11yfiles`, `a11ylast`, `book`, `medals`, `launch`, and any other that looks for "On to the debrief", "Skip to the review", `data-logbook`, `data-medals` or `data-book`. Change the steps, never the thing a check is for: every axe scan, every "nothing lies on anything", every focus check still runs on the new pages, on the title before File 1 and on the title after. No suite over fifteen minutes on CI.
- By keyboard alone, by pad (`padmenus`), by thumb: every button of both pages and of the title reached and pressed.
- Pictures for the owner, at 1280×720 and at 667×375: the title on a first visit, before and after this change; the title once File 1 is done; File 1's two pages, won; a lost file's two pages; File 6's results page with the epilogue, and the three-page alternative.
- Every new or changed line a player reads, listed in your report; `tests/gull/story.test.ts`, `text.test.ts` and `playbill.test.ts` pass.
- Type check, lint, the tests you touched, each with its exit code; your branch's own CI passed before you hand back.

## Decisions

D664 to D667, as marked above. Build as recommended, record each as open, and say in your report what the other choice would look like.

## Report

A section "Second stage: fewer papers" in `reports/agents/landfall.md`: what changed, the rule in one sentence, the tests and their figures, the pictures' paths, what is left, the decisions, and anything a command refused you.
