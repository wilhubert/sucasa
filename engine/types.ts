// Shared types for the pure rules engine.
// The engine has no I/O, no DOM, no network: it takes a state in and returns a
// new state out, so the future server-side daily tick can reuse it verbatim.

export type SegmentId = 'budgetTraveler' | 'couple' | 'family' | 'businessTraveler';
export type EventId = 'sunnyWeekend' | 'rainyWeek' | 'cityFestival' | 'quietSeason';
export type GroupId = 'exotic' | 'pristine' | 'cozy' | 'heritage';
export type LocationPresetId = 'oldTown' | 'canalSide' | 'stationArea' | 'quietSuburb';
export type ActionId =
  | 'clean'
  | 'furnish'
  | 'promote'
  | 'soundproof'
  | 'localPartners'
  | 'upgrade'
  | 'growth';
export type ChallengeId = 'burstPipe' | 'criticVisit' | 'twoCityFestival';
export type ChallengeResponse = 'full' | 'patch' | 'ignore';

/** Stat that an upgrade action can be aimed at. */
export type UpgradeStat = 'cleanliness' | 'comfort' | 'fame';

export interface Guest {
  id: string;
  segment: SegmentId;
  /** Named persona behind this arrival, when the persona layer is active. */
  personaId?: string;
  /** Effective budget for this guest at this home on this day (spec 5.5). */
  effectiveBudget: number;
  /** Why the guest does not fit, when they do not. */
  blockers: string[];
}

export interface ReviewBreakdown {
  cleanliness: number;
  comfort: number;
  amenities: number;
  noise: number;
  priceValue: number;
  suspicion: number;
  /** Score penalty for a difficult guest booking off their beaten path. */
  mismatch?: number;
  total: number;
}

export interface Review {
  day: number;
  guestSegment: SegmentId;
  /** Named persona who wrote the review, when the persona layer is active. */
  personaId?: string;
  score: number;
  comment: string;
  breakdown: ReviewBreakdown;
}

export interface RatingAdjustment {
  value: number;
  label: string;
}

export interface HomeState {
  id: string;
  memberId: string;
  accommodation: string;
  group: GroupId;
  location: LocationPresetId;
  /** Noise and amenities from the chosen area; players can override them. */
  noise: number;
  amenities: number;
  level: number;
  rate: number;
  cleanliness: number;
  comfort: number;
  fame: number;
  totalStays: number;
  /** Growth purchases (rooms / sites / restoration projects): each adds +1 stay slot. */
  rooms: number;
  /** How many times each repeatable action has been bought (drives diminishing returns). */
  actionCounts: Partial<Record<ActionId, number>>;
  /** Gameplay tags provided by placed decor (pet bowls, late-night lanterns, ...). */
  decorTags?: string[];
  reviews: Review[];
  ratingAdjustments: RatingAdjustment[];
}

export interface ChallengeResolution {
  response: ChallengeResponse;
  cost: number;
  rewardCoins: number;
  rewardRating: number;
  day: number;
}

export interface ChallengeState {
  id: string;
  type: ChallengeId;
  homeId: string;
  openedDay: number;
  /** Days after which an unanswered challenge resolves with the default. */
  deadlineDay: number;
  resolved?: ChallengeResolution;
}

export interface LedgerEntry {
  day: number;
  label: string;
  amount: number;
}

export interface Postcard {
  id: string;
  day: number;
  fromMemberId: string;
  toMemberId?: string;
  text: string;
}

export interface StayResult {
  guestSegment: SegmentId;
  /** Named persona behind the stay, when the persona layer is active. */
  personaId?: string;
  status: 'cancelled' | 'skipped' | 'success';
  reason?: string;
  income: number;
  review?: Review;
}

export interface HomeDayLog {
  homeId: string;
  mode: 'active' | 'sitter';
  results: StayResult[];
  income: number;
  upkeep: number;
  /** Fame lost to turned-away guests who would have booked (negative or 0). */
  refusedFame?: number;
}

export interface DayLog {
  day: number;
  eventId: EventId;
  homes: HomeDayLog[];
  spend: number;
  potAfter: number;
  hospitalityXpGained: number;
  challenges: { type: ChallengeId; response: ChallengeResponse; cost: number; rewardCoins: number; rewardRating: number }[];
  seasonEnded: boolean;
}

export interface GameState {
  /** Master seed: every random draw in the game derives from it. */
  seed: number;
  /** Number of fully processed days. The upcoming day is `day + 1` (1-based). */
  day: number;
  groupName: string;
  pot: number;
  ledger: LedgerEntry[];
  homes: HomeState[];
  hospitalityXp: number;
  challenges: ChallengeState[];
  log: DayLog[];
  postcards: Postcard[];
  season: { index: number; day: number };
}

export interface ArrivalPreview extends Guest {
  fits: boolean;
  /** Price ratio (rate / effective budget) that would apply at the current rate. */
  priceRatio: number;
}

export interface DayPreview {
  day: number;
  eventId: EventId;
  arrivals: ArrivalPreview[];
  challenges: ChallengeState[];
  suggestions: ActionId[];
  priceHint: { min: number; max: number; sweet: number };
  rating: number | null;
  hospitality: { level: number; xp: number; nextLevelXp: number | null };
  season: { index: number; day: number; lengthDays: number };
}

export interface HomeDecisions {
  homeId: string;
  /** New nightly rate; omit to keep the current one. */
  rate?: number;
  actions: { id: ActionId; stat?: UpgradeStat }[];
  /** Whether the member welcomed guests today (false = deliberately closed). */
  welcome: boolean;
  /** Arrival ids the member turned away; those guests book elsewhere. */
  declinedGuestIds?: string[];
  /** Explicit responses to open challenges; unanswered ones resolve by default. */
  challengeResponses: Partial<Record<ChallengeId, ChallengeResponse>>;
}
