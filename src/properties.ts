// The 15 starter BnBs from the choose-guesthouse design exports:
// 3 universal local plays (shown when "Use location" is active) plus
// 12 global spots (Lv. 1–5). Card copy, prices, traits and images follow
// choose_guesthouse_mobile/code.html and choose_guesthouse_desktop/code.html.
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
    'https://lh3.googleusercontent.com/aida/ALJJyrCc6TcDFCniETswLF2esBZsT3PZNGrp7UQf0UVYCsucuUHdk1KcuS5sNHZMY0f8MXIBl9fbabzDk5ZCXO3m1KwmbICNd4wa-DZSit_Lbm80PEp4AEOq0sSw5YGhp2XRMR-0EAJH3XGAMRL78f0ZWp-EWrv48JIAlDr4Beyo5Y-Ohq7EB7xa56SqfqXWZHBNJfmkeXRa0brlGVz8u7NkRr-KsNKnpBdA-0SuJtFjzfHcAUXkXQ26wNquB-mrl4RMIjE',
  container:
    'https://lh3.googleusercontent.com/aida/ALJJyrDzEEdj-ATGIpdt2pQCfo1ogd6FeRLu9mm2IohS-0zglzrSFTRFVr_aFuhYZbPjg3wZkziPt0f3JwezZ6sCEr08UvI5lBJoWrGlxka5JQYelJBF-VgWK8Jqh1oQLG_m7gKQ5fuQ5gM5l83x_wAYCFW1JM_F8A4S0EGNbHnBj7-m0_qgvt1BSUtibwoCsITI2whXqkxDIa4YaAI2JAlda5W5WqV6AxhKUAYCP0jOMYxxRFzO1oG0gNoPmfDlpFNh2sT1',
  iglu:
    'https://lh3.googleusercontent.com/aida/ALJJyrDa8fQNRzvGz7zVU9XssoXdl6AGExIWpM2BGg7r8ZjYtFyeI5YI1O6Ckq41dg8rYPJl_Yru_VkN2hU9m0ZyCoRNdjStG5C0oxE9STQFkWBUuTYXVPjLrHG3HY6Eh-UlRsfO8sGIqlheei4vunwtp0PGCAojmfVnka_Sr7a5OiPljCJ867_Z5cABAsCeikJeceaUU_BFsmmPVqXdeV-frQSkuzVFnOnTTOE7CveRu1sncX_R10xGlU4VcdM0gq0',
  ranch:
    'https://lh3.googleusercontent.com/aida/ALJJyrC-0b9QsR--BI4MRnNvZem_6NEtcB7J7iPpQM4xE1zKXo2dFYC3tGisgTRhWh3e83YS4d2RYk6Dz8e-jrMpGm6cKCu76I73rO0LnwtMQ1qtEM9wTcmF2nSur3LhIJClZlGQ9-N5caO7Qi6hMCWHdkB2Y1OUUsQKqfy7YlFtp757_HCl2qUNyP5PesTYkqpbruoijAFJysazdsDvTiCAjQNuV3Z7-6uC6hAdQ0piUoKreLs-i5NI0wfSteMB7v8O',
  treehouse:
    'https://lh3.googleusercontent.com/aida/ALJJyrDeURFzMN-iTH90vX1W6SK3bmWPkg2KP_XnAzyNTyp7q7TfSgm75vqvnRwo2Ef-_pylOgh4ld9GF1uGDbynEC8lSLIfXxAg6sCFfFk4_GNOZgClHjso77NacWmU2qbipium0Qh2LWYnHJcqPX9zkAioXXykMjoXPWPT3xmgNbAPgApgX2TYespUn4xhUfBM-yDZp-mqGOgr-d35kQ2fmaDvJCG4XT-hVFKICfdQquDF8-Csl4tpkUVMU8q9TDOP57syLg',
  surfshack:
    'https://lh3.googleusercontent.com/aida/ALJJyrCrs5JlA9bFXLv7tzLsGFeYQwJQRxRMFXt8AC90ULKbqvyokbbB3RMK7nSTJErQMMFFkXiMQ7qyzE4DhnC-hbp8MW1605KS5cQrfbyQT1H1iHJlGlZE2cXVMGuYst6_pbdgRx5NrqGHu1-1umfugICOYOBQLXPJZ0gVaVl3Q5msOT0kO2E49GotQRCtPLppN4Z2RAO5ARKj_o7Nwy6AraRV51XpUH8Ejk2hyqL4m5X1jqKYYyGFwRiTuYQXsx5ohwUUMA',
  teahouse:
    'https://lh3.googleusercontent.com/aida/ALJJyrCJRr9HyzXdCav_GH_RoWQIB4CcMoavZidnajuBbn-FFsueyvgX4TDYk9sv3_6HNkBnxMvc9uUkPRRrmBM9Ds9GIPyzdF80nzr6QUVSrwUoX1jZG3f6_14zkr0maQkCBd_KJI-Kk-8Re0BPoTAc8rz3eKNfVPg5Nk34rjMb6IRGEv69SWnjzY9R7jclJR7GclwakdnRpbZ-Zgmf-uLyF-qd-14ccdZy4rdLdNEkIwaqbPECquXEFoEYg77S3F0c0vCI',
  apartment:
    'https://lh3.googleusercontent.com/aida/ALJJyrDS5MW6ab4gD1NGEKNXm1EhS9rsKX6FKhFwCqFGCdvmozNLE6mp5xsFOvm1McwoUk4uB8AzzcUZU6BMzq5eBf4HALE40Mehd7LnPHuC0xCI0aH0M8qoDHP5aoQHrNb5VH4aRZwLzWRdHvzcGrMOn1AsRh9DlHolOd_btzCiRk7gvZXdAHS7SH9-BzptWmGNd_0Npeel9HLCIJ9AnkjdKASzNnmKUYZ0YetSwl2pqU3k4f7i4_SAWp8CQEqZKTn0SBMo-A',
  bunker:
    'https://lh3.googleusercontent.com/aida/ALJJyrBE9w9N8TvO0PQuTk18jhofXkRcb4JnejCBNYtiVKxeWiqybRyNOiG1_-eH5YTIxYmGmVAlHAbswAhDXoYxksiNDxVgJPWlfcD3TK0klO6XQmke2oRHYaAZX8JBSYNu4WhuSbWPWLOT79__lew-rEx8jDFuF2xxKGDPE6VTbisiIzYqNJxhKYw80JXykZfGrUWezHgZXm4opgluBit4VWDKrYiaLahWtRHf4QxmKR4QuzTlEHUM711qfXdWhBIYug',
  hut:
    'https://lh3.googleusercontent.com/aida/ALJJyrBs-oWR5qySCaTy-acvdatT_Nhx7hFk_zdavvwsgZaZc1B_uZjN3NO5CpoPi7GkFAmR5UQEkuYpY_XY73pfp1d3A8FJpjlKyEQlzAsUcUbeY-N4obuZJGXJBYqSJxkIjjeANTiQ1qe9mmQrtUxgnOCelkX0xt7dloUzsy1JyYtcfNw64r1MucMXbWep7XO7XS3JVaGyd3M0qt3pCCFMzvvPycz45LlNq1njQKcjDBJ1VHn3wkwM03vV_y9W',
  hanok:
    'https://lh3.googleusercontent.com/aida/ALJJyrD74iB7WZevZVL2nIxq_486IhnlQQW22041UlvOHSJ6iBRHhKfkyHlBHwSE-Wp7RcEKuGqNfKlHocScrPun75gIcFKtdhiOucwdY9pr1qrhVnYnq3D0f-VhC2Xzh85XiJ_986HZGcuhmA3oRm6C-uqM8vfodlHFMcRb5IPayqaikzVLF3WhvmQCRzln3AOr2K7BSI6IR4OyMn34u7oT_ILLExKuA4WyJn2akfI-37MrwgVaX7bM_wvKg8CKd16Q',
  farm:
    'https://lh3.googleusercontent.com/aida/ALJJyrBXy3zL6iLQY8yUBjV5vbmqb4Y10Z-zWX2_osHTnm0cWZzzI-h1fvpjJl_aoUv7gy6NAbnThvkOQK2c1mj6FV27EH5we_b5WlcAqIHj7vJRUi5lZfchRXpWiHMW4DDk_sJJ_enh8JWirZ0JEMzFo6Q3XZiOY6O6pXAsl_2WHwi2mGv1_0j8QEqgItOkGxScPdC-N3VeTTk7lv-Mkvhx3cf7sAtcNg6F25rsruczBRBrWxNNyvaJvRIdYVkmyg',
  boathouse:
    'https://lh3.googleusercontent.com/aida/ALJJyrCcsu1TR-Xf39siONh_YDOubEbXvQbB83BVmaJF7X-M8tewZaRtAXJOEPyTrYTHpzWC9KnrvHv8DXzkA3dcy7PzSldR1lCvEjYvXx3Ge7Hw0Bc5t4mJKdrmmAVve0PmFd6huj9N_2oEwVnZTNp4NidvFKAFjXYfS_onQGTF1y7C6ISbHuGoaGYpW_oMEfvs0j0puPldg0iQ4oBJYi7FGVzy_6lwHchjvxMexahqfFB7TPWfCSIg6-C8jcFqYPGSf-rnfA',
  ruin:
    'https://lh3.googleusercontent.com/aida/ALJJyrCAcBmG-4j-WCYk2JFxcHbNzbYbXAbggANCM6iDADIYrjUWNV0lpdPOcpxd8ySBdWAd7RWn2O4DCDpmAcS8ipkmNMD5RBSFB4vdBX2sBnFdopHN2I_NKE67RP9Ddj4CKc5uJPBCcwXAJ-T8gn6UzXjGGcAE6LVlOTBQON8Ou4CMfymslt6OPMK2G5IApI57_sNeGsmRGeQ2pYHYnf8FRrToWDhS4q7BXs2DfYPR6tSEU_HjnfZRhrinjlngdmE',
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
      trait('explore', true, 'To do', 'Aurora & kayak tours', 'Aurora & kayak'),
      trait('restaurant', false, 'Cuisine', 'Limited seasonal pantry', 'Light pantry'),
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
      trait('directions_car', false, 'Access', 'Car needed to town', 'Car needed'),
      trait('explore', true, 'To do', 'Trail rides & stargazing', 'Trail rides'),
      trait('restaurant', true, 'Cuisine', 'Smokehouse BBQ', 'Smokehouse'),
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
      trait('explore', true, 'To do', 'Wildlife & river treks', 'Wildlife treks'),
      trait('restaurant', true, 'Cuisine', 'Fresh fruit & river fish', 'Fresh fruit'),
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
      trait('volume_up', false, 'Noise', 'Rolling surf & beach bars', 'Surf & bars'),
      trait('directions_walk', true, 'Access', 'Steps to reef break', 'Walk to reef'),
      trait('explore', true, 'To do', 'Surf lessons & whales', 'Surf & whales'),
      trait('restaurant', true, 'Cuisine', 'Beach curry & roti', 'Beach curry'),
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
      trait('tram', true, 'Access', 'Tram & ferry nearby', 'Tram nearby'),
      trait('explore', true, 'To do', 'Bosphorus & old city', 'Old-city walks'),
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
      trait('volume_up', false, 'Noise', 'Lively coastal traffic', 'Street traffic'),
      trait('directions_transit', true, 'Access', 'Central & airport-close', 'Central hub'),
      trait('explore', true, 'To do', 'Bayfront & live music', 'Live music'),
      trait('restaurant', true, 'Cuisine', 'Grilled coastal seafood', 'Bay seafood'),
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
      trait('volume_off', true, 'Noise', 'Thick walls block street', 'Thick walls'),
      trait('subway', true, 'Access', 'U-Bahn 3 min away', 'U-Bahn 3 min'),
      trait('explore', true, 'To do', 'Art galleries & clubs', 'Art & clubs'),
      trait('restaurant', false, 'Cuisine', 'Street bites, no kitchen', 'No kitchen'),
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
      trait('volume_off', true, 'Noise', 'Serene alpine silence', 'Alpine calm'),
      trait('terrain', false, 'Access', 'Steep mountain pass', 'Steep pass'),
      trait('explore', true, 'To do', 'Fossil trails & monastery', 'Fossil trails'),
      trait('restaurant', false, 'Cuisine', 'Simple momos & chai', 'Simple momos'),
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
      trait('restaurant', true, 'Cuisine', 'Markets & royal bites', 'Street markets'),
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
      trait('volume_up', false, 'Noise', 'Early roosters & wind', 'Roosters'),
      trait('flight', false, 'Access', 'Steep hill & small strip', 'Small airstrip'),
      trait('explore', true, 'To do', 'Cloud-forest & dives', 'Cloud hikes'),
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
      trait('explore', true, 'To do', 'Temple ruins & felucca sails', 'Nile & temples'),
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
      trait('explore', true, 'To do', 'Markets, theater & coves', 'Markets & theater'),
      trait('restaurant', true, 'Cuisine', 'Arancini, pizza & gelato', 'Pizza & gelato'),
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
