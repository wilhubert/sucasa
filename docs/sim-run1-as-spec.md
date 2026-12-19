# 60-Day Simulation — v0.1 as-spec

Config: `engine/config.ts` (v0.1 as-spec). 60 days per run, 5 seeds (11, 202, 3003, 40004, 555), averaged. Solo home per run, Old town location for every group (isolates the group effect). House-sitter mode unused; the member plays every day.

Money figures are coins. "Income" is gross earnings over 60 days; "Pot" is what remains after actions, challenges and upkeep. avgRating is the mean daily rating over the last 30 days.

## Play styles x groups (spec 5.11: careless / sensible / optimal)

| Group | Style | Income | Pot | Upkeep | Stays | avg rating | Hosp. level | Home level |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| exotic | Careless | 193 | 28 | 265 | 2.0 | 4.68 | 1.0 | 1.0 |
| exotic | Sensible | 13,638 | 6,195 | 300 | 58.2 | 5.00 | 5.0 | 1.0 |
| exotic | Optimal | 16,259 | 8,872 | 300 | 59.4 | 4.98 | 5.0 | 1.0 |
| pristine | Careless | 178 | 22 | 260 | 2.0 | 4.38 | 1.0 | 1.0 |
| pristine | Sensible | 13,246 | 5,784 | 300 | 58.2 | 5.00 | 5.0 | 1.0 |
| pristine | Optimal | 12,919 | 5,555 | 300 | 80.6 | 5.00 | 6.0 | 1.0 |
| cozy | Careless | 178 | 93 | 118 | 2.0 | 4.86 | 1.0 | 1.0 |
| cozy | Sensible | 13,273 | 5,920 | 120 | 58.4 | 5.00 | 5.0 | 1.0 |
| cozy | Optimal | 12,987 | 5,795 | 120 | 80.8 | 5.00 | 6.0 | 1.0 |
| heritage | Careless | 171 | 0 | 447 | 2.0 | 3.45 | 1.0 | 1.0 |
| heritage | Sensible | 13,501 | 5,843 | 900 | 55.2 | 5.00 | 4.6 | 1.0 |
| heritage | Optimal | 14,325 | 6,367 | 900 | 80.0 | 5.00 | 6.0 | 1.0 |

## Pricing strategies x groups (dominance check)

All strategies use the sensible action and challenge policy; only pricing differs. Just-under-budget is the strategy the spec wants not to dominate.

| Group | Strategy | Income | avg rating | Pot | Stays |
| --- | --- | ---: | ---: | ---: | ---: |
| exotic | Fixed 80 | 4,791 | 5.00 | 177 | 58.2 |
| exotic | Lowball ~50% | 6,921 | 5.00 | 345 | 58.0 |
| exotic | Just under budget | 14,441 | 4.98 | 7,443 | 54.0 |
| exotic | Sweet spot ~87% | 12,865 | 5.00 | 5,426 | 58.6 |
| exotic | Premium ~105% | 0 | New | 0 | 0.0 |
| pristine | Fixed 80 | 6,448 | 5.00 | 247 | 78.2 |
| pristine | Lowball ~50% | 6,816 | 4.96 | 860 | 66.8 |
| pristine | Just under budget | 13,738 | 4.94 | 6,800 | 53.4 |
| pristine | Sweet spot ~87% | 12,484 | 5.00 | 4,993 | 58.4 |
| pristine | Premium ~105% | 0 | New | 0 | 0.0 |
| cozy | Fixed 80 | 6,523 | 5.00 | 247 | 79.8 |
| cozy | Lowball ~50% | 8,184 | 5.00 | 1,193 | 79.2 |
| cozy | Just under budget | 15,030 | 4.98 | 7,729 | 58.0 |
| cozy | Sweet spot ~87% | 12,503 | 5.00 | 5,149 | 59.0 |
| cozy | Premium ~105% | 0 | New | 3 | 0.0 |
| heritage | Fixed 80 | 6,342 | 5.00 | 264 | 78.2 |
| heritage | Lowball ~50% | 8,828 | 5.00 | 1,299 | 76.2 |
| heritage | Just under budget | 11,165 | 4.66 | 5,279 | 40.8 |
| heritage | Sweet spot ~87% | 12,838 | 5.00 | 5,016 | 56.0 |
| heritage | Premium ~105% | 0 | New | 0 | 0.0 |

## Automatic balance checks

### 1. Group growth spread (sensible style, spec 5.11 "similar total growth by day 60")
Best: exotic 13,638. Worst: pristine 13,246. Spread: **3.0%**. Target: within roughly 25%.

### 2. Strategy dominance (spec 5.11 "avoid a single dominant strategy")
- exotic: ranking Just under budget 14,441 > Sweet spot ~87% 12,865 > Lowball ~50% 6,921 > Fixed 80 4,791 > Premium ~105% 0. Just-under vs sweet-spot: 12.3%.
- pristine: ranking Just under budget 13,738 > Sweet spot ~87% 12,484 > Lowball ~50% 6,816 > Fixed 80 6,448 > Premium ~105% 0. Just-under vs sweet-spot: 10.0%.
- cozy: ranking Just under budget 15,030 > Sweet spot ~87% 12,503 > Lowball ~50% 8,184 > Fixed 80 6,523 > Premium ~105% 0. Just-under vs sweet-spot: 20.2%.
- heritage: ranking Sweet spot ~87% 12,838 > Just under budget 11,165 > Lowball ~50% 8,828 > Fixed 80 6,342 > Premium ~105% 0. Just-under vs sweet-spot: -13.0%.

### 3. Heritage as a starting group (spec 5.11: was too expensive)
Heritage income 13,501 vs upkeep 900 (Pristine: income 13,246, upkeep 300). Net of upkeep: Heritage 12,601, Pristine 12,946.

### 4. Careless player stays afloat (design principle: no punishment for absence)
- exotic: income 193, pot 28, avg rating 4.68, hospitality level 1.0.
- pristine: income 178, pot 22, avg rating 4.38, hospitality level 1.0.
- cozy: income 178, pot 93, avg rating 4.86, hospitality level 1.0.
- heritage: income 171, pot 0, avg rating 3.45, hospitality level 1.0.

### 5. Too-low pricing hurts (spec 5.6 "too low must also hurt")
- exotic: lowball 6,921 vs sweet spot 12,865 (-46.2%), avg rating 5.00 vs 5.00.
- pristine: lowball 6,816 vs sweet spot 12,484 (-45.4%), avg rating 4.96 vs 5.00.
- cozy: lowball 8,184 vs sweet spot 12,503 (-34.5%), avg rating 5.00 vs 5.00.
- heritage: lowball 8,828 vs sweet spot 12,838 (-31.2%), avg rating 5.00 vs 5.00.

## Seed variance (5 seeds, income range per combo)

| Group | Style/Strategy | min income | max income |
| --- | --- | ---: | ---: |
| exotic | Careless | 153 | 233 |
| exotic | Sensible | 12,913 | 14,546 |
| exotic | Optimal | 15,770 | 16,923 |
| exotic | Fixed 80 | 4,666 | 4,895 |
| exotic | Lowball ~50% | 6,623 | 7,212 |
| exotic | Just under budget | 11,054 | 16,634 |
| exotic | Sweet spot ~87% | 12,256 | 13,471 |
| exotic | Premium ~105% | 0 | 0 |
| pristine | Careless | 142 | 214 |
| pristine | Sensible | 12,824 | 14,104 |
| pristine | Optimal | 11,883 | 13,790 |
| pristine | Fixed 80 | 6,146 | 6,697 |
| pristine | Lowball ~50% | 1,066 | 8,589 |
| pristine | Just under budget | 10,492 | 15,628 |
| pristine | Sweet spot ~87% | 12,118 | 13,130 |
| pristine | Premium ~105% | 0 | 0 |
| cozy | Careless | 150 | 207 |
| cozy | Sensible | 12,864 | 14,148 |
| cozy | Optimal | 12,197 | 14,106 |
| cozy | Fixed 80 | 6,311 | 6,785 |
| cozy | Lowball ~50% | 7,844 | 8,361 |
| cozy | Just under budget | 14,653 | 15,747 |
| cozy | Sweet spot ~87% | 12,136 | 13,140 |
| cozy | Premium ~105% | 0 | 0 |
| heritage | Careless | 142 | 214 |
| heritage | Sensible | 12,462 | 14,261 |
| heritage | Optimal | 12,872 | 15,336 |
| heritage | Fixed 80 | 6,209 | 6,477 |
| heritage | Lowball ~50% | 8,022 | 9,318 |
| heritage | Just under budget | 229 | 15,213 |
| heritage | Sweet spot ~87% | 12,300 | 13,339 |
| heritage | Premium ~105% | 0 | 0 |
