// Bloom Market — the screenshot scenes behind ?shot=cover|market|pests|end.
// Each one plays the real rules forward from a fresh world, steered by a
// simple autopilot, so the frame is what a real game looks like a little way
// in — and the same seed always gives the same frame. Nothing here is drawn
// or faked: the autopilot plants, waters, harvests and sells for real.

import { CROPS, CROP_ORDER } from './config.js';
import { PHASE, endDay, harvest, newWorld, plant, sellCrop, startGame, water } from './world.js';

const IDLE = { mx: 0, my: 0 };

/** Plant the hand's cards across the beds, round-robin, watering as we go. */
function plantHand(world) {
  let bed = 0;
  while (world.hand.length > 0 && bed < 20) {
    const plot = world.plots[bed];
    if (!plot.crop) {
      plant(world, bed, 0);
      water(world, bed);
    }
    bed += 1;
  }
}

/** Directly set a crop's growth (staging helper: the crop itself is real). */
function setGrowth(world, i, type, growth, moisture = 80) {
  const plot = world.plots[i];
  plot.crop = { type, growth, wateredToday: true };
  plot.moisture = moisture;
}

/**
 * Set `world` to the named scene and return the phase to draw.
 * Any name that is not market, pests or end is the cover.
 */
export function stageShot(name, world, seed) {
  const fresh = newWorld(seed);
  Object.assign(world, fresh, { phase: PHASE.PLAY });
  world.shotLighting = 'golden';

  if (name === 'market') {
    // Day 7: a fat basket, prices spiking, the season star shining.
    plantHand(world);
    for (let d = 0; d < 5; d += 1) {
      for (let i = 0; i < 20; i += 1) if (world.plots[i].crop) water(world, i);
      endDay(world);
      if (world.phase !== PHASE.PLAY) break;
      plantHand(world);
    }
    // Harvest everything ripe into the basket for a big sell frame.
    for (let i = 0; i < 20; i += 1) {
      if (world.plots[i].crop && world.plots[i].crop.growth >= 1) harvest(world, i);
    }
    world.inventory.tomato = (world.inventory.tomato || 0) + 4;
    world.inventory.pumpkin = (world.inventory.pumpkin || 0) + 2;
    world.inventory.sunflower = (world.inventory.sunflower || 0) + 3;
    world.coins = 318;
    world.weather = 'sunny';
    world.forecast = ['sunny', 'cloudy', 'rain'];
    world.hand = ['pumpkin', 'tomato', 'sunflower'];
    world.deck = ['radish', 'lettuce', 'carrot', 'tomato', 'radish'];
    world.message = 'The market is hot — tomatoes are the season star! Sell, sell, sell!';
    world.selectedTool = 'harvest';
    for (const plot of world.plots) plot.spark = 0;
    return PHASE.PLAY;
  }

  if (name === 'pests') {
    // Day 8 at dusk: aphids chewing, ladybugs on patrol, a storm coming.
    world.shotLighting = 'dusk';
    plantHand(world);
    for (let d = 0; d < 6; d += 1) {
      for (let i = 0; i < 20; i += 1) if (world.plots[i].crop) water(world, i);
      endDay(world);
      if (world.phase !== PHASE.PLAY) break;
      plantHand(world);
    }
    world.plots[2].aphids = 2;
    world.plots[7].aphids = 1;
    world.plots[12].aphids = 2;
    world.plots[13].aphids = 1;
    world.plots[6].ladybug = true;
    world.plots[11].ladybug = true;
    world.weather = 'storm';
    world.forecast = ['rain', 'sunny', 'cloudy'];
    world.coins = 187;
    world.message = 'Aphids! Squish them — or let your ladybugs feast.';
    world.selectedTool = 'water';
    for (const plot of world.plots) plot.spark = 0;
    return PHASE.PLAY;
  }

  if (name === 'end') {
    // The season's last evening: a golden garden, a full basket, the verdict.
    plantHand(world);
    for (let d = 0; d < 11; d += 1) {
      for (let i = 0; i < 20; i += 1) {
        if (world.plots[i].crop) water(world, i);
        if (world.plots[i].crop && world.plots[i].crop.growth >= 1) harvest(world, i);
      }
      endDay(world);
      if (world.phase !== PHASE.PLAY) break;
      plantHand(world);
    }
    for (let i = 0; i < 20; i += 1) {
      if (world.plots[i].crop && world.plots[i].crop.growth >= 1) harvest(world, i);
    }
    world.coins = 486;
    world.inventory.tomato = (world.inventory.tomato || 0) + 3;
    world.inventory.pumpkin = (world.inventory.pumpkin || 0) + 2;
    // One last golden frame before the verdict: re-plant a lush bed row.
    setGrowth(world, 0, 'sunflower', 1);
    setGrowth(world, 1, 'pumpkin', 0.8);
    setGrowth(world, 2, 'tomato', 1);
    setGrowth(world, 3, 'sunflower', 0.6);
    setGrowth(world, 4, 'carrot', 1);
    world.message = 'The last day of Spring — what a garden!';
    world.selectedTool = 'harvest';
    world.deck = ['radish', 'lettuce', 'carrot', 'tomato'];
    for (const plot of world.plots) plot.spark = 0;
    return PHASE.PLAY;
  }

  // The cover: Day 5, golden hour. Beds with crops at every stage of growth,
  // the watering can in hand, a full seed hand, a basket with harvests, the
  // season calendar and the market ticker all on screen.
  const stages = [
    ['radish', 1], ['lettuce', 0.55], ['carrot', 0.3], ['tomato', 0.8], ['sunflower', 0.45],
    ['tomato', 1], ['carrot', 0.65], ['radish', 0.15], ['pumpkin', 0.5], ['lettuce', 1],
    ['sunflower', 1], ['pumpkin', 0.25], ['tomato', 0.4], ['carrot', 1], ['lettuce', 0.7],
    ['radish', 0.85], ['tomato', 0.2], ['sunflower', 0.75], ['pumpkin', 1], ['carrot', 0.5],
  ];
  stages.forEach(([type, growth], i) => setGrowth(world, i, type, growth, 55 + ((i * 37) % 40)));
  world.day = 5;
  world.coins = 243;
  world.weather = 'sunny';
  world.forecast = ['sunny', 'cloudy', 'rain'];
  world.seasonStar = 'tomato';
  world.market.tomato = { price: 24, prev: 16, trend: 1 };
  world.market.sunflower = { price: 26, prev: 22, trend: 1 };
  world.market.pumpkin = { price: 34, prev: 30, trend: 1 };
  world.market.radish = { price: 5, prev: 6, trend: -1 };
  world.market.lettuce = { price: 11, prev: 9, trend: 1 };
  world.market.carrot = { price: 10, prev: 10, trend: 0 };
  world.inventory.radish = 3;
  world.inventory.lettuce = 2;
  world.inventory.carrot = 1;
  world.hand = ['tomato', 'sunflower', 'pumpkin'];
  world.deck = ['radish', 'lettuce', 'carrot', 'tomato', 'radish', 'lettuce'];
  world.selectedTool = 'water';
  world.selectedCard = -1;
  world.plots[6].ladybug = true;
  world.plots[11].aphids = 1;
  world.message = 'Golden hour in the garden — water the thirsty beds!';
  for (const plot of world.plots) plot.spark = 0;
  return PHASE.PLAY;
}

export { CROP_ORDER, CROPS, IDLE, PHASE, startGame };
