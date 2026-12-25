# Agent `thumbs`: the link on a telephone (review 11, C-1 to C-4, C-6, C-7, C-15)

Branch `agent/thumbs`. Of `CLAUDE.md` I read the rules, the commands and what touches the interface closely; the long paragraphs on how the town is drawn I skimmed, because nothing here draws in the town. No bake, no file under `public/geo/` changed, nothing installed.

## The seven visitors, again

| Visitor | Sees first | Reaches File 1 | Finishes it | What stops them |
| --- | --- | --- | --- | --- |
| Telephone, upright | The landing page: the film, then the town | Yes, "Try anyway"; then a card asks for it to be turned | Not upright, by design | They must turn it; a phone with rotation locked is told so, and Full screen turns it where the browser can |
| Telephone, on its side | The landing page | Yes | **Yes, with two thumbs** (101 s in the `touch` suite) | Files 2 to 6 want a keyboard, and are shown so |
| Tablet, upright | The landing page | Yes, then the card | As the telephone | As the telephone |
| Tablet, on its side | The landing page | Yes | **Yes** (the same buttons; pictures, not a flown file) | As the telephone |
| Tablet with a keyboard | The game with a trackpad case; the page with a keyboard alone, which now says it will do | Yes | Yes, with the keys | Nothing found |
| Old laptop, trackpad | The game | Yes | Yes | A slow picture is offered Smooth after ten seconds |
| Narrow window | "Or make this window wider"; widening it now opens the game without a reload | Yes | Yes | Nothing found |

All of it is an emulated finger in desktop Chromium on a software renderer. **No real telephone has been held.**

## What a finger can do

Fly File 1 and free flight, held on its side: the left thumb steers (a stick that appears where it lands), **Flap**, **Land** and **Scout** are held, **Beak** does what the prompt names (Snatch, Take, Eat, Deliver) and is dashed when it has nothing to do, **Pause** is in the corner. It cannot flap harder, walk by choice, drop, signal, call, dive, brake or turn the camera, so the other files are listed and not offered. The buttons are 64 to 92 px and never under 64.

- **`touch` suite** (`tests/e2e/touch.e2e.cjs`): passes on CI, 23 checks, 8 min 36 s for the whole job (about 6 min 30 s of it the suite). From the link to a finished File 1 and one survey station with touch events only; plates and buttons compared all the way at 844×390, and once at 667×375; one axe scan. The game's clock is stepped by the script, as the other suites do: it says the file can be finished with these buttons, not how it feels at a telephone's frame rate.
- **The stranger with a stick and five buttons** (`tests/gull/touch.test.ts`): File 1 on 20 of 20 seeds in 97 to 99 s, never asked for an action the glass has not got.

## The weak machine's picture

- A device whose main pointer is a finger starts on **Smooth**; a saved choice is kept. A software renderer is still found by name.
- Elsewhere: under **20 frames a second for 10 seconds together**, in play, on Balanced or Ultra, one plate for 14 s offers Smooth by one key or press, **once a visit**, and never on a software renderer or in a script. `src/gull/app/slowPicture.ts`, `tests/gull/slowPicture.test.ts`. The figures are a judgement (D313): no slow graphics card was to be had. The plate was seen by raising it from a script (`desk_smooth.jpg`).

## Weights

| | Before | After |
| --- | --- | --- |
| Landing page's pictures | 223 KB (three) | 245 KB (three) |
| Film on the page | none | nothing until pressed but its poster (97 KB upright, 88 KB wide); 6.8 MB when played |
| Link to title, measured in the `touch` suite | 6.4 MB (review 11) | 6.75 MB, landing page included; the page says "about 6.5 MB" |
| The repository | | 13.8 MB of film (`public/film/`), kept for good in its history |

## The pictures

All nine taken again on Balanced from the built game, after the houses were merged (O-103): `public/og.jpg` and the eight in `public/shots/`. Old beside new: `docs/screenshots/thumbs/old_new.jpg`. `05_below_decks` went and `05_kingswear_station` came (D314). To take them again: `node tools/thumbs/press.cjs <url> <outdir>` (moments in `tools/thumbs/poses.cjs`), then `node tools/make-og.cjs <outdir>/og_base.png`. The gull is placed and some cameras stand beside it; File 4's end is called for by the script, for its carbon. Nothing is drawn that the game does not draw. `tools/ogshot.json` is no longer used.

The game on the glass, in `docs/screenshots/thumbs/`: the landing page at 390×844, 844×390, 820×1180 and 1180×820 (`phone_`, `phoneside_`, `tablet_`, `tabletside_1_landing.jpg`); the turn card (`phone_4_ready.jpg`), the Ready card, the buttons, the trackpad's lesson (`trackpad_5_steer.jpg`) and the slow picture's plate.

## New words

- **Landing page and meta**: "Fly over Bayard’s Cove, the Boat Float, the Lower Ferry and Kingswear station as they stood in June 1967, and sit on any roof you please." / "There are six files, a postscript, one more to be found, second sittings of three of them, and the whole harbour to fly over with no orders at all." / "Fly it here, with your thumbs" / "Turn the telephone or tablet on its side. Two parts of it can be flown on the glass: File 1, the dispatch and the guard at his tea, and free flight over the whole harbour." / "The other files want a keyboard, and will say so. An older telephone may draw the town slowly. It is a download of about 6.5 MB." / "Best on a computer: send yourself the link" / "A tablet with a keyboard will do too: choose “Keyboard only”." / "All of it is flown with a keyboard and a mouse, a trackpad, or a controller, on a computer of the last ten years or so." / "It is flown with a keyboard and a mouse, a trackpad, the keyboard alone, or a controller." / "Or make this window wider" / "This window is too narrow for the game’s instruments. Make it wider and the game opens by itself." / "The town is a download of about 6.5 MB." / "The film of the game. 59 seconds, with music and no talking."
- **Captions**: "The South Embankment, from the river. On Section G business." / "Kingswear station, 1967. No ticket is required of a gull."
- **Title and sheets**: "The other files want a keyboard. Section G has asked for longer thumbs and been refused." / "Free flight, off duty"
- **Ready**: "Tap to fly" / "Thumbs" / "Left thumb, anywhere on the left: slide it to turn, lift it to fly straight. Right thumb: Flap, Land and Scout, held. Beak does what the prompt says."
- **Turn card**: "Turn it on its side" / "The river is wide and this is not. The operation waits, paused, until the glass is on its side." / "If the picture does not turn with it, its own rotation is locked."
- **Buttons**: Flap, Land, Scout, Beak, Pause.
- **Trackpad**: "Point to steer: further from the middle turns faster, until you bring it back." / "Point at the yellow marker, then come back to the middle to fly straight." / "Trackpad: the further the pointer is from the middle, the faster you turn, until you bring it back. A tap drops; two fingers look closer."
- **Slow picture**: "Running badly? {smooth} Smooth picture" / "Settings, Display puts it back." / "Smooth picture. To go back: Settings, Display, Graphics."
- **Lessons reworded on the glass only**: "On foot. Hold {flap} to take off again." / "Steady. Hold {land} before you touch down and let the wings do the work." / "File 8 found. Fly on: it keeps in the cabinet."
- **Press page**: the paragraph of places, the film's caption, the platforms, contents, download and controls lines, and the eight captions (`public/press/index.html`).

## Handoffs

No `handoff:` mark in the game's rules. Outside the interface: `src/render/graphics.ts` (vendored, marked `// Gull Britannia:`) asks for a software renderer by name and takes a finger's preset; `src/gull/game/coach.ts` can be told which actions the device has; `src/gull/game/actions.ts` has the app action `smooth` (N).

## Decisions for the owner

D310 to D315 in `reports/backlog.md`, each built as recommended but the last: the film as cut, two parts only for a thumb, Smooth for every finger, the 20-for-10 rule, Kingswear for below decks, and the pictures again after the next change to the town.

## Not got to, and still wrong

- Files 2 to 8 on the glass, and dropping. A second sitting of File 1 is not offered to a thumb.
- The film shows the town of 16 December with the old score.
- On the smallest glass an order is cut with dots after two or three lines; the whole of it is on the pause card.
- Vibration, left-handed buttons, and an "add to home screen" are not there.

**Only a real telephone can say:** whether it runs at a flyable rate and how hot it gets; whether a thumb finds the stick without looking; whether an iPhone's bars, notch and edge swipe take anything; whether its sound starts at the tap; how the preview looks in the social app itself.

## For `CLAUDE.md`

- **A finger flies File 1 and free flight, and no more, until its buttons say so.** `GLASS` (`src/gull/app/touch.ts`) is the list of actions the glass has and `GLASS_FILES` the files it is offered; a prompt or a lesson that asks for any other action is reworded there or left out (`glassWords`, `Coach.can`), and `tests/gull/touch.test.ts` plays File 1 with those actions alone and fails on a prompt that names another. So a new prompt in File 1 or free flight must be something a thumb can do. On the glass Mother and the feed sit in the middle column and the foot of the picture is the thumbs'; nothing may lie on a button (`touch` suite, 844×390 and 667×375). Upright, the game pauses under a card. A device whose main pointer is a finger starts on Smooth; elsewhere a picture under 20 frames a second for ten seconds is offered it once a visit (`src/gull/app/slowPicture.ts`), never on a software renderer. The counts on the pages before the game are `PLAYBILL` (`src/gull/app/playbill.ts`): a new file, second sitting or survey station changes it, the landing page and the press page together (`tests/gull/playbill.test.ts`). The pictures anyone sees before the game are taken by `tools/thumbs/press.cjs` from the moments in `poses.cjs`, on Balanced.
