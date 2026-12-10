# flight2: a herring gull's flight (owner's decision O-8)

Branch `agent/flight2` from `origin/main`. **Running draft**: updated at each pushed step.

## Status

- [x] `docs/flight/herring-gull.md`: the bird, 34 rows, each with source and sureness.
- [ ] The model: the bird's polar, stall, power (sustained and burst), turn limits, take-off, flare and hover.
- [ ] `tests/gull/herringgull.test.ts`: the table's rows, flown.
- [ ] Pilots, lessons, the drawn gull, settings.

## Design (as planned before the code)

Both styles fly the same bird; the hands-off help ("Standard issue") only decides when to beat the wings, within the
bird's sustained power. The bird: best glide 11 at 10 m/s, stall 6.6 m/s, sustained power 20 W/kg (about 1 m/s climb
at cruise, 17.5 m/s level), a burst of 40 W/kg from a store of breath (about 7 s), at most 3 g and 70° of bank, the
pivot on the tail only below flying speed, a take-off that needs wind or a second of hard beats, a brake that is a
flare and then a hover the bird pays for.
