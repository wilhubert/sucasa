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
npm run dev       # responsive prototype at http://localhost:5173
npm test          # 107 engine unit tests + 8 registry tests + 10 app flow smoke tests
npm run build     # type-check + production build
npm run sim       # regenerate the 60-day simulation report data
```

The prototype saves to browser localStorage (game, decor, waves, home-base spot). "Start over" wipes it.

## Layout

| Path | What |
| --- | --- |
| `engine/` | Pure rules engine: no I/O, no DOM, deterministic and seeded. The future server-side daily tick imports this as-is. |
| `engine/config.ts` | Every number from spec section 5, tagged `[spec]` or `[placeholder]`. Tuning means editing this file, nothing else. |
| `engine/personas.ts` | Named-guest persona layer: weighted house picks per archetype, a ~15% off-type booking chance, and the difficult-guest rules (stricter rating gate + review penalty, soothed by matching decor/upgrades). Data-driven via the optional `config.personas` section; inactive when no registry is injected, so the simulation runs the segment-only path. |
| `engine/booking.ts` | The tactical booking layer (v0.5): booking conflicts for contested slots, red-flag screening with the turn-away fairness rule, last-minute cancellations, co-host standby referrals, early check-in / late check-out requests with the turnover crunch, and mid-stay amenity breakdowns. All numbers live in `config.booking` / `config.amenityIssue`; dormant without a persona registry, so the simulation and the spec-guard runs are unchanged. |
| `engine/*.test.ts` | Unit tests, including guards that the spec numbers stay put. |
| `sim/` | 60-day simulation: 4 hidden groups × careless/sensible/optimal players, plus a pricing-strategy dominance sweep. |
| `tailwind.config.js` | The "SuCasa — Ocean & Warm Stone" design system (colors, Boogaloo/Capriola/Sono type, 4px spacing, motion tokens) extracted from the design screens. |
| `src/` | Responsive React UI (one layout per screen, mobile-first with `md:` desktop variants): Join / Choose guesthouse onboarding, Co-host Map (geolocation, live friend times via `Intl.DateTimeFormat`, client-side distance math, co-host standby referrals), Overview, Your Guesthouse (interactive decoration scene, red-flag clue chips, booking conflict decisions), Manage (price, actions, amenity breakdown answers, co-host challenge), Reviews (one-tap host replies that recover fame), Guest Directory (all 60 personas), End of day, Welcome back. All screens share the engine's `GameState`; decor, waves and the player's spot persist in localStorage. |
| `src/data/guests.ts` | The 60-guest persona registry (12 archetypes × 5 guests, incl. Party-Risk, VIP Critic, Wellness and Event Group): avatars from `public/images/personas/`, origin cities, stay lengths, per-guesthouse booking weights, likes and review quotes. Injected into the engine as `GAME_CONFIG`; arrivals, stays and reviews then carry `personaId`s the screens render. |
| `src/app.smoke.test.tsx` | jsdom smoke test walking the full player flow. |
| `docs/simulation-report.md` | Simulation findings, the v0.1 → v0.2 tuning rationale, and remaining balance issues. |

## Key results so far

See [docs/simulation-report.md](docs/simulation-report.md). Short version: with
the spec's own numbers the rating pins at 5.0 and "price just under budget"
dominates; the v0.2 config tweaks (review base 1.5 → 1.2, amenities cap 15 → 10)
fixed both. The v0.3 economy pass then made spending matter: maintenance costs
scale with home level, per-group growth purchases (rooms / sites / restoration
projects) are the real coin sink and are gated by home level so upgrades become
the growth path, and soundproofing has logarithmic returns with a per-group
noise floor so Pristine's weakness survives optimisation. Under optimal play
the four groups land within ~14% of each other. The top remaining issue is
Heritage for cautious players (upkeep ramp / rescue valve), listed in the
report with the other open items.

## Next steps (per the spec's build order)

1. Play the prototype for two weeks before any backend or art work.
2. Real inputs: weather (Open-Meteo) and map-based noise/amenities (OSM).
3. Backend, invite links, shared pot, postcards, house-sitter mode (milestone 4).
