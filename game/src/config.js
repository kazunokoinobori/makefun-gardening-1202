// Bloom Market — game configuration: crops, seasons, weather, market and deck.
// One clear job: every tunable number of the game lives here, nowhere else.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const COLS = 5;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

export const SEASON_DAYS = 12;
export const SEASON_NAME = 'Spring';
export const START_COINS = 40;
export const GOAL_COINS = 500;
export const DRAW_PER_DAWN = 3;
export const LADYBUG_COST = 12;

/** Growth is 0..1; stage = 0 sprout, 1 young, 2 growing, 3 ready. */
export const CROPS = {
  radish: {
    name: 'Radish', days: 2, seedCost: 2, basePrice: 6,
    leaf: '#3fae4a', fruit: '#e23b4e', blurb: 'Fast and feisty. Ready in 2 days.',
  },
  lettuce: {
    name: 'Lettuce', days: 3, seedCost: 3, basePrice: 9,
    leaf: '#7ed957', fruit: '#a8e063', blurb: 'Crisp heads. Loves a rainy day.',
  },
  carrot: {
    name: 'Carrot', days: 3, seedCost: 4, basePrice: 10,
    leaf: '#2f9e44', fruit: '#ff7b24', blurb: 'Sweet roots. Thirstier than it looks.',
  },
  tomato: {
    name: 'Tomato', days: 4, seedCost: 6, basePrice: 16,
    leaf: '#2b8a3e', fruit: '#ff3b30', blurb: 'Sun-chaser. Pays best on sunny days.',
  },
  sunflower: {
    name: 'Sunflower', days: 5, seedCost: 8, basePrice: 22,
    leaf: '#3d8b40', fruit: '#ffc93c', blurb: 'A tower of gold. The market loves it.',
  },
  pumpkin: {
    name: 'Pumpkin', days: 6, seedCost: 10, basePrice: 30,
    leaf: '#2f7d32', fruit: '#ff8c1a', blurb: 'Slow, huge, glorious. Worth the wait.',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'tomato', 'sunflower', 'pumpkin'];

/** The starting seed deck: 12 cards, drawn 3 at a time each dawn. */
export const START_DECK = [
  'radish', 'radish', 'radish', 'radish',
  'lettuce', 'lettuce', 'lettuce',
  'carrot', 'carrot', 'carrot',
  'tomato', 'tomato',
];

/** The seed shop's rotating stock: three cards on offer each day. */
export const SHOP_POOL = ['tomato', 'sunflower', 'pumpkin', 'carrot', 'lettuce', 'radish'];

export const WEATHER = {
  sunny: { name: 'Sunny', growth: 1.25, moisture: -40, priceMod: { tomato: 1.25, sunflower: 1.2 }, icon: '☀' },
  cloudy: { name: 'Cloudy', growth: 1.0, moisture: -25, priceMod: {}, icon: '☁' },
  rain: { name: 'Rain', growth: 1.15, moisture: 60, priceMod: { lettuce: 1.3, carrot: 1.15 }, icon: '☂' },
  storm: { name: 'Storm', growth: 0.7, moisture: 40, priceMod: { pumpkin: 1.2 }, icon: '⚡' },
};

export const WEATHER_ORDER = ['sunny', 'cloudy', 'rain', 'storm'];

export const TOOLS = {
  water: { name: 'Watering Can', key: '1', hint: 'Click a bed to water it. Wet soil feeds crops tomorrow too.' },
  plant: { name: 'Plant Seeds', key: '2', hint: 'Pick a seed card, then click an empty bed to plant it.' },
  harvest: { name: 'Harvest Glove', key: '3', hint: 'Click a ripe crop to pick it into your basket.' },
  shovel: { name: 'Shovel', key: '4', hint: 'Click a bed to clear a withered crop.' },
  ladybug: { name: 'Ladybug Guard', key: '5', hint: 'Place a ladybug (12g). It eats aphids on its bed and neighbours.' },
};

export const TOOL_ORDER = ['water', 'plant', 'harvest', 'shovel', 'ladybug'];

/** Garden plot geometry, in canvas pixels. */
export const GARDEN = { x: 24, y: 96, w: 836, h: 500, gap: 10 };
export const SIDEBAR = { x: 884, y: 96, w: 372, h: 500 };
export const TOOLBAR = { x: 24, y: 612, w: 836, h: 92 };
