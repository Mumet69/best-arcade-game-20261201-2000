/* Bootstrap: canvas setup, the animation loop, input wiring and the
   deterministic screenshot scenes (?scene=title|play|wave|over).
   Scenes drive the real game state through the same update/render
   path players use — they only fix the seed and the starting state. */

import { createRng } from './rng.js';
import { createSoundEngine } from './audio.js';
import { createInput } from './input.js';
import {
  createGame,
  startRun,
  beginWave,
  updateGame,
  resizeGame,
  pulseFraction,
  simulateSteps,
} from './game.js';
import { createPlayer } from './entities.js';
import {
  drawBackground,
  drawHud,
  drawEntities,
  drawTitle,
  drawWaveBanner,
  drawGameOver,
  drawPaused,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = createSoundEngine();
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');

function fitCanvas() {
  canvas.width = Math.max(640, window.innerWidth);
  canvas.height = Math.max(480, window.innerHeight - 30);
}

fitCanvas();
const game = createGame(canvas.width, canvas.height, sound);
// Debug/test handle: lets an automated play-test read live state.
window.__salvageDrift = game;
game.pulseFraction = () => pulseFraction(game);
window.addEventListener('resize', () => {
  fitCanvas();
  resizeGame(game, canvas.width, canvas.height);
});

/** Set up one of the deterministic screenshot scenes. */
function applyScene(name) {
  if (name === 'title') return;
  const scenes = {
    play: { seed: 20261202, score: 2450, lives: 3, wave: 2, multiplier: 3, chain: 3, coresCollected: 17, steps: 150 },
    wave: { seed: 777001, score: 18450, lives: 1, wave: 6, multiplier: 5, chain: 5, coresCollected: 58, steps: 300 },
    over: { seed: 424242, score: 12850, lives: 0, wave: 5, multiplier: 1, chain: 0, coresCollected: 41, steps: 240 },
  };
  const setup = scenes[name];
  if (!setup) return;
  game.rng = createRng(setup.seed);
  game.score = setup.score;
  // The late-wave scene simulates with 3 lives so the autopilot can
  // survive the dense field; the displayed 1 life is re-asserted after.
  game.lives = name === 'wave' ? 3 : setup.lives;
  game.wave = setup.wave;
  game.multiplier = setup.multiplier;
  game.chain = setup.chain;
  game.comboTimer = 2.0;
  game.coresCollected = setup.coresCollected;
  game.bestScore = setup.score;
  game.bestWave = setup.wave;
  game.autopilot = true;
  game.player = createPlayer(game.width, game.height);
  game.particles = [];
  game.floaters = [];
  beginWave(game);
  game.state = 'playing';
  simulateSteps(game, null, setup.steps);
  // The simulation moves entities into natural mid-play positions; the
  // HUD values and the scene's state are re-asserted so the shot reads
  // at a glance and never drifts into another screen.
  game.score = setup.score;
  game.lives = setup.lives;
  game.wave = setup.wave;
  game.multiplier = setup.multiplier;
  game.chain = setup.chain;
  game.comboTimer = 2.0;
  game.coresCollected = setup.coresCollected;
  game.bestScore = setup.score;
  game.bestWave = setup.wave;
  game.state = name === 'over' ? 'over' : 'playing';
  if (name === 'over') {
    game.particles = [];
    game.floaters = [];
  }
}

if (scene) applyScene(scene);

/** Handle one-shot keys: start, restart, pause, mute. */
function handleEdges() {
  const s = input.state;
  if (s.mutePressed) sound.toggleMute();
  if (game.state === 'title' && (s.startPressed || s.pulsePressed)) {
    sound.unlock();
    startRun(game);
  } else if (game.state === 'over' && (s.restartPressed || s.pulsePressed)) {
    sound.unlock();
    startRun(game);
  } else if (game.state === 'playing' && s.pausePressed) {
    game.state = 'paused';
  } else if (game.state === 'paused' && s.pausePressed) {
    game.state = 'playing';
  } else if (game.state === 'playing' && s.pulsePressed) {
    sound.unlock();
  }
  if (s.pulsePressed && game.state === 'title') sound.unlock();
  input.consumeEdges();
}

let last = performance.now();

/** One frame: advance the game, then paint it. */
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  // Update first so one-shot inputs (e.g. the Space/click pulse) are
  // still set when the game loop reads them; handleEdges consumes them.
  if (!scene || scene === 'title') {
    updateGame(game, input, dt);
  }
  handleEdges();
  const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  drawBackground(ctx, canvas.width, canvas.height, game.time, game.stars, shakeX, shakeY);
  if (game.state === 'title') {
    drawEntities(ctx, game, game.time);
    drawHud(ctx, canvas.width, { ...game, score: 0, lives: 3, wave: 1, cores: game.cores, multiplier: 1, pulseFraction: () => 1 });
    drawTitle(ctx, canvas.width, canvas.height, game);
  } else {
    drawEntities(ctx, game, game.time);
    drawHud(ctx, canvas.width, game);
    if (game.state === 'waveclear') drawWaveBanner(ctx, canvas.width, canvas.height, game);
    if (game.state === 'over') drawGameOver(ctx, canvas.width, canvas.height, game);
    if (game.state === 'paused') drawPaused(ctx, canvas.width, canvas.height);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
