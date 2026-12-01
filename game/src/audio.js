// Emberkeeper — all sound is synthesised with WebAudio, no audio files.
// Short oscillator envelopes: a blip for a spark, a rising pop per combo
// step, a low clang when a flame is lost, a small arpeggio on wave clear.

let ctx = null;
let muted = false;

function ensureContext() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ensureContext();
  if (!ac || muted) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const now = ac.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    // Sound must never break the game.
  }
}

export function unlockAudio() {
  ensureContext();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

export function playShoot() {
  tone(880, 0.07, 'square', 0.05, 420);
}

export function playKill(combo) {
  const base = 340 + Math.min(combo, 8) * 55;
  tone(base, 0.12, 'triangle', 0.12, base * 1.6);
  tone(base * 2, 0.09, 'sine', 0.05, base * 2.4);
}

export function playFlameLost() {
  tone(160, 0.5, 'sawtooth', 0.16, 55);
  tone(90, 0.6, 'triangle', 0.12, 40);
}

export function playWaveClear() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((n, i) => {
    setTimeout(() => tone(n, 0.16, 'triangle', 0.09), i * 70);
  });
}

export function playGameOver() {
  const notes = [392, 330, 262, 196];
  notes.forEach((n, i) => {
    setTimeout(() => tone(n, 0.3, 'triangle', 0.1), i * 140);
  });
}

export function playClick() {
  tone(660, 0.05, 'sine', 0.07);
}
