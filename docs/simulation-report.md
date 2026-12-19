# 60-Day Balance Simulation Report

Milestone: build-order step 2 (spec section 10). Written before any backend work, as required.

- Engine: `engine/` (pure, tested, 49 unit tests passing)
- Config: `engine/config.ts` — every number from spec section 5, tagged `[spec]` or `[placeholder]`
- Runner: `npm run sim` (`sim/run.ts`), raw CSVs in `sim/results/`
- Full data: [sim-run1-as-spec.md](sim-run1-as-spec.md) (v0.1, numbers exactly as spec) and [sim-run2-tuned.md](sim-run2-tuned.md) (v0.2, after the tuning pass below)

## Method

60 days per run, 5 seeds (11, 202, 3003, 40004, 555), averaged. One solo home per run, Old town location for every hidden group so the group effect is isolated. Three play styles from spec 5.11:

- **Careless** — never reprices (stays at 80), never buys actions, never answers challenges (the timeout default resolves them).
- **Sensible** — prices at ~90% of the best arriving guest budget, buys suggested actions with a 100-coin reserve, answers challenges with patch.
- **Optimal** — grid-searches the price with the best expected value for today's arrivals (income plus a long-run value on review score), buys greedily, answers challenges with full when affordable.

Plus a pricing-strategy sweep (fixed 80 / lowball ~50% / just-under-budget / sweet spot ~87% / premium ~105%), all with the sensible action policy, to test the spec's worry that "always pricing just under budget" is dominant.

House-sitter mode was not exercised here (the member plays every day); it has its own tests.

## Run 1 — numbers exactly as the spec (v0.1)

Full tables: [sim-run1-as-spec.md](sim-run1-as-spec.md). Headline problems:

1. **Ratings pin at 5.00.** Every active strategy ends with avg rating 4.94–5.00. A maintained home trivially exceeds the review clamp, so rating stops carrying information. Because the rating never moves, the price-value term in the review formula has no effect on future budgets, and pricing becomes pure income maximisation.
2. **"Just under budget" is dominant** — the exact failure mode spec 5.11 warns about. It beat the sweet spot by 10–20% in exotic/pristine/cozy (only Heritage, where high prices lose premium guests, escaped).
3. **Amenities run away.** Local partners is repeatable with a linear +1, and the sim buys it constantly: amenities hit the clamp at 15, adding +1.5 review points and +20% location factor, erasing all location identity.
4. **The economy is very loose.** Gross income ~13,000 over 60 days versus ~2,900 total spending. Action prices (25–60) are noise; the pot balloons to 6,000+ with nothing to buy. Upgrades (the per-group growth route) are never worth choosing under any policy.

## Tuning pass (v0.1 → v0.2)

Two config-only changes, both to numbers the spec already marks as placeholder:

| Change | Old | New | Reason |
| --- | --- | --- | --- |
| `review.base` | 1.5 | 1.2 | Unpins the rating from the 5.0 clamp; makes price value matter again |
| `home.amenitiesClamp.max` | 15 | 10 | Stops the repeatable local-partners runaway |

No structural rule from the spec was touched: budgets, gates, income formula, wear, price-value tiers, capacity and challenge rules are unchanged, and the full spec-number test suite still passes.

## Run 2 — after tuning (v0.2)

Full tables: [sim-run2-tuned.md](sim-run2-tuned.md).

### Play styles x groups

| Group | Style | Income | Pot | Stays | avg rating | Hosp. level |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| exotic | Careless | 193 | 28 | 2.0 | 4.40 | 1.0 |
| exotic | Sensible | 11,190 | 4,312 | 52.6 | 4.75 | 4.0 |
| exotic | Optimal | 14,128 | 6,800 | 59.4 | 4.74 | 4.4 |
| pristine | Careless | 178 | 22 | 2.0 | 4.09 | 1.0 |
| pristine | Sensible | 10,401 | 3,557 | 51.6 | 4.71 | 4.2 |
| pristine | Optimal | 11,648 | 4,282 | 80.4 | 4.95 | 5.0 |
| cozy | Careless | 178 | 93 | 2.0 | 4.59 | 1.0 |
| cozy | Sensible | 11,612 | 4,309 | 56.8 | 4.80 | 4.6 |
| cozy | Optimal | 11,711 | 4,579 | 80.8 | 4.96 | 5.0 |
| heritage | Careless | 171 | 0 | 2.0 | 3.06 | 1.0 |
| heritage | Sensible | 8,635 | 2,830 | 40.0 | 4.48 | 3.4 |
| heritage | Optimal | 13,198 | 5,243 | 80.2 | 4.95 | 5.0 |

### What the tuning fixed

- **"Just under budget" is no longer dominant.** Sweet-spot pricing beats it in every group (−11% to −20% in exotic/pristine/cozy, −45% in heritage). Overpricing (105%) still correctly earns nothing, and lowballing still clearly underperforms the sweet spot (−25% to −42%), so the spec's "too low must also hurt" holds.
- **Ratings are alive.** They now live in a 3.8–5.0 band and respond to pricing and maintenance; the min-rating gates (family 4.0, business 4.4) create a real progression ladder instead of being instantly satisfied.
- **Skill matters.** Optimal beats Sensible in every group, and Sensible beats Careless by ~60x — but Careless never goes into debt and still ends with a positive pot (except heritage, see below).

### Remaining issues (recommendations, not yet applied)

1. **Heritage is high-variance and can death-spiral for cautious players.** Under the fixed sensible policy one seed earned only 208 coins in 60 days (range 208–11,551): priced at 90% of budget, reviews land just under the premium gates, business guests go elsewhere, and the 15/day upkeep drains the pot. Heritage needs either a gentler upkeep ramp for new groups or a rescue valve. The spec's decision to make it a level-5 unlock is confirmed as correct — it should not be a starting choice.
2. **The economy is still loose.** Income is still ~3–4x total spending. Actions should be meaningful choices, not auto-buys. Candidate fix for the next pass: scale action costs with home level, and make the per-group growth routes (add rooms / add sites / restoration projects) the real coin sinks.
3. **Repeatable actions with linear effects can still erase group character** (soundproof can drive noise to 0, erasing Pristine's designed noise weakness). Needs diminishing returns or per-stat floors, an engine change beyond a config tweak.
4. **Upgrades are never worth it.** No policy buys them: +10 rate and +20 to one stat for 100–400 coins loses to simple maintenance. Tie unlocks (rooms, capacity) to upgrades so they become the growth path, per spec 5.2.
5. **Careless play flatlines at ~2 stays per 60 days.** Not punished (pot stays non-negative) but not fun either: wear drives cleanliness below the 40 floor and every segment stops arriving. The planned fix is in-spec already — house-sitter mode should slowly maintain the home, not just keep it running. Verify at milestone 4.
6. **Exotic variance is confirmed** (just-under income range 5,335–10,972 across seeds), matching the spec's expectation for the weather-sensitive group. Keep an eye on it in playtests; the sim's spread is tolerable, but a single unlucky week should still feel okay in the moment.

## Verdict

The core loop is simulatable, deterministic, and balanced enough to playtest: with v0.2 numbers the pricing sweet spot exists and moves (premium segments appear only as ratings climb), no single pricing strategy dominates, and the four groups land within ~21% of each other under optimal play (14.1k / 11.6k / 11.7k / 13.2k). The numbers are still placeholders until humans play them. Next step per the build order: play the text-only prototype for two weeks before any backend or art work.
