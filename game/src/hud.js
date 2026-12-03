// Minimal edge-anchored telemetry HUD, 5-light launch overlay, minimap, finish ribbon, and garage showcase

import { CAR_CLASSES } from './cars.js';
import { TRACK_CIRCUITS } from './tracks.js';
import { drawExtrudedCar } from './renderer.js';

export function formatRaceClock(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00.00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export function drawTelemetryHud(ctx, state) {
  const { player, standings, track, raceTime, launch } = state;
  if (!player) return;

  const rankIdx = standings.findIndex((c) => c.id === player.id);
  const pos = rankIdx >= 0 ? rankIdx + 1 : 1;
  const kmh = Math.round(player.speed * 0.52);

  // Top-Left: Lap counter + compact timer + circuit name (outer edge only)
  drawPill(ctx, 20, 18, 224, 58);
  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(track.circuit.name.toUpperCase(), 34, 35);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px "Segoe UI", sans-serif';
  ctx.fillText(`LAP ${Math.max(1, player.lap)}/${track.circuit.laps}`, 34, 62);
  ctx.fillStyle = '#E2EBF5';
  ctx.font = '700 15px Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(formatRaceClock(raceTime), 230, 61);

  // Top-Right: Position badge
  drawPill(ctx, 1114, 18, 146, 58);
  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('POSITION', 1130, 35);
  ctx.fillStyle = pos === 1 ? '#FFD633' : (pos <= 3 ? '#F4F7FA' : '#CBD5E1');
  ctx.font = '900 26px "Segoe UI", sans-serif';
  ctx.fillText(`P${pos}`, 1130, 64);
  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 16px "Segoe UI", sans-serif';
  ctx.fillText(`/${standings.length}`, 1172, 63);

  // Bottom-Left: Crisp track minimap showing iconic circuit shape
  drawTrackMinimap(ctx, track, state.cars, 20, 560, 164, 140);

  // Bottom-Right: Compact radial RPM arc + bold KM/H + gear + slim draft bar
  drawSpeedAndGearCluster(ctx, player, kmh, 1068, 578);

  // Transient 5-light F1 launch gantry HUD + rev sweet-spot bar
  if (launch.active) {
    drawLaunchGantryLights(ctx, launch, player);
  }

  // Non-blocking top podium ribbon on finish (keeps checkered line & cars 100% visible!)
  if (player.finished) {
    drawFinishRibbon(ctx, standings, player, track.circuit.name);
  }
}

function drawPill(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(14, 22, 34, 0.80)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function drawTrackMinimap(ctx, track, cars, x, y, w, h) {
  drawPill(ctx, x, y, w, h);
  const b = track.bounds;
  const pad = 16;
  const tw = b.maxX - b.minX;
  const th = b.maxY - b.minY;
  const scale = Math.min((w - pad * 2) / tw, (h - pad * 2) / th);
  const ox = x + (w - tw * scale) * 0.5 - b.minX * scale;
  const oy = y + (h - th * scale) * 0.5 - b.minY * scale;

  ctx.save();
  ctx.beginPath();
  track.samples.forEach((pt, idx) => {
    const px = ox + pt.x * scale;
    const py = oy + pt.y * scale;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Start/finish tick
  const s0 = track.samples[0];
  ctx.fillStyle = '#FFD633';
  ctx.fillRect(ox + s0.x * scale - 4, oy + s0.y * scale - 4, 8, 8);

  // Car dots
  for (const c of cars) {
    ctx.fillStyle = c.isPlayer ? '#FF3B30' : '#7DD3FC';
    ctx.beginPath();
    ctx.arc(ox + c.x * scale, oy + c.y * scale, c.isPlayer ? 5.2 : 3.4, 0, Math.PI * 2);
    ctx.fill();
    if (c.isPlayer) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSpeedAndGearCluster(ctx, player, kmh, x, y) {
  drawPill(ctx, x, y, 192, 122);

  // Radial RPM arc
  const cx = x + 64;
  const cy = y + 66;
  const r = 42;
  ctx.save();
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
  ctx.stroke();

  const span = Math.PI * 1.44;
  const endAng = Math.PI * 0.78 + span * Math.min(1, player.rpm);
  ctx.strokeStyle = player.rpm > 0.86 ? '#FF4D4F' : (player.apexBoostTimer > 0 ? '#22C55E' : '#38BDF8');
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.78, endAng);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 28px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(kmh), cx, cy + 4);
  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.fillText('KM/H', cx, cy + 19);

  // Gear indicator
  ctx.fillStyle = '#FFD633';
  ctx.font = '900 32px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`G${player.gear}`, x + 148, y + 54);

  // Draft / Boost slim bar
  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(player.boosting ? 'BOOST' : 'DRAFT', x + 118, y + 82);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 118, y + 89, 60, 8);
  ctx.fillStyle = player.boosting ? '#38BDF8' : (player.draftCharge >= 0.35 ? '#22C55E' : '#64748B');
  ctx.fillRect(x + 118, y + 89, 60 * player.draftCharge, 8);
  ctx.restore();
}

export function drawLaunchGantryLights(ctx, launch, player) {
  const bx = 450;
  const by = 22;
  const bw = 380;
  const bh = 74;
  drawPill(ctx, bx, by, bw, bh);

  for (let i = 0; i < 5; i++) {
    const lx = bx + 54 + i * 68;
    const ly = by + 30;
    const lit = !launch.go && i < launch.lightsLit;
    ctx.fillStyle = '#0B1018';
    ctx.beginPath();
    ctx.arc(lx, ly, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = launch.go ? '#22C55E' : (lit ? '#FF2A2A' : '#352226');
    ctx.beginPath();
    ctx.arc(lx, ly, 11.5, 0, Math.PI * 2);
    ctx.fill();
    if (lit || launch.go) {
      ctx.fillStyle = launch.go ? 'rgba(34,197,94,0.32)' : 'rgba(255,42,42,0.38)';
      ctx.beginPath();
      ctx.arc(lx, ly, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Launch rev sweet-spot gauge
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(bx + 36, by + 56, bw - 72, 7);
  ctx.fillStyle = 'rgba(34, 197, 94, 0.62)';
  ctx.fillRect(bx + 36 + (bw - 72) * 0.62, by + 55, (bw - 72) * 0.22, 9);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(bx + 36 + (bw - 72) * Math.min(1, player.rpm) - 3, by + 53, 6, 13);
}

export function drawFinishRibbon(ctx, standings, player, circuitName) {
  const rankIdx = standings.findIndex((c) => c.id === player.id);
  const ord = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'][rankIdx] ?? `${rankIdx + 1}TH`;
  const rx = 276;
  const ry = 18;
  const rw = 728;
  const rh = 64;

  drawPill(ctx, rx, ry, rw, rh);
  // Checkered left accent strip
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#161C24';
      ctx.fillRect(rx + 12 + c * 10, ry + 12 + r * 10, 10, 10);
    }
  }

  ctx.fillStyle = '#FFD633';
  ctx.font = '900 24px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SOLARIS CUP · ${ord} (+10 PTS)`, rx + 46, ry + 34);

  const p2 = standings[1];
  const p3 = standings[2];
  const g2 = p2 ? `+${(Math.max(0.06, Math.abs(player.totalProgress - p2.totalProgress) / 420)).toFixed(2)}s` : '';
  const g3 = p3 ? `+${(Math.max(0.14, Math.abs(player.totalProgress - p3.totalProgress) / 420)).toFixed(2)}s` : '';

  ctx.fillStyle = '#DCE6F2';
  ctx.font = '600 13px Consolas, monospace';
  ctx.fillText(`${circuitName}  |  ${formatRaceClock(player.finishTime)}  |  P2 M.Conti ${g2}  |  P3 K.Sato ${g3}  |  [R] NEXT`, rx + 46, ry + 54);
}

export function drawGarageOverlay(ctx, state) {
  const { selectedTrackIdx, selectedCarIdx, track } = state;
  // Soft translucent scrim keeping live sunlit circuit visibly animated behind
  ctx.save();
  ctx.fillStyle = 'rgba(12, 20, 32, 0.52)';
  ctx.fillRect(0, 0, 1280, 720);

  // Header
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SOLARIS GRAND PRIX', 52, 76);
  ctx.fillStyle = '#FFD633';
  ctx.font = '700 15px "Segoe UI", sans-serif';
  ctx.fillText('4-ROUND SOLARIS CUP  ·  4 EXTRUDED CAR CLASSES  ·  4 DISTINCT CIRCUITS  ·  6 NAMED RIVALS', 54, 104);

  // 4 Car Cards with live 2.5D extruded car models
  const cardW = 278;
  const cardH = 228;
  const startX = 52;
  const cardY = 136;

  CAR_CLASSES.forEach((car, idx) => {
    const cx = startX + idx * (cardW + 22);
    const active = idx === selectedCarIdx;
    ctx.fillStyle = active ? 'rgba(22, 36, 54, 0.92)' : 'rgba(14, 22, 34, 0.80)';
    ctx.beginPath();
    ctx.roundRect(cx, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.strokeStyle = active ? '#FFD633' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();

    // Mini asphalt pad + oversized 2.5D car preview
    ctx.fillStyle = '#36404D';
    ctx.beginPath();
    ctx.roundRect(cx + 16, cardY + 16, cardW - 32, 86, 8);
    ctx.fill();
    drawExtrudedCar(ctx, {
      spec: car,
      primary: car.primary,
      secondary: car.secondary,
      accent: car.accent,
      steerAngle: 0.16,
      braking: false,
      drafting: false,
      boosting: false,
      speed: 0,
    }, false, { x: cx + cardW * 0.5, y: cardY + 62, angle: -0.22, scale: 1.55 });

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 19px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(car.name, cx + 18, cardY + 126);
    ctx.fillStyle = '#9FB3C8';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText(car.category, cx + 18, cardY + 144);

    const bars = [
      ['SPD', car.stats.speed, '#38BDF8'],
      ['BRK', car.stats.brake, '#F97316'],
      ['GRP', car.stats.grip, '#22C55E'],
      ['DRF', car.stats.drift, '#EAB308'],
    ];
    bars.forEach(([label, val, col], bi) => {
      const by = cardY + 162 + bi * 15;
      ctx.fillStyle = '#9FB3C8';
      ctx.font = '700 10px Consolas, monospace';
      ctx.fillText(label, cx + 18, by + 7);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(cx + 52, by, cardW - 72, 7);
      ctx.fillStyle = col;
      ctx.fillRect(cx + 52, by, ((cardW - 72) * val) / 100, 7);
    });
  });

  // 4 Circuit Cards aligned symmetrically under the 4 Car Cards
  const tW = 278;
  const tH = 196;
  const tY = 394;
  TRACK_CIRCUITS.forEach((circ, idx) => {
    const tx = 52 + idx * (tW + 22);
    const active = idx === selectedTrackIdx;
    ctx.fillStyle = active ? 'rgba(22, 36, 54, 0.92)' : 'rgba(14, 22, 34, 0.80)';
    ctx.beginPath();
    ctx.roundRect(tx, tY, tW, tH, 14);
    ctx.fill();
    ctx.strokeStyle = active ? '#FFD633' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();

    // Biome swatch + unmistakable circuit silhouette
    ctx.fillStyle = circ.palette.grassA;
    ctx.beginPath();
    ctx.roundRect(tx + 14, tY + 14, tW - 28, 96, 10);
    ctx.fill();
    drawMiniCircuitOutline(ctx, circ.controlPoints, tx + 24, tY + 20, tW - 48, 84);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.fillText(`R${idx + 1} · ${circ.name}`, tx + 16, tY + 136);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText(circ.subtitle, tx + 16, tY + 156);
    ctx.fillStyle = '#9FB3C8';
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillText(`${circ.laps} LAPS · ${circ.theme.toUpperCase()}`, tx + 16, tY + 178);
  });

  // Start Race button + controls hint
  ctx.fillStyle = '#E0322B';
  ctx.beginPath();
  ctx.roundRect(52, 618, 312, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 18px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START GRAND PRIX  [ENTER]', 208, 652);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#E2EBF5';
  ctx.font = '600 14px "Segoe UI", sans-serif';
  ctx.fillText('WASD / Arrows: Drive   ·   Space: Drift   ·   Shift / Click: Boost   ·   R: Restart   ·   Esc: Garage', 386, 651);

  ctx.restore();
}

function drawMiniCircuitOutline(ctx, pts, x, y, w, h) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const scale = Math.min((w - 16) / (maxX - minX), (h - 16) / (maxY - minY));
  const ox = x + (w - (maxX - minX) * scale) * 0.5 - minX * scale;
  const oy = y + (h - (maxY - minY) * scale) * 0.5 - minY * scale;

  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = ox + p.x * scale;
    const py = oy + p.y * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}
