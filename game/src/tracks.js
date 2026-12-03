// Iconic original circuits with distinct memorable shapes, biomes, and corner braking zones

export const TRACK_CIRCUITS = [
  {
    id: 'riviera',
    name: 'Riviera Marina',
    subtitle: 'Azure Coast · Marina Hairpin',
    laps: 3,
    roadWidth: 168,
    theme: 'daylight',
    palette: {
      grassA: '#639649',
      grassB: '#4F7E3A',
      sand: '#E7D5A9',
      water: '#169BB8',
      waterFoam: '#A8EAF4',
      asphalt: '#3D4652',
      asphaltLine: '#2B323D',
      kerbA: '#DC3A2B',
      kerbB: '#FAF5EC',
      wall: '#D8DEE6',
      roof: '#C95D3B',
      treeA: '#2D5A2C',
      treeB: '#447A37',
    },
    controlPoints: [
      { x: 0, y: 0 },
      { x: 520, y: -10 },
      { x: 960, y: -60 },
      { x: 1180, y: -270 },
      { x: 1090, y: -560 },
      { x: 740, y: -620 },
      { x: 430, y: -440 },
      { x: 170, y: -680 },
      { x: -240, y: -740 },
      { x: -640, y: -560 },
      { x: -790, y: -240 },
      { x: -560, y: 120 },
      { x: -260, y: 40 },
    ],
    waterPolygon: [
      { x: 520, y: -1400 },
      { x: 2600, y: -1400 },
      { x: 2600, y: 800 },
      { x: 1260, y: 800 },
      { x: 1320, y: -150 },
      { x: 1300, y: -680 },
      { x: 760, y: -810 },
    ],
  },
  {
    id: 'valdoro',
    name: 'Valdoro Pass',
    subtitle: 'Golden Canyon · Fast S-Bends',
    laps: 3,
    roadWidth: 162,
    theme: 'golden',
    palette: {
      grassA: '#B87B4B',
      grassB: '#9A6136',
      sand: '#E4BA82',
      water: '#3D7E8A',
      waterFoam: '#B9DCE0',
      asphalt: '#3F444C',
      asphaltLine: '#2C3037',
      kerbA: '#E55A2B',
      kerbB: '#FFF5E1',
      wall: '#C8B9A6',
      roof: '#8E412E',
      treeA: '#355E3B',
      treeB: '#4A7847',
    },
    controlPoints: [
      { x: 0, y: 0 },
      { x: 540, y: 0 },
      { x: 960, y: -60 },
      { x: 1080, y: -380 },
      { x: 640, y: -390 },
      { x: 340, y: -650 },
      { x: -160, y: -790 },
      { x: -580, y: -560 },
      { x: -320, y: -300 },
      { x: -860, y: -220 },
      { x: -780, y: 170 },
      { x: -300, y: 80 },
    ],
    waterPolygon: null,
  },
  {
    id: 'kuroshio',
    name: 'Kuroshio Ring',
    subtitle: '90° Street Grid · Twilight',
    laps: 3,
    roadWidth: 170,
    theme: 'twilight',
    palette: {
      grassA: '#243547',
      grassB: '#1C2A39',
      sand: '#445466',
      water: '#102438',
      waterFoam: '#3D7C9E',
      asphalt: '#2E3642',
      asphaltLine: '#1E242E',
      kerbA: '#E53935',
      kerbB: '#F4F6FA',
      wall: '#7C8FA6',
      roof: '#B8332A',
      treeA: '#244A3D',
      treeB: '#C96F8B',
    },
    controlPoints: [
      { x: 0, y: 0 },
      { x: 640, y: 0 },
      { x: 1120, y: 0 },
      { x: 1120, y: -380 },
      { x: 460, y: -380 },
      { x: 460, y: -760 },
      { x: -780, y: -760 },
      { x: -780, y: -260 },
      { x: -720, y: 0 },
    ],
    waterPolygon: [
      { x: -1400, y: 240 },
      { x: 1850, y: 240 },
      { x: 1850, y: 820 },
      { x: -1400, y: 820 },
    ],
  },
  {
    id: 'solara',
    name: 'Solara Tri-Oval',
    subtitle: 'Desert Speedway · Infield Chicane',
    laps: 3,
    roadWidth: 178,
    theme: 'daylight',
    palette: {
      grassA: '#D4A359',
      grassB: '#BE8B42',
      sand: '#EED29E',
      water: '#2A9D8F',
      waterFoam: '#B2EAE3',
      asphalt: '#3A3F47',
      asphaltLine: '#272B31',
      kerbA: '#F4A261',
      kerbB: '#FAF7F0',
      wall: '#E2D8C8',
      roof: '#B5482A',
      treeA: '#4E7A43',
      treeB: '#6B9952',
    },
    controlPoints: [
      { x: 0, y: 0 },
      { x: 620, y: 0 },
      { x: 1140, y: -60 },
      { x: 960, y: -420 },
      { x: 260, y: -920 },
      { x: -180, y: -920 },
      { x: -820, y: -440 },
      { x: -1020, y: -40 },
      { x: -560, y: 60 },
      { x: -280, y: -140 },
    ],
    waterPolygon: null,
  },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function buildTrackSpline(circuit) {
  const pts = circuit.controlPoints;
  const n = pts.length;
  const stepsPerSeg = 36;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < stepsPerSeg; s++) {
      raw.push(catmullRom(p0, p1, p2, p3, s / stepsPerSeg));
    }
  }

  const samples = [];
  let totalLength = 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

  for (let i = 0; i < raw.length; i++) {
    const prev = raw[(i - 1 + raw.length) % raw.length];
    const curr = raw[i];
    const next = raw[(i + 1) % raw.length];
    if (i > 0) {
      totalLength += Math.hypot(curr.x - prev.x, curr.y - prev.y);
    }
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const ux = tx / len;
    const uy = ty / len;
    const nx = -uy;
    const ny = ux;
    samples.push({ x: curr.x, y: curr.y, s: totalLength, ux, uy, nx, ny, angle: Math.atan2(uy, ux), curvature: 0 });
    if (curr.x < minX) minX = curr.x;
    if (curr.x > maxX) maxX = curr.x;
    if (curr.y < minY) minY = curr.y;
    if (curr.y > maxY) maxY = curr.y;
  }
  totalLength += Math.hypot(raw[0].x - raw[raw.length - 1].x, raw[0].y - raw[raw.length - 1].y);

  // Compute signed curvature over a 10-sample window
  for (let i = 0; i < samples.length; i++) {
    const a = samples[(i - 5 + samples.length) % samples.length];
    const b = samples[(i + 5) % samples.length];
    let da = b.angle - a.angle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const ds = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    samples[i].curvature = da / ds;
  }

  // Detect high-curvature braking zones and place 150/100/50m brake boards + apexes
  const brakeBoards = [];
  const apexZones = [];
  const usedPeak = new Set();
  for (let i = 15; i < samples.length - 15; i++) {
    const c = Math.abs(samples[i].curvature);
    if (c > 0.0028) {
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
          if (Math.abs(p - i) < 34) tooClose = true;
        }
        if (!tooClose) {
          usedPeak.add(i);
          const sign = samples[i].curvature >= 0 ? 1 : -1;
          apexZones.push({ s: samples[i].s, sampleIdx: i, sign, curvature: c });
          const offsets = [
            { dist: 235, label: '150' },
            { dist: 160, label: '100' },
            { dist: 90, label: '50' },
          ];
          for (const ob of offsets) {
            const bs = (samples[i].s - ob.dist + totalLength) % totalLength;
            const pt = sampleTrackAt({ samples, totalLength }, bs);
            // Place brake boards on the outer side of the approaching turn
            const side = -sign;
            brakeBoards.push({
              x: pt.x + pt.nx * side * (circuit.roadWidth * 0.66),
              y: pt.y + pt.ny * side * (circuit.roadWidth * 0.66),
              angle: pt.angle,
              label: ob.label,
              s: bs,
            });
          }
        }
      }
    }
  }

  // Deterministic procedural scenery around the circuit
  const props = generateCircuitScenery(circuit, samples, minX, maxX, minY, maxY);

  return {
    circuit,
    samples,
    totalLength,
    roadWidth: circuit.roadWidth,
    bounds: { minX: minX - 420, maxX: maxX + 900, minY: minY - 420, maxY: maxY + 420 },
    brakeBoards,
    apexZones,
    props,
  };
}

function generateCircuitScenery(circuit, samples, minX, maxX, minY, maxY) {
  const props = { trees: [], grandstands: [], buildings: [], yachts: [], lamps: [] };
  let seed = circuit.id.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 31, 1337);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Start-line grandstands & pit garages along straight
  const startPt = samples[0];
  props.grandstands.push({
    x: startPt.x - startPt.nx * (circuit.roadWidth * 0.92),
    y: startPt.y - startPt.ny * (circuit.roadWidth * 0.92),
    angle: startPt.angle,
    w: 290,
    h: 58,
  });
  props.buildings.push({
    x: startPt.x + startPt.nx * (circuit.roadWidth * 0.92) + startPt.ux * 30,
    y: startPt.y + startPt.ny * (circuit.roadWidth * 0.92) + startPt.uy * 30,
    angle: startPt.angle,
    w: 220,
    h: 54,
  });

  // Secondary grandstand near signature hairpin
  const midIdx = Math.floor(samples.length * 0.24);
  const midPt = samples[midIdx];
  props.grandstands.push({
    x: midPt.x - midPt.nx * (circuit.roadWidth * 0.96),
    y: midPt.y - midPt.ny * (circuit.roadWidth * 0.96),
    angle: midPt.angle,
    w: 190,
    h: 46,
  });

  // Floodlight towers on twilight ring or pit lane
  for (let i = 0; i < samples.length; i += 24) {
    const pt = samples[i];
    const side = (i % 48 === 0) ? 1 : -1;
    props.lamps.push({
      x: pt.x + pt.nx * side * (circuit.roadWidth * 0.64),
      y: pt.y + pt.ny * side * (circuit.roadWidth * 0.64),
    });
  }

  // Coastal yachts for Riviera Marina
  if (circuit.id === 'riviera') {
    const yachtCoords = [
      { x: 1410, y: -320, angle: -0.4, len: 56 },
      { x: 1490, y: -510, angle: 0.25, len: 68 },
      { x: 1360, y: -740, angle: -0.9, len: 48 },
      { x: 1120, y: -920, angle: 0.1, len: 62 },
      { x: 1520, y: -110, angle: -0.2, len: 52 },
    ];
    props.yachts.push(...yachtCoords);
  }

  // Scatter trees safely outside the road + runoff
  const safeDist = circuit.roadWidth * 0.88;
  for (let k = 0; k < 150; k++) {
    const x = minX - 320 + rand() * (maxX - minX + 640);
    const y = minY - 320 + rand() * (maxY - minY + 640);
    if (circuit.id === 'riviera' && x > 1200 && y < 300) continue;
    if (circuit.id === 'kuroshio' && y > 210) continue;
    let clear = true;
    for (let i = 0; i < samples.length; i += 3) {
      if (Math.hypot(x - samples[i].x, y - samples[i].y) < safeDist) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    for (const g of props.grandstands) {
      if (Math.hypot(x - g.x, y - g.y) < 175) { clear = false; break; }
    }
    for (const b of props.buildings) {
      if (Math.hypot(x - b.x, y - b.y) < 150) { clear = false; break; }
    }
    if (clear) {
      props.trees.push({
        x,
        y,
        r: 14 + rand() * 14,
        shade: rand() > 0.45 ? 0 : 1,
        height: 16 + rand() * 12,
      });
    }
  }
  return props;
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
  const uy = Math.sin(angle);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    s,
    ux,
    uy,
    nx: -uy,
    ny: ux,
    angle,
    curvature: a.curvature + (b.curvature - a.curvature) * t,
  };
}

export function projectToTrack(track, x, y, hintIdx = -1) {
  const samples = track.samples;
  const n = samples.length;
  let bestIdx = 0;
  let bestD2 = Infinity;

  if (hintIdx >= 0) {
    for (let k = -26; k <= 26; k++) {
      const idx = (hintIdx + k + n) % n;
      const dx = x - samples[idx].x;
      const dy = y - samples[idx].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = idx;
      }
    }
  }
  if (bestD2 > 140 * 140) {
    for (let i = 0; i < n; i++) {
      const dx = x - samples[i].x;
      const dy = y - samples[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
  }

  const pt = samples[bestIdx];
  const dx = x - pt.x;
  const dy = y - pt.y;
  const along = dx * pt.ux + dy * pt.uy;
  const lateral = dx * pt.nx + dy * pt.ny;
  let s = (pt.s + along) % track.totalLength;
  if (s < 0) s += track.totalLength;

  return {
    idx: bestIdx,
    s,
    lateral,
    curvature: pt.curvature,
    ux: pt.ux,
    uy: pt.uy,
    nx: pt.nx,
    ny: pt.ny,
    angle: pt.angle,
  };
}
