// DUSKLIGHT GP - global tuning values and the entry list.
window.DG = window.DG || {};

DG.CFG = {
  W: 1280,
  H: 720,
  LAPS: 3,
  CARS: 8,
  TRACK_WIDTH: 202,
  WORLD: { x0: 120, y0: 120, w: 3440, h: 2060 },
  ZOOM: 0.94,
  SPEED_TO_KMH: 0.55,
  KMH_TO_PX: 1 / 0.55,
  PX_PER_M: 2.6,

  // Cornering budget in px/s^2; corner limit = sqrt(CORNER_GRIP * grip / curvature).
  CORNER_GRIP: 500,
  ACCEL: 205,
  BRAKE: 520,
  WALL_BOUNCE: 0.32,

  NITRO_MAX: 100,
  NITRO_START: 34,
  NITRO_COST: 42,
  NITRO_TIME: 1.15,
  NITRO_BOOST: 1.38,
  DRAFT_BOOST: 1.08,
  DRAFT_NITRO_RATE: 21,

  WEATHER: [
    { name: 'CLEAR DUSK', banner: 'CLEAR DUSK - GRIP 100%', grip: 1.0, rain: 0.0, night: 0.0, wet: 0.0 },
    { name: 'RAIN INCOMING', banner: 'RAIN INCOMING - GRIP 82%', grip: 0.82, rain: 0.62, night: 0.22, wet: 0.62 },
    { name: 'RAIN', banner: 'RAIN - GRIP 68% - HEADLIGHTS ON', grip: 0.68, rain: 1.0, night: 0.72, wet: 1.0 }
  ],

  SECTORS: ['01 SEASIDE', '02 TUNNEL', '03 THE HOOK', '04 MARINA BRIDGE'],

  // THE FORK: after THE HOOK the track splits. Branch 0 = MARINA BRIDGE
  // (longer, wider, faster in the dry, but exposed to rain and wind).
  // Branch 1 = TUNNEL CUT (shorter, narrower, sheltered from the rain).
  // Lap 1 dry the bridge wins; Lap 3 full wet the tunnel wins.
  FORK: {
    WIDTH: 138,          // tunnel road width (vs TRACK_WIDTH 202 on the bridge)
    SHELTER_GRIP: 0.88,  // tunnel grip floor in the wet (sheltered from rain)
    TUNNEL_TOP: 0.96,    // tunnel top-speed factor (narrower, twistier)
    BRIDGE_WET_DRAG: 0.12, // bridge top-speed loss at full wet (exposed storm)
    TUNNEL_LAT: 46,      // tunnel lateral limit (narrower walls)
    AI_TUNNEL_WET: 0.72, // AI chance to take the tunnel when wet
    AI_TUNNEL_DRY: 0.25  // AI chance to take the tunnel when dry
  },

  COLORS: {
    ink: '#060814',
    panel: 'rgba(9, 12, 28, 0.78)',
    panelEdge: 'rgba(126, 206, 255, 0.28)',
    amber: '#ffb347',
    amberHot: '#ffd479',
    magenta: '#ff4fa3',
    cyan: '#5fe3ff',
    lime: '#b6ff6a',
    white: '#f4f7ff',
    dim: 'rgba(222, 232, 255, 0.55)',
    yellow: '#ffd633',
    red: '#ff4a4a'
  },

  ROSTER: [
    { id: 'voss',   name: 'VOSS',   num: 3,  color: '#d8233c', accent: '#ff8f9d', trim: '#2a0710', style: 0, skill: 0.985, agg: 0.9 },
    { id: 'onoda',  name: 'ONODA',  num: 11, color: '#18b9c9', accent: '#a8fbff', trim: '#062a30', style: 2, skill: 0.965, agg: 0.7 },
    { id: 'quill',  name: 'QUILL',  num: 5,  color: '#3fbf5a', accent: '#b8ffb0', trim: '#0a2410', style: 1, skill: 0.952, agg: 0.6 },
    { id: 'ikeda',  name: 'IKEDA',  num: 9,  color: '#f07a1e', accent: '#ffd0a0', trim: '#2b1204', style: 3, skill: 0.94,  agg: 0.8 },
    { id: 'marlow', name: 'MARLOW', num: 2,  color: '#3457e0', accent: '#a9c3ff', trim: '#080f2e', style: 1, skill: 0.928, agg: 0.55 },
    { id: 'sable',  name: 'SABLE',  num: 14, color: '#c9ced8', accent: '#ffffff', trim: '#14161c', style: 0, skill: 0.915, agg: 0.65 },
    { id: 'rina',   name: 'RINA',   num: 21, color: '#e035c8', accent: '#ffb7f1', trim: '#2a0626', style: 2, skill: 0.902, agg: 0.75 },
    { id: 'you',    name: 'YOU',    num: 7,  color: '#ffd633', accent: '#fff6c2', trim: '#251c00', style: 3, skill: 1.0,  agg: 1.0, isPlayer: true }
  ]
};

DG.Util = {
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  lerp(a, b, t) { return a + (b - a) * t; },
  smooth(t) { return t * t * (3 - 2 * t); },
  fmtTime(t) {
    if (!isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    const cs = Math.floor((t * 100) % 100);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  },
  fmtGap(t) {
    if (!isFinite(t)) return '--';
    if (t <= 0.001) return '+0.0s';
    return '+' + t.toFixed(1) + 's';
  },
  rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  },
  roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
};
