// Emberkeeper — everything drawn: night garden, lantern, keeper, moths,
// sparks, particles, and the HUD (score top-centre, flame lives top-right,
// wave top-left). One drawWorld(ctx, world, input) per frame.

import {
  FIELD_W,
  FIELD_H,
  LANTERN_X,
  LANTERN_Y,
  LANTERN_RADIUS,
  KEEPER_RADIUS,
  SPARK_RADIUS,
  PALETTE,
  MAX_LIVES,
} from './config.js';
import { enemyRadius } from './enemies.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFlameIcon(ctx, x, y, size, lit, dim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.globalAlpha = dim ? 0.25 : 1;
  const grad = ctx.createLinearGradient(0, -12, 0, 10);
  if (lit) {
    grad.addColorStop(0, '#ffd23e');
    grad.addColorStop(0.6, '#ff9a2e');
    grad.addColorStop(1, '#ff5d2e');
  } else {
    grad.addColorStop(0, '#5a5470');
    grad.addColorStop(1, '#2c2844');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.bezierCurveTo(7, -4, 10, 2, 8, 7);
  ctx.bezierCurveTo(6, 11, -6, 11, -8, 7);
  ctx.bezierCurveTo(-10, 2, -7, -4, 0, -12);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD_H);
  grad.addColorStop(0, PALETTE.nightTop);
  grad.addColorStop(1, PALETTE.nightBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);

  // Stars, placed by a fixed hash so they never flicker between frames.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173.31) % FIELD_W);
    const sy = ((i * 97.13) % (FIELD_H * 0.55));
    const tw = 0.25 + 0.25 * Math.sin(world.time * 1.3 + i);
    ctx.globalAlpha = Math.max(0.1, tw);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Garden floor: a soft ellipse of darker ground around the lantern.
  ctx.fillStyle = PALETTE.ground;
  ctx.beginPath();
  ctx.ellipse(LANTERN_X, LANTERN_Y + 170, 520, 130, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tufts of night grass along the bottom edge.
  ctx.strokeStyle = 'rgba(90, 130, 90, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const gx = ((i * 211.7) % FIELD_W);
    const gy = FIELD_H - 8;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 5, gy - 14);
    ctx.moveTo(gx + 4, gy);
    ctx.lineTo(gx + 8, gy - 11);
    ctx.stroke();
  }
}

function drawLantern(ctx, world) {
  const alive = world.lives > 0;
  const flicker = 1 + Math.sin(world.time * 7) * 0.05 + Math.sin(world.time * 13.7) * 0.03;
  const glowR = (alive ? 260 : 90) * flicker;

  const glow = ctx.createRadialGradient(LANTERN_X, LANTERN_Y, 10, LANTERN_X, LANTERN_Y, glowR);
  if (alive) {
    glow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 140, 40, 0.18)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  } else {
    glow.addColorStop(0, 'rgba(120, 110, 160, 0.25)');
    glow.addColorStop(1, 'rgba(120, 110, 160, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(LANTERN_X, LANTERN_Y, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Lantern body: post, cage and warm glass.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(LANTERN_X - 5, LANTERN_Y + 18, 10, 46);
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.moveTo(LANTERN_X - 34, LANTERN_Y - 34);
  ctx.lineTo(LANTERN_X + 34, LANTERN_Y - 34);
  ctx.lineTo(LANTERN_X + 24, LANTERN_Y - 46);
  ctx.lineTo(LANTERN_X - 24, LANTERN_Y - 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241a10';
  ctx.fillRect(LANTERN_X - 34, LANTERN_Y + 26, 68, 8);
  ctx.fillStyle = alive ? '#ffb84d' : '#3d3654';
  ctx.beginPath();
  ctx.arc(LANTERN_X, LANTERN_Y - 4, 24, 0, Math.PI * 2);
  ctx.fill();
  if (alive) {
    ctx.fillStyle = '#fff0a0';
    ctx.beginPath();
    ctx.arc(LANTERN_X, LANTERN_Y - 4, 12 * flicker, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cage bars.
  ctx.strokeStyle = '#1c130a';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(LANTERN_X + i * 16, LANTERN_Y - 28);
    ctx.lineTo(LANTERN_X + i * 16, LANTERN_Y + 22);
    ctx.stroke();
  }
}

function drawKeeper(ctx, world, input) {
  const k = world.keeper;
  // Aim line, faint, so the player reads the shot direction.
  ctx.strokeStyle = 'rgba(255, 243, 176, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.moveTo(k.x, k.y);
  ctx.lineTo(k.x + Math.cos(k.angle) * 64, k.y + Math.sin(k.angle) * 64);
  ctx.stroke();
  ctx.setLineDash([]);

  // Body: a hooded keeper in teal, drawn as circles and a cloak wedge.
  ctx.fillStyle = PALETTE.keeperDark;
  ctx.beginPath();
  ctx.moveTo(k.x, k.y);
  ctx.arc(k.x, k.y, KEEPER_RADIUS + 4, k.angle + 2.4, k.angle - 2.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.keeper;
  ctx.beginPath();
  ctx.arc(k.x, k.y, KEEPER_RADIUS - 3, 0, Math.PI * 2);
  ctx.fill();
  // Hood point and eyes toward the aim.
  ctx.fillStyle = PALETTE.keeperDark;
  ctx.beginPath();
  ctx.arc(k.x + Math.cos(k.angle) * 10, k.y + Math.sin(k.angle) * 10, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d1026';
  ctx.beginPath();
  ctx.arc(k.x + Math.cos(k.angle) * 12 + Math.cos(k.angle + 1.2) * 3, k.y + Math.sin(k.angle) * 12 + Math.sin(k.angle + 1.2) * 3, 1.8, 0, Math.PI * 2);
  ctx.arc(k.x + Math.cos(k.angle) * 12 + Math.cos(k.angle - 1.2) * 3, k.y + Math.sin(k.angle) * 12 + Math.sin(k.angle - 1.2) * 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Lantern staff tip: a small ember that lights the aim.
  ctx.fillStyle = PALETTE.emberHot;
  ctx.beginPath();
  ctx.arc(k.x + Math.cos(k.angle) * (KEEPER_RADIUS + 8), k.y + Math.sin(k.angle) * (KEEPER_RADIUS + 8), 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemy(ctx, enemy, time) {
  const r = enemyRadius(enemy);
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  const flash = enemy.flash > 0;
  const body = flash ? '#ffffff' : enemy.color;

  if (enemy.kind === 'beetle') {
    // Armoured shell: a dark dome with a bright rim.
    ctx.fillStyle = flash ? '#ffffff' : PALETTE.beetleShell;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, -3, r - 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,62,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();
  } else {
    // Moth body: two flapping wings and a fuzzy thorax.
    const flap = Math.sin(time * 14 + enemy.wobble) * 0.45;
    const aim = Math.atan2(LANTERN_Y - enemy.y, LANTERN_X - enemy.x);
    ctx.rotate(aim);
    ctx.fillStyle = body;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.5 + flap));
      ctx.beginPath();
      ctx.ellipse(side * 0 + (side * r * 0.7), 0, r * 0.95, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = flash ? '#ffffff' : '#2c2140';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.45, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Glowing eyes face the lantern.
    ctx.fillStyle = PALETTE.mothEye;
    ctx.beginPath();
    ctx.arc(r * 0.28, -r * 0.18, 2.4, 0, Math.PI * 2);
    ctx.arc(r * 0.28, r * 0.18, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (enemy.kind === 'sunmoth') {
    // Golden halo so the rare moth pulls the eye at once.
    ctx.restore();
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 16);
    halo.addColorStop(0, 'rgba(255, 240, 160, 0.7)');
    halo.addColorStop(1, 'rgba(255, 210, 62, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r + 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0a0';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('50', 0, -r - 12);
    ctx.restore();
    return;
  }
  ctx.restore();

  // Crack marks on a beetle that has taken one hit.
  if (enemy.kind === 'beetle' && enemy.hits === 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(enemy.x - 8, enemy.y - 8);
    ctx.lineTo(enemy.x + 2, enemy.y + 2);
    ctx.lineTo(enemy.x + 9, enemy.y - 5);
    ctx.stroke();
  }
}

function drawSparks(ctx, world) {
  for (const s of world.sparks) {
    ctx.fillStyle = PALETTE.spark;
    ctx.beginPath();
    ctx.arc(s.x, s.y, SPARK_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 154, 46, 0.6)';
    ctx.beginPath();
    ctx.arc(s.x - s.vx * 0.008, s.y - s.vy * 0.008, SPARK_RADIUS * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = f.big ? 'bold 26px system-ui, sans-serif' : 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Top bar panel.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 0, 0, FIELD_W, 86, 0);
  ctx.fill();

  // Wave, top-left, big.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, 24, 48);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${world.enemies.length + world.spawnQueue.length} MOTHS LEFT`, 24, 72);

  // Score, top-centre, huge.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(String(world.score), FIELD_W / 2, 52);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', FIELD_W / 2, 74);

  // Combo multiplier beside the score when a chain is running.
  if (world.combo > 1 && world.comboTimer > 0) {
    const pulse = 1 + Math.sin(world.time * 10) * 0.08;
    ctx.save();
    ctx.translate(FIELD_W / 2 + 150, 40);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`x${world.combo}`, 0, 0);
    ctx.restore();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('COMBO', FIELD_W / 2 + 150, 64);
  }

  // Lives: flame icons, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('FLAMES', FIELD_W - 24, 24);
  for (let i = 0; i < MAX_LIVES; i++) {
    const x = FIELD_W - 40 - i * 44;
    drawFlameIcon(ctx, x, 56, 30, i < world.lives, false);
  }

  // Best score, small, under the flames.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`BEST ${world.best}`, FIELD_W - 24, 78);

  // Wave banner across the middle during banner / breather.
  if (world.waveState !== 'fighting' && world.mode === 'playing') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(13, 16, 38, 0.55)';
    ctx.fillRect(0, FIELD_H / 2 - 120, FIELD_W, 110);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText(world.bannerText, FIELD_W / 2, FIELD_H / 2 - 52);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(world.waveState === 'breather' ? 'The garden breathes…' : 'Protect the flame!', FIELD_W / 2, FIELD_H / 2 - 22);
  }

  // Floating notice, e.g. FLAME LOST with its reason (not on game over).
  if (world.noticeTimer > 0 && world.mode === 'playing') {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, world.noticeTimer);
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(world.notice, FIELD_W / 2, 150);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10, 12, 34, 0.55)';
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('EMBERKEEPER', FIELD_W / 2, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Keep the flame alive.', FIELD_W / 2, 252);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Move with WASD — aim with mouse — shoot the moths — protect the flame.', FIELD_W / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', FIELD_W / 2, 560);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`BEST ${world.best}    ·    P pause    ·    M mute    ·    R restart`, FIELD_W / 2, 600);
  ctx.fillText('Golden sun-moths are worth 50 — chase them if you dare.', FIELD_W / 2, 632);
}

function drawGameOver(ctx, world) {
  const s = world.overStats || { score: world.score, best: world.best, wave: world.wave, kills: world.kills, accuracy: 0, maxCombo: 1 };
  ctx.fillStyle = 'rgba(10, 8, 26, 0.72)';
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD_W / 2, 180);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('THE LAST FLAME HAS GONE OUT', FIELD_W / 2, 216);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD_W / 2, 292);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(String(s.score), FIELD_W / 2, 386);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`BEST  ${s.best}`, FIELD_W / 2, 436);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    `WAVE REACHED ${s.wave}    ·    MOTHS DEFEATED ${s.kills}    ·    ACCURACY ${s.accuracy}%    ·    BEST COMBO x${s.maxCombo}`,
    FIELD_W / 2,
    482,
  );
  const blink = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD_W / 2, 560);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 12, 34, 0.6)';
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD_W / 2, FIELD_H / 2);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P to keep guarding the flame', FIELD_W / 2, FIELD_H / 2 + 44);
}

export function drawWorld(ctx, world, input) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  drawLantern(ctx, world);
  for (const e of world.enemies) drawEnemy(ctx, e, world.time);
  drawSparks(ctx, world);
  drawParticles(ctx, world);
  if (world.mode !== 'over') drawKeeper(ctx, world, input);
  drawFloaters(ctx, world);
  ctx.restore();

  // Red flash on flame loss, over the world but under the HUD.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 60, ${world.flash * 0.28})`;
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  }

  drawHud(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'over') drawGameOver(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx);
}
