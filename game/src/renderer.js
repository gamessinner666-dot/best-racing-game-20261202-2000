// 2.5D stacked-extrusion miniature-diorama world & car renderer

import { sampleTrackAt } from './tracks.js';

export function bakeTrackCanvas(track) {
  const { bounds, circuit, samples, roadWidth, props } = track;
  const pal = circuit.palette;
  const width = Math.ceil(bounds.maxX - bounds.minX);
  const height = Math.ceil(bounds.maxY - bounds.minY);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.translate(-bounds.minX, -bounds.minY);

  // 1. Rich biome terrain base with subtle mowed/contoured stripes
  ctx.fillStyle = pal.grassA;
  ctx.fillRect(bounds.minX, bounds.minY, width, height);
  ctx.fillStyle = pal.grassB;
  for (let x = bounds.minX - 400; x < bounds.maxX + 400; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, bounds.minY);
    ctx.lineTo(x + 48, bounds.minY);
    ctx.lineTo(x - 160, bounds.maxY);
    ctx.lineTo(x - 208, bounds.maxY);
    ctx.closePath();
    ctx.globalAlpha = 0.24;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 2. Coastal water bay & shoreline foam (Riviera Marina / Kuroshio Ring)
  if (circuit.waterPolygon) {
    ctx.save();
    ctx.beginPath();
    circuit.waterPolygon.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = pal.sand;
    ctx.lineWidth = 42;
    ctx.strokeStyle = pal.sand;
    ctx.stroke();
    ctx.fillStyle = pal.water;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = pal.waterFoam;
    ctx.stroke();

    // Subtle sunlit water ripple bands
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 3;
    for (let y = bounds.minY; y < bounds.maxY; y += 34) {
      ctx.beginPath();
      ctx.moveTo(bounds.minX, y);
      ctx.bezierCurveTo(bounds.minX + 600, y + 10, bounds.maxX - 600, y - 10, bounds.maxX, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  const traceCenterline = () => {
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      if (i === 0) ctx.moveTo(samples[i].x, samples[i].y);
      else ctx.lineTo(samples[i].x, samples[i].y);
    }
    ctx.closePath();
  };

  // 3. Barrier shadow, gravel runoff trap, and perimeter safety wall
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  traceCenterline();
  ctx.strokeStyle = 'rgba(14, 20, 30, 0.26)';
  ctx.lineWidth = roadWidth + 104;
  ctx.stroke();

  traceCenterline();
  ctx.strokeStyle = pal.wall;
  ctx.lineWidth = roadWidth + 96;
  ctx.stroke();

  traceCenterline();
  ctx.strokeStyle = pal.sand;
  ctx.lineWidth = roadWidth + 82;
  ctx.stroke();

  // Subtle gravel speckles
  ctx.save();
  traceCenterline();
  ctx.strokeStyle = 'rgba(130, 102, 60, 0.14)';
  ctx.setLineDash([4, 14]);
  ctx.lineWidth = roadWidth + 68;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 4. Asphalt deck, subtle grain, and darker rubbered-in racing line
  traceCenterline();
  ctx.strokeStyle = pal.asphalt;
  ctx.lineWidth = roadWidth;
  ctx.stroke();

  traceCenterline();
  ctx.strokeStyle = pal.asphaltLine;
  ctx.lineWidth = roadWidth * 0.42;
  ctx.globalAlpha = 0.45;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Crisp white track edge lines
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= samples.length; i++) {
      const pt = samples[i % samples.length];
      const ex = pt.x + pt.nx * side * (roadWidth * 0.485);
      const ey = pt.y + pt.ny * side * (roadWidth * 0.485);
      if (i === 0) ctx.moveTo(ex, ey);
      else ctx.lineTo(ex, ey);
    }
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // 5. High-contrast crimson & ivory sawtooth apex kerbs on every corner
  for (let i = 0; i < samples.length; i++) {
    const pt = samples[i];
    if (Math.abs(pt.curvature) < 0.00145) continue;
    const next = samples[(i + 1) % samples.length];
    const side = pt.curvature > 0 ? 1 : -1;
    const inner = roadWidth * 0.46;
    const outer = roadWidth * 0.56;
    ctx.fillStyle = (Math.floor(i / 2) % 2 === 0) ? pal.kerbA : pal.kerbB;
    ctx.beginPath();
    ctx.moveTo(pt.x + pt.nx * side * inner, pt.y + pt.ny * side * inner);
    ctx.lineTo(pt.x + pt.nx * side * outer, pt.y + pt.ny * side * outer);
    ctx.lineTo(next.x + next.nx * side * outer, next.y + next.ny * side * outer);
    ctx.lineTo(next.x + next.nx * side * inner, next.y + next.ny * side * inner);
    ctx.closePath();
    ctx.fill();

    // Outer exit kerb on sharp corners
    if (Math.abs(pt.curvature) > 0.0024) {
      const oSide = -side;
      ctx.fillStyle = (Math.floor(i / 2) % 2 === 0) ? pal.kerbA : pal.kerbB;
      ctx.beginPath();
      ctx.moveTo(pt.x + pt.nx * oSide * inner, pt.y + pt.ny * oSide * inner);
      ctx.lineTo(pt.x + pt.nx * oSide * outer, pt.y + pt.ny * oSide * outer);
      ctx.lineTo(next.x + next.nx * oSide * outer, next.y + next.ny * oSide * outer);
      ctx.lineTo(next.x + next.nx * oSide * inner, next.y + next.ny * oSide * inner);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 6. Bold checkered start/finish stripe & staggered grid boxes
  drawStartStripAndGrid(ctx, track);

  // 7. Scenery props: moored yachts, grandstands, terracotta pit garages, and layered trees
  for (const y of props.yachts) drawYacht(ctx, y);
  for (const g of props.grandstands) drawGrandstand(ctx, g);
  for (const b of props.buildings) drawPitBuilding(ctx, b, pal.roof);
  const topCanopy = circuit.theme === 'twilight' ? '#F2A2BA' : '#78AD56';
  for (const t of props.trees) drawLayeredTree(ctx, t, pal.treeA, pal.treeB, topCanopy);

  ctx.restore();
  return canvas;
}

function drawStartStripAndGrid(ctx, track) {
  const start = track.samples[0];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  const cols = 2;
  const rows = 14;
  const cellW = 14;
  const cellH = (track.roadWidth * 0.94) / rows;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#FAFBFD' : '#181D24';
      ctx.fillRect(-cellW + c * cellW, -track.roadWidth * 0.47 + r * cellH, cellW, cellH);
    }
  }
  ctx.restore();

  // Staggered white grid boxes behind the line
  for (let slot = 0; slot < 6; slot++) {
    const s = (track.totalLength - 48 - slot * 62 + track.totalLength) % track.totalLength;
    const pt = sampleTrackAt(track, s);
    const side = slot % 2 === 0 ? -1 : 1;
    const lat = side * (track.roadWidth * 0.21);
    ctx.save();
    ctx.translate(pt.x + pt.nx * lat, pt.y + pt.ny * lat);
    ctx.rotate(pt.angle);
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -18);
    ctx.lineTo(28, -18);
    ctx.lineTo(28, 18);
    ctx.lineTo(14, 18);
    ctx.stroke();
    ctx.restore();
  }
}

function drawYacht(ctx, y) {
  ctx.save();
  ctx.translate(y.x, y.y);
  ctx.rotate(y.angle);
  // Water shadow
  ctx.fillStyle = 'rgba(8, 34, 52, 0.34)';
  ctx.beginPath();
  ctx.ellipse(6, 8, y.len * 0.52, y.len * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hull
  ctx.fillStyle = '#FBF9F4';
  ctx.beginPath();
  ctx.moveTo(y.len * 0.52, 0);
  ctx.quadraticCurveTo(y.len * 0.15, -y.len * 0.22, -y.len * 0.48, -y.len * 0.15);
  ctx.lineTo(-y.len * 0.48, y.len * 0.15);
  ctx.quadraticCurveTo(y.len * 0.15, y.len * 0.22, y.len * 0.52, 0);
  ctx.closePath();
  ctx.fill();
  // Teak deck + blue cabin glass
  ctx.fillStyle = '#C9965B';
  ctx.fillRect(-y.len * 0.38, -y.len * 0.09, y.len * 0.55, y.len * 0.18);
  ctx.fillStyle = '#2B5B78';
  ctx.fillRect(-y.len * 0.08, -y.len * 0.07, y.len * 0.24, y.len * 0.14);
  ctx.restore();
}

function drawGrandstand(ctx, g) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.angle);
  ctx.fillStyle = 'rgba(12, 18, 28, 0.34)';
  ctx.fillRect(-g.w * 0.5 + 12, -g.h * 0.5 + 14, g.w, g.h);
  ctx.fillStyle = '#D8DEE6';
  ctx.fillRect(-g.w * 0.5, -g.h * 0.5, g.w, g.h);
  // Tiered seating + colorful spectators
  const colors = ['#E53935', '#1E88E5', '#FDD835', '#FFFFFF', '#43A047', '#FB8C00'];
  for (let row = 0; row < 4; row++) {
    const ry = -g.h * 0.36 + row * 12;
    ctx.fillStyle = row % 2 === 0 ? '#5A6778' : '#475363';
    ctx.fillRect(-g.w * 0.47, ry - 4, g.w * 0.94, 8);
    for (let x = -g.w * 0.44; x < g.w * 0.44; x += 11) {
      ctx.fillStyle = colors[Math.abs(Math.floor(x * 7 + row * 13)) % colors.length];
      ctx.beginPath();
      ctx.arc(x, ry, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Roof overhang
  ctx.fillStyle = '#F7F8FA';
  ctx.fillRect(-g.w * 0.52, -g.h * 0.54, g.w * 1.04, 14);
  ctx.fillStyle = '#D93829';
  ctx.fillRect(-g.w * 0.52, -g.h * 0.54, g.w * 1.04, 4);
  ctx.restore();
}

function drawPitBuilding(ctx, b, roofColor) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = 'rgba(14, 20, 30, 0.34)';
  ctx.fillRect(-b.w * 0.5 + 14, -b.h * 0.5 + 16, b.w, b.h);
  ctx.fillStyle = '#EDE7DA';
  ctx.fillRect(-b.w * 0.5, -b.h * 0.5, b.w, b.h);
  // Extruded terracotta roof
  ctx.fillStyle = roofColor;
  ctx.fillRect(-b.w * 0.48 - 4, -b.h * 0.48 - 6, b.w * 0.96, b.h * 0.96);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-b.w * 0.44 - 4, -b.h * 0.42 - 6, b.w * 0.88, b.h * 0.84);
  ctx.restore();
}

function drawLayeredTree(ctx, t, colA, colB, topCol = '#78AD56') {
  // Grounded cast shadow
  ctx.fillStyle = 'rgba(14, 22, 30, 0.30)';
  ctx.beginPath();
  ctx.ellipse(t.x + 11, t.y + 13, t.r * 1.02, t.r * 0.82, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // 3 stacked foliage tiers for 2.5D miniature height
  const baseCol = t.shade === 0 ? colA : colB;
  for (let tier = 0; tier < 3; tier++) {
    const frac = tier / 3;
    const rad = t.r * (1 - frac * 0.34);
    ctx.fillStyle = tier === 2 ? topCol : baseCol;
    ctx.beginPath();
    ctx.arc(t.x - tier * 2.2, t.y - tier * 4.2, rad, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawCornerBrakeBoards(ctx, track) {
  for (const b of track.brakeBoards) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    // Cast shadow
    ctx.fillStyle = 'rgba(10,16,24,0.34)';
    ctx.fillRect(-16, -9, 36, 22);
    // High-contrast crisp white board with crimson border
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-18, -12, 36, 22);
    ctx.strokeStyle = '#DC3A2B';
    ctx.lineWidth = 3;
    ctx.strokeRect(-18, -12, 36, 22);
    ctx.fillStyle = '#141B24';
    ctx.font = '900 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, 0, -1);
    ctx.restore();
  }
}

export function drawStartFinishGantry(ctx, track, launchState) {
  const start = track.samples[0];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);

  const span = track.roadWidth * 0.62;
  // Gantry cast shadow on road
  ctx.fillStyle = 'rgba(10, 16, 24, 0.28)';
  ctx.fillRect(10, -span, 24, span * 2);

  // Side support towers
  ctx.fillStyle = '#D8E0EA';
  ctx.fillRect(-14, -span - 14, 28, 22);
  ctx.fillRect(-14, span - 8, 28, 22);

  // Elevated checkered truss bridge (shifted -14px visually for 2.5D elevation)
  ctx.save();
  ctx.translate(-6, -14);
  ctx.fillStyle = '#18212E';
  ctx.fillRect(-14, -span, 28, span * 2);
  ctx.fillStyle = '#E0322B';
  ctx.fillRect(-14, -span, 5, span * 2);
  ctx.fillRect(9, -span, 5, span * 2);

  // Checkered banner band across bridge
  const checks = 12;
  const step = (span * 2 - 20) / checks;
  for (let i = 0; i < checks; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#18212E';
    ctx.fillRect(-6, -span + 10 + i * step, 12, step);
  }

  // 5 F1 start light pods along gantry when on grid
  if (launchState && launchState.active) {
    for (let i = 0; i < 5; i++) {
      const ly = -56 + i * 28;
      const lit = launchState.go ? false : i < launchState.lightsLit;
      ctx.fillStyle = '#0D1219';
      ctx.beginPath();
      ctx.arc(0, ly, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = launchState.go ? '#22C55E' : (lit ? '#FF2A2A' : '#3A2326');
      ctx.beginPath();
      ctx.arc(0, ly, 6.2, 0, Math.PI * 2);
      ctx.fill();
      if (lit || launchState.go) {
        ctx.fillStyle = launchState.go ? 'rgba(34,197,94,0.35)' : 'rgba(255,42,42,0.45)';
        ctx.beginPath();
        ctx.arc(0, ly, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
  ctx.restore();
}

export function drawExtrudedCar(ctx, car, isTwilight, overridePos = null) {
  const cx = overridePos ? overridePos.x : car.x;
  const cy = overridePos ? overridePos.y : car.y;
  const ang = overridePos ? overridePos.angle : car.angle;
  const scale = overridePos ? (overridePos.scale ?? 1) : 1;
  const spec = car.spec;
  const L = spec.length * scale;
  const W = spec.width * scale;
  const H = spec.height * scale;

  ctx.save();
  ctx.translate(cx, cy);

  // 1. Slipstream air ribbons curling off car at high speed
  if (!overridePos && (car.drafting || car.boosting || car.speed > 380)) {
    ctx.save();
    ctx.rotate(ang);
    ctx.strokeStyle = car.boosting ? 'rgba(120, 224, 255, 0.72)' : 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = car.boosting ? 3 : 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.42, side * W * 0.44);
      ctx.quadraticCurveTo(-L * 0.95, side * W * 0.56, -L * 1.48, side * W * 0.34);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Twilight headlight cones
  if (isTwilight && !overridePos) {
    ctx.save();
    ctx.rotate(ang);
    const grad = ctx.createLinearGradient(L * 0.45, 0, L * 3.8, 0);
    grad.addColorStop(0, 'rgba(255, 245, 200, 0.46)');
    grad.addColorStop(1, 'rgba(255, 245, 200, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(L * 0.42, -W * 0.32);
    ctx.lineTo(L * 3.8, -W * 1.45);
    ctx.lineTo(L * 3.8, W * 1.45);
    ctx.lineTo(L * 0.42, W * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3. Grounded directional cast shadow (warm top-left sun)
  ctx.save();
  ctx.translate(9 * scale, 11 * scale);
  ctx.rotate(ang);
  ctx.fillStyle = 'rgba(10, 16, 26, 0.38)';
  ctx.beginPath();
  ctx.roundRect(-L * 0.52, -W * 0.52, L * 1.04, W * 1.04, 7 * scale);
  ctx.fill();
  ctx.restore();

  // 4. Protruding rubber wheels (front wheels visibly turn with steering!)
  ctx.save();
  ctx.rotate(ang);
  const wheelCoords = spec.id === 'formula'
    ? [
        { x: L * 0.30, y: -W * 0.52, front: true, w: 12 * scale, h: 6.5 * scale },
        { x: L * 0.30, y: W * 0.52, front: true, w: 12 * scale, h: 6.5 * scale },
        { x: -L * 0.32, y: -W * 0.53, front: false, w: 14 * scale, h: 7.5 * scale },
        { x: -L * 0.32, y: W * 0.53, front: false, w: 14 * scale, h: 7.5 * scale },
      ]
    : [
        { x: L * 0.28, y: -W * 0.49, front: true, w: 11 * scale, h: 5.5 * scale },
        { x: L * 0.28, y: W * 0.49, front: true, w: 11 * scale, h: 5.5 * scale },
        { x: -L * 0.28, y: -W * 0.49, front: false, w: 12 * scale, h: 6 * scale },
        { x: -L * 0.28, y: W * 0.49, front: false, w: 12 * scale, h: 6 * scale },
      ];

  for (const wh of wheelCoords) {
    ctx.save();
    ctx.translate(wh.x, wh.y);
    if (wh.front) ctx.rotate(car.steerAngle ?? 0);
    ctx.fillStyle = '#151921';
    ctx.fillRect(-wh.w * 0.5, -wh.h * 0.5, wh.w, wh.h);
    ctx.restore();
  }
  ctx.restore();

  // 5. Stacked 2.5D extrusion slices (gives genuine 3D sculpted volume!)
  const layers = 7;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const ox = -t * H * 0.24;
    const oy = -t * H * 0.86;
    const isTop = i === layers - 1;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(ang);
    drawCarSilhouetteLayer(ctx, car, spec.id, L, W, t, isTop, scale);
    ctx.restore();
  }

  // 6. Bright crimson brake-light glow cones (reads instantly without sound!)
  if (car.braking && !overridePos) {
    ctx.save();
    ctx.translate(-H * 0.12, -H * 0.42);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(255, 36, 36, 0.92)';
    ctx.fillRect(-L * 0.52, -W * 0.36, 4.5, 7);
    ctx.fillRect(-L * 0.52, W * 0.36 - 7, 4.5, 7);
    ctx.fillStyle = 'rgba(255, 45, 45, 0.38)';
    ctx.beginPath();
    ctx.arc(-L * 0.55, -W * 0.32, 13, 0, Math.PI * 2);
    ctx.arc(-L * 0.55, W * 0.32, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawCarSilhouetteLayer(ctx, car, type, L, W, t, isTop, s) {
  const shade = t < 0.45 ? shadeHex(car.primary, -34 + t * 50) : (isTop ? shadeHex(car.primary, 18) : car.primary);

  if (type === 'formula') {
    // Open-wheel Formula: needle nose cone + sidepods + wide front & rear wings + visible helmet
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(L * 0.54, 0);
    ctx.lineTo(L * 0.16, -W * 0.18);
    ctx.lineTo(-L * 0.38, -W * 0.24);
    ctx.lineTo(-L * 0.46, 0);
    ctx.lineTo(-L * 0.38, W * 0.24);
    ctx.lineTo(L * 0.16, W * 0.18);
    ctx.closePath();
    ctx.fill();

    // Front wing (low slices) & elevated rear wing (high slices)
    if (t < 0.55) {
      ctx.fillStyle = car.secondary;
      ctx.fillRect(L * 0.40, -W * 0.50, 7 * s, W * 1.0);
    }
    if (t > 0.55) {
      ctx.fillStyle = car.accent;
      ctx.fillRect(-L * 0.52, -W * 0.46, 8 * s, W * 0.92);
      ctx.fillStyle = car.secondary;
      ctx.fillRect(-L * 0.50, -W * 0.42, 4 * s, W * 0.84);
    }
    if (isTop) {
      // Cockpit opening + bright driver helmet
      ctx.fillStyle = '#141B24';
      ctx.beginPath();
      ctx.ellipse(-L * 0.04, 0, L * 0.16, W * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-L * 0.04, 0, 5.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E88E5';
      ctx.fillRect(-L * 0.01, -3.5 * s, 3.2 * s, 7 * s);
    }
  } else if (type === 'gt') {
    // Widebody GT Coupe: sculpted wedge + twin racing stripes + wrap-around glass + wide wing
    const inset = t > 0.55 ? (t - 0.55) * 0.32 : 0;
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.roundRect(-L * (0.48 - inset * 0.3), -W * (0.48 - inset * 0.25), L * (0.96 - inset * 0.6), W * (0.96 - inset * 0.5), 7 * s);
    ctx.fill();

    if (isTop) {
      // Twin crisp racing stripes
      ctx.fillStyle = car.secondary;
      ctx.fillRect(-L * 0.45, -W * 0.12, L * 0.90, W * 0.08);
      ctx.fillRect(-L * 0.45, W * 0.04, L * 0.90, W * 0.08);
      // Dark wrap-around cockpit windshield
      ctx.fillStyle = '#1B2838';
      ctx.beginPath();
      ctx.roundRect(-L * 0.20, -W * 0.30, L * 0.38, W * 0.60, 5 * s);
      ctx.fill();
      // Roof cap
      ctx.fillStyle = shadeHex(car.primary, 24);
      ctx.beginPath();
      ctx.roundRect(-L * 0.18, -W * 0.24, L * 0.22, W * 0.48, 3 * s);
      ctx.fill();
      // Wide rear GT wing
      ctx.fillStyle = car.accent;
      ctx.fillRect(-L * 0.49, -W * 0.48, 7 * s, W * 0.96);
    }
  } else if (type === 'rally') {
    // Boxy Rally Hatch: upright compact silhouette + white roof scoop + rally light pods
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.roundRect(-L * 0.48, -W * 0.48, L * 0.96, W * 0.96, 4 * s);
    ctx.fill();

    if (isTop) {
      // Bold diagonal livery + windshield + roof scoop
      ctx.fillStyle = car.secondary;
      ctx.fillRect(-L * 0.44, -W * 0.44, L * 0.22, W * 0.88);
      ctx.fillStyle = '#1E2C3A';
      ctx.fillRect(L * 0.08, -W * 0.36, L * 0.16, W * 0.72);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-L * 0.22, -W * 0.34, L * 0.30, W * 0.68);
      ctx.fillStyle = '#1C2938';
      ctx.fillRect(-L * 0.06, -W * 0.14, L * 0.12, W * 0.28);
      // Front rally light pods
      ctx.fillStyle = '#FFF9C4';
      ctx.fillRect(L * 0.44, -W * 0.34, 4 * s, 5 * s);
      ctx.fillRect(L * 0.44, -W * 0.12, 4 * s, 5 * s);
      ctx.fillRect(L * 0.44, W * 0.07, 4 * s, 5 * s);
      ctx.fillRect(L * 0.44, W * 0.29, 4 * s, 5 * s);
    }
  } else {
    // Cab-Over Race Truck: tall forward cab + rear racing flatbed + twin chrome stacks
    if (t < 0.45) {
      // Flatbed + chassis base
      ctx.fillStyle = '#2B333E';
      ctx.beginPath();
      ctx.roundRect(-L * 0.50, -W * 0.48, L * 0.98, W * 0.96, 4 * s);
      ctx.fill();
      ctx.fillStyle = shade;
      ctx.fillRect(0, -W * 0.48, L * 0.48, W * 0.96);
    } else {
      // Tall extruded forward cab
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.roundRect(L * 0.02, -W * 0.46, L * 0.46, W * 0.92, 4 * s);
      ctx.fill();
    }
    if (isTop) {
      // Cab windshield + roof stripe + twin chrome exhaust stacks
      ctx.fillStyle = '#1B2838';
      ctx.fillRect(L * 0.32, -W * 0.38, L * 0.12, W * 0.76);
      ctx.fillStyle = car.secondary;
      ctx.fillRect(L * 0.06, -W * 0.14, L * 0.24, W * 0.28);
      ctx.fillStyle = '#D8E2EC';
      ctx.beginPath();
      ctx.arc(-L * 0.04, -W * 0.34, 3.6 * s, 0, Math.PI * 2);
      ctx.arc(-L * 0.04, W * 0.34, 3.6 * s, 0, Math.PI * 2);
      ctx.fill();
      // Aero spoiler over flatbed
      ctx.fillStyle = car.accent;
      ctx.fillRect(-L * 0.48, -W * 0.42, 8 * s, W * 0.84);
    }
  }
}

export function renderWorldFrame(ctx, state) {
  const { track, trackCanvas, fx, cars, player, camera, launch } = state;
  const isTwilight = track.circuit.theme === 'twilight';

  ctx.save();
  ctx.fillStyle = track.circuit.palette.grassA;
  ctx.fillRect(0, 0, 1280, 720);

  // Camera transform (dynamic zoom + speed lead)
  ctx.translate(640, 360);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // Baked diorama track + persistent rubber skidmarks
  ctx.drawImage(trackCanvas, track.bounds.minX, track.bounds.minY);
  ctx.drawImage(fx.skidCanvas, track.bounds.minX, track.bounds.minY);

  // Corner braking boards (150 / 100 / 50)
  drawCornerBrakeBoards(ctx, track);

  // Volumetric drift smoke beneath/behind cars (soft sunlit radial puffs)
  for (const p of fx.smoke) {
    const t = p.life / p.maxLife;
    const rad = p.r + (p.maxR - p.r) * t;
    const alpha = (1 - t) * 0.62;
    const grad = ctx.createRadialGradient(p.x, p.y, rad * 0.15, p.x, p.y, rad);
    grad.addColorStop(0, `rgba(${p.color}, ${alpha})`);
    grad.addColorStop(1, `rgba(${p.color}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sort cars back-to-front by Y so tall 2.5D extrusions overlap naturally
  const sortedCars = [...cars].sort((a, b) => a.y - b.y);
  for (const c of sortedCars) {
    drawExtrudedCar(ctx, c, isTwilight);
  }

  // Bright directional orange-white scrape sparks (high-contrast streaks)
  ctx.lineCap = 'round';
  for (const sp of fx.sparks) {
    const t = sp.life / sp.maxLife;
    ctx.strokeStyle = sp.bright
      ? `rgba(255, 248, 196, ${1 - t})`
      : `rgba(255, 118, 24, ${1 - t})`;
    ctx.lineWidth = sp.bright ? 3.4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.lineTo(sp.x - sp.vx * 0.055, sp.y - sp.vy * 0.055);
    ctx.stroke();
  }

  // Elevated Start/Finish Checkered Gantry (drawn OVER cars!)
  drawStartFinishGantry(ctx, track, launch);

  // Twilight floodlight warm pools
  if (isTwilight) {
    for (const lamp of track.props.lamps) {
      const grad = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, 145);
      grad.addColorStop(0, 'rgba(255, 214, 128, 0.34)');
      grad.addColorStop(1, 'rgba(255, 214, 128, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, 145, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Finish-line celebratory confetti
  for (const cf of fx.confetti) {
    const t = cf.life / cf.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * 0.7);
    ctx.translate(cf.x, cf.y);
    ctx.rotate(cf.rot);
    ctx.fillStyle = cf.color;
    ctx.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
    ctx.restore();
  }

  ctx.restore();

  // Screen-space radial speed lines at outer frame edges above 72% top speed
  if (player && player.speed > player.spec.topSpeed * 0.72) {
    const intensity = Math.min(1, (player.speed - player.spec.topSpeed * 0.72) / (player.spec.topSpeed * 0.32));
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 * intensity})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + (state.raceTime * 0.9);
      const r0 = 515 - intensity * 45;
      const r1 = 760;
      ctx.beginPath();
      ctx.moveTo(640 + Math.cos(a) * r0, 360 + Math.sin(a) * r0 * 0.62);
      ctx.lineTo(640 + Math.cos(a) * r1, 360 + Math.sin(a) * r1 * 0.62);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function shadeHex(hex, delta) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (n & 255) + delta));
  return `rgb(${r},${g},${b})`;
}
