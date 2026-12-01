/* Wave definitions: how each wave escalates — more mines, faster
   drifters, chaser mines from wave 3, spinner rings from wave 5 —
   plus the spawn routine that lays a wave out in the arena. */

import { createCore, createMine } from './entities.js';
import { randomRange } from './rng.js';

/** The shape of one wave: counts, speeds and special mine kinds. */
export function waveSpec(wave) {
  const cores = Math.min(6 + wave, 12);
  const hotCores = wave >= 2 ? 1 : 0;
  const drifters = Math.min(3 + wave * 2, 22);
  const chasers = wave >= 3 ? Math.min(wave - 2, 6) : 0;
  const spinners = wave >= 5 ? Math.min(wave - 4, 4) : 0;
  const mineSpeed = Math.min(55 + wave * 9, 150);
  const chaserSpeed = Math.min(34 + wave * 6, 95);
  return { wave, cores, hotCores, drifters, chasers, spinners, mineSpeed, chaserSpeed };
}

/** Lay out a wave's cores and mines, spread away from the player. */
export function spawnWave(rng, spec, arenaWidth, arenaHeight, player) {
  const cores = [];
  const mines = [];
  for (let i = 0; i < spec.cores; i++) cores.push(createCore(rng, arenaWidth, arenaHeight, false, player));
  for (let i = 0; i < spec.hotCores; i++) cores.push(createCore(rng, arenaWidth, arenaHeight, true, player));
  for (let i = 0; i < spec.drifters; i++) {
    mines.push(createMine(rng, arenaWidth, arenaHeight, 'drifter', randomRange(rng, spec.mineSpeed * 0.6, spec.mineSpeed), player));
  }
  for (let i = 0; i < spec.chasers; i++) {
    mines.push(createMine(rng, arenaWidth, arenaHeight, 'chaser', spec.chaserSpeed, player));
  }
  for (let i = 0; i < spec.spinners; i++) {
    const mine = createMine(rng, arenaWidth, arenaHeight, 'spinner', spec.mineSpeed * 0.8, player);
    mine.radius = 12;
    mines.push(mine);
  }
  return { cores, mines };
}

/** Points for clearing a wave, before the wave multiplier. */
export function waveClearBonus(wave) {
  return 250 * wave;
}
