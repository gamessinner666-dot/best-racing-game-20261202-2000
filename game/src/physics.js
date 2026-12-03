// 3D tire friction-circle physics, early-braking Apex Charge, suspension pitch/roll, slipstream, and collisions

import { projectToTrack } from './tracks.js';
import { emitDriftSmoke3D, emitScrapeSparks3D, emitSkidmark3D } from './particles3d.js';

export function computeTrailBraking(car, throttle, brake, steer, curvature) {
  const speedRatio = Math.min(1, car.forwardSpeed / car.spec.topSpeed);
  const absCurv = Math.abs(curvature);
  const safeCornerSpeed = absCurv > 0.0055
    ? Math.min(car.spec.topSpeed, Math.sqrt((car.spec.grip * 1.12) / absCurv) * 6.2)
    : car.spec.topSpeed;

  const overspeed = car.forwardSpeed > safeCornerSpeed * 1.07 && Math.abs(steer) > 0.25;
  const trailBraking = brake > 0.22 && Math.abs(steer) > 0.2 && speedRatio > 0.30;

  // Early braking shifts weight forward (+22% front bite), harvests APEX KERS energy, and unlocks Apex Exit Surge
  if (trailBraking) {
    car.draftCharge = Math.min(1, car.draftCharge + 0.0045);
  }
  if (absCurv > 0.0095 && car.forwardSpeed <= safeCornerSpeed * 1.05 && car.forwardSpeed > 22 && Math.abs(car.lateralOffset) < 8.5) {
    if (throttle > 0.35 && brake < 0.2) {
      car.apexBoostTimer = Math.max(car.apexBoostTimer, 1.35);
    }
  }

  return {
    frontBite: trailBraking ? 1.24 : (overspeed ? 0.66 : 1.0),
    understeerWash: overspeed,
  };
}

export function computeSlipstream(car, cars, dt) {
  let drafting = false;
  const fx = Math.cos(car.angle);
  const fz = Math.sin(car.angle);
  for (const other of cars) {
    if (other.id === car.id) continue;
    const dx = other.x - car.x;
    const dz = other.z - car.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 6 && dist < 30 && car.forwardSpeed > 32) {
      const ahead = (dx * fx + dz * fz) / dist;
      if (ahead > 0.90) {
        drafting = true;
        break;
      }
    }
  }
  car.drafting = drafting;
  if (drafting) {
    car.draftCharge = Math.min(1, car.draftCharge + dt * 0.44);
  }
}

export function stepCarPhysics(car, input, track, cars, fx, dt, raceTime) {
  const proj = projectToTrack(track, car.x, car.z, car.sampleIdx);
  car.sampleIdx = proj.idx;
  car.lateralOffset = proj.lateral;
  car.y = proj.y;

  const halfRoad = track.roadWidth * 0.5;
  car.onGravel = Math.abs(proj.lateral) > halfRoad + 0.9;
  car.scraping = false;

  const { throttle, brake, steer, handbrake, boost } = input;

  if (boost && car.draftCharge >= 0.35 && car.boostTimer <= 0) {
    car.boostTimer = 1.2;
    car.draftCharge = Math.max(0, car.draftCharge - 0.55);
  }
  if (car.boostTimer > 0) car.boostTimer = Math.max(0, car.boostTimer - dt);
  if (car.apexBoostTimer > 0) car.apexBoostTimer = Math.max(0, car.apexBoostTimer - dt);
  car.boosting = car.boostTimer > 0;

  computeSlipstream(car, cars, dt);

  const fxDir = Math.cos(car.angle);
  const fzDir = Math.sin(car.angle);
  const rxDir = -fzDir;
  const rzDir = fxDir;

  let vFwd = car.vx * fxDir + car.vz * fzDir;
  let vLat = car.vx * rxDir + car.vz * rzDir;
  car.forwardSpeed = vFwd;
  car.lateralSpeed = vLat;

  const corner = computeTrailBraking(car, throttle, brake, steer, proj.curvature);

  const steerRate = (2.45 + (handbrake ? 0.92 : 0)) * corner.frontBite;
  const speedSteerFactor = Math.min(1, Math.abs(vFwd) / 16) * (1 - Math.min(0.32, Math.abs(vFwd) / 145));
  const steerDir = vFwd >= -1 ? 1 : -1;
  car.steerAngle = steer * 0.42;
  car.angle += steer * steerRate * speedSteerFactor * steerDir * dt;

  const apexMul = car.apexBoostTimer > 0 ? 1.14 : 1.0;
  const draftMul = car.drafting ? 1.07 : 1.0;
  const boostMul = car.boosting ? 1.18 : 1.0;
  const topSpeed = car.spec.topSpeed * apexMul * draftMul * boostMul * (car.onGravel ? car.spec.gravelRetention : 1.0);

  if (throttle > 0) {
    const accelFactor = Math.max(0.20, 1 - (vFwd / topSpeed) * 0.76);
    vFwd += throttle * car.spec.accel * apexMul * boostMul * accelFactor * dt;
  }
  car.braking = brake > 0.15 && vFwd > 4;
  if (brake > 0) {
    if (vFwd > 2) vFwd = Math.max(0, vFwd - brake * car.spec.brake * dt);
    else vFwd = Math.max(-16, vFwd - brake * 28 * dt);
  }

  const drag = car.onGravel ? 1.75 : (handbrake ? 0.50 : 0.22);
  vFwd -= vFwd * drag * dt;
  if (vFwd > topSpeed) vFwd -= (vFwd - topSpeed) * 2.4 * dt;

  const baseLatGrip = (handbrake ? 2.2 : 6.4) * car.spec.grip * (car.onGravel ? 0.55 : 1.0) * (corner.understeerWash ? 0.60 : 1.0);
  vLat -= vLat * Math.min(1, baseLatGrip * dt);

  const newFx = Math.cos(car.angle);
  const newFz = Math.sin(car.angle);
  const newRx = -newFz;
  const newRz = newFx;

  car.vx = newFx * vFwd + newRx * vLat;
  car.vz = newFz * vFwd + newRz * vLat;
  car.x += car.vx * dt;
  car.z += car.vz * dt;
  car.speed = Math.hypot(car.vx, car.vz);
  car.wheelSpin += (vFwd * dt) / 0.38;

  // Dynamic suspension brake dive, acceleration squat, and cornering roll
  const targetPitch = car.braking ? 0.045 : (car.boosting ? -0.042 : (throttle > 0.5 ? -0.022 : 0));
  const targetRoll = Math.max(-0.08, Math.min(0.08, -steer * (car.speed / car.spec.topSpeed) * 0.075));
  car.pitch += (targetPitch - car.pitch) * Math.min(1, dt * 10);
  car.roll += (targetRoll - car.roll) * Math.min(1, dt * 10);

  const spdRatio = Math.min(1, Math.abs(vFwd) / car.spec.topSpeed);
  car.gear = Math.max(1, Math.min(6, Math.floor(spdRatio * 5.6) + 1));
  const gearMin = (car.gear - 1) / 6;
  car.rpm = Math.max(0.22, Math.min(1, 0.28 + ((spdRatio - gearMin) / (1 / 6)) * 0.72));

  // Drift & braking tire marks + 3D smoke
  const slipRatio = Math.abs(vLat) / Math.max(12, Math.abs(vFwd));
  car.drifting = (Math.abs(vLat) > 6.5 && car.speed > 20) || (handbrake && car.speed > 18);
  car.driftIntensity = car.drifting ? Math.min(1, slipRatio * 2.2) : 0;

  if (car.drifting || (car.braking && car.speed > 38)) {
    const rearX = car.x - newFx * (car.spec.length * 0.34);
    const rearZ = car.z - newFz * (car.spec.length * 0.34);
    const halfT = car.spec.width * 0.42;
    emitSkidmark3D(fx, rearX + newRx * halfT, car.y, rearZ + newRz * halfT, car.angle);
    emitSkidmark3D(fx, rearX - newRx * halfT, car.y, rearZ - newRz * halfT, car.angle);
    if (car.drifting) {
      emitDriftSmoke3D(fx, rearX + newRx * halfT, car.y, rearZ + newRz * halfT, -car.vx, -car.vz, car.onGravel);
      emitDriftSmoke3D(fx, rearX - newRx * halfT, car.y, rearZ - newRz * halfT, -car.vx, -car.vz, car.onGravel);
    }
  }

  // Track safety barrier collision + 3D spark shower
  const maxOffset = halfRoad + 5.4;
  const postProj = projectToTrack(track, car.x, car.z, car.sampleIdx);
  if (Math.abs(postProj.lateral) > maxOffset) {
    const sign = postProj.lateral >= 0 ? 1 : -1;
    const push = Math.abs(postProj.lateral) - maxOffset;
    car.x -= postProj.nx * sign * push;
    car.z -= postProj.nz * sign * push;
    const vn = car.vx * postProj.nx + car.vz * postProj.nz;
    if (vn * sign > 0) {
      car.vx -= postProj.nx * vn * 1.35;
      car.vz -= postProj.nz * vn * 1.35;
    }
    car.vx *= 0.88;
    car.vz *= 0.88;
    car.scraping = true;
    emitScrapeSparks3D(
      fx,
      car.x + postProj.nx * sign * (car.spec.width * 0.5),
      car.y,
      car.z + postProj.nz * sign * (car.spec.width * 0.5),
      -car.vx,
      -car.vz,
      6,
    );
  }

  // Accurate lap progress (cars spawn at lap 0 behind s=0, first crossing starts Lap 1)
  const prevS = car.s;
  const currS = postProj.s;
  let ds = currS - prevS;
  if (ds < -track.totalLength * 0.5) {
    ds += track.totalLength;
    if (!car.finished) {
      const lapTime = raceTime - car.lapStartTime;
      if (car.lap >= 1 && lapTime > 5) car.bestLap = Math.min(car.bestLap, lapTime);
      car.lapStartTime = raceTime;
      car.lap += 1;
      if (car.lap > track.circuit.laps) {
        car.finished = true;
        car.finishTime = raceTime;
        car.lap = track.circuit.laps;
      }
    }
  } else if (ds > track.totalLength * 0.5) {
    ds -= track.totalLength;
  }
  car.lastS = prevS;
  car.s = currS;
  car.totalProgress += ds;
}

export function resolveCarCollisions(cars, fx) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = (a.spec.width + b.spec.width) * 0.62;
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (minDist - dist) * 0.52;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;

        const sepVel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (sepVel < 0) {
          const imp = -sepVel * 0.55;
          a.vx -= nx * imp;
          a.vz -= nz * imp;
          b.vx += nx * imp;
          b.vz += nz * imp;
          a.scraping = true;
          b.scraping = true;
          emitScrapeSparks3D(fx, (a.x + b.x) * 0.5, a.y, (a.z + b.z) * 0.5, (a.vx + b.vx) * 0.3, (a.vz + b.vz) * 0.3, 6);
        }
      }
    }
  }
}
