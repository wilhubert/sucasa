// The 60-guest persona registry (build step: "exported guest personas").
// Every arrival in the game gets one of these guests behind it: the engine
// picks personas by weighted house affinity (with a ~15% off-type chance)
// via GAME_CONFIG below; the UI renders the portraits and quotes from here.
//
// House weights are keyed by the engine's accommodation ids:
//   exotic: houseboat, treehouse, windmill, lighthouse
//   pristine: apartment, cityHouse, loft
//   cozy: cottage, cabin, farmhouse, chalet
//   heritage: manorWing, castle, riad
// A weight below the config's mismatchWeightFloor (1) marks the booking as
// "off the beaten path" for that guest — a difficult guest unless the home
// offers something they like (see `likes` and the decor tags in
// YourGuesthouse / the soundproof upgrade).

import { CONFIG } from '../../engine/config';
import type { GameConfig, PersonaRules } from '../../engine/config';
import type { SegmentId, StayResult } from '../../engine/types';

export type ArchetypeId =
  | 'quietSeeker'
  | 'natureDog'
  | 'coHostHopper'
  | 'slowTraveler'
  | 'craftBuff'
  | 'nightOwl'
  | 'family'
  | 'foodieCat'
  | 'partyRisk'
  | 'vipCritic'
  | 'wellness'
  | 'eventGroup';

export interface Archetype {
  id: ArchetypeId;
  label: string;
  /** Engine segment these guests arrive as, so budgets and gates stay coherent. */
  segment: SegmentId;
  blurb: string;
  /** Booking weight per accommodation id (missing key = 0). */
  houses: Record<string, number>;
}

export interface GuestPersona {
  id: string;
  name: string;
  archetype: ArchetypeId;
  /** Circular portrait served from public/images/personas/. */
  avatar: string;
  originCity: string;
  /** Weighted booking probabilities per guesthouse, inherited from the archetype. */
  preferredHouses: Record<string, number>;
  /** Decor/amenity tags the guest loves; soothes a difficult off-type booking. */
  likes: string[];
  petFriendly: boolean;
  /** Typical stay length in nights, shown at check-in. */
  stayNights: number;
  reviewTemplates: { positive: string; negative: string };
}

export const ARCHETYPES: Record<ArchetypeId, Archetype> = {
  quietSeeker: {
    id: 'quietSeeker',
    label: 'Quiet Seeker',
    segment: 'couple',
    blurb: 'Chases silence, books treehuts and cottages',
    houses: {
      treehouse: 5, cottage: 5, cabin: 5, farmhouse: 4, chalet: 4,
      windmill: 2.5, lighthouse: 2.5, houseboat: 1.5,
      manorWing: 1, castle: 1, riad: 1,
      apartment: 0.3, cityHouse: 0.3, loft: 0.3,
    },
  },
  natureDog: {
    id: 'natureDog',
    label: 'Nature + Dog',
    segment: 'couple',
    blurb: 'Travels with a four-legged trail buddy',
    houses: {
      treehouse: 5, farmhouse: 5, cottage: 4.5, cabin: 4.5, chalet: 4,
      windmill: 3, lighthouse: 2, houseboat: 1.2,
      manorWing: 1.5, castle: 1.2, riad: 1,
      apartment: 0.2, cityHouse: 0.2, loft: 0.2,
    },
  },
  coHostHopper: {
    id: 'coHostHopper',
    label: 'Co-host Hopper',
    segment: 'budgetTraveler',
    blurb: 'Short stopovers anywhere the co-hosts fly',
    houses: {
      houseboat: 1.5, treehouse: 1.5, windmill: 1.5, lighthouse: 1.5,
      apartment: 1.5, cityHouse: 1.5, loft: 1.5,
      cottage: 1.5, cabin: 1.5, farmhouse: 1.5, chalet: 1.5,
      manorWing: 1.5, castle: 1.5, riad: 1.5,
    },
  },
  slowTraveler: {
    id: 'slowTraveler',
    label: 'Slow Traveler',
    segment: 'couple',
    blurb: 'Unpacks properly and stays a while',
    houses: {
      farmhouse: 3.5, castle: 3.5, manorWing: 3, cottage: 3, cabin: 3, chalet: 3, riad: 3,
      houseboat: 2, windmill: 1.5,
      treehouse: 1, lighthouse: 1,
      apartment: 0.5, cityHouse: 0.5, loft: 0.5,
    },
  },
  craftBuff: {
    id: 'craftBuff',
    label: 'Craft Buff',
    segment: 'couple',
    blurb: 'Books places built by honest hands',
    houses: {
      cottage: 3.5, farmhouse: 3.5, manorWing: 3, castle: 3, cabin: 3, chalet: 3, riad: 2.5,
      treehouse: 1.5, windmill: 1.5,
      houseboat: 1, lighthouse: 1,
      apartment: 0.4, cityHouse: 0.4, loft: 0.4,
    },
  },
  nightOwl: {
    id: 'nightOwl',
    label: 'Night-Owl',
    segment: 'businessTraveler',
    blurb: 'Works late, plays later, loves city lofts',
    houses: {
      loft: 4.5, houseboat: 3, apartment: 3, cityHouse: 2.5,
      manorWing: 0.8, castle: 0.8, riad: 0.6,
      cottage: 0.3, cabin: 0.3, farmhouse: 0.3, chalet: 0.3, treehouse: 0.3, windmill: 0.3, lighthouse: 0.3,
    },
  },
  family: {
    id: 'family',
    label: 'Family',
    segment: 'family',
    blurb: 'Needs room to unfold, books manors and cottages',
    houses: {
      manorWing: 4.5, farmhouse: 4.5, cottage: 4, castle: 4, cabin: 3.5, chalet: 3.5, riad: 3.5,
      houseboat: 1,
      treehouse: 0.4, windmill: 0.4, lighthouse: 0.4,
      apartment: 0.3, cityHouse: 0.3, loft: 0.3,
    },
  },
  foodieCat: {
    id: 'foodieCat',
    label: 'Foodie + Cat',
    segment: 'couple',
    blurb: 'Follows the food, travels with a cat',
    houses: {
      loft: 4, houseboat: 3.5, apartment: 3, cityHouse: 2.5,
      manorWing: 1.5, castle: 1.2, riad: 1,
      cottage: 0.8, farmhouse: 0.8, cabin: 0.6, chalet: 0.6,
      treehouse: 0.5, windmill: 0.5, lighthouse: 0.5,
    },
  },
  partyRisk: {
    id: 'partyRisk',
    label: 'Party-Risk',
    segment: 'businessTraveler',
    blurb: 'High payout, but the booking note may carry red flags',
    houses: {
      loft: 5, apartment: 4.5, cityHouse: 4, houseboat: 3,
      windmill: 1.5, lighthouse: 1.5, treehouse: 1,
      manorWing: 0.8, castle: 0.8, riad: 0.8,
      cottage: 0.5, cabin: 0.5, farmhouse: 0.5, chalet: 0.5,
    },
  },
  vipCritic: {
    id: 'vipCritic',
    label: 'VIP Critic',
    segment: 'businessTraveler',
    blurb: 'Big fame and rating swing on how spotless the house is',
    houses: {
      manorWing: 4.5, castle: 4.5, riad: 4, loft: 3.5,
      apartment: 3, cityHouse: 3, houseboat: 2.5,
      cottage: 2, farmhouse: 2, cabin: 2, chalet: 2,
      treehouse: 1.5, windmill: 1.5, lighthouse: 1.5,
    },
  },
  wellness: {
    id: 'wellness',
    label: 'Wellness',
    segment: 'couple',
    blurb: 'Strict on quiet hours and turnover cleanliness',
    houses: {
      cottage: 5, cabin: 5, chalet: 4.5, farmhouse: 4.5,
      treehouse: 4, windmill: 3, lighthouse: 2.5, riad: 2,
      manorWing: 1.5, houseboat: 1.5, castle: 1.2,
      loft: 0.8, apartment: 0.8, cityHouse: 0.6,
    },
  },
  eventGroup: {
    id: 'eventGroup',
    label: 'Event Group',
    segment: 'family',
    blurb: 'High shared-pot income, often with early check-in or late check-out',
    houses: {
      farmhouse: 5, manorWing: 4.5, castle: 4, cottage: 4,
      chalet: 3.5, cabin: 3, riad: 3, houseboat: 2.5,
      windmill: 1.5, loft: 1.2, apartment: 1, cityHouse: 1,
      treehouse: 1, lighthouse: 0.8,
    },
  },
};

const persona = (
  id: string,
  name: string,
  archetype: ArchetypeId,
  avatar: string,
  originCity: string,
  likes: string[],
  petFriendly: boolean,
  stayNights: number,
  positive: string,
  negative: string
): GuestPersona => ({
  id,
  name,
  archetype,
  avatar,
  originCity,
  preferredHouses: ARCHETYPES[archetype].houses,
  likes,
  petFriendly,
  stayNights,
  reviewTemplates: { positive, negative },
});

export const GUESTS: GuestPersona[] = [
  // --- Quiet Seeker ---
  persona('theo', 'Theo', 'quietSeeker', '/images/personas/guest_quiet_seeker.jpg', 'Ghent',
    ['quiet', 'books', 'nature'], false, 3,
    'Not a sound after nine. I slept like the house was holding its breath.',
    'Charming, but the street had opinions all night long.'),
  persona('jun', 'Jun', 'quietSeeker', '/images/personas/guest_quiet_jun.jpg', 'Osaka',
    ['quiet', 'books'], false, 4,
    'The kettle, the hush, the trees. I finished a whole book by the window.',
    'Thin walls and late footsteps — I had to unpack my earplugs.'),
  persona('clara', 'Clara', 'quietSeeker', '/images/personas/guest_quiet_clara.jpg', 'Portland',
    ['quiet', 'nature'], false, 2,
    'The quiet here reset my whole week.',
    'I came for calm and left with a headache.'),
  persona('nora', 'Nora', 'quietSeeker', '/images/personas/guest_quiet_nora.jpg', 'Bergen',
    ['quiet', 'books', 'nature'], false, 3,
    'Rain on the roof and nowhere to be. Perfect.',
    'Too lively for me — the noise found every crack in the walls.'),
  persona('bram', 'Bram', 'quietSeeker', '/images/personas/guest_quiet_bram.jpg', 'Delft',
    ['quiet'], false, 5,
    'Silence, soft light, slow mornings. Exactly my pace.',
    'The nights were louder than the brochure promised.'),

  // --- Nature + Dog ---
  persona('leo', 'Leo & Barnaby', 'natureDog', '/images/personas/guest_nature_wanderer.jpg', 'Innsbruck',
    ['nature', 'pets', 'trails'], true, 4,
    'Barnaby splashed in every stream and slept like a pup all night.',
    'Nowhere near a trail — Barnaby whined at the door all evening.'),
  persona('rowan', 'Rowan & Pip', 'natureDog', '/images/personas/guest_nature_rowan.jpg', 'Cardiff',
    ['nature', 'pets'], true, 3,
    'Pip had grass under paw within minutes. We all breathed out.',
    'Concrete everywhere. Pip refused the sidewalk walks.'),
  persona('kai', 'Kai & Scout', 'natureDog', '/images/personas/guest_nature_kai.jpg', 'Vancouver',
    ['nature', 'pets', 'trails'], true, 5,
    'Woke to birdsong and walked for hours. Scout approved of everything.',
    'Not a green corner in sight. Scout was not amused.'),
  persona('astrid', 'Astrid & Moose', 'natureDog', '/images/personas/guest_nature_astrid.jpg', 'Tromsø',
    ['nature', 'pets'], true, 3,
    'Moose claimed the doorstep and the sunrise. Ten out of ten.',
    'A city break with a big dog was a misadventure.'),
  persona('sam-clover', 'Sam & Clover', 'natureDog', '/images/personas/guest_nature_sam.jpg', 'Wellington',
    ['nature', 'pets', 'trails'], true, 4,
    'Clover found the sunny patch by the door and stayed there. So did we.',
    'Nowhere for Clover to run — we cut the trip short.'),

  // --- Co-host Hopper ---
  persona('sora', 'Sora', 'coHostHopper', '/images/personas/guest_hopper_sora.jpg', 'Seoul',
    ['workspace', 'food', 'nightlife'], false, 1,
    'Fast wifi, faster checkout. Exactly what I needed between flights.',
    'The wifi wobbled and so did my deadlines.'),
  persona('milo', 'Milo', 'coHostHopper', '/images/personas/guest_hopper_milo.jpg', 'Naples',
    ['workspace', 'food'], false, 1,
    'Cheap, cheerful, and the desk chair did not fight me. Ideal stopover.',
    'Fine for a night, but the desk was a cereal box.'),
  persona('priya', 'Priya', 'coHostHopper', '/images/personas/guest_hopper_priya.jpg', 'Bengaluru',
    ['workspace', 'food', 'nightlife'], false, 2,
    'Plug sockets in all the right places. For a hopper, that is luxury.',
    'I have slept in better airports, honestly.'),
  persona('tessa', 'Tessa', 'coHostHopper', '/images/personas/guest_hopper_tessa.jpg', 'Austin',
    ['workspace', 'nightlife'], false, 1,
    'The whole place runs like a good connection — quick and smooth.',
    'Slow keys, slower coffee. I had a train to catch.'),
  persona('nico', 'Nico', 'coHostHopper', '/images/personas/guest_hopper_nico.jpg', 'Marseille',
    ['workspace', 'food'], false, 2,
    'A shower, a bunk, a map on the wall. Stopover gold.',
    'The bed creaked like it resented my backpack.'),

  // --- Slow Traveler ---
  persona('arthur', 'Arthur', 'slowTraveler', '/images/personas/guest_slow_traveler.jpg', 'Edinburgh',
    ['books', 'food', 'views'], true, 6,
    'We unpacked properly for once. Four days felt like a small life.',
    'We wanted to sink in; the place made us feel like we were passing through.'),
  persona('hugo', 'Hugo', 'slowTraveler', '/images/personas/guest_slow_hugo.jpg', 'Lyon',
    ['food', 'views'], false, 5,
    'Long breakfasts, longer conversations. We stayed an extra week in spirit.',
    'Rushed, thin, impersonal. Slow travelers notice everything.'),
  persona('maeve', 'Maeve', 'slowTraveler', '/images/personas/guest_slow_maeve.jpg', 'Kinsale',
    ['books', 'food'], false, 4,
    'The kind of house you learn the creaks of. We loved each one.',
    'Nowhere to linger. Even the kettle seemed in a hurry.'),
  persona('elena', 'Elena', 'slowTraveler', '/images/personas/guest_slow_elena.jpg', 'Porto',
    ['books', 'views'], false, 6,
    'We did nothing, magnificently, for five days.',
    'The house was a corridor, not a home.'),
  persona('walter', 'Walter', 'slowTraveler', '/images/personas/guest_slow_walter.jpg', 'Zurich',
    ['books', 'food', 'views'], false, 5,
    'A proper armchair and a slower clock. Just what the doctor ordered.',
    'Uncomfortable and charmless — we checked out early.'),

  // --- Craft Buff ---
  persona('marcus', 'Marcus', 'craftBuff', '/images/personas/guest_craft_buff.jpg', 'Florence',
    ['crafts', 'books', 'quiet'], false, 3,
    'The joinery on those shutters! I took photos for my own workshop.',
    'Soulless fittings. Whoever built this stopped caring at the plaster.'),
  persona('soren', 'Soren', 'craftBuff', '/images/personas/guest_craft_soren.jpg', 'Copenhagen',
    ['crafts', 'quiet'], false, 2,
    'You can feel the hand of a maker in every hinge. Inspiring.',
    'Flat-pack sadness in physical form.'),
  persona('camille', 'Camille', 'craftBuff', '/images/personas/guest_craft_camille.jpg', 'Aix-en-Provence',
    ['crafts', 'books'], false, 4,
    'The loom in the corner and the glaze on the tiles — heaven.',
    'Not one honest material in the whole place.'),
  persona('hana', 'Hana', 'craftBuff', '/images/personas/guest_craft_hana.jpg', 'Kyoto',
    ['crafts', 'quiet', 'books'], false, 3,
    'The paper seams, the wood joins. I sketched for two hours.',
    'It is all veneer. I knocked and it answered in plastic.'),
  persona('idris', 'Idris', 'craftBuff', '/images/personas/guest_craft_idris.jpg', 'Marrakesh',
    ['crafts', 'quiet'], false, 5,
    'The tilework alone was worth the stay. My hands are itching.',
    'Craft-wise, a wasteland. I mended their shelf out of pity.'),

  // --- Night-Owl ---
  persona('devon', 'Devon', 'nightOwl', '/images/personas/guest_night_owl.jpg', 'Berlin',
    ['nightlife', 'music', 'food'], false, 2,
    'The city hummed till two and the keys never judged. Perfect.',
    'Everything closed at nine. Even the vending machine sulked.'),
  persona('tariq', 'Tariq', 'nightOwl', '/images/personas/guest_night_tariq.jpg', 'Amman',
    ['nightlife', 'food'], false, 3,
    'Late check-in, late dumplings, late everything. My kind of town.',
    'Dead streets after dark and a host who shushed my key.'),
  persona('zoe', 'Zoe', 'nightOwl', '/images/personas/guest_night_zoe.jpg', 'Melbourne',
    ['nightlife', 'music'], false, 2,
    'Found a jazz bar two streets over. The night was very kind.',
    'The night was over before I had started it.'),
  persona('lena', 'Lena', 'nightOwl', '/images/personas/guest_night_lena.jpg', 'Hamburg',
    ['nightlife', 'food', 'music'], false, 1,
    'Neon outside the window and a late-night kitchen. Yes.',
    'A village curfew in city clothing.'),
  persona('axel', 'Axel', 'nightOwl', '/images/personas/guest_night_axel.jpg', 'Stockholm',
    ['nightlife', 'food'], false, 2,
    'The late ferry back was worth it — the lights were still on.',
    'Lights out meant lights out, apparently.'),

  // --- Family ---
  persona('bea-sam', 'Bea & Sam', 'family', '/images/personas/guest_remote_nomad.jpg', 'Denver',
    ['space', 'food', 'games'], true, 4,
    'The kids raced the hallway twice and the house did not mind a bit.',
    'Cramped corners and sharp edges. We spent the trip saying "careful".'),
  persona('lucas-mia', 'Lucas & Mia', 'family', '/images/personas/guest_family_lucas.jpg', 'Rotterdam',
    ['space', 'food'], true, 3,
    'Bunk beds without the wobble and breakfast for four. Bliss.',
    'One wardrobe for four people and no room to breathe.'),
  persona('hannah-eli', 'Hannah & Eli', 'family', '/images/personas/guest_family_hannah.jpg', 'Munich',
    ['space', 'games'], false, 5,
    'The little ones adopted the dog next door. Home away from home.',
    'Nowhere to dry four sets of muddy boots.'),
  persona('omar-leo', 'Omar & Leo', 'family', '/images/personas/guest_family_omar.jpg', 'Cairo',
    ['space', 'food'], false, 4,
    'Space to be loud in the good way. The boys loved every beam.',
    'We needed room to unfold; the house folded first.'),
  persona('claire-noah', 'Claire & Noah', 'family', '/images/personas/guest_family_claire.jpg', 'Bordeaux',
    ['space', 'food', 'games'], true, 3,
    'Bath time, story time, and enough floor for the both of them.',
    'Cosy for two, but we were five.'),

  // --- Foodie + Cat ---
  persona('rosa', 'Nonna Rosa & Figaro', 'foodieCat', '/images/personas/guest_weekend_foodie.jpg', 'Bologna',
    ['food', 'breakfast'], true, 2,
    'Figaro found the sunbeam; I found the market. Both superb.',
    'Not a decent grocer in walking distance. Figaro sulked, and so did I.'),
  persona('marco', 'Marco & Miso', 'foodieCat', '/images/personas/guest_foodie_marco.jpg', 'Milan',
    ['food', 'nightlife', 'breakfast'], true, 2,
    'The trattoria downstairs made the whole trip. Miso says ciao.',
    'Takeaway boxes and sad coffee. We ate to survive.'),
  persona('nadia', 'Nadia & Olive', 'foodieCat', '/images/personas/guest_foodie_nadia.jpg', 'Thessaloniki',
    ['food', 'breakfast'], true, 3,
    'Olive approved of the kitchen; I approved of everything else.',
    'A kettle does not make a kitchen. Olive demanded a refund.'),
  persona('ben', 'Ben & Bramble', 'foodieCat', '/images/personas/guest_foodie_ben.jpg', 'Bristol',
    ['food', 'nightlife'], true, 2,
    'Bramble smelled the bakery before I did. Good cat, great stay.',
    'The fridge hummed but held nothing worth eating.'),
  persona('sofia', 'Sofia & Chai', 'foodieCat', '/images/personas/guest_foodie_sofia.jpg', 'Barcelona',
    ['food', 'nightlife', 'breakfast'], true, 3,
    'Chai took the windowsill; I took the tapas street. Fair trade.',
    'Not a single good plate nearby. Chai\'s whiskers drooped.'),

  // --- Party-Risk ---
  persona('diego', 'Diego', 'partyRisk', '/images/personas/guest_party_diego.jpg', 'Ibiza',
    ['nightlife', 'music'], false, 2,
    'Best weekend of the year — the town was still talking about it Monday.',
    'The neighbours knocked at midnight and the host looked mortified.'),
  persona('chloe', 'Chloe', 'partyRisk', '/images/personas/guest_party_chloe.jpg', 'Miami',
    ['nightlife'], false, 1,
    'We kept it down after midnight, mostly. Great base for the night out.',
    'The "quiet hours" speech came with the keys. We felt watched all night.'),
  persona('rex', 'Rex', 'partyRisk', '/images/personas/guest_party_rex.jpg', 'Las Vegas',
    ['nightlife', 'music'], false, 2,
    'Crashed in at 3 AM, woke up rich in stories. The place survived us.',
    'The place did not survive us. Sorry about the lamp — and the rug.'),
  persona('tara', 'Tara', 'partyRisk', '/images/personas/guest_party_tara.jpg', 'Rio de Janeiro',
    ['nightlife'], false, 1,
    'A quick nightcap turned into a highlight. Zero regrets, five stars.',
    'Thin walls, late music, one very unimpressed letter in the morning.'),
  persona('jay', 'Jay', 'partyRisk', '/images/personas/guest_party_jay.jpg', 'Berlin',
    ['nightlife', 'music'], false, 2,
    'We took the party to the club and came home quiet as mice. Well, quiet-ish.',
    'The friends next door gave us a warning before the host even woke up.'),

  // --- VIP Critic ---
  persona('celeste', 'Celeste', 'vipCritic', '/images/personas/guest_critic_celeste.jpg', 'Paris',
    ['crafts', 'books', 'quiet'], false, 2,
    'I came ready to nitpick and left taking notes for my own place. Rare.',
    'The Wi-Fi died on arrival and stayed dead. My review wrote itself.'),
  persona('arthur-vip', 'Arthur', 'vipCritic', '/images/personas/guest_critic_arthur.jpg', 'London',
    ['books', 'quiet'], false, 3,
    'Spotless, warm, everything worked. I will be quoting this stay for a season.',
    'A broken amenity is a broken promise. One star for the honesty alone.'),
  persona('mei', 'Mei', 'vipCritic', '/images/personas/guest_critic_mei.jpg', 'Singapore',
    ['crafts', 'quiet'], false, 2,
    'Immaculate turnover between guests — I inspected, I found nothing.',
    'The heating gave up on night one and so did my goodwill.'),
  persona('julian', 'Julian', 'vipCritic', '/images/personas/guest_critic_julian.jpg', 'Vienna',
    ['books', 'crafts'], false, 4,
    'Every amenity hummed, every corner gleamed. Fame well deserved.',
    'I count working Wi-Fi as hygiene. This stay failed the count.'),
  persona('paloma', 'Paloma', 'vipCritic', '/images/personas/guest_critic_paloma.jpg', 'Madrid',
    ['quiet', 'books'], false, 3,
    'A flawless house run by people who clearly care. Splendid.',
    'Spotless houses forgive nothing when something breaks. Nothing did.'),

  // --- Wellness ---
  persona('amara', 'Amara', 'wellness', '/images/personas/guest_wellness_amara.jpg', 'Accra',
    ['quiet', 'nature'], false, 5,
    'Morning pages on the porch, silence by ten. My nervous system says thank you.',
    'The turnover felt rushed — I found the last guest\'s confetti in the drawer.'),
  persona('finn', 'Finn', 'wellness', '/images/personas/guest_wellness_finn.jpg', 'Reykjavík',
    ['nature', 'quiet'], false, 4,
    'Cold plunge, hot shower, quiet hall. I left lighter than I arrived.',
    'Someone\'s playlist bled through the walls at 6 AM. Not the retreat I booked.'),
  persona('leila', 'Leila', 'wellness', '/images/personas/guest_wellness_leila.jpg', 'Essaouira',
    ['quiet'], false, 6,
    'I stretched, I slept, I stayed a week longer than planned.',
    'Rushed cleaning and a scented candle trying to hide it. My nose knows.'),
  persona('noah', 'Noah', 'wellness', '/images/personas/guest_wellness_noah.jpg', 'Cape Town',
    ['nature'], false, 4,
    'Sunrise yoga with actual birdsong. The quiet here is a feature.',
    'The "quiet hours" were more of a suggestion, apparently.'),
  persona('yuna', 'Yuna', 'wellness', '/images/personas/guest_wellness_yuna.jpg', 'Seoul',
    ['quiet', 'nature'], false, 5,
    'Spotless room, soft towels, not a sound after nine. Healing done right.',
    'Turnover day chaos — luggage in the hall, mops in the dawn.'),

  // --- Event Group ---
  persona('dev-maya', 'Dev & Maya', 'eventGroup', '/images/personas/guest_event_devmaya.jpg', 'Mumbai',
    ['space', 'games', 'food'], false, 3,
    'Six of us for the festival and the house took it like a champ.',
    'We asked for an early check-in and got a locked door and a shrug.'),
  persona('rosa-carlos', 'Rosa & Carlos', 'eventGroup', '/images/personas/guest_event_rosacarlos.jpg', 'Havana',
    ['space', 'food'], false, 4,
    'Our whole crowd under one roof for the wedding. Worth every coin.',
    'Late check-out was declined, so we changed outfits in the taxi.'),
  persona('kim-sam', 'Kim & Sam', 'eventGroup', '/images/personas/guest_event_kimsam.jpg', 'Busan',
    ['space', 'food', 'games'], false, 3,
    'Early in, late out, and the pot shared a very happy weekend.',
    'The overlap with the last guests was… educational. Bring slippers.'),
  persona('ollie-zara', 'Ollie & Zara', 'eventGroup', '/images/personas/guest_event_olliezara.jpg', 'Dublin',
    ['space', 'games'], false, 2,
    'The quiz team slept here and won here. Home advantage.',
    'Zero prep between guests and it showed. We noticed, the judges would too.'),
  persona('lin-bo', 'Lin & Bo', 'eventGroup', '/images/personas/guest_event_linbo.jpg', 'Chengdu',
    ['space', 'food'], false, 4,
    'Hotpot for twelve and the house still smelled like flowers after.',
    'Half our group arrived early to a house that was not ready to have us.'),
];

export const GUESTS_BY_ID: Record<string, GuestPersona> = Object.fromEntries(
  GUESTS.map((g) => [g.id, g])
);

/** The registry persona behind an id, or undefined for legacy saves. */
export function guestById(personaId?: string): GuestPersona | undefined {
  if (!personaId) return undefined;
  return GUESTS_BY_ID[personaId];
}

export function archetypeLabelOf(persona: GuestPersona): string {
  return ARCHETYPES[persona.archetype].label;
}

/** First human in a "Name & Pet" style label, for compact UI lists. */
export function firstNameOf(persona: GuestPersona): string {
  return persona.name.split(' & ')[0];
}

/** The registry in the engine's rules shape (ids, segments, weights, likes). */
export function personaRulesGuests(): PersonaRules['guests'] {
  return GUESTS.map((g) => ({
    id: g.id,
    segment: ARCHETYPES[g.archetype].segment,
    archetype: g.archetype,
    houses: g.preferredHouses,
    likes: g.likes,
  }));
}

/**
 * The config the app plays with: the spec config plus the live persona
 * registry. The engine treats this exactly like CONFIG — the persona section
 * is data, so determinism and replayability are preserved.
 */
export const GAME_CONFIG: GameConfig = {
  ...CONFIG,
  personas: {
    ...CONFIG.personas!,
    guests: personaRulesGuests(),
  },
};

/** The named guests who stayed at a home over the last N logged days. */
export function recentGuests(
  state: { log: { homes: { homeId: string; results: StayResult[] }[] }[] },
  homeId: string,
  days = 3
): GuestPersona[] {
  const out: GuestPersona[] = [];
  for (const day of state.log.slice(-days)) {
    const homeLog = day.homes.find((h) => h.homeId === homeId);
    if (!homeLog) continue;
    for (const result of homeLog.results) {
      if (result.status !== 'success') continue;
      const persona = guestById(result.personaId);
      if (persona && !out.some((g) => g.id === persona.id)) out.push(persona);
    }
  }
  return out;
}
