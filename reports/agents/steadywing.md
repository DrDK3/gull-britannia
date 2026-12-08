# steadywing: an easy default flight (review rank 4)

Branch `agent/steadywing`, from `lead/firstminute` at e9001ff. Work in progress; this note is kept current.

## Before (`npx tsx tests/gull/flightmetrics.ts`, today's model, 8 December)

| Measure | Value |
| --- | --- |
| Hands off, view level | 7.2 m/s, sinking 0.72 m/s |
| Stall (pulled up hard, no flap) | recovers 0.77 s after levelling, loses 9.4 m |
| 180° turn at 13 m/s (sweep / look / key) | 2.43 / 2.35 / 2.17 s |
| Swoop, 45° dive 2 s then zoom | loses 29.2 m, regains 21.4 m (73%) |
| Flap top speed / dive top | 18.3 / 32 m/s |

## Progress

- [ ] steady flight in `gull.ts`, as a style on the gull
- [ ] the setting, carried to the game
- [ ] lessons for both styles
- [ ] pilots and assertions
- [ ] pictures
