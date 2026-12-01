// Emberkeeper — screenshot staging for ?shot=<name>&seed=<n>.
// Each stage builds a real world with the game's own update loop and a
// simple autopilot (aim at the moth nearest the lantern, fire when in
// range), then draws it with the normal renderer. Nothing here is a
// mock: the pixels come from the same code the player runs.

import { FIELD_W, FIELD_H, LANTERN_X, LANTERN_Y } from './config.js';
import { createWorld, startRun, updateWorld } from './world.js';
import { makeEnemy } from './enemies.js';

const STEP = 1 / 60;

function autopilotInput(world) {
  // Find the enemy closest to the lantern and aim at it.
  let target = null;
  let best = Infinity;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - LANTERN_X, e.y - LANTERN_Y);
    if (d < best) {
      best = d;
      target = e;
    }
  }
  const input = {
    moveX: 0,
    moveY: 0,
    aimX: target ? target.x : LANTERN_X,
    aimY: target ? target.y : LANTERN_Y - 200,
    firing: !!target,
    pressed: new Set(),
  };
  if (target) {
    // Drift toward the lantern's ring, keeping the keeper between the
    // lantern and the threat.
    const dx = target.x - LANTERN_X;
    const dy = target.y - LANTERN_Y;
    const d = Math.hypot(dx, dy) || 1;
    const wantX = LANTERN_X + (dx / d) * 150;
    const wantY = LANTERN_Y + (dy / d) * 150;
    const mx = wantX - world.keeper.x;
    const my = wantY - world.keeper.y;
    const len = Math.hypot(mx, my);
    if (len > 12) {
      input.moveX = mx / len;
      input.moveY = my / len;
    }
  }
  return input;
}

function simulate(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    updateWorld(world, STEP, autopilotInput(world));
    if (world.mode === 'over') break;
  }
}

// Same as simulate, but the keeper holds fire — used for the final beat
// of a staged scene so the golden moth survives into the frame.
function simulateNoFire(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const input = autopilotInput(world);
    input.firing = false;
    updateWorld(world, STEP, input);
    if (world.mode === 'over') break;
  }
}

function stageTitle(seed) {
  const world = createWorld(seed);
  world.mode = 'title';
  // A few moths at the edges so the title screen already feels alive.
  for (let i = 0; i < 5; i++) {
    world.enemies.push(makeEnemy(world.rng, 'moth'));
  }
  world.enemies[0].x = 180;
  world.enemies[0].y = 140;
  world.enemies[1].x = 1100;
  world.enemies[1].y = 170;
  world.enemies[2].x = 120;
  world.enemies[2].y = 560;
  world.enemies[3].x = 1150;
  world.enemies[3].y = 540;
  world.enemies[4].x = 780;
  world.enemies[4].y = 110;
  return world;
}

function stagePlay(seed) {
  const world = createWorld(seed);
  startRun(world);
  world.wave = 3;
  // Jump straight into wave 3 with a full swarm on screen.
  world.spawnQueue = [];
  const kinds = ['moth', 'moth', 'wisp', 'moth', 'wisp', 'moth', 'beetle', 'moth', 'wisp', 'moth', 'beetle', 'wisp', 'moth', 'moth'];
  for (const kind of kinds) {
    const e = makeEnemy(world.rng, kind);
    world.enemies.push(e);
  }
  world.waveState = 'fighting';
  world.waveTimer = 0;
  world.score = 120;
  // Short burst only: the frame must catch the swarm mid-fight, before
  // the autopilot clears the wave and the breather banner takes over.
  simulate(world, 2.2);
  return world;
}

function stageCombo(seed) {
  const world = createWorld(seed);
  startRun(world);
  world.wave = 5;
  world.spawnQueue = [];
  const kinds = ['moth', 'wisp', 'beetle', 'moth', 'splitter', 'wisp', 'moth', 'beetle', 'moth', 'wisp', 'moth', 'splitter', 'beetle', 'wisp', 'moth', 'moth'];
  for (const kind of kinds) {
    world.enemies.push(makeEnemy(world.rng, kind));
  }
  world.waveState = 'fighting';
  world.score = 480;
  simulate(world, 3.5);
  // Guarantee the money shot: a golden sun-moth crossing mid-screen and
  // a live x5 chain. If the autopilot has not chained one yet, feed it a
  // line of weak moths right in front of the keeper and let it earn it.
  if (world.combo < 5) {
    for (let i = 0; i < 6; i++) {
      const e = makeEnemy(world.rng, 'moth');
      e.x = world.keeper.x + 120 + i * 40;
      e.y = world.keeper.y - 60 + i * 18;
      e.speed = 30;
      world.enemies.push(e);
    }
    simulate(world, 2.5);
  }
  // The golden moth enters last and the keeper holds fire, so it is
  // alive and glowing in the frame instead of already a floater.
  const gold = makeEnemy(world.rng, 'sunmoth');
  gold.x = 980;
  gold.y = 180;
  gold.sunPath = { tx: 220, ty: 540, t: 0 };
  world.enemies.push(gold);
  simulateNoFire(world, 0.35);
  return world;
}

function stageOver(seed) {
  const world = createWorld(seed);
  startRun(world);
  world.wave = 6;
  world.score = 640;
  world.kills = 87;
  world.shotsFired = 210;
  world.shotsHit = 164;
  world.comboBest = 6;
  // No shooting: the swarm walks in and takes the flames one by one.
  const idle = { moveX: 0, moveY: 0, aimX: LANTERN_X, aimY: LANTERN_Y - 200, firing: false, pressed: new Set() };
  world.spawnQueue = [];
  for (let i = 0; i < 4; i++) {
    const e = makeEnemy(world.rng, 'moth');
    e.x = LANTERN_X + 120 + i * 60;
    e.y = LANTERN_Y - 160 - i * 30;
    e.speed = 90;
    world.enemies.push(e);
  }
  world.waveState = 'fighting';
  const steps = Math.round(30 / STEP);
  for (let i = 0; i < steps; i++) {
    updateWorld(world, STEP, idle);
    if (world.mode === 'over') break;
    // Keep feeding moths until the last flame goes out.
    if (world.enemies.length < 2 && world.mode === 'playing') {
      const e = makeEnemy(world.rng, 'moth');
      e.x = LANTERN_X + 140;
      e.y = LANTERN_Y - 120;
      e.speed = 110;
      world.enemies.push(e);
    }
  }
  return world;
}

export function stageShot(name, seed) {
  if (name === 'title') return stageTitle(seed);
  if (name === 'play') return stagePlay(seed);
  if (name === 'combo') return stageCombo(seed);
  if (name === 'over') return stageOver(seed);
  return null;
}

export function shotList() {
  return ['title', 'play', 'combo', 'over'];
}
