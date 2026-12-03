// Four distinct 3D circuits with elevation, banking, named corners, and braking-board zones

export const TRACK_CIRCUITS = [
  {
    id: 'riviera',
    name: 'Riviera Marina',
    subtitle: 'Azure Coast · Banked Marina Hairpin',
    laps: 3,
    roadWidth: 22,
    theme: 'daylight',
    sky: { zenith: '#2B7CD3', horizon: '#B8E0F7', ground: '#4D7C3F', sun: '#FFF3D6', fog: '#A8D5F0' },
    palette: {
      grass: 0x4f843c,
      sand: 0xe3cfa2,
      water: 0x1594b5,
      kerbA: 0xd93526,
      kerbB: 0xfaf6ee,
      wall: 0xdde3ea,
      roof: 0xc85a38,
      tree: 0x2f6330,
    },
    corners: [
      { frac: 0.14, name: 'T1 · HARBOR SWEEP' },
      { frac: 0.27, name: 'T2 · MARINA HAIRPIN' },
      { frac: 0.50, name: 'T3 · TERRACE ESSES' },
      { frac: 0.74, name: 'T4 · CYPRESS CREST' },
      { frac: 0.90, name: 'T5 · PROMENADE CHICANE' },
    ],
    controlPoints: [
      { x: 0, y: 0, z: 0 },
      { x: 115, y: 1.5, z: -2 },
      { x: 210, y: 4.5, z: -18 },
      { x: 258, y: 2.0, z: -85 },
      { x: 235, y: 0.0, z: -158 },
      { x: 155, y: 3.5, z: -175 },
      { x: 88, y: 7.0, z: -128 },
      { x: 35, y: 10.0, z: -185 },
      { x: -65, y: 8.5, z: -195 },
      { x: -165, y: 4.0, z: -145 },
      { x: -195, y: 1.5, z: -55 },
      { x: -130, y: 0.0, z: 26 },
      { x: -58, y: 0.0, z: 6 },
    ],
  },
  {
    id: 'valdoro',
    name: 'Valdoro Pass',
    subtitle: 'Golden Canyon · Alpine Switchbacks',
    laps: 3,
    roadWidth: 21,
    theme: 'golden',
    sky: { zenith: '#2D4E85', horizon: '#F6B16A', ground: '#9E6238', sun: '#FFD28E', fog: '#E6A873' },
    palette: {
      grass: 0xb06e3f,
      sand: 0xe3b882,
      water: 0x3b7b8c,
      kerbA: 0xe04f26,
      kerbB: 0xfff5e4,
      wall: 0xcbbba6,
      roof: 0x8c3f2c,
      tree: 0x3b6639,
    },
    corners: [
      { frac: 0.16, name: 'T1 · REDROCK SWEEP' },
      { frac: 0.34, name: 'T2 · CANYON SWITCHBACK' },
      { frac: 0.56, name: 'T3 · EAGLE SUMMIT' },
      { frac: 0.78, name: 'T4 · GORGE HAIRPIN' },
    ],
    controlPoints: [
      { x: 0, y: 0, z: 0 },
      { x: 120, y: 2.0, z: 0 },
      { x: 215, y: 7.0, z: -22 },
      { x: 235, y: 12.0, z: -102 },
      { x: 135, y: 14.5, z: -105 },
      { x: 75, y: 11.0, z: -168 },
      { x: -45, y: 15.0, z: -195 },
      { x: -145, y: 10.5, z: -140 },
      { x: -82, y: 6.5, z: -78 },
      { x: -200, y: 3.5, z: -52 },
      { x: -178, y: 1.0, z: 38 },
      { x: -70, y: 0.0, z: 14 },
    ],
  },
  {
    id: 'kuroshio',
    name: 'Kuroshio Ring',
    subtitle: 'Twilight 90° Harbor Street Circuit',
    laps: 3,
    roadWidth: 22,
    theme: 'twilight',
    sky: { zenith: '#0B162C', horizon: '#2C4268', ground: '#1A2736', sun: '#7BA8E0', fog: '#1A2942' },
    palette: {
      grass: 0x1f2e3f,
      sand: 0x3f4e60,
      water: 0x0e2238,
      kerbA: 0xe53935,
      kerbB: 0xf4f7fb,
      wall: 0x7b8ea6,
      roof: 0xb8332a,
      tree: 0xd97d9a,
    },
    corners: [
      { frac: 0.18, name: 'T1 · BAYFRONT 90' },
      { frac: 0.36, name: 'T2 · SAKURA BLOCK' },
      { frac: 0.58, name: 'T3 · DOCKYARD STRAIGHT' },
      { frac: 0.80, name: 'T4 · HARBOR CHICANE' },
    ],
    controlPoints: [
      { x: 0, y: 0, z: 0 },
      { x: 145, y: 0, z: 0 },
      { x: 245, y: 1.5, z: -4 },
      { x: 245, y: 3.0, z: -96 },
      { x: 105, y: 2.0, z: -98 },
      { x: 102, y: 4.5, z: -182 },
      { x: -175, y: 3.0, z: -182 },
      { x: -178, y: 1.0, z: -68 },
      { x: -160, y: 0.0, z: 0 },
    ],
  },
  {
    id: 'solara',
    name: 'Solara Tri-Oval',
    subtitle: 'Desert Speedway · Infield Chicane',
    laps: 3,
    roadWidth: 24,
    theme: 'daylight',
    sky: { zenith: '#2368BA', horizon: '#F4D8A8', ground: '#C9964F', sun: '#FFF2CC', fog: '#E8CFA2' },
    palette: {
      grass: 0xc9964f,
      sand: 0xebd09e,
      water: 0x26998d,
      kerbA: 0xf28c28,
      kerbB: 0xfaf7f0,
      wall: 0xe3d9c8,
      roof: 0xb5482a,
      tree: 0x527d44,
    },
    corners: [
      { frac: 0.18, name: 'T1 · EAST BANKING' },
      { frac: 0.45, name: 'T2 · NORTH APEX' },
      { frac: 0.72, name: 'T3 · WEST BANKING' },
      { frac: 0.88, name: 'T4 · INFIELD CHICANE' },
    ],
    controlPoints: [
      { x: 0, y: 0, z: 0 },
      { x: 140, y: 0.5, z: 0 },
      { x: 252, y: 3.0, z: -16 },
      { x: 215, y: 6.0, z: -102 },
      { x: 58, y: 8.0, z: -215 },
      { x: -42, y: 8.0, z: -215 },
      { x: -185, y: 5.0, z: -105 },
      { x: -230, y: 2.0, z: -12 },
      { x: -125, y: 0.5, z: 14 },
      { x: -64, y: 0.0, z: -28 },
    ],
  },
];

function catmull3(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return {
    x: f(p0.x, p1.x, p2.x, p3.x),
    y: f(p0.y, p1.y, p2.y, p3.y),
    z: f(p0.z, p1.z, p2.z, p3.z),
  };
}

export function buildTrackSpline(circuit) {
  const pts = circuit.controlPoints;
  const n = pts.length;
  const stepsPerSeg = 34;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < stepsPerSeg; s++) {
      raw.push(catmull3(p0, p1, p2, p3, s / stepsPerSeg));
    }
  }

  const samples = [];
  let totalLength = 0;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;

  for (let i = 0; i < raw.length; i++) {
    const prev = raw[(i - 1 + raw.length) % raw.length];
    const curr = raw[i];
    const next = raw[(i + 1) % raw.length];
    if (i > 0) {
      totalLength += Math.hypot(curr.x - prev.x, curr.z - prev.z);
    }
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tz = next.z - prev.z;
    const hLen = Math.hypot(tx, tz) || 1;
    const ux = tx / hLen;
    const uz = tz / hLen;
    // Right-hand lateral normal in XZ plane
    const nx = -uz;
    const nz = ux;
    const slope = ty / hLen;
    samples.push({
      x: curr.x,
      y: curr.y,
      z: curr.z,
      s: totalLength,
      ux,
      uz,
      nx,
      nz,
      slope,
      angle: Math.atan2(uz, ux),
      curvature: 0,
      bank: 0,
    });
    if (curr.x < minX) minX = curr.x;
    if (curr.x > maxX) maxX = curr.x;
    if (curr.z < minZ) minZ = curr.z;
    if (curr.z > maxZ) maxZ = curr.z;
  }
  totalLength += Math.hypot(raw[0].x - raw[raw.length - 1].x, raw[0].z - raw[raw.length - 1].z);

  // Curvature and realistic corner banking
  for (let i = 0; i < samples.length; i++) {
    const a = samples[(i - 5 + samples.length) % samples.length];
    const b = samples[(i + 5) % samples.length];
    let da = b.angle - a.angle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const ds = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const curv = da / ds;
    samples[i].curvature = curv;
    samples[i].bank = Math.max(-0.16, Math.min(0.16, -curv * 6.5));
  }

  // Detect high-curvature braking zones for 3D 150/100/50m brake boards
  const brakeBoards = [];
  const apexZones = [];
  const usedPeak = new Set();
  for (let i = 14; i < samples.length - 14; i++) {
    const c = Math.abs(samples[i].curvature);
    if (c > 0.011) {
      let isPeak = true;
      for (let k = -10; k <= 10; k++) {
        if (Math.abs(samples[(i + k + samples.length) % samples.length].curvature) > c) {
          isPeak = false;
          break;
        }
      }
      if (isPeak) {
        let tooClose = false;
        for (const p of usedPeak) {
          if (Math.abs(p - i) < 30) tooClose = true;
        }
        if (!tooClose) {
          usedPeak.add(i);
          const sign = samples[i].curvature >= 0 ? 1 : -1;
          apexZones.push({ s: samples[i].s, sampleIdx: i, sign, curvature: c });
          const offsets = [
            { dist: 54, label: '150' },
            { dist: 36, label: '100' },
            { dist: 20, label: '50' },
          ];
          for (const ob of offsets) {
            const bs = (samples[i].s - ob.dist + totalLength) % totalLength;
            const pt = sampleTrackAt({ samples, totalLength }, bs);
            const side = -sign;
            brakeBoards.push({
              x: pt.x + pt.nx * side * (circuit.roadWidth * 0.66),
              y: pt.y,
              z: pt.z + pt.nz * side * (circuit.roadWidth * 0.66),
              angle: pt.angle,
              label: ob.label,
              s: bs,
            });
          }
        }
      }
    }
  }

  return {
    circuit,
    samples,
    totalLength,
    roadWidth: circuit.roadWidth,
    bounds: { minX: minX - 110, maxX: maxX + 110, minZ: minZ - 110, maxZ: maxZ + 110 },
    brakeBoards,
    apexZones,
  };
}

export function sampleTrackAt(track, sInput) {
  const len = track.totalLength;
  let s = sInput % len;
  if (s < 0) s += len;
  const samples = track.samples;
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].s <= s) lo = mid;
    else hi = mid - 1;
  }
  const a = samples[lo];
  const b = samples[(lo + 1) % samples.length];
  const segLen = lo === samples.length - 1 ? (len - a.s) : (b.s - a.s);
  const t = segLen > 0.0001 ? Math.max(0, Math.min(1, (s - a.s) / segLen)) : 0;
  let da = b.angle - a.angle;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  const angle = a.angle + da * t;
  const ux = Math.cos(angle);
  const uz = Math.sin(angle);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    s,
    ux,
    uz,
    nx: -uz,
    nz: ux,
    slope: a.slope + (b.slope - a.slope) * t,
    bank: a.bank + (b.bank - a.bank) * t,
    angle,
    curvature: a.curvature + (b.curvature - a.curvature) * t,
  };
}

export function projectToTrack(track, x, z, hintIdx = -1) {
  const samples = track.samples;
  const n = samples.length;
  let bestIdx = 0;
  let bestD2 = Infinity;

  if (hintIdx >= 0) {
    for (let k = -24; k <= 24; k++) {
      const idx = (hintIdx + k + n) % n;
      const dx = x - samples[idx].x;
      const dz = z - samples[idx].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = idx;
      }
    }
  }
  if (bestD2 > 36 * 36) {
    for (let i = 0; i < n; i++) {
      const dx = x - samples[i].x;
      const dz = z - samples[i].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
  }

  const pt = samples[bestIdx];
  const dx = x - pt.x;
  const dz = z - pt.z;
  const along = dx * pt.ux + dz * pt.uz;
  const lateral = dx * pt.nx + dz * pt.nz;
  let s = (pt.s + along) % track.totalLength;
  if (s < 0) s += track.totalLength;

  return {
    idx: bestIdx,
    s,
    y: pt.y + lateral * Math.sin(pt.bank),
    lateral,
    curvature: pt.curvature,
    slope: pt.slope,
    bank: pt.bank,
    ux: pt.ux,
    uz: pt.uz,
    nx: pt.nx,
    nz: pt.nz,
    angle: pt.angle,
  };
}

export function getActiveCornerName(track, s) {
  const frac = s / track.totalLength;
  for (const c of track.circuit.corners) {
    let diff = Math.abs(frac - c.frac);
    if (diff > 0.5) diff = 1 - diff;
    if (diff < 0.065) return c.name;
  }
  return '';
}
