// Bloom Market — the world: garden state, day cycle, weather, market,
// seed deck, pests and ladybugs. No drawing, no input: pure rules, so the
// autopilot and the player drive the same code.

import {
  COLS, CROPS, CROP_ORDER, DRAW_PER_DAWN, GOAL_COINS, LADYBUG_COST,
  PLOT_COUNT, ROWS, SEASON_DAYS, SEASON_NAME, SHOP_POOL, START_COINS,
  START_DECK, WEATHER, WEATHER_ORDER,
} from './config.js';
import { intIn, makeRng, pickWeighted, shuffle } from './random.js';

export const PHASE = { TITLE: 'title', PLAY: 'play', OVER: 'over' };

export function emptyPlot() {
  return { crop: null, moisture: 35, aphids: 0, ladybug: false, spark: 0 };
}

export function newWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    phase: PHASE.TITLE,
    day: 1,
    coins: START_COINS,
    score: 0,
    weather: 'sunny',
    forecast: ['cloudy', 'rain', 'sunny'],
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    deck: shuffle(rng, START_DECK),
    hand: [],
    discard: [],
    inventory: {},
    market: {},
    seasonStar: 'tomato',
    shop: [],
    selectedTool: 'water',
    selectedCard: -1,
    hoverPlot: -1,
    hoverCard: -1,
    message: 'Welcome to Bloom Market! Water a bed, plant a seed, sell at the market.',
    messageAt: 0,
    time: 0,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, squished: 0, earned: 0 },
    over: null,
    shotLighting: 'day',
    events: [],
  };
  rollMarket(world, true);
  rollShop(world);
  drawCards(world);
  return world;
}

/** The garden grid position of plot `i`: {x, y, w, h} in canvas pixels. */
export function plotRect(i, garden) {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const w = (garden.w - garden.gap * (COLS - 1)) / COLS;
  const h = (garden.h - garden.gap * (ROWS - 1)) / ROWS;
  return {
    x: garden.x + col * (w + garden.gap),
    y: garden.y + row * (h + garden.gap),
    w, h,
  };
}

export function cropStage(crop) {
  if (!crop) return -1;
  return Math.min(3, Math.floor(crop.growth * 4));
}

export function isRipe(crop) {
  return crop !== null && crop.growth >= 1;
}

export function say(world, text) {
  world.message = text;
  world.messageAt = world.time;
  world.events.push(text);
  if (world.events.length > 40) world.events.shift();
}

/** Price of one unit of `type` at today's market. */
export function priceOf(world, type) {
  return world.market[type] ? world.market[type].price : CROPS[type].basePrice;
}

export function gardenValue(world) {
  let value = 0;
  for (const type of CROP_ORDER) {
    value += (world.inventory[type] || 0) * priceOf(world, type);
  }
  return value;
}

/** Roll today's market prices from yesterday's, with weather and the season star. */
export function rollMarket(world, first = false) {
  const w = WEATHER[world.weather];
  const star = CROP_ORDER[intIn(world.rng, 0, CROP_ORDER.length - 1)];
  world.seasonStar = star;
  for (const type of CROP_ORDER) {
    const base = CROPS[type].basePrice;
    const prev = world.market[type] ? world.market[type].price : base;
    let price = first
      ? Math.round(base * (0.85 + world.rng() * 0.4))
      : Math.round(prev * (0.82 + world.rng() * 0.38));
    const mod = (w.priceMod[type] || 1) * (type === star ? 1.5 : 1);
    price = Math.max(2, Math.round(price * mod));
    world.market[type] = { price, prev, trend: price > prev ? 1 : price < prev ? -1 : 0 };
  }
}

/** Three seed cards on offer in the shop today. */
export function rollShop(world) {
  const pool = shuffle(world.rng, SHOP_POOL);
  world.shop = pool.slice(0, 3).map((type) => ({ type, cost: CROPS[type].seedCost + 1 }));
}

/** Draw cards from the deck into the hand (reshuffle the discard when empty). */
export function drawCards(world) {
  for (let n = 0; n < DRAW_PER_DAWN; n += 1) {
    if (world.deck.length === 0) {
      if (world.discard.length === 0) break;
      world.deck = shuffle(world.rng, world.discard);
      world.discard = [];
    }
    world.hand.push(world.deck.pop());
  }
  if (world.hand.length > 7) {
    const extra = world.hand.splice(7);
    world.discard.push(...extra);
  }
}

/** Roll tomorrow's weather and the 3-day forecast. */
export function rollWeather(world) {
  const today = pickWeighted(world.rng, WEATHER_ORDER, [0.42, 0.28, 0.2, 0.1]);
  world.weather = today;
  world.forecast = [0, 1, 2].map(() => pickWeighted(world.rng, WEATHER_ORDER, [0.42, 0.28, 0.2, 0.1]));
}

/** Plant the selected hand card on plot `i`. Returns true when planted. */
export function plant(world, i, cardIndex) {
  const plot = world.plots[i];
  if (!plot || plot.crop) return false;
  if (cardIndex < 0 || cardIndex >= world.hand.length) return false;
  const type = world.hand[cardIndex];
  plot.crop = { type, growth: 0, wateredToday: false };
  plot.spark = 1;
  world.hand.splice(cardIndex, 1);
  world.discard.push(type);
  world.selectedCard = -1;
  world.stats.planted += 1;
  say(world, `Planted ${CROPS[type].name} on bed ${i + 1}. Keep it watered!`);
  return true;
}

/** Water plot `i`: moisture jumps, and the crop remembers it was watered. */
export function water(world, i) {
  const plot = world.plots[i];
  if (!plot) return false;
  plot.moisture = Math.min(100, plot.moisture + 55);
  if (plot.crop) plot.crop.wateredToday = true;
  plot.spark = 1;
  world.stats.watered += 1;
  return true;
}

/** Harvest a ripe crop from plot `i` into the basket. */
export function harvest(world, i) {
  const plot = world.plots[i];
  if (!plot || !isRipe(plot.crop)) return false;
  const type = plot.crop.type;
  world.inventory[type] = (world.inventory[type] || 0) + 1;
  plot.crop = null;
  plot.aphids = 0;
  plot.spark = 1;
  world.stats.harvested += 1;
  say(world, `Harvested a ${CROPS[type].name}! Sell it while the price is high.`);
  return true;
}

/** Clear a withered or unwanted crop from plot `i`. */
export function shovel(world, i) {
  const plot = world.plots[i];
  if (!plot || !plot.crop) return false;
  plot.crop = null;
  plot.aphids = 0;
  say(world, `Cleared bed ${i + 1}. Fresh soil, fresh start.`);
  return true;
}

/** Squish one aphid on plot `i`. */
export function squish(world, i) {
  const plot = world.plots[i];
  if (!plot || plot.aphids <= 0) return false;
  plot.aphids -= 1;
  plot.spark = 1;
  world.stats.squished += 1;
  say(world, 'Squish! One aphid down. The garden thanks you.');
  return true;
}

/** Place a ladybug guard on plot `i` (costs coins). */
export function placeLadybug(world, i) {
  const plot = world.plots[i];
  if (!plot || plot.ladybug) return false;
  if (world.coins < LADYBUG_COST) {
    say(world, `A ladybug costs ${LADYBUG_COST}g — not enough coins yet.`);
    return false;
  }
  world.coins -= LADYBUG_COST;
  plot.ladybug = true;
  plot.spark = 1;
  say(world, 'A ladybug moves in! It will eat aphids on this bed and its neighbours.');
  return true;
}

/** Buy a shop card: it joins the deck. */
export function buyShopCard(world, shopIndex) {
  const offer = world.shop[shopIndex];
  if (!offer) return false;
  if (world.coins < offer.cost) {
    say(world, `That ${CROPS[offer.type].name} card costs ${offer.cost}g — not enough coins.`);
    return false;
  }
  world.coins -= offer.cost;
  world.deck.push(offer.type);
  world.shop.splice(shopIndex, 1);
  say(world, `${CROPS[offer.type].name} seed card added to your deck.`);
  return true;
}

/** Sell every unit of `type` in the basket at today's price. */
export function sellCrop(world, type) {
  const count = world.inventory[type] || 0;
  if (count <= 0) return 0;
  const gain = count * priceOf(world, type);
  world.coins += gain;
  world.stats.earned += gain;
  world.stats.sold += count;
  world.inventory[type] = 0;
  say(world, `Sold ${count}× ${CROPS[type].name} for ${gain}g!`);
  return gain;
}

/** Sell the whole basket at once. */
export function sellAll(world) {
  let gain = 0;
  for (const type of CROP_ORDER) gain += sellCrop(world, type);
  return gain;
}

function neighbours(i) {
  const out = [i];
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  if (col > 0) out.push(i - 1);
  if (col < COLS - 1) out.push(i + 1);
  if (row > 0) out.push(i - COLS);
  if (row < ROWS - 1) out.push(i + COLS);
  return out;
}

/** End the day: growth, weather, pests, ladybugs, market, new cards. */
export function endDay(world) {
  if (world.phase !== PHASE.PLAY) return;
  const w = WEATHER[world.weather];

  // Crops grow only on moist soil; rain waters everything for free.
  for (const plot of world.plots) {
    if (w.name === 'Rain' || w.name === 'Storm') plot.moisture = Math.min(100, plot.moisture + w.moisture);
    const crop = plot.crop;
    if (crop) {
      if (plot.moisture > 0) {
        crop.growth = Math.min(1, crop.growth + (1 / CROPS[crop.type].days) * w.growth);
      }
      crop.wateredToday = false;
    }
  // Moisture carries between days: it fades, it never resets to zero.
    const decay = w.moisture < 0 ? -w.moisture * 0.5 : 6;
    plot.moisture = Math.max(0, Math.min(100, plot.moisture - decay));
    plot.spark = 0;
  }

  // Ladybugs eat aphids on their bed and the beds beside it.
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    if (!world.plots[i].ladybug) continue;
    for (const j of neighbours(i)) {
      if (world.plots[j].aphids > 0) {
        world.plots[j].aphids -= 1;
        world.stats.squished += 1;
      }
    }
  }

  // Aphids chew: each one eats a fifth of a crop's growth, and can kill it.
  for (const plot of world.plots) {
    if (plot.aphids > 0 && plot.crop) {
      plot.crop.growth = Math.max(0, plot.crop.growth - 0.2 * plot.aphids);
      if (plot.crop.growth <= 0) {
        plot.crop = null;
        say(world, 'Aphids ate a crop down to nothing! Squish them or hire ladybugs.');
      }
    }
  }

  // Storms bruise a random crop; new aphids arrive with the dawn.
  if (world.weather === 'storm') {
    const planted = world.plots.map((p, i) => (p.crop ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0 && world.rng() < 0.5) {
      const i = planted[intIn(world.rng, 0, planted.length - 1)];
      const crop = world.plots[i].crop;
      crop.growth = Math.max(0, crop.growth - 0.3);
      say(world, 'The storm bruised a crop. Spring weather is never polite.');
    }
  }
  const newAphids = Math.floor(world.day / 3) + (world.rng() < 0.4 ? 1 : 0);
  for (let n = 0; n < newAphids; n += 1) {
    const planted = world.plots.map((p, i) => (p.crop ? i : -1)).filter((i) => i >= 0);
    if (planted.length === 0) break;
    const i = planted[intIn(world.rng, 0, planted.length - 1)];
    world.plots[i].aphids += 1;
  }
  const aphidCount = world.plots.reduce((s, p) => s + p.aphids, 0);
  if (aphidCount > 0) say(world, `${aphidCount} aphid${aphidCount > 1 ? 's are' : ' is'} chewing the garden — squish or ladybug them!`);

  world.day += 1;
  if (world.day > SEASON_DAYS) {
    finishSeason(world);
    return;
  }
  rollWeather(world);
  rollMarket(world);
  rollShop(world);
  drawCards(world);
  say(world, `Day ${world.day} of ${SEASON_NAME} — ${WEATHER[world.weather].name}. ${DRAW_PER_DAWN} new seed cards drawn.`);
}

/** The season ends: score the garden and rank the gardener. */
export function finishSeason(world) {
  world.phase = PHASE.OVER;
  const basket = gardenValue(world);
  world.score = world.coins + basket;
  const rank = world.coins >= GOAL_COINS
    ? 'MASTER GARDENER'
    : world.coins >= 300 ? 'Fine Gardener' : world.coins >= 150 ? 'Sprouting Gardener' : 'Brave Beginner';
  world.over = {
    coins: world.coins, basket, score: world.score, rank,
    goal: GOAL_COINS, won: world.coins >= GOAL_COINS,
    stats: { ...world.stats },
  };
  say(world, world.coins >= GOAL_COINS
    ? `Season complete — ${world.score}g! You are a ${rank}!`
    : `Season complete — ${world.score}g. The ${GOAL_COINS}g goal waits for next spring.`);
}

/** Start a fresh season from the title screen. */
export function startGame(world) {
  const fresh = newWorld(world.seed);
  Object.assign(world, fresh, { phase: PHASE.PLAY });
  say(world, `Day 1 of ${SEASON_NAME}. Plant fast, water well, sell high!`);
}

export function seasonLabel(world) {
  return `Day ${Math.min(world.day, SEASON_DAYS)} / ${SEASON_DAYS} · ${SEASON_NAME}`;
}
