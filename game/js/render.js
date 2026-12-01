/* All drawing: the starfield backdrop, the drone, cores and mines,
   the HUD (score top-centre, lives top-left, wave top-right) and the
   title / pause / wave-banner / game-over overlays. Pure canvas 2D. */

const FONT = '"Segoe UI", system-ui, sans-serif';

/** Build a reusable starfield for an arena of the given size. */
export function buildStarfield(rng, width, height, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 1.4,
    });
  }
  return stars;
}

/** Paint the backdrop: deep-space gradient, nebula blobs, twinkling stars. */
export function drawBackground(ctx, width, height, time, stars, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#0a0e26');
  gradient.addColorStop(0.55, '#0a0a20');
  gradient.addColorStop(1, '#12081f');
  ctx.fillStyle = gradient;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  ctx.globalAlpha = 0.16;
  drawNebula(ctx, width * 0.22, height * 0.3, 260, '#274b9f');
  drawNebula(ctx, width * 0.8, height * 0.72, 300, '#7a2d8f');
  drawNebula(ctx, width * 0.62, height * 0.18, 180, '#0f6f6a');
  ctx.globalAlpha = 1;

  for (const star of stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * star.speed + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(90, 140, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 70, width - 12, height - 76);
  ctx.restore();
}

function drawNebula(ctx, x, y, radius, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** The HUD bar: lives top-left, score top-centre, wave top-right. */
export function drawHud(ctx, width, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.72)';
  ctx.fillRect(0, 0, width, 62);
  ctx.fillStyle = 'rgba(120, 170, 255, 0.5)';
  ctx.fillRect(0, 62, width, 2);

  // Lives: little drone icons, top-left.
  ctx.fillStyle = '#ffd166';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVES', 16, 16);
  for (let i = 0; i < Math.max(game.lives, 0); i++) {
    drawMiniDrone(ctx, 30 + i * 30, 40, '#39d5ff');
  }
  for (let i = game.lives; i < 3; i++) {
    drawMiniDrone(ctx, 30 + i * 30, 40, 'rgba(120,130,160,0.35)');
  }

  // Score: big and centred at the top.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(String(game.score).padStart(6, '0'), width / 2, 26);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('S C O R E', width / 2, 50);
  if (game.multiplier > 1) {
    ctx.fillStyle = '#ffb703';
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText(`COMBO x${game.multiplier}`, width / 2, 78 - 16 + 34);
  }

  // Wave: top-right, with cores left in this wave.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(`WAVE ${game.wave}`, width - 16, 26);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText(`CORES LEFT ${game.cores.length}`, width - 16, 50);

  // Pulse cooldown meter, bottom-left.
  const pulseFrac = game.pulseFraction();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa3d9';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('PULSE', 16, ctx.canvas.height - 34);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(16, ctx.canvas.height - 26, 120, 8);
  ctx.fillStyle = pulseFrac >= 1 ? '#39d5ff' : '#2a6f8f';
  ctx.fillRect(16, ctx.canvas.height - 26, 120 * pulseFrac, 8);
  ctx.restore();
}

function drawMiniDrone(ctx, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Draw every entity: cores, mines, the player drone, particles, popups. */
export function drawEntities(ctx, game, time) {
  for (const core of game.cores) drawCore(ctx, core, time);
  for (const mine of game.mines) drawMine(ctx, mine, time);
  if (game.state === 'playing' || game.state === 'waveclear' || game.state === 'paused') {
    drawPlayer(ctx, game.player, game.now, time);
  }
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawCore(ctx, core, time) {
  const pulse = 1 + 0.18 * Math.sin(time * core.bobSpeed + core.phase);
  const r = core.radius * pulse;
  const color = core.kind === 'hot' ? '#ff5d8f' : '#ffb703';
  const glow = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, r * 3);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(core.x, core.y, r * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(core.x, core.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(core.x - r * 0.3, core.y - r * 0.3, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  if (core.kind === 'hot') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(core.x, core.y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawMine(ctx, mine, time) {
  const color = mine.kind === 'chaser' ? '#c77dff' : mine.kind === 'spinner' ? '#ff6b35' : '#ff3b30';
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.rotate(mine.rotation);
  const spikes = mine.kind === 'spinner' ? 10 : 8;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? mine.radius + 7 : mine.radius - 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a0505';
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (mine.kind === 'chaser') {
    ctx.strokeStyle = 'rgba(199,125,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mine.x, mine.y, mine.radius + 9 + 2 * Math.sin(time * 3), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player, now, time) {
  if (player.invulnerableUntil > now && Math.floor(time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  if (player.thrust > 0.1) {
    const flame = 14 + Math.random() * 10;
    const g = ctx.createLinearGradient(-12, 0, -12 - flame, 0);
    g.addColorStop(0, '#ffd166');
    g.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-12 - flame, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#39d5ff';
  ctx.strokeStyle = '#eafcff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -12);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0b1030';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (player.pulseRadius > 0) {
    ctx.strokeStyle = `rgba(57,213,255,${Math.max(0, 1 - player.pulseRadius / 170)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.pulseRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Title screen: logo, tagline, controls and best run. */
export function drawTitle(ctx, width, height, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.55)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#39d5ff';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('SALVAGE DRIFT', width / 2, height * 0.34);
  ctx.fillStyle = '#ffb703';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('HARVEST THE CORES · DODGE THE MINES · CHAIN THE COMBO', width / 2, height * 0.34 + 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = `400 19px ${FONT}`;
  ctx.fillText('WASD / arrows or mouse to fly — click or Space to fire a repulsor pulse', width / 2, height * 0.52);
  ctx.fillText('Collect every core to clear the wave. Graze a mine for +25. Three lives.', width / 2, height * 0.52 + 30);
  const blink = 0.55 + 0.45 * Math.sin(performance.now() / 280);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#39d5ff';
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', width / 2, height * 0.66);
  ctx.globalAlpha = 1;
  if (game.bestScore > 0) {
    ctx.fillStyle = '#8fa3d9';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(`BEST RUN  ${game.bestScore}  ·  WAVE ${game.bestWave}`, width / 2, height * 0.74);
  }
  ctx.restore();
}

/** Short banner shown when a wave is cleared. */
export function drawWaveBanner(ctx, width, height, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb703';
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(`WAVE ${game.wave} CLEAR!`, width / 2, height * 0.42);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(`BONUS +${game.lastWaveBonus}  ·  WAVE ${game.wave + 1} INCOMING`, width / 2, height * 0.42 + 38);
  ctx.restore();
}

/** Game-over screen: final score, wave reached, restart prompt. */
export function drawGameOver(ctx, width, height, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 2, 8, 0.72)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff3b30';
  ctx.font = `800 68px ${FONT}`;
  ctx.fillText('GAME OVER', width / 2, height * 0.32);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('FINAL SCORE', width / 2, height * 0.44);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 56px ${FONT}`;
  ctx.fillText(String(game.score), width / 2, height * 0.44 + 58);
  ctx.fillStyle = '#ffb703';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(`WAVE ${game.wave}  ·  ${game.coresCollected} CORES HARVESTED  ·  BEST ${game.bestScore}`, width / 2, height * 0.44 + 102);
  const blink = 0.55 + 0.45 * Math.sin(performance.now() / 280);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#39d5ff';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', width / 2, height * 0.72);
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Paused overlay. */
export function drawPaused(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.6)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText('PAUSED', width / 2, height * 0.45);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('PRESS P TO RESUME', width / 2, height * 0.45 + 36);
  ctx.restore();
}
