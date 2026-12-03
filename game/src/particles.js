// Persistent rubber skidmark layer plus volumetric drift smoke, barrier sparks, and finish confetti

export function createParticleSystem(bounds) {
  const width = Math.ceil(bounds.maxX - bounds.minX);
  const height = Math.ceil(bounds.maxY - bounds.minY);
  const skidCanvas = document.createElement('canvas');
  skidCanvas.width = width;
  skidCanvas.height = height;
  const skidCtx = skidCanvas.getContext('2d');

  return {
    bounds,
    skidCanvas,
    skidCtx,
    smoke: [],
    sparks: [],
    confetti: [],
    seed: 90210,
  };
}

function nextRand(fx) {
  fx.seed = (fx.seed * 1664525 + 1013904223) >>> 0;
  return fx.seed / 4294967296;
}

export function emitSkidmark(fx, wx, wy, dirX, dirY, alpha, isGravel) {
  const ctx = fx.skidCtx;
  const x = wx - fx.bounds.minX;
  const y = wy - fx.bounds.minY;
  ctx.save();
  ctx.strokeStyle = isGravel
    ? `rgba(116, 92, 58, ${alpha * 0.8})`
    : `rgba(18, 22, 28, ${alpha})`;
  ctx.lineWidth = isGravel ? 6.5 : 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - dirX * 5, y - dirY * 5);
  ctx.lineTo(x + dirX * 5, y + dirY * 5);
  ctx.stroke();
  ctx.restore();
}

export function emitDriftSmoke(fx, x, y, vx, vy, isGravel) {
  if (fx.smoke.length > 260) fx.smoke.shift();
  fx.smoke.push({
    x: x + (nextRand(fx) - 0.5) * 6,
    y: y + (nextRand(fx) - 0.5) * 6,
    vx: vx + (nextRand(fx) - 0.5) * 26,
    vy: vy + (nextRand(fx) - 0.5) * 26,
    r: 6 + nextRand(fx) * 5,
    maxR: 22 + nextRand(fx) * 14,
    life: 0,
    maxLife: 0.55 + nextRand(fx) * 0.35,
    color: isGravel ? '218, 195, 148' : '246, 248, 252',
  });
}

export function emitScrapeSparks(fx, x, y, vx, vy, count = 6) {
  for (let i = 0; i < count; i++) {
    if (fx.sparks.length > 220) fx.sparks.shift();
    const spread = (nextRand(fx) - 0.5) * 1.4;
    const speed = 120 + nextRand(fx) * 210;
    const baseAngle = Math.atan2(vy, vx) + spread;
    fx.sparks.push({
      x,
      y,
      vx: Math.cos(baseAngle) * speed,
      vy: Math.sin(baseAngle) * speed,
      life: 0,
      maxLife: 0.22 + nextRand(fx) * 0.22,
      bright: nextRand(fx) > 0.35,
    });
  }
}

export function emitFinishConfetti(fx, x, y, count = 72) {
  const colors = ['#FF4D4F', '#FFD633', '#2EC4B6', '#FFFFFF', '#FF9F1C', '#3A86FF'];
  for (let i = 0; i < count; i++) {
    const a = nextRand(fx) * Math.PI * 2;
    const spd = 60 + nextRand(fx) * 260;
    fx.confetti.push({
      x: x + (nextRand(fx) - 0.5) * 140,
      y: y + (nextRand(fx) - 0.5) * 90,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      rot: nextRand(fx) * Math.PI * 2,
      vrot: (nextRand(fx) - 0.5) * 12,
      w: 6 + nextRand(fx) * 5,
      h: 3 + nextRand(fx) * 3,
      color: colors[i % colors.length],
      life: 0,
      maxLife: 2.2 + nextRand(fx) * 1.2,
    });
  }
}

export function updateParticles(fx, dt) {
  for (let i = fx.smoke.length - 1; i >= 0; i--) {
    const p = fx.smoke[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      fx.smoke.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
  }

  for (let i = fx.sparks.length - 1; i >= 0; i--) {
    const s = fx.sparks[i];
    s.life += dt;
    if (s.life >= s.maxLife) {
      fx.sparks.splice(i, 1);
      continue;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.91;
    s.vy *= 0.91;
  }

  for (let i = fx.confetti.length - 1; i >= 0; i--) {
    const c = fx.confetti[i];
    c.life += dt;
    if (c.life >= c.maxLife) {
      fx.confetti.splice(i, 1);
      continue;
    }
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vx *= 0.96;
    c.vy *= 0.96;
    c.rot += c.vrot * dt;
  }
}
