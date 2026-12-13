// Golden Hour Pier — config.js
// All tuning data: fish species, fishing spots, times of day, gear and shop.
// Plain data, no logic. Everything the other modules need lives here.
(function (global) {
  'use strict';

  var CONFIG = {
    // Canvas logical size the layout is designed around; the renderer scales
    // to the real window, so the game also plays fine at other sizes.
    VIEW_W: 1280,
    VIEW_H: 720,

    // A day ends after this many landed catches, or when the clock runs out.
    DAY_CATCH_LIMIT: 8,
    DAY_LENGTH_SECONDS: 300,

    // Casting: how far the line flies, in pixels from the pier tip, by spot.
    CAST: {
      minDistance: 120,
      maxDistance: 560,
      flightTimeMs: 650
    },

    // Tension model: 0..100. Reeling adds tension, the fish adds tension
    // while it fights, releasing the reel lets tension bleed off.
    TENSION: {
      reelRate: 26,        // per second while holding reel
      fightRate: 14,       // per second while the fish is fighting
      relaxRate: 34,       // per second while not reeling
      snapAt: 100
    },

    // Fish stamina: reeling drains it, resting restores a little.
    STAMINA: {
      drainRate: 22,       // per second while reeling
      recoverRate: 6       // per second while not reeling
    },

    TIMES_OF_DAY: [
      { id: 'dawn',  label: 'Dawn',  skyTop: '#2e4a7a', skyMid: '#e8907c', skyBot: '#f7c873', sunY: 0.34, sunColor: '#ffd9a0', water: '#3d6a8a' },
      { id: 'noon',  label: 'Noon',  skyTop: '#3f8fd2', skyMid: '#8ec8ee', skyBot: '#dff3ff', sunY: 0.16, sunColor: '#fff3b0', water: '#2f7fb0' },
      { id: 'dusk',  label: 'Dusk',  skyTop: '#2b2350', skyMid: '#c65f7a', skyBot: '#f9a55c', sunY: 0.42, sunColor: '#ff9e4f', water: '#274b6d' }
    ],

    SPOTS: [
      { id: 'pier',  label: 'Pier',       key: '1', castBonus: 0,   depthBias: 0.25, blurb: 'Calm water by the boards. Easy casts, smaller fish.' },
      { id: 'reeds', label: 'Reeds',      key: '2', castBonus: 90,  depthBias: 0.55, blurb: 'Weedy shallows. Perch and carp hide here.' },
      { id: 'deep',  label: 'Deep Water', key: '3', castBonus: 190, depthBias: 0.85, blurb: 'Long cast into the dark water. The big ones live here.' }
    ],

    // Species: weight in kg, value in coins per kg, depth band 0..1 (0 = surface),
    // which spots/times they appear in, and how hard they fight.
    SPECIES: [
      { id: 'minnow',   name: 'Silver Minnow',  minKg: 0.05, maxKg: 0.2,  valuePerKg: 6,   depth: [0.0, 0.35], spots: ['pier', 'reeds'],        times: ['dawn', 'noon', 'dusk'], fight: 0.5,  size: 14, color: '#c8d4dc' },
      { id: 'perch',    name: 'Golden Perch',   minKg: 0.3,  maxKg: 1.1,  valuePerKg: 12,  depth: [0.2, 0.55], spots: ['pier', 'reeds', 'deep'], times: ['dawn', 'noon', 'dusk'], fight: 0.8,  size: 22, color: '#e8b64c' },
      { id: 'bluegill', name: 'Bluegill',       minKg: 0.15, maxKg: 0.5,  valuePerKg: 10,  depth: [0.1, 0.45], spots: ['pier', 'reeds'],        times: ['noon', 'dusk'],        fight: 0.7,  size: 18, color: '#7fa8c9' },
      { id: 'carp',     name: 'Mirror Carp',    minKg: 1.2,  maxKg: 4.5,  valuePerKg: 9,   depth: [0.4, 0.8],  spots: ['reeds', 'deep'],        times: ['dawn', 'dusk'],        fight: 1.0,  size: 34, color: '#b98a4e' },
      { id: 'bass',     name: 'Sunset Bass',    minKg: 0.8,  maxKg: 3.2,  valuePerKg: 18,  depth: [0.3, 0.7],  spots: ['pier', 'reeds', 'deep'], times: ['dawn', 'dusk'],        fight: 1.3,  size: 30, color: '#5d8a4a' },
      { id: 'catfish',  name: 'Old Whisker Catfish', minKg: 2.5, maxKg: 9.0, valuePerKg: 15, depth: [0.65, 1.0], spots: ['deep'],               times: ['dusk', 'dawn'],        fight: 1.7,  size: 46, color: '#6b6f7a' },
      { id: 'koi',      name: 'Golden Koi',     minKg: 0.6,  maxKg: 2.0,  valuePerKg: 40,  depth: [0.1, 0.5],  spots: ['pier', 'reeds'],        times: ['dawn', 'noon'],        fight: 1.1,  size: 26, color: '#f2a541' }
    ],

    // Gear levels. Each level is bought once; the shop sells the next level.
    GEAR: {
      rod: [
        { level: 1, name: 'Willow Rod',    castBonus: 0,   staminaBonus: 0,    price: 0 },
        { level: 2, name: 'Bamboo Rod',    castBonus: 60,  staminaBonus: 0.15, price: 40 },
        { level: 3, name: 'Carbon Rod',    castBonus: 130, staminaBonus: 0.35, price: 120 },
        { level: 4, name: 'Master Rod',    castBonus: 210, staminaBonus: 0.6,  price: 300 }
      ],
      line: [
        { level: 1, name: 'Cotton Line',   snapBonus: 0,   price: 0 },
        { level: 2, name: 'Nylon Line',    snapBonus: 15,  price: 35 },
        { level: 3, name: 'Braided Line',  snapBonus: 30,  price: 90 },
        { level: 4, name: 'Steel Leader',  snapBonus: 50,  price: 220 }
      ],
      bait: [
        { level: 1, name: 'Bread Crumbs',  biteBonus: 0,    price: 0 },
        { level: 2, name: 'Wriggly Worms', biteBonus: 0.25, price: 25 },
        { level: 3, name: 'Shiny Lures',   biteBonus: 0.5,  price: 70 },
        { level: 4, name: 'Golden Flies',  biteBonus: 0.85, price: 180 }
      ]
    },

    // Bite timing: seconds until a fish bites after the bobber lands.
    BITE: { minSeconds: 2.5, maxSeconds: 9.0 },

    // Score: coins are the day's earnings; each catch also banks its value.
    STARTING_COINS: 0
  };

  global.GHP_CONFIG = CONFIG;
})(window);
