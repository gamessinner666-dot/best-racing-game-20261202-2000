// Offline 3D WebGL world builder: procedural PMREM sky envMap, banked ribbon track, scenery, and 3D showroom

import * as THREE from '../vendor/three.module.min.js';
import { sampleTrackAt } from './tracks.js';
import { CAR_CLASSES, createCarEntity } from './cars.js';
import { buildSculptedCarMesh } from './carModels.js';

export function buildProceduralEnvMap(renderer, skySpec) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.00, skySpec.zenith);
  g.addColorStop(0.46, skySpec.horizon);
  g.addColorStop(0.50, skySpec.sun);
  g.addColorStop(0.54, skySpec.ground);
  g.addColorStop(1.00, '#1A2028');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // Bright sun disc for crisp metallic clearcoat specular reflection
  const sunGrad = ctx.createRadialGradient(184, 42, 2, 184, 42, 34);
  sunGrad.addColorStop(0, '#FFFFFF');
  sunGrad.addColorStop(0.35, skySpec.sun);
  sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(140, 6, 90, 74);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;

  // Neutral dark charcoal lower hemisphere for envMap so car paint never picks up green ground wash
  const envC = document.createElement('canvas');
  envC.width = 256;
  envC.height = 128;
  const ectx = envC.getContext('2d');
  const eg = ectx.createLinearGradient(0, 0, 0, 128);
  eg.addColorStop(0.00, skySpec.zenith);
  eg.addColorStop(0.47, skySpec.horizon);
  eg.addColorStop(0.50, '#FFFFFF');
  eg.addColorStop(0.53, '#222831');
  eg.addColorStop(1.00, '#10141A');
  ectx.fillStyle = eg;
  ectx.fillRect(0, 0, 256, 128);
  const envTex = new THREE.CanvasTexture(envC);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(envTex);
  pmrem.dispose();
  envTex.dispose();
  return { envMap: envRT.texture, envRT, skyTexture: tex };
}

function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#333A44';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle longitudinal tarmac streaks & fine micro-grain (zero grazing-angle white dot aliasing)
  let seed = 4242;
  for (let i = 0; i < 420; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const x = seed % 512;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const w = 2 + (seed % 6);
    ctx.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.016)' : 'rgba(0,0,0,0.032)';
    ctx.fillRect(x, 0, w, 512);
  }

  // Darker rubbered-in racing groove down center
  const groove = ctx.createLinearGradient(0, 0, 512, 0);
  groove.addColorStop(0.0, 'rgba(20,24,30,0)');
  groove.addColorStop(0.32, 'rgba(18,22,28,0.28)');
  groove.addColorStop(0.50, 'rgba(18,22,28,0.14)');
  groove.addColorStop(0.68, 'rgba(18,22,28,0.28)');
  groove.addColorStop(1.0, 'rgba(20,24,30,0)');
  ctx.fillStyle = groove;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp white track-edge lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.fillRect(10, 0, 10, 512);
  ctx.fillRect(492, 0, 10, 512);

  // Subtle dashed centerline guide
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let y = 0; y < 512; y += 64) ctx.fillRect(253, y, 6, 30);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createKerbTexture(colA, colB) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = `#${colA.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = `#${colB.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 64, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture(text) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 128, 96);
  ctx.strokeStyle = '#DC3226';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 86);
  ctx.fillStyle = '#121821';
  ctx.font = '900 50px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#FAFBFD' : '#141920';
      ctx.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRibbonMesh(samples, totalLength, offsetL, offsetR, yOffset, mat, repeatScale = 0.08) {
  const n = samples.length;
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const pt = samples[i % n];
    const sVal = i === n ? totalLength : pt.s;
    const sinB = Math.sin(pt.bank);
    const cosB = Math.cos(pt.bank);
    const lx = pt.x + pt.nx * offsetL * cosB;
    const ly = pt.y + offsetL * sinB + yOffset;
    const lz = pt.z + pt.nz * offsetL * cosB;
    const rx = pt.x + pt.nx * offsetR * cosB;
    const ry = pt.y + offsetR * sinB + yOffset;
    const rz = pt.z + pt.nz * offsetR * cosB;
    pos.push(lx, ly, lz, rx, ry, rz);
    uvs.push(0, sVal * repeatScale, 1, sVal * repeatScale);
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // Counter-clockwise upward (+Y) facing winding so asphalt, kerbs, and gravel render crisply
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildRaceScene(renderer, track) {
  const scene = new THREE.Scene();
  const circuit = track.circuit;
  const pal = circuit.palette;
  const { envMap, envRT, skyTexture } = buildProceduralEnvMap(renderer, circuit.sky);

  scene.environment = envMap;
  scene.background = skyTexture;
  scene.fog = new THREE.FogExp2(circuit.sky.fog, circuit.theme === 'twilight' ? 0.0024 : 0.0014);

  // Sun directional light + hemisphere sky fill
  const hemi = new THREE.HemisphereLight(
    circuit.theme === 'twilight' ? 0x5c82b8 : 0xd8ecff,
    pal.grass,
    circuit.theme === 'twilight' ? 0.85 : 0.95,
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(
    circuit.theme === 'golden' ? 0xffcb8a : (circuit.theme === 'twilight' ? 0x9ec0f0 : 0xfff8e6),
    circuit.theme === 'twilight' ? 1.45 : 2.35,
  );
  sun.position.set(85, 115, 65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 360;
  const d = 62;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  scene.add(sun.target);

  // Broad terrain ground plane + coastal ocean vista
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshStandardMaterial({ color: pal.grass, roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.y = -2.2;
  ground.receiveShadow = true;
  scene.add(ground);

  if (circuit.id === 'riviera' || circuit.id === 'kuroshio') {
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(1200, 1400),
      new THREE.MeshPhysicalMaterial({
        color: pal.water,
        metalness: 0.25,
        roughness: 0.14,
        clearcoat: 0.9,
        envMap,
        envMapIntensity: 1.2,
      }),
    );
    sea.rotation.x = -Math.PI * 0.5;
    sea.position.set(circuit.id === 'riviera' ? 760 : 0, -1.6, circuit.id === 'riviera' ? -80 : 620);
    scene.add(sea);
  }

  // Track ribbons: gravel shoulder, asphalt deck, crimson-ivory 3D kerbs, and outer Armco safety walls
  const hw = track.roadWidth * 0.5;
  const gravelMat = new THREE.MeshStandardMaterial({ color: pal.sand, roughness: 0.96 });
  scene.add(buildRibbonMesh(track.samples, track.totalLength, -hw - 6.5, hw + 6.5, -0.14, gravelMat, 0.05));

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(),
    roughness: 0.78,
    metalness: 0.06,
  });
  scene.add(buildRibbonMesh(track.samples, track.totalLength, -hw, hw, 0.0, asphaltMat, 0.06));

  const kerbMat = new THREE.MeshStandardMaterial({
    map: createKerbTexture(pal.kerbA, pal.kerbB),
    roughness: 0.65,
  });
  scene.add(buildRibbonMesh(track.samples, track.totalLength, -hw - 1.5, -hw + 0.2, 0.06, kerbMat, 0.22));
  scene.add(buildRibbonMesh(track.samples, track.totalLength, hw - 0.2, hw + 1.5, 0.06, kerbMat, 0.22));

  // Raised perimeter safety barriers
  const wallMat = new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.55, metalness: 0.25 });
  for (const side of [-1, 1]) {
    const off = side * (hw + 6.4);
    const n = track.samples.length;
    const pos = [];
    const idx = [];
    for (let i = 0; i <= n; i++) {
      const pt = track.samples[i % n];
      const wx = pt.x + pt.nx * off;
      const wz = pt.z + pt.nz * off;
      const wy = pt.y + off * Math.sin(pt.bank);
      pos.push(wx, wy - 0.3, wz, wx, wy + 1.25, wz);
    }
    for (let i = 0; i < n; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, wallMat));
  }

  // Checkered start/finish line + painted white staggered grid boxes
  const startPt = track.samples[0];
  const checkLine = new THREE.Mesh(
    new THREE.PlaneGeometry(track.roadWidth * 0.96, 3.6),
    new THREE.MeshStandardMaterial({ map: createCheckeredTexture(), roughness: 0.6 }),
  );
  checkLine.rotation.x = -Math.PI * 0.5;
  checkLine.rotation.z = startPt.angle + Math.PI * 0.5;
  checkLine.position.set(startPt.x, startPt.y + 0.05, startPt.z);
  scene.add(checkLine);

  const gridBoxMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.78, depthWrite: false });
  for (let slot = 0; slot < 8; slot++) {
    const gs = (track.totalLength - 8 - slot * 8.5 + track.totalLength) % track.totalLength;
    const gp = sampleTrackAt(track, gs);
    const side = slot % 2 === 0 ? -1 : 1;
    const lat = side * (track.roadWidth * 0.22);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.35), gridBoxMat);
    bar.rotation.x = -Math.PI * 0.5;
    bar.rotation.z = gp.angle + Math.PI * 0.5;
    bar.position.set(gp.x + gp.nx * lat + gp.ux * 2.5, gp.y + 0.05, gp.z + gp.nz * lat + gp.uz * 2.5);
    scene.add(bar);
  }

  // Painted emerald-green BRAKE chevron zones directly on tarmac before major hairpins (self-teaching Early-Brake KERS!)
  const brakeZoneMat = new THREE.MeshBasicMaterial({
    map: createBrakeZoneTexture(),
    transparent: true,
    depthWrite: false,
  });
  for (const ap of track.apexZones) {
    const bs = (ap.s - 20 + track.totalLength) % track.totalLength;
    const bp = sampleTrackAt(track, bs);
    const zone = new THREE.Mesh(new THREE.PlaneGeometry(track.roadWidth * 0.84, 18), brakeZoneMat);
    zone.rotation.x = -Math.PI * 0.5;
    zone.rotation.z = bp.angle + Math.PI * 0.5;
    zone.position.set(bp.x, bp.y + 0.045, bp.z);
    scene.add(zone);
  }

  const gantryGroup = new THREE.Group();
  gantryGroup.position.set(startPt.x, startPt.y, startPt.z);
  gantryGroup.rotation.y = Math.PI * 0.5 - startPt.angle;

  const trussMat = new THREE.MeshStandardMaterial({ color: 0x1b2432, metalness: 0.55, roughness: 0.38 });
  const redTrimMat = new THREE.MeshStandardMaterial({ color: 0xdc3226, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 10.5, 1.4), trussMat);
    pillar.position.set(s * (hw + 2.2), 5.25, 0);
    pillar.castShadow = true;
    gantryGroup.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(track.roadWidth + 5.6, 2.2, 1.8), trussMat);
  beam.position.set(0, 9.6, 0);
  beam.castShadow = true;
  gantryGroup.add(beam);

  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(track.roadWidth + 4.4, 1.25, 1.92),
    new THREE.MeshStandardMaterial({ map: createCheckeredTexture(), roughness: 0.45 }),
  );
  banner.position.set(0, 9.6, 0);
  gantryGroup.add(banner);

  const redCap = new THREE.Mesh(new THREE.BoxGeometry(track.roadWidth + 5.8, 0.32, 1.96), redTrimMat);
  redCap.position.set(0, 10.8, 0);
  gantryGroup.add(redCap);

  // 5 F1 start light pods mounted under the gantry
  const gantryLights = [];
  for (let i = 0; i < 5; i++) {
    const lx = -5.6 + i * 2.8;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.9), trussMat);
    housing.position.set(lx, 7.9, 0);
    gantryGroup.add(housing);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0x2a1416,
      emissive: 0xff2424,
      emissiveIntensity: 0.0,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bulbMat);
    bulb.position.set(lx, 7.9, -0.45);
    gantryGroup.add(bulb);
    gantryLights.push(bulbMat);
  }
  scene.add(gantryGroup);

  // 3D 150 / 100 / 50 braking boards before sharp corners
  const signCache = new Map();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 });
  for (const b of track.brakeBoards) {
    if (!signCache.has(b.label)) {
      signCache.set(b.label, new THREE.MeshStandardMaterial({ map: createSignTexture(b.label), roughness: 0.4 }));
    }
    const boardGroup = new THREE.Group();
    boardGroup.position.set(b.x, b.y, b.z);
    boardGroup.rotation.y = Math.PI * 0.5 - b.angle;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 2.2, 6), postMat);
    post.position.y = 1.1;
    boardGroup.add(post);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.7, 0.14), signCache.get(b.label));
    panel.position.y = 2.2;
    panel.castShadow = true;
    boardGroup.add(panel);
    scene.add(boardGroup);
  }

  // Grandstands & terracotta pit garages flanking the start straight
  addGrandstandAndPits(scene, startPt, hw, pal.roof);
  if (track.apexZones[0]) {
    const ap = sampleTrackAt(track, track.apexZones[0].s);
    addGrandstandAndPits(scene, ap, hw, pal.roof, true);
  }

  // Instanced 3D trees / pines / sakura / canyon boulders + coastal yachts
  addBiomeScenery(scene, track, pal);

  return { scene, envMap, envRT, skyTexture, sun, gantryLights };
}

function createBrakeZoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(22, 185, 110, 0.34)';
  ctx.fillRect(10, 0, 236, 256);
  ctx.fillStyle = 'rgba(180, 255, 220, 0.85)';
  // Crisp forward chevrons + BRAKE callout painted directly onto tarmac
  for (let y = 34; y <= 190; y += 72) {
    ctx.beginPath();
    ctx.moveTo(40, y + 26);
    ctx.lineTo(128, y);
    ctx.lineTo(216, y + 26);
    ctx.lineTo(216, y + 40);
    ctx.lineTo(128, y + 14);
    ctx.lineTo(40, y + 40);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 42px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BRAKE', 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPitSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141D2B';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#E0322B';
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillRect(0, 86, 512, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOLARIS GRAND PRIX · PIT LANE', 256, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrandstandTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#333C4A';
  ctx.fillRect(0, 0, 512, 128);
  const cols = ['#E53935', '#1E88E5', '#FFD633', '#F8FAFC', '#2EC4B6', '#FB8C00', '#E2E8F0'];
  for (let row = 0; row < 8; row++) {
    const ry = 8 + row * 15;
    ctx.fillStyle = row % 2 === 0 ? '#4B5563' : '#374151';
    ctx.fillRect(0, ry - 4, 512, 11);
    for (let x = 6; x < 508; x += 8) {
      if ((x * 5 + row * 11) % 7 === 0) continue;
      ctx.fillStyle = cols[(x * 7 + row * 13) % cols.length];
      ctx.fillRect(x, ry - 2, 4, 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkylineTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#162234';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 12; y < 244; y += 16) {
    for (let x = 10; x < 118; x += 18) {
      const lit = ((x * 13 + y * 29) % 5) !== 0;
      ctx.fillStyle = lit ? ((x + y) % 3 === 0 ? '#FFE29A' : '#8AD4FF') : '#22324A';
      ctx.fillRect(x, y, 10, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addGrandstandAndPits(scene, pt, hw, roofHex, singleStand = false) {
  const standGroup = new THREE.Group();
  standGroup.position.set(pt.x - pt.nx * (hw + 14), pt.y, pt.z - pt.nz * (hw + 14));
  standGroup.rotation.y = Math.PI * 0.5 - pt.angle;
  const crowdMat = new THREE.MeshStandardMaterial({ map: createGrandstandTexture(), roughness: 0.72 });
  const concMat = new THREE.MeshStandardMaterial({ color: 0xd4dce4, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.45 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc3226, roughness: 0.4 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.2, 42), [crowdMat, crowdMat, concMat, concMat, concMat, concMat]);
  base.position.y = 2.6;
  base.castShadow = true;
  standGroup.add(base);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.55, 44), roofMat);
  roof.position.set(1.2, 8.2, 0);
  standGroup.add(roof);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 44), stripeMat);
  fascia.position.set(6.5, 7.9, 0);
  standGroup.add(fascia);
  for (const pz of [-18, -6, 6, 18]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 8.2, 6), concMat);
    col.position.set(-3.2, 4.1, pz);
    standGroup.add(col);
  }
  scene.add(standGroup);

  if (!singleStand) {
    const pitGroup = new THREE.Group();
    pitGroup.position.set(pt.x + pt.nx * (hw + 14), pt.y, pt.z + pt.nz * (hw + 14));
    pitGroup.rotation.y = Math.PI * 0.5 - pt.angle;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.2, 36), new THREE.MeshStandardMaterial({ color: 0xf2ebe0, roughness: 0.72 }));
    wall.position.y = 2.6;
    wall.castShadow = true;
    pitGroup.add(wall);
    const tRoof = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.85, 37.5), new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.62 }));
    tRoof.position.y = 5.5;
    pitGroup.add(tRoof);
    // Dark garage bay doors + illuminated SOLARIS PIT LANE sign along pit building
    const bayMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    for (const bz of [-12, -4, 4, 12]) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.0, 5.2), bayMat);
      bay.position.set(-4.75, 1.5, bz);
      pitGroup.add(bay);
    }
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 1.6, 26),
      new THREE.MeshBasicMaterial({ map: createPitSignTexture() }),
    );
    signBoard.position.set(-4.82, 4.4, 0);
    pitGroup.add(signBoard);
    scene.add(pitGroup);
  }
}

function addHorizonVista(scene, circuit, pal) {
  // Distant mountain ridges / canyon mesas / twilight harbor skyline so the horizon is rich & alive!
  const isTwilight = circuit.theme === 'twilight';
  const isGolden = circuit.theme === 'golden';
  if (isTwilight) {
    const towerMat = new THREE.MeshStandardMaterial({
      map: createSkylineTexture(),
      emissive: 0x3b5882,
      emissiveIntensity: 0.45,
      roughness: 0.45,
    });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const rad = 330 + (i % 3) * 45;
      const h = 36 + ((i * 23) % 72);
      const w = 16 + ((i * 11) % 18);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), towerMat);
      b.position.set(Math.cos(a) * rad, h * 0.5 - 2, Math.sin(a) * rad - 80);
      scene.add(b);
    }
  } else {
    const ridgeCol = isGolden ? 0x9c5534 : (circuit.id === 'riviera' ? 0x5c8974 : 0xb8864c);
    const ridgeMat = new THREE.MeshStandardMaterial({ color: ridgeCol, roughness: 0.92 });
    const peakGeo = new THREE.ConeGeometry(78, 68, 6);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      // Leave Riviera ocean opening on the east (+X)
      if (circuit.id === 'riviera' && Math.cos(a) > 0.35) continue;
      const rad = 380 + (i % 3) * 55;
      const m = new THREE.Mesh(peakGeo, ridgeMat);
      m.position.set(Math.cos(a) * rad, 24 + (i % 4) * 9, Math.sin(a) * rad - 80);
      m.scale.set(1.2 + (i % 3) * 0.4, 0.8 + (i % 3) * 0.35, 1.2);
      m.rotation.y = i * 0.7;
      scene.add(m);
    }
  }

  // Sunlit Riviera coastal headland, Mediterranean villas, lighthouse & cypress grove framing Marina Hairpin
  if (circuit.id === 'riviera') {
    const villaCols = [0xf8e5cc, 0xf2caa2, 0xfaf5ea, 0xe8b69a];
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc85a38, roughness: 0.65 });
    const headlandMat = new THREE.MeshStandardMaterial({ color: 0x4b7d42, roughness: 0.9 });
    const cypressMat = new THREE.MeshStandardMaterial({ color: 0x2a5c2c, roughness: 0.8 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfafbfd, roughness: 0.45 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc3226, roughness: 0.45 });

    // Layered coastal hills framing the entire east/northeast hairpin vista
    const hills = [
      { x: 315, z: -165, r: 72, h: 38 },
      { x: 260, z: -265, r: 95, h: 48 },
      { x: 140, z: -295, r: 85, h: 44 },
      { x: 350, z: -45, r: 65, h: 32 },
    ];
    for (const hl of hills) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(hl.r, hl.h, 7), headlandMat);
      m.position.set(hl.x, hl.h * 0.42, hl.z);
      scene.add(m);
    }

    // Iconic red-and-white Riviera coastal lighthouse overlooking Turn 1/2
    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 22, 10), whiteMat);
    lhBase.position.set(298, 11, -98);
    scene.add(lhBase);
    const lhBand = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.15, 5.5, 10), redMat);
    lhBand.position.set(298, 15, -98);
    scene.add(lhBand);
    const lhCap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.5, 10), redMat);
    lhCap.position.set(298, 24, -98);
    scene.add(lhCap);

    // Dense hillside Mediterranean villas + cypress trees right behind the outer hairpin wall
    for (let i = 0; i < 20; i++) {
      const a = -0.35 + (i / 19) * 1.45;
      const rad = 285 + (i % 3) * 24;
      const vx = Math.cos(a) * rad + 20;
      const vz = -Math.sin(a) * rad + 10;
      const h = 9 + (i % 3) * 4;
      const v = new THREE.Mesh(new THREE.BoxGeometry(13, h, 10), new THREE.MeshStandardMaterial({ color: villaCols[i % 4], roughness: 0.7 }));
      v.position.set(vx, h * 0.5 + (i % 3) * 3, vz);
      scene.add(v);
      const r = new THREE.Mesh(new THREE.ConeGeometry(9.2, 3.8, 4), roofMat);
      r.rotation.y = Math.PI * 0.25;
      r.position.set(vx, h + 1.9 + (i % 3) * 3, vz);
      scene.add(r);
      const cy = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12, 7), cypressMat);
      cy.position.set(vx - 10, 6 + (i % 3) * 2, vz + 6);
      scene.add(cy);
    }
  }
}

function addBiomeScenery(scene, track, pal) {
  addHorizonVista(scene, track.circuit, pal);
  const { bounds, samples, circuit } = track;
  let seed = circuit.id.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 97, 2026);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Trackside overhead braking-zone sponsor arch before the signature hairpin
  if (track.apexZones[0]) {
    const archPt = sampleTrackAt(track, (track.apexZones[0].s - 38 + track.totalLength) % track.totalLength);
    const arch = new THREE.Group();
    arch.position.set(archPt.x, archPt.y, archPt.z);
    arch.rotation.y = Math.PI * 0.5 - archPt.angle;
    const hw = track.roadWidth * 0.5 + 2.4;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 });
    const archMat = new THREE.MeshStandardMaterial({ color: 0xe0322b, roughness: 0.4 });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.8, 0.9), poleMat);
      p.position.set(s * hw, 4.4, 0);
      arch.add(p);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 1.2, 1.5, 1.1), archMat);
    bar.position.set(0, 8.4, 0);
    arch.add(bar);
    scene.add(arch);
  }

  // Twilight sodium streetlamps along Kuroshio Ring
  if (circuit.theme === 'twilight') {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
    for (let i = 0; i < samples.length; i += 18) {
      const pt = samples[i];
      const side = (i % 36 === 0) ? 1 : -1;
      const off = side * (track.roadWidth * 0.5 + 2.5);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 9.2, 6), poleMat);
      pole.position.set(pt.x + pt.nx * off, pt.y + 4.6, pt.z + pt.nz * off);
      scene.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), bulbMat);
      bulb.position.set(pt.x + pt.nx * (off - side * 1.4), pt.y + 9.0, pt.z + pt.nz * (off - side * 1.4));
      scene.add(bulb);
    }
  }

  const placements = [];
  for (let i = 0; i < 180; i++) {
    const x = bounds.minX - 60 + rand() * (bounds.maxX - bounds.minX + 120);
    const z = bounds.minZ - 60 + rand() * (bounds.maxZ - bounds.minZ + 120);
    if (circuit.id === 'riviera' && x > 248) continue;
    if (circuit.id === 'kuroshio' && z > 32) continue;
    let clear = true;
    for (let k = 0; k < samples.length; k += 4) {
      if (Math.hypot(x - samples[k].x, z - samples[k].z) < track.roadWidth * 0.95 + 8) {
        clear = false;
        break;
      }
    }
    if (clear) placements.push({ x, z, s: 0.75 + rand() * 0.95 });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 2.8, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const crownGeo = circuit.id === 'valdoro'
    ? new THREE.DodecahedronGeometry(3.2, 0)
    : new THREE.ConeGeometry(2.4, 7.6, 7);
  const crownMat = new THREE.MeshStandardMaterial({ color: pal.tree, roughness: 0.8 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, placements.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, placements.length);
  const dummy = new THREE.Object3D();

  placements.forEach((p, idx) => {
    dummy.position.set(p.x, -0.8, p.z);
    dummy.scale.set(p.s, p.s, p.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(p.x, -0.8 + 4.4 * p.s, p.z);
    dummy.updateMatrix();
    crowns.setMatrixAt(idx, dummy.matrix);
  });
  scene.add(trunks);
  scene.add(crowns);

  // Coastal yachts on Riviera Marina
  if (circuit.id === 'riviera') {
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.3, metalness: 0.1 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x2b5b78, roughness: 0.25 });
    const yachtPts = [
      { x: 300, z: -70, rot: -0.35 },
      { x: 335, z: -145, rot: 0.25 },
      { x: 290, z: -210, rot: -0.7 },
      { x: 360, z: -20, rot: 0.15 },
    ];
    for (const yp of yachtPts) {
      const yGroup = new THREE.Group();
      yGroup.position.set(yp.x, -1.1, yp.z);
      yGroup.rotation.y = yp.rot;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 12.5), hullMat);
      yGroup.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 5.2), deckMat);
      cabin.position.set(0, 1.4, -0.8);
      yGroup.add(cabin);
      scene.add(yGroup);
    }
  }
}

export function buildShowroomScene(renderer) {
  const scene = new THREE.Scene();
  const { envMap } = buildProceduralEnvMap(renderer, {
    zenith: '#162438',
    horizon: '#3A5880',
    ground: '#121822',
    sun: '#FFFFFF',
    fog: '#121A26',
  });
  scene.environment = envMap;
  scene.background = new THREE.Color(0x101824);

  // Dark reflective pit-bay studio floor with crisp painted garage bay lines (zero floating void!)
  const bayCanvas = document.createElement('canvas');
  bayCanvas.width = 512;
  bayCanvas.height = 512;
  const bctx = bayCanvas.getContext('2d');
  bctx.fillStyle = '#182230';
  bctx.fillRect(0, 0, 512, 512);
  bctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  bctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    bctx.beginPath(); bctx.moveTo(i, 0); bctx.lineTo(i, 512); bctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, i); bctx.lineTo(512, i); bctx.stroke();
  }
  bctx.fillStyle = 'rgba(224, 50, 43, 0.55)';
  bctx.fillRect(0, 232, 512, 10);
  bctx.fillStyle = 'rgba(255, 214, 51, 0.45)';
  bctx.fillRect(0, 246, 512, 5);
  const bayTex = new THREE.CanvasTexture(bayCanvas);
  bayTex.wrapS = THREE.RepeatWrapping;
  bayTex.wrapT = THREE.RepeatWrapping;
  bayTex.repeat.set(4, 4);
  bayTex.colorSpace = THREE.SRGBColorSpace;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshPhysicalMaterial({
      map: bayTex,
      metalness: 0.25,
      roughness: 0.28,
      clearcoat: 0.65,
      envMap,
      envMapIntensity: 0.7,
    }),
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle golden plinth ring beneath selected hero car
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.35, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd633, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.set(-5.4, 0.03, 0);
  scene.add(ring);

  // Studio rim & key lighting
  scene.add(new THREE.HemisphereLight(0xdceeff, 0x141d2b, 0.9));
  const key = new THREE.DirectionalLight(0xfff4e0, 2.4);
  key.position.set(10, 14, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x64b5f6, 1.6);
  rim.position.set(-12, 8, -10);
  scene.add(rim);

  // Overhead glowing studio light strips (creates authentic automotive showroom reflections!)
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xe6f2ff });
  for (let i = -1; i <= 1; i++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(16, 0.12, 0.6), stripMat);
    strip.position.set(0, 6.2, i * 3.8);
    scene.add(strip);
  }

  // Place all 4 sculpted clearcoat car classes side-by-side at dramatic 3/4 angles
  const showroomCars = [];
  const xs = [-5.4, -1.8, 1.8, 5.4];
  CAR_CLASSES.forEach((spec, idx) => {
    const dummyCar = createCarEntity({
      id: `show_${spec.id}`,
      name: spec.name,
      carId: spec.id,
      isPlayer: false,
      x: 0,
      y: 0,
      z: 0,
      angle: 0,
      s: 0,
      gridSlot: idx,
    });
    const built = buildSculptedCarMesh(dummyCar, envMap);
    built.root.position.set(xs[idx], 0, 0);
    built.root.rotation.y = 0.56;
    scene.add(built.root);
    showroomCars.push(built);
  });

  return { scene, showroomCars };
}
