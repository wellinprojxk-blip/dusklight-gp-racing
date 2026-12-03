// DUSKLIGHT GP - the coastal circuit. A closed Catmull-Rom loop resampled to
// even 4px stations, with curvature, arc length, sectors and race-line helpers.
DG.Track = (function () {
  'use strict';

  const CFG = DG.CFG;

  // Control points in travel order, s = 0 at the finish line. Bottom seaside
  // straight runs east, then the tight right-hand Hook and the long marina
  // bridge straight runs back west into the harbour sweep.
  const CTRL = [
    [1550, 1570],
    [1800, 1572],
    [2150, 1570],
    [2450, 1558],
    [2700, 1550],
    [2900, 1512],
    [3040, 1420],
    [3100, 1288],
    [3068, 1162],
    [2962, 1084],
    [2810, 1054],
    [2600, 1047],
    [2350, 1045],
    [2050, 1044],
    [1720, 1044],
    [1400, 1040],
    [1118, 1034],
    [880, 1014],
    [680, 1074],
    [594, 1214],
    [630, 1374],
    [780, 1504],
    [1000, 1556],
    [1230, 1568],
    [1400, 1570]
  ];

  const STEP = 4;
  const pts = [];
  const curv = [];
  let length = 0;
  let sectors = [];
  let hook = { s0: 0, s1: 0, apexS: 0 };

  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }

  // THE FORK: a second branch from the Hook exit to the west straight.
  // The tunnel cuts through the headland south of the marina bridge.
  const TUNNEL_CTRL_OFF = [
    [2450, 1160],
    [2000, 1300],
    [1580, 1200]
  ];
  let tunnelPts = [];
  let tunnelLength = 0;
  let fork = { forkS: 0, rejoinS: 0 };

  function buildTunnel(forkPose, rejoinPose) {
    const ctrl = [[forkPose.x, forkPose.y]].concat(TUNNEL_CTRL_OFF, [[rejoinPose.x, rejoinPose.y]]);
    const raw = [];
    const n = ctrl.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = ctrl[Math.max(0, i - 1)];
      const p1 = ctrl[i];
      const p2 = ctrl[i + 1];
      const p3 = ctrl[Math.min(n - 1, i + 2)];
      for (let k = 0; k < 40; k++) raw.push(catmull(p0, p1, p2, p3, k / 40));
    }
    raw.push(ctrl[n - 1].slice());
    tunnelPts = [];
    let carry = 0;
    for (let i = 0; i < raw.length - 1; i++) {
      const a = raw[i], b = raw[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const seg = Math.hypot(dx, dy);
      if (seg < 0.0001) continue;
      let d = carry;
      while (d < seg) {
        const t = d / seg;
        tunnelPts.push({ x: a[0] + dx * t, y: a[1] + dy * t, s: 0, tx: 0, ty: 0, nx: 0, ny: 0, angle: 0, k: 0 });
        d += STEP;
      }
      carry = d - seg;
    }
    for (let i = 0; i < tunnelPts.length; i++) {
      const a = tunnelPts[i];
      const b = tunnelPts[Math.min(i + 1, tunnelPts.length - 1)];
      a.s = i * STEP;
      a.tx = b.x - a.x;
      a.ty = b.y - a.y;
      const m = Math.hypot(a.tx, a.ty) || 1;
      a.tx /= m; a.ty /= m;
      a.nx = -a.ty;
      a.ny = a.tx;
      a.angle = Math.atan2(a.ty, a.tx);
    }
    tunnelLength = tunnelPts.length * STEP;
    const rawK = new Array(tunnelPts.length).fill(0);
    for (let i = 0; i < tunnelPts.length; i++) {
      const a = tunnelPts[Math.max(0, i - 2)];
      const b = tunnelPts[Math.min(tunnelPts.length - 1, i + 2)];
      let da = b.angle - a.angle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      rawK[i] = da / (8 * STEP);
    }
    for (let i = 0; i < tunnelPts.length; i++) {
      let sum = 0;
      for (let o = -6; o <= 6; o++) sum += rawK[Math.max(0, Math.min(tunnelPts.length - 1, i + o))];
      tunnelPts[i].k = sum / 13;
    }
  }

  function build() {
    pts.length = 0;
    curv.length = 0;
    const raw = [];
    const n = CTRL.length;
    for (let i = 0; i < n; i++) {
      const p0 = CTRL[(i - 1 + n) % n];
      const p1 = CTRL[i];
      const p2 = CTRL[(i + 1) % n];
      const p3 = CTRL[(i + 2) % n];
      for (let k = 0; k < 40; k++) raw.push(catmull(p0, p1, p2, p3, k / 40));
    }
    // Close the seam.
    raw.push(raw[0].slice());

    // Resample at a fixed spacing.
    let carry = 0;
    for (let i = 0; i < raw.length - 1; i++) {
      const a = raw[i], b = raw[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const seg = Math.hypot(dx, dy);
      if (seg < 0.0001) continue;
      let d = carry;
      while (d < seg) {
        const t = d / seg;
        pts.push({ x: a[0] + dx * t, y: a[1] + dy * t, s: 0, tx: 0, ty: 0, nx: 0, ny: 0, angle: 0, k: 0 });
        d += STEP;
      }
      carry = d - seg;
    }
    // Trim to whole spacing and close exactly.
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      a.s = i * STEP;
      a.tx = b.x - a.x;
      a.ty = b.y - a.y;
      const m = Math.hypot(a.tx, a.ty) || 1;
      a.tx /= m; a.ty /= m;
      a.nx = -a.ty;
      a.ny = a.tx;
      a.angle = Math.atan2(a.ty, a.tx);
    }
    length = pts.length * STEP;

    // Curvature from heading change, smoothed.
    const rawK = new Array(pts.length).fill(0);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i - 2 + pts.length) % pts.length];
      const b = pts[(i + 2) % pts.length];
      let da = b.angle - a.angle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      rawK[i] = da / (8 * STEP);
    }
    for (let i = 0; i < pts.length; i++) {
      let sum = 0;
      for (let o = -6; o <= 6; o++) sum += rawK[(i + o + pts.length) % pts.length];
      curv[i] = sum / 13;
      pts[i].k = curv[i];
    }

    function nearestS(x, y) {
      let best = 0, bd = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const dx = pts[i].x - x, dy = pts[i].y - y;
        const d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
      return best * STEP;
    }

    const tunnelS = nearestS(2205, 1570);
    const hookS = nearestS(2895, 1518);
    const hookExitS = nearestS(2830, 1058);
    const bridgeS = nearestS(2780, 1056);

    hook.s0 = hookS;
    hook.s1 = hookExitS;
    hook.apexS = nearestS(3100, 1225);
    hook.brakeS = hookS - 430;

    sectors = [
      { i: 0, label: CFG.SECTORS[0], start: 0 },
      { i: 1, label: CFG.SECTORS[1], start: tunnelS },
      { i: 2, label: CFG.SECTORS[2], start: hookS },
      { i: 3, label: CFG.SECTORS[3], start: bridgeS }
    ];
    sectors.sort((a, b) => a.start - b.start);

    // THE FORK: branch from the Hook exit back to the west straight.
    fork.forkS = hookExitS;
    fork.rejoinS = nearestS(1200, 1042);
    buildTunnel(poseAt(fork.forkS), poseAt(fork.rejoinS));

    return api;
  }

  function poseAt(s, branch) {
    if (branch === 1 && tunnelPts.length) {
      const v = ((s % length) + length) % length;
      if (v >= fork.forkS && v <= fork.rejoinS) return tunnelPoseAt(s);
    }
    let v = s % length;
    if (v < 0) v += length;
    const f = v / STEP;
    const i = Math.floor(f) % pts.length;
    const j = (i + 1) % pts.length;
    const t = f - Math.floor(f);
    const a = pts[i], b = pts[j];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      angle: a.angle,
      tx: a.tx,
      ty: a.ty,
      nx: a.nx,
      ny: a.ny,
      k: a.k,
      index: i
    };
  }

  // Pose on the tunnel branch: s maps onto the tunnel by fraction of the
  // fork interval, so both branches share one s coordinate (and one lap).
  function tunnelPoseAt(s) {
    let v = s % length;
    if (v < 0) v += length;
    const span = Math.max(1, fork.rejoinS - fork.forkS);
    const f = (v - fork.forkS) / span;
    const fi = (f * tunnelLength) / STEP;
    const i = Math.min(tunnelPts.length - 1, Math.floor(fi));
    const j = Math.min(tunnelPts.length - 1, i + 1);
    const t = fi - Math.floor(fi);
    const a = tunnelPts[i], b = tunnelPts[j];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      angle: a.angle,
      tx: a.tx,
      ty: a.ty,
      nx: a.nx,
      ny: a.ny,
      k: a.k,
      index: i
    };
  }

  function curvatureAhead(s, distance, branch) {
    if (branch === 1 && tunnelPts.length) return tunnelCurvatureAhead(s, distance);
    let maxK = 0;
    const steps = Math.max(2, Math.min(70, Math.round(distance / STEP)));
    for (let i = 0; i < steps; i++) {
      const v = (s + i * STEP) % length;
      const idx = Math.floor(v / STEP) % pts.length;
      const k = Math.abs(pts[idx].k);
      if (k > maxK) maxK = k;
    }
    return maxK;
  }

  function cornerLimit(s, grip, look, branch) {
    if (branch === 1 && tunnelPts.length) {
      const g = Math.max(grip, CFG.FORK.SHELTER_GRIP);
      const k = tunnelCurvatureAhead(s + 24, look || 300);
      if (k < 0.00025) return 9999;
      return Math.sqrt((CFG.CORNER_GRIP * g) / k);
    }
    const k = curvatureAhead(s + 24, look || 300);
    if (k < 0.00025) return 9999;
    return Math.sqrt((CFG.CORNER_GRIP * grip) / k);
  }

  // Strongest tunnel curvature in the window ahead (same shape as
  // curvatureAhead, but walked along the tunnel branch).
  function tunnelCurvatureAhead(s, distance) {
    let v = s % length;
    if (v < 0) v += length;
    const span = Math.max(1, fork.rejoinS - fork.forkS);
    const f0 = (v - fork.forkS) / span;
    const i0 = Math.max(0, Math.floor(f0 * tunnelPts.length));
    const steps = Math.max(2, Math.min(70, Math.round(distance / STEP)));
    let maxK = 0;
    for (let i = 0; i < steps; i++) {
      const idx = Math.min(tunnelPts.length - 1, i0 + i);
      const k = Math.abs(tunnelPts[idx].k);
      if (k > maxK) maxK = k;
    }
    return maxK;
  }

  // Effective grip on a branch: the tunnel is sheltered, so its grip never
  // drops below the shelter floor even in full rain.
  function branchGrip(branch, grip) {
    return branch === 1 ? Math.max(grip, CFG.FORK.SHELTER_GRIP) : grip;
  }

  function sectorAt(s) {
    let v = s % length;
    if (v < 0) v += length;
    // The last stretch of the bottom straight belongs to SEASIDE again.
    if (v > length - 470) return sectors.find((x) => x.i === 0) || sectors[0];
    let out = sectors.find((x) => x.i === 0) || sectors[0];
    let bestStart = -1;
    for (let i = 0; i < sectors.length; i++) {
      if (v >= sectors[i].start && sectors[i].start >= bestStart) {
        bestStart = sectors[i].start;
        out = sectors[i];
      }
    }
    return out;
  }

  function sectorAtDistanceFromHook(s) {
    let d = (hook.apexS - (s % length) + length) % length;
    if (d > length / 2) d -= length;
    return d;
  }

  const api = {
    STEP,
    get length() { return length; },
    get points() { return pts; },
    get sectors() { return sectors; },
    get hook() { return hook; },
    get fork() { return fork; },
    get tunnelPoints() { return tunnelPts; },
    get tunnelLength() { return tunnelLength; },
    build,
    poseAt,
    tunnelPoseAt,
    branchGrip,
    curvatureAhead,
    cornerLimit,
    sectorAt,
    sectorAtDistanceFromHook,
    // Distance in track px from s to the hook apex, signed (negative = passed it).
    distanceToHook(s) { return sectorAtDistanceFromHook(s); }
  };

  return api;
})();
