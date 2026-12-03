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

  // Pre-bakes a curved skid trail behind a staged car at the hairpin.
  function seedSkids(G, car, backLen, wobble) {
    const T = DG.Track;
    car.skid = [];
    const steps = 18;
    for (let i = steps; i >= 0; i--) {
      const s = car.s - (backLen * i) / steps;
      const pose = T.poseAt(s, car.branch);
      const t = 1 - i / steps;
      const lat = car.lat + Math.sin(t * 3.4 + car.num) * (wobble || 0) * t;
      car.skid.push({
        x: pose.x + pose.nx * lat,
        y: pose.y + pose.ny * lat,
        nx: pose.nx,
        ny: pose.ny
      });
    }
  }

  // Tyre smoke puffs, staged explicitly so the drift reads without sound.
  function seedSmoke(G, car, count, scale) {
    const w = G.weather;
    const k = scale || 1;
    for (let i = 0; i < count; i++) {
      const back = car.angle + Math.PI + (Math.random() - 0.5) * 1.1;
      const sp = 40 + Math.random() * 90;
      w.spray.push({
        x: car.x - Math.cos(car.angle) * (26 + Math.random() * 60 * k) + (Math.random() - 0.5) * 40,
        y: car.y - Math.sin(car.angle) * (26 + Math.random() * 60 * k) + (Math.random() - 0.5) * 40,
        vx: Math.cos(back) * sp,
        vy: Math.sin(back) * sp,
        life: 0.6 + Math.random() * 0.9,
        max: 1.5,
        size: (10 + Math.random() * 16) * k,
        smoke: true
      });
    }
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
    place(rina, apex + 34, 44, 322);
    place(you, apex + 6, -20, 316);
    place(quill, apex - 104, -30, 314);
    place(ikeda, apex - 188, 40, 312);
    place(marlow, apex - 272, -12, 310);
    place(sable, apex - 366, 36, 308);

    // Everyone in this corner is sliding: skid marks trail back through the
    // hairpin and tyre smoke hangs behind the rear wheels.
    for (const c of G.cars) c.slip = 0.85;
    seedSkids(G, voss, 400, 18);
    seedSkids(G, onoda, 420, 16);
    seedSkids(G, you, 440, 14);
    seedSkids(G, rina, 430, 16);
    seedSkids(G, quill, 400, 18);
    seedSkids(G, ikeda, 380, 16);
    for (const c of [voss, onoda, you, rina]) seedSmoke(G, c, 4, 0.75);
    for (const c of [quill, ikeda]) seedSmoke(G, c, 3, 0.65);

    setFields(G, ['voss', 'onoda', 'rina', 'you', 'quill', 'ikeda', 'marlow', 'sable']);
    for (const c of G.cars) c.lap = 2;
    you.lap = 2; you.lapStart = 38.4; you.lastLap = 39.12; you.bestLap = 38.61;
    you.rank = 4; you.prevRank = 4; you.gap = 0.6; you.nitro = 78; you.draft = true; you.draftCar = onoda;

    G.raceTime = 78.42;
    G.camera.x = 2962;
    G.camera.y = 1292;
    G.camera.zoom = 0.95;
    DG.Weather.seedSpray(w, G, 16, 1.15);
    G.addBanner('SLIPSTREAM PASS - P4!', 'DRAFT +8%', '#5fe3ff', 9);
    G.banner.t = 0.55;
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
      c.slip = 0;
      c.nitro = id === 'you' ? 34 : 0;
      c.lap = 1;
      c.lastLap = 0;
      c.bestLap = 0;
      DG.Cars.updatePose(c);
    });
    setFields(G, order);
    G.player.rank = 8; G.player.gap = 1.4;

    // LIGHTS OUT: the field is already rolling off the grid. Each car sits a
    // little further down the road the closer it is to the front, with tyre
    // smoke still hanging off the rears.
    order.forEach((id, i) => {
      const c = carById(G, id);
      c.speed = 156 + (order.length - 1 - i) * 11;
      c.throttle = 1;
      c.brake = 0;
      c.s = c.s + 14 + (order.length - 1 - i) * 6;
      DG.Cars.updatePose(c);
      seedSmoke(G, c, 5, 0.6);
    });

    G.state = 'racing';
    G.startState = 'racing';
    G.countdown = 0;
    G.startLights = 0;
    G.raceTime = 0;
    G.addBanner('GO!', 'LIGHTS OUT - LAP 1', '#b6ff6a', 9);
    G.banner.t = 0.5;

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
    // Full-wet night: heavy standing water, long spray plumes off every car.
    w.wet = 1;
    w.rain = 1;
    G.addBanner('THE FORK', 'SHELTERED GRIP IN THE RAIN', '#5fe3ff', 9);
    G.banner.t = 0.5;
    DG.Weather.seedSpray(w, G, 22, 2.1);
  }

  return { apply };
})();
