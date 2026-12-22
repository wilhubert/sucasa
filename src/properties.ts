// The 15 starter BnBs from the choose-guesthouse design exports:
// 3 universal local plays (shown when "Use location" is active) plus
// 12 global spots (Lv. 1–5). Card copy, prices, traits and images follow
// choose_guesthouse_mobile/code.html and choose_guesthouse_desktop/code.html.
//
// Card images are served locally from public/images/properties/: the design
// exports link them as hosted googleusercontent URLs that no longer resolve
// (they now redirect to a Google sign-in page). The photos were recovered from
// the rendered roster screenshot in design-screens/.../images/property-cards/
// via scripts/extract-property-images.mjs; bus.jpg is the export's own
// embedded base64 copy.
//
// Each card also maps onto an engine group + accommodation + location preset,
// so the engine keeps playing the way it always has (types in a group play
// identically, spec 5.2) while the UI shows the design's property names.

import type { GroupId, LocationPresetId } from '../engine/types';

export interface StarterTrait {
  /** Material symbol shown on desktop cards. */
  icon: string;
  /** true = good (text-success), false = drawback (text-light-secondary). */
  positive: boolean;
  label: string;
  /** Desktop card text; the mobile card shows the short `short` variant. */
  text: string;
  short: string;
}

export interface StarterProperty {
  key: string;
  /** The 3 local plays keyed by data-local-key in the design. */
  local: boolean;
  name: string;
  /** Subtitle next to the level range, e.g. "Nuuk, Greenland" / "Your location". */
  place: string;
  /** What the design's data-bnb shows in the CTA, e.g. "Iglu (Nuuk)". */
  ctaName: string;
  price: number;
  img: string;
  alt: string;
  traits: StarterTrait[];
  group: GroupId;
  accommodation: string;
  location: LocationPresetId;
}

const IMG = {
  bus: '/images/properties/bus.jpg',
  station:
    '/images/properties/station.jpg',
  container:
    '/images/properties/container.jpg',
  iglu:
    '/images/properties/iglu.jpg',
  ranch:
    '/images/properties/ranch.jpg',
  treehouse:
    '/images/properties/treehouse.jpg',
  surfshack:
    '/images/properties/surfshack.jpg',
  teahouse:
    '/images/properties/teahouse.jpg',
  apartment:
    '/images/properties/apartment.jpg',
  bunker:
    '/images/properties/bunker.jpg',
  hut:
    '/images/properties/hut.jpg',
  hanok:
    '/images/properties/hanok.jpg',
  farm:
    '/images/properties/farm.jpg',
  boathouse:
    '/images/properties/boathouse.jpg',
  ruin:
    '/images/properties/ruin.jpg',
};

const trait = (
  icon: string,
  positive: boolean,
  label: string,
  text: string,
  short: string
): StarterTrait => ({ icon, positive, label, text, short });

export const LOCAL_PROPERTIES: StarterProperty[] = [
  {
    key: 'bus',
    local: true,
    name: 'Passenger Bus',
    place: 'Your location',
    ctaName: 'Local',
    price: 190,
    img: IMG.bus,
    alt: 'Transformed Passenger Bus',
    traits: [
      trait('volume_up', false, 'Noise', 'Thin walls & road hum', 'Thin walls'),
      trait('directions_car', true, 'Access', 'Easy roadside pull-in', 'Easy roadside'),
      trait('explore', true, 'To do', 'Local trails & town edge', 'Local trails'),
      trait('restaurant', false, 'Cuisine', 'Food trucks & diners', 'Food trucks'),
    ],
    group: 'exotic',
    accommodation: 'houseboat',
    location: 'stationArea',
  },
  {
    key: 'station',
    local: true,
    name: 'Train Station',
    place: 'Your location',
    ctaName: 'Local',
    price: 280,
    img: IMG.station,
    alt: 'Renovated Train Station',
    traits: [
      trait('volume_up', false, 'Noise', 'Passing rail rumble', 'Rail rumble'),
      trait('train', true, 'Access', 'Direct platform & transit', 'Direct transit'),
      trait('explore', true, 'To do', 'Town center & shops', 'Town center'),
      trait('restaurant', true, 'Cuisine', 'Station cafés & bakeries', 'Cafés & bakery'),
    ],
    group: 'pristine',
    accommodation: 'apartment',
    location: 'stationArea',
  },
  {
    key: 'container',
    local: true,
    name: 'Shipping Container',
    place: 'Your location',
    ctaName: 'Local',
    price: 210,
    img: IMG.container,
    alt: 'Converted Shipping Container',
    traits: [
      trait('volume_off', true, 'Noise', 'Quiet yard, echoes in rain', 'Quiet yard'),
      trait('directions_bike', true, 'Access', 'Fits any lot or backyard', 'Fits any lot'),
      trait('explore', false, 'To do', 'Neighborhood strolls', 'Strolls'),
      trait('restaurant', true, 'Cuisine', 'Local corner markets', 'Corner markets'),
    ],
    group: 'cozy',
    accommodation: 'cabin',
    location: 'quietSuburb',
  },
];

export const GLOBAL_PROPERTIES: StarterProperty[] = [
  {
    key: 'iglu',
    local: false,
    name: 'Iglu',
    place: 'Nuuk, Greenland',
    ctaName: 'Nuuk',
    price: 210,
    img: IMG.iglu,
    alt: 'Iglu in Nuuk',
    traits: [
      trait('volume_off', true, 'Noise', 'Whisper-quiet snowpack', 'Quiet snowpack'),
      trait('directions_boat', false, 'Access', 'Remote fjord transfer', 'Fjord transfer'),
      trait('explore', true, 'To do', 'Aurora & kayak tours', 'Aurora & kayaks'),
      trait('restaurant', false, 'Cuisine', 'Limited seasonal pantry', 'Seasonal pantry'),
    ],
    group: 'cozy',
    accommodation: 'cabin',
    location: 'quietSuburb',
  },
  {
    key: 'ranch',
    local: false,
    name: 'Ranch',
    place: 'Outskirts, Texas',
    ctaName: 'Texas',
    price: 240,
    img: IMG.ranch,
    alt: 'Ranch in Texas',
    traits: [
      trait('volume_off', true, 'Noise', 'Wide-open quiet nights', 'Quiet nights'),
      trait('directions_car', false, 'Access', 'Car needed to town', 'Car to town'),
      trait('explore', true, 'To do', 'Trail rides & stargazing', 'Trail rides'),
      trait('restaurant', true, 'Cuisine', 'Smokehouse BBQ', 'Smokehouse BBQ'),
    ],
    group: 'cozy',
    accommodation: 'farmhouse',
    location: 'quietSuburb',
  },
  {
    key: 'treehouse',
    local: false,
    name: 'Treehouse',
    place: 'Amazon, Brazil',
    ctaName: 'Amazon',
    price: 200,
    img: IMG.treehouse,
    alt: 'Treehouse in the Amazon',
    traits: [
      trait('volume_up', false, 'Noise', 'Loud jungle dawn chorus', 'Jungle dawn'),
      trait('directions_boat', false, 'Access', 'Riverboat & rope bridge', 'Riverboat'),
      trait('explore', true, 'To do', 'Wildlife & river treks', 'River treks'),
      trait('restaurant', true, 'Cuisine', 'Fresh fruit & river fish', 'Fresh river fish'),
    ],
    group: 'exotic',
    accommodation: 'treehouse',
    location: 'oldTown',
  },
  {
    key: 'surfshack',
    local: false,
    name: 'Surfshack',
    place: 'Weligama, Sri Lanka',
    ctaName: 'Weligama',
    price: 190,
    img: IMG.surfshack,
    alt: 'Surfshack in Weligama',
    traits: [
      trait('volume_up', false, 'Noise', 'Rolling surf & beach bars', 'Rolling surf'),
      trait('directions_walk', true, 'Access', 'Steps to reef break', 'Walk to reef'),
      trait('explore', true, 'To do', 'Surf lessons & whales', 'Surf & whales'),
      trait('restaurant', true, 'Cuisine', 'Beach curry & roti', 'Curry & roti'),
    ],
    group: 'exotic',
    accommodation: 'lighthouse',
    location: 'oldTown',
  },
  {
    key: 'teahouse',
    local: false,
    name: 'Teahouse',
    place: 'Istanbul, Turkey',
    ctaName: 'Istanbul',
    price: 290,
    img: IMG.teahouse,
    alt: 'Teahouse in Istanbul',
    traits: [
      trait('volume_up', false, 'Noise', 'Busy ferry & bazaar hum', 'Ferry & bazaar'),
      trait('tram', true, 'Access', 'Tram & ferry nearby', 'Tram & ferry'),
      trait('explore', true, 'To do', 'Bosphorus & old city', 'Old city tours'),
      trait('restaurant', true, 'Cuisine', 'Turkish tea & meze', 'Tea & meze'),
    ],
    group: 'pristine',
    accommodation: 'cityHouse',
    location: 'oldTown',
  },
  {
    key: 'apartment',
    local: false,
    name: 'Apartment',
    place: 'Luanda, Angola',
    ctaName: 'Luanda',
    price: 260,
    img: IMG.apartment,
    alt: 'Apartment in Luanda',
    traits: [
      trait('volume_up', false, 'Noise', 'Lively coastal traffic', 'Coastal traffic'),
      trait('directions_transit', true, 'Access', 'Central & airport-close', 'Central transit'),
      trait('explore', true, 'To do', 'Bayfront & live music', 'Bayfront music'),
      trait('restaurant', true, 'Cuisine', 'Grilled coastal seafood', 'Grilled seafood'),
    ],
    group: 'pristine',
    accommodation: 'apartment',
    location: 'oldTown',
  },
  {
    key: 'bunker',
    local: false,
    name: 'Bunker',
    place: 'Berlin, Germany',
    ctaName: 'Berlin',
    price: 280,
    img: IMG.bunker,
    alt: 'Bunker in Berlin',
    traits: [
      trait('volume_off', true, 'Noise', 'Thick walls block street', 'Thick stone walls'),
      trait('subway', true, 'Access', 'U-Bahn 3 min away', 'U-Bahn 3 min'),
      trait('explore', true, 'To do', 'Art galleries & clubs', 'Galleries & clubs'),
      trait('restaurant', false, 'Cuisine', 'Street bites, no kitchen', 'Street bites'),
    ],
    group: 'cozy',
    accommodation: 'chalet',
    location: 'stationArea',
  },
  {
    key: 'hut',
    local: false,
    name: 'Mountain Hut',
    place: 'Langza Pradesh, India',
    ctaName: 'Langza',
    price: 180,
    img: IMG.hut,
    alt: 'Mountain Hut in Langza',
    traits: [
      trait('volume_off', true, 'Noise', 'Serene alpine silence', 'Alpine silence'),
      trait('terrain', false, 'Access', 'Steep mountain pass', 'Mountain pass'),
      trait('explore', true, 'To do', 'Fossil trails & monastery', 'Fossil trails'),
      trait('restaurant', false, 'Cuisine', 'Simple momos & chai', 'Momos & chai'),
    ],
    group: 'cozy',
    accommodation: 'chalet',
    location: 'quietSuburb',
  },
  {
    key: 'hanok',
    local: false,
    name: 'Hanok',
    place: 'Seoul, South Korea',
    ctaName: 'Seoul',
    price: 320,
    img: IMG.hanok,
    alt: 'Hanok in Seoul',
    traits: [
      trait('volume_up', false, 'Noise', 'Thin traditional walls', 'Thin walls'),
      trait('subway', true, 'Access', 'Subway & palaces close', 'Subway close'),
      trait('explore', true, 'To do', 'Craft alleys & tea', 'Craft alleys'),
      trait('restaurant', true, 'Cuisine', 'Markets & royal bites', 'Night markets'),
    ],
    group: 'cozy',
    accommodation: 'cottage',
    location: 'oldTown',
  },
  {
    key: 'farm',
    local: false,
    name: 'Farm',
    place: 'Saba, Caribbean',
    ctaName: 'Saba',
    price: 230,
    img: IMG.farm,
    alt: 'Farm in Saba',
    traits: [
      trait('volume_up', false, 'Noise', 'Early roosters & wind', 'Early roosters'),
      trait('flight', false, 'Access', 'Steep hill & small strip', 'Steep hill'),
      trait('explore', true, 'To do', 'Cloud-forest & dives', 'Cloud-forest'),
      trait('restaurant', true, 'Cuisine', 'Farm-to-table harvest', 'Farm harvest'),
    ],
    group: 'cozy',
    accommodation: 'farmhouse',
    location: 'quietSuburb',
  },
  {
    key: 'boathouse',
    local: false,
    name: 'Boathouse',
    place: 'River Nile, Egypt',
    ctaName: 'Nile',
    price: 250,
    img: IMG.boathouse,
    alt: 'Boathouse on the Nile',
    traits: [
      trait('volume_off', true, 'Noise', 'Gentle riverboats & reeds', 'Gentle river'),
      trait('directions_boat', false, 'Access', 'Felucca dock & river road', 'Felucca dock'),
      trait('explore', true, 'To do', 'Temple ruins & felucca sails', 'Temple sails'),
      trait('restaurant', true, 'Cuisine', 'Kushari & fresh flatbread', 'Kushari & bread'),
    ],
    group: 'exotic',
    accommodation: 'houseboat',
    location: 'canalSide',
  },
  {
    key: 'ruin',
    local: false,
    name: 'Stone Ruin',
    place: 'Syracuse, Sicily',
    ctaName: 'Syracuse',
    price: 270,
    img: IMG.ruin,
    alt: 'Stone Ruin in Syracuse',
    traits: [
      trait('volume_up', false, 'Noise', 'Lively piazza & scooters', 'Lively piazza'),
      trait('directions_walk', true, 'Access', 'Walkable to town & train', 'Walkable town'),
      trait('explore', true, 'To do', 'Markets, theater & coves', 'Markets & coves'),
      trait('restaurant', true, 'Cuisine', 'Arancini, pizza & gelato', 'Arancini & pizza'),
    ],
    group: 'heritage',
    accommodation: 'riad',
    location: 'oldTown',
  },
];

export const STARTER_PROPERTIES: StarterProperty[] = [
  ...LOCAL_PROPERTIES,
  ...GLOBAL_PROPERTIES,
];

export const STARTER_BUDGET = 420;
