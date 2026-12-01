/* Entity factories and spawn helpers: the player drone, flux cores,
   mines, particles and floating score popups. All positions are in
   arena coordinates; nothing here knows about rendering. */

import { clamp, randomRange } from './rng.js';

/** The player's salvage drone, fresh at the arena centre. */
export function createPlayer(arenaWidth, arenaHeight) {
  return {
    x: arenaWidth / 2,
    y: arenaHeight / 2,
    vx: 0,
    vy: 0,
    radius: 15,
    angle: -Math.PI / 2,
    thrust: 0,
    invulnerableUntil: 0,
    pulseReadyAt: 0,
    pulseRadius: 0,
  };
}

/** A flux core to collect. Hot cores are worth triple and hug the mines. */
export function createCore(rng, arenaWidth, arenaHeight, hot, player) {
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 24; tries++) {
    x = randomRange(rng, 50, arenaWidth - 50);
    y = randomRange(rng, 90, arenaHeight - 50);
    if (Math.hypot(x - player.x, y - player.y) > 130) break;
  }
  return {
    kind: hot ? 'hot' : 'core',
    x,
    y,
    radius: hot ? 13 : 10,
    value: hot ? 300 : 100,
    phase: rng() * Math.PI * 2,
    bobSpeed: randomRange(rng, 1.2, 2.2),
  };
}

/** A mine. Drifters bounce; chasers slowly home in on the drone. */
export function createMine(rng, arenaWidth, arenaHeight, kind, speed, player) {
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 24; tries++) {
    x = randomRange(rng, 40, arenaWidth - 40);
    y = randomRange(rng, 90, arenaHeight - 40);
    if (Math.hypot(x - player.x, y - player.y) > 170) break;
  }
  const angle = rng() * Math.PI * 2;
  return {
    kind,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: kind === 'chaser' ? 15 : 13,
    rotation: rng() * Math.PI * 2,
    spin: randomRange(rng, -1.6, 1.6),
    grazed: false,
    grazeCooldown: 0,
  };
}

/** A burst of sparks from a pickup, explosion or pulse. */
export function spawnBurst(particles, x, y, color, count, speed, life = 0.6) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: life * (0.6 + Math.random() * 0.4),
      maxLife: life,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

/** A floating "+100" style popup that rises and fades. */
export function spawnFloater(floaters, x, y, text, color) {
  floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

/** Keep an entity inside the arena, bouncing off the walls. */
export function bounceInArena(entity, arenaWidth, arenaHeight, top) {
  if (entity.x < entity.radius) {
    entity.x = entity.radius;
    entity.vx = Math.abs(entity.vx);
  }
  if (entity.x > arenaWidth - entity.radius) {
    entity.x = arenaWidth - entity.radius;
    entity.vx = -Math.abs(entity.vx);
  }
  if (entity.y < top + entity.radius) {
    entity.y = top + entity.radius;
    entity.vy = Math.abs(entity.vy);
  }
  if (entity.y > arenaHeight - entity.radius) {
    entity.y = arenaHeight - entity.radius;
    entity.vy = -Math.abs(entity.vy);
  }
}

/** Clamp a point into the arena with a margin. */
export function clampToArena(x, y, margin, arenaWidth, arenaHeight, top) {
  return {
    x: clamp(x, margin, arenaWidth - margin),
    y: clamp(y, top + margin, arenaHeight - margin),
  };
}
