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

/** Overlapping-time request attached to an arrival (turnover crunch). */
export type RequestKind = 'earlyCheckIn' | 'lateCheckOut';

export interface Guest {
  id: string;
  segment: SegmentId;
  /** Named persona behind this arrival, when the persona layer is active. */
  personaId?: string;
  /** Effective budget for this guest at this home on this day (spec 5.5). */
  effectiveBudget: number;
  /** Why the guest does not fit, when they do not. */
  blockers: string[];
  /** Red-flag clues from the booking note (extra friends, late arrival, ...). */
  redFlagNote?: string;
  /** Overlapping-time request the guest attached to the booking. */
  request?: RequestKind;
  /** Arrived via a co-host's standby referral. */
  viaCoHost?: boolean;
  /** Cancelled last-minute at day start; frees a slot, never a stay. */
  cancelled?: boolean;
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
  /** VIP critic bonus or broken-amenity penalty applied to the score. */
  critic?: number;
  /** Score penalty from an unresolved amenity breakdown. */
  amenityIssue?: number;
  /** Score penalty for declining the guest's overlapping-time request. */
  request?: number;
  /** Score bonus from serving breakfast that day. */
  breakfast?: number;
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
  /** Host reply posted under the review (Reviews screen). */
  replied?: boolean;
  replyOptionId?: string;
  replyText?: string;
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
  /** Fame the stay earns or costs beyond normal wear (critic bonus, ...). */
  fameBonus?: number;
  /** Red-flag clues were attached to this booking. */
  redFlag?: boolean;
  /** The guest's overlapping-time request was declined. */
  requestDeclined?: boolean;
}

export interface HomeDayLog {
  homeId: string;
  mode: 'active' | 'sitter';
  results: StayResult[];
  income: number;
  upkeep: number;
  /** Fame lost to turned-away guests who would have booked (negative or 0). */
  refusedFame?: number;
  /** Co-host assists gained today (pass-to-co-host + co-host standby). */
  coHostAssistsGained?: number;
  /** Neighbour noise strikes from red-flag guests staying. */
  noiseStrikes?: number;
  /** Overlapping times were accepted on a multi-stay day (turnover crunch). */
  turnoverCrunch?: boolean;
  /** Guests served breakfast today (cost is in the pot ledger). */
  breakfastServed?: number;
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
  /** Co-op currency: earned by passing guests to co-hosts, spent on repairs. */
  coHostAssists: number;
  /** Personas your co-hosts were warned about (turned-away red-flag guests). */
  flaggedPersonas: string[];
}

export interface ArrivalPreview extends Guest {
  fits: boolean;
  /** Price ratio (rate / effective budget) that would apply at the current rate. */
  priceRatio: number;
  /** The co-hosts warned you about this persona after a red-flag turn-away. */
  coHostWarned?: boolean;
}

/** A last-minute cancellation of a confirmed booking at day start. */
export interface CancellationNotice {
  /** The arrival that cancelled; it frees a slot and never stays. */
  arrivalId: string;
  personaId?: string;
}

/** An overbooked co-host's waitlisted guest offered for the open slot. */
export interface CoHostReferralOffer {
  /** Persona the co-host wants to send over. */
  personaId: string;
  segment: SegmentId;
  effectiveBudget: number;
}

/** One bookable amenity broken for the day (Wi-Fi, heating, ...). */
export interface AmenityIssue {
  /** Key into CONFIG.amenityIssue.table ('wifi', 'heating', ...). */
  id: string;
  label: string;
  rushRepairCost: number;
  reviewPenalty: number;
}

/** The last open slot contested by two candidates instead of auto-filled. */
export interface BookingConflict {
  id: string;
  /** The two competing candidates, in queue order (highest budget first). */
  candidateIds: [string, string];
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
  /** Open booking conflicts for contested slots (tactical layer). */
  conflicts: BookingConflict[];
  /** A confirmed booking that cancelled last-minute at day start. */
  cancellation?: CancellationNotice;
  /** An overbooked co-host's waitlisted guest for the freed slot. */
  referral?: CoHostReferralOffer;
  /** One amenity broken for the day, when the dice rolled one. */
  amenityIssue?: AmenityIssue;
}

export interface HomeDecisions {
  homeId: string;
  /** New nightly rate; omit to keep the current one. */
  rate?: number;
  actions: { id: ActionId; stat?: UpgradeStat }[];
  /** Whether the member welcomed guests today (false = deliberately closed). */
  welcome: boolean;
  /** Serve breakfast: a per-guest cost for happier reviews that day. */
  serveBreakfast?: boolean;
  /** Arrival ids the member turned away; those guests book elsewhere. */
  declinedGuestIds?: string[];
  /** Explicit responses to open challenges; unanswered ones resolve by default. */
  challengeResponses: Partial<Record<ChallengeId, ChallengeResponse>>;
  /** Booking conflict answers: the accepted candidate, and whether the runner-up is passed to a co-host. */
  conflictChoices?: Record<string, { winnerId: string; runnerUpToCoHost: boolean }>;
  /** Answers to overlapping-time requests (accept is the default). */
  requestChoices?: Record<string, 'accept' | 'decline'>;
  /** Answer to the day's amenity breakdown. */
  amenityIssueResponse?: 'rush' | 'absorb' | 'cohost';
  /** Accept the co-host's waitlisted guest into the open slot. */
  acceptReferral?: boolean;
}
