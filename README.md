# Open Door Collective — prototype

Working title (naming is open decision 14.1 in the spec). A low-key, asynchronous
browser game: each player runs a small guesthouse based on their real location;
friends share a pot, postcards and guests. Two minutes a day, nobody has to be
online at the same time, fully playable solo.

This repo currently contains **build-order steps 1-3** of the spec:

1. Text-only solo prototype (no backend, browser storage only)
2. The 60-day balance simulation, with results and a tuning pass
3. All game rules as a pure, tested, config-driven engine

Not yet built: backend, invite links, the social layer (Charter, world map,
passport), real weather/map inputs, art, payments. The daily events currently
use the seeded fallback table; Open-Meteo and OSM integration come later
(milestone 3).

## Run it

```bash
npm install
npm run dev       # text-only prototype at http://localhost:5173
npm test          # 49 engine unit tests
npm run build     # type-check + production build
npm run sim       # regenerate the 60-day simulation report data
```

The prototype saves to browser localStorage. "Start a new game" wipes it.

## Layout

| Path | What |
| --- | --- |
| `engine/` | Pure rules engine: no I/O, no DOM, deterministic and seeded. The future server-side daily tick imports this as-is. |
| `engine/config.ts` | Every number from spec section 5, tagged `[spec]` or `[placeholder]`. Tuning means editing this file, nothing else. |
| `engine/*.test.ts` | Unit tests, including guards that the spec numbers stay put. |
| `sim/` | 60-day simulation: 4 hidden groups × careless/sensible/optimal players, plus a pricing-strategy dominance sweep. |
| `src/` | Text-only React UI styled to follow the ten wireframe screens: A/B/C onboarding wizard, tabbed daily flow (Overview, Guesthouse, Reviews, Manage), End-of-day overlay with tomorrow teaser, first-day guided steps, and flat colored-shape scenes per hidden group. Still deliberately plain: if the loop is not fun as text, art will not fix it. |
| `docs/simulation-report.md` | Simulation findings, the v0.1 → v0.2 tuning rationale, and remaining balance issues. |

## Key results so far

See [docs/simulation-report.md](docs/simulation-report.md). Short version: with
the spec's own numbers the rating pins at 5.0 and "price just under budget"
dominates; two config tweaks (review base 1.5 → 1.2, amenities cap 15 → 10) fix
both, and the four hidden groups land within ~21% of each other under optimal
play. Remaining known issues (loose economy, Heritage death-spiral risk for
cautious players, linear action spam) are listed in the report with proposed
fixes for the next pass.

## Next steps (per the spec's build order)

1. Play the prototype for two weeks before any backend or art work.
2. Real inputs: weather (Open-Meteo) and map-based noise/amenities (OSM).
3. Backend, invite links, shared pot, postcards, house-sitter mode (milestone 4).
