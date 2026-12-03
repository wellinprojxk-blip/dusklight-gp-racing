// DUSKLIGHT GP - deterministic staged frames for the four screenshot URLs.
DG.Shots = (function () {
  'use strict';
  const CFG = DG.CFG;

  function carById(G, id) {
    return G.cars.find((c) => c.id === id);
  }

  function place(car, s, lat, speed, branch) {
    car.s = s;
    car.lat = lat;
    car.speed = speed || 0;
    car.latV = 0;
    car.steer = 0;
    car.branch = branch || 0;
    car.branchChosen = true;
    DG.Cars.updatePose(car);
  }

  function gapFor(i) {
    return [0, 0.3, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4][i] || 0;
  }

  function setFields(G, order) {
    order.forEach((id, i) => {
      const c = carById(G, id);
      if (!c) return;
      c.rank = i + 1;
      c.prevRank = i + 1;
      c.gap = gapFor(i);
      c.lap = 1;
    });
  }

  function apply(G, name) {
    G.shotMode = true;
    G.state = 'racing';
    G.startState = 'racing';
    G.startLights = 0;
    G.banner = null;
    G.effects.flash = 0;
    G.time = 0;
    G.raceTime = 60;

    const w = G.weather;
    w.rainDrops = DG.Weather.makeRain(340);
    w.spray = [];

    if (name === 'start') return startGrid(G);
    if (name === 'finish') return finishLine(G);
    if (name === 'night') return nightFork(G);
    return coverHook(G);
  }

  function dusk(G) {
    DG.Weather.setPhase(G.weather, 0, true);
    G.player.nitro = 34;
  }

  function coverHook(G) {
    dusk(G);
    const T = DG.Track;
    const w = G.weather;
    DG.Weather.setPhase(w, 1, false);
    w.rain = 0.62;
    w.night = 0.26;
    w.wet = 0.62;
    w.vis = 0.5;

    const apex = T.hook.apexS;
    const voss = carById(G, 'voss');
    const onoda = carById(G, 'onoda');
    const rina = carById(G, 'rina');
    const quill = carById(G, 'quill');
    const ikeda = carById(G, 'ikeda');
    const marlow = carById(G, 'marlow');
    const sable = carById(G, 'sable');
    const you = G.player;

    place(voss, apex + 150, -34, 318);
    place(onoda, apex + 92, 24, 320);
    place(rina, apex + 40, 46, 322);
    place(you, apex - 22, 4, 316);
    place(quill, apex - 104, -30, 314);
    place(ikeda, apex - 188, 40, 312);
    place(marlow, apex - 272, -12, 310);
    place(sable, apex - 366, 36, 308);

    setFields(G, ['voss', 'onoda', 'rina', 'you', 'quill', 'ikeda', 'marlow', 'sable']);
    for (const c of G.cars) c.lap = 2;
    you.lap = 2; you.lapStart = 38.4; you.lastLap = 39.12; you.bestLap = 38.61;
    you.rank = 4; you.prevRank = 4; you.gap = 0.6; you.nitro = 78; you.draft = true; you.draftCar = onoda;

    G.raceTime = 78.42;
    G.camera.x = 2962;
    G.camera.y = 1292;
    G.camera.zoom = 0.95;
    DG.Weather.seedSpray(w, G, 16);
  }

  function startGrid(G) {
    dusk(G);
    DG.Weather.setPhase(G.weather, 0, true);
    const w = G.weather;
    w.rain = 0.0;
    w.night = 0.02;
    w.wet = 0.0;
    w.spray = [];

    const order = ['voss', 'onoda', 'quill', 'ikeda', 'marlow', 'sable', 'rina', 'you'];
    order.forEach((id, i) => {
      const c = carById(G, id);
      c.speed = 0;
      c.latV = 0;
      c.nitro = id === 'you' ? 34 : 0;
      c.lap = 1;
      c.lastLap = 0;
      c.bestLap = 0;
      DG.Cars.updatePose(c);
    });
    setFields(G, order);
    G.player.rank = 8; G.player.gap = 1.4;

    G.state = 'countdown';
    G.startState = 'countdown';
    G.countdown = 2.0;
    G.startLights = 2;
    G.raceTime = 0;
    G.banner = null;

    G.camera.x = 1320;
    G.camera.y = 1470;
    G.camera.zoom = 0.78;
  }

  function finishLine(G) {
    const T = DG.Track;
    const L = T.length;
    DG.Weather.setPhase(G.weather, 2, true);
    const w = G.weather;
    w.rain = 1;
    w.night = 0.72;
    w.wet = 1;
    w.vis = 1;

    const you = G.player;
    const voss = carById(G, 'voss');
    const onoda = carById(G, 'onoda');
    const quill = carById(G, 'quill');
    const rina = carById(G, 'rina');
    const sable = carById(G, 'sable');
    const marlow = carById(G, 'marlow');
    const ikeda = carById(G, 'ikeda');

    place(you, L - 84, -40, 292);
    place(voss, L - 62, 40, 294);
    place(onoda, L - 235, -20, 288);
    place(quill, L - 330, 42, 285);
    place(rina, L - 430, -38, 286);
    place(sable, L - 540, 12, 282);
    place(marlow, L - 650, -36, 280);
    place(ikeda, L - 760, 34, 278);

    you.lap = 3;
    you.rank = 1;
    you.prevRank = 1;
    you.gap = 0;
    you.nitro = 88;
    you.lastLap = 41.08;
    you.bestLap = 38.61;
    you.lapStart = 2 * 60 + 2.6;
    you.boostT = 0.7;

    setFields(G, ['you', 'voss', 'onoda', 'quill', 'rina', 'sable', 'marlow', 'ikeda']);
    you.rank = 1; you.gap = 0; you.lap = 3; you.lastLap = 41.08; you.bestLap = 38.61; you.boostT = 0.7;
    voss.lap = 3; voss.gap = 0.3;

    G.raceTime = 151.32;
    G.camera.x = 1602;
    G.camera.y = 1518;
    G.camera.zoom = 0.98;
    G.addBanner('PHOTO FINISH!', 'FINAL LAP - P1', '#ffd633', 9);
    G.banner.t = 0.5;
    DG.Weather.seedSpray(w, G, 20);
  }

  function nightFork(G) {
    const T = DG.Track;
    DG.Weather.setPhase(G.weather, 2, true);
    const w = G.weather;
    w.rain = 1;
    w.night = 0.78;
    w.wet = 1;
    w.vis = 1;

    const F = T.fork.forkS;
    const you = G.player;
    const onoda = carById(G, 'onoda');
    const quill = carById(G, 'quill');
    const voss = carById(G, 'voss');
    const rina = carById(G, 'rina');
    const marlow = carById(G, 'marlow');
    const sable = carById(G, 'sable');
    const ikeda = carById(G, 'ikeda');

    // The field splits: bridge cars stay high on the marina straight,
    // tunnel cars dive into the cut. YOU takes the tunnel in the wet.
    place(quill, F + 480, 36, 258, 0);
    place(you, F + 300, -18, 262, 1);
    place(voss, F + 420, 20, 255, 1);
    place(onoda, F + 120, 40, 260, 0);
    place(rina, F + 220, -24, 252, 1);
    place(marlow, F + 40, -38, 248, 0);
    place(sable, F - 80, 34, 246, 1);
    place(ikeda, F - 200, -8, 244, 0);

    you.nitro = 62;
    you.lastLap = 40.44;
    you.bestLap = 38.61;
    you.lapStart = 2 * 60 + 12.4;

    setFields(G, ['quill', 'you', 'voss', 'onoda', 'rina', 'marlow', 'sable', 'ikeda']);
    for (const c of G.cars) c.lap = 3;
    you.rank = 2; you.gap = 0.3;
    quill.rank = 1; quill.gap = 0;

    G.raceTime = 138.66;
    G.camera.x = 2520;
    G.camera.y = 1150;
    G.camera.zoom = 0.86;
    G.addBanner('THE FORK', 'SHELTERED GRIP IN THE RAIN', '#5fe3ff', 9);
    G.banner.t = 0.5;
    DG.Weather.seedSpray(w, G, 24);
  }

  return { apply };
})();
