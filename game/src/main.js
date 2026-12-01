// Emberkeeper — boot and fixed-step loop.
// Normal play runs live; ?shot=<name>&seed=<n> stages a deterministic
// scene, draws it twice and raises window.__shotReady for screenshots.

import { FIELD_W, FIELD_H } from './config.js';
import { createWorld, startRun, updateWorld } from './world.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import {
  unlockAudio,
  toggleMute,
  playShoot,
  playKill,
  playFlameLost,
  playWaveClear,
  playGameOver,
  playClick,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 7) >>> 0;

let world;
let input;

if (shotName) {
  // Screenshot mode: no live input, no audio, no animation loop.
  world = stageShot(shotName, shotSeed) || createWorld(shotSeed);
  input = { state: { moveX: 0, moveY: 0, aimX: 640, aimY: 200, firing: false, pressed: new Set() } };
  drawWorld(ctx, world, input.state);
  drawWorld(ctx, world, input.state);
  window.__shotReady = true;
} else {
  world = createWorld((Date.now() % 0xffffffff) >>> 0);
  input = createInput(canvas);

  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  let prevLives = world.lives;
  let prevKills = world.kills;
  let prevWave = world.wave;
  let prevMode = world.mode;
  let prevShots = world.shotsFired;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    const actions = input.state;

    // One-frame actions, read before the world steps.
    if (actions.pressed.has('restart')) {
      startRun(world);
      playClick();
    } else if (actions.pressed.has('pause') && (world.mode === 'playing' || world.mode === 'paused')) {
      world.mode = world.mode === 'playing' ? 'paused' : 'playing';
      playClick();
    } else if (actions.pressed.has('mute')) {
      toggleMute();
    } else if (actions.pressed.has('confirm')) {
      unlockAudio();
      if (world.mode === 'title' || world.mode === 'over') {
        startRun(world);
        playClick();
      }
    }
    if (actions.firing && world.mode === 'playing') unlockAudio();

    while (acc >= STEP) {
      updateWorld(world, STEP, actions);
      acc -= STEP;
      // Sound cues on state changes the step just caused.
      if (world.mode === 'playing') {
        if (world.kills > prevKills) playKill(world.combo);
        if (world.lives < prevLives) playFlameLost();
        if (world.wave > prevWave && world.waveState === 'breather') playWaveClear();
        if (world.shotsFired > prevShots) playShoot();
      }
      if (world.mode === 'over' && prevMode !== 'over') playGameOver();
      prevLives = world.lives;
      prevKills = world.kills;
      prevWave = world.wave;
      prevMode = world.mode;
      prevShots = world.shotsFired;
    }

    drawWorld(ctx, world, actions);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  // Fit the 1280x720 field to the window while keeping its aspect.
  function fit() {
    const scale = Math.min(window.innerWidth / FIELD_W, window.innerHeight / FIELD_H);
    canvas.style.width = `${Math.floor(FIELD_W * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD_H * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();
  requestAnimationFrame(frame);
}
