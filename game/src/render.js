// DUSKLIGHT GP - world art, cars and atmosphere. The static circuit is baked
// once into an offscreen canvas; cars, light, rain and spray are drawn live.
DG.Render = (function () {
  'use strict';
  const CFG = DG.CFG;
  const U = DG.Util;
  const T = DG.Track;

  let world = null;
  let wctx = null;
  const glows = [];
  const lamps = [];

  function init() {
    buildWorld();
  }

  // ---------------------------------------------------------------- static world

  function buildWorld() {
    const W = CFG.WORLD;
    world = document.createElement('canvas');
    world.width = W.w;
    world.height = W.h;
    wctx = world.getContext('2d');
    const c = wctx;
    c.save();
    c.translate(-W.x0, -W.y0);

    drawSea(c);
    drawLand(c);
    drawCity(c);
    drawMarina(c);
    drawTrack(c);
    drawDecor(c);

    c.restore();
  }

  function drawSea(c) {
    const W = CFG.WORLD;
    const g = c.createLinearGradient(0, 1500, 0, W.y0 + W.h);
    g.addColorStop(0, '#3a2547');
    g.addColorStop(0.35, '#2c1e44');
    g.addColorStop(0.75, '#1c1636');
    g.addColorStop(1, '#120f28');
    c.fillStyle = g;
    c.fillRect(W.x0, W.y0, W.w, W.h);

    // Sunset bloom low in the south west.
    const sun = c.createRadialGradient(520, 2280, 20, 520, 2280, 900);
    sun.addColorStop(0, 'rgba(255, 176, 92, 0.55)');
    sun.addColorStop(0.35, 'rgba(255, 112, 96, 0.22)');
    sun.addColorStop(1, 'rgba(255, 90, 140, 0)');
    c.fillStyle = sun;
    c.fillRect(W.x0, 1450, W.w, W.h - 1330);

    // Reflected sun column on the water.
    c.save();
    c.globalCompositeOperation = 'lighter';
    const rnd = U.rng(913);
    for (let i = 0; i < 160; i++) {
      const y = 1810 + rnd() * 430;
      const spread = 40 + (y - 1810) * 0.7;
      const x = 520 + (rnd() - 0.5) * spread * 2;
      const w = 20 + rnd() * 80;
      c.fillStyle = `rgba(255, 168, 96, ${0.035 + rnd() * 0.09})`;
      c.fillRect(x - w / 2, y, w, 1.6 + rnd() * 2);
    }
    c.restore();

    // Long swell lines.
    c.strokeStyle = 'rgba(150, 190, 255, 0.05)';
    for (let i = 0; i < 26; i++) {
      const y = 1830 + i * 20;
      c.beginPath();
      for (let x = W.x0; x < W.x0 + W.w; x += 40) {
        const yy = y + Math.sin(x * 0.004 + i) * 7;
        if (x === W.x0) c.moveTo(x, yy); else c.lineTo(x, yy);
      }
      c.stroke();
    }
  }

  function coastY(x) {
    return 1802 + Math.sin(x * 0.0022) * 16 + Math.sin(x * 0.0071) * 7;
  }

  function landPath(c) {
    const W = CFG.WORLD;
    c.beginPath();
    c.moveTo(W.x0 - 10, W.y0 - 10);
    c.lineTo(W.x0 + W.w + 10, W.y0 - 10);
    c.lineTo(W.x0 + W.w + 10, coastY(W.x0 + W.w + 10));
    for (let x = W.x0 + W.w; x >= W.x0 - 10; x -= 20) c.lineTo(x, coastY(x));
    c.closePath();
  }

  function drawLand(c) {
    const W = CFG.WORLD;
    landPath(c);
    const g = c.createLinearGradient(0, W.y0, 0, 1800);
    g.addColorStop(0, '#101127');
    g.addColorStop(0.45, '#16172e');
    g.addColorStop(1, '#1c1a30');
    c.fillStyle = g;
    c.fill();

    // City ground texture: dim street grid.
    c.save();
    landPath(c);
    c.clip();
    c.strokeStyle = 'rgba(255, 214, 170, 0.055)';
    c.lineWidth = 12;
    for (let x = W.x0; x < W.x0 + W.w; x += 210) {
      c.beginPath();
      c.moveTo(x, 180);
      c.lineTo(x + 40, 1810);
      c.stroke();
    }
    c.lineWidth = 9;
    for (let y = 220; y < 1810; y += 165) {
      c.beginPath();
      c.moveTo(W.x0, y);
      c.lineTo(W.x0 + W.w, y + 14);
      c.stroke();
    }
    c.restore();

    // Sandy beach along the water.
    c.beginPath();
    c.moveTo(W.x0 - 10, coastY(W.x0 - 10));
    for (let x = W.x0; x <= W.x0 + W.w; x += 20) c.lineTo(x, coastY(x));
    c.lineTo(W.x0 + W.w, coastY(W.x0 + W.w) - 42);
    for (let x = W.x0 + W.w; x >= W.x0 - 10; x -= 20) c.lineTo(x, coastY(x) - 42);
    c.closePath();
    c.fillStyle = '#40364a';
    c.fill();
    c.strokeStyle = 'rgba(255, 174, 108, 0.35)';
    c.lineWidth = 4;
    c.beginPath();
    for (let x = W.x0; x <= W.x0 + W.w; x += 20) {
      const yy = coastY(x) - 42;
      if (x === W.x0) c.moveTo(x, yy); else c.lineTo(x, yy);
    }
    c.stroke();

    // Surf.
    c.strokeStyle = 'rgba(240, 236, 255, 0.20)';
    c.lineWidth = 6;
    c.beginPath();
    for (let x = W.x0; x <= W.x0 + W.w; x += 18) {
      const yy = coastY(x) + 8 + Math.sin(x * 0.02) * 3;
      if (x === W.x0) c.moveTo(x, yy); else c.lineTo(x, yy);
    }
    c.stroke();
  }

  function drawBuilding(c, b) {
    const { x, y, w, h } = b;
    c.fillStyle = '#0b0c18';
    c.fillRect(x + 8, y + 10, w, h);
    c.fillStyle = b.roof || '#191a2c';
    c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    c.lineWidth = 2;
    c.strokeRect(x + 1, y + 1, w - 2, h - 2);

    // Roof plant and vents.
    c.fillStyle = 'rgba(0,0,0,0.30)';
    c.fillRect(x + w * 0.12, y + h * 0.14, w * 0.22, h * 0.24);
    c.fillRect(x + w * 0.62, y + h * 0.58, w * 0.24, h * 0.2);
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.strokeRect(x + w * 0.42, y + h * 0.2, w * 0.16, h * 0.16);

    // Window lights on the roof edges read as a lit skyline at dusk.
    const rnd = U.rng(Math.floor(x * 7 + y * 3 + w));
    c.fillStyle = 'rgba(255, 196, 120, 0.5)';
    for (let i = 0; i < 7; i++) {
      const wx = x + 8 + rnd() * (w - 40);
      c.fillRect(wx, y + 4, 10 + rnd() * 14, 5);
    }
    c.fillStyle = 'rgba(120, 210, 255, 0.35)';
    for (let i = 0; i < 5; i++) {
      const wy = y + 12 + rnd() * (h - 30);
      c.fillRect(x + w - 6, wy, 4, 9 + rnd() * 12);
    }

    if (b.sign) {
      const sw = Math.min(w * 0.62, b.sign.length * 19 + 26);
      const sx = x + w * 0.5 - sw / 2;
      const sy = y + h * 0.42;
      c.fillStyle = 'rgba(6, 6, 14, 0.92)';
      U.roundRect(c, sx, sy, sw, 34, 4);
      c.fill();
      c.strokeStyle = b.sc;
      c.lineWidth = 2;
      c.stroke();
      c.save();
      c.shadowColor = b.sc;
      c.shadowBlur = 18;
      c.fillStyle = b.sc;
      c.font = 'bold 19px Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(b.sign, sx + sw / 2, sy + 18);
      c.restore();
      glows.push({ x: sx + sw / 2, y: sy + 17, r: 78, color: b.sc, a: 0.22 });
    }
  }

  function drawCity(c) {
    const B = [
      { x: 760, y: 250, w: 300, h: 190, sign: 'DUSKLIGHT', sc: '#ff4fa3' },
      { x: 1120, y: 320, w: 210, h: 150 },
      { x: 1390, y: 230, w: 280, h: 210, sign: 'GP', sc: '#ffb347' },
      { x: 1740, y: 300, w: 200, h: 150 },
      { x: 2020, y: 240, w: 250, h: 200, sign: 'MARINA', sc: '#5fe3ff' },
      { x: 2350, y: 320, w: 200, h: 150 },
      { x: 2620, y: 250, w: 300, h: 200, sign: 'HOTEL', sc: '#ff4fa3' },
      { x: 2990, y: 310, w: 230, h: 170 },
      { x: 3220, y: 470, w: 180, h: 150, sign: 'NEON', sc: '#b6ff6a' },
      { x: 940, y: 560, w: 240, h: 130 },
      { x: 1240, y: 600, w: 190, h: 110 },
      { x: 2600, y: 590, w: 200, h: 120, sign: 'DOCK 4', sc: '#ffb347' },
      { x: 3010, y: 690, w: 220, h: 130 },
      // Infield service buildings.
      { x: 900, y: 1240, w: 250, h: 120, sign: 'NEON', sc: '#ff4fa3' },
      { x: 2050, y: 1290, w: 190, h: 100, sign: 'FUEL', sc: '#b6ff6a' },
      { x: 2300, y: 1330, w: 130, h: 90 }
    ];
    for (const b of B) drawBuilding(c, b);
  }

  function drawMarina(c) {
    // Basin.
    c.save();
    c.beginPath();
    c.moveTo(1640, 712);
    c.lineTo(2560, 712);
    c.quadraticCurveTo(2596, 712, 2596, 748);
    c.lineTo(2596, 986);
    c.quadraticCurveTo(2596, 1010, 2560, 1010);
    c.lineTo(1666, 1010);
    c.quadraticCurveTo(1626, 1010, 1626, 980);
    c.lineTo(1626, 744);
    c.quadraticCurveTo(1626, 712, 1640, 712);
    c.closePath();
    const g = c.createLinearGradient(0, 700, 0, 1020);
    g.addColorStop(0, '#1f2b4a');
    g.addColorStop(1, '#172038');
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(150, 200, 255, 0.18)';
    c.lineWidth = 3;
    c.stroke();

    // Docks.
    c.fillStyle = '#3a3226';
    for (let i = 0; i < 5; i++) {
      const dx = 1720 + i * 160;
      c.fillRect(dx, 715, 42, 120);
      c.fillStyle = '#4a3f2e';
      c.fillRect(dx, 715, 42, 10);
      c.fillStyle = '#3a3226';
    }
    // Boats.
    for (let i = 0; i < 5; i++) {
      const bx = 1790 + i * 160;
      const by = 790 + (i % 2) * 70;
      c.save();
      c.translate(bx, by);
      c.fillStyle = 'rgba(240, 242, 255, 0.85)';
      c.beginPath();
      c.ellipse(0, 0, 34, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#cfd6e8';
      c.beginPath();
      c.moveTo(-2, 0); c.lineTo(2, -26); c.lineTo(10, -2); c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.5)';
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(2, -26); c.lineTo(2, 2); c.stroke();
      c.fillStyle = '#ffcf7a';
      c.beginPath(); c.arc(2, -27, 2.4, 0, 7); c.fill();
      c.restore();
    }
    // Canal under the bridge straight, ending in a small turning basin.
    c.beginPath();
    c.moveTo(2452, 1000);
    c.lineTo(2452, 1180);
    c.quadraticCurveTo(2452, 1230, 2500, 1230);
    c.lineTo(2545, 1230);
    c.quadraticCurveTo(2592, 1230, 2592, 1180);
    c.lineTo(2592, 1000);
    c.closePath();
    c.fillStyle = '#192238';
    c.fill();
    c.strokeStyle = 'rgba(150, 200, 255, 0.16)';
    c.stroke();

    // Moonlit specks.
    const rnd = U.rng(2033);
    c.fillStyle = 'rgba(190, 225, 255, 0.30)';
    for (let i = 0; i < 40; i++) {
      const x = 1640 + rnd() * 930;
      const y = 730 + rnd() * 260;
      c.fillRect(x, y, 8 + rnd() * 14, 1);
    }
    c.fillStyle = '#ffcf7a';
    c.font = 'bold 12px Arial, sans-serif';
    c.textAlign = 'left';
    c.fillText('MARINA', 1660, 705);
    c.restore();
  }

  // ---------------------------------------------------------------- track

  function pathOfPoints(c) {
    const p = T.points;
    c.beginPath();
    c.moveTo(p[0].x, p[0].y);
    for (let i = 1; i < p.length; i++) c.lineTo(p[i].x, p[i].y);
    c.closePath();
  }

  function drawTrack(c) {
    const TW = CFG.TRACK_WIDTH;
    const p = T.points;

    // Drop shadow / shoulder.
    pathOfPoints(c);
    c.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    c.lineWidth = TW + 46;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.save();
    c.translate(8, 12);
    c.stroke();
    c.restore();

    // Gravel traps at the Hook and the harbour sweep.
    drawGravel(c, T.poseAt(T.hook.apexS), 190, TW / 2 + 60);
    drawGravel(c, T.poseAt(T.length - 600), 150, TW / 2 + 55);

    // Curbs.
    pathOfPoints(c);
    c.strokeStyle = '#b8b0a2';
    c.lineWidth = TW + 26;
    c.stroke();
    curbs(c);

    // Asphalt.
    pathOfPoints(c);
    c.strokeStyle = '#2b2b36';
    c.lineWidth = TW;
    c.stroke();

    // Asphalt mottling, clipped to the road.
    c.save();
    pathOfPoints(c);
    c.lineWidth = TW;
    c.strokeStyle = 'rgba(0,0,0,0)';
    c.stroke();
    c.clip();
    const rnd = U.rng(777);
    for (let i = 0; i < 900; i++) {
      const q = p[Math.floor(rnd() * p.length)];
      const off = (rnd() - 0.5) * TW;
      c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.06)';
      c.fillRect(q.x + q.nx * off, q.y + q.ny * off, 3 + rnd() * 22, 2 + rnd() * 7);
    }
    // Rubbered-in racing line.
    c.strokeStyle = 'rgba(10, 10, 14, 0.20)';
    c.lineWidth = 56;
    pathOfPoints(c);
    c.stroke();
    c.restore();

    // Edge lines.
    pathOfPoints(c);
    c.strokeStyle = 'rgba(240, 236, 220, 0.72)';
    c.lineWidth = TW - 14;
    c.stroke();
    pathOfPoints(c);
    c.strokeStyle = '#2b2b36';
    c.lineWidth = TW - 24;
    c.stroke();

    // Centre dashes.
    c.save();
    c.setLineDash([26, 34]);
    c.lineDashOffset = 0;
    pathOfPoints(c);
    c.strokeStyle = 'rgba(255, 236, 176, 0.42)';
    c.lineWidth = 4;
    c.stroke();
    c.restore();

    drawSkids(c);
    drawStartLine(c);
    drawPaintedText(c);
  }

  function curbs(c) {
    const TW = CFG.TRACK_WIDTH;
    const p = T.points;
    const step = 6; // points per stripe (~24px)
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < p.length; i += step) {
        const a = p[i];
        const b = p[(i + step) % p.length];
        const outer = TW / 2 + 2;
        const inner = TW / 2 + 15;
        const ax = a.x + a.nx * side * inner, ay = a.y + a.ny * side * inner;
        const bx = b.x + b.nx * side * inner, by = b.y + b.ny * side * inner;
        const cx = b.x + b.nx * side * outer, cy = b.y + b.ny * side * outer;
        const dx = a.x + a.nx * side * outer, dy = a.y + a.ny * side * outer;
        c.beginPath();
        c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(cx, cy); c.lineTo(dx, dy); c.closePath();
        c.fillStyle = (Math.floor(i / step) % 2 === 0) ? '#d8d2c4' : '#a63a44';
        c.fill();
      }
    }
  }

  function drawGravel(c, pose, len, offset) {
    c.save();
    c.translate(pose.x, pose.y);
    c.rotate(pose.angle);
    c.fillStyle = 'rgba(120, 108, 100, 0.5)';
    c.beginPath();
    c.ellipse(-len * 0.35, 0, len, offset, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawSkids(c) {
    const h = T.hook;
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      for (let k = 0; k < 70; k++) {
        const s = h.s0 - 250 + k * 9 + i * 12;
        const pose = T.poseAt(s);
        const lat = -40 + (i % 3) * 22 + Math.sin(k * 0.2 + i) * 8;
        const x = pose.x + pose.nx * lat, y = pose.y + pose.ny * lat;
        if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.strokeStyle = 'rgba(12, 10, 16, 0.22)';
      c.lineWidth = 6;
      c.stroke();
    }
  }

  function drawStartLine(c) {
    const pose = T.poseAt(0);
    const TW = CFG.TRACK_WIDTH;
    c.save();
    c.translate(pose.x, pose.y);
    c.rotate(pose.angle);
    const cols = 10;
    const cw = TW / cols;
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < cols; i++) {
        c.fillStyle = (i + row) % 2 === 0 ? '#f2efe6' : '#16161d';
        c.fillRect(-14 + row * 14, -TW / 2 + i * cw, 14, cw);
      }
    }
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.font = 'bold 13px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('START / FINISH', 0, -TW / 2 - 12);
    c.restore();
  }

  function drawPaintedText(c) {
    const TW = CFG.TRACK_WIDTH;
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';

    // FINISH painted on the asphalt just before the line.
    const pose = T.poseAt(T.length - 250);
    c.save();
    c.translate(pose.x, pose.y);
    c.rotate(pose.angle);
    c.fillStyle = 'rgba(238, 236, 226, 0.5)';
    c.font = 'bold 56px Arial, sans-serif';
    c.save();
    c.scale(0.72, 1);
    c.fillText('FINISH', 0, 0);
    c.restore();
    c.fillStyle = 'rgba(255, 214, 51, 0.55)';
    c.font = 'bold 15px Arial, sans-serif';
    c.fillText('DUSKLIGHT GP', 0, -44);
    c.restore();

    // Sector names painted on the tarmac.
    const names = [
      [0.055, 'SEASIDE'],
      [0.33, 'TUNNEL'],
      [0.60, 'THE HOOK'],
      [0.80, 'MARINA']
    ];
    for (const [f, label] of names) {
      const q = T.poseAt(T.length * f);
      c.save();
      c.translate(q.x, q.y);
      c.rotate(q.angle);
      c.fillStyle = 'rgba(230, 228, 220, 0.10)';
      c.font = 'bold 34px Arial, sans-serif';
      c.save();
      c.scale(1.5, 1);
      c.fillText(label, 0, 0);
      c.restore();
      c.restore();
    }
    c.restore();
  }

  function drawDecor(c) {
    drawGrandstand(c);
    drawGantry(c);
    drawTunnelWalls(c);
    drawBridge(c);
    drawForkTunnel(c);
    drawBarriers(c);
    drawSectorBoards(c);
    drawBrakeBoard(c);
    drawPalms(c);
    drawLampPosts(c);
    drawPier(c);
    drawBillboards(c);
  }

  function pathOfTunnelPoints(c) {
    const tp = T.tunnelPoints;
    c.beginPath();
    for (let i = 0; i < tp.length; i++) {
      const q = tp[i];
      if (i === 0) c.moveTo(q.x, q.y);
      else c.lineTo(q.x, q.y);
    }
  }

  // THE FORK: the tunnel branch road, a darker walled cut through the
  // headland south of the marina bridge. No roof: the cars stay visible.
  function drawForkTunnel(c) {
    const TW = CFG.FORK.WIDTH;
    const tp = T.tunnelPoints;
    if (!tp.length) return;
    // Shoulder.
    pathOfTunnelPoints(c);
    c.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    c.lineWidth = TW + 30;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.save();
    c.translate(6, 9);
    c.stroke();
    c.restore();
    // Dark rock walls on both edges (the cut).
    pathOfTunnelPoints(c);
    c.strokeStyle = '#171a26';
    c.lineWidth = TW + 18;
    c.stroke();
    // Asphalt, slightly lighter than the open road so the cut reads at night.
    pathOfTunnelPoints(c);
    c.strokeStyle = '#2b2b38';
    c.lineWidth = TW;
    c.stroke();
    // Edge lines.
    pathOfTunnelPoints(c);
    c.strokeStyle = 'rgba(240, 236, 220, 0.75)';
    c.lineWidth = TW - 12;
    c.stroke();
    pathOfTunnelPoints(c);
    c.strokeStyle = '#2b2b38';
    c.lineWidth = TW - 20;
    c.stroke();
    // Centre dashes.
    c.save();
    c.setLineDash([22, 30]);
    pathOfTunnelPoints(c);
    c.strokeStyle = 'rgba(255, 236, 176, 0.5)';
    c.lineWidth = 4;
    c.stroke();
    c.restore();
    // Portal frames where the cut opens at the fork and the rejoin.
    for (const s of [T.fork.forkS, T.fork.rejoinS]) {
      const pose = T.poseAt(s);
      c.save();
      c.translate(pose.x, pose.y);
      c.rotate(pose.angle);
      c.fillStyle = '#3a3f52';
      c.fillRect(-8, -TW / 2 - 14, 16, TW + 28);
      c.fillStyle = '#ffd479';
      c.fillRect(-8, -TW / 2 - 14, 16, 5);
      c.fillRect(-8, TW / 2 + 9, 16, 5);
      c.restore();
    }
  }

  function neonBillboard(c, x, y, w, h, title, sub, color, tilt) {
    c.save();
    c.translate(x, y);
    if (tilt) c.rotate(tilt);
    c.fillStyle = '#15121f';
    c.fillRect(-w / 2 + 7, -h / 2 + 9, w, h);
    c.fillStyle = 'rgba(10, 8, 18, 0.96)';
    c.fillRect(-w / 2, -h / 2, w, h);
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.strokeRect(-w / 2, -h / 2, w, h);
    c.save();
    c.shadowColor = color;
    c.shadowBlur = 22;
    c.fillStyle = color;
    c.font = `bold ${Math.round(h * 0.42)}px Arial, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(title, 0, sub ? -h * 0.1 : 0);
    if (sub) {
      c.fillStyle = 'rgba(245, 248, 255, 0.92)';
      c.font = `bold ${Math.round(h * 0.17)}px Arial, sans-serif`;
      c.fillText(sub, 0, h * 0.27);
    }
    c.restore();
    // Posts.
    c.fillStyle = '#0c0d16';
    c.fillRect(-w * 0.4, h / 2, 7, 40);
    c.fillRect(w * 0.4 - 7, h / 2, 7, 40);
    c.restore();
    glows.push({ x, y, r: Math.max(w, h) * 0.9, color, a: 0.28 });
  }

  function drawBillboards(c) {
    // Placed to stay clear of the HUD panels the screenshots show over them.
    neonBillboard(c, 3282, 1180, 232, 78, 'THE HOOK', 'TURN 03  •  180', '#ff4fa3');
    neonBillboard(c, 1500, 1400, 250, 74, 'DUSKLIGHT', 'COAST  •  GP  •  3 LAPS', '#ffcf3f');
    neonBillboard(c, 2880, 1150, 190, 66, 'MARINA', 'BRIDGE 04', '#5fe3ff');
    neonBillboard(c, 1420, 1700, 200, 58, 'SEASIDE', 'SECTOR 01', '#b6ff6a', -0.03);
  }

  function drawGrandstand(c) {
    // Main grandstand on the sea side of the finish straight.
    const x = 1180, y = 1688, w = 720, h = 84;
    c.fillStyle = '#0b0d18';
    c.fillRect(x + 6, y + 8, w, h);
    c.fillStyle = '#23243a';
    c.fillRect(x, y, w, h);
    // Roof ribs.
    c.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    c.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.moveTo(x + i * (w / 16), y);
      c.lineTo(x + i * (w / 16) + 6, y + h);
      c.stroke();
    }
    // Crowd.
    const rnd = U.rng(5150);
    const palette = ['#ffd633', '#ff4fa3', '#5fe3ff', '#f4f7ff', '#b6ff6a', '#ffb347'];
    for (let i = 0; i < 260; i++) {
      c.fillStyle = palette[Math.floor(rnd() * palette.length)];
      c.globalAlpha = 0.55 + rnd() * 0.4;
      c.fillRect(x + 8 + rnd() * (w - 16), y + 10 + rnd() * (h - 24), 3.4, 3.4);
    }
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    c.lineWidth = 3;
    c.strokeRect(x, y, w, h);
    c.fillStyle = '#0a0c16';
    c.fillRect(x, y + h, w, 22);
    c.fillStyle = '#ffb347';
    c.font = 'bold 15px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('DUSKLIGHT GRANDSTAND', x + w / 2, y + h + 16);
    glows.push({ x: x + w / 2, y: y + 40, r: 220, color: '#ffb347', a: 0.08 });

    // Pit wall with team neon.
    c.fillStyle = '#181a28';
    c.fillRect(1230, 1508, 780, 22);
    for (let i = 0; i < 7; i++) {
      c.fillStyle = ['#ff4fa3', '#5fe3ff', '#ffb347', '#b6ff6a'][i % 4];
      c.globalAlpha = 0.35;
      c.fillRect(1240 + i * 108, 1509, 48, 4);
      c.globalAlpha = 1;
    }
  }

  function drawGantry(c) {
    const pose = T.poseAt(170);
    const TW = CFG.TRACK_WIDTH;
    c.save();
    c.translate(pose.x, pose.y);
    c.rotate(pose.angle);
    c.fillStyle = '#0c0e18';
    c.fillRect(-16, -TW / 2 - 104, 32, TW + 208);
    c.fillStyle = '#22243a';
    c.fillRect(-8, -TW / 2 - 104, 16, TW + 208);
    c.fillStyle = '#0a0c14';
    c.fillRect(-26, -TW / 2 - 104, 52, 40);
    c.fillRect(-26, TW / 2 + 64, 52, 40);
    // Beam across the track.
    c.fillStyle = '#141622';
    c.fillRect(-33, -TW / 2 - 64, 66, TW + 128);
    c.strokeStyle = 'rgba(255, 214, 51, 0.4)';
    c.lineWidth = 2;
    c.strokeRect(-33, -TW / 2 - 64, 66, TW + 128);
    c.save();
    c.rotate(-pose.angle);
    c.fillStyle = '#f7f3e8';
    c.font = 'bold 18px Arial, sans-serif';
    c.textAlign = 'center';
    c.save();
    c.scale(0.75, 1);
    c.fillText('DUSKLIGHT GP', 0, -TW / 2 - 36);
    c.restore();
    c.restore();
    // Start light pods.
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#0a0a10';
      c.beginPath();
      c.arc(-4, -58 + i * 28, 8, 0, 7);
      c.fill();
    }
    c.restore();
  }

  function drawTunnelWalls(c) {
    const y0 = 1442, y1 = 1698, x0 = 2156, x1 = 2568;
    c.fillStyle = '#1a1a26';
    c.fillRect(x0, y0, x1 - x0, 26);
    c.fillRect(x0, y1 - 26, x1 - x0, 26);
    c.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    c.lineWidth = 2;
    for (let x = x0 + 18; x < x1; x += 34) {
      c.beginPath();
      c.moveTo(x, y0);
      c.lineTo(x, y0 + 26);
      c.moveTo(x, y1 - 26);
      c.lineTo(x, y1);
      c.stroke();
    }
    // Portal frames.
    for (const px of [x0, x1]) {
      c.fillStyle = '#262634';
      c.fillRect(px - 22, y0 - 14, 44, 122);
      c.fillRect(px - 22, y1 - 108, 44, 122);
      c.fillStyle = '#0d0e18';
      c.fillRect(px - 14, y0 + 12, 28, 86);
      c.fillRect(px - 14, y1 - 98, 28, 86);
    }
    // Signage.
    c.save();
    c.fillStyle = 'rgba(8, 10, 18, 0.9)';
    c.fillRect(x0 + 24, y0 - 44, 180, 34);
    c.strokeStyle = '#5fe3ff';
    c.lineWidth = 2;
    c.strokeRect(x0 + 24, y0 - 44, 180, 34);
    c.fillStyle = '#5fe3ff';
    c.font = 'bold 17px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('TUNNEL 02', x0 + 114, y0 - 21);
    c.restore();
    glows.push({ x: x0 + 114, y: y0 - 27, r: 120, color: '#5fe3ff', a: 0.25 });
  }

  function drawBridge(c) {
    // Bridge railings where the marina canal passes under the back straight.
    const TW = CFG.TRACK_WIDTH;
    const s0 = T.poseAt(T.length * 0.67);
    c.save();
    // Bridge deck shadow lines ahead of/behind the road.
    const x0 = 2440, x1 = 2610, y = 1045;
    c.fillStyle = 'rgba(0, 0, 0, 0.35)';
    c.fillRect(x0, y - TW / 2 - 14, x1 - x0, 12);
    c.fillRect(x0, y + TW / 2 + 2, x1 - x0, 12);
    c.strokeStyle = '#9fb6c9';
    c.lineWidth = 3;
    for (let x = x0; x <= x1; x += 22) {
      c.beginPath();
      c.moveTo(x, y - TW / 2 - 12);
      c.lineTo(x, y - TW / 2 + 4);
      c.moveTo(x, y + TW / 2 - 4);
      c.lineTo(x, y + TW / 2 + 12);
      c.stroke();
    }
    c.strokeStyle = '#cfe6f5';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x0, y - TW / 2 - 12); c.lineTo(x1, y - TW / 2 - 12);
    c.moveTo(x0, y + TW / 2 + 12); c.lineTo(x1, y + TW / 2 + 12);
    c.stroke();
    c.fillStyle = '#ffb347';
    c.font = 'bold 13px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('MARINA BRIDGE', (x0 + x1) / 2, y - TW / 2 - 26);
    c.restore();
    glows.push({ x: (x0 + x1) / 2, y: y - TW / 2 - 20, r: 100, color: '#ffb347', a: 0.16 });
  }

  function drawBarriers(c) {
    const p = T.points;
    const TW = CFG.TRACK_WIDTH;
    // Neon barrier blocks around the outside of the Hook.
    for (let i = 0; i < p.length; i += 26) {
      const a = p[i];
      const outer = TW / 2 + 34;
      const x = a.x + a.nx * -outer, y = a.y + a.ny * -outer;
      const s = T.poseAt(i * T.STEP);
      c.save();
      c.translate(x, y);
      c.rotate(s.angle);
      c.fillStyle = '#d9d3c4';
      c.fillRect(-9, -5, 18, 10);
      c.fillStyle = '#a63a44';
      c.fillRect(-3, -5, 6, 10);
      c.restore();
    }
    // Tyre stacks at the Hook.
    for (let i = 0; i < 18; i++) {
      const pose = T.poseAt(T.hook.apexS + 60 + i * 11);
      const x = pose.x + pose.nx * -(TW / 2 + 48) + (i % 3) * 9;
      const y = pose.y + pose.ny * -(TW / 2 + 48) + (i % 2) * 8;
      c.fillStyle = '#111018';
      c.beginPath();
      c.arc(x, y, 8, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.14)';
      c.lineWidth = 1.5;
      c.stroke();
    }
  }

  function board(c, x, y, w, h, title, sub, color) {
    c.save();
    c.fillStyle = 'rgba(8, 9, 16, 0.92)';
    U.roundRect(c, x - w / 2, y - h / 2, w, h, 5);
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 2.5;
    c.stroke();
    c.fillStyle = color;
    c.font = 'bold 21px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(title, x, y - (sub ? 11 : 0));
    if (sub) {
      c.fillStyle = '#f4f7ff';
      c.font = 'bold 14px Arial, sans-serif';
      c.fillText(sub, x, y + 14);
    }
    c.restore();
  }

  function drawSectorBoards(c) {
    const TW = CFG.TRACK_WIDTH;
    const spots = [
      { s: 250, lat: -TW / 2 - 66, dx: -100, color: '#ffb347' },
      { s: T.sectors[1].start + 40, lat: -TW / 2 - 64, dx: -25, color: '#5fe3ff' },
      { s: T.hook.s0 + 40, lat: -TW / 2 - 76, dy: -105, color: '#ff4fa3' },
      { s: T.sectors[3].start + 30, lat: TW / 2 + 70, dx: -140, color: '#b6ff6a' }
    ];
    for (const spot of spots) {
      const pose = T.poseAt(spot.s);
      const x = pose.x + pose.nx * spot.lat + (spot.dx || 0);
      const y = pose.y + pose.ny * spot.lat + (spot.dy || 0);
      const label = T.sectorAt(spot.s).label;
      board(c, x, y, 172, 48, label, '', spot.color);
      glows.push({ x, y, r: 90, color: spot.color, a: 0.22 });
    }
  }

  function drawBrakeBoard(c) {
    const pose = T.poseAt(T.hook.brakeS);
    const TW = CFG.TRACK_WIDTH;
    const x = pose.x + pose.nx * -(TW / 2 + 90);
    const y = pose.y + pose.ny * -(TW / 2 + 90);
    c.save();
    c.fillStyle = '#2a2c3a';
    c.fillRect(x - 4, y + 24, 8, 44);
    c.fillStyle = '#0b0c12';
    c.fillRect(x - 108, y - 34, 216, 68);
    c.strokeStyle = '#ffcf3f';
    c.lineWidth = 3;
    c.strokeRect(x - 108, y - 34, 216, 68);
    c.fillStyle = '#ffcf3f';
    c.font = 'bold 36px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('BRAKE!', x, y + 2);
    c.fillStyle = '#f4f7ff';
    c.font = 'bold 17px Arial, sans-serif';
    c.fillText('180 km/h - 200m', x, y + 25);
    c.restore();
    glows.push({ x, y, r: 110, color: '#ffcf3f', a: 0.18 });
  }

  function drawPalms(c) {
    const rnd = U.rng(1199);
    const spots = [];
    for (let x = 560; x < 2850; x += 150) spots.push({ x: x + rnd() * 20, y: 1782 + rnd() * 8, r: 1 + rnd() * 0.3 });
    for (let x = 700; x < 1400; x += 155) spots.push({ x, y: 930 + rnd() * 30, r: 0.85 });
    for (let x = 2700; x < 3300; x += 150) spots.push({ x, y: 900 + rnd() * 40, r: 0.9 });
    for (const p of spots) {
      c.save();
      c.translate(p.x, p.y);
      c.scale(p.r, p.r);
      c.fillStyle = 'rgba(0,0,0,0.35)';
      c.beginPath();
      c.ellipse(10, 8, 30, 12, 0, 0, 7);
      c.fill();
      c.strokeStyle = '#3d3a2a';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(0, 4);
      c.lineTo(-2, -18);
      c.stroke();
      for (let a = 0; a < 7; a++) {
        const ang = (a / 7) * Math.PI * 2;
        c.strokeStyle = '#1f3a30';
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(-2, -18);
        c.quadraticCurveTo(Math.cos(ang) * 20, -26 + Math.sin(ang) * 8, Math.cos(ang) * 34, -16 + Math.sin(ang) * 22);
        c.stroke();
      }
      c.restore();
    }
  }

  function drawLampPosts(c) {
    for (let i = 0; i < 26; i++) {
      const s = (i / 26) * T.length;
      const pose = T.poseAt(s);
      const side = i % 2 === 0 ? 1 : -1;
      const lat = side * (CFG.TRACK_WIDTH / 2 + 44);
      const x = pose.x + pose.nx * lat;
      const y = pose.y + pose.ny * lat;
      c.fillStyle = '#0d0e18';
      c.beginPath();
      c.arc(x, y, 4, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(255, 214, 150, 0.55)';
      c.lineWidth = 1.5;
      c.stroke();
      lamps.push({ x, y });
    }
  }

  function drawPier(c) {
    c.fillStyle = '#241f2a';
    c.fillRect(660, 1810, 54, 190);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fillRect(660, 1820 + i * 24, 54, 5);
    }
    for (let i = 0; i < 5; i++) {
      const x = 664 + (i % 2) * 40;
      const y = 1830 + i * 36;
      c.fillStyle = 'rgba(255, 196, 110, 0.8)';
      c.beginPath();
      c.arc(x, y, 3, 0, 7);
      c.fill();
      glows.push({ x, y, r: 46, color: '#ffc46e', a: 0.35 });
    }
    // Lighthouse on the point.
    c.fillStyle = '#141522';
    c.beginPath();
    c.moveTo(330, 1770); c.lineTo(360, 1770); c.lineTo(354, 1720); c.lineTo(336, 1720); c.closePath();
    c.fill();
    c.fillStyle = '#ff4fa3';
    c.beginPath();
    c.arc(345, 1716, 7, 0, 7);
    c.fill();
    glows.push({ x: 345, y: 1716, r: 150, color: '#ff4fa3', a: 0.3 });
  }

  // ---------------------------------------------------------------- dynamic

  function frame(ctx, G) {
    const W = CFG.W, H = CFG.H;
    const cam = G.camera;
    const z = cam.zoom;
    const t = G.time;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a0714';
    ctx.fillRect(0, 0, W, H);

    // World.
    ctx.save();
    ctx.setTransform(z, 0, 0, z, W / 2 - cam.x * z, H / 2 - cam.y * z);
    if (world) ctx.drawImage(world, CFG.WORLD.x0, CFG.WORLD.y0);
    drawWet(ctx, G);
    if (!G.shotMode) for (const car of G.cars) updateSkids(car);
    drawSkidTrails(ctx, G);
    drawCars(ctx, G);
    drawTunnelRoof(ctx, G);
    ctx.restore();

    // Night.
    const night = G.weather.night;
    if (night > 0.01) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(10, 9, 36, ${night * 0.52})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Light pass.
    ctx.save();
    ctx.setTransform(z, 0, 0, z, W / 2 - cam.x * z, H / 2 - cam.y * z);
    ctx.globalCompositeOperation = 'lighter';
    drawLampPools(ctx, G, night);
    drawSignGlows(ctx, night, G);
    drawWetReflections(ctx, G);
    drawHeadlights(ctx, G);
    ctx.globalCompositeOperation = 'source-over';
    drawSpray(ctx, G);
    drawSparks(ctx, G);
    ctx.restore();

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Start lights on the gantry.
    drawGantryLights(ctx, G);

    // Rain.
    drawRain(ctx, G);

    // Speed streaks + vignette.
    vignette(ctx, G);

    if (G.weather.flashT > 0) {
      ctx.fillStyle = `rgba(255,255,255,${G.weather.flashT * 0.12})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawWet(ctx, G) {
    const wet = G.weather.wet;
    if (wet < 0.02) return;
    const p = T.points;
    // Puddle sheen along the road.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const pud of G.weather.puddles) {
      const pose = T.poseAt(pud.s);
      const x = pose.x + pose.nx * pud.lat;
      const y = pose.y + pose.ny * pud.lat;
      ctx.globalAlpha = 0.06 * wet;
      ctx.fillStyle = '#bcd8ff';
      ctx.beginPath();
      ctx.ellipse(x, y, pud.w, pud.h, pose.angle, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Neon smears.
    const colors = ['#ff4fa3', '#5fe3ff', '#ffb347'];
    for (let i = 0; i < 18; i++) {
      const pose = T.poseAt((i / 18) * T.length + 60);
      const x = pose.x + pose.nx * 46;
      const y = pose.y + pose.ny * 46;
      ctx.globalAlpha = 0.05 * wet;
      ctx.strokeStyle = colors[i % 3];
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + pose.tx * 70, y + pose.ty * 70);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawCars(ctx, G) {
    // Bodies first, then every name plate on its own pass: a plate can never
    // be covered by another car's body. The player is always drawn last.
    const player = G.player;
    for (const car of G.cars) {
      if (car !== player) drawCar(ctx, car, G);
    }
    if (player) drawCar(ctx, player, G);
    for (const car of G.cars) {
      if (car !== player) drawPlate(ctx, car, G);
    }
    if (player) drawPlate(ctx, player, G);
  }

  function bodyShape(ctx, style, hl, hw) {
    ctx.beginPath();
    if (style === 2) {
      // Formula-ish: narrow centre, long nose.
      ctx.moveTo(hl, 0);
      ctx.quadraticCurveTo(hl * 0.66, -hw * 0.42, hl * 0.2, -hw * 0.5);
      ctx.lineTo(-hl * 0.3, -hw * 0.56);
      ctx.quadraticCurveTo(-hl * 0.86, -hw * 0.62, -hl * 0.94, -hw * 0.2);
      ctx.lineTo(-hl * 0.94, hw * 0.2);
      ctx.quadraticCurveTo(-hl * 0.86, hw * 0.62, -hl * 0.3, hw * 0.56);
      ctx.lineTo(hl * 0.2, hw * 0.5);
      ctx.quadraticCurveTo(hl * 0.66, hw * 0.42, hl, 0);
    } else if (style === 3) {
      // Muscle: bluff nose, wide rear.
      ctx.moveTo(hl * 0.92, -hw * 0.5);
      ctx.quadraticCurveTo(hl, -hw * 0.2, hl, 0);
      ctx.quadraticCurveTo(hl, hw * 0.2, hl * 0.92, hw * 0.5);
      ctx.lineTo(-hl * 0.72, hw * 0.72);
      ctx.quadraticCurveTo(-hl, hw * 0.7, -hl, hw * 0.4);
      ctx.lineTo(-hl, -hw * 0.4);
      ctx.quadraticCurveTo(-hl, -hw * 0.7, -hl * 0.72, -hw * 0.72);
      ctx.lineTo(hl * 0.92, -hw * 0.5);
    } else if (style === 1) {
      // GT: full and rounded.
      ctx.moveTo(hl * 0.96, -hw * 0.28);
      ctx.quadraticCurveTo(hl, 0, hl * 0.96, hw * 0.28);
      ctx.quadraticCurveTo(hl * 0.8, hw * 0.94, 0, hw);
      ctx.quadraticCurveTo(-hl * 0.82, hw * 0.94, -hl, hw * 0.48);
      ctx.lineTo(-hl, -hw * 0.48);
      ctx.quadraticCurveTo(-hl * 0.82, -hw * 0.94, 0, -hw);
      ctx.quadraticCurveTo(hl * 0.8, -hw * 0.94, hl * 0.96, -hw * 0.28);
    } else {
      // Wedge prototype.
      ctx.moveTo(hl, 0);
      ctx.quadraticCurveTo(hl * 0.45, -hw * 0.7, -hl * 0.1, -hw * 0.8);
      ctx.lineTo(-hl * 0.8, -hw * 0.86);
      ctx.quadraticCurveTo(-hl, -hw * 0.8, -hl, -hw * 0.4);
      ctx.lineTo(-hl, hw * 0.4);
      ctx.quadraticCurveTo(-hl, hw * 0.8, -hl * 0.8, hw * 0.86);
      ctx.lineTo(-hl * 0.1, hw * 0.8);
      ctx.quadraticCurveTo(hl * 0.45, hw * 0.7, hl, 0);
    }
    ctx.closePath();
  }

  // Records the rear axle path while a car is sliding, so skid marks persist
  // behind it. Purely visual: no physics state is touched.
  function updateSkids(car) {
    if (!car.skid) car.skid = [];
    const sliding = car.slip > 0.18 || (car.speed > 90 && Math.abs(car.latV) > 34);
    if (sliding) {
      const bx = car.x - Math.cos(car.angle) * 30;
      const by = car.y - Math.sin(car.angle) * 30;
      car.skid.push({ x: bx, y: by, nx: -Math.sin(car.angle), ny: Math.cos(car.angle) });
      if (car.skid.length > 30) car.skid.shift();
    } else if (car.skid.length) {
      car.skid.shift();
    }
  }

  function drawSkidTrails(ctx, G) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const car of G.cars) {
      const sk = car.skid;
      if (!sk || sk.length < 3) continue;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i < sk.length; i++) {
          const p = sk[i];
          const x = p.x + p.nx * side * 11;
          const y = p.y + p.ny * side * 11;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        // Wet rim first: the sheen edge is what makes a dark skid read on
        // dark asphalt.
        ctx.strokeStyle = 'rgba(196, 220, 250, 0.2)';
        ctx.lineWidth = 16;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.lineWidth = 11;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // One distinct body feature per car, so the field reads by silhouette and
  // not just by colour. All cars keep the same size class.
  function drawBodyFeature(ctx, car, hl, hw) {
    ctx.save();
    const trim = car.trim;
    const accent = car.accent;
    if (car.id === 'voss') {
      // Long needle nose.
      ctx.fillStyle = shade(car.color, 1.06);
      ctx.beginPath();
      ctx.moveTo(hl * 0.9, -hw * 0.38);
      ctx.quadraticCurveTo(hl * 1.34, -hw * 0.17, hl * 1.54, 0);
      ctx.quadraticCurveTo(hl * 1.34, hw * 0.17, hl * 0.9, hw * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hl * 0.96, 0);
      ctx.lineTo(hl * 1.48, 0);
      ctx.stroke();
    } else if (car.id === 'onoda') {
      // Very wide rear wing with endplates and stays.
      ctx.fillStyle = trim;
      ctx.fillRect(-hl - 14, -hw * 1.36, 14, hw * 2.72);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-hl - 12, -hw * 1.32, 4, hw * 2.64);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0b0b12';
      ctx.fillRect(-hl - 14, -hw * 1.36, 14, 6);
      ctx.fillRect(-hl - 14, hw * 1.36 - 6, 14, 6);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-hl - 14, -hw * 1.3);
      ctx.lineTo(-hl * 0.62, -hw * 0.84);
      ctx.moveTo(-hl - 14, hw * 1.3);
      ctx.lineTo(-hl * 0.62, hw * 0.84);
      ctx.stroke();
    } else if (car.id === 'quill') {
      // Compact body: a rounder roof bubble on a short deck.
      ctx.fillStyle = shade(car.color, 1.24);
      ctx.beginPath();
      ctx.ellipse(-hl * 0.12, 0, hl * 0.36, hw * 0.64, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(-hl * 0.42, -2, hl * 0.56, 4);
    } else if (car.id === 'ikeda') {
      // Roof scoop behind the cockpit.
      ctx.fillStyle = '#101018';
      U.roundRect(ctx, -hl * 0.66, -hw * 0.44, hl * 0.36, hw * 0.88, 5);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-hl * 0.6, -hw * 0.3, hl * 0.24, hw * 0.6);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#05050a';
      ctx.fillRect(-hl * 0.32, -hw * 0.46, 5, hw * 0.92);
    } else if (car.id === 'marlow') {
      // Big double-deck spoiler.
      ctx.fillStyle = trim;
      ctx.fillRect(-hl - 20, -hw * 1.18, 9, hw * 2.36);
      ctx.fillRect(-hl - 32, -hw * 1.26, 9, hw * 2.52);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(-hl - 31, -hw * 1.22, 3, hw * 2.44);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#0b0b12';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-hl - 22, -hw * 0.52);
      ctx.lineTo(-hl + 4, -hw * 0.64);
      ctx.moveTo(-hl - 22, hw * 0.52);
      ctx.lineTo(-hl + 4, hw * 0.64);
      ctx.stroke();
    } else if (car.id === 'sable') {
      // Low-slung: flat wide deck, no wing, long side strakes.
      ctx.fillStyle = shade(car.color, 0.8);
      ctx.fillRect(-hl * 0.8, -hw * 0.99, hl * 0.52, hw * 0.16);
      ctx.fillRect(-hl * 0.8, hw * 0.83, hl * 0.52, hw * 0.16);
      ctx.fillStyle = trim;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(-hl * 0.58, -hw * 0.2, hl * 0.44, hw * 0.4);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-hl * 0.72, -hw * 0.74);
      ctx.lineTo(hl * 0.32, -hw * 0.84);
      ctx.moveTo(-hl * 0.72, hw * 0.74);
      ctx.lineTo(hl * 0.32, hw * 0.84);
      ctx.stroke();
    } else if (car.id === 'rina') {
      // Side fins over the rear haunches plus a small rear wing.
      for (const side of [-1, 1]) {
        ctx.fillStyle = trim;
        ctx.beginPath();
        ctx.moveTo(hl * 0.12, side * hw * 0.92);
        ctx.lineTo(-hl * 0.44, side * hw * 1.36);
        ctx.lineTo(-hl * 0.68, side * hw * 0.94);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = trim;
      ctx.fillRect(-hl - 6, -hw * 0.95, 8, hw * 1.9);
    } else {
      // YOU #7: bold forward arrow on the hood.
      ctx.fillStyle = 'rgba(8, 8, 12, 0.55)';
      ctx.beginPath();
      ctx.moveTo(hl * 0.62, 0);
      ctx.lineTo(hl * 0.08, -hw * 0.66);
      ctx.lineTo(hl * 0.08, -hw * 0.26);
      ctx.lineTo(-hl * 0.24, -hw * 0.26);
      ctx.lineTo(-hl * 0.24, hw * 0.26);
      ctx.lineTo(hl * 0.08, hw * 0.26);
      ctx.lineTo(hl * 0.08, hw * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffd633';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ffd633';
      ctx.beginPath();
      ctx.moveTo(hl * 0.52, 0);
      ctx.lineTo(hl * 0.14, -hw * 0.42);
      ctx.lineTo(hl * 0.14, hw * 0.42);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCar(ctx, car, G) {
    const hl = car.id === 'quill' ? 57 : 66;
    const hw = car.id === 'sable' ? 33 : car.id === 'quill' ? 29 : 31;
    const night = G.weather.night;
    const wet = G.weather.wet;
    ctx.save();
    ctx.translate(car.x, car.y);

    // Ground shadow.
    ctx.save();
    ctx.rotate(car.angle + Math.PI / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(3, 7, hw + 7, hl + 5, 0, 0, 7);
    ctx.fill();
    ctx.restore();

    ctx.rotate(car.angle);

    // Wheels.
    ctx.fillStyle = '#0b0b10';
    const wx = hl * 0.56, wy = hw * 0.95;
    for (const [dx, dy] of [[wx, -wy], [wx, wy], [-wx, -wy], [-wx, wy]]) {
      ctx.save();
      ctx.translate(dx, dy);
      U.roundRect(ctx, -11, -7, 22, 14, 4);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    bodyShape(ctx, car.style, hl, hw);
    const grad = ctx.createLinearGradient(0, -hw, 0, hw);
    grad.addColorStop(0, car.color);
    grad.addColorStop(0.5, shade(car.color, 1.18));
    grad.addColorStop(1, shade(car.color, 0.72));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = car.trim;
    ctx.stroke();

    // Centre stripe / livery.
    ctx.save();
    bodyShape(ctx, car.style, hl, hw);
    ctx.clip();
    ctx.fillStyle = car.accent;
    ctx.globalAlpha = 0.55;
    if (car.style === 2) {
      ctx.fillRect(-hl, -4, hl * 2, 8);
      ctx.globalAlpha = 0.3;
      ctx.fillRect(-hl, -hw * 0.55, hl * 2, 5);
      ctx.fillRect(-hl, hw * 0.4, hl * 2, 5);
    } else {
      ctx.fillRect(-hl, -6, hl * 2, 12);
      ctx.globalAlpha = 0.22;
      ctx.fillRect(-hl, -hw * 0.7, hl * 2, 5);
      ctx.fillRect(-hl, hw * 0.5, hl * 2, 5);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Cockpit.
    ctx.fillStyle = 'rgba(10, 14, 24, 0.92)';
    ctx.beginPath();
    ctx.ellipse(-hl * 0.1, 0, hl * 0.3, hw * 0.52, 0, 0, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 230, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-hl * 0.16, 0, hl * 0.2, hw * 0.4, 0, -0.7, 0.7);
    ctx.stroke();

    // Per-car silhouette feature.
    drawBodyFeature(ctx, car, hl, hw);

    // Headlights.
    ctx.fillStyle = '#fff8d8';
    ctx.beginPath();
    ctx.ellipse(hl * 0.84, -hw * 0.5, 5, 4, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hl * 0.84, hw * 0.5, 5, 4, 0, 0, 7);
    ctx.fill();
    // Tail lights.
    ctx.fillStyle = '#ff3a3a';
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-hl * 0.99, -hw * 0.72, 4, hw * 0.32);
    ctx.fillRect(-hl * 0.99, hw * 0.4, 4, hw * 0.32);
    ctx.globalAlpha = 1;

    // Roof number.
    ctx.save();
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = car.trim;
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(car.num), 0, 0);
    ctx.restore();

    if (car.boostT > 0) {
      ctx.globalCompositeOperation = 'lighter';
      const f = ctx.createLinearGradient(-hl, 0, -hl - 70, 0);
      f.addColorStop(0, 'rgba(120, 220, 255, 0.9)');
      f.addColorStop(1, 'rgba(80, 120, 255, 0)');
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.moveTo(-hl - 2, -10);
      ctx.lineTo(-hl - 70 - Math.random() * 20, 0);
      ctx.lineTo(-hl - 2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }

  function drawPlate(ctx, car, G) {
    const y = car.y - 58;
    const label = car.isPlayer ? `YOU  #7` : `#${car.num} ${car.name}`;
    ctx.save();
    ctx.font = 'bold 13px Arial, sans-serif';
    const w = ctx.measureText(label).width + 20;
    ctx.fillStyle = car.isPlayer ? 'rgba(38, 30, 0, 0.92)' : 'rgba(8, 10, 20, 0.78)';
    U.roundRect(ctx, car.x - w / 2, y - 11, w, 22, 5);
    ctx.fill();
    ctx.strokeStyle = car.isPlayer ? '#ffd633' : shade(car.color, 1.3);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = car.isPlayer ? '#ffd633' : '#f4f7ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, car.x, y + 1);
    ctx.restore();

    if (car.isPlayer) {
      const bob = Math.sin(G.clock * 4) * 3;
      ctx.save();
      ctx.fillStyle = '#ffd633';
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(car.x, y - 18 + bob);
      ctx.lineTo(car.x - 9, y - 31 + bob);
      ctx.lineTo(car.x + 9, y - 31 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glow outline: a soft halo ring so the player reads at a glance in every shot.
      ctx.shadowColor = '#ffd633';
      ctx.shadowBlur = 20;
      ctx.strokeStyle = 'rgba(255, 214, 51, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(car.x, car.y, 46, 30, car.angle, 0, 7);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Selection ring.
      ctx.strokeStyle = 'rgba(255, 214, 51, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -G.clock * 26;
      ctx.beginPath();
      ctx.ellipse(car.x, car.y, 50, 33, car.angle, 0, 7);
      ctx.stroke();
      ctx.restore();
    }
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.min(255, Math.round(r * f));
    g = Math.min(255, Math.round(g * f));
    b = Math.min(255, Math.round(b * f));
    return `rgb(${r},${g},${b})`;
  }

  function drawTunnelRoof(ctx, G) {
    const x0 = 2178, x1 = 2558, y0 = 1468, y1 = 1672;
    ctx.save();
    ctx.fillStyle = 'rgba(18, 18, 28, 0.80)';
    U.roundRect(ctx, x0, y0, x1 - x0, y1 - y0, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Ceiling light strips.
    for (let i = 0; i < 11; i++) {
      const x = x0 + 24 + i * ((x1 - x0 - 48) / 10);
      ctx.fillStyle = 'rgba(255, 226, 160, 0.55)';
      ctx.fillRect(x - 3, y0 + 12, 6, y1 - y0 - 24);
      ctx.fillStyle = 'rgba(255, 226, 160, 0.16)';
      ctx.fillRect(x - 10, y0 + 12, 20, y1 - y0 - 24);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x0, (y0 + y1) / 2 - 1, x1 - x0, 2);
    ctx.restore();
  }

  // Wet asphalt mirrors the car lights: a warm wash ahead of each nose and a
  // red smear behind each tail light.
  function drawWetReflections(ctx, G) {
    const wet = G.weather.wet;
    if (wet < 0.15) return;
    for (const car of G.cars) {
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.angle);
      const g = ctx.createLinearGradient(40, 0, 270, 0);
      g.addColorStop(0, `rgba(255, 236, 170, ${0.14 * wet})`);
      g.addColorStop(0.5, `rgba(255, 226, 140, ${0.06 * wet})`);
      g.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(152, 0, 128, 21, 0, 0, 7);
      ctx.fill();
      const r = ctx.createLinearGradient(-34, 0, -160, 0);
      r.addColorStop(0, `rgba(255, 62, 72, ${0.24 * wet})`);
      r.addColorStop(1, 'rgba(255, 40, 60, 0)');
      ctx.fillStyle = r;
      ctx.beginPath();
      ctx.ellipse(-98, 0, 66, 12, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHeadlights(ctx, G) {
    const night = G.weather.night;
    const wet = G.weather.wet;
    const strength = 0.36 + night * 0.7 + wet * 0.12;
    for (const car of G.cars) {
      const len = 250 + night * 160 + wet * 40;
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.angle);
      for (const side of [-1, 1]) {
        const g = ctx.createLinearGradient(0, side * 14, len, side * 60);
        g.addColorStop(0, `rgba(255, 246, 204, ${0.5 * strength})`);
        g.addColorStop(0.45, `rgba(255, 236, 170, ${0.22 * strength})`);
        g.addColorStop(1, 'rgba(255, 230, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(58, side * 16);
        ctx.lineTo(len, side * 104);
        ctx.lineTo(len * 0.92, side * 36);
        ctx.lineTo(len, side * -6 + side * 8);
        ctx.closePath();
        ctx.fill();
      }
      // Headlamp cores.
      ctx.fillStyle = `rgba(255, 250, 220, ${0.5 + night * 0.5})`;
      ctx.beginPath();
      ctx.arc(56, -15, 6 + night * 3, 0, 7);
      ctx.arc(56, 15, 6 + night * 3, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    // Tail glows in the wet.
    ctx.globalCompositeOperation = 'lighter';
    for (const car of G.cars) {
      ctx.fillStyle = `rgba(255, 60, 70, ${0.1 + wet * 0.18})`;
      ctx.beginPath();
      ctx.arc(car.x - Math.cos(car.angle) * 62, car.y - Math.sin(car.angle) * 62, 16, 0, 7);
      ctx.fill();
    }
  }

  function drawLampPools(ctx, G, night) {
    if (night < 0.05) return;
    for (let i = 0; i < lamps.length; i++) {
      const l = lamps[i];
      const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 110);
      g.addColorStop(0, `rgba(255, 206, 140, ${0.20 * night})`);
      g.addColorStop(1, 'rgba(255, 190, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 110, 0, 7);
      ctx.fill();
    }
  }

  function drawSignGlows(ctx, night, G) {
    if (night < 0.04) return;
    for (const gl of glows) {
      const g = ctx.createRadialGradient(gl.x, gl.y, 1, gl.x, gl.y, gl.r);
      g.addColorStop(0, hexToRgba(gl.color, Math.min(0.5, gl.a * (0.4 + night))));
      g.addColorStop(1, hexToRgba(gl.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gl.x, gl.y, gl.r, 0, 7);
      ctx.fill();
    }
  }

  function hexToRgba(hex, a) {
    if (hex.startsWith('rgb')) return hex;
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function drawSpray(ctx, G) {
    const spray = G.weather.spray;
    const boost = 0.75 + G.weather.wet * 0.7;
    ctx.save();
    for (const p of spray) {
      const a = Math.max(0, p.life / p.max);
      if (p.smoke) {
        // Drift tyre smoke: two soft overlapping puffs so it reads as smoke.
        ctx.fillStyle = `rgba(228, 234, 248, ${a * 0.15})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.4, 0, 7);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 255, 255, ${a * 0.07})`;
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.25, p.y - p.size * 0.2, p.size * 0.75, 0, 7);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(205, 225, 245, ${a * 0.15 * boost})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.85, 0, 7);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawSparks(ctx, G) {
    for (const s of G.effects.sparks) {
      const a = s.life / s.max;
      ctx.fillStyle = `rgba(255, 210, 120, ${a})`;
      ctx.fillRect(s.x, s.y, 3, 3);
      s.x += s.vx * 0.016;
      s.y += s.vy * 0.016;
      s.life -= 0.016;
    }
    G.effects.sparks = G.effects.sparks.filter((s) => s.life > 0);
  }

  function drawRain(ctx, G) {
    const rain = G.weather.rain;
    if (rain < 0.02) return;
    const drops = G.weather.rainDrops;
    const n = Math.round(drops.length * Math.min(1, rain * 1.15));
    ctx.save();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(195, 220, 255, 0.72)';
    for (let i = 0; i < n; i++) {
      const d = drops[i];
      ctx.globalAlpha = Math.min(0.85, d.alpha * 1.45) * rain;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.16, d.y + d.len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Splash rings on the ground.
    ctx.strokeStyle = `rgba(190, 215, 255, ${0.10 * rain})`;
    ctx.lineWidth = 1;
    const rnd = U.rng(3311);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * CFG.W;
      const y = rnd() * CFG.H;
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + rnd() * 9, 2 + rnd() * 4, 0, 0, 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGantryLights(ctx, G) {
    const z = G.camera.zoom;
    const cam = G.camera;
    const pose = T.poseAt(170);
    const lights = G.startLights || 0;
    const lit = G.startState === 'racing' ? 0 : lights;
    ctx.save();
    ctx.setTransform(z, 0, 0, z, CFG.W / 2 - cam.x * z, CFG.H / 2 - cam.y * z);
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.angle);
    for (let i = 0; i < 5; i++) {
      const on = i < lit;
      if (on) {
        ctx.fillStyle = i < 3 ? '#ff3a2a' : '#ffd633';
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 18;
      } else {
        ctx.fillStyle = '#2c2c38';
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.arc(-4, -58 + i * 28, 8.5, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  function vignette(ctx, G) {
    const g = ctx.createRadialGradient(CFG.W / 2, CFG.H / 2, CFG.H * 0.35, CFG.W / 2, CFG.H / 2, CFG.H * 0.95);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(4, 2, 14, 0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.W, CFG.H);

    // A faint dusk wash over the whole frame.
    const d = ctx.createLinearGradient(0, 0, 0, CFG.H);
    d.addColorStop(0, 'rgba(70, 26, 90, 0.10)');
    d.addColorStop(0.6, 'rgba(255, 110, 60, 0.035)');
    d.addColorStop(1, 'rgba(255, 150, 80, 0.05)');
    ctx.fillStyle = d;
    ctx.fillRect(0, 0, CFG.W, CFG.H);
  }

  return { init, frame, buildWorld, bodyShape, shade };
})();
