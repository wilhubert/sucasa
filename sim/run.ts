// 60-day balance simulation (build order step 2, spec 5.11).
// Runs each hidden group with careless, sensible and optimal players, plus a
// pricing-strategy sweep, across several seeds, and writes
// docs/simulation-report.md plus CSVs under sim/results/.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG } from '../engine/config';
import type { GameConfig } from '../engine/config';
import type { GroupId } from '../engine/types';
import { createGame, playDay, previewDay } from '../engine/tick';
import { ratingOf } from '../engine/reviews';
import { hospitalityInfo } from '../engine/hospitality';
import { ALL_POLICIES, policyById, type PolicyId } from './players';

const DAYS = 60;
const SEEDS = [11, 202, 3003, 40004, 555];

const GROUP_SETUP: Record<GroupId, { accommodation: string; location: 'oldTown' }> = {
  exotic: { accommodation: 'houseboat', location: 'oldTown' },
  pristine: { accommodation: 'apartment', location: 'oldTown' },
  cozy: { accommodation: 'cottage', location: 'oldTown' },
  heritage: { accommodation: 'manorWing', location: 'oldTown' },
};

interface RunResult {
  policy: PolicyId;
  group: GroupId;
  seed: number;
  pot: number;
  income: number;
  spend: number; // actions + challenges
  upkeep: number;
  totalStays: number;
  skipped: number;
  cancelled: number;
  avgRating: number; // mean daily rating over the last 30 days (0 = never rated)
  finalRating: number; // 0 = never rated
  hospitalityLevel: number;
  homeLevel: number;
  rooms: number;
  challengesResolved: number;
}

function runOnce(cfg: GameConfig, group: GroupId, policyId: PolicyId, seed: number): RunResult {
  const setup = GROUP_SETUP[group];
  let state = createGame({
    seed,
    groupName: 'sim',
    cfg,
    homes: [{ memberId: 'm1', accommodation: setup.accommodation, group, location: setup.location }],
  });
  const policy = policyById(policyId);
  let income = 0;
  let spend = 0;
  let upkeep = 0;
  let skipped = 0;
  let cancelled = 0;
  let challengesResolved = 0;
  const ratings: number[] = [];

  for (let day = 1; day <= DAYS; day++) {
    const preview = previewDay(state, cfg);
    const decision = policy.decide({ cfg, state, home: state.homes[0], preview });
    const played = playDay(state, [decision], cfg);
    state = played.state;
    const homeLog = played.log.homes[0];
    income += homeLog.income;
    upkeep += homeLog.upkeep;
    spend += played.log.spend - homeLog.upkeep;
    for (const r of homeLog.results) {
      if (r.status === 'skipped') skipped += 1;
      if (r.status === 'cancelled') cancelled += 1;
    }
    challengesResolved += played.log.challenges.length;
    const rating = ratingOf(cfg, state.homes[0]);
    ratings.push(rating ?? 0);
  }

  const last30 = ratings.slice(-30).filter((r) => r > 0);
  return {
    policy: policyId,
    group,
    seed,
    pot: state.pot,
    income,
    spend,
    upkeep,
    totalStays: state.homes[0].totalStays,
    skipped,
    cancelled,
    avgRating: last30.length > 0 ? last30.reduce((a, b) => a + b, 0) / last30.length : 0,
    finalRating: ratingOf(cfg, state.homes[0]) ?? 0,
    hospitalityLevel: hospitalityInfo(cfg, state.hospitalityXp).level,
    homeLevel: state.homes[0].level,
    rooms: state.homes[0].rooms,
    challengesResolved,
  };
}

function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

function fmt(n: number, digits = 0): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function main(): void {
  const args = process.argv.slice(2);
  const tag = args.find((a) => a.startsWith('--tag='))?.slice(6) ?? 'run';
  const outFile = args.find((a) => a.startsWith('--out='))?.slice(6) ?? 'simulation-report.md';
  const csvFile = args.find((a) => a.startsWith('--csv='))?.slice(6) ?? 'sim-results.csv';
  const cfg = CONFIG;
  const groups: GroupId[] = ['exotic', 'pristine', 'cozy', 'heritage'];
  const styleIds: PolicyId[] = ['careless', 'sensible', 'optimal'];
  const strategyIds: PolicyId[] = ['fixed80', 'lowball', 'justUnder', 'sweetSpot', 'premium'];

  const results: RunResult[] = [];
  for (const group of groups) {
    for (const policy of [...styleIds, ...strategyIds]) {
      for (const seed of SEEDS) {
        results.push(runOnce(cfg, group, policy, seed));
      }
    }
  }

  // ---- CSV dump ------------------------------------------------------------
  mkdirSync(join(process.cwd(), 'sim', 'results'), { recursive: true });
  const csvHeader = 'policy,group,seed,pot,income,spend,upkeep,stays,skipped,cancelled,avgRating,finalRating,hospitality,homeLevel,rooms,challenges';
  const csvLines = results.map((r) =>
    [r.policy, r.group, r.seed, r.pot, r.income, r.spend, r.upkeep, r.totalStays, r.skipped, r.cancelled, r.avgRating.toFixed(2), r.finalRating.toFixed(2), r.hospitalityLevel, r.homeLevel, r.rooms, r.challengesResolved].join(',')
  );
  writeFileSync(join(process.cwd(), 'sim', 'results', csvFile), [csvHeader, ...csvLines].join('\n'));

  // ---- Aggregates ----------------------------------------------------------
  const agg = (group: GroupId, policy: PolicyId) => {
    const rs = results.filter((r) => r.group === group && r.policy === policy);
    return {
      pot: mean(rs.map((r) => r.pot)),
      income: mean(rs.map((r) => r.income)),
      spend: mean(rs.map((r) => r.spend)),
      upkeep: mean(rs.map((r) => r.upkeep)),
      stays: mean(rs.map((r) => r.totalStays)),
      avgRating: mean(rs.map((r) => r.avgRating)),
      finalRating: mean(rs.map((r) => r.finalRating)),
      hospitality: mean(rs.map((r) => r.hospitalityLevel)),
      homeLevel: mean(rs.map((r) => r.homeLevel)),
      rooms: mean(rs.map((r) => r.rooms)),
      incomeMin: Math.min(...rs.map((r) => r.income)),
      incomeMax: Math.max(...rs.map((r) => r.income)),
    };
  };

  const label = (id: PolicyId) => ALL_POLICIES.find((p) => p.id === id)!.label;
  const lines: string[] = [];
  lines.push(`# 60-Day Simulation — ${tag}`, '');
  lines.push(`Config: \`engine/config.ts\` (${tag}). ${DAYS} days per run, ${SEEDS.length} seeds (${SEEDS.join(', ')}), averaged. Solo home per run, Old town location for every group (isolates the group effect). House-sitter mode unused; the member plays every day.`, '');
  lines.push('Money figures are coins. "Income" is gross earnings over 60 days; "Pot" is what remains after actions, challenges and upkeep. avgRating is the mean daily rating over the last 30 days.', '');

  lines.push('## Play styles x groups (spec 5.11: careless / sensible / optimal)', '');
  lines.push('| Group | Style | Income | Spend | Pot | Upkeep | Stays | avg rating | Hosp. level | Home level | Rooms |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const group of groups) {
    for (const style of styleIds) {
      const a = agg(group, style);
      lines.push(`| ${group} | ${label(style)} | ${fmt(a.income)} | ${fmt(a.spend)} | ${fmt(a.pot)} | ${fmt(a.upkeep)} | ${fmt(a.stays, 1)} | ${a.avgRating ? fmt(a.avgRating, 2) : 'New'} | ${fmt(a.hospitality, 1)} | ${fmt(a.homeLevel, 1)} | ${fmt(a.rooms, 1)} |`);
    }
  }
  lines.push('');

  lines.push('## Pricing strategies x groups (dominance check)', '');
  lines.push('All strategies use the sensible action and challenge policy; only pricing differs. Just-under-budget is the strategy the spec wants not to dominate.', '');
  lines.push('| Group | Strategy | Income | avg rating | Pot | Stays |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: |');
  for (const group of groups) {
    for (const strategy of strategyIds) {
      const a = agg(group, strategy);
      lines.push(`| ${group} | ${label(strategy)} | ${fmt(a.income)} | ${a.avgRating ? fmt(a.avgRating, 2) : 'New'} | ${fmt(a.pot)} | ${fmt(a.stays, 1)} |`);
    }
  }
  lines.push('');

  // ---- Auto-computed checks -------------------------------------------------
  lines.push('## Automatic balance checks', '');

  // 1. Group spread (sensible style): total growth similar by day 60?
  const sensibleIncomes = groups.map((g) => ({ g, a: agg(g, 'sensible') }));
  const best = sensibleIncomes.reduce((a, b) => (b.a.income > a.a.income ? b : a));
  const worst = sensibleIncomes.reduce((a, b) => (b.a.income < a.a.income ? b : a));
  const spread = (best.a.income / worst.a.income - 1) * 100;
  lines.push(`### 1. Group growth spread (sensible style, spec 5.11 "similar total growth by day 60")`);
  lines.push(`Best: ${best.g} ${fmt(best.a.income)}. Worst: ${worst.g} ${fmt(worst.a.income)}. Spread: **${fmt(spread, 1)}%**. Target: within roughly 25%.`, '');

  // 2. Dominance: justUnder vs sweetSpot and the rest, per group and overall.
  lines.push('### 2. Strategy dominance (spec 5.11 "avoid a single dominant strategy")');
  for (const group of groups) {
    const ranked = strategyIds
      .map((s) => ({ s, income: agg(group, s).income }))
      .sort((a, b) => b.income - a.income);
    const justUnder = agg(group, 'justUnder').income;
    const sweetSpot = agg(group, 'sweetSpot').income;
    lines.push(
      `- ${group}: ranking ${ranked.map((r) => `${label(r.s)} ${fmt(r.income)}`).join(' > ')}. Just-under vs sweet-spot: ${fmt(((justUnder - sweetSpot) / sweetSpot) * 100, 1)}%.`
    );
  }
  lines.push('');

  // 3. Heritage starting-group viability (spec 5.11).
  const heritage = agg('heritage', 'sensible');
  const pristine = agg('pristine', 'sensible');
  lines.push('### 3. Heritage as a starting group (spec 5.11: was too expensive)');
  lines.push(`Heritage income ${fmt(heritage.income)} vs upkeep ${fmt(heritage.upkeep)} (Pristine: income ${fmt(pristine.income)}, upkeep ${fmt(pristine.upkeep)}). Net of upkeep: Heritage ${fmt(heritage.income - heritage.upkeep)}, Pristine ${fmt(pristine.income - pristine.upkeep)}.`, '');

  // 4. Careless player is not punished into ruin (design principle 2).
  lines.push('### 4. Careless player stays afloat (design principle: no punishment for absence)');
  for (const group of groups) {
    const c = agg(group, 'careless');
    lines.push(`- ${group}: income ${fmt(c.income)}, pot ${fmt(c.pot)}, avg rating ${c.avgRating ? fmt(c.avgRating, 2) : 'New'}, hospitality level ${fmt(c.hospitality, 1)}.`);
  }
  lines.push('');

  // 5. Suspicion rule bites: lowball vs sweetSpot.
  lines.push('### 5. Too-low pricing hurts (spec 5.6 "too low must also hurt")');
  for (const group of groups) {
    const low = agg(group, 'lowball');
    const sweet = agg(group, 'sweetSpot');
    lines.push(`- ${group}: lowball ${fmt(low.income)} vs sweet spot ${fmt(sweet.income)} (${fmt(((low.income - sweet.income) / sweet.income) * 100, 1)}%), avg rating ${low.avgRating ? fmt(low.avgRating, 2) : 'New'} vs ${sweet.avgRating ? fmt(sweet.avgRating, 2) : 'New'}.`);
  }
  lines.push('');

  lines.push('## Seed variance (5 seeds, income range per combo)', '');
  lines.push('| Group | Style/Strategy | min income | max income |');
  lines.push('| --- | --- | ---: | ---: |');
  for (const group of groups) {
    for (const policy of [...styleIds, ...strategyIds]) {
      const a = agg(group, policy);
      lines.push(`| ${group} | ${label(policy)} | ${fmt(a.incomeMin)} | ${fmt(a.incomeMax)} |`);
    }
  }
  lines.push('');

  const report = lines.join('\n');
  mkdirSync(join(process.cwd(), 'docs'), { recursive: true });
  writeFileSync(join(process.cwd(), 'docs', outFile), report);
  console.log(report);
  console.log(`\nReport written to docs/${outFile}`);
  console.log(`CSV written to sim/results/${csvFile}`);
}

main();
