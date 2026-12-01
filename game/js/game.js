/* Game state machine and update loop: title → playing → wave-clear →
   playing … → game over. Owns scoring, combos, grazes, the repulsor
   pulse, collisions, lives and the autopilot used by screenshot scenes. */

import { createRng, clamp } from './rng.js';
import { createPlayer, spawnBurst, spawnFloater, bounceInArena, clampToArena } from './entities.js';
import { waveSpec, spawnWave, waveClearBonus } from './waves.js';
import { buildStarfield } from './render.js';

const HUD_TOP = 64;
const PULSE_COOLDOWN = 2.5;
const PULSE_RADIUS = 170;
const COMBO_WINDOW = 3.0;
const MAX_MULTIPLIER = 8;

/** Create a fresh game bound to a canvas of the given size. */
export function createGame(width, height, sound) {
  const game = {
    width,
    height,
    state: 'title',
    score: 0,
    lives: 3,
    wave: 1,
    multiplier: 1,
    comboTimer: 0,
    chain: 0,
    coresCollected: 0,
    cores: [],
    mines: [],
    particles: [],
    floaters: [],
    player: createPlayer(width, height),
    rng: createRng((Date.now() % 2147483647) || 1),
    stars: [],
    now: 0,
    time: 0,
    shake: 0,
    waveClearAt: 0,
    lastWaveBonus: 0,
    bestScore: 0,
    bestWave: 0,
    autopilot: false,
    sound,
  };
  game.stars = buildStarfield(createRng(1337), width, height, 140);
  return game;
}

/** Resize the arena (window resize); keep entities inside. */
export function resizeGame(game, width, height) {
  game.width = width;
  game.height = height;
  game.stars = buildStarfield(createRng(1337), width, height, 140);
  const p = clampToArena(game.player.x, game.player.y, 20, width, height, HUD_TOP);
  game.player.x = p.x;
  game.player.y = p.y;
}

/** Start a new run from the title screen. */
export function startRun(game) {
  game.score = 0;
  game.lives = 3;
  game.wave = 1;
  game.multiplier = 1;
  game.comboTimer = 0;
  game.chain = 0;
  game.coresCollected = 0;
  game.cores = [];
  game.mines = [];
  game.particles = [];
  game.floaters = [];
  game.player = createPlayer(game.width, game.height);
  game.rng = createRng((Date.now() % 2147483647) || 1);
  beginWave(game);
  game.state = 'playing';
}

/** Spawn the current wave's entities. */
export function beginWave(game) {
  const spec = waveSpec(game.wave);
  const laidOut = spawnWave(game.rng, spec, game.width, game.height, game.player);
  game.cores = laidOut.cores;
  game.mines = laidOut.mines;
}

/** Fraction of the pulse cooldown that has recharged (0–1). */
export function pulseFraction(game) {
  if (game.player.pulseReadyAt <= game.now) return 1;
  const remaining = game.player.pulseReadyAt - game.now;
  return clamp(1 - remaining / PULSE_COOLDOWN, 0, 1);
}
export function gamePulseFraction(game) {
  return pulseFraction(game);
}

/** Fire the repulsor pulse: shove nearby mines away from the drone. */
export function firePulse(game) {
  const player = game.player;
  if (player.pulseReadyAt > game.now) return;
  player.pulseReadyAt = game.now + PULSE_COOLDOWN;
  player.pulseRadius = 12;
  game.sound.playPulse();
  for (const mine of game.mines) {
    const dx = mine.x - player.x;
    const dy = mine.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < PULSE_RADIUS && dist > 1) {
      const push = 420 * (1 - dist / PULSE_RADIUS) + 120;
      mine.vx += (dx / dist) * push;
      mine.vy += (dy / dist) * push;
      mine.grazed = false;
    }
  }
  spawnBurst(game.particles, player.x, player.y, '#39d5ff', 18, 220, 0.5);
}

/** Collect a core: score it at the current multiplier and grow the chain. */
export function collectCore(game, core) {
  game.chain += 1;
  game.multiplier = Math.min(game.chain, MAX_MULTIPLIER);
  game.comboTimer = COMBO_WINDOW;
  const points = core.value * game.multiplier;
  game.score += points;
  game.coresCollected += 1;
  spawnFloater(game.floaters, core.x, core.y - 14, `+${points}`, core.kind === 'hot' ? '#ff5d8f' : '#ffb703');
  spawnBurst(game.particles, core.x, core.y, core.kind === 'hot' ? '#ff5d8f' : '#ffb703', 14, 180, 0.5);
  if (core.kind === 'hot') game.sound.playHotPickup();
  else game.sound.playPickup(game.multiplier);
}

/** The drone hits a mine: lose a life, clear nearby mines, maybe end. */
export function hitMine(game, mine) {
  const player = game.player;
  game.lives -= 1;
  game.chain = 0;
  game.multiplier = 1;
  game.comboTimer = 0;
  game.shake = 14;
  game.sound.playExplosion();
  spawnBurst(game.particles, player.x, player.y, '#ff6b35', 40, 320, 0.9);
  spawnBurst(game.particles, player.x, player.y, '#39d5ff', 20, 200, 0.7);
  game.mines = game.mines.filter((m) => {
    const cleared = Math.hypot(m.x - player.x, m.y - player.y) < 170;
    if (cleared) spawnBurst(game.particles, m.x, m.y, '#ff3b30', 10, 160, 0.5);
    return !cleared;
  });
  player.invulnerableUntil = game.now + 2;
  player.vx = 0;
  player.vy = 0;
  if (game.lives <= 0) {
    endRun(game);
  }
}

/** End the run: record the best and show the game-over screen. */
export function endRun(game) {
  game.state = 'over';
  if (game.score > game.bestScore) game.bestScore = game.score;
  if (game.wave > game.bestWave) game.bestWave = game.wave;
  game.sound.playGameOver();
}

/** Advance the simulation by dt seconds, given the current input. */
export function updateGame(game, input, dt) {
  game.now += dt;
  game.time += dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);
  if (game.player.pulseRadius > 0) {
    game.player.pulseRadius += dt * 420;
    if (game.player.pulseRadius > PULSE_RADIUS) game.player.pulseRadius = 0;
  }
  updateParticles(game, dt);
  updateFloaters(game, dt);

  if (game.state === 'title') {
    driftTitleScene(game, dt);
    return;
  }
  if (game.state === 'paused' || game.state === 'over') return;
  if (game.state === 'waveclear') {
    if (game.now >= game.waveClearAt) {
      game.wave += 1;
      beginWave(game);
      game.state = 'playing';
    }
    return;
  }

  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) {
      game.chain = 0;
      game.multiplier = 1;
    }
  }

  steerPlayer(game, input, dt);
  movePlayer(game, dt);
  moveMines(game, dt);
  checkCorePickups(game);
  checkMineHits(game);
  checkGrazes(game);
  checkWaveClear(game);
}

/** Title backdrop: mines and cores drift lazily behind the logo. */
export function driftTitleScene(game, dt) {
  if (game.mines.length === 0) {
    const spec = waveSpec(1);
    const laidOut = spawnWave(game.rng, spec, game.width, game.height, game.player);
    game.mines = laidOut.mines;
    game.cores = laidOut.cores.slice(0, 5);
  }
  for (const mine of game.mines) {
    mine.x += mine.vx * dt * 0.5;
    mine.y += mine.vy * dt * 0.5;
    mine.rotation += mine.spin * dt;
    bounceInArena(mine, game.width, game.height, HUD_TOP);
  }
}

/** Autopilot steering for screenshot scenes: chase the nearest core. */
function autopilotSteer(game) {
  let nearest = null;
  let nearestDist = Infinity;
  for (const core of game.cores) {
    const d = Math.hypot(core.x - game.player.x, core.y - game.player.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = core;
    }
  }
  if (!nearest) return { x: 0, y: 0 };
  const dx = nearest.x - game.player.x;
  const dy = nearest.y - game.player.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

/** Apply keyboard / mouse / autopilot steering to the drone. */
export function steerPlayer(game, input, dt) {
  const player = game.player;
  let dir = null;
  if (game.autopilot) {
    dir = autopilotSteer(game);
    let danger = null;
    for (const mine of game.mines) {
      if (Math.hypot(mine.x - player.x, mine.y - player.y) < 90) danger = mine;
    }
    if (danger) {
      const dx = player.x - danger.x;
      const dy = player.y - danger.y;
      const len = Math.hypot(dx, dy) || 1;
      dir = { x: dx / len, y: dy / len };
      if (player.pulseReadyAt <= game.now) firePulse(game);
    }
  } else if (input) {
    dir = input.keyVector();
    if (!dir && input.state.mouseActive) {
      const dx = input.state.mouseX - player.x;
      const dy = input.state.mouseY - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 24) dir = { x: dx / dist, y: dy / dist };
    }
    if (input.state.pulsePressed) firePulse(game);
  }
  const accel = 1400;
  if (dir) {
    player.vx += dir.x * accel * dt;
    player.vy += dir.y * accel * dt;
    player.thrust = 1;
    player.angle = Math.atan2(dir.y, dir.x);
  } else {
    player.thrust = 0;
  }
  const drag = Math.pow(0.12, dt);
  player.vx *= drag;
  player.vy *= drag;
  const speed = Math.hypot(player.vx, player.vy);
  const maxSpeed = 380;
  if (speed > maxSpeed) {
    player.vx = (player.vx / speed) * maxSpeed;
    player.vy = (player.vy / speed) * maxSpeed;
  }
}

/** Integrate the drone's position and keep it in the arena. */
export function movePlayer(game, dt) {
  const player = game.player;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const p = clampToArena(player.x, player.y, player.radius + 4, game.width, game.height, HUD_TOP);
  if (p.x !== player.x) player.vx = 0;
  if (p.y !== player.y) player.vy = 0;
  player.x = p.x;
  player.y = p.y;
}

/** Move mines; chasers curve toward the drone, spinners orbit. */
export function moveMines(game, dt) {
  const player = game.player;
  for (const mine of game.mines) {
    if (mine.kind === 'chaser') {
      const dx = player.x - mine.x;
      const dy = player.y - mine.y;
      const dist = Math.hypot(dx, dy) || 1;
      const steer = 90 * dt;
      mine.vx += (dx / dist) * steer;
      mine.vy += (dy / dist) * steer;
      const speed = Math.hypot(mine.vx, mine.vy);
      const cap = 40 + game.wave * 7;
      if (speed > cap) {
        mine.vx = (mine.vx / speed) * cap;
        mine.vy = (mine.vy / speed) * cap;
      }
    }
    if (mine.kind === 'spinner') {
      const orbit = 1.1 * dt;
      const cx = mine.x - game.width / 2;
      const cy = mine.y - game.height / 2;
      const rotatedX = cx * Math.cos(orbit) - cy * Math.sin(orbit);
      const rotatedY = cx * Math.sin(orbit) + cy * Math.cos(orbit);
      mine.x = game.width / 2 + rotatedX;
      mine.y = game.height / 2 + rotatedY;
    }
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    mine.rotation += mine.spin * dt;
    bounceInArena(mine, game.width, game.height, HUD_TOP);
  }
}

/** Collect any core the drone touches. */
export function checkCorePickups(game) {
  const player = game.player;
  game.cores = game.cores.filter((core) => {
    const hit = Math.hypot(core.x - player.x, core.y - player.y) < core.radius + player.radius;
    if (hit) collectCore(game, core);
    return !hit;
  });
}

/** Lose a life on any mine contact outside invulnerability. */
export function checkMineHits(game) {
  const player = game.player;
  if (player.invulnerableUntil > game.now) return;
  for (const mine of game.mines) {
    const dist = Math.hypot(mine.x - player.x, mine.y - player.y);
    if (dist < mine.radius + player.radius - 3) {
      hitMine(game, mine);
      return;
    }
  }
}

/** Near-miss bonus: skim a mine without touching it. */
export function checkGrazes(game) {
  const player = game.player;
  for (const mine of game.mines) {
    const dist = Math.hypot(mine.x - player.x, mine.y - player.y);
    if (dist < mine.radius + player.radius + 26 && dist >= mine.radius + player.radius - 3) {
      if (!mine.grazed && mine.grazeCooldown <= game.now) {
        mine.grazed = true;
        mine.grazeCooldown = game.now + 1.2;
        game.score += 25;
        spawnFloater(game.floaters, player.x, player.y - 24, 'GRAZE +25', '#c77dff');
        game.sound.playGraze();
      }
    } else if (dist > mine.radius + player.radius + 60) {
      mine.grazed = false;
    }
  }
}

/** When the last core is taken, pay the bonus and queue the next wave. */
export function checkWaveClear(game) {
  if (game.cores.length === 0 && game.state === 'playing') {
    game.lastWaveBonus = waveClearBonus(game.wave);
    game.score += game.lastWaveBonus;
    game.sound.playWaveClear();
    game.state = 'waveclear';
    game.waveClearAt = game.now + 2.2;
  }
}

function updateParticles(game, dt) {
  game.particles = game.particles.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    return p.life > 0;
  });
}

function updateFloaters(game, dt) {
  game.floaters = game.floaters.filter((f) => {
    f.life -= dt;
    f.y -= 34 * dt;
    return f.life > 0;
  });
}

/** Run the simulation forward N fixed steps (screenshot scenes). */
export function simulateSteps(game, input, steps) {
  for (let i = 0; i < steps; i++) updateGame(game, input, 1 / 60);
}
