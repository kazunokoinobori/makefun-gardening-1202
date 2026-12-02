// Bloom Market — input: mouse clicks and keyboard, routed to the world.
// Hit-tests against the same layout the renderer draws, so a button you see
// is a button you can click. No input reaches the world while a screen
// (title / season-end) is up except the click that dismisses it.

import { PHASE, buyShopCard, endDay, harvest, placeLadybug, plant, sellAll, sellCrop, shovel, squish, startGame, water } from './world.js';
import { TOOLS, TOOL_ORDER } from './config.js';
import { layout } from './render.js';
import { sfx } from './audio.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, world) {
  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    const L = layout(world);
    world.hoverPlot = -1;
    for (let i = 0; i < L.plots.length; i += 1) {
      if (inside(p.x, p.y, L.plots[i])) { world.hoverPlot = i; break; }
    }
  });

  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    const L = layout(world);

    if (world.phase === PHASE.TITLE) {
      startGame(world);
      sfx.dawn();
      return;
    }
    if (world.phase === PHASE.OVER) {
      startGame(world);
      sfx.dawn();
      return;
    }

    // Tools.
    for (const tool of L.tools) {
      if (inside(p.x, p.y, tool)) {
        world.selectedTool = tool.id;
        world.selectedCard = -1;
        sfx.plant();
        return;
      }
    }
    // End Day.
    if (inside(p.x, p.y, L.endDay)) {
      endDay(world);
      sfx.dawn();
      return;
    }
    // Market sell buttons.
    for (const row of L.marketRows) {
      const btn = { x: row.x + row.w - 62, y: row.y + 1, w: 58, h: 22 };
      if (inside(p.x, p.y, btn)) {
        const gain = sellCrop(world, row.type);
        if (gain > 0) sfx.coin();
        else sfx.bad();
        return;
      }
    }
    // Seed cards.
    for (const card of L.cards) {
      if (inside(p.x, p.y, card)) {
        world.selectedCard = card.index;
        world.selectedTool = 'plant';
        sfx.plant();
        return;
      }
    }
    // Sell all.
    if (inside(p.x, p.y, L.sellAll)) {
      const gain = sellAll(world);
      if (gain > 0) sfx.coin();
      return;
    }
    // Shop offers.
    for (const offer of L.shopOffers) {
      if (inside(p.x, p.y, offer)) {
        if (buyShopCard(world, offer.index)) sfx.coin();
        return;
      }
    }
    // Garden plots.
    for (let i = 0; i < L.plots.length; i += 1) {
      if (!inside(p.x, p.y, L.plots[i])) continue;
      const plot = world.plots[i];
      if (plot.aphids > 0 && world.selectedTool !== 'shovel') {
        squish(world, i);
        sfx.squish();
        return;
      }
      if (world.selectedTool === 'water') {
        water(world, i);
        sfx.water();
      } else if (world.selectedTool === 'plant') {
        if (world.selectedCard >= 0) {
          if (plant(world, i, world.selectedCard)) sfx.plant();
          else sfx.bad();
        }
      } else if (world.selectedTool === 'harvest') {
        if (harvest(world, i)) sfx.harvest();
        else sfx.bad();
      } else if (world.selectedTool === 'shovel') {
        shovel(world, i);
        sfx.water();
      } else if (world.selectedTool === 'ladybug') {
        if (placeLadybug(world, i)) sfx.coin();
        else sfx.bad();
      }
      return;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (world.phase === PHASE.TITLE && (e.key === 'Enter' || e.key === ' ')) {
      startGame(world);
      return;
    }
    if (world.phase === PHASE.OVER && (e.key === 'Enter' || e.key === ' ')) {
      startGame(world);
      return;
    }
    if (world.phase !== PHASE.PLAY) return;
    for (const id of TOOL_ORDER) {
      if (e.key === TOOLS[id].key) {
        world.selectedTool = id;
        world.selectedCard = -1;
        return;
      }
    }
    if (e.key === 'Enter' || e.key === ' ') {
      endDay(world);
      sfx.dawn();
    }
    if (e.key === 'Escape') {
      world.selectedTool = 'water';
      world.selectedCard = -1;
    }
  });
}
