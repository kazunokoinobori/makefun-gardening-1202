// Bloom Market — the renderer: every pixel of the garden, the HUD and the
// screens, drawn on one canvas so a screenshot is exactly what the player
// sees. Layout lives here too, so input hit-tests the same rectangles it draws.

import {
  CANVAS_H, CANVAS_W, COLS, CROPS, CROP_ORDER, GARDEN, GOAL_COINS,
  LADYBUG_COST, ROWS, SEASON_DAYS, SIDEBAR, TOOLBAR, TOOLS, TOOL_ORDER,
  WEATHER,
} from './config.js';
import { cropStage, isRipe, plotRect, seasonLabel } from './world.js';

/* ------------------------------------------------------------------ */
/* Layout: one source of truth for drawing and clicking.              */
/* ------------------------------------------------------------------ */

export function layout(world) {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i += 1) plots.push(plotRect(i, GARDEN));
  const toolW = 118;
  const tools = TOOL_ORDER.map((id, k) => ({
    id, x: TOOLBAR.x + k * (toolW + 8), y: TOOLBAR.y, w: toolW, h: 56,
  }));
  const endDay = { x: TOOLBAR.x + 5 * (toolW + 8), y: TOOLBAR.y, w: 196, h: 56 };
  const sb = SIDEBAR;
  const market = { x: sb.x, y: sb.y, w: sb.w, h: 196 };
  const marketRows = CROP_ORDER.map((type, k) => ({
    type, x: market.x + 8, y: market.y + 30 + k * 27, w: market.w - 16, h: 25,
  }));
  const hand = { x: sb.x, y: sb.y + 204, w: sb.w, h: 128 };
  const cardW = 62;
  const cards = world.hand.slice(0, 5).map((type, k) => ({
    type, index: k, x: hand.x + 10 + k * (cardW + 8), y: hand.y + 34, w: cardW, h: 74,
  }));
  const basket = { x: sb.x, y: sb.y + 340, w: sb.w, h: 78 };
  const sellAll = { x: basket.x + basket.w - 96, y: basket.y + 8, w: 88, h: 26 };
  const shop = { x: sb.x, y: sb.y + 426, w: sb.w, h: 74 };
  const shopOffers = world.shop.map((offer, k) => ({
    ...offer, index: k, x: shop.x + 10 + k * 122, y: shop.y + 28, w: 114, h: 40,
  }));
  return { plots, tools, endDay, market, marketRows, hand, cards, basket, sellAll, shop, shopOffers };
}

/* ------------------------------------------------------------------ */
/* Small drawing helpers.                                             */
/* ------------------------------------------------------------------ */

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = '#fff8e7', stroke = '#8a6d3b') {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, weight = '700', align = 'left', font = 'Arial, Helvetica, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Deterministic pseudo-random from an integer (for pollen, clouds, …). */
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/* ------------------------------------------------------------------ */
/* Sky, sun, clouds, hills — the backdrop that makes shot 1 sing.     */
/* ------------------------------------------------------------------ */

function drawSky(ctx, world, t) {
  const light = world.shotLighting;
  let top, bottom, sunX, sunY, sunColor;
  if (light === 'dusk') {
    top = '#3d2b63'; bottom = '#e07856'; sunX = 1080; sunY = 150; sunColor = '#ff9a5c';
  } else if (light === 'golden') {
    top = '#4a90d9'; bottom = '#ffd98a'; sunX = 180; sunY = 120; sunColor = '#ffe27a';
  } else {
    top = '#5fb2f0'; bottom = '#d9f2ff'; sunX = 180; sunY = 110; sunColor = '#fff3a0';
  }
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, top);
  g.addColorStop(0.75, bottom);
  g.addColorStop(1, '#b8e39a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Sun with rays.
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.fillStyle = sunColor;
  ctx.globalAlpha = 0.25;
  for (let k = 0; k < 8; k += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -70);
    ctx.lineTo(10, -150);
    ctx.lineTo(-10, -150);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ellipse(ctx, 0, 0, 46, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, -12, -12, 20, 20);
  ctx.restore();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let k = 0; k < 4; k += 1) {
    const cx = ((hash(k + 3) * CANVAS_W + t * (4 + k * 2)) % (CANVAS_W + 260)) - 130;
    const cy = 40 + hash(k + 11) * 60;
    ellipse(ctx, cx, cy, 52, 18);
    ellipse(ctx, cx + 34, cy + 6, 38, 14);
    ellipse(ctx, cx - 36, cy + 8, 34, 13);
  }

  // Rolling hills and a fence behind the beds.
  ctx.fillStyle = light === 'dusk' ? '#4c6b3a' : '#69b455';
  ctx.beginPath();
  ctx.moveTo(0, 84);
  ctx.quadraticCurveTo(320, 52, 640, 80);
  ctx.quadraticCurveTo(960, 104, CANVAS_W, 72);
  ctx.lineTo(CANVAS_W, 96);
  ctx.lineTo(0, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(0, 88, CANVAS_W, 5);
  for (let x = 30; x < CANVAS_W; x += 90) ctx.fillRect(x, 74, 7, 22);
}

function drawPollen(ctx, world, t) {
  for (let k = 0; k < 26; k += 1) {
    const x = (hash(k) * CANVAS_W + t * (6 + hash(k + 40) * 10)) % CANVAS_W;
    const y = 100 + hash(k + 7) * 480 + Math.sin(t * 0.8 + k * 2.1) * 12;
    ctx.fillStyle = `rgba(255, 236, 130, ${0.35 + 0.3 * hash(k + 21)})`;
    ellipse(ctx, x, y, 2.5, 2.5);
  }
  // Two butterflies, wings flapping on a sine.
  for (let b = 0; b < 2; b += 1) {
    const bx = (300 + b * 420 + t * 18) % (CANVAS_W - 100) + 40;
    const by = 150 + b * 60 + Math.sin(t * 1.3 + b * 3) * 26;
    const flap = Math.sin(t * 14 + b) * 0.5;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = b === 0 ? '#ff8fb3' : '#9ecbff';
    ctx.beginPath(); ctx.ellipse(-5, -flap * 6, 7, 4 + flap * 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, -flap * 6, 7, 4 + flap * 3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Crops: procedural plants, recognisable at every stage.              */
/* ------------------------------------------------------------------ */

function drawCrop(ctx, crop, cx, baseY, size, t, seedN) {
  const c = CROPS[crop.type];
  const stage = cropStage(crop);
  const sway = Math.sin(t * 1.6 + seedN * 1.7) * (stage === 3 ? 2.5 : 1.2);
  const s = size / 100;

  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.scale(s, s);

  if (stage === 0) {
    // Sprout: two tiny leaves.
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); ctx.stroke();
    ctx.fillStyle = '#69c24a';
    ellipse(ctx, -7, -14, 7, 4);
    ellipse(ctx, 7, -14, 7, 4);
  } else if (stage === 1) {
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
    ctx.fillStyle = c.leaf;
    for (let k = 0; k < 4; k += 1) {
      const a = -Math.PI / 2 + (k - 1.5) * 0.55;
      ellipse(ctx, Math.cos(a) * 14, -18 + Math.sin(a) * 12, 10, 5);
    }
  } else if (stage === 2) {
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -38); ctx.stroke();
    ctx.fillStyle = c.leaf;
    for (let k = 0; k < 5; k += 1) {
      const a = -Math.PI / 2 + (k - 2) * 0.5;
      ellipse(ctx, Math.cos(a) * 20, -28 + Math.sin(a) * 16, 13, 6);
    }
    // Young fruit / buds.
    ctx.fillStyle = c.fruit;
    if (crop.type === 'sunflower') {
      ellipse(ctx, 0, -44, 12, 12);
      ctx.fillStyle = '#7a4a21';
      ellipse(ctx, 0, -44, 6, 6);
    } else if (crop.type === 'pumpkin') {
      ellipse(ctx, 12, -8, 10, 8);
    } else {
      ellipse(ctx, -10, -34, 5, 5);
      ellipse(ctx, 10, -30, 5, 5);
    }
  } else {
    // Ripe: full plant, big fruit, a glow.
    ctx.fillStyle = 'rgba(255, 240, 150, 0.5)';
    ellipse(ctx, 0, -30, 34, 30);
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.stroke();
    ctx.fillStyle = c.leaf;
    for (let k = 0; k < 6; k += 1) {
      const a = -Math.PI / 2 + (k - 2.5) * 0.45;
      ellipse(ctx, Math.cos(a) * 24, -30 + Math.sin(a) * 18, 15, 7);
    }
    ctx.fillStyle = c.fruit;
    if (crop.type === 'radish') {
      ellipse(ctx, 0, -6, 13, 11);
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, -4, -9, 4, 3);
    } else if (crop.type === 'lettuce') {
      ellipse(ctx, 0, -22, 18, 15);
      ctx.fillStyle = '#c9f29b';
      ellipse(ctx, 0, -26, 11, 9);
    } else if (crop.type === 'carrot') {
      ellipse(ctx, 0, -10, 12, 16);
      ctx.fillStyle = '#2f9e44';
      ellipse(ctx, -6, -28, 8, 4);
      ellipse(ctx, 6, -28, 8, 4);
    } else if (crop.type === 'tomato') {
      ellipse(ctx, -12, -34, 9, 9);
      ellipse(ctx, 12, -30, 9, 9);
      ellipse(ctx, 0, -44, 10, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ellipse(ctx, -14, -37, 3, 3);
      ellipse(ctx, -2, -47, 3, 3);
    } else if (crop.type === 'sunflower') {
      ctx.fillStyle = '#ffc93c';
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2;
        ellipse(ctx, Math.cos(a) * 15, -46 + Math.sin(a) * 15, 7, 4);
      }
      ctx.fillStyle = '#7a4a21';
      ellipse(ctx, 0, -46, 11, 11);
    } else {
      ellipse(ctx, 0, -10, 22, 17);
      ctx.strokeStyle = '#d96f00';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 4); ctx.stroke();
    }
    // Ripe sparkle.
    const tw = (Math.sin(t * 3 + seedN) + 1) / 2;
    ctx.fillStyle = `rgba(255,255,255,${0.4 + tw * 0.5})`;
    ellipse(ctx, 22, -52, 3, 3);
    ellipse(ctx, -24, -40, 2.5, 2.5);
  }
  ctx.restore();
}

function drawAphid(ctx, x, y, t, seedN) {
  const wig = Math.sin(t * 6 + seedN) * 1.5;
  ctx.save();
  ctx.translate(x + wig, y);
  ctx.fillStyle = '#1d2b16';
  ellipse(ctx, 0, 0, 6, 4.5);
  ctx.strokeStyle = '#1d2b16';
  ctx.lineWidth = 1.5;
  for (let k = -1; k <= 1; k += 1) {
    ctx.beginPath(); ctx.moveTo(-3 + k * 3, -3); ctx.lineTo(-5 + k * 3, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3 + k * 3, 3); ctx.lineTo(-5 + k * 3, 8); ctx.stroke();
  }
  ctx.fillStyle = '#7ed957';
  ellipse(ctx, 4, -1, 1.5, 1.5);
  ctx.restore();
}

function drawLadybug(ctx, x, y, t) {
  const bob = Math.sin(t * 2.2) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath(); ctx.arc(0, -8, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, -4, -3, 1.6, 1.6);
  ellipse(ctx, 4, -3, 1.6, 1.6);
  ellipse(ctx, 0, 2, 1.6, 1.6);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Garden, sidebar, toolbar.                                          */
/* ------------------------------------------------------------------ */

function drawGarden(ctx, world, t, L) {
  panel(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16, 'rgba(38, 84, 44, 0.35)', '#2c5a2e');
  for (let i = 0; i < L.plots.length; i += 1) {
    const plot = world.plots[i];
    const r = L.plots[i];
    const moist = plot.moisture / 100;
    // Soil: darker and bluer when wet.
    const soilR = Math.round(122 - moist * 52);
    const soilG = Math.round(84 - moist * 26);
    const soilB = Math.round(52 - moist * 6);
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = `rgb(${soilR},${soilG},${soilB})`;
    ctx.fill();
    ctx.lineWidth = world.hoverPlot === i ? 3 : 1.5;
    ctx.strokeStyle = world.hoverPlot === i ? '#ffe27a' : 'rgba(60,40,20,0.7)';
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 3; f += 1) {
      const fy = r.y + (r.h / 4) * f;
      ctx.beginPath(); ctx.moveTo(r.x + 8, fy); ctx.lineTo(r.x + r.w - 8, fy); ctx.stroke();
    }
    // Moisture shimmer.
    if (moist > 0.55) {
      ctx.fillStyle = 'rgba(90, 160, 255, 0.18)';
      rr(ctx, r.x + 4, r.y + r.h - 16, r.w - 8, 10, 5);
      ctx.fill();
      text(ctx, `💧 ${Math.round(plot.moisture)}%`, r.x + 8, r.y + r.h - 6, 11, '#cfe8ff', '700');
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 18;
    if (plot.crop) {
      drawCrop(ctx, plot.crop, cx, baseY, Math.min(r.w, r.h) * 0.95, t, i);
      if (isRipe(plot.crop)) {
        ctx.fillStyle = '#ffe27a';
        rr(ctx, cx - 34, r.y + 6, 68, 20, 10);
        ctx.fill();
        text(ctx, 'READY!', cx, r.y + 21, 12, '#7a4a00', '800', 'center');
      } else {
        // Growth bar.
        const bw = r.w - 24;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        rr(ctx, r.x + 12, r.y + 8, bw, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = '#8be04e';
        rr(ctx, r.x + 12, r.y + 8, bw * plot.crop.growth, 7, 3.5);
        ctx.fill();
      }
    } else {
      text(ctx, '+', cx, r.y + r.h / 2 + 14, 30, 'rgba(255,255,255,0.35)', '800', 'center');
    }
    // Aphids crawl on the crop.
    for (let a = 0; a < plot.aphids; a += 1) {
      drawAphid(ctx, cx - 26 + a * 22 + hash(i * 7 + a) * 14, r.y + r.h - 34 - a * 12, t, i + a);
    }
    if (plot.aphids > 0) {
      ctx.fillStyle = '#ff5a5a';
      rr(ctx, r.x + r.w - 30, r.y + 6, 24, 18, 9);
      ctx.fill();
      text(ctx, `×${plot.aphids}`, r.x + r.w - 18, r.y + 20, 12, '#ffffff', '800', 'center');
    }
    if (plot.ladybug) drawLadybug(ctx, r.x + r.w - 22, r.y + r.h - 22, t);
    // Fresh-action sparkle.
    if (plot.spark > 0) {
      ctx.fillStyle = `rgba(255, 240, 150, ${plot.spark * 0.7})`;
      for (let k = 0; k < 5; k += 1) {
        const a = (k / 5) * Math.PI * 2 + t;
        ellipse(ctx, cx + Math.cos(a) * 26, baseY - 30 + Math.sin(a) * 22, 3, 3);
      }
    }
  }
}

function drawTopBar(ctx, world) {
  panel(ctx, 16, 10, CANVAS_W - 32, 72, '#fff8e7', '#8a6d3b');
  text(ctx, '🌻 BLOOM MARKET', 32, 46, 30, '#2c5a2e', '800');
  text(ctx, 'seeds · weather · the market', 32, 70, 12, '#8a6d3b', '600');
  // Season calendar: 12 day cells.
  const calX = 560;
  text(ctx, seasonLabel(world), calX, 30, 12, '#8a6d3b', '700');
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const x = calX + (d - 1) * 24;
    const isToday = d === world.day && world.phase === 'play';
    const isPast = d < world.day;
    rr(ctx, x, 36, 21, 26, 5);
    ctx.fillStyle = isToday ? '#ffb703' : isPast ? '#c9e7a8' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = isToday ? 2.5 : 1;
    ctx.strokeStyle = '#8a6d3b';
    ctx.stroke();
    text(ctx, String(d), x + 10.5, 55, 12, isToday ? '#7a4a00' : '#4a6b2a', '800', 'center');
  }
  // Weather today + forecast.
  const wx = calX + SEASON_DAYS * 24 + 16;
  text(ctx, 'Weather', wx, 30, 12, '#8a6d3b', '700');
  const w = WEATHER[world.weather];
  text(ctx, `${w.icon} ${w.name}`, wx, 56, 16, '#2c5a2e', '800');
  text(ctx, world.forecast.map((f) => WEATHER[f].icon).join(' '), wx + 108, 56, 16, '#8a6d3b', '700');
  // Coins and goal.
  const cx = 1140;
  text(ctx, `🪙 ${world.coins}g`, cx, 42, 22, '#b8860b', '800', 'right');
  text(ctx, `goal ${GOAL_COINS}g`, cx, 66, 12, '#8a6d3b', '700', 'right');
}

function drawSidebar(ctx, world, L) {
  // ---- Market ----
  panel(ctx, L.market.x, L.market.y, L.market.w, L.market.h);
  text(ctx, '📈 MARKET', L.market.x + 10, L.market.y + 20, 13, '#2c5a2e', '800');
  text(ctx, `★ ${CROPS[world.seasonStar].name} ×1.5`, L.market.x + L.market.w - 10, L.market.y + 20, 11, '#b8860b', '700', 'right');
  for (const row of L.marketRows) {
    const c = CROPS[row.type];
    const m = world.market[row.type];
    const held = world.inventory[row.type] || 0;
    const isStar = row.type === world.seasonStar;
    if (isStar) {
      ctx.fillStyle = 'rgba(255, 183, 3, 0.18)';
      rr(ctx, row.x, row.y, row.w, row.h, 6);
      ctx.fill();
    }
    text(ctx, `${isStar ? '★ ' : ''}${c.name}`, row.x + 4, row.y + 18, 13, '#333333', '700');
    const arrow = m.trend > 0 ? '▲' : m.trend < 0 ? '▼' : '–';
    const arrowColor = m.trend > 0 ? '#2f9e44' : m.trend < 0 ? '#d64545' : '#888888';
    text(ctx, `${m.price}g ${arrow}`, row.x + 118, row.y + 18, 13, arrowColor, '800');
    text(ctx, `have ${held}`, row.x + 196, row.y + 18, 12, '#8a6d3b', '600');
    // Sell button.
    ctx.fillStyle = held > 0 ? '#2f9e44' : '#cccccc';
    rr(ctx, row.x + row.w - 62, row.y + 1, 58, 22, 6);
    ctx.fill();
    text(ctx, 'SELL', row.x + row.w - 33, row.y + 17, 11, '#ffffff', '800', 'center');
  }

  // ---- Seed hand (the deck) ----
  panel(ctx, L.hand.x, L.hand.y, L.hand.w, L.hand.h);
  text(ctx, `🃏 SEED HAND — draw ${world.hand.length} · deck ${world.deck.length} · discard ${world.discard.length}`, L.hand.x + 10, L.hand.y + 20, 13, '#2c5a2e', '800');
  if (world.hand.length === 0) {
    text(ctx, 'Hand empty — end the day to draw new cards.', L.hand.x + 10, L.hand.y + 66, 13, '#8a6d3b', '600');
  }
  for (const card of L.cards) {
    const c = CROPS[card.type];
    const sel = world.selectedCard === card.index;
    rr(ctx, card.x, card.y, card.w, card.h, 8);
    ctx.fillStyle = sel ? '#ffe27a' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.strokeStyle = sel ? '#b8860b' : '#8a6d3b';
    ctx.stroke();
    ctx.fillStyle = c.fruit;
    ellipse(ctx, card.x + card.w / 2, card.y + 22, 14, 14);
    ctx.fillStyle = c.leaf;
    ellipse(ctx, card.x + card.w / 2 - 8, card.y + 10, 6, 3);
    ellipse(ctx, card.x + card.w / 2 + 8, card.y + 10, 6, 3);
    text(ctx, c.name, card.x + card.w / 2, card.y + 48, 11, '#333333', '800', 'center');
    text(ctx, `${CROPS[card.type].days}d · ${CROPS[card.type].basePrice}g`, card.x + card.w / 2, card.y + 64, 10, '#8a6d3b', '600', 'center');
  }
  text(ctx, 'Click a card, then an empty bed.', L.hand.x + 10, L.hand.y + L.hand.h - 8, 11, '#8a6d3b', '600');

  // ---- Basket ----
  panel(ctx, L.basket.x, L.basket.y, L.basket.w, L.basket.h);
  text(ctx, '🧺 HARVEST BASKET', L.basket.x + 10, L.basket.y + 20, 13, '#2c5a2e', '800');
  let bx = L.basket.x + 10;
  for (const type of CROP_ORDER) {
    const c = CROPS[type];
    const n = world.inventory[type] || 0;
    ctx.fillStyle = c.fruit;
    ellipse(ctx, bx + 8, L.basket.y + 48, 8, 8);
    text(ctx, `×${n}`, bx + 20, L.basket.y + 53, 13, n > 0 ? '#333333' : '#aaaaaa', '800');
    bx += 46;
  }
  ctx.fillStyle = '#2f9e44';
  rr(ctx, L.sellAll.x, L.sellAll.y, L.sellAll.w, L.sellAll.h, 6);
  ctx.fill();
  text(ctx, 'SELL ALL', L.sellAll.x + L.sellAll.w / 2, L.sellAll.y + 18, 11, '#ffffff', '800', 'center');

  // ---- Seed shop ----
  panel(ctx, L.shop.x, L.shop.y, L.shop.w, L.shop.h);
  text(ctx, '🛒 SEED SHOP — new cards join your deck', L.shop.x + 10, L.shop.y + 20, 13, '#2c5a2e', '800');
  for (const offer of L.shopOffers) {
    const c = CROPS[offer.type];
    const afford = world.coins >= offer.cost;
    ctx.fillStyle = afford ? '#fff3d6' : '#eeeeee';
    rr(ctx, offer.x, offer.y, offer.w, offer.h, 8);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#8a6d3b';
    ctx.stroke();
    ctx.fillStyle = c.fruit;
    ellipse(ctx, offer.x + 16, offer.y + 21, 9, 9);
    text(ctx, c.name, offer.x + 30, offer.y + 18, 12, '#333333', '800');
    text(ctx, `${offer.cost}g`, offer.x + 30, offer.y + 34, 11, afford ? '#b8860b' : '#aaaaaa', '700');
  }
}

function drawToolbar(ctx, world, L) {
  for (const tool of L.tools) {
    const t = TOOLS[tool.id];
    const sel = world.selectedTool === tool.id;
    rr(ctx, tool.x, tool.y, tool.w, tool.h, 10);
    ctx.fillStyle = sel ? '#2c5a2e' : '#fff8e7';
    ctx.fill();
    ctx.lineWidth = sel ? 3 : 2;
    ctx.strokeStyle = sel ? '#ffe27a' : '#8a6d3b';
    ctx.stroke();
    const icon = tool.id === 'water' ? '💧' : tool.id === 'plant' ? '🌱' : tool.id === 'harvest' ? '🧤' : tool.id === 'shovel' ? '⛏' : '🐞';
    text(ctx, icon, tool.x + tool.w / 2, tool.y + 24, 20, '#333333', '700', 'center');
    text(ctx, t.name, tool.x + tool.w / 2, tool.y + 44, 11, sel ? '#ffffff' : '#333333', '700', 'center');
    text(ctx, `[${t.key}]`, tool.x + tool.w - 6, tool.y + 14, 10, sel ? '#ffe27a' : '#aaaaaa', '600', 'right');
  }
  // End Day button.
  rr(ctx, L.endDay.x, L.endDay.y, L.endDay.w, L.endDay.h, 10);
  ctx.fillStyle = '#e07b39';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#8a4a1d';
  ctx.stroke();
  text(ctx, '🌙 END DAY ▶', L.endDay.x + L.endDay.w / 2, L.endDay.y + 35, 18, '#ffffff', '800', 'center');
  // Message line.
  text(ctx, world.message, TOOLBAR.x + 4, TOOLBAR.y + 80, 14, '#fff8e7', '600');
  const tool = TOOLS[world.selectedTool];
  text(ctx, tool.hint, TOOLBAR.x + TOOLBAR.w, TOOLBAR.y + 80, 12, '#ffe9b8', '600', 'right');
}

/* ------------------------------------------------------------------ */
/* Screens: title and season-end overlays.                            */
/* ------------------------------------------------------------------ */

function drawTitle(ctx, world, t) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 290, 130, 700, 420, 'rgba(255, 248, 231, 0.97)', '#8a6d3b');
  text(ctx, '🌻', 640, 220, 64, '#333333', '700', 'center');
  text(ctx, 'BLOOM MARKET', 640, 280, 54, '#2c5a2e', '800', 'center');
  text(ctx, 'A gardening game of seeds, weather & the market', 640, 312, 18, '#8a6d3b', '600', 'center');
  const lines = [
    '🌱 Draw seed cards each dawn — plant what the season rewards.',
    '💧 Water carries between days: wet soil keeps feeding crops.',
    '📈 Sell at the market when prices spike — the season star pays ×1.5.',
    '🐞 Aphids chew your crops. Squish them, or hire ladybug guards.',
    '🏆 Reach 500g by the end of Spring (Day 12) to become Master Gardener.',
  ];
  lines.forEach((line, k) => text(ctx, line, 640, 352 + k * 28, 15, '#444444', '600', 'center'));
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.fillStyle = `rgba(44, 90, 46, ${pulse})`;
  rr(ctx, 490, 496, 300, 40, 20);
  ctx.fill();
  text(ctx, 'CLICK TO START', 640, 523, 20, '#ffffff', '800', 'center');
}

function drawOver(ctx, world, t) {
  const o = world.over;
  ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 330, 120, 620, 460, 'rgba(255, 248, 231, 0.98)', '#8a6d3b');
  text(ctx, o.won ? '🏆 SEASON COMPLETE!' : '🌻 SEASON COMPLETE', 640, 190, 36, '#2c5a2e', '800', 'center');
  text(ctx, o.rank, 640, 232, 26, '#b8860b', '800', 'center');
  const rows = [
    ['Coins in hand', `${o.coins}g`],
    ['Basket value', `${o.basket}g`],
    ['Final score', `${o.score}g  (goal ${o.goal}g)`],
    ['Crops planted', String(o.stats.planted)],
    ['Crops harvested', String(o.stats.harvested)],
    ['Coins earned selling', `${o.stats.earned}g`],
    ['Aphids squished', String(o.stats.squished)],
  ];
  rows.forEach(([label, value], k) => {
    const y = 272 + k * 30;
    text(ctx, label, 400, y, 16, '#555555', '600');
    text(ctx, value, 880, y, 16, '#222222', '800', 'right');
  });
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.fillStyle = `rgba(44, 90, 46, ${pulse})`;
  rr(ctx, 490, 516, 300, 40, 20);
  ctx.fill();
  text(ctx, 'PLAY AGAIN', 640, 543, 20, '#ffffff', '800', 'center');
}

/* ------------------------------------------------------------------ */
/* The one draw call.                                                 */
/* ------------------------------------------------------------------ */

export function draw(ctx, world, t) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  const L = layout(world);
  drawSky(ctx, world, t);
  drawPollen(ctx, world, t);
  drawGarden(ctx, world, t, L);
  drawTopBar(ctx, world);
  drawSidebar(ctx, world, L);
  drawToolbar(ctx, world, L);
  if (world.shotLighting === 'dusk') {
    ctx.fillStyle = 'rgba(61, 43, 99, 0.18)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  } else if (world.shotLighting === 'golden') {
    ctx.fillStyle = 'rgba(255, 190, 80, 0.10)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
  if (world.phase === 'title') drawTitle(ctx, world, t);
  if (world.phase === 'over') drawOver(ctx, world, t);
}
