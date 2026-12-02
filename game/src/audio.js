// Bloom Market — tiny WebAudio blips, synthesized on the spot, no assets.
// Everything is guarded: in a headless browser (or before any gesture) the
// audio context simply never starts, and the game plays on silently.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** A short sine/triangle blip that slides from `from` Hz to `to` Hz. */
export function blip(from, to, seconds = 0.12, type = 'sine', gain = 0.08) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), ac.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + seconds + 0.02);
  } catch {
    // Sound is garnish; a failure never breaks the game.
  }
}

export const sfx = {
  plant() { blip(320, 520, 0.14, 'triangle', 0.07); },
  water() { blip(700, 240, 0.22, 'sine', 0.06); },
  harvest() { blip(520, 880, 0.16, 'triangle', 0.08); blip(780, 1180, 0.14, 'sine', 0.05); },
  coin() { blip(880, 1320, 0.12, 'sine', 0.07); blip(1320, 1760, 0.14, 'sine', 0.05); },
  squish() { blip(300, 90, 0.1, 'square', 0.05); },
  dawn() { blip(392, 392, 0.12, 'sine', 0.05); blip(523, 523, 0.12, 'sine', 0.05); blip(659, 659, 0.18, 'sine', 0.05); },
  bad() { blip(220, 140, 0.2, 'sawtooth', 0.04); },
};
