// Zero-asset procedural Web Audio engine synth (RPM pitch, start beeps, scrape bursts)

export function createAudioSynth() {
  return {
    ctx: null,
    osc: null,
    sub: null,
    gain: null,
    muted: false,
    started: false,
  };
}

export function ensureAudioStarted(audio) {
  if (audio.started || audio.muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'triangle';
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    gain.gain.value = 0.0001;

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    sub.start();

    audio.ctx = ctx;
    audio.osc = osc;
    audio.sub = sub;
    audio.gain = gain;
    audio.started = true;
  } catch {
    // Ignore autoplay blocks until user gesture
  }
}

export function updateEngineAudio(audio, car, active) {
  if (!audio.started || !audio.ctx) return;
  const now = audio.ctx.currentTime;
  if (audio.muted || !active || !car) {
    audio.gain.gain.setTargetAtTime(0.0001, now, 0.08);
    return;
  }
  const baseFreq = 62 + car.rpm * 145 + (car.gear - 1) * 14;
  audio.osc.frequency.setTargetAtTime(baseFreq, now, 0.05);
  audio.sub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
  const vol = car.boosting ? 0.065 : 0.042;
  audio.gain.gain.setTargetAtTime(vol, now, 0.06);
}

export function playStartBeep(audio, isGo) {
  if (!audio.started || !audio.ctx || audio.muted) return;
  const now = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = isGo ? 880 : 440;
  g.gain.setValueAtTime(0.09, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.34 : 0.14));
  osc.connect(g);
  g.connect(audio.ctx.destination);
  osc.start(now);
  osc.stop(now + (isGo ? 0.36 : 0.16));
}

export function playScrapeSound(audio) {
  if (!audio.started || !audio.ctx || audio.muted) return;
  const now = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
  g.gain.setValueAtTime(0.04, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  osc.connect(g);
  g.connect(audio.ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}
