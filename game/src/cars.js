// DUSKLIGHT GP - competitor state, driving physics, AI racing line, drafting and nitro.
DG.Cars = (function () {
  'use strict';
  const CFG = DG.CFG;
  const U = DG.Util;

  const MAX_LAT = CFG.TRACK_WIDTH / 2 - 36;

  function create(entry, gridIndex) {
    const row = Math.floor(gridIndex / 2);
    const col = gridIndex % 2;
    return {
      id: entry.id,
      name: entry.name,
      num: entry.num,
      color: entry.color,
      accent: entry.accent,
      trim: entry.trim,
      style: entry.style,
      skill: entry.skill,
      agg: entry.agg,
      isPlayer: !!entry.isPlayer,
      s: DG.Track.length - 566 + (3 - row) * 140 + (col === 0 ? 0 : 28),
      lat: col === 0 ? -40 : 40,
      latV: 0,
      speed: 0,
      gear: 1,
      lap: 0,
      prog: 0,
      rank: gridIndex + 1,
      prevRank: gridIndex + 1,
      lastLap: 0,
      bestLap: 0,
      lapStart: 0,
      finished: false,
      finishTime: 0,
      finishRank: 0,
      draft: false,
      draftCar: null,
      nitro: entry.isPlayer ? CFG.NITRO_START : 0,
      boostT: 0,
      wallT: 0,
      slip: 0,
      throttle: 0,
      brake: 0,
      steer: 0,
      x: 0,
      y: 0,
      angle: 0,
      pose: null,
      sprayT: 0,
      perfectBrake: false,
      inBrakeZone: false,
      crossed: false,
      launchT: 0
    };
  }

  function topSpeed(car, G) {
    const grip = G.weather.grip;
    let v = 560 * car.skill * (0.945 + 0.055 * grip);
    if (car.draft) v *= CFG.DRAFT_BOOST;
    if (car.boostT > 0) v *= CFG.NITRO_BOOST;
    return v;
  }

  function updatePose(car) {
    const p = DG.Track.poseAt(car.s);
    car.pose = p;
    car.x = p.x + p.nx * car.lat;
    car.y = p.y + p.ny * car.lat;
    const drift = Math.atan2(car.latV, Math.max(90, car.speed)) * 0.9;
    car.angle = p.angle + drift;
    const frac = car.speed / 560;
    car.gear = frac < 0.16 ? 1 : frac < 0.33 ? 2 : frac < 0.5 ? 3 : frac < 0.68 ? 4 : frac < 0.86 ? 5 : 6;
  }

  function wallContact(car, G) {
    if (Math.abs(car.lat) > MAX_LAT) {
      const side = Math.sign(car.lat);
      car.lat = side * MAX_LAT;
      if (car.latV * side > 0) car.latV = -car.latV * 0.25;
      car.speed *= 0.988;
      car.wallT = 0.16;
      if (G && G.effects && Math.random() < 0.5) {
        G.effects.sparks.push({
          x: car.x + car.pose.nx * side * 33,
          y: car.y + car.pose.ny * side * 33,
          vx: (Math.random() - 0.5) * 220,
          vy: (Math.random() - 0.5) * 220,
          life: 0.28, max: 0.28
        });
      }
    }
  }

  function cornerCheck(car, G, dt) {
    const grip = G.weather.grip;
    const limit = DG.Track.cornerLimit(car.s, grip, 300);
    if (car.speed > limit) {
      const over = car.speed - limit;
      car.speed -= over * 2.4 * dt;
      const k = car.pose.k;
      if (Math.abs(k) > 0.0004) {
        const outside = -Math.sign(k);
        car.latV += outside * over * 0.22 * dt * 60 * 0.016;
        car.lat += outside * over * 0.018 * dt;
      }
      car.slip = Math.min(1, car.slip + dt * 2.2);
    } else {
      car.slip = Math.max(0, car.slip - dt * 1.6);
    }
  }

  function physicsCommon(car, G, dt) {
    if (car.boostT > 0) car.boostT = Math.max(0, car.boostT - dt);
    car.wallT = Math.max(0, car.wallT - dt);

    const limit = DG.Track.cornerLimit(car.s, G.weather.grip, 300);
    const ts = topSpeed(car, G);
    if (car.throttle > 0) {
      const target = Math.min(ts, car.boostT > 0 ? ts : ts);
      car.speed += CFG.ACCEL * car.throttle * (1 - Math.min(1, car.speed / target)) * dt;
    } else {
      car.speed -= 46 * dt;
    }
    if (car.brake > 0) car.speed -= CFG.BRAKE * car.brake * dt;
    if (car.speed > ts) car.speed -= (car.speed - ts) * 1.6 * dt;
    car.speed = U.clamp(car.speed, 0, 680);

    // Lateral movement, quicker at low speed in the tight sections.
    const steerAuth = 720 * (0.55 + 0.45 * Math.min(1, car.speed / 320));
    car.latV += car.steer * steerAuth * dt;
    car.latV *= Math.exp(-3.0 * dt);
    car.lat += car.latV * dt;

    const z = DG.Track.distanceToHook(car.s);
    car.inBrakeZone = z > 0 && z < 430;

    physicsSlipShift(car, G, dt);
    wallContact(car, G);
    car.lat = U.clamp(car.lat, -MAX_LAT - 26, MAX_LAT + 26);
    cornerCheck(car, G, dt);
    car.s += car.speed * dt;
    updatePose(car);
  }

  // Wet weather makes the car wash wide when it is sliding.
  function physicsSlipShift(car, G, dt) {
    const wet = G.weather.wet;
    if (wet > 0.05) {
      car.lat += car.latV * wet * 0.28 * dt;
    }
  }

  function updatePlayer(car, G, dt, input) {
    car.steer = input.steer;
    if (input.nitro && car.nitro >= 18 && car.boostT <= 0.12) {
      car.nitro = Math.max(0, car.nitro - CFG.NITRO_COST);
      car.boostT = CFG.NITRO_TIME;
      input.nitro = false;
      if (DG.Audio) DG.Audio.nitro();
      G.effects.flash = 0.35;
    }
    car.throttle = input.throttle;
    car.brake = input.brake;
    physicsCommon(car, G, dt);

    if (car.draft) {
      car.nitro = Math.min(CFG.NITRO_MAX, car.nitro + CFG.DRAFT_NITRO_RATE * dt);
    } else {
      car.nitro = Math.min(CFG.NITRO_MAX, car.nitro + 1.6 * dt);
    }

    // Reward a clean, early stop for THE HOOK.
    if (car.inBrakeZone && input.brake > 0) car.perfectBrake = true;
    if (car.perfectBrake && zPastHook(car)) {
      car.perfectBrake = false;
      if (car.speed > 200) {
        car.nitro = Math.min(CFG.NITRO_MAX, car.nitro + 16);
        G.addBanner('PERFECT BRAKE', '+16 NITRO', 'amber', 1.6);
        if (DG.Audio) DG.Audio.beep(660, 0.09, 0.08);
      }
    }
  }

  function zPastHook(car) {
    const z = DG.Track.distanceToHook(car.s);
    return z < -110 && z > -260;
  }

  function updateAI(car, G, dt) {
    const L = DG.Track.length;
    const look = 160 + car.speed * 0.72;
    const kAhead = DG.Track.curvatureAhead(car.s + 20, look);
    const limit = DG.Track.cornerLimit(car.s, G.weather.grip, look);
    const band = G.player ? U.clamp(1 + (G.player.prog - car.prog) / 8000, 0.965, 1.035) : 1;
    let target = Math.min(topSpeed(car, G) * band * 0.985, limit * (0.975 + car.agg * 0.02));
    if (car.boostT > 0) target *= 1.2;

    if (G.startState === 'countdown' || G.startState === 'grid') target = 0;

    // Racing line: hug the inside of the corner ahead.
    let targetLat = 0;
    if (kAhead > 0.00035) {
      const kSign = signedCurvAhead(car.s + 20, look);
      targetLat = Math.sign(kSign) * (MAX_LAT * 0.7);
    } else {
      targetLat = Math.sin(car.s * 0.0011 + car.num) * 20;
    }
    if (car.style === 1) targetLat *= 0.85;

    // Give room to a car directly ahead.
    for (const o of G.cars) {
      if (o === car) continue;
      const d = o.prog - car.prog;
      if (d > 4 && d < 95 && Math.abs(o.lat - car.lat) < 46) {
        targetLat += (car.lat >= o.lat ? 1 : -1) * 52;
      }
    }
    targetLat = U.clamp(targetLat, -MAX_LAT + 8, MAX_LAT - 8);

    const diff = targetLat - car.lat;
    car.steer = U.clamp(diff * 0.055 - car.latV * 0.012, -1, 1);

    if (car.speed < target) {
      car.throttle = 1;
      car.brake = 0;
      car.speed += (30 + car.agg * 16) * dt;
      car.speed += CFG.ACCEL * (1 - Math.min(1, car.speed / Math.max(1, target))) * dt;
    } else if (car.speed > target + 6) {
      car.throttle = 0;
      car.brake = car.speed > target + 55 ? 1 : 0.35;
      car.speed -= (car.brake > 0.5 ? 470 : 120) * dt;
    } else {
      car.throttle = 0.35;
      car.brake = 0;
    }

    physicsCommon(car, G, dt);
    if (car.draft) car.nitro = Math.min(CFG.NITRO_MAX, car.nitro + 10 * dt);

    // AI occasional burst on the straights.
    if (!car.aiNitroT) car.aiNitroT = 2 + Math.random() * 6;
    car.aiNitroT -= dt;
    if (car.aiNitroT <= 0) {
      car.aiNitroT = 5 + Math.random() * 9;
      if (car.nitro > 55 && DG.Track.curvatureAhead(car.s + 20, 260) < 0.0006 && car.speed > 300) {
        car.nitro -= 55;
        car.boostT = 0.9;
      }
    }
  }

  function signedCurvAhead(s, distance) {
    // Curvature sign at the strongest corner point ahead.
    let best = 0, bestK = 0;
    const steps = Math.max(2, Math.min(70, Math.round(distance / DG.Track.STEP)));
    for (let i = 0; i < steps; i++) {
      const idx = Math.floor(((s + i * DG.Track.STEP) % DG.Track.length) / DG.Track.STEP);
      const p = DG.Track.points[idx];
      if (Math.abs(p.k) > bestK) { bestK = Math.abs(p.k); best = p.k; }
    }
    return best;
  }

  // Drafting: close behind a rival on the same line. Also tracks the pass event.
  function updateDraft(G) {
    for (const c of G.cars) {
      c.draft = false;
      c.draftCar = null;
      if (G.startState === 'countdown' || G.startState === 'grid') continue;
      let best = null, bestD = 1e9;
      for (const o of G.cars) {
        if (o === c) continue;
        const d = o.prog - c.prog;
        if (d > 6 && d < 120) {
          const latDiff = Math.abs(o.lat - c.lat);
          if (latDiff < 44 && d < bestD) { bestD = d; best = o; }
        }
      }
      if (best) { c.draft = true; c.draftCar = best; }
    }
  }

  return { create, updatePlayer, updateAI, updatePose, updateDraft, topSpeed, MAX_LAT };
})();
