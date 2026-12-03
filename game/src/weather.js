// DUSKLIGHT GP - the sky turns. Weather phases by lap, rain, spray and wet-road state.
DG.Weather = (function () {
  'use strict';
  const CFG = DG.CFG;
  const U = DG.Util;

  function create() {
    return {
      phase: 0,
      target: 0,
      vis: 0,
      grip: 1,
      rain: 0,
      night: 0,
      wet: 0,
      name: CFG.WEATHER[0].name,
      banner: CFG.WEATHER[0].banner,
      flashT: 0,
      rainDrops: [],
      spray: [],
      puddles: makePuddles()
    };
  }

  function makePuddles() {
    const rnd = U.rng(4471);
    const list = [];
    for (let i = 0; i < 46; i++) {
      list.push({ s: rnd() * DG.Track.length, lat: (rnd() - 0.5) * 150, w: 24 + rnd() * 60, h: 8 + rnd() * 16 });
    }
    return list;
  }

  function makeRain(count) {
    const rnd = U.rng(90210);
    const drops = [];
    for (let i = 0; i < count; i++) {
      drops.push({
        x: rnd() * CFG.W,
        y: rnd() * CFG.H,
        len: 12 + rnd() * 24,
        spd: 900 + rnd() * 700,
        alpha: 0.18 + rnd() * 0.42
      });
    }
    return drops;
  }

  function setPhase(w, phase, instant) {
    phase = U.clamp(phase, 0, 2);
    const cfg = CFG.WEATHER[phase];
    w.phase = phase;
    w.target = phase;
    w.grip = cfg.grip;
    w.name = cfg.name;
    w.banner = cfg.banner;
    if (instant) {
      w.rain = cfg.rain;
      w.night = cfg.night;
      w.wet = cfg.wet;
      w.vis = phase / 2;
    }
  }

  function update(w, dt, G) {
    const cfg = CFG.WEATHER[w.target];
    const rate = 0.9;
    w.rain = U.lerp(w.rain, cfg.rain, Math.min(1, dt * rate));
    w.night = U.lerp(w.night, cfg.night, Math.min(1, dt * rate));
    w.wet = U.lerp(w.wet, cfg.wet, Math.min(1, dt * rate));
    w.vis = U.lerp(w.vis, w.target / 2, Math.min(1, dt * rate * 0.8));

    const need = Math.round(140 + w.rain * 300);
    if (w.rainDrops.length < need) {
      const extra = makeRain(need - w.rainDrops.length);
      w.rainDrops = w.rainDrops.concat(extra);
    }
    for (const d of w.rainDrops) {
      d.y += d.spd * dt * (0.7 + w.rain * 0.4);
      d.x += d.spd * 0.16 * dt;
      if (d.y > CFG.H + 40) { d.y = -40; d.x = Math.random() * (CFG.W + 200) - 100; }
      if (d.x > CFG.W + 40) d.x = -40;
    }

    updateSpray(w, dt, G);
  }

  function updateSpray(w, dt, G) {
    for (let i = w.spray.length - 1; i >= 0; i--) {
      const p = w.spray[i];
      p.life -= dt;
      if (p.life <= 0) { w.spray.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.965;
      p.vy *= 0.965;
      p.size += (p.smoke ? 42 : 26) * dt;
    }
    if (!G || !G.cars) return;
    for (const c of G.cars) {
      if (c.speed < 110) continue;
      const sprayRate = w.wet * (c.speed / 480) * 60 * 0.6;
      c.sprayT = (c.sprayT || 0) + dt * sprayRate;
      while (c.sprayT > 1) {
        c.sprayT -= 1;
        const back = c.angle + Math.PI;
        const spread = 0.5;
        const a = back + (Math.random() - 0.5) * spread;
        const sp = 40 + Math.random() * 120;
        w.spray.push({
          x: c.x - Math.cos(c.angle) * 44 + (Math.random() - 0.5) * 26,
          y: c.y - Math.sin(c.angle) * 44 + (Math.random() - 0.5) * 26,
          vx: Math.cos(a) * sp + (Math.random() - 0.5) * 50,
          vy: Math.sin(a) * sp + (Math.random() - 0.5) * 50,
          life: 0.5 + Math.random() * 0.7,
          max: 1.2,
          size: 8 + Math.random() * 14
        });
      }
      // Drift tyre smoke when the car is sliding, dry or wet.
      if (c.slip > 0.3 && c.speed > 150) {
        c.smokeT = (c.smokeT || 0) + dt * (14 + c.slip * 26);
        while (c.smokeT > 1) {
          c.smokeT -= 1;
          const back = c.angle + Math.PI + (Math.random() - 0.5) * 1.0;
          const sp = 40 + Math.random() * 80;
          w.spray.push({
            x: c.x - Math.cos(c.angle) * 34 + (Math.random() - 0.5) * 30,
            y: c.y - Math.sin(c.angle) * 34 + (Math.random() - 0.5) * 30,
            vx: Math.cos(back) * sp,
            vy: Math.sin(back) * sp,
            life: 0.55 + Math.random() * 0.8,
            max: 1.35,
            size: 9 + Math.random() * 14,
            smoke: true
          });
        }
      }
    }
    if (w.spray.length > 700) w.spray.splice(0, w.spray.length - 700);
  }

  function seedSpray(w, G, count, scale) {
    const k = scale || 1;
    for (const c of G.cars) {
      for (let i = 0; i < count; i++) {
        const back = c.angle + Math.PI + (Math.random() - 0.5) * 0.8;
        const sp = (60 + Math.random() * 120) * (0.8 + k * 0.35);
        const reach = 30 + Math.random() * 50 * k;
        w.spray.push({
          x: c.x - Math.cos(c.angle) * reach + (Math.random() - 0.5) * 30,
          y: c.y - Math.sin(c.angle) * reach + (Math.random() - 0.5) * 30,
          vx: Math.cos(back) * sp,
          vy: Math.sin(back) * sp,
          life: 0.4 + Math.random() * 0.8 * k,
          max: 1.2 * k,
          size: (9 + Math.random() * 16) * k
        });
      }
    }
  }

  return { create, setPhase, update, updateSpray, seedSpray, makeRain };
})();
