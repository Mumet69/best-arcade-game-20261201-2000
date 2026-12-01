/* Synthesized sound effects via WebAudio — no audio files, no network.
   The engine is created lazily on the first user gesture so browsers
   allow it; every effect is a short oscillator/noise burst. */

/** Build the sound engine. Call unlock() from a user gesture. */
export function createSoundEngine() {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    const length = Math.floor(ctx.sampleRate * 0.4);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  /** Resume the audio context after a user gesture. */
  function unlock() {
    const c = ensureContext();
    if (c && c.state === 'suspended') c.resume();
  }

  /** Flip the mute flag and report the new state. */
  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function tone(freqStart, freqEnd, duration, type, volume, delay = 0) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, volume, filterFreq) {
    if (muted) return;
    const c = ensureContext();
    if (!c || !noiseBuffer) return;
    const t0 = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
    src.stop(t0 + duration);
  }

  /** Rising blip; pitch climbs with the combo multiplier. */
  function playPickup(combo) {
    const base = 520 + Math.min(combo, 8) * 60;
    tone(base, base * 1.6, 0.12, 'sine', 0.22);
    tone(base * 2, base * 2.4, 0.08, 'triangle', 0.1, 0.02);
  }

  /** Hot-core chime: a brighter two-note hit. */
  function playHotPickup() {
    tone(880, 1320, 0.16, 'sine', 0.25);
    tone(1320, 1760, 0.2, 'triangle', 0.14, 0.07);
  }

  /** Short metallic tick for a near-miss graze. */
  function playGraze() {
    tone(1900, 1500, 0.05, 'square', 0.08);
  }

  /** Explosion: filtered noise plus a low thump. */
  function playExplosion() {
    noiseBurst(0.5, 0.4, 900);
    tone(160, 40, 0.45, 'sawtooth', 0.3);
  }

  /** Repulsor pulse: a sweeping whoosh. */
  function playPulse() {
    tone(240, 900, 0.22, 'sine', 0.18);
    noiseBurst(0.2, 0.12, 2400);
  }

  /** Wave-clear fanfare: four ascending notes. */
  function playWaveClear() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => tone(freq, freq, 0.16, 'triangle', 0.18, i * 0.09));
  }

  /** Game-over descent: three falling notes. */
  function playGameOver() {
    const notes = [392, 311, 233];
    notes.forEach((freq, i) => tone(freq, freq * 0.9, 0.3, 'sawtooth', 0.16, i * 0.16));
  }

  return { unlock, toggleMute, playPickup, playHotPickup, playGraze, playExplosion, playPulse, playWaveClear, playGameOver };
}
