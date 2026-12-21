// REDLIGHT audio: WebAudio synth only — dial clicks, keypad beeps, tray slosh, chain rattle.
// No audio files, no network. Created lazily on the first user gesture.

let ctx = null;
function audioContext() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'square', gain = 0.05, when = 0) {
  const ac = audioContext(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + when); osc.stop(ac.currentTime + when + dur);
}
function noiseBurst(dur, filterFreq, gain = 0.06, when = 0) {
  const ac = audioContext(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(ac.currentTime + when);
}

export const sfx = {
  click: () => tone(1400, 0.04, 'square', 0.03),
  dialTurn: () => { tone(700, 0.05, 'square', 0.04); tone(520, 0.06, 'square', 0.04, 0.05); },
  dialSet: () => { tone(440, 0.08, 'triangle', 0.07); tone(660, 0.1, 'triangle', 0.07, 0.07); },
  keypadBeep: () => tone(1046, 0.07, 'sine', 0.06),
  keypadReject: () => tone(160, 0.28, 'sawtooth', 0.07),
  traySlosh: () => noiseBurst(0.5, 600, 0.08),
  printRuined: () => { noiseBurst(0.4, 300, 0.07); tone(220, 0.3, 'sawtooth', 0.04, 0.1); },
  printSurfaces: () => [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.06, i * 0.14)),
  safeOpen: () => { noiseBurst(0.2, 2000, 0.05); tone(392, 0.3, 'triangle', 0.08, 0.15); },
  chainRattle: () => [0, 0.09, 0.2].forEach((t) => noiseBurst(0.12, 3200, 0.07, t)),
  doorOpen: () => { sfx.chainRattle(); [392, 523, 659, 784].forEach((f, i) => tone(f, 0.4, 'triangle', 0.07, 0.25 + i * 0.16)); },
  lightSwitch: () => tone(900, 0.05, 'square', 0.04),
};
