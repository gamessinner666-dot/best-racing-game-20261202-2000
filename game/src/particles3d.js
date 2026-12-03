// 3D volumetric drift smoke billboards, directional scrape sparks, track-hugging skidmarks, and finish confetti

import * as THREE from '../vendor/three.module.min.js';

function createSoftSmokeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.5, 'rgba(240,245,250,0.45)');
  g.addColorStop(1.0, 'rgba(240,245,250,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createParticleSystem3D(scene) {
  const smokeTex = createSoftSmokeTexture();
  const smokePool = [];
  const sparkPool = [];
  const skidPool = [];
  const confettiPool = [];

  // Pre-allocate pools for zero-GC 60 FPS performance
  for (let i = 0; i < 120; i++) {
    const mat = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false });
    const spr = new THREE.Sprite(mat);
    spr.visible = false;
    scene.add(spr);
    smokePool.push({ mesh: spr, mat, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.7, baseScale: 1 });
  }

  // Crisp elongated bright spark streaks (no chunky orange blocks!)
  const sparkGeo = new THREE.BoxGeometry(0.045, 0.045, 1.15);
  for (let i = 0; i < 110; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfff8c8 : 0xffaa2b, transparent: true, opacity: 0 });
    const m = new THREE.Mesh(sparkGeo, mat);
    m.visible = false;
    scene.add(m);
    sparkPool.push({ mesh: m, mat, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.32 });
  }

  const skidGeo = new THREE.PlaneGeometry(0.46, 1.55);
  skidGeo.rotateX(-Math.PI * 0.5);
  const skidMat = new THREE.MeshBasicMaterial({ color: 0x0c0f14, transparent: true, opacity: 0.72, depthWrite: false });
  for (let i = 0; i < 220; i++) {
    const m = new THREE.Mesh(skidGeo, skidMat);
    m.visible = false;
    scene.add(m);
    skidPool.push({ mesh: m });
  }

  const confGeo = new THREE.PlaneGeometry(0.45, 0.24);
  const confColors = [0xff4d4f, 0xffd633, 0x2ec4b6, 0xffffff, 0xff9f1c, 0x3a86ff];
  for (let i = 0; i < 90; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: confColors[i % confColors.length], side: THREE.DoubleSide });
    const m = new THREE.Mesh(confGeo, mat);
    m.visible = false;
    scene.add(m);
    confettiPool.push({ mesh: m, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 3.0 });
  }

  return {
    smokePool,
    smokeCursor: 0,
    sparkPool,
    sparkCursor: 0,
    skidPool,
    skidCursor: 0,
    confettiPool,
    seed: 777123,
  };
}

function nextRand(fx) {
  fx.seed = (fx.seed * 1664525 + 1013904223) >>> 0;
  return fx.seed / 4294967296;
}

export function emitSkidmark3D(fx, x, y, z, angle) {
  const slot = fx.skidPool[fx.skidCursor];
  fx.skidCursor = (fx.skidCursor + 1) % fx.skidPool.length;
  slot.mesh.position.set(x, y + 0.04, z);
  slot.mesh.rotation.set(0, Math.PI * 0.5 - angle, 0);
  slot.mesh.visible = true;
}

export function emitDriftSmoke3D(fx, x, y, z, vx, vz, isGravel) {
  const p = fx.smokePool[fx.smokeCursor];
  fx.smokeCursor = (fx.smokeCursor + 1) % fx.smokePool.length;
  p.active = true;
  p.life = 0;
  p.maxLife = 0.55 + nextRand(fx) * 0.35;
  p.baseScale = 1.2 + nextRand(fx) * 0.8;
  p.vx = vx * 0.2 + (nextRand(fx) - 0.5) * 2.5;
  p.vy = 1.4 + nextRand(fx) * 1.6;
  p.vz = vz * 0.2 + (nextRand(fx) - 0.5) * 2.5;
  p.mat.color.setHex(isGravel ? 0xdcc496 : 0xf4f7fb);
  p.mat.opacity = 0.62;
  p.mesh.position.set(x, y + 0.35, z);
  p.mesh.scale.set(p.baseScale, p.baseScale, 1);
  p.mesh.visible = true;
}

export function emitScrapeSparks3D(fx, x, y, z, vx, vz, count = 6) {
  for (let i = 0; i < count; i++) {
    const s = fx.sparkPool[fx.sparkCursor];
    fx.sparkCursor = (fx.sparkCursor + 1) % fx.sparkPool.length;
    s.active = true;
    s.life = 0;
    s.maxLife = 0.24 + nextRand(fx) * 0.22;
    s.vx = vx * 0.35 + (nextRand(fx) - 0.5) * 14;
    s.vy = 2.8 + nextRand(fx) * 6.5;
    s.vz = vz * 0.35 + (nextRand(fx) - 0.5) * 14;
    s.mat.opacity = 1.0;
    s.mesh.position.set(x, y + 0.45, z);
    s.mesh.lookAt(x + s.vx, y + 0.45 + s.vy, z + s.vz);
    s.mesh.visible = true;
  }
}

export function emitFinishConfetti3D(fx, x, y, z) {
  for (let i = 0; i < fx.confettiPool.length; i++) {
    const c = fx.confettiPool[i];
    c.active = true;
    c.life = 0;
    c.maxLife = 2.6 + nextRand(fx) * 1.4;
    const a = nextRand(fx) * Math.PI * 2;
    const r = 2 + nextRand(fx) * 14;
    c.vx = Math.cos(a) * r;
    c.vy = 5 + nextRand(fx) * 9;
    c.vz = Math.sin(a) * r;
    c.mesh.position.set(x + (nextRand(fx) - 0.5) * 10, y + 3.5 + nextRand(fx) * 3, z + (nextRand(fx) - 0.5) * 10);
    c.mesh.visible = true;
  }
}

export function updateParticles3D(fx, dt) {
  for (const p of fx.smokePool) {
    if (!p.active) continue;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    const t = p.life / p.maxLife;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    const sc = p.baseScale * (1 + t * 2.2);
    p.mesh.scale.set(sc, sc, 1);
    p.mat.opacity = (1 - t) * 0.58;
  }

  for (const s of fx.sparkPool) {
    if (!s.active) continue;
    s.life += dt;
    if (s.life >= s.maxLife) {
      s.active = false;
      s.mesh.visible = false;
      continue;
    }
    const t = s.life / s.maxLife;
    s.vy -= 18 * dt;
    s.mesh.position.x += s.vx * dt;
    s.mesh.position.y = Math.max(0.15, s.mesh.position.y + s.vy * dt);
    s.mesh.position.z += s.vz * dt;
    s.mat.opacity = 1 - t;
  }

  for (const c of fx.confettiPool) {
    if (!c.active) continue;
    c.life += dt;
    if (c.life >= c.maxLife) {
      c.active = false;
      c.mesh.visible = false;
      continue;
    }
    c.vy -= 6.5 * dt;
    c.mesh.position.x += c.vx * dt;
    c.mesh.position.y += c.vy * dt;
    c.mesh.position.z += c.vz * dt;
    c.mesh.rotation.x += 5.5 * dt;
    c.mesh.rotation.y += 4.2 * dt;
  }
}
