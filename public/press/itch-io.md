# Gull Britannia on itch.io: notes for a listing

itch.io shows an HTML game inside an iframe on its own domain (`html-classic.itch.zone`). The game was checked the way
itch.io embeds it: a 960×600 frame on another origin, with `allowfullscreen` (browser suite `launch`, part l5).

## What works in a frame

| | In the frame |
| --- | --- |
| Loading to the title screen | Works. The frame is wide enough, so the phone page is not shown. Every path in the build is relative, so it runs from itch.io's sub-folder as it does from the main site (gull-britannia.pages.dev). |
| "Click to fly" (mouse capture, pointer lock) | Works: the click inside the frame captures the mouse; Esc releases it. |
| Full screen | Works when the frame allows it (itch.io's "Fullscreen button" option adds `allowfullscreen`). Without it the button does nothing and nothing breaks. |
| Saving progress, settings and Form 7G | Works, in the browser's storage for that site. Progress on itch.io is separate from progress on the main site (gull-britannia.pages.dev): a player starting there starts at File 1. |
| Keyboard | Works once the frame has been clicked (the first click on the title screen does it). |
| Phones | itch.io's own mobile view shows the same landing page. Thumbs can fly File 1 and free flight only, so mark the game as not for mobile. |

## Upload

1. `npm run build`, then zip the **contents** of `dist/` (not the folder): `cd dist && zip -r ../gull-britannia.zip .`
   Leave out the source maps (`find dist -name '*.map' -delete` first): they are about 9 MB and not needed.
2. New project: Kind of project **HTML**; upload the zip; tick **This file will be played in the browser**.
3. Embed options: **Embed in page**, viewport **960 × 600**; tick **Fullscreen button** and **Click to launch in
   fullscreen** off (the game has its own Ready card); tick **Mobile friendly** off.
4. Pricing: **No payments** (the game is free and has no account or purchases).
5. Classification: Genre *Action* (or *Simulation*); tags `stealth`, `comedy`, `flight`, `birds`, `three-js`,
   `open-data`, `singleplayer`, `browser`. Input: keyboard, mouse, gamepad,
   touchscreen (File 1 and free flight). Accessibility: configurable controls,
   subtitles, interactive tutorial, high contrast (the HUD plates).
6. Cover image 630 × 500: cut it from `docs/screenshots/launch/og_base.jpg` (the
   link preview without its title), the sentry and the gull in it. Screenshots: the eight in `press/`
   (`shots/`), 960 × 540.
7. Link back to the home page, https://gull-britannia.pages.dev/, and to the source code.

## Short text for the page

> Dartmouth, Devon, 1967. The town is under occupation. The gulls are not.
>
> You are Operative SCRUMPY, a herring gull of the Resistance, over a real and solid Dartmouth. Steal a dispatch from a
> sentry at his tea, break up a parade, rob a submarine and see the garrison off on the last ferry. Six files, about an
> hour at par, a postscript, and one more to be found. Afterwards both sides do the paperwork.
>
> Best with a keyboard and mouse; keyboard alone, a trackpad and a controller work too. Free, no account, no adverts.

## Counting

If the owner switches counting on (`VITE_GOATCOUNTER_CODE`), plays on itch.io are counted too: the page path is the
itch.io frame's, so they can be told apart from the main site (gull-britannia.pages.dev) in GoatCounter.
