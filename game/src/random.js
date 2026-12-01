// Emberkeeper — small seedable random number generator.
// Mulberry32, written from the well-known recurrence, so a seed always
// replays the same stream. Used by the world and by screenshot staging.

export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function range(rng, low, high) {
  return low + rng() * (high - low);
}

// A point on the field edge, outside the keeper's orbit.
export function edgePoint(rng, width, height, margin) {
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: range(rng, margin, width - margin), y: margin };
  if (side === 1) return { x: range(rng, margin, width - margin), y: height - margin };
  if (side === 2) return { x: margin, y: range(rng, margin, height - margin) };
  return { x: width - margin, y: range(rng, margin, height - margin) };
}
