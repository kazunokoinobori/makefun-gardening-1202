// Bloom Market — bootstrap: build the world, stage a screenshot scene when
// asked (?shot=cover|market|pests|end&seed=N), run the frame loop, and tell
// the screenshot taker when the first frame is ready.
//
// The game is a single canvas: the garden, the market, the seed hand, the
// basket, the tools and the season calendar are all drawn here, so what a
// screenshot shows is exactly what the player plays.

import { CANVAS_H, CANVAS_W } from './config.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { PHASE, newWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const world = newWorld(seed);
let frozenTime = null;

if (shotName) {
  // A staged scene: deterministic, frozen at a fixed moment so the same seed
  // always paints the same frame.
  stageShot(shotName, world, seed);
  frozenTime = 1.2;
} else {
  // The title screen, over a pretty pre-planted garden.
  stageShot('cover', world, seed);
  world.phase = PHASE.TITLE;
  world.message = 'Welcome to Bloom Market!';
}

attachInput(canvas, world);

let start = null;
function frame(now) {
  if (start === null) start = now;
  const t = frozenTime !== null ? frozenTime : (now - start) / 1000;
  world.time = t;
  // Plot sparkles fade.
  for (const plot of world.plots) {
    if (plot.spark > 0) plot.spark = Math.max(0, plot.spark - 0.016);
  }
  draw(ctx, world, t);
  if (frozenTime === null) {
    window.requestAnimationFrame(frame);
  } else {
    window.__shotReady = true;
  }
}

window.addEventListener('error', (e) => {
  document.title = `ERR: ${e.message}`;
});

window.requestAnimationFrame(frame);
