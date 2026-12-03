// DUSKLIGHT GP - synthesized engine, rain hiss and race beeps. No audio files.
DG.Audio = (function () {
  'use strict';
  let ctx = null;
  let master = null;
  let engine = null;
  let hiss = null;
  let muted = false;
  let ready = false;

  function unlock() {
    if (ready) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);

      // Engine: two detuned saws through a lowpass.
      engine = { osc1: ctx.createOscillator(), osc2: ctx.createOscillator(), gain: ctx.createGain(), lp: ctx.createBiquadFilter() };
      engine.osc1.type = 'sawtooth';
      engine.osc2.type = 'square';
      engine.lp.type = 'lowpass';
      engine.lp.frequency.value = 700;
      engine.gain.gain.value = 0;
      engine.osc1.connect(engine.lp);
      engine.osc2.connect(engine.lp);
      engine.lp.connect(engine.gain);
      engine.gain.connect(master);
      engine.osc1.frequency.value = 60;
      engine.osc2.frequency.value = 30;
      engine.osc1.start();
      engine.osc2.start();

      // Wet road hiss from a small generated noise buffer.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = last * 0.96 + w * 0.04;
        data[i] = last * 8;
      }
      hiss = { src: ctx.createBufferSource(), gain: ctx.createGain(), bp: ctx.createBiquadFilter() };
      hiss.src.buffer = buf;
      hiss.src.loop = true;
      hiss.bp.type = 'bandpass';
      hiss.bp.frequency.value = 1400;
      hiss.gain.gain.value = 0;
      hiss.src.connect(hiss.bp);
      hiss.bp.connect(hiss.gain);
      hiss.gain.connect(master);
      hiss.src.start();
      ready = true;
    } catch (err) {
      ready = true;
    }
  }

  function update(speed, wet, playing) {
    if (!ready || !ctx || !engine) return;
    try {
      const t = ctx.currentTime;
      const f = 48 + speed * 0.36;
      engine.osc1.frequency.setTargetAtTime(f, t, 0.05);
      engine.osc2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
      engine.lp.frequency.setTargetAtTime(420 + speed * 1.7, t, 0.08);
      engine.gain.gain.setTargetAtTime(muted ? 0 : playing ? 0.13 : 0.05, t, 0.1);
      if (hiss) {
        hiss.gain.gain.setTargetAtTime(muted ? 0 : wet * 0.09 * Math.min(1, speed / 260), t, 0.2);
        hiss.bp.frequency.setTargetAtTime(900 + speed * 2.2, t, 0.2);
      }
    } catch (err) { /* audio is optional */ }
  }

  function beep(freq, dur, vol) {
    if (!ready || !ctx || muted) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = freq || 440;
      g.gain.value = 0;
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(vol || 0.12, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (dur || 0.15));
      o.connect(g);
      g.connect(master);
      o.start();
      o.stop(ctx.currentTime + (dur || 0.15) + 0.02);
    } catch (err) { /* ignore */ }
  }

  function nitro() {
    if (!ready || !ctx || muted) return;
    beep(180, 0.28, 0.1);
    beep(320, 0.2, 0.06);
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.22;
    return muted;
  }

  return { unlock, update, beep, nitro, toggleMute, get muted() { return muted; } };
})();
