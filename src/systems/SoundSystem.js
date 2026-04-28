// Procedural sound effects via Web Audio API — no external files required.

let ctx = null;

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, type, dur, vol, attack = 0.01) {
  try {
    const c = getCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = type;
    osc.frequency.value = freq;
    const now = c.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.linearRampToValueAtTime(0, now + dur);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  } catch (_) { /* silently ignore if audio blocked */ }
}

function sweep(f0, f1, type, dur, vol) {
  try {
    const c = getCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = type;
    const now = c.currentTime;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.linearRampToValueAtTime(f1, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.linearRampToValueAtTime(0, now + dur);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  } catch (_) { /* silently ignore */ }
}

function noise(dur, vol, filterFreq, filterType = 'bandpass') {
  try {
    const c = getCtx();
    const bufSize = Math.ceil(c.sampleRate * dur);
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.value = filterFreq;
    const gain = c.createGain();
    const now = c.currentTime;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.linearRampToValueAtTime(0, now + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(c.destination);
    src.start();
    src.stop(now + dur);
  } catch (_) { /* silently ignore */ }
}

let sfxVol = 0.8;
let musicVol = 0.45;
let musicInterval = null;

function stopMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
}

function startMusicLoop(stepFn, intervalMs) {
  stopMusic();
  let step = 0;
  const tick = () => {
    try { stepFn(step++, musicVol); } catch (_) { /* ignore */ }
  };
  tick();
  musicInterval = setInterval(tick, intervalMs);
}

// Phase 1 — Lanka: dark, mysterious. Low drone with sparse minor-pentatonic plucks.
function lankaStep(step, vol) {
  if (step % 8 === 0) {
    tone(110, 'sine', 1.8, 0.12 * vol, 0.5);
    tone(165, 'sine', 1.8, 0.06 * vol, 0.5);
  }
  if (step % 4 === 1 || step % 4 === 3) {
    const pent = [220, 261.6, 293.66, 329.6, 392];
    const n = pent[Math.floor(Math.random() * pent.length)];
    tone(n, 'triangle', 0.45, 0.07 * vol, 0.06);
  }
}

// Phase 2 — Bridge: hopeful, gentle C-major arpeggio with bass anchor.
function bridgeStep(step, vol) {
  const arp = [261.6, 329.6, 392, 523.3, 392, 329.6];
  const note = arp[step % arp.length];
  tone(note, 'sine', 0.42, 0.10 * vol, 0.04);
  if (step % 6 === 0) tone(130.8, 'sine', 1.4, 0.09 * vol, 0.3);
  if (step % 12 === 9) tone(note * 2, 'sine', 0.28, 0.05 * vol, 0.04);
}

// Phase 3 — War: pulsing bass + tense accents.
function warStep(step, vol) {
  tone(82.4, 'sine', 0.16, 0.20 * vol, 0.01);
  if (step % 2 === 1) sweep(180, 60, 'sawtooth', 0.16, 0.14 * vol);
  if (step % 8 === 0) {
    const tension = [220, 233.08, 261.6, 311.13];
    tone(tension[(step / 8) % tension.length], 'square', 0.45, 0.10 * vol, 0.02);
  }
  if (step % 16 === 4) noise(0.08, 0.16 * vol, 1500, 'highpass');
}

const SFX = {
  init(vol = 0.8) {
    sfxVol = vol;
  },

  uiHover() { tone(880, 'sine', 0.08, 0.08 * sfxVol); },
  uiClick() { tone(440, 'square', 0.1, 0.12 * sfxVol); },

  dialogTick() {
    tone(460 + Math.random() * 280, 'square', 0.033, 0.035 * sfxVol, 0.002);
  },

  npcAlert() {
    sweep(360, 920, 'sawtooth', 0.28, 0.28 * sfxVol);
    setTimeout(() => sweep(360, 920, 'sawtooth', 0.28, 0.24 * sfxVol), 220);
  },

  attackHit() {
    noise(0.12, 0.28 * sfxVol, 3000, 'highpass');
    tone(200, 'sawtooth', 0.12, 0.2 * sfxVol);
  },

  enemyHit() { sweep(280, 110, 'sawtooth', 0.18, 0.24 * sfxVol); },

  playerHit() {
    sweep(220, 70, 'square', 0.22, 0.28 * sfxVol);
    noise(0.1, 0.14 * sfxVol, 350, 'lowpass');
  },

  flee() { sweep(700, 160, 'sine', 0.28, 0.22 * sfxVol); },

  quizCorrect() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 'sine', 0.2, 0.3 * sfxVol), i * 130));
  },

  quizWrong() {
    [220, 155].forEach((f, i) => setTimeout(() => tone(f, 'square', 0.22, 0.3 * sfxVol), i * 140));
  },

  battleVictory() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 'sine', 0.24, 0.28 * sfxVol), i * 110));
  },

  battleDefeat() {
    [380, 320, 260, 170].forEach((f, i) => setTimeout(() => tone(f, 'sawtooth', 0.3, 0.24 * sfxVol), i * 140));
  },

  rockPickup() {
    noise(0.07, 0.14 * sfxVol, 600, 'lowpass');
    tone(320, 'sine', 0.1, 0.16 * sfxVol);
  },

  rockPlace() {
    noise(0.14, 0.26 * sfxVol, 480, 'lowpass');
    tone(150, 'sine', 0.12, 0.16 * sfxVol);
  },

  bridgeComplete() {
    [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 'sine', 0.38, 0.36 * sfxVol), i * 140));
  },

  arrowFire() { sweep(480, 140, 'sawtooth', 0.1, 0.09 * sfxVol); },

  arrowHit() { noise(0.07, 0.18 * sfxVol, 2000, 'bandpass'); },

  asuraDeath() {
    sweep(280, 55, 'sawtooth', 0.28, 0.26 * sfxVol);
    noise(0.12, 0.14 * sfxVol, 500, 'lowpass');
  },

  ravanaHeadCut() {
    noise(0.18, 0.32 * sfxVol, 1200, 'bandpass');
    sweep(480, 75, 'sawtooth', 0.38, 0.36 * sfxVol);
    setTimeout(() => tone(180, 'square', 0.3, 0.18 * sfxVol), 180);
  },

  reachSita() {
    [523, 659, 784, 880, 1047].forEach((f, i) => setTimeout(() => tone(f, 'sine', 0.42, 0.32 * sfxVol), i * 180));
  },

  warVictory() {
    [261, 329, 392, 523, 659, 784].forEach((f, i) => setTimeout(() => {
      tone(f, 'sine', 0.44, 0.38 * sfxVol);
      tone(f * 2, 'sine', 0.44, 0.16 * sfxVol);
    }, i * 160));
  },

  warDefeat() { sweep(360, 55, 'sawtooth', 1.0, 0.36 * sfxVol); },

  // Background music — one ambient loop per phase. All use oscillators only,
  // no external assets. Loops live on a setInterval (outside Phaser's clock)
  // so they keep playing through quiz overlays / scene pauses.
  musicLanka() { startMusicLoop(lankaStep, 420); },
  musicBridge() { startMusicLoop(bridgeStep, 300); },
  musicWar() { startMusicLoop(warStep, 230); },
  musicStop() { stopMusic(); },
};

export default SFX;
