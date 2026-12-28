window.TP = window.TP || {};

(function (TP) {
  let ctx = null;
  let noiseBuf = null;
  let rainGain = null;
  let rainFilter = null;
  let purrOsc = null;
  let purrGain = null;
  let muted = false;
  let ready = false;

  // Pentatonic scale evoking coastal dusk wind chimes (C major / A minor pentatonic)
  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

  function createNoise(ac) {
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.4;
    }
    return buf;
  }

  function unlock() {
    if (ready) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      noiseBuf = createNoise(ctx);

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 920;
      rainFilter.Q.value = 0.65;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter).connect(rainGain).connect(ctx.destination);
      rainSrc.start();

      // Quiet warm purr hum when gliding inside a favourable tide current
      purrOsc = ctx.createOscillator();
      purrOsc.type = 'sine';
      purrOsc.frequency.value = 54;
      purrGain = ctx.createGain();
      purrGain.gain.value = 0;
      purrOsc.connect(purrGain).connect(ctx.destination);
      purrOsc.start();
      ready = true;
    } catch (_) {
      ready = false;
    }
  }

  function setMuted(m) {
    muted = m;
    if (rainGain && ctx) rainGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    if (purrGain && ctx) purrGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  }

  function updateAmbient(rainLevel, slipstream, isPlaying) {
    if (!ready || !ctx) return;
    const now = ctx.currentTime;
    const active = !muted && isPlaying ? 1 : (!muted ? 0.4 : 0);
    const targetRain = active * (0.018 + rainLevel * 0.055);
    rainGain.gain.setTargetAtTime(targetRain, now, 0.28);
    rainFilter.frequency.setTargetAtTime(780 + rainLevel * 540, now, 0.35);
    const targetPurr = !muted && isPlaying && slipstream > 0.2 ? 0.022 * slipstream : 0;
    purrGain.gain.setTargetAtTime(targetPurr, now, 0.24);
  }

  function playOar(strong) {
    if (!ready || muted || !ctx) return;
    const now = ctx.currentTime;
    // Soft water lap
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(strong ? 680 : 480, now);
    f.frequency.exponentialRampToValueAtTime(160, now + (strong ? 0.36 : 0.25));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(strong ? 0.11 : 0.055, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + (strong ? 0.38 : 0.26));
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(now, Math.random() * 1.2, 0.42);
    // Faint wooden oarlock knock
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(strong ? 168 : 138, now);
    o.frequency.exponentialRampToValueAtTime(76, now + 0.06);
    const og = ctx.createGain();
    og.gain.setValueAtTime(strong ? 0.045 : 0.022, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    o.connect(og).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.08);
  }

  function playBump(intensity) {
    if (!ready || muted || !ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(118, now);
    o.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.18, 0.06 + intensity * 0.1), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.19);
  }

  function chime(freq, delay, vol, dur) {
    const now = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, now);
    const over = ctx.createOscillator();
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * 2.003, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    const og = ctx.createGain();
    og.gain.value = 0.25;
    o.connect(g).connect(ctx.destination);
    over.connect(og).connect(g);
    o.start(now);
    over.start(now);
    o.stop(now + dur + 0.05);
    over.stop(now + dur + 0.05);
  }

  function playOil() {
    if (!ready || muted || !ctx) return;
    chime(SCALE[4], 0, 0.05, 0.65);
    chime(SCALE[6], 0.07, 0.035, 0.72);
  }

  function playDeliver(index) {
    if (!ready || muted || !ctx) return;
    const base = index % 4;
    chime(SCALE[base], 0, 0.07, 1.35);
    chime(SCALE[base + 2], 0.11, 0.06, 1.45);
    chime(SCALE[base + 4], 0.24, 0.05, 1.75);
  }

  function playStamp() {
    if (!ready || muted || !ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(210, now);
    o.frequency.exponentialRampToValueAtTime(68, now + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.11);
  }

  function playComplete() {
    if (!ready || muted || !ctx) return;
    [0, 2, 4, 5, 7].forEach((n, i) => chime(SCALE[n], i * 0.14, 0.065, 2.2));
  }

  TP.Audio = {
    unlock,
    setMuted,
    toggleMute: () => { setMuted(!muted); return muted; },
    isMuted: () => muted,
    updateAmbient,
    playOar,
    playBump,
    playOil,
    playDeliver,
    playStamp,
    playComplete
  };
})(window.TP);
