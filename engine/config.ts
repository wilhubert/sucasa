// ---------------------------------------------------------------------------
// Game configuration: every number from spec section 5 lives here.
//
// Tags:
//   [spec]       number taken directly from the build spec
//   [placeholder] a guess inherited from the throwaway prototype or made for
//                 this build; must be validated by simulation and playtests
//
// No gameplay constant should appear anywhere else in the engine.
// ---------------------------------------------------------------------------

import type { ActionId, ChallengeId, EventId, GroupId, SegmentId } from './types';

/** One named guest persona in the engine's eyes: rules data only, no flavour. */
export interface PersonaEntry {
  id: string;
  /** Engine segment the persona arrives as; keeps budgets and gates coherent. */
  segment: SegmentId;
  /** Registry archetype id (e.g. 'partyRisk'); drives the booking-layer rules. */
  archetype?: string;
  /** Booking weight per accommodation id; missing key counts as 0. */
  houses: Record<string, number>;
  /** Decor/amenity tags that make an off-beaten-path booking feel at home. */
  likes: string[];
}

/**
 * The persona layer (v0.4): named guests with per-guesthouse booking weights.
 * Optional — when `guests` is empty (or the section is absent) the engine
 * behaves exactly as before, so the simulation and the spec tests are
 * unaffected until the UI injects a registry.
 */
export interface PersonaRules {
  /** Chance an arrival books a guesthouse their archetype ignores anyway. */
  offTypeChance: number; // [placeholder] ~15% per build spec
  /** House weights below this count as "off the beaten path" for the guest. */
  mismatchWeightFloor: number; // [placeholder]
  /** Minimum home rating a difficult (mismatched, unsoothed) guest demands. */
  mismatchRatingThreshold: number; // [placeholder]
  /** Review score penalty a difficult guest applies after an off-type stay. */
  mismatchScorePenalty: number; // [placeholder]
  /** Tags provided by bought actions (count > 0), e.g. soundproof -> 'quiet'. */
  sootheTagFromActions: Partial<Record<ActionId, string>>;
  /** The registry itself; injected from src/data/guests.ts by the UI. */
  guests: PersonaEntry[];
}

export interface SegmentConfig {
  label: string;
  baseBudget: number; // [spec]
  /** Minimum home rating; null means the segment accepts unrated homes. [spec] */
  minRating: number | null; // [spec]
  minCleanliness: number; // [spec]
  minComfort: number; // [spec]
  noiseSensitivity: number; // [spec]
  amenityWeight: number; // [spec]
  arrivalWeight: number; // [placeholder] relative chance of appearing per day
  /** Premium segments avoid homes whose price looks suspiciously low. [placeholder] */
  premium: boolean; // [placeholder]
}

export interface EventConfig {
  label: string;
  budgetMultiplier: number; // [spec]
  tipMultiplier: number; // [spec]
  amenityDelta: number; // [spec] applies to the location for the day
  noiseDelta: number; // [spec] applies to the location for the day
  weight: number; // [placeholder] fallback when real weather is unavailable
}

export interface GroupConfig {
  label: string;
  accommodations: { id: string; label: string }[]; // [spec] types in a group play identically
  /** Multiplier on arrivals per day. [placeholder] interpretation of the spec's strength/weakness prose */
  demandMultiplier: number; // [placeholder]
  /** Daily upkeep paid from the shared pot. [placeholder] */
  upkeepPerDay: number; // [placeholder]
  /** Permanent noise modifier for this kind of building. [placeholder] */
  inherentNoise: number; // [placeholder]
  /** Fame gained per successful stay on top of normal wear. [placeholder] */
  fameGainPerStay: number; // [placeholder]
  /** Scales how strongly the day's event swings guest budgets (1 = normal). [placeholder] */
  weatherSensitivity: number; // [placeholder]
  /** Base stays per day before growth purchases; the second only ever happens at a bargain price (spec 5.5). */
  maxStaysPerDay: number; // [placeholder] (bargain rule itself is [spec])
  /** Multipliers on segment arrival weights. [placeholder] */
  segmentWeightBias: Partial<Record<SegmentId, number>>; // [placeholder]
  /** Per-group growth route (rooms / sites / restoration projects, spec 5.2). [placeholder] */
  growth: { label: string; effect: string };
}

export interface ChallengeConfig {
  label: string;
  cost: number; // [spec] full response
  rewardCoins: number; // [spec]
  rewardRating: number; // [spec] applied to the affected home(s)
  affectsAllHomes: boolean; // [placeholder] group-wide vs single-home reward
}

/**
 * The tactical booking layer (v0.5): booking conflicts, red-flag screening,
 * last-minute cancellations, co-host standby referrals, turnover requests and
 * archetype behaviour. All of it rides on the persona registry — with no
 * registry injected (the simulation and the spec-guard runs) the engine
 * behaves exactly as before.
 */
export interface BookingConfig {
  /** Booking conflicts: when more candidates fit than there are slots, the last open slot is offered as a choice instead of auto-filled in queue order. */
  conflict: {
    /** Fame thanks from your co-hosts when the runner-up is passed to a co-host. [placeholder] */
    passToCoHostFame: number;
    /** Co-host assists gained per guest passed to a co-host. [placeholder] */
    passToCoHostAssists: number;
  };
  /** Red-flag screening: subtle warning signs in a booking note. [placeholder] */
  redFlag: {
    /** Chance an arrival of an archetype carries red-flag clues (0 = never). */
    chanceByArchetype: Record<string, number>;
    /** Booking-note clue templates; 1-2 are joined with ' · '. */
    noteTemplates: string[];
    /** Applied when a red-flag guest is let stay. */
    stay: {
      /** Extra cleanliness wear for the stay. */
      cleanlinessHit: number;
      /** Chance the neighbours file a noise strike. */
      noiseStrikeChance: number;
      /** Noise the strike adds to the home (worse). */
      noiseStrikeNoise: number;
      /** Fame the strike costs (negative). */
      noiseStrikeFame: number;
    };
  };
  /** Early check-in / late check-out requests and the turnover crunch. [placeholder] */
  requests: {
    /** Chance an arrival of an archetype asks for an overlapping time. */
    chanceByArchetype: Record<string, number>;
    /** Extra cleanliness wear when overlapping times are accepted on a 2+ stay day. */
    crunchCleanliness: number;
    /** Share of the tip lost when the request is declined. */
    declineTipPenalty: number;
    /** Review score penalty when the request is declined. */
    declineRatingPenalty: number;
  };
  /** Last-minute cancellations of a confirmed booking at day start. [placeholder] */
  cancellation: {
    chance: number;
  };
  /** Co-host standby: an overbooked co-host sends a waitlisted guest to the open slot. [placeholder] */
  referral: {
    /** Chance a cancellation is followed by a co-host's offer. */
    chance: number;
    /** Registry archetypes your co-hosts prefer to send (wellness guests are ideal standby referrals). */
    archetypePool: string[];
    /** Fame thanks for hosting a co-host's overflow guest. */
    fameBonus: number;
  };
  /** Per-archetype income multipliers (party pays out, event groups fill the pot). [placeholder] */
  archetypeIncomeMult: Record<string, number>;
  /** VIP critic archetype: generous when spotless, harsh when an amenity is broken. [placeholder] */
  critic: {
    archetype: string;
    bonus: { fame: number; reviewBonus: number; minCleanliness: number; minAmenities: number };
    broken: { fame: number; reviewPenalty: number };
  };
}

/** One bookable amenity that can break for the day (Wi-Fi, heating, ...). [placeholder] */
export interface AmenityIssueEntry {
  label: string;
  /** Steep solo rush-repair cost paid from the pot. */
  rushRepairCost: number;
  /** Review score penalty for every stay while it stays broken. */
  reviewPenalty: number;
}

export interface AmenityIssueConfig {
  /** Chance one amenity is broken for the day. [placeholder] */
  chance: number;
  /** Co-host assists a co-host supply/repair boost costs. */
  coHostFixAssists: number;
  table: Record<string, AmenityIssueEntry>;
}

/** Host replies on sub-par checkout reviews. [placeholder] */
export interface HostReplyOption {
  id: string;
  label: string;
  /** Reply text posted under the review. */
  text: string;
  /** Coins taken from the pot (0 for free replies). */
  cost: number;
}

export interface HostReplyConfig {
  /** Fame recovered when a reply is posted. */
  replyFameRecovery: number;
  /** Only reviews scoring below this offer replies. */
  minScore: number;
  options: HostReplyOption[];
}

export interface GameConfig {
  economy: {
    startingPot: number; // [spec] 1000
    homeCost: number; // [spec] 600 per home, paid when a member joins
  };

  home: {
    initial: {
      cleanliness: number; // [spec]
      comfort: number; // [spec]
      fame: number; // [spec]
      rate: number; // [spec]
      level: number; // [spec]
    };
    statClamp: { min: number; max: number }; // [placeholder]
    fameClamp: { min: number; max: number }; // [placeholder]
    noiseClamp: { min: number; max: number }; // [placeholder]
    amenitiesClamp: { min: number; max: number }; // [placeholder]
    /** Days during which the accommodation type can still be switched. [spec] */
    switchWindowDays: number; // [spec 5.2]
  };

  locations: Record<
    'oldTown' | 'canalSide' | 'stationArea' | 'quietSuburb',
    { label: string; noise: number; amenities: number } // [spec 5.7] area presets
  >;

  groups: Record<GroupId, GroupConfig>;

  segments: Record<SegmentId, SegmentConfig>;

  personas?: PersonaRules;

  /** Tactical booking layer; dormant while no persona registry is injected. */
  booking: BookingConfig;

  /** Mid-stay amenity breakdowns; dormant while no persona registry is injected. */
  amenityIssue: AmenityIssueConfig;

  /** Host replies on checkout reviews (independent of the persona layer). */
  reviews: HostReplyConfig;

  arrivals: {
    min: number; // [placeholder] "a few guests per day"
    extra: number; // [placeholder] additional candidate guests
    extraChance: number; // [placeholder]
  };

  events: Record<EventId, EventConfig>;

  hosting: {
    starFactor: {
      unrated: number; // [spec] 0.85
      base: number; // [spec] 0.7
      perRating: number; // [spec] 0.1
    };
    locationFactor: {
      perAmenity: number; // [spec] 0.02
      baseline: number; // [spec] 5
    };
    income: {
      fameDivisor: number; // [spec] income = (rate + fame/2) * tipMultiplier
      highRatingBonus: {
        amount: number; // [spec] 20
        minRating: number; // [spec] 4.5
        minPriceRatio: number; // [spec] 0.9 of effective budget
      };
    };
    wear: {
      cleanliness: number; // [spec] -15 per stay
      comfort: number; // [spec] -5
      fame: number; // [spec] -5
    };
    /** Optional breakfast service: a per-guest day cost for happier reviews. */
    breakfast: {
      costPerGuest: number;
      reviewBonus: number;
      /** Persona soothe tag a served breakfast counts as (wins over food lovers). */
      sootheTag: string;
    };
    /** A second stay in one day only happens at or below this price ratio. [spec] */
    bargainRatio: number; // [spec] 0.7
    /** Unrated (New) homes only attract segments whose min rating is this or lower. [spec 5.3] */
    unratedMaxMinRating: number; // [spec] 3.5
  };

  review: {
    base: number; // [spec] 1.5
    cleanlinessWeight: number; // [spec] 0.012
    comfortWeight: number; // [spec] 0.01
    amenitiesWeight: number; // [spec] 0.1 (times segment amenity weight)
    noiseWeight: number; // [spec] 0.1 (times segment noise sensitivity)
    clamp: { min: number; max: number }; // [spec] 1 to 5
    priceValue: {
      bargain: number; // [spec] 1.0 at <= 70% of budget
      good: number; // [spec] 0.8 up to 85%
      fair: number; // [spec] 0.3 up to 95%
      none: number; // [spec] 0 above
    };
    /** Rating = average of the last N review scores plus adjustments. [spec] */
    ratingWindow: number; // [spec] 8
    /** Prices below this ratio of expected budget look suspicious. [placeholder] */
    suspicion: {
      priceRatio: number; // [placeholder] ~50%
      scorePenalty: number; // [placeholder]
    };
    comments: {
      positive: Record<'cleanliness' | 'comfort' | 'amenities' | 'noise' | 'price' | 'suspicion', string>;
      negative: Record<'cleanliness' | 'comfort' | 'amenities' | 'noise' | 'price' | 'suspicion', string>;
      neutral: string[]; // [placeholder]
    };
  };

  actions: {
    [K in Exclude<ActionId, 'upgrade' | 'growth'>]: {
      label: string;
      cost: number;
      cleanliness?: number;
      comfort?: number;
      fame?: number;
      noise?: number;
      amenities?: number;
      /** For promote: also suggested while fame is below this. [placeholder] */
      suggestBelowFame?: number;
    };
  } & {
    upgrade: {
      label: string;
      costPerLevel: number; // [spec] 100 * level
      maxLevel: number; // [spec] 4
      rateBonus: number; // [spec] +10
      statBonus: number; // [spec] +20 to a chosen stat
    };
    /**
     * Per-group growth route: each purchase adds +1 stay slot, costs
     * costBase * costFactor^purchases, and requires home level > purchases
     * (upgrades are the gateway to growth). [placeholder, v0.3 economy sink]
     */
    growth: {
      costBase: number;
      costFactor: number;
      /** Noise reduction cap per purchase follows a logarithmic curve (see actions.ts). */
    };
  };

  /** How many suggested actions the Manage screen shows before "More actions". [spec 5.8] */
  suggestedActionsCount: number; // [spec] 2-3

  challenges: {
    /** First challenges fire when total guests hosted reach these numbers. [spec] */
    triggerAtTotalStays: number[]; // [spec] 2, 4, 6
    /** Afterwards, a challenge appears every N days. [placeholder] */
    intervalDays: number; // [placeholder]
    /** Response window; after this the default resolves it. [placeholder, spec says 48-72h] */
    windowDays: number;
    defaultResponse: 'patch'; // [placeholder] non-punitive default
    patchCostFactor: number; // [spec] half cost
    patchRewardFactor: number; // [spec] half reward
    ignoreRatingPenalty: number; // [placeholder] small rating penalty for ignoring
    table: Record<ChallengeId, ChallengeConfig>; // [spec 5.9]
  };

  hospitality: {
    /** XP per successful stay, scaled by the review score. [placeholder] */
    xpPerStayScore: number; // [placeholder] xp = score * this
    /** Cumulative XP needed to reach level n is levelStep * (n-1) * n. [placeholder] */
    levelStep: number; // [placeholder]
  };

  season: {
    lengthDays: number; // [spec] 4-6 weeks; 35 days chosen
  };

  sitter: {
    /** Chance each candidate guest still arrives at an absent member's home. [placeholder] */
    arrivalChance: number; // [placeholder]
    wearMultiplier: number; // [placeholder]
  };

  refusal: {
    /**
     * Fame lost for each turned-away guest who would have booked that day.
     * Word-of-mouth: recoverable via Promote (+15 fame), converted ~$2.3/fame.
     * Refusing a guest who could not have booked anyway costs nothing.
     */
    famePenalty: number; // [placeholder]
    /**
     * Turning away a guest with red-flag clues is free and flags them to the
     * co-hosts, so friends get a warning if that guest applies again.
     */
    redFlagFamePenalty: number; // [placeholder, v0.5]
  };

  heritageUnlock: {
    hospitalityLevel: number; // [spec ~5]; [decision needed: level only or level + saved amount]
    savedAmount: number | null; // null = level only (default until the owner decides)
  };

  /** Optional group features (spec 5.10) — implemented but not wired into the solo flow. */
  crossStay: {
    minRating: number; // [spec]
    minCleanliness: number; // [spec]
    minComfort: number; // [spec]
    rewardCoins: number; // [spec]
    rewardGuests: number; // [spec]
    rewardRating: number; // [spec]
    upkeepCleanliness: number; // [spec]
  };

  wager: {
    perSeasonLimit: number; // [spec]
    stake: number; // [spec]
    safeThreshold: number; // [spec] 10.4
    safePayout: number; // [spec] 150
    riskyThreshold: number; // [spec] 11.0
    riskyPayout: number; // [spec] 220
    lossRatingPenalty: number; // [spec] 0.1
  };
}

export const CONFIG: GameConfig = {
  economy: {
    startingPot: 1000,
    homeCost: 600,
  },

  home: {
    initial: { cleanliness: 60, comfort: 50, fame: 20, rate: 80, level: 1 },
    statClamp: { min: 0, max: 100 },
    fameClamp: { min: 0, max: 999 },
    noiseClamp: { min: 0, max: 10 },
    // [placeholder, tuned in v0.2] 10 instead of 15: repeatable local-partner
    // buys were stacking amenities without limit and erasing location identity.
    amenitiesClamp: { min: 0, max: 10 },
    switchWindowDays: 3,
  },

  locations: {
    oldTown: { label: 'Old town', noise: 7, amenities: 9 },
    canalSide: { label: 'Canal side', noise: 4, amenities: 7 },
    stationArea: { label: 'Station area', noise: 8, amenities: 6 },
    quietSuburb: { label: 'Quiet suburb', noise: 2, amenities: 3 },
  },

  groups: {
    exotic: {
      label: 'Exotic',
      accommodations: [
        { id: 'houseboat', label: 'Houseboat' },
        { id: 'treehouse', label: 'Treehouse' },
        { id: 'windmill', label: 'Windmill' },
        { id: 'lighthouse', label: 'Lighthouse' },
      ],
      demandMultiplier: 0.9,
      upkeepPerDay: 5,
      inherentNoise: 0,
      fameGainPerStay: 3,
      weatherSensitivity: 1.5,
      maxStaysPerDay: 1,
      segmentWeightBias: {},
      growth: { label: 'Add a site', effect: 'Open a second structure for guests' },
    },
    pristine: {
      label: 'Pristine',
      accommodations: [
        { id: 'apartment', label: 'Apartment' },
        { id: 'cityHouse', label: 'City house' },
        { id: 'loft', label: 'Loft' },
      ],
      demandMultiplier: 1.2,
      upkeepPerDay: 5,
      inherentNoise: 2,
      fameGainPerStay: 0,
      weatherSensitivity: 1,
      maxStaysPerDay: 2,
      segmentWeightBias: {},
      growth: { label: 'Add a room', effect: 'One more bookable room per night' },
    },
    cozy: {
      label: 'Cozy',
      accommodations: [
        { id: 'cottage', label: 'Cottage' },
        { id: 'cabin', label: 'Cabin' },
        { id: 'farmhouse', label: 'Farmhouse' },
        { id: 'chalet', label: 'Chalet' },
      ],
      demandMultiplier: 0.8,
      upkeepPerDay: 2,
      inherentNoise: -2,
      fameGainPerStay: 0,
      weatherSensitivity: 0.8,
      maxStaysPerDay: 2,
      segmentWeightBias: {},
      growth: { label: 'Add a guest room', effect: 'A warm spare room for one more stay' },
    },
    heritage: {
      label: 'Heritage',
      accommodations: [
        { id: 'manorWing', label: 'Manor wing' },
        { id: 'castle', label: 'Castle' },
        { id: 'riad', label: 'Riad' },
      ],
      demandMultiplier: 1.0,
      upkeepPerDay: 15,
      inherentNoise: 0,
      fameGainPerStay: 1,
      weatherSensitivity: 1,
      maxStaysPerDay: 2,
      segmentWeightBias: { businessTraveler: 1.6, couple: 1.3, budgetTraveler: 0.4 },
      growth: { label: 'Restoration project', effect: 'Restore a wing for one more stay' },
    },
  },

  segments: {
    budgetTraveler: {
      label: 'Budget traveler',
      baseBudget: 90,
      minRating: null,
      minCleanliness: 40,
      minComfort: 30,
      noiseSensitivity: 0.3,
      amenityWeight: 1.0,
      arrivalWeight: 1.0,
      premium: false,
    },
    couple: {
      label: 'Couple',
      baseBudget: 140,
      minRating: 3.5,
      minCleanliness: 55,
      minComfort: 45,
      noiseSensitivity: 0.6,
      amenityWeight: 0.8,
      arrivalWeight: 1.0,
      premium: false,
    },
    family: {
      label: 'Family',
      baseBudget: 170,
      minRating: 4.0,
      minCleanliness: 60,
      minComfort: 55,
      noiseSensitivity: 1.0,
      amenityWeight: 0.5,
      arrivalWeight: 0.8,
      premium: false,
    },
    businessTraveler: {
      label: 'Business traveler',
      baseBudget: 200,
      minRating: 4.4,
      minCleanliness: 65,
      minComfort: 50,
      noiseSensitivity: 0.9,
      amenityWeight: 0.7,
      arrivalWeight: 0.6,
      premium: true,
    },
  },

  arrivals: {
    min: 2,
    extra: 2,
    extraChance: 0.4,
  },

  // [placeholder, v0.4] Persona layer tuning; the registry itself is injected
  // from src/data/guests.ts (GAME_CONFIG). Empty here = pre-persona behaviour,
  // which is what the simulation and the spec-guard tests run against.
  personas: {
    offTypeChance: 0.15,
    mismatchWeightFloor: 1,
    mismatchRatingThreshold: 4.3,
    mismatchScorePenalty: 0.7,
    sootheTagFromActions: { soundproof: 'quiet' },
    guests: [],
  },

  // [placeholder, v0.5] Tactical booking layer. Dormant without a persona
  // registry: the simulation and the spec-guard tests run the registry-free
  // path, which is unchanged from v0.4.
  booking: {
    conflict: {
      passToCoHostFame: 2,
      passToCoHostAssists: 1,
    },
    redFlag: {
      chanceByArchetype: { partyRisk: 0.6, nightOwl: 0.2 },
      noteTemplates: [
        'Bringing 4 friends along',
        'Arriving around 11 PM',
        'Planning a little get-together',
        'Might bring the party back here',
      ],
      stay: {
        cleanlinessHit: -12,
        noiseStrikeChance: 0.6,
        noiseStrikeNoise: 2,
        noiseStrikeFame: -3,
      },
    },
    requests: {
      chanceByArchetype: { eventGroup: 0.5, partyRisk: 0.25 },
      crunchCleanliness: -10,
      declineTipPenalty: 0.15,
      declineRatingPenalty: 0.1,
    },
    cancellation: {
      chance: 0.12,
    },
    referral: {
      chance: 0.75,
      archetypePool: ['wellness'],
      fameBonus: 2,
    },
    archetypeIncomeMult: { partyRisk: 1.25, eventGroup: 1.2 },
    critic: {
      archetype: 'vipCritic',
      bonus: { fame: 5, reviewBonus: 0.5, minCleanliness: 80, minAmenities: 6 },
      broken: { fame: -5, reviewPenalty: -0.8 },
    },
  },

  amenityIssue: {
    chance: 0.15,
    coHostFixAssists: 1,
    table: {
      wifi: { label: 'Wi-Fi is down', rushRepairCost: 90, reviewPenalty: -0.6 },
      heating: { label: 'Heating is out', rushRepairCost: 110, reviewPenalty: -0.7 },
      hotWater: { label: 'Hot water is gone', rushRepairCost: 100, reviewPenalty: -0.7 },
    },
  },

  // [placeholder, v0.5] Host replies: one-tap options on sub-par reviews.
  reviews: {
    replyFameRecovery: 4,
    minScore: 4.0,
    options: [
      {
        id: 'explainFix',
        label: 'Explain the fix',
        text: 'Fixed before the next check-in — thank you for telling us.',
        cost: 0,
      },
      {
        id: 'smallPerk',
        label: 'Send a small perk',
        text: 'A little local treat is on its way to you.',
        cost: 15,
      },
      {
        id: 'personalNote',
        label: 'Personal note',
        text: 'We read this aloud at dinner and did better the very next day.',
        cost: 0,
      },
    ],
  },

  events: {
    sunnyWeekend: {
      label: 'Sunny weekend',
      budgetMultiplier: 1.1,
      tipMultiplier: 1.1,
      amenityDelta: 1,
      noiseDelta: 0,
      weight: 0.3,
    },
    rainyWeek: {
      label: 'Rainy week',
      budgetMultiplier: 0.9,
      tipMultiplier: 0.9,
      amenityDelta: -1,
      noiseDelta: 0,
      weight: 0.25,
    },
    cityFestival: {
      label: 'City festival',
      budgetMultiplier: 1.3,
      tipMultiplier: 1.3,
      amenityDelta: 0,
      noiseDelta: 2,
      weight: 0.15,
    },
    quietSeason: {
      label: 'Quiet season',
      budgetMultiplier: 0.8,
      tipMultiplier: 0.8,
      amenityDelta: 0,
      noiseDelta: 0,
      weight: 0.3,
    },
  },

  hosting: {
    starFactor: { unrated: 0.85, base: 0.7, perRating: 0.1 },
    locationFactor: { perAmenity: 0.02, baseline: 5 },
    income: {
      fameDivisor: 2,
      highRatingBonus: { amount: 20, minRating: 4.5, minPriceRatio: 0.9 },
    },
    wear: { cleanliness: -15, comfort: -5, fame: -5 },
    breakfast: { costPerGuest: 12, reviewBonus: 0.3, sootheTag: 'food' },
    bargainRatio: 0.7,
    unratedMaxMinRating: 3.5,
  },

  review: {
    // [placeholder, tuned in v0.2] base 1.2 instead of the prototype's 1.5:
    // at 1.5 a well-run home pins the rating at the 5.0 clamp, which kills the
    // price-value trade-off and makes "price just under budget" dominant.
    base: 1.2,
    cleanlinessWeight: 0.012,
    comfortWeight: 0.01,
    amenitiesWeight: 0.1,
    noiseWeight: 0.1,
    clamp: { min: 1, max: 5 },
    priceValue: { bargain: 1.0, good: 0.8, fair: 0.3, none: 0 },
    ratingWindow: 8,
    suspicion: { priceRatio: 0.5, scorePenalty: 0.4 },
    comments: {
      positive: {
        cleanliness: 'Spotless on arrival.',
        comfort: 'The beds were so comfortable.',
        amenities: 'Loved the neighbourhood.',
        noise: 'Quiet and restful.',
        price: 'Great value for money.',
        suspicion: '',
      },
      negative: {
        cleanliness: 'The place needed a good clean.',
        comfort: 'The furniture has seen better days.',
        amenities: 'Not much to do around here.',
        noise: 'Street noise kept us awake.',
        price: 'Overpriced for what it was.',
        suspicion: 'So cheap we worried something was wrong.',
      },
      neutral: ['A pleasant stay.', 'Just what we needed.', 'Would come back.'],
    },
  },

  actions: {
    clean: { label: 'Clean', cost: 25, cleanliness: 20 },
    furnish: { label: 'Furnish', cost: 50, comfort: 20 },
    promote: { label: 'Promote', cost: 35, fame: 15, suggestBelowFame: 30 },
    // [placeholder, v0.3] The first purchase removes the full 2 noise; further
    // purchases follow a logarithmic curve and can never remove the group's
    // inherent noise (see actions.ts), so a Pristine home stays noisy at heart.
    soundproof: { label: 'Soundproof', cost: 60, noise: -2 },
    localPartners: { label: 'Local partners', cost: 40, amenities: 1 },
    upgrade: {
      label: 'Upgrade',
      costPerLevel: 100,
      maxLevel: 4,
      rateBonus: 10,
      statBonus: 20,
    },
    // [placeholder, v0.3] The real coin sink: escalating cost, level-gated.
    growth: {
      costBase: 400,
      costFactor: 2,
    },
  },

  suggestedActionsCount: 3,

  challenges: {
    triggerAtTotalStays: [2, 4, 6],
    intervalDays: 7,
    windowDays: 2,
    defaultResponse: 'patch',
    patchCostFactor: 0.5,
    patchRewardFactor: 0.5,
    ignoreRatingPenalty: -0.1,
    table: {
      burstPipe: {
        label: 'Burst pipe',
        cost: 80,
        rewardCoins: 120,
        rewardRating: 0,
        affectsAllHomes: false,
      },
      criticVisit: {
        label: 'Critic visit',
        cost: 120,
        rewardCoins: 0,
        rewardRating: 0.2,
        affectsAllHomes: true,
      },
      twoCityFestival: {
        label: 'Two-city festival',
        cost: 100,
        rewardCoins: 100,
        rewardRating: 0.1,
        affectsAllHomes: true,
      },
    },
  },

  hospitality: {
    xpPerStayScore: 10,
    levelStep: 125,
  },

  season: {
    lengthDays: 35,
  },

  sitter: {
    arrivalChance: 0.5,
    wearMultiplier: 0.5,
  },

  // [placeholder, v0.4] Mirrors the fame wear of one stay; only charged for
  // guests who would actually have booked.
  refusal: {
    famePenalty: -5,
    redFlagFamePenalty: 0,
  },

  heritageUnlock: {
    hospitalityLevel: 5,
    savedAmount: null,
  },

  crossStay: {
    minRating: 4.0,
    minCleanliness: 50,
    minComfort: 40,
    rewardCoins: 100,
    rewardGuests: 1,
    rewardRating: 0.1,
    upkeepCleanliness: 5,
  },

  wager: {
    perSeasonLimit: 1,
    stake: 100,
    safeThreshold: 10.4,
    safePayout: 150,
    riskyThreshold: 11.0,
    riskyPayout: 220,
    lossRatingPenalty: 0.1,
  },
};
