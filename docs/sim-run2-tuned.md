# 60-Day Simulation — v0.2 tuned

Config: `engine/config.ts` (v0.2 tuned). 60 days per run, 5 seeds (11, 202, 3003, 40004, 555), averaged. Solo home per run, Old town location for every group (isolates the group effect). House-sitter mode unused; the member plays every day.

Money figures are coins. "Income" is gross earnings over 60 days; "Pot" is what remains after actions, challenges and upkeep. avgRating is the mean daily rating over the last 30 days.

## Play styles x groups (spec 5.11: careless / sensible / optimal)

| Group | Style | Income | Pot | Upkeep | Stays | avg rating | Hosp. level | Home level |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| exotic | Careless | 193 | 28 | 265 | 2.0 | 4.40 | 1.0 | 1.0 |
| exotic | Sensible | 11,190 | 4,312 | 300 | 52.6 | 4.75 | 4.0 | 1.0 |
| exotic | Optimal | 14,128 | 6,800 | 300 | 59.4 | 4.74 | 4.4 | 1.0 |
| pristine | Careless | 178 | 22 | 260 | 2.0 | 4.09 | 1.0 | 1.0 |
| pristine | Sensible | 10,401 | 3,557 | 300 | 51.6 | 4.71 | 4.2 | 1.0 |
| pristine | Optimal | 11,648 | 4,282 | 300 | 80.4 | 4.95 | 5.0 | 1.0 |
| cozy | Careless | 178 | 93 | 118 | 2.0 | 4.59 | 1.0 | 1.0 |
| cozy | Sensible | 11,612 | 4,309 | 120 | 56.8 | 4.80 | 4.6 | 1.0 |
| cozy | Optimal | 11,711 | 4,579 | 120 | 80.8 | 4.96 | 5.0 | 1.0 |
| heritage | Careless | 171 | 0 | 447 | 2.0 | 3.06 | 1.0 | 1.0 |
| heritage | Sensible | 8,635 | 2,830 | 750 | 40.0 | 4.48 | 3.4 | 1.0 |
| heritage | Optimal | 13,198 | 5,243 | 900 | 80.2 | 4.95 | 5.0 | 1.0 |

## Pricing strategies x groups (dominance check)

All strategies use the sensible action and challenge policy; only pricing differs. Just-under-budget is the strategy the spec wants not to dominate.

| Group | Strategy | Income | avg rating | Pot | Stays |
| --- | --- | ---: | ---: | ---: | ---: |
| exotic | Fixed 80 | 4,733 | 4.91 | 181 | 57.0 |
| exotic | Lowball ~50% | 6,247 | 4.98 | 232 | 57.0 |
| exotic | Just under budget | 9,295 | 4.33 | 2,804 | 42.0 |
| exotic | Sweet spot ~87% | 10,692 | 4.81 | 3,715 | 53.8 |
| exotic | Premium ~105% | 0 | New | 0 | 0.0 |
| pristine | Fixed 80 | 6,542 | 4.81 | 231 | 79.0 |
| pristine | Lowball ~50% | 7,384 | 4.85 | 578 | 79.6 |
| pristine | Just under budget | 8,691 | 4.35 | 2,405 | 42.0 |
| pristine | Sweet spot ~87% | 9,808 | 4.71 | 2,990 | 52.0 |
| pristine | Premium ~105% | 0 | New | 0 | 0.0 |
| cozy | Fixed 80 | 6,526 | 4.81 | 254 | 79.4 |
| cozy | Lowball ~50% | 7,522 | 4.84 | 719 | 79.8 |
| cozy | Just under budget | 8,961 | 4.32 | 2,467 | 44.0 |
| cozy | Sweet spot ~87% | 11,172 | 4.82 | 3,836 | 58.6 |
| cozy | Premium ~105% | 0 | New | 3 | 0.0 |
| heritage | Fixed 80 | 6,291 | 4.77 | 233 | 77.2 |
| heritage | Lowball ~50% | 8,266 | 4.85 | 831 | 78.4 |
| heritage | Just under budget | 4,369 | 3.79 | 1,036 | 20.2 |
| heritage | Sweet spot ~87% | 8,012 | 4.47 | 2,195 | 40.0 |
| heritage | Premium ~105% | 0 | New | 0 | 0.0 |

## Automatic balance checks

### 1. Group growth spread (sensible style, spec 5.11 "similar total growth by day 60")
Best: cozy 11,612. Worst: heritage 8,635. Spread: **34.5%**. Target: within roughly 25%.

### 2. Strategy dominance (spec 5.11 "avoid a single dominant strategy")
- exotic: ranking Sweet spot ~87% 10,692 > Just under budget 9,295 > Lowball ~50% 6,247 > Fixed 80 4,733 > Premium ~105% 0. Just-under vs sweet-spot: -13.1%.
- pristine: ranking Sweet spot ~87% 9,808 > Just under budget 8,691 > Lowball ~50% 7,384 > Fixed 80 6,542 > Premium ~105% 0. Just-under vs sweet-spot: -11.4%.
- cozy: ranking Sweet spot ~87% 11,172 > Just under budget 8,961 > Lowball ~50% 7,522 > Fixed 80 6,526 > Premium ~105% 0. Just-under vs sweet-spot: -19.8%.
- heritage: ranking Lowball ~50% 8,266 > Sweet spot ~87% 8,012 > Fixed 80 6,291 > Just under budget 4,369 > Premium ~105% 0. Just-under vs sweet-spot: -45.5%.

### 3. Heritage as a starting group (spec 5.11: was too expensive)
Heritage income 8,635 vs upkeep 750 (Pristine: income 10,401, upkeep 300). Net of upkeep: Heritage 7,885, Pristine 10,101.

### 4. Careless player stays afloat (design principle: no punishment for absence)
- exotic: income 193, pot 28, avg rating 4.40, hospitality level 1.0.
- pristine: income 178, pot 22, avg rating 4.09, hospitality level 1.0.
- cozy: income 178, pot 93, avg rating 4.59, hospitality level 1.0.
- heritage: income 171, pot 0, avg rating 3.06, hospitality level 1.0.

### 5. Too-low pricing hurts (spec 5.6 "too low must also hurt")
- exotic: lowball 6,247 vs sweet spot 10,692 (-41.6%), avg rating 4.98 vs 4.81.
- pristine: lowball 7,384 vs sweet spot 9,808 (-24.7%), avg rating 4.85 vs 4.71.
- cozy: lowball 7,522 vs sweet spot 11,172 (-32.7%), avg rating 4.84 vs 4.82.
- heritage: lowball 8,266 vs sweet spot 8,012 (3.2%), avg rating 4.85 vs 4.47.

## Seed variance (5 seeds, income range per combo)

| Group | Style/Strategy | min income | max income |
| --- | --- | ---: | ---: |
| exotic | Careless | 153 | 233 |
| exotic | Sensible | 8,228 | 12,788 |
| exotic | Optimal | 13,275 | 14,653 |
| exotic | Fixed 80 | 4,522 | 4,868 |
| exotic | Lowball ~50% | 5,993 | 6,589 |
| exotic | Just under budget | 5,335 | 10,972 |
| exotic | Sweet spot ~87% | 8,053 | 11,790 |
| exotic | Premium ~105% | 0 | 0 |
| pristine | Careless | 142 | 214 |
| pristine | Sensible | 8,012 | 11,490 |
| pristine | Optimal | 10,842 | 12,445 |
| pristine | Fixed 80 | 6,281 | 6,688 |
| pristine | Lowball ~50% | 6,847 | 7,665 |
| pristine | Just under budget | 4,946 | 11,619 |
| pristine | Sweet spot ~87% | 7,571 | 10,673 |
| pristine | Premium ~105% | 0 | 0 |
| cozy | Careless | 150 | 207 |
| cozy | Sensible | 10,192 | 12,500 |
| cozy | Optimal | 10,859 | 12,523 |
| cozy | Fixed 80 | 6,346 | 6,704 |
| cozy | Lowball ~50% | 7,417 | 7,666 |
| cozy | Just under budget | 5,196 | 11,662 |
| cozy | Sweet spot ~87% | 10,957 | 11,578 |
| cozy | Premium ~105% | 0 | 0 |
| heritage | Careless | 142 | 214 |
| heritage | Sensible | 208 | 11,551 |
| heritage | Optimal | 12,406 | 13,745 |
| heritage | Fixed 80 | 6,201 | 6,385 |
| heritage | Lowball ~50% | 7,956 | 8,459 |
| heritage | Just under budget | 167 | 9,570 |
| heritage | Sweet spot ~87% | 202 | 10,915 |
| heritage | Premium ~105% | 0 | 0 |
