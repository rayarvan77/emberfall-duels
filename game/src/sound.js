// Tiny WebAudio synth: card snaps, clash hits and win/loss flourishes.
// No audio files, nothing loaded. M toggles mute.
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, length, type, gainPeak, slideTo) {
  const ac = audio();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + start + length);
  gain.gain.setValueAtTime(0, ac.currentTime + start);
  gain.gain.linearRampToValueAtTime(gainPeak, ac.currentTime + start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + length + 0.05);
}

function noiseBurst(start, length, gainPeak) {
  const ac = audio();
  const buffer = ac.createBuffer(1, ac.sampleRate * length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1800;
  const gain = ac.createGain(); gain.gain.value = gainPeak;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(ac.currentTime + start);
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

export function playSound(kind) {
  if (muted) return;
  try {
    if (kind === 'deal') { noiseBurst(0, 0.09, 0.12); noiseBurst(0.09, 0.09, 0.1); noiseBurst(0.18, 0.09, 0.08); }
    if (kind === 'pick') { tone(660, 0, 0.09, 'triangle', 0.12, 880); }
    if (kind === 'flip') { noiseBurst(0, 0.14, 0.16); tone(440, 0.02, 0.12, 'sine', 0.08, 660); }
    if (kind === 'winClash') { tone(523, 0, 0.16, 'triangle', 0.16); tone(784, 0.09, 0.22, 'triangle', 0.16); noiseBurst(0, 0.1, 0.1); }
    if (kind === 'loseClash') { tone(330, 0, 0.2, 'sawtooth', 0.07, 196); noiseBurst(0, 0.16, 0.14); }
    if (kind === 'clash') { tone(196, 0, 0.28, 'square', 0.08, 147); noiseBurst(0, 0.2, 0.18); }
    if (kind === 'victory') { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.34, 'triangle', 0.16)); }
    if (kind === 'defeat') { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.2, 0.42, 'sine', 0.14)); }
  } catch (err) { /* audio is a garnish, never a blocker */ }
}
