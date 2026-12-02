# Gull Britannia 3.0: the complete campaign, release report

This replaces `reports/milestone-2.1.md` as the record of where the game stands. It covers what the game is now, what changed since 2.1 (with the numbers the agents measured), what is known to be wrong, what the owner still has to decide or do, and a script for a five-person playtest.

## What the game is now

A free seagull stealth comedy in the browser, live at https://drdk3.github.io/gull-britannia/, with a press page at `press/`. You are Operative SCRUMPY, a herring gull of Section G, over a real and solid Dartmouth in an alternate June 1967.

- **Six files**, each with its own day, tide, weather, cast, approaches and set piece, played in order: A Chip Off the Old Block (Bayard's Cove), The Inspection (the South Embankment), Low Tide (the Boat Float on the mud), Das Boot, Das Gull (a submarine at Sandquay, below decks), The Dachshund Exchange (the Higher Ferry in mist), The Last Ferry (the whole harbour after dark, in a rising gale). Par times 5, 6, 7, 7, 9 and 14 minutes: about an hour at par, one and a half to two hours the first time. Free flight in calm, breeze or gale.
- **The end of each file**: the other side's intercepted memorandum, Mother's debrief (File 6 adds an epilogue with the credits over the river), the performance review with an approach (Ghost, Shadow, Saboteur, Hooligan) and citations and reprimands entered on Form 7G, where Mother writes a line by hand.
- **The front door and the way out** (this round): a link preview that shows the game, a favicon set and manifest, a landing page for phones, Copy result and Save card on every review, a card for the whole of Form 7G, counting and a feedback link that the owner can switch on, a privacy note, a press page and itch.io notes.

## What changed since 2.1

2.1 had two playable files and a gate; the rest were designs. Each line below is from the agent's report in `reports/agents/`.

| Area | Change | Measured |
| --- | --- | --- |
| Flight (`flight.md`) | A new flight model and a wind field: ridge lift, lee sink, gusts seen on the water, kiting | Best glide 55.9:1 → 11.4:1 (a gull, not a sailplane); stall now recovers in 0.77 s losing 9.4 m (did not recover before); a 180° turn at 13 m/s banks 65° (no bank before); swoop recovery 61% → 73%; drop drift in File 1's breeze 1.07 m, marker within 0.15 m of the splat |
| Stealth (`stealth.md`) | The sentry's routine, suspicion, the alert ladder, approaches | Time the table is outside Borovsky's view 71% → 43%; his unwatched windows 48 s and 5 s → 11.0 s and 8.5 s in a 51 s round |
| Onboarding (`ux.md`) | One prompt at a time, by action name; the radio at reading speed with a log; the Ready card clear of the gull | Briefing 170 → 74 words before flying; from clicking File 1 to flying with the controls live 0.41 s |
| Interface (`ux2.md`) | Settings in tabs, remapping, controller, HUD and text scale, subtitle backgrounds, assists, the wind mark, camera lean, free-flight weather | `layout` 28 of 28 at three sizes, `keyboard` 13 of 13 (File 1 with real key events alone) |
| Story (`story.md`, `narrative.md`) | A bible, a brief for every file, the words as typed data; Mother notices (42 reactive moments), the garrison talks, the Wing talks back; intercepts, debriefs, Form 7G | 27 cast members; File 1 has 12 of 13 citations decided, File 2 8 of 10 |
| Art (`art.md`) | A new gull that reads against anything, new people, props, mud, boats, lamplight, effects | Mission 2's 17 people: about 425 meshes → 2 draw calls; File 3 from the Boat Float steps 635 → 515 draw calls |
| Files 3 to 6 (`m3.md` to `m6.md`) | Four new files, each flown end to end by a pilot with the player's inputs on the real town | `missions` suite 42 → 111 checks; File 6 adds 20 |
| Launch (`launch.md`, this round) | Link preview, favicons, phone landing page, share line and cards, counting (off), feedback link (off), privacy note, press page, itch.io notes | Lighthouse on the landing state: SEO 100, best practices 100, accessibility 100; press page 100 in all four categories. Load time unchanged (below) |

**Tests now.** `npm test`: 429 tests in 43 files (38 in 6 files at 2.1). Ten browser suites, each its own CI job: `a11y`, `a11yends`, `a11yfiles`, `gate`, `keyboard`, `launch` (33 checks), `layout`, `missions`, `onboarding`, `settings`.

**Load time** to the title screen, headless Chromium with software WebGL at 1280×720 (`tools/measure-load.cjs`, three runs): 8.25 s median on `main` before this round's work on a quiet machine (2.1 recorded 9.3 to 10.6 s). After it, on a machine shared with other agents (load average 5 to 9 on four cores), runs swing by a factor of two; measured interleaved, `main` gave 13.1, 18.5 and 17.6 s and this branch 16.2, 25.6 and 12.4 s. The desktop path is unchanged apart from a device check and some tags in the page's head, so there is no reason to expect a difference, and none could be measured.

## Known issues

From `reports/backlog.md` and the agents' "what is left":

- **Phones still download the game's code** (about 700 KB compressed) before the landing page decides; only the town's data waits. Lighthouse performance on the landing state is 77 (first paint 2.5 s, largest paint 5.2 s on its simulated slow phone). Splitting the game behind a dynamic import would fix it at the cost of one more round trip on a computer.
- **Loading is nine to ten seconds on a software renderer** (P-1): building the scene and compiling shaders. No load budget in CI (P-3).
- File 2: the Wing's footprint is not drawn (M2-1); a failed pass is expensive (M2-2); nothing says when the column is in front of the stand (M2-3); a single route (M2-5).
- File 1: a crate floats above the field-kitchen lane (F-9); the intercept's handwritten minute can contradict the report above it (F-8).
- File 3: the river is drawn over the dry Boat Float for the first ten seconds (F-10, in vendored water code).
- Files 4 to 6: the ferry, launch and pavilion are boxes close up; no paddle, winch or searchlight sound; the boom is hard to see from the castle; Mother and Voronova are small at the moment the last ferry goes (`m5.md`, `m6.md`).
- 1967: the modern Embankment, cars, yachts and street furniture; College Way (1969) still drawn; several buildings and vessels not yet replaced (E-1 to E-15).
- Untested: losing the graphics context (F-5); shader pre-compilation on real hardware (F-6).

## For the owner: decisions still open

1. **Files 5 and 6's clocks and weather**: File 5's 2.4× fiction clock and the halt's position; File 6's wind direction (from the north-north-west, against the bible's "upwind to the river mouth"), its sky set an hour early at 1.6×, and whether one hold of the searchlight should make the key late.
2. **File 5's escort and pasty route**: whether the escort should mind the courier more, and whether the pasty route flown perfectly should be a Ghost (it is a Shadow).
3. **Counting**: whether to switch it on at all (below). The privacy note in the credits follows the setting by itself.
4. **itch.io**: whether to list it there as well (notes in `press/itch-io.md`). Progress there is separate from GitHub Pages.
5. **The phone page**: whether to split the code so that phones download less (above).

## For the owner: things to do (each is off until done)

| To switch on | Do this | Then set |
| --- | --- | --- |
| Counting | Create a free GoatCounter site at goatcounter.com (no card needed); its code is the first part of its address | `VITE_GOATCOUNTER_CODE` (in the CI build step's `env`, or `GOATCOUNTER_CODE` in `src/gull/app/config.ts`) |
| Feedback | Make a free form (a Google Form, a Tally form) or decide on an address (`mailto:`) or the GitHub issues page | `VITE_FEEDBACK_URL` (or `FEEDBACK_URL` in `config.ts`) |
| An itch.io page | Create the page by following `public/press/itch-io.md`; upload a zip of `dist/` | Nothing in the code; optionally link it from the press page |
| A custom domain | Point it at GitHub Pages | `VITE_SITE_URL`, and the canonical and `og:` addresses in `index.html` and `press/index.html` |
| The `godot-v1` tag | GitHub → Releases → Draft a new release → tag `godot-v1`, target `godot-v1-archive` (backlog D2) | — |

After switching counting on, check one visit in GoatCounter's dashboard: a page view, `file-started/m1`, `first-take-off/m1`.

## A five-person playtest

**Who.** Five people who have not seen the game and are not told what it is beyond "a free game in the browser, about an hour". Aim for: two who play games every week (one of them plays stealth games), two who rarely play anything (one over 55), and one who has been to Dartmouth or Devon. At least one on a laptop with a trackpad and no mouse. Each plays alone, on their own computer if possible, in a quiet hour.

**Setup.** Send only the link. Ask them to share their screen and think aloud, or record them. Use a fresh browser profile (no saved progress). Do not switch counting on for the test: you will be watching.

**What to say.** "This is a game someone made. I want to see what it is like for a person who has never seen it. There are no wrong answers; when something is confusing, that is the game's fault. Please say what you are thinking as you go. I will not help unless you are stuck for two minutes. Play as far as you like, up to an hour."

**What not to say.** Do not name a control, explain the premise, say what a gull can do, mention scouting, Form 7G, the radio log, "Try again", or the share buttons, or praise or apologise. If asked "what do I do?", answer "what do you think it wants?"; after two minutes stuck, give one hint and write down exactly what it was.

**What to watch for, file by file.** Write down the time of each.

| File | Watch for |
| --- | --- |
| Before play | Do they read the title screen's line and the briefing, or skip? How long from the link to the first flight? Do they choose Click to fly, Keyboard only or Trackpad, and why? |
| 1, A Chip Off the Old Block | The first take-off and the first landing on the station roof: how many tries? Do they find lunch? Do they scout Borovsky and wait for his back, or dive in? Do they laugh at the tea? Do they read the intercept, or skip to the review? Did they notice Copy result or Save card? |
| 2, The Inspection | Do they find the stand and the mooring pile? Do they understand signalling the Wing from the hotel roof? The strike: did ON TARGET mean anything? How many passes? |
| 3, Low Tide | Do they understand "being read" through the glass? Do they walk on the mud? Do they find the tin, or free the Wing? |
| 4, Das Boot, Das Gull | Going below decks: do they find the hatch, and can they move inside? Is the cipher wheel's weight clear? Claustrophobic or fun? |
| 5, The Dachshund Exchange | Landing on a moving ferry in mist; the dog; the exchange in the chalk circle. Do they know where to be and when? |
| 6, The Last Ferry | The gale: fun or punishing? Do they follow the chain of tasks (warrant, key, searchlight, chain)? Does the ending land: the last ferry, the epilogue, the credits? |
| Throughout | Where they say "what?", sigh, or go quiet; what they read on the radio and what they miss; whether they open the pause menu's controls or radio log; any moment they lean in. Note every bug with the file and the time. |

**The five questions afterwards.**

1. In a sentence, what was the game about, and who were you?
2. What was the moment you enjoyed most, and the moment you most wanted to stop?
3. Was there a time you did not know what to do next? What would have told you?
4. How did the flying feel, in your own words?
5. Would you send it to someone? To whom, and what would you say when you did?

Afterwards, in one table: each person's furthest file, their time on File 1, the hints given, their answers, and every bug. The question that matters most for this release is whether a stranger finishes File 1 and wants to send it to someone.
