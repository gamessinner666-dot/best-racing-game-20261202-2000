// Procedural sculpted 3D PBR motorsport car builder (lofted smooth shells, clearcoat, alloy wheels, brake glow)

import * as THREE from '../vendor/three.module.min.js';

function createLiveryTexture(primary, secondary, accent, numberText, style) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Metallic basecoat
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle motorsport panel seam lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 40, 416, 432);

  if (style === 'gt3' || style === 'lmh') {
    // Twin offset racing stripes with crisp pinstripes
    ctx.fillStyle = secondary;
    ctx.fillRect(216, 0, 30, 512);
    ctx.fillRect(266, 0, 30, 512);
    ctx.fillStyle = accent;
    ctx.fillRect(208, 0, 5, 512);
    ctx.fillRect(299, 0, 5, 512);
  } else if (style === 'wrc') {
    // Bold diagonal WRC livery slashes
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(0, 310);
    ctx.lineTo(512, 160);
    ctx.lineTo(512, 270);
    ctx.lineTo(0, 420);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.lineTo(512, 270);
    ctx.lineTo(512, 290);
    ctx.lineTo(0, 440);
    ctx.closePath();
    ctx.fill();
  } else {
    // Formula livery nose chevron + sidepod accent
    ctx.fillStyle = secondary;
    ctx.fillRect(190, 0, 132, 110);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 220, 95, 292);
    ctx.fillRect(417, 220, 95, 292);
  }

  // Crisp white motorsport number roundel on hood
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(256, 136, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#141B24';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#141B24';
  ctx.font = '900 46px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numberText, 256, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Smooth lofted 3D automotive body shell with watertight front/rear closing caps
function createLoftedBodyGeometry(stations, radialSegs = 16) {
  const first = stations[0];
  const last = stations[stations.length - 1];
  const capped = [
    { z: first.z + 0.04, w: 0.02, yBase: first.yBase, hTop: 0.02, hBot: 0.01 },
    ...stations,
    { z: last.z - 0.04, w: 0.02, yBase: last.yBase, hTop: 0.02, hBot: 0.01 },
  ];
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < capped.length; i++) {
    const st = capped[i];
    const v = i / (capped.length - 1);
    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Sculpted rounded-trapezoid cross-section (wider at sill, tapered tumblehome at roof)
      const isTop = sinT >= 0;
      const halfW = isTop
        ? st.w * (1 - 0.22 * Math.pow(sinT, 1.4))
        : st.w * (0.94 + 0.06 * Math.abs(cosT));
      const x = Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.76) * halfW;
      const y = isTop
        ? st.yBase + Math.pow(sinT, 0.78) * st.hTop
        : st.yBase + sinT * st.hBot;

      positions.push(x, y, st.z);
      uvs.push(0.5 + x / 2.2, v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < capped.length - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createWheelAssembly(radius, width, rimMat, tireMat, discMat) {
  const group = new THREE.Group();

  // LatheGeometry rounded-sidewall racing slick tire
  const hw = width * 0.5;
  const rIn = radius * 0.60;
  const profile = [
    new THREE.Vector2(rIn, -hw * 0.85),
    new THREE.Vector2(radius * 0.94, -hw),
    new THREE.Vector2(radius, -hw * 0.76),
    new THREE.Vector2(radius, hw * 0.76),
    new THREE.Vector2(radius * 0.94, hw),
    new THREE.Vector2(rIn, hw * 0.85),
  ];
  const tireGeo = new THREE.LatheGeometry(profile, 20);
  tireGeo.rotateZ(Math.PI * 0.5);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  group.add(tire);

  // Recessed brushed alloy wheel barrel + 5 spokes
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(rIn * 0.92, rIn * 0.92, width * 0.78, 16), rimMat);
  hub.rotation.z = Math.PI * 0.5;
  group.add(hub);

  for (let s = 0; s < 5; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, rIn * 1.55, 0.055), rimMat);
    spoke.rotation.x = (s / 5) * Math.PI;
    group.add(spoke);
  }

  // Glowing ceramic brake disc inside wheel
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(rIn * 0.74, rIn * 0.74, width * 0.42, 14), discMat);
  disc.rotation.z = Math.PI * 0.5;
  group.add(disc);

  return { group, disc };
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(6, 10, 16, 0.88)');
  g.addColorStop(0.65, 'rgba(6, 10, 16, 0.56)');
  g.addColorStop(1.0, 'rgba(6, 10, 16, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

let cachedShadowTex = null;

export function buildSculptedCarMesh(car, envMap) {
  const root = new THREE.Group();
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // Pitch-black grounded underbody contact shadow (eliminates floating look on track & showroom!)
  if (!cachedShadowTex) cachedShadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(car.spec.width * 1.48, car.spec.length * 1.24);
  shadowGeo.rotateX(-Math.PI * 0.5);
  const shadowPlane = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({ map: cachedShadowTex, transparent: true, depthWrite: false }),
  );
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  const liveryTex = createLiveryTexture(car.primary, car.secondary, car.accent, car.number, car.carId);

  // Pure saturated motorsport clearcoat (low metalness avoids muddy green/pink ground reflection wash!)
  const paintMat = new THREE.MeshPhysicalMaterial({
    map: liveryTex,
    metalness: 0.18,
    roughness: 0.34,
    clearcoat: 0.85,
    clearcoatRoughness: 0.10,
    envMap,
    envMapIntensity: 0.85,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x1a1f26,
    metalness: 0.35,
    roughness: 0.48,
    envMap,
    envMapIntensity: 0.8,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b121c,
    metalness: 0.25,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMap,
    envMapIntensity: 1.9,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd4dce6,
    metalness: 0.88,
    roughness: 0.20,
    envMap,
    envMapIntensity: 1.3,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    metalness: 0.05,
    roughness: 0.85,
  });

  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x7a1616,
    emissive: 0xff1e1e,
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });

  const discMat = new THREE.MeshStandardMaterial({
    color: 0x545b66,
    emissive: 0xff5a14,
    emissiveIntensity: 0.0,
    metalness: 0.7,
    roughness: 0.35,
  });

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff6d8,
    emissiveIntensity: 1.5,
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x4fd2ff,
    transparent: true,
    opacity: 0.0,
  });

  // 1. Class-specific lofted smooth 3D automotive bodywork (car faces +Z in local space)
  if (car.carId === 'formula') {
    // Open-Wheel Formula: tapered needle nose, sculpted coke-bottle sidepods, cockpit halo, airbox, multi-plane wings
    const noseStations = [
      { z: 2.55, w: 0.14, yBase: 0.26, hTop: 0.12, hBot: 0.05 },
      { z: 2.00, w: 0.24, yBase: 0.30, hTop: 0.18, hBot: 0.08 },
      { z: 1.15, w: 0.36, yBase: 0.34, hTop: 0.26, hBot: 0.10 },
      { z: 0.45, w: 0.84, yBase: 0.32, hTop: 0.34, hBot: 0.12 },
      { z: -0.35, w: 0.80, yBase: 0.32, hTop: 0.38, hBot: 0.12 },
      { z: -1.15, w: 0.56, yBase: 0.32, hTop: 0.44, hBot: 0.12 },
      { z: -2.05, w: 0.30, yBase: 0.32, hTop: 0.34, hBot: 0.10 },
      { z: -2.35, w: 0.18, yBase: 0.34, hTop: 0.20, hBot: 0.08 },
    ];
    const body = new THREE.Mesh(createLoftedBodyGeometry(noseStations, 14), paintMat);
    body.castShadow = true;
    bodyRig.add(body);

    // Carbon floor plank
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.06, 3.0), carbonMat);
    floor.position.set(0, 0.19, -0.35);
    bodyRig.add(floor);

    // Multi-plane front wing + endplates
    const fWing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.44), paintMat);
    fWing.position.set(0, 0.22, 2.24);
    bodyRig.add(fWing);
    for (const s of [-1, 1]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.48), carbonMat);
      ep.position.set(s * 0.96, 0.30, 2.24);
      bodyRig.add(ep);
    }

    // Airbox scoop + cockpit halo + driver helmet
    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.72), paintMat);
    airbox.position.set(0, 0.76, -0.45);
    bodyRig.add(airbox);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), headMat);
    helmet.position.set(0, 0.74, 0.02);
    bodyRig.add(helmet);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 14, Math.PI), carbonMat);
    halo.rotation.x = Math.PI * 0.44;
    halo.position.set(0, 0.74, 0.04);
    bodyRig.add(halo);

    // Towering sculpted rear wing + carbon wishbones
    const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.07, 0.42), paintMat);
    rWing.position.set(0, 0.96, -2.18);
    bodyRig.add(rWing);
    for (const s of [-1, 1]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.48), carbonMat);
      ep.position.set(s * 0.69, 0.76, -2.18);
      bodyRig.add(ep);
      const wbF = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.035, 0.07), carbonMat);
      wbF.position.set(s * 0.52, 0.34, 1.50);
      bodyRig.add(wbF);
      const wbR = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.035, 0.07), carbonMat);
      wbR.position.set(s * 0.50, 0.34, -1.55);
      bodyRig.add(wbR);
    }
  } else if (car.carId === 'wrc') {
    // Widebody WRC Rally Hatch: muscular box-flared silhouette, roof scoop, 4-pod hood lamps, bi-plane spoiler
    const wrcStations = [
      { z: 2.06, w: 0.88, yBase: 0.34, hTop: 0.32, hBot: 0.12 },
      { z: 1.65, w: 0.99, yBase: 0.34, hTop: 0.48, hBot: 0.14 },
      { z: 0.90, w: 1.02, yBase: 0.36, hTop: 0.54, hBot: 0.14 },
      { z: 0.38, w: 0.99, yBase: 0.36, hTop: 0.72, hBot: 0.14 },
      { z: -0.78, w: 0.99, yBase: 0.36, hTop: 0.74, hBot: 0.14 },
      { z: -1.52, w: 1.02, yBase: 0.36, hTop: 0.68, hBot: 0.14 },
      { z: -2.02, w: 0.92, yBase: 0.36, hTop: 0.54, hBot: 0.14 },
    ];
    const body = new THREE.Mesh(createLoftedBodyGeometry(wrcStations, 16), paintMat);
    body.castShadow = true;
    bodyRig.add(body);

    // Sculpted panoramic rally greenhouse (clearly visible raked windshield & side windows!)
    const glassStations = [
      { z: 0.88, w: 0.76, yBase: 0.82, hTop: 0.08, hBot: 0.02 },
      { z: 0.32, w: 0.82, yBase: 0.86, hTop: 0.56, hBot: 0.02 },
      { z: -0.96, w: 0.80, yBase: 0.86, hTop: 0.56, hBot: 0.02 },
      { z: -1.58, w: 0.72, yBase: 0.82, hTop: 0.14, hBot: 0.02 },
    ];
    bodyRig.add(new THREE.Mesh(createLoftedBodyGeometry(glassStations, 16), glassMat));

    // Matte black front radiator grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.12), carbonMat);
    grille.position.set(0, 0.44, 2.04);
    bodyRig.add(grille);

    // Roof air scoop + bi-plane rally rear spoiler + 4-pod hood lights
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.46), carbonMat);
    scoop.position.set(0, 1.38, 0.04);
    bodyRig.add(scoop);

    const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 0.36), carbonMat);
    rWing.position.set(0, 1.38, -1.88);
    bodyRig.add(rWing);
    for (const s of [-1, 1]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.42), paintMat);
      ep.position.set(s * 0.89, 1.24, -1.86);
      bodyRig.add(ep);
    }
    for (const lx of [-0.42, -0.15, 0.15, 0.42]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.10, 10), headMat);
      pod.rotation.x = Math.PI * 0.5;
      pod.position.set(lx, 0.72, 1.98);
      bodyRig.add(pod);
    }
  } else if (car.carId === 'lmh') {
    // Le Mans Hypercar: sculpted pontoon wheel pods, forward teardrop canopy, dorsal shark-fin, low-drag wing
    const lmhStations = [
      { z: 2.45, w: 0.78, yBase: 0.24, hTop: 0.22, hBot: 0.08 },
      { z: 1.90, w: 0.98, yBase: 0.24, hTop: 0.44, hBot: 0.08 },
      { z: 1.05, w: 1.00, yBase: 0.26, hTop: 0.52, hBot: 0.09 },
      { z: 0.25, w: 0.88, yBase: 0.26, hTop: 0.76, hBot: 0.09 },
      { z: -0.65, w: 0.94, yBase: 0.26, hTop: 0.64, hBot: 0.09 },
      { z: -1.55, w: 1.00, yBase: 0.26, hTop: 0.56, hBot: 0.09 },
      { z: -2.38, w: 0.92, yBase: 0.26, hTop: 0.44, hBot: 0.09 },
    ];
    const body = new THREE.Mesh(createLoftedBodyGeometry(lmhStations, 16), paintMat);
    body.castShadow = true;
    bodyRig.add(body);

    // Teardrop canopy glass
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10), glassMat);
    canopy.scale.set(0.95, 0.62, 1.85);
    canopy.position.set(0, 0.74, 0.16);
    bodyRig.add(canopy);

    // Prominent Le Mans dorsal shark-fin + wide low-drag rear wing
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 1.55), paintMat);
    fin.position.set(0, 0.86, -1.28);
    bodyRig.add(fin);

    const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.38), carbonMat);
    rWing.position.set(0, 0.96, -2.26);
    bodyRig.add(rWing);
    for (const s of [-1, 1]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.44), paintMat);
      ep.position.set(s * 0.97, 0.78, -2.24);
      bodyRig.add(ep);
    }
  } else {
    // Veloce GT3 Endurance Coupe: long sculpted hood, flared fenders, raked fastback, swan-neck GT wing
    const gtStations = [
      { z: 2.28, w: 0.84, yBase: 0.26, hTop: 0.26, hBot: 0.09 },
      { z: 1.75, w: 0.99, yBase: 0.26, hTop: 0.46, hBot: 0.10 },
      { z: 0.95, w: 1.00, yBase: 0.28, hTop: 0.54, hBot: 0.10 },
      { z: 0.30, w: 0.92, yBase: 0.28, hTop: 0.92, hBot: 0.10 },
      { z: -0.55, w: 0.94, yBase: 0.28, hTop: 0.92, hBot: 0.10 },
      { z: -1.45, w: 1.02, yBase: 0.28, hTop: 0.64, hBot: 0.10 },
      { z: -2.22, w: 0.94, yBase: 0.28, hTop: 0.52, hBot: 0.10 },
    ];
    const body = new THREE.Mesh(createLoftedBodyGeometry(gtStations, 16), paintMat);
    body.castShadow = true;
    bodyRig.add(body);

    // Sculpted fastback panoramic glass canopy (smooth curved windshield & roofline, zero boxy blocks!)
    const cabinStations = [
      { z: 0.92, w: 0.68, yBase: 0.74, hTop: 0.06, hBot: 0.02 },
      { z: 0.28, w: 0.74, yBase: 0.78, hTop: 0.44, hBot: 0.02 },
      { z: -0.58, w: 0.72, yBase: 0.78, hTop: 0.42, hBot: 0.02 },
      { z: -1.42, w: 0.64, yBase: 0.74, hTop: 0.08, hBot: 0.02 },
    ];
    bodyRig.add(new THREE.Mesh(createLoftedBodyGeometry(cabinStations, 16), glassMat));

    // Front GT3 intake grille + carbon front splitter + swan-neck GT wing
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.18, 0.10), carbonMat);
    grille.position.set(0, 0.34, 2.24);
    bodyRig.add(grille);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.05, 0.42), carbonMat);
    splitter.position.set(0, 0.18, 2.18);
    bodyRig.add(splitter);

    const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.36), carbonMat);
    rWing.position.set(0, 1.08, -2.14);
    bodyRig.add(rWing);
    for (const s of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.16), carbonMat);
      pylon.position.set(s * 0.42, 0.88, -2.04);
      bodyRig.add(pylon);
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.42), paintMat);
      ep.position.set(s * 0.96, 1.04, -2.14);
      bodyRig.add(ep);
    }
  }

  // Shared realistic details: recessed carbon diffuser, twin emissive crimson LED taillight clusters, dual exhausts + KERS flames
  const rearZ = -car.spec.length * 0.48;
  const frontZ = car.spec.length * 0.46;

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 0.26), carbonMat);
  diffuser.position.set(0, 0.24, rearZ);
  bodyRig.add(diffuser);

  const tailTrim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.06), carbonMat);
  tailTrim.position.set(0, 0.58, rearZ - 0.01);
  bodyRig.add(tailTrim);

  for (const s of [-1, 1]) {
    // Crisp twin emissive crimson taillight lenses (never a flat orange bar!)
    const tailLens = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.08), brakeMat);
    tailLens.position.set(s * 0.46, 0.58, rearZ - 0.04);
    bodyRig.add(tailLens);

    if (car.carId !== 'formula') {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.10), headMat);
      hl.position.set(s * 0.64, 0.52, frontZ);
      bodyRig.add(hl);
    }
    const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 10), rimMat);
    exh.rotation.x = Math.PI * 0.5;
    exh.position.set(s * 0.34, 0.26, rearZ - 0.09);
    bodyRig.add(exh);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 8), flameMat);
    flame.rotation.x = -Math.PI * 0.5;
    flame.position.set(s * 0.34, 0.26, rearZ - 0.52);
    bodyRig.add(flame);
  }

  // 2. Four 3D LatheGeometry wheels with 5-spoke alloys & glowing ceramic brake discs
  const wRad = car.carId === 'wrc' ? 0.40 : 0.37;
  const wWid = car.carId === 'formula' ? 0.36 : 0.31;
  const xTrack = car.carId === 'formula' ? 0.96 : 0.94;
  const zFront = car.spec.length * 0.31;
  const zRear = -car.spec.length * 0.31;

  const wheelSlots = [
    { x: -xTrack, z: zFront, front: true },
    { x: xTrack, z: zFront, front: true },
    { x: -xTrack, z: zRear, front: false },
    { x: xTrack, z: zRear, front: false },
  ];

  const wheels = [];
  for (const slot of wheelSlots) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(slot.x, wRad, slot.z);
    const wheel = createWheelAssembly(wRad, wWid, rimMat, tireMat, discMat);
    steerPivot.add(wheel.group);
    root.add(steerPivot);
    wheels.push({ pivot: steerPivot, spinGroup: wheel.group, front: slot.front });
  }

  // Sleek low-to-the-road twilight headlight light pools (subtle additive ground wash)
  const beamGroup = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff2c2,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const poolGeo = new THREE.PlaneGeometry(3.8, 16);
  poolGeo.rotateX(-Math.PI * 0.5);
  const pool = new THREE.Mesh(poolGeo, beamMat);
  pool.position.set(0, 0.08, frontZ + 8.5);
  beamGroup.add(pool);
  beamGroup.visible = false;
  bodyRig.add(beamGroup);

  return {
    root,
    bodyRig,
    wheels,
    brakeMat,
    discMat,
    flameMat,
    beamGroup,
  };
}

export function syncCarMeshTransform(car, isTwilight) {
  const m = car.mesh;
  if (!m) return;
  m.root.position.set(car.x, car.y, car.z);
  // Three.js car local +Z faces forward; track angle is atan2(uz, ux)
  m.root.rotation.set(0, Math.PI * 0.5 - car.angle, 0);

  // Spring-damped suspension pitch (brake dive / boost squat) & cornering body roll
  m.bodyRig.rotation.x = car.pitch;
  m.bodyRig.rotation.z = car.roll;

  for (const w of m.wheels) {
    if (w.front) w.pivot.rotation.y = -car.steerAngle;
    w.spinGroup.rotation.x = car.wheelSpin;
  }

  // Crimson LED brake bar + glowing ceramic brake discs under braking
  m.brakeMat.emissiveIntensity = car.braking ? 3.2 : 0.45;
  m.discMat.emissiveIntensity = car.braking ? 2.6 : 0.0;
  m.flameMat.opacity = (car.boosting || car.apexBoostTimer > 0.7) ? 0.85 : 0.0;
  m.beamGroup.visible = isTwilight;
}
