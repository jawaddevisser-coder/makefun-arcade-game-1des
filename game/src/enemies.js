// Emberkeeper — enemy kinds and their behaviour.
// Each enemy is a plain object the world owns; this file only decides
// what a wave contains and how each kind moves.

import { FIELD_W, FIELD_H, LANTERN_X, LANTERN_Y, ENEMY_KINDS, kindsForWave, waveSize, spawnGap } from './config.js';
import { pickFrom, edgePoint } from './random.js';

export function enemyRadius(enemy) {
  return enemy.radius;
}

// Build one enemy of a kind at a field-edge point.
export function makeEnemy(rng, kind) {
  const def = ENEMY_KINDS[kind];
  const p = edgePoint(rng, FIELD_W, FIELD_H, 26);
  return {
    kind,
    points: def.points,
    hits: def.hits,
    x: p.x,
    y: p.y,
    vx: 0,
    vy: 0,
    wobble: rng() * Math.PI * 2,
    wobbleSpeed: kind === 'wisp' ? 4.5 : 2.2,
    speed: def.speed,
    radius: def.radius,
    color: def.color,
    flash: 0,
  };
}

// The full spawn list for a wave, shuffled so kinds mix as they arrive.
export function spawnWave(rng, wave) {
  const kinds = kindsForWave(wave);
  const count = waveSize(wave);
  const list = [];
  for (let i = 0; i < count; i++) {
    // Early slots lean on plain moths; later slots roll the whole table.
    const pool = i < 3 ? ['moth'] : kinds;
    const kind = pickFrom(rng, pool);
    const enemy = makeEnemy(rng, kind);
    // Speed grows a little with the wave, so later waves feel faster.
    enemy.speed = enemy.speed * (1 + Math.min(0.6, (wave - 1) * 0.05));
    list.push({ enemy, gap: spawnGap(wave) });
  }
  // Stagger the list itself: entries hold { enemy, gap } and the world
  // pops them one by one. Flatten here into spawn records.
  const queue = [];
  for (const item of list) queue.push({ ...item.enemy, gap: item.gap });
  return queue;
}

// One movement step for one enemy. Every kind hunts the lantern;
// each adds its own wobble so the swarm never marches in a straight line.
export function stepEnemy(world, enemy, dt) {
  if (enemy.flash > 0) enemy.flash -= dt;
  const dx = LANTERN_X - enemy.x;
  const dy = LANTERN_Y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;
  enemy.wobble += enemy.wobbleSpeed * dt;

  if (enemy.kind === 'sunmoth') {
    // The golden moth dashes straight across the field and leaves.
    if (enemy.sunPath) {
      enemy.sunPath.t += dt;
      const t = enemy.sunPath.t;
      const total = Math.hypot(enemy.sunPath.tx - enemy.x, enemy.sunPath.ty - enemy.y);
      enemy.x += ((enemy.sunPath.tx - enemy.x) / (total || 1)) * enemy.speed * dt;
      enemy.y += ((enemy.sunPath.ty - enemy.y) / (total || 1)) * enemy.speed * dt;
      if (t > 6 || enemy.x < -40 || enemy.x > FIELD_W + 40 || enemy.y < -40 || enemy.y > FIELD_H + 40) {
        enemy.gone = true;
      }
    }
    return;
  }

  let speed = enemy.speed;
  let ox = 0;
  let oy = 0;
  if (enemy.kind === 'wisp') {
    // Zig-zag: a strong sideways sine on top of the hunt.
    const perpX = -ny;
    const perpY = nx;
    const sway = Math.sin(enemy.wobble) * 0.9;
    ox = perpX * sway * speed;
    oy = perpY * sway * speed;
  } else if (enemy.kind === 'beetle') {
    // Heavy and slow, with a small lumbering sway.
    const sway = Math.sin(enemy.wobble * 0.7) * 0.25;
    ox = -ny * sway * speed;
    oy = nx * sway * speed;
  } else {
    // Moths and motes flutter gently as they close in.
    const sway = Math.sin(enemy.wobble) * 0.35;
    ox = -ny * sway * speed;
    oy = nx * sway * speed;
  }
  enemy.x += (nx * speed + ox) * dt;
  enemy.y += (ny * speed + oy) * dt;
}
