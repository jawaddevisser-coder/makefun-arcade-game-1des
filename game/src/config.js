// Emberkeeper — tuning, palette and constants.
// One place for every number the rest of the game reads.

export const FIELD_W = 1280;
export const FIELD_H = 720;

export const LANTERN_X = FIELD_W / 2;
export const LANTERN_Y = FIELD_H / 2;
export const LANTERN_RADIUS = 46;

export const KEEPER_SPEED = 430; // px per second
export const KEEPER_RADIUS = 18;
export const KEEPER_ORBIT = 150; // keeper drifts around the lantern, not on it

export const SPARK_SPEED = 900;
export const SPARK_RADIUS = 5;
export const FIRE_INTERVAL = 1 / 6; // seconds between sparks, ~6 per second
export const SPARK_LIFETIME = 1.1;

export const MAX_LIVES = 3;
export const COMBO_WINDOW = 2.0; // seconds between kills to keep the chain
export const COMBO_MAX = 8;
export const WAVE_CLEAR_BONUS = 25; // times the wave number
export const SUNMOTH_POINTS = 50;
export const BETWEEN_WAVES = 3.0; // breather seconds before the next wave

export const PALETTE = {
  nightTop: '#0d1026',
  nightBottom: '#1a1440',
  ground: '#12173a',
  ember: '#ff9a2e',
  emberHot: '#ffd23e',
  spark: '#fff3b0',
  keeper: '#7fe7c4',
  keeperDark: '#2e8f74',
  moth: '#8f7bd8',
  mothDark: '#5a3fa8',
  mothEye: '#ff5d73',
  wisp: '#c9a7ff',
  beetle: '#b08a5a',
  beetleShell: '#6e4f2a',
  splitter: '#e07bd8',
  sunmoth: '#ffd23e',
  sunmothGlow: '#fff0a0',
  text: '#f5f1e6',
  muted: '#b9b3d6',
  danger: '#ff4d5e',
  panel: 'rgba(10, 12, 34, 0.62)',
  panelEdge: 'rgba(255, 210, 62, 0.35)',
};

export const ENEMY_KINDS = {
  moth: { points: 10, hits: 1, speed: 62, radius: 16, color: PALETTE.moth },
  wisp: { points: 15, hits: 1, speed: 138, radius: 13, color: PALETTE.wisp },
  beetle: { points: 25, hits: 2, speed: 44, radius: 22, color: PALETTE.beetle },
  splitter: { points: 20, hits: 1, speed: 84, radius: 18, color: PALETTE.splitter },
  mote: { points: 5, hits: 1, speed: 120, radius: 9, color: PALETTE.splitter },
  sunmoth: { points: SUNMOTH_POINTS, hits: 1, speed: 240, radius: 15, color: PALETTE.sunmoth },
};

// Which kinds may appear from which wave onward.
export function kindsForWave(wave) {
  const kinds = ['moth'];
  if (wave >= 3) kinds.push('wisp');
  if (wave >= 5) kinds.push('beetle');
  if (wave >= 7) kinds.push('splitter');
  return kinds;
}

// How many enemies a wave holds (before the sun-moth).
export function waveSize(wave) {
  return 5 + wave * 2;
}

// Seconds between spawns inside a wave; shrinks as waves climb.
export function spawnGap(wave) {
  return Math.max(0.45, 1.35 - wave * 0.09);
}
