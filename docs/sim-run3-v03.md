# 60-Day Simulation — v03

Config: `engine/config.ts` (v03). 60 days per run, 5 seeds (11, 202, 3003, 40004, 555), averaged. Solo home per run, Old town location for every group (isolates the group effect). House-sitter mode unused; the member plays every day.

Money figures are coins. "Income" is gross earnings over 60 days; "Pot" is what remains after actions, challenges and upkeep. avgRating is the mean daily rating over the last 30 days.

## Play styles x groups (spec 5.11: careless / sensible / optimal)

| Group | Style | Income | Spend | Pot | Upkeep | Stays | avg rating | Hosp. level | Home level | Rooms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| exotic | Careless | 193 | 1,178 | 28 | 265 | 2.0 | 4.40 | 1.0 | 1.0 | 0.0 |
| exotic | Sensible | 12,016 | 11,822 | 662 | 300 | 52.8 | 4.64 | 4.0 | 4.0 | 2.0 |
| exotic | Optimal | 12,690 | 12,614 | 1,062 | 300 | 69.4 | 4.87 | 5.0 | 4.0 | 1.8 |
| pristine | Careless | 178 | 1,110 | 22 | 260 | 2.0 | 4.09 | 1.0 | 1.0 | 0.0 |
| pristine | Sensible | 9,832 | 9,927 | 382 | 300 | 48.4 | 4.44 | 4.0 | 4.0 | 0.2 |
| pristine | Optimal | 11,708 | 12,157 | 408 | 300 | 76.2 | 4.85 | 4.8 | 4.0 | 0.6 |
| cozy | Careless | 178 | 1,284 | 93 | 118 | 2.0 | 4.59 | 1.0 | 1.0 | 0.0 |
| cozy | Sensible | 12,436 | 12,396 | 664 | 120 | 56.4 | 4.83 | 4.2 | 4.0 | 1.0 |
| cozy | Optimal | 12,755 | 13,175 | 550 | 120 | 82.0 | 4.95 | 5.2 | 4.0 | 0.2 |
| heritage | Careless | 171 | 584 | 0 | 447 | 2.0 | 3.06 | 1.0 | 1.0 | 0.0 |
| heritage | Sensible | 7,781 | 7,184 | 493 | 812 | 36.0 | 4.32 | 3.2 | 3.8 | 0.2 |
| heritage | Optimal | 13,339 | 12,779 | 821 | 900 | 78.6 | 4.90 | 5.0 | 4.0 | 1.0 |

## Pricing strategies x groups (dominance check)

All strategies use the sensible action and challenge policy; only pricing differs. Just-under-budget is the strategy the spec wants not to dominate.

| Group | Strategy | Income | avg rating | Pot | Stays |
| --- | --- | ---: | ---: | ---: | ---: |
| exotic | Fixed 80 | 4,755 | 4.81 | 185 | 57.0 |
| exotic | Lowball ~50% | 7,187 | 4.94 | 260 | 58.2 |
| exotic | Just under budget | 8,791 | 4.25 | 545 | 37.2 |
| exotic | Sweet spot ~87% | 11,245 | 4.65 | 674 | 52.6 |
| exotic | Premium ~105% | 0 | New | 0 | 0.0 |
| pristine | Fixed 80 | 7,405 | 4.57 | 243 | 79.6 |
| pristine | Lowball ~50% | 7,158 | 4.61 | 227 | 70.2 |
| pristine | Just under budget | 6,520 | 4.08 | 427 | 31.8 |
| pristine | Sweet spot ~87% | 9,925 | 4.45 | 352 | 50.0 |
| pristine | Premium ~105% | 0 | New | 0 | 0.0 |
| cozy | Fixed 80 | 7,189 | 4.79 | 222 | 78.0 |
| cozy | Lowball ~50% | 7,981 | 4.81 | 277 | 76.8 |
| cozy | Just under budget | 10,851 | 4.44 | 751 | 47.6 |
| cozy | Sweet spot ~87% | 11,692 | 4.80 | 426 | 57.2 |
| cozy | Premium ~105% | 0 | New | 0 | 0.0 |
| heritage | Fixed 80 | 5,738 | 4.54 | 221 | 66.0 |
| heritage | Lowball ~50% | 8,165 | 4.75 | 223 | 72.8 |
| heritage | Just under budget | 2,183 | 3.41 | 214 | 10.2 |
| heritage | Sweet spot ~87% | 9,654 | 4.49 | 520 | 46.2 |
| heritage | Premium ~105% | 0 | New | 0 | 0.0 |

## Automatic balance checks

### 1. Group growth spread (sensible style, spec 5.11 "similar total growth by day 60")
Best: cozy 12,436. Worst: heritage 7,781. Spread: **59.8%**. Target: within roughly 25%.

### 2. Strategy dominance (spec 5.11 "avoid a single dominant strategy")
- exotic: ranking Sweet spot ~87% 11,245 > Just under budget 8,791 > Lowball ~50% 7,187 > Fixed 80 4,755 > Premium ~105% 0. Just-under vs sweet-spot: -21.8%.
- pristine: ranking Sweet spot ~87% 9,925 > Fixed 80 7,405 > Lowball ~50% 7,158 > Just under budget 6,520 > Premium ~105% 0. Just-under vs sweet-spot: -34.3%.
- cozy: ranking Sweet spot ~87% 11,692 > Just under budget 10,851 > Lowball ~50% 7,981 > Fixed 80 7,189 > Premium ~105% 0. Just-under vs sweet-spot: -7.2%.
- heritage: ranking Sweet spot ~87% 9,654 > Lowball ~50% 8,165 > Fixed 80 5,738 > Just under budget 2,183 > Premium ~105% 0. Just-under vs sweet-spot: -77.4%.

### 3. Heritage as a starting group (spec 5.11: was too expensive)
Heritage income 7,781 vs upkeep 812 (Pristine: income 9,832, upkeep 300). Net of upkeep: Heritage 6,969, Pristine 9,532.

### 4. Careless player stays afloat (design principle: no punishment for absence)
- exotic: income 193, pot 28, avg rating 4.40, hospitality level 1.0.
- pristine: income 178, pot 22, avg rating 4.09, hospitality level 1.0.
- cozy: income 178, pot 93, avg rating 4.59, hospitality level 1.0.
- heritage: income 171, pot 0, avg rating 3.06, hospitality level 1.0.

### 5. Too-low pricing hurts (spec 5.6 "too low must also hurt")
- exotic: lowball 7,187 vs sweet spot 11,245 (-36.1%), avg rating 4.94 vs 4.65.
- pristine: lowball 7,158 vs sweet spot 9,925 (-27.9%), avg rating 4.61 vs 4.45.
- cozy: lowball 7,981 vs sweet spot 11,692 (-31.7%), avg rating 4.81 vs 4.80.
- heritage: lowball 8,165 vs sweet spot 9,654 (-15.4%), avg rating 4.75 vs 4.49.

## Seed variance (5 seeds, income range per combo)

| Group | Style/Strategy | min income | max income |
| --- | --- | ---: | ---: |
| exotic | Careless | 153 | 233 |
| exotic | Sensible | 11,557 | 12,471 |
| exotic | Optimal | 12,316 | 13,099 |
| exotic | Fixed 80 | 4,594 | 4,868 |
| exotic | Lowball ~50% | 6,833 | 7,659 |
| exotic | Just under budget | 5,709 | 10,975 |
| exotic | Sweet spot ~87% | 10,709 | 11,890 |
| exotic | Premium ~105% | 0 | 0 |
| pristine | Careless | 142 | 214 |
| pristine | Sensible | 9,051 | 10,734 |
| pristine | Optimal | 7,439 | 13,587 |
| pristine | Fixed 80 | 7,044 | 7,665 |
| pristine | Lowball ~50% | 4,715 | 8,451 |
| pristine | Just under budget | 4,313 | 8,563 |
| pristine | Sweet spot ~87% | 8,743 | 11,046 |
| pristine | Premium ~105% | 0 | 0 |
| cozy | Careless | 150 | 207 |
| cozy | Sensible | 11,952 | 13,365 |
| cozy | Optimal | 12,088 | 13,363 |
| cozy | Fixed 80 | 6,817 | 7,409 |
| cozy | Lowball ~50% | 7,688 | 8,288 |
| cozy | Just under budget | 9,180 | 11,973 |
| cozy | Sweet spot ~87% | 10,941 | 12,475 |
| cozy | Premium ~105% | 0 | 0 |
| heritage | Careless | 142 | 214 |
| heritage | Sensible | 2,783 | 11,664 |
| heritage | Optimal | 12,594 | 14,111 |
| heritage | Fixed 80 | 2,287 | 7,341 |
| heritage | Lowball ~50% | 5,076 | 9,704 |
| heritage | Just under budget | 97 | 6,985 |
| heritage | Sweet spot ~87% | 7,165 | 11,061 |
| heritage | Premium ~105% | 0 | 0 |
