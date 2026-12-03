// Minimal edge-anchored 2D HUD overlay, 3D-projected rival tags, named corners, and Showroom UI

import * as THREE from '../vendor/three.module.min.js';
import { CAR_CLASSES } from './cars.js';
import { TRACK_CIRCUITS, getActiveCornerName } from './tracks.js';

const projVec = new THREE.Vector3();

export function formatRaceClock(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00.00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export function drawRaceHud(ctx, state, camera) {
  ctx.clearRect(0, 0, 1280, 720);
  const { player, standings, track, raceTime, launch } = state;
  if (!player) return;

  // 1. Clean Top-Center Broadcast Corner & Early-Brake Callout (replaces cluttered floating road tags!)
  const cornerName = getActiveCornerName(track, player.s);
  if (!launch.active && !player.finished) {
    drawCornerAndMirrorHeader(ctx, state, cornerName);
  }

  // 2. Radial corner speed lines above 74% top speed (stays strictly at outer frame edges)
  if (player.speed > player.spec.topSpeed * 0.74) {
    const intensity = Math.min(1, (player.speed - player.spec.topSpeed * 0.74) / (player.spec.topSpeed * 0.28));
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.20 * intensity})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + raceTime * 0.7;
      ctx.beginPath();
      ctx.moveTo(640 + Math.cos(a) * 535, 360 + Math.sin(a) * 315);
      ctx.lineTo(640 + Math.cos(a) * 760, 360 + Math.sin(a) * 440);
      ctx.stroke();
    }
    ctx.restore();
  }

  const rankIdx = standings.findIndex((c) => c.id === player.id);
  const pos = rankIdx >= 0 ? rankIdx + 1 : 1;
  const kmh = Math.round(player.speed * 3.45);

  // Top-Left: Lap, timer, circuit name
  drawPill(ctx, 20, 18, 252, cornerName ? 76 : 58);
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
  ctx.fillText(formatRaceClock(raceTime), 258, 61);
  if (cornerName) {
    ctx.fillStyle = '#FFD633';
    ctx.font = '800 11px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(cornerName, 34, 83);
  }

  // Top-Right: Position badge + compact top-4 live gap tower
  drawPill(ctx, 1084, 18, 176, 128);
  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('POSITION', 1098, 34);
  ctx.fillStyle = pos === 1 ? '#FFD633' : '#FFFFFF';
  ctx.font = '900 24px "Segoe UI", sans-serif';
  ctx.fillText(`P${pos}`, 1098, 58);
  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 14px "Segoe UI", sans-serif';
  ctx.fillText(`/${standings.length}`, 1134, 57);

  // Compact 4-row live gap strip inside the top-right pill
  const leader = standings[0];
  for (let i = 0; i < Math.min(4, standings.length); i++) {
    const c = standings[i];
    const ry = 78 + i * 17;
    ctx.fillStyle = c.isPlayer ? '#FFD633' : '#CBD5E1';
    ctx.font = c.isPlayer ? '800 11px Consolas, monospace' : '600 11px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} ${c.tag}`, 1098, ry);
    ctx.textAlign = 'right';
    const gapSec = Math.max(0, (leader.totalProgress - c.totalProgress) / 62);
    ctx.fillText(i === 0 ? 'LEAD' : `+${gapSec.toFixed(2)}s`, 1246, ry);
  }

  // Bottom-Left: Crisp track minimap showing iconic 3D circuit shape
  drawTrackMinimap(ctx, track, state.cars, 20, 560, 168, 140);

  // Bottom-Right: Radial RPM arc, bold KM/H, Gear, and Apex/Draft boost gauge
  drawSpeedCluster(ctx, player, kmh, 1064, 576);

  // Transient 5-light F1 launch rev-zone HUD
  if (launch.active) {
    drawLaunchOverlay(ctx, launch, player);
  }

  // Non-blocking top podium ribbon on finish
  if (player.finished) {
    drawFinishRibbon(ctx, standings, player, track.circuit.name);
  }
}

function drawCornerAndMirrorHeader(ctx, state, cornerName) {
  const { player, cars } = state;
  // Compact Rear-View Radar/Mirror strip + Early-Brake KERS badge at top-center (off the road!)
  const mx = 465;
  const my = 16;
  const mw = 350;
  const mh = 54;
  drawPill(ctx, mx, my, mw, mh);

  // Rear-view mirror horizon & approaching chasing cars
  ctx.save();
  ctx.fillStyle = '#192638';
  ctx.fillRect(mx + 12, my + 8, 122, 38);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + 12, my + 8, 122, 38);
  ctx.fillStyle = '#2B3440';
  ctx.fillRect(mx + 13, my + 24, 120, 21);

  const fx = Math.cos(player.angle);
  const fz = Math.sin(player.angle);
  const rx = -fz;
  const rz = fx;
  for (const c of cars) {
    if (c.isPlayer) continue;
    const dx = c.x - player.x;
    const dz = c.z - player.z;
    const behind = -(dx * fx + dz * fz);
    if (behind > 2 && behind < 42) {
      const lat = dx * rx + dz * rz;
      const px = mx + 73 - Math.max(-46, Math.min(46, lat * 4.2));
      const sz = Math.max(4, 12 - behind * 0.22);
      ctx.fillStyle = c.primary;
      ctx.fillRect(px - sz, my + 32 - sz * 0.5, sz * 2, sz * 0.9);
    }
  }
  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 8px Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('MIRROR', mx + 16, my + 17);

  // Corner braking callout + Early-Brake KERS status
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillText(cornerName || 'CLEAN SECTOR · FULL THROTTLE', mx + 146, my + 24);
  if (player.braking) {
    ctx.fillStyle = '#22C55E';
    ctx.font = '900 12px Consolas, monospace';
    ctx.fillText('EARLY BRAKE · +APEX KERS', mx + 146, my + 42);
  } else if (player.apexBoostTimer > 0) {
    ctx.fillStyle = '#38BDF8';
    ctx.font = '900 12px Consolas, monospace';
    ctx.fillText('APEX EXIT SURGE ACTIVE', mx + 146, my + 42);
  } else {
    ctx.fillStyle = '#FFD633';
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillText('BRAKE AT GREEN ZONE → KERS', mx + 146, my + 42);
  }
  ctx.restore();
}

function drawPill(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 20, 32, 0.78)';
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
  const tz = b.maxZ - b.minZ;
  const scale = Math.min((w - pad * 2) / tw, (h - pad * 2) / tz);
  const ox = x + (w - tw * scale) * 0.5 - b.minX * scale;
  const oy = y + (h - tz * scale) * 0.5 - b.minZ * scale;

  ctx.save();
  ctx.beginPath();
  track.samples.forEach((pt, i) => {
    const px = ox + pt.x * scale;
    const py = oy + pt.z * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const s0 = track.samples[0];
  ctx.fillStyle = '#FFD633';
  ctx.fillRect(ox + s0.x * scale - 4, oy + s0.z * scale - 4, 8, 8);

  for (const c of cars) {
    ctx.fillStyle = c.isPlayer ? '#FF3B30' : '#7DD3FC';
    ctx.beginPath();
    ctx.arc(ox + c.x * scale, oy + c.z * scale, c.isPlayer ? 5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (c.isPlayer) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSpeedCluster(ctx, player, kmh, x, y) {
  drawPill(ctx, x, y, 196, 124);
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

  const endAng = Math.PI * 0.78 + Math.PI * 1.44 * Math.min(1, player.rpm);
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

  ctx.fillStyle = '#FFD633';
  ctx.font = '900 32px "Segoe UI", sans-serif';
  ctx.fillText(`G${player.gear}`, x + 150, y + 54);

  ctx.fillStyle = player.apexBoostTimer > 0 ? '#22C55E' : (player.braking ? '#FFD633' : '#9FB3C8');
  ctx.font = '800 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    player.boosting ? 'KERS OVERDRIVE' : (player.apexBoostTimer > 0 ? 'APEX SURGE' : (player.braking ? 'BRAKE KERS +' : 'APEX KERS')),
    x + 112,
    y + 82,
  );
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 112, y + 89, 72, 9);
  ctx.fillStyle = player.boosting ? '#38BDF8' : (player.braking ? '#FFD633' : (player.draftCharge >= 0.35 ? '#22C55E' : '#64748B'));
  ctx.fillRect(x + 112, y + 89, 72 * player.draftCharge, 9);
  ctx.restore();
}

function drawLaunchOverlay(ctx, launch, player) {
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
  }
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(bx + 36, by + 56, bw - 72, 7);
  ctx.fillStyle = 'rgba(34, 197, 94, 0.65)';
  ctx.fillRect(bx + 36 + (bw - 72) * 0.62, by + 55, (bw - 72) * 0.22, 9);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(bx + 36 + (bw - 72) * Math.min(1, player.rpm) - 3, by + 53, 6, 13);
}

function drawFinishRibbon(ctx, standings, player, circuitName) {
  const rankIdx = standings.findIndex((c) => c.id === player.id);
  const ord = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][rankIdx] ?? `${rankIdx + 1}TH`;
  const pts = [10, 8, 6, 5, 4, 3, 2, 1][rankIdx] ?? 1;

  // Broadcast side-anchored Victory & Photo-Finish Classification Card (leaves center checkered finish 100% open!)
  const rx = 20;
  const ry = 104;
  const rw = 316;
  const rh = 248;
  drawPill(ctx, rx, ry, rw, rh);

  // Gold / checkered header bar
  ctx.fillStyle = 'rgba(255, 214, 51, 0.16)';
  ctx.fillRect(rx + 2, ry + 2, rw - 4, 58);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#161C24';
      ctx.fillRect(rx + 14 + c * 9, ry + 12 + r * 9, 9, 9);
    }
  }
  ctx.fillStyle = '#FFD633';
  ctx.font = '900 22px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${ord} PLACE VICTORY`, rx + 42, ry + 32);
  ctx.fillStyle = '#E2EBF5';
  ctx.font = '700 11px Consolas, monospace';
  ctx.fillText(`PHOTO FINISH  ·  +${pts} CUP PTS`, rx + 42, ry + 50);

  // Top 5 finishers with exact time gaps
  const leader = standings[0];
  for (let i = 0; i < Math.min(5, standings.length); i++) {
    const c = standings[i];
    const y = ry + 84 + i * 25;
    if (c.isPlayer) {
      ctx.fillStyle = 'rgba(255, 214, 51, 0.16)';
      ctx.fillRect(rx + 12, y - 15, rw - 24, 21);
    }
    ctx.fillStyle = c.isPlayer ? '#FFD633' : '#FFFFFF';
    ctx.font = c.isPlayer ? '800 13px Consolas, monospace' : '600 13px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${c.name}`, rx + 18, y);
    ctx.textAlign = 'right';
    const gap = (leader && i > 0) ? `+${Math.max(0.06, Math.abs(leader.totalProgress - c.totalProgress) / 62).toFixed(2)}s` : formatRaceClock(player.finishTime);
    ctx.fillText(gap, rx + rw - 18, y);
  }

  ctx.fillStyle = '#9FB3C8';
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${circuitName.toUpperCase()}  ·  [R] RESTART  ·  [ESC] SHOWROOM`, rx + 16, ry + rh - 14);
}

export function drawShowroomHud(ctx, state) {
  ctx.clearRect(0, 0, 1280, 720);
  const { selectedCarIdx, selectedTrackIdx } = state;

  // Top Header — leaves center 3D showroom completely clear so all 4 sculpted clearcoat cars shine!
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SOLARIS GRAND PRIX', 44, 62);
  ctx.fillStyle = '#FFD633';
  ctx.font = '700 14px "Segoe UI", sans-serif';
  ctx.fillText('3D PBR CIRCUIT RACER  ·  4-ROUND SOLARIS CUP  ·  EARLY-BRAKE APEX KERS  ·  8-CAR PACK', 46, 86);

  // Bottom-docked 4 Car Spec Cards aligned directly below the 4 3D cars on the studio plinth
  const cardW = 286;
  const cardY = 434;
  CAR_CLASSES.forEach((car, idx) => {
    const cx = 44 + idx * (cardW + 16);
    const active = idx === selectedCarIdx;
    ctx.fillStyle = active ? 'rgba(18, 32, 48, 0.90)' : 'rgba(12, 20, 32, 0.78)';
    ctx.beginPath();
    ctx.roundRect(cx, cardY, cardW, 124, 12);
    ctx.fill();
    ctx.strokeStyle = active ? '#FFD633' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = active ? 2.5 : 1.2;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 17px "Segoe UI", sans-serif';
    ctx.fillText(`#${car.number}  ${car.name}`, cx + 14, cardY + 26);
    ctx.fillStyle = '#9FB3C8';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.fillText(car.category, cx + 14, cardY + 43);

    const bars = [
      ['SPD', car.stats.speed, '#38BDF8'],
      ['BRK', car.stats.brake, '#F97316'],
      ['GRP', car.stats.grip, '#22C55E'],
      ['DRF', car.stats.drift, '#EAB308'],
    ];
    bars.forEach(([label, val, col], bi) => {
      const by = cardY + 56 + bi * 15;
      ctx.fillStyle = '#9FB3C8';
      ctx.font = '700 10px Consolas, monospace';
      ctx.fillText(label, cx + 14, by + 7);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(cx + 46, by, cardW - 60, 7);
      ctx.fillStyle = col;
      ctx.fillRect(cx + 46, by, ((cardW - 60) * val) / 100, 7);
    });
  });

  // 4 Circuit Selector Strip with unmistakable track silhouettes
  const tY = 574;
  TRACK_CIRCUITS.forEach((circ, idx) => {
    const tx = 44 + idx * (cardW + 16);
    const active = idx === selectedTrackIdx;
    ctx.fillStyle = active ? 'rgba(18, 32, 48, 0.90)' : 'rgba(12, 20, 32, 0.78)';
    ctx.beginPath();
    ctx.roundRect(tx, tY, cardW, 74, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#FFD633' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = active ? 2.5 : 1.2;
    ctx.stroke();

    drawMiniCircuitShape(ctx, circ.controlPoints, tx + 10, tY + 10, 66, 54);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 15px "Segoe UI", sans-serif';
    ctx.fillText(`R${idx + 1} · ${circ.name}`, tx + 86, tY + 31);
    ctx.fillStyle = '#9FB3C8';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.fillText(circ.subtitle, tx + 86, tY + 51);
  });

  // Start Race button + controls
  ctx.fillStyle = '#D62828';
  ctx.beginPath();
  ctx.roundRect(44, 660, 290, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 16px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START SOLARIS CUP  [ENTER]', 189, 688);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 13px "Segoe UI", sans-serif';
  ctx.fillText('WASD / Arrows: Drive  ·  Space: Drift  ·  Shift/Click: Overdrive  ·  C: Camera  ·  R: Restart  ·  Esc: Showroom', 356, 687);
}

function drawMiniCircuitShape(ctx, pts, x, y, w, h) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const scale = Math.min((w - 10) / (maxX - minX), (h - 10) / (maxZ - minZ));
  const ox = x + (w - (maxX - minX) * scale) * 0.5 - minX * scale;
  const oy = y + (h - (maxZ - minZ) * scale) * 0.5 - minZ * scale;

  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = ox + p.x * scale;
    const py = oy + p.z * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}
