/* Seeded random numbers (mulberry32) plus small range helpers.
   Gameplay uses one shared instance so a fixed seed replays the same
   layout — the screenshot scenes rely on that. */

/** Create a deterministic random generator from an integer seed. */
export function createRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random float in [min, max). */
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** A random integer in [min, max]. */
export function randomInt(rng, min, max) {
  return Math.floor(randomRange(rng, min, max + 1));
}

/** Pick one element of an array at random. */
export function randomPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** Clamp a value into [min, max]. */
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
