// Emberkeeper — the world: keeper, lantern, enemies, sparks, particles,
// waves, score and combo. Pure state plus one fixed-step update; drawing
// lives in render.js, enemy behaviour in enemies.js.

import {
  FIELD_W,
  FIELD_H,
  LANTERN_X,
  LANTERN_Y,
  LANTERN_RADIUS,
  KEEPER_SPEED,
  KEEPER_RADIUS,
  KEEPER_ORBIT,
  SPARK_SPEED,
  SPARK_RADIUS,
  SPARK_LIFETIME,
  FIRE_INTERVAL,
  MAX_LIVES,
  COMBO_WINDOW,
  COMBO_MAX,
  WAVE_CLEAR_BONUS,
  BETWEEN_WAVES,
  SUNMOTH_POINTS,
} from './config.js';
import { makeRng, pickFrom, edgePoint } from './random.js';
import { spawnWave, stepEnemy, enemyRadius } from './enemies.js';

export function loadBest() {
  try {
    return Number(localStorage.getItem('emberkeeper-best') || 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(value) {
  try {
    localStorage.setItem('emberkeeper-best', String(value));
  } catch {
    // Storage may be unavailable; the game plays on regardless.
  }
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  return {
    rng,
    mode: 'title', // title | playing | paused | over
    time: 0,
    wave: 1,
    waveState: 'banner', // banner | fighting | breather
    waveTimer: 2.0,
    spawnQueue: [],
    spawnTimer: 0,
    sunmothSpawned: false,
    keeper: { x: LANTERN_X, y: LANTERN_Y + KEEPER_ORBIT, angle: -Math.PI / 2, fireTimer: 0 },
    lives: MAX_LIVES,
    score: 0,
    best: loadBest(),
    combo: 1,
    comboTimer: 0,
    comboBest: 1,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    enemies: [],
    sparks: [],
    particles: [],
    floaters: [], // floating score text
    shake: 0,
    flash: 0, // red flash on flame loss, 0..1
    bannerText: 'WAVE 1',
    notice: '', // short floating message, e.g. FLAME LOST
    noticeTimer: 0,
    overStats: null,
  };
}

export function startRun(world) {
  const fresh = createWorld((Math.random() * 0xffffffff) >>> 0);
  fresh.best = world.best;
  Object.assign(world, fresh);
  world.mode = 'playing';
  world.waveState = 'banner';
  world.waveTimer = 2.0;
  world.bannerText = 'WAVE 1';
  beginWave(world, 1);
}

function beginWave(world, wave) {
  world.wave = wave;
  world.waveState = 'fighting';
  world.spawnQueue = spawnWave(world.rng, wave);
  world.spawnTimer = 0.4;
  world.sunmothSpawned = false;
  world.bannerText = `WAVE ${wave}`;
  world.waveTimer = 2.0;
}

function addFloater(world, x, y, text, color, big) {
  world.floaters.push({ x, y, text, color, life: 1.0, big: !!big });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const v = speed * (0.4 + world.rng() * 0.8);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + world.rng() * 0.4,
      maxLife: 0.9,
      size: 2 + world.rng() * 3,
      color,
    });
  }
}

export function fireSpark(world, aimX, aimY) {
  const k = world.keeper;
  const dx = aimX - k.x;
  const dy = aimY - k.y;
  const len = Math.hypot(dx, dy) || 1;
  world.sparks.push({
    x: k.x + (dx / len) * (KEEPER_RADIUS + 6),
    y: k.y + (dy / len) * (KEEPER_RADIUS + 6),
    vx: (dx / len) * SPARK_SPEED,
    vy: (dy / len) * SPARK_SPEED,
    life: SPARK_LIFETIME,
  });
  world.shotsFired += 1;
  k.fireTimer = FIRE_INTERVAL;
}

function killEnemy(world, enemy, index) {
  world.enemies.splice(index, 1);
  world.kills += 1;
  world.shotsHit += 1;
  const mult = world.combo;
  const gained = enemy.points * mult;
  world.score += gained;
  addFloater(world, enemy.x, enemy.y - 10, `+${gained}`, '#ffd23e', mult >= 3);
  burst(world, enemy.x, enemy.y, enemy.color, enemy.kind === 'sunmoth' ? 22 : 12, 170);
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      world.enemies.push({
        kind: 'mote',
        points: 5,
        hits: 1,
        x: enemy.x + (i === 0 ? -14 : 14),
        y: enemy.y,
        vx: 0,
        vy: 0,
        wobble: world.rng() * Math.PI * 2,
        wobbleSpeed: 5,
        speed: 120,
        radius: 9,
        color: '#e07bd8',
        flash: 0,
      });
    }
  }
  if (enemy.kind === 'sunmoth') {
    addFloater(world, enemy.x, enemy.y - 34, 'SUN-MOTH +50!', '#fff0a0', true);
  }
  // Chain the combo: a kill inside the window raises the multiplier.
  if (world.comboTimer > 0) {
    world.combo = Math.min(COMBO_MAX, world.combo + 1);
  } else {
    world.combo = 1;
  }
  world.comboTimer = COMBO_WINDOW;
  world.comboBest = Math.max(world.comboBest, world.combo);
}

function loseFlame(world, enemy) {
  world.lives -= 1;
  world.flash = 1;
  world.shake = 14;
  world.notice = 'FLAME LOST — a moth reached the lantern!';
  world.noticeTimer = 2.2;
  world.combo = 1;
  world.comboTimer = 0;
  burst(world, LANTERN_X, LANTERN_Y, '#ff4d5e', 26, 260);
  burst(world, enemy.x, enemy.y, '#ff9a2e', 14, 180);
  if (world.lives <= 0) {
    endRun(world);
  }
}

function endRun(world) {
  world.mode = 'over';
  world.best = Math.max(world.best, world.score);
  saveBest(world.best);
  world.overStats = {
    score: world.score,
    best: world.best,
    wave: world.wave,
    kills: world.kills,
    accuracy: world.shotsFired > 0 ? Math.round((world.shotsHit / world.shotsFired) * 100) : 0,
    maxCombo: world.comboBest,
  };
}

function updatePlaying(world, dt, input) {
  const k = world.keeper;
  // Aim first so the keeper faces the mouse in the same frame.
  const aimDx = input.aimX - k.x;
  const aimDy = input.aimY - k.y;
  k.angle = Math.atan2(aimDy, aimDx);
  // Move, clamped to the field.
  k.x = Math.min(FIELD_W - KEEPER_RADIUS, Math.max(KEEPER_RADIUS, k.x + input.moveX * KEEPER_SPEED * dt));
  k.y = Math.min(FIELD_H - KEEPER_RADIUS, Math.max(KEEPER_RADIUS, k.y + input.moveY * KEEPER_SPEED * dt));
  k.fireTimer -= dt;
  if (input.firing && k.fireTimer <= 0) fireSpark(world, input.aimX, input.aimY);

  // Banner countdown, then the wave's spawn queue drains.
  if (world.waveState === 'banner') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) world.waveState = 'fighting';
  }
  if (world.waveState === 'fighting') {
    world.spawnTimer -= dt;
    if (world.spawnQueue.length > 0 && world.spawnTimer <= 0) {
      const next = world.spawnQueue.shift();
      world.enemies.push(next);
      world.spawnTimer = next.gap;
    }
    // One golden sun-moth per wave from wave 2, slipped in mid-wave.
    if (!world.sunmothSpawned && world.wave >= 2 && world.spawnQueue.length < 3) {
      world.sunmothSpawned = true;
      const p = edgePoint(world.rng, FIELD_W, FIELD_H, 30);
      world.enemies.push({
        kind: 'sunmoth',
        points: SUNMOTH_POINTS,
        hits: 1,
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        wobble: 0,
        wobbleSpeed: 0,
        speed: 240,
        radius: 15,
        color: '#ffd23e',
        flash: 0,
        sunPath: { tx: FIELD_W - p.x, ty: FIELD_H - p.y, t: 0 },
      });
    }
    if (world.spawnQueue.length === 0 && world.enemies.length === 0) {
      const bonus = WAVE_CLEAR_BONUS * world.wave;
      world.score += bonus;
      addFloater(world, LANTERN_X, LANTERN_Y - 90, `WAVE CLEAR +${bonus}`, '#7fe7c4', true);
      world.waveState = 'breather';
      world.waveTimer = BETWEEN_WAVES;
      world.bannerText = `WAVE ${world.wave + 1}`;
    }
  } else if (world.waveState === 'breather') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) beginWave(world, world.wave + 1);
  }

  // Enemies crawl toward the lantern.
  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const e = world.enemies[i];
    stepEnemy(world, e, dt);
    if (e.gone) {
      world.enemies.splice(i, 1);
      continue;
    }
    const d = Math.hypot(e.x - LANTERN_X, e.y - LANTERN_Y);
    if (d < LANTERN_RADIUS + enemyRadius(e) - 4) {
      world.enemies.splice(i, 1);
      loseFlame(world, e);
      if (world.mode !== 'playing') return;
    }
  }

  // Sparks fly straight and die on the first moth they touch.
  for (let i = world.sparks.length - 1; i >= 0; i--) {
    const s = world.sparks[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    let dead = s.life <= 0 || s.x < -20 || s.x > FIELD_W + 20 || s.y < -20 || s.y > FIELD_H + 20;
    if (!dead) {
      for (let j = world.enemies.length - 1; j >= 0; j--) {
        const e = world.enemies[j];
        if (Math.hypot(s.x - e.x, s.y - e.y) < enemyRadius(e) + SPARK_RADIUS) {
          e.hits -= 1;
          e.flash = 0.12;
          dead = true;
          if (e.hits <= 0) killEnemy(world, e, j);
          break;
        }
      }
    }
    if (dead) world.sparks.splice(i, 1);
  }

  // Particles and floaters fade.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.y -= 34 * dt;
    f.life -= dt * 0.8;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }

  // Combo clock.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }
  if (world.noticeTimer > 0) world.noticeTimer -= dt;
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
}

export function updateWorld(world, dt, input) {
  world.time += dt;
  if (world.mode === 'playing') {
    updatePlaying(world, dt, input);
  } else if (world.mode === 'title' || world.mode === 'over') {
    // Ambient drift behind the menus: moths wander, particles fade.
    for (const e of world.enemies) stepEnemy(world, e, dt * 0.4);
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const p = world.particles[i];
      p.life -= dt;
      if (p.life <= 0) world.particles.splice(i, 1);
    }
    if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  }
}
