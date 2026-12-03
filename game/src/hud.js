// DUSKLIGHT GP - race HUD drawn in screen space.
DG.HUD = (function () {
  'use strict';
  const CFG = DG.CFG;
  const U = DG.Util;
  const C = CFG.COLORS;

  const FONT = 'Arial, Helvetica, sans-serif';
  const MONO = 'Consolas, "DejaVu Sans Mono", monospace';

  function txt(ctx, s, x, y, size, color, align, weight, spacing) {
    ctx.font = `${weight || 'bold'} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    if (spacing && ctx.letterSpacing !== undefined) ctx.letterSpacing = spacing + 'px';
    ctx.fillText(s, x, y);
    if (spacing && ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
  }

  function panel(ctx, x, y, w, h, accent) {
    ctx.save();
    ctx.fillStyle = C.panel;
    U.roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = C.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = accent || 'rgba(255, 179, 71, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 12, y);
    ctx.lineTo(x + 54, y);
    ctx.moveTo(x + 12, y);
    ctx.lineTo(x, y + 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 79, 163, 0.45)';
    ctx.beginPath();
    ctx.moveTo(x + w - 12, y + h);
    ctx.lineTo(x + w - 50, y + h);
    ctx.moveTo(x + w - 12, y + h);
    ctx.lineTo(x + w, y + h - 12);
    ctx.stroke();
    ctx.restore();
  }

  function draw(ctx, G) {
    const p = G.player;
    topLeft(ctx, G, p);
    weatherBanner(ctx, G);
    minimap(ctx, G);
    leaderboard(ctx, G);
    speedo(ctx, G, p);
    brakeCallout(ctx, G, p);
    eventBanner(ctx, G);
    startOverlay(ctx, G);
    statusOverlay(ctx, G);
    hint(ctx, G);
  }

  function topLeft(ctx, G, p) {
    const x = 24, y = 20, w = 382, h = 164;
    panel(ctx, x, y, w, h);
    txt(ctx, 'LAP', x + 22, y + 30, 11, C.dim, 'left', 'bold', 3);
    const big = String(Math.max(1, Math.min(p.lap, CFG.LAPS)));
    ctx.save();
    ctx.font = `bold 62px ${FONT}`;
    const bw = ctx.measureText(big).width;
    ctx.restore();
    txt(ctx, big, x + 22, y + 92, 62, C.white);
    txt(ctx, '/' + CFG.LAPS, x + 26 + bw, y + 92, 28, 'rgba(230, 238, 255, 0.5)');

    txt(ctx, 'POSITION', x + 200, y + 30, 11, C.dim, 'left', 'bold', 3);
    const pos = String(p.rank);
    txt(ctx, 'P' + pos, x + 200, y + 82, 40, C.amber);
    ctx.save();
    ctx.font = `bold 40px ${FONT}`;
    const pw = ctx.measureText('P' + pos).width;
    ctx.restore();
    txt(ctx, '/' + CFG.CARS, x + 204 + pw, y + 82, 20, 'rgba(230, 238, 255, 0.5)');

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 108);
    ctx.lineTo(x + w - 20, y + 108);
    ctx.stroke();

    const cols = [
      ['TIME', U.fmtTime(G.raceTime)],
      ['BEST LAP', p.bestLap ? U.fmtTime(p.bestLap) : '--:--.--'],
      ['LAST LAP', p.lastLap ? U.fmtTime(p.lastLap) : '--:--.--']
    ];
    let cx = x + 22;
    for (let i = 0; i < cols.length; i++) {
      txt(ctx, cols[i][0], cx, y + 128, 9, C.dim, 'left', 'bold', 1.5);
      ctx.font = `bold 16px ${MONO}`;
      ctx.fillStyle = i === 0 ? C.white : 'rgba(220, 232, 255, 0.82)';
      ctx.textAlign = 'left';
      ctx.fillText(cols[i][1], cx, y + 149);
      cx += 120;
    }
  }

  function weatherBanner(ctx, G) {
    const w = G.weather;
    const phase = CFG.WEATHER[w.phase] || CFG.WEATHER[0];
    const label = phase.banner;
    ctx.save();
    ctx.font = `bold 15px ${FONT}`;
    const tw = ctx.measureText(label).width;
    ctx.restore();
    const width = Math.max(320, tw + 86);
    const x = 640 - width / 2;
    const y = 18;
    panel(ctx, x, y, width, 48, phase === CFG.WEATHER[0] ? '#ffb347' : '#5fe3ff');

    // Weather glyph.
    const gx = x + 32, gy = y + 24;
    if (w.phase === 0) {
      ctx.fillStyle = '#ffcf6a';
      ctx.beginPath();
      ctx.arc(gx, gy, 8, 0, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 207, 106, 0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(a) * 11, gy + Math.sin(a) * 11);
        ctx.lineTo(gx + Math.cos(a) * 15, gy + Math.sin(a) * 15);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(160, 180, 210, 0.85)';
      ctx.beginPath();
      ctx.arc(gx - 5, gy - 2, 7, 0, 7);
      ctx.arc(gx + 3, gy - 6, 9, 0, 7);
      ctx.arc(gx + 9, gy, 6, 0, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(95, 227, 255, 0.9)';
      for (let i = 0; i < 3; i++) ctx.fillRect(gx - 8 + i * 7, gy + 9, 3, 6);
    }

    txt(ctx, label, x + 54, y + 30, 14, C.white, 'left', 'bold', 0.4);

    // Sector tag.
    const sec = DG.Track.sectorAt(G.player.s);
    const sw = 220;
    const sx = 640 - sw / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 22, 0.82)';
    U.roundRect(ctx, sx, y + 54, sw, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = C.amber;
    ctx.beginPath();
    ctx.arc(sx + 17, y + 67, 4, 0, 7);
    ctx.fill();
    txt(ctx, 'SECTOR ' + sec.label, sx + 28, y + 71, 11, 'rgba(235, 242, 255, 0.88)', 'left', 'bold', 1.2);
    ctx.restore();
  }

  let mapBounds = null;

  function minimap(ctx, G) {
    const x = 958, y = 18, w = 298, h = 196;
    panel(ctx, x, y, w, h, 'rgba(95, 227, 255, 0.75)');
    txt(ctx, 'DUSKLIGHT COAST', x + w / 2, y + 28, 13.5, C.white, 'center', 'bold', 1.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 38);
    ctx.lineTo(x + w - 18, y + 38);
    ctx.stroke();

    const pad = 16;
    const mb = mapBounds || (mapBounds = bounds());
    const mw = w - pad * 2, mh = h - 58;
    const sc = Math.min(mw / mb.w, mh / mb.h);
    const ox = x + w / 2 - (mb.x + mb.w / 2) * sc;
    const oy = y + 46 + mh / 2 - (mb.y + mb.h / 2) * sc;
    const mx = (wx) => wx * sc + ox;
    const my = (wy) => wy * sc + oy;

    // Sector colour segments.
    const secColors = ['#ffb347', '#5fe3ff', '#ff4fa3', '#b6ff6a'];
    const pts = DG.Track.points;
    for (let i = 0; i < pts.length; i += 3) {
      const pt = pts[i];
      const nxt = pts[(i + 3) % pts.length];
      const sec = DG.Track.sectorAt(pt.s);
      ctx.strokeStyle = 'rgba(58, 62, 82, 0.9)';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx(pt.x), my(pt.y));
      ctx.lineTo(mx(nxt.x), my(nxt.y));
      ctx.stroke();
      ctx.strokeStyle = secColors[sec.i];
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(mx(pt.x), my(pt.y));
      ctx.lineTo(mx(nxt.x), my(nxt.y));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // THE FORK: the tunnel branch as a second line, so the split reads.
    const tp = DG.Track.tunnelPoints;
    if (tp.length) {
      ctx.strokeStyle = 'rgba(58, 62, 82, 0.9)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < tp.length; i += 3) {
        const q = tp[i];
        if (i === 0) ctx.moveTo(mx(q.x), my(q.y));
        else ctx.lineTo(mx(q.x), my(q.y));
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffb347';
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i < tp.length; i += 3) {
        const q = tp[i];
        if (i === 0) ctx.moveTo(mx(q.x), my(q.y));
        else ctx.lineTo(mx(q.x), my(q.y));
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      // Fork dot where the two branches split.
      const fp2 = DG.Track.poseAt(DG.Track.fork.forkS);
      ctx.fillStyle = '#ffd633';
      ctx.beginPath();
      ctx.arc(mx(fp2.x), my(fp2.y), 3.5, 0, 7);
      ctx.fill();
      txt(ctx, 'FORK', mx(fp2.x) + 7, my(fp2.y) - 5, 8, 'rgba(255,255,255,0.8)');
    }

    // Finish marker.
    const fp = DG.Track.poseAt(0);
    ctx.save();
    ctx.translate(mx(fp.x), my(fp.y));
    ctx.rotate(fp.angle);
    ctx.fillStyle = '#f4f7ff';
    ctx.fillRect(-2, -6, 4, 12);
    ctx.restore();
    txt(ctx, 'S/F', mx(fp.x) + 8, my(fp.y) + 4, 8, 'rgba(255,255,255,0.7)');

    // Car dots.
    for (const c of G.cars) {
      const cx = mx(c.x), cy = my(c.y);
      if (c.isPlayer) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(c.angle);
        ctx.fillStyle = '#ffd633';
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, 4.5);
        ctx.lineTo(-4, -4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255, 214, 51, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 7.5, 0, 7);
        ctx.stroke();
      } else {
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(cx, cy, 3.4, 0, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Track name footer.
    txt(ctx, '3 LAPS  •  8 CARS  •  STREET CIRCUIT', x + w / 2, y + h - 10, 9, 'rgba(220, 232, 255, 0.4)', 'center', 'bold', 1.2);
  }

  function bounds() {
    const pts = DG.Track.points;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of pts) {
      if (p.x < x0) x0 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.x > x1) x1 = p.x;
      if (p.y > y1) y1 = p.y;
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function leaderboard(ctx, G) {
    const x = 24, w = 306, rowH = 26;
    const h = 22 + 8 * rowH + 10;
    const y = 720 - 24 - h;
    panel(ctx, x, y, w, h, 'rgba(255, 79, 163, 0.7)');
    txt(ctx, 'LEADERBOARD', x + 18, y + 18, 9, C.dim, 'left', 'bold', 2.2);
    txt(ctx, 'GAP', x + w - 18, y + 18, 9, C.dim, 'right', 'bold', 2.2);

    const started = G.raceTime > 0 && G.startState !== 'countdown' && G.startState !== 'grid';
    // Staged shots show a fixed, strictly rising gap sequence: +0.0s, +0.3s, ... +1.4s.
    const shotGaps = [0, 0.3, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4];
    const sorted = G.cars.slice().sort((a, b) => a.rank - b.rank);
    for (let i = 0; i < sorted.length; i++) {
      const car = sorted[i];
      const ry = y + 24 + i * rowH;
      if (car.isPlayer) {
        ctx.fillStyle = 'rgba(255, 214, 51, 0.12)';
        U.roundRect(ctx, x + 8, ry, w - 16, rowH - 2, 4);
        ctx.fill();
        ctx.fillStyle = '#ffd633';
        ctx.fillRect(x + 8, ry, 3, rowH - 2);
      }
      txt(ctx, String(i + 1), x + 20, ry + 18, 12, i === 0 ? C.amberHot : C.dim, 'left');
      // Colour chip + number.
      ctx.fillStyle = car.color;
      U.roundRect(ctx, x + 38, ry + 5, 30, 15, 3);
      ctx.fill();
      txt(ctx, String(car.num), x + 53, ry + 17, 10, '#0a0a10', 'center');
      txt(ctx, car.name, x + 78, ry + 18, 12, car.isPlayer ? '#ffd633' : C.white, 'left', 'bold', 0.4);
      if (car.finished) {
        txt(ctx, 'FIN', x + w - 66, ry + 17, 9, C.cyan, 'right', 'bold', 1);
      }
      const gap = !started
        ? '--'
        : G.shotMode
          ? U.fmtGap(shotGaps[i] || 0)
          : car.rank === 1 ? '+0.0s' : U.fmtGap(car.gap);
      txt(ctx, gap, x + w - 18, ry + 18, 12, 'rgba(226, 238, 255, 0.78)', 'right');
      if (car.draft) {
        ctx.fillStyle = 'rgba(95, 227, 255, 0.8)';
        ctx.beginPath();
        ctx.arc(x + 74, ry + 7, 2.5, 0, 7);
        ctx.fill();
      }
    }
  }

  function speedo(ctx, G, p) {
    const x = 948, y = 540, w = 308, h = 162;
    panel(ctx, x, y, w, h, 'rgba(255, 214, 51, 0.75)');

    // Draft pill above.
    if (p.draft) {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 60, 90, 0.92)';
      U.roundRect(ctx, x + w - 168, y - 34, 168, 26, 13);
      ctx.fill();
      ctx.strokeStyle = 'rgba(95, 227, 255, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      txt(ctx, 'DRAFT +8%', x + w - 152, y - 16, 12, C.cyan, 'left', 'bold', 1.2);
      txt(ctx, 'NITRO', x + w - 14, y - 16, 10, 'rgba(180, 235, 255, 0.7)', 'right');
      ctx.restore();
    }

    const kmh = Math.round(p.speed * CFG.SPEED_TO_KMH);
    txt(ctx, 'SPEED', x + 20, y + 26, 9, C.dim, 'left', 'bold', 2);
    // The unit sits inline after the number, both kept inside the panel's padding, clear of the nitro bar.
    const pad = 30;
    txt(ctx, String(kmh).padStart(3, '0'), x + w - pad - 48, y + 100, 68, C.white, 'right');
    txt(ctx, 'KM/H', x + w - pad - 46, y + 100, 12, 'rgba(255, 214, 51, 0.9)', 'left', 'bold', 1.5);

    // Gear.
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    U.roundRect(ctx, x + 18, y + 36, 68, 64, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    txt(ctx, 'GEAR', x + 52, y + 52, 8, C.dim, 'center', 'bold', 1.5);
    txt(ctx, String(p.gear), x + 52, y + 93, 36, p.boostT > 0 ? C.cyan : C.amberHot, 'center');

    // Nitro bar.
    const bx = x + 18, by = y + 118, bw = w - 36, bh = 18;
    txt(ctx, 'NITRO', bx, y + 112, 8, C.dim, 'left', 'bold', 1.5);
    txt(ctx, p.boostT > 0 ? 'BOOST' : Math.round(p.nitro) + '%', bx + bw, y + 112, 9, p.boostT > 0 ? C.cyan : 'rgba(220, 235, 255, 0.75)', 'right', 'bold', 1);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    U.roundRect(ctx, bx, by, bw, bh, 5);
    ctx.fill();
    const pct = p.nitro / CFG.NITRO_MAX;
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#5fe3ff');
    g.addColorStop(0.6, '#8cf0ff');
    g.addColorStop(1, p.nitro > 84 ? '#ffd633' : '#ff4fa3');
    ctx.fillStyle = g;
    if (pct > 0.01) {
      U.roundRect(ctx, bx + 2, by + 2, Math.max(6, (bw - 4) * pct), bh - 4, 4);
      ctx.fill();
    }
    // Segments.
    ctx.strokeStyle = 'rgba(6, 8, 18, 0.6)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + (bw / 10) * i, by + 2);
      ctx.lineTo(bx + (bw / 10) * i, by + bh - 2);
      ctx.stroke();
    }
  }

  function brakeCallout(ctx, G, p) {
    const d = DG.Track.distanceToHook(p.s);
    if (d < 30 || d > 460) return;
    const x = 26, y = 296, w = 236, h = 84;
    const pulse = 0.7 + Math.sin(G.clock * 9) * 0.3;
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(34, 22, 6, 0.9)';
    U.roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 207, 63, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    txt(ctx, 'BRAKE!', x + 16, y + 34, 30, '#ffcf3f');
    txt(ctx, '180 km/h - 200m', x + 16, y + 56, 14, C.white);
    txt(ctx, Math.max(0, Math.round(d / CFG.PX_PER_M)) + ' m', x + w - 16, y + 74, 16, C.amber, 'right');
    // Distance bar.
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 16, y + 66, w - 80, 4);
    ctx.fillStyle = '#ffcf3f';
    ctx.fillRect(x + 16, y + 66, (w - 80) * U.clamp(d / 460, 0, 1), 4);
    ctx.restore();
  }

  function eventBanner(ctx, G) {
    const b = G.banner;
    if (!b || b.t >= b.dur) return;
    const k = Math.min(1, b.t / 0.22);
    const fade = b.t > b.dur - 0.4 ? (b.dur - b.t) / 0.4 : 1;
    const scale = 1 + (1 - k) * 0.18;
    ctx.save();
    ctx.globalAlpha = Math.min(1, fade) * (0.35 + 0.65 * k);
    ctx.translate(640, 152);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    // Long callouts shrink instead of running into the corner panels.
    let size = 50;
    ctx.font = `bold ${size}px ${FONT}`;
    let tw = ctx.measureText(b.text).width;
    if (tw > 450) {
      size = Math.round((50 * 450) / tw);
      ctx.font = `bold ${size}px ${FONT}`;
      tw = ctx.measureText(b.text).width;
    }
    ctx.strokeStyle = 'rgba(8, 8, 16, 0.55)';
    ctx.lineWidth = 8;
    ctx.strokeText(b.text, 0, 0);
    ctx.fillStyle = b.color || C.white;
    ctx.shadowColor = b.color || C.white;
    ctx.shadowBlur = 22;
    ctx.fillText(b.text, 0, 0);
    ctx.shadowBlur = 0;
    // Side chevrons.
    ctx.strokeStyle = b.color || C.white;
    ctx.lineWidth = 3;
    const off = tw / 2 + 26;
    ctx.beginPath();
    ctx.moveTo(-off - 40, -12); ctx.lineTo(-off, 0); ctx.lineTo(-off - 40, 12);
    ctx.moveTo(off + 40, -12); ctx.lineTo(off, 0); ctx.lineTo(off + 40, 12);
    ctx.stroke();
    if (b.sub) {
      txt(ctx, b.sub, 0, 30, 16, 'rgba(240, 246, 255, 0.9)', 'center', 'bold', 3);
    }
    ctx.restore();
  }

  function startOverlay(ctx, G) {
    if (G.startState !== 'countdown' && G.startState !== 'grid') return;
    const y = 300;
    if (G.startState === 'grid') {
      ctx.save();
      ctx.fillStyle = 'rgba(6, 8, 18, 0.72)';
      U.roundRect(ctx, 420, y - 80, 440, 170, 10);
      ctx.fill();
      txt(ctx, 'STARTING GRID', 640, y - 26, 22, C.white, 'center', 'bold', 5);
      txt(ctx, '3 LAPS  •  8 CARS  •  DUSK', 640, y + 6, 13, C.dim, 'center', 'bold', 2);
      txt(ctx, 'GET READY', 640, y + 52, 28, C.amber, 'center', 'bold', 2);
      ctx.restore();
      return;
    }
    const n = G.countdown > 0 ? Math.ceil(G.countdown) : 0;
    if (G.shotMode) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 10, 22, 0.86)';
      U.roundRect(ctx, 548, 96, 184, 30, 15);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 207, 63, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffcf3f';
      ctx.beginPath();
      ctx.arc(568, 111, 4, 0, 7);
      ctx.fill();
      txt(ctx, 'START LIGHTS  •  LAP 1', 582, 116, 11, '#f0f4ff', 'left', 'bold', 1.2);
      ctx.restore();
      return;
    }
    const label = n > 0 ? String(n) : 'GO!';
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 128px ${FONT}`;
    ctx.fillStyle = n > 0 ? '#ffd633' : '#b6ff6a';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 30;
    ctx.fillText(label, 640, 400);
    ctx.shadowBlur = 0;
    txt(ctx, n > 0 ? 'LIGHTS' : 'LIGHTS OUT', 640, 440, 15, 'rgba(240, 246, 255, 0.85)', 'center', 'bold', 5);
    ctx.restore();
  }

  function statusOverlay(ctx, G) {
    if (G.state === 'paused') {
      ctx.save();
      ctx.fillStyle = 'rgba(5, 6, 14, 0.62)';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.textAlign = 'center';
      txt(ctx, 'PAUSED', 640, 340, 64, C.white, 'center', 'bold', 8);
      txt(ctx, 'P  RESUME     R  RESTART', 640, 384, 14, C.amber, 'center', 'bold', 2);
      ctx.restore();
    }
    if (G.state === 'finished') {
      const p = G.player;
      ctx.save();
      ctx.fillStyle = 'rgba(5, 6, 14, 0.55)';
      ctx.fillRect(0, 0, 1280, 720);
      const x = 400, y = 190, w = 480, h = 340;
      ctx.fillStyle = 'rgba(9, 12, 28, 0.94)';
      U.roundRect(ctx, x, y, w, h, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 214, 51, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      txt(ctx, 'RACE COMPLETE', 640, y + 50, 26, C.amber, 'center', 'bold', 5);
      const place = p.finishRank || p.rank;
      txt(ctx, 'P' + place + ' / ' + CFG.CARS, 640, y + 128, 56, C.white, 'center');
      txt(ctx, place === 1 ? 'WINNER' : place <= 3 ? 'PODIUM' : 'FINISHED', 640, y + 156, 12, C.cyan, 'center', 'bold', 4);
      const rows = [
        ['TOTAL TIME', U.fmtTime(G.raceTime)],
        ['BEST LAP', p.bestLap ? U.fmtTime(p.bestLap) : '--:--.--'],
        ['LAST LAP', p.lastLap ? U.fmtTime(p.lastLap) : '--:--.--']
      ];
      let ry = y + 196;
      for (const [k, v] of rows) {
        txt(ctx, k, 448, ry, 11, C.dim, 'left', 'bold', 1.5);
        ctx.font = `bold 18px ${MONO}`;
        ctx.fillStyle = C.white;
        ctx.textAlign = 'right';
        ctx.fillText(v, 832, ry + 1);
        ry += 32;
      }
      txt(ctx, 'PRESS R TO RACE AGAIN', 640, y + h - 26, 12, 'rgba(220, 232, 255, 0.6)', 'center', 'bold', 3);
      ctx.restore();
    }
  }

  function hint(ctx, G) {
    if (G.state === 'finished' || G.state === 'paused') return;
    ctx.save();
    ctx.globalAlpha = 0.5;
    txt(ctx, 'WASD / ARROWS  DRIVE    •    SPACE  NITRO    •    P  PAUSE    •    R  RESTART', 640, 706, 10, '#dfe8ff', 'center', 'bold', 1.2);
    ctx.restore();
  }

  return { draw, panel, txt };
})();
