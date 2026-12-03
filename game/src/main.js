// DUSKLIGHT GP - race director, camera and main loop.
(function () {
  'use strict';
  const CFG = DG.CFG;
  const U = DG.Util;

  const G = {
    canvas: null,
    ctx: null,
    cars: [],
    player: null,
    weather: DG.Weather.create(),
    camera: { x: 0, y: 0, zoom: CFG.ZOOM },
    effects: { sparks: [], flash: 0 },
    banner: null,
    time: 0,
    clock: 0,
    raceTime: 0,
    state: 'countdown',
    startState: 'countdown',
    countdown: 4.2,
    startLights: 0,
    rankCooldown: 0,
    shotMode: false,
    testMode: false,
    timeScale: 1,
    addBanner(text, sub, color, dur) {
      this.banner = { text, sub: sub || '', color: color || '#ffffff', t: 0, dur: dur || 2.4 };
    }
  };
  window.__dg = G;

  function makeCars() {
    G.cars = CFG.ROSTER.map((entry, i) => DG.Cars.create(entry, i));
    G.player = G.cars.find((c) => c.isPlayer);
    for (const c of G.cars) {
      DG.Cars.updatePose(c);
      c.gap = 0;
    }
    const ps = DG.Track.poseAt(G.player.s);
    G.camera.x = G.player.x;
    G.camera.y = G.player.y;
  }

  function resetRace() {
    G.weather = DG.Weather.create();
    DG.Weather.setPhase(G.weather, 0, true);
    G.effects = { sparks: [], flash: 0 };
    G.banner = null;
    G.raceTime = 0;
    G.time = 0;
    G.countdown = 4.2;
    G.startLights = 0;
    G.state = 'countdown';
    G.startState = 'countdown';
    G.rankCooldown = 0;
    G.camera.zoom = CFG.ZOOM;
    makeCars();
    G.camera.x = G.player.x;
    G.camera.y = G.player.y;
  }

  function init() {
    const canvas = document.getElementById('game');
    G.canvas = canvas;
    G.ctx = canvas.getContext('2d');
    DG.Track.build();
    DG.Render.init();
    DG.Input.init();
    resetRace();

    const params = new URLSearchParams(window.location.search);
    G.testMode = params.get('test') === '1';
    if (params.get('speed')) {
      const v = parseFloat(params.get('speed'));
      if (isFinite(v) && v > 0) G.timeScale = Math.min(8, v);
    }
    if (params.get('shot') && DG.Shots) {
      DG.Shots.apply(G, params.get('shot'));
    }

    let last = performance.now();
    let frames = 0;
    function loop(now) {
      const rawDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      G.clock += rawDt;

      if (!G.shotMode) {
        let dt = rawDt * G.timeScale;
        dt = Math.min(0.1, dt);
        updateBanners(dt);
        if (G.state === 'racing' || G.state === 'countdown') {
          update(dt);
        }
        if (G.effects.flash > 0) G.effects.flash = Math.max(0, G.effects.flash - dt * 3);
        if (G.weather.flashT > 0) G.weather.flashT = Math.max(0, G.weather.flashT - dt);
      } else {
        DG.Weather.updateSpray(G.weather, 0.008, null);
      }

      handleActions();

      DG.Render.frame(G.ctx, G);
      DG.HUD.draw(G.ctx, G);
      DG.Audio.update(G.player.speed, G.weather.wet, G.state === 'racing');

      frames++;
      if (frames === 3) window.__dgReady = true;
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    if (G.testMode) {
      window.__dgTest = { G, state: () => G.state, lap: () => G.player.lap };
    }
  }

  function updateBanners(dt) {
    if (G.banner) G.banner.t += dt;
  }

  function handleActions() {
    const acts = DG.Input.consume();
    for (const a of acts) {
      if (a === 'pause') {
        if (G.state === 'racing' || G.state === 'countdown') G.state = 'paused';
        else if (G.state === 'paused') G.state = G.startState === 'countdown' ? 'countdown' : 'racing';
      } else if (a === 'restart') {
        resetRace();
        if (DG.Audio) DG.Audio.beep(420, 0.1, 0.08);
      } else if (a === 'mute') {
        DG.Audio.toggleMute();
      } else if (a === 'confirm') {
        if (G.state === 'finished') resetRace();
      }
    }
  }

  function update(dt) {
    if (G.state === 'countdown') {
      G.countdown -= dt;
      const elapsed = 4.2 - G.countdown;
      G.startLights = U.clamp(Math.floor(elapsed / 0.66), 0, 5);
      if (G.countdown <= 0) {
        G.startLights = 0;
        G.state = 'racing';
        G.startState = 'racing';
        G.addBanner('GO!', 'LIGHTS OUT', '#b6ff6a', 1.4);
        if (DG.Audio) DG.Audio.beep(720, 0.25, 0.14);
      }
      // Cars hold on the grid; only settle their pose.
      for (const c of G.cars) DG.Cars.updatePose(c);
      G.weather = updateWeatherPhase(G.weather, 0, dt, G);
      updateCamera(dt, true);
      return;
    }

    G.raceTime += dt;
    G.rankCooldown = Math.max(0, G.rankCooldown - dt);

    const input = {
      steer: DG.Input.state.steer,
      throttle: DG.Input.state.throttle,
      brake: DG.Input.state.brake,
      nitro: DG.Input.state.nitro
    };
    DG.Input.state.nitro = false;

    for (const c of G.cars) {
      const prevRank = c.rank;
      const prevS = c.s;
      if (c.isPlayer && !G.testMode) {
        DG.Cars.updatePlayer(c, G, dt, input);
      } else {
        DG.Cars.updateAI(c, G, dt);
      }
      progressCar(c, prevS);
      if (G.state === 'finished') return;
      c.prevRank = prevRank;
    }

    DG.Cars.updateDraft(G);
    rankCars();

    // Pass callouts after drafting is known.
    const p = G.player;
    if (p.rank < p.prevRank && G.rankCooldown <= 0 && G.state === 'racing') {
      G.rankCooldown = 2.4;
      if (p.draft) {
        G.addBanner('SLIPSTREAM PASS - P' + p.rank + '!', 'DRAFT +8%', '#5fe3ff', 2.4);
        if (DG.Audio) DG.Audio.beep(880, 0.12, 0.1);
      } else {
        G.addBanner('OVERTAKE - P' + p.rank + '!', '', '#ffd633', 1.8);
      }
    }

    G.weather = updateWeatherPhase(G.weather, Math.max(1, Math.floor(p.s / DG.Track.length)), dt, G);
    DG.Weather.update(G.weather, dt, G);
    updateCamera(dt, false);
  }

  function progressCar(c, prevS) {
    const L = DG.Track.length;
    c.prog = c.s; // total distance: drafting and AI rubber-banding read this
    const before = Math.floor(prevS / L);
    const after = Math.floor(c.s / L);
    if (after > before) {
      if (after === 1) {
        c.lapStart = G.raceTime;
        c.lastLap = 0;
      } else {
        const lt = G.raceTime - c.lapStart;
        c.lastLap = lt;
        if (!c.bestLap || lt < c.bestLap) c.bestLap = lt;
        c.lapStart = G.raceTime;
        if (c.isPlayer) {
          const lapNow = after;
          onLapBreak(lapNow);
        }
      }
      c.lap = after;
      if (after > CFG.LAPS) {
        finishCar(c);
      }
    }
    c.lap = Math.max(1, Math.min(CFG.LAPS, after > 0 ? after : 1));
  }

  function onLapBreak(lapNow) {
    const p = G.player;
    if (lapNow === 2) {
      G.addBanner('RAIN INCOMING', 'GRIP 82% - HEADLIGHTS ON', '#5fe3ff', 3.0);
    } else if (lapNow === 3) {
      G.addBanner('FINAL LAP', 'FULL WET NIGHT - GRIP 68%', '#ff4fa3', 3.2);
    }
    if (p.bestLap) {
      // Personal best callout on a quick lap.
      if (p.lastLap > 0 && p.lastLap <= p.bestLap + 0.0001 && lapNow > 2) {
        // handled by weather banner priority
      }
    }
  }

  function finishCar(c) {
    if (c.finished) return;
    c.finished = true;
    c.finishTime = G.raceTime;
    if (c.isPlayer) {
      finishRace();
    }
  }

  function finishRace() {
    const p = G.player;
    G.state = 'finished';
    G.startState = 'racing';
    const sorted = G.cars.slice().sort((a, b) => b.s - a.s);
    p.finishRank = sorted.findIndex((c) => c === p) + 1;
    p.rank = p.finishRank;
    const nearest = sorted.find((c) => c !== p && Math.abs(c.s - p.s) < 1000);
    if (nearest) {
      const gapT = Math.abs(nearest.s - p.s) / Math.max(120, p.speed);
      if (gapT < 0.42) G.addBanner('PHOTO FINISH!', 'P' + p.finishRank + ' - ' + U.fmtTime(gapT), '#ffd633', 4.0);
    }
    if (DG.Audio) DG.Audio.beep(520, 0.4, 0.12);
  }

  function rankCars() {
    const sorted = G.cars.slice().sort((a, b) => b.s - a.s);
    const leader = sorted[0];
    for (let i = 0; i < sorted.length; i++) {
      const c = sorted[i];
      c.rank = i + 1;
      c.prevRank = c.prevRank || i + 1;
      if (c === leader) c.gap = 0;
      else {
        const spd = Math.max(210, c.speed);
        c.gap = (leader.s - c.s) / spd;
      }
    }
  }

  function updateWeatherPhase(w, lap, dt, game) {
    const phase = U.clamp(lap - 1, 0, 2);
    if (w.phase !== phase) {
      DG.Weather.setPhase(w, phase, false);
    }
    return w;
  }

  function updateCamera(dt, snap) {
    const p = G.player;
    const pose = p.pose;
    if (!pose) return;
    const look = U.clamp(p.speed * 0.26, 0, 135);
    const tx = p.x + pose.tx * look;
    const ty = p.y + pose.ty * look;
    const speedZoom = U.clamp(0.95 - p.speed / 5200, 0.9, 0.95);
    const tz = G.shotMode ? G.camera.zoom : speedZoom;
    if (snap) {
      G.camera.x = tx;
      G.camera.y = ty;
    } else {
      const k = 1 - Math.exp(-dt * 5.2);
      G.camera.x += (tx - G.camera.x) * k;
      G.camera.y += (ty - G.camera.y) * k;
    }
    if (!G.shotMode) G.camera.zoom += (tz - G.camera.zoom) * (1 - Math.exp(-dt * 3));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
