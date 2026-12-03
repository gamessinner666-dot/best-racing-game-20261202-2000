// Tire friction-circle physics, early-braking trail-brake bonus, slipstream drafting, and collisions

import { projectToTrack } from './tracks.js';
import { emitDriftSmoke, emitScrapeSparks, emitSkidmark } from './particles.js';

export function computeTrailBraking(car, throttle, brake, steer, curvature) {
  const speedRatio = Math.min(1, car.forwardSpeed / car.spec.topSpeed);
  const absCurv = Math.abs(curvature);
  // Safe apex speed shrinks sharply on tight corners
  const safeCornerSpeed = absCurv > 0.0014
    ? Math.min(car.spec.topSpeed, Math.sqrt((car.spec.grip * 1.08) / absCurv) * 18.2)
    : car.spec.topSpeed;

  const overspeed = car.forwardSpeed > safeCornerSpeed * 1.07 && Math.abs(steer) > 0.25;
  const trailBraking = brake > 0.25 && Math.abs(steer) > 0.2 && speedRatio > 0.32;

  // Early braking shifts weight to front tires (+22% bite) and unlocks Apex Exit Surge
  if (absCurv > 0.0024 && car.forwardSpeed <= safeCornerSpeed * 1.04 && car.forwardSpeed > 150 && Math.abs(car.lateralOffset) < 62) {
    if (throttle > 0.4 && brake < 0.2) {
      car.apexBoostTimer = Math.max(car.apexBoostTimer, 1.25);
    }
  }

  return {
    frontBite: trailBraking ? 1.22 : (overspeed ? 0.68 : 1.0),
    understeerWash: overspeed,
    safeCornerSpeed,
  };
}

export function computeSlipstream(car, cars, dt) {
  let drafting = false;
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  for (const other of cars) {
    if (other.id === car.id) continue;
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 45 && dist < 195 && car.forwardSpeed > 220) {
      const ahead = (dx * fx + dy * fy) / dist;
      if (ahead > 0.91) {
        drafting = true;
        break;
      }
    }
  }
  car.drafting = drafting;
  if (drafting) {
    car.draftCharge = Math.min(1, car.draftCharge + dt * 0.42);
  }
}

export function stepCarPhysics(car, input, track, cars, fx, dt, raceTime) {
  const proj = projectToTrack(track, car.x, car.y, car.sampleIdx);
  car.sampleIdx = proj.idx;
  car.lateralOffset = proj.lateral;

  const halfRoad = track.roadWidth * 0.5;
  const absLat = Math.abs(proj.lateral);
  car.onGravel = absLat > halfRoad + 6;
  car.scraping = false;

  const throttle = input.throttle;
  const brake = input.brake;
  const steer = input.steer;
  const handbrake = input.handbrake;

  // Activate manual slipstream boost
  if (input.boost && car.draftCharge >= 0.35 && car.boostTimer <= 0) {
    car.boostTimer = 1.15;
    car.draftCharge = Math.max(0, car.draftCharge - 0.55);
  }
  if (car.boostTimer > 0) car.boostTimer = Math.max(0, car.boostTimer - dt);
  if (car.apexBoostTimer > 0) car.apexBoostTimer = Math.max(0, car.apexBoostTimer - dt);
  car.boosting = car.boostTimer > 0;

  computeSlipstream(car, cars, dt);

  const fxDir = Math.cos(car.angle);
  const fyDir = Math.sin(car.angle);
  const rxDir = -fyDir;
  const ryDir = fxDir;

  let vFwd = car.vx * fxDir + car.vy * fyDir;
  let vLat = car.vx * rxDir + car.vy * ryDir;
  car.forwardSpeed = vFwd;
  car.lateralSpeed = vLat;

  const corner = computeTrailBraking(car, throttle, brake, steer, proj.curvature);

  // Steering authority scales with speed and front-tire weight transfer
  const steerRate = (2.65 + (handbrake ? 0.95 : 0)) * corner.frontBite;
  const speedSteerFactor = Math.min(1, Math.abs(vFwd) / 115) * (1 - Math.min(0.32, Math.abs(vFwd) / 1100));
  const steerDir = vFwd >= -5 ? 1 : -1;
  car.steerAngle = steer * 0.42;
  car.angle += steer * steerRate * speedSteerFactor * steerDir * dt;

  // Longitudinal forces (engine, draft, apex surge, braking, gravel drag)
  const apexMul = car.apexBoostTimer > 0 ? 1.13 : 1.0;
  const draftMul = car.drafting ? 1.07 : 1.0;
  const boostMul = car.boosting ? 1.18 : 1.0;
  const topSpeed = car.spec.topSpeed * apexMul * draftMul * boostMul * (car.onGravel ? car.spec.gravelRetention : 1.0);

  if (throttle > 0) {
    const accelFactor = Math.max(0.18, 1 - (vFwd / topSpeed) * 0.78);
    vFwd += throttle * car.spec.accel * apexMul * boostMul * accelFactor * dt;
  }
  car.braking = brake > 0.15 && vFwd > 25;
  if (brake > 0) {
    if (vFwd > 15) {
      vFwd = Math.max(0, vFwd - brake * car.spec.brake * dt);
    } else {
      vFwd = Math.max(-110, vFwd - brake * 190 * dt);
    }
  }

  // Rolling resistance & off-track gravel drag
  const drag = car.onGravel ? 1.75 : (handbrake ? 0.52 : 0.24);
  vFwd -= vFwd * drag * dt;
  if (vFwd > topSpeed) vFwd -= (vFwd - topSpeed) * 2.2 * dt;

  // Lateral tire grip (reduced on handbrake, gravel, or overspeed wash-out)
  const baseLatGrip = (handbrake ? 2.1 : 6.4) * car.spec.grip * (car.onGravel ? 0.55 : 1.0) * (corner.understeerWash ? 0.62 : 1.0);
  vLat -= vLat * Math.min(1, baseLatGrip * dt);

  const newFx = Math.cos(car.angle);
  const newFy = Math.sin(car.angle);
  const newRx = -newFy;
  const newRy = newFx;

  car.vx = newFx * vFwd + newRx * vLat;
  car.vy = newFy * vFwd + newRy * vLat;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);

  // Gear & RPM calculation
  const spdRatio = Math.min(1, Math.abs(vFwd) / car.spec.topSpeed);
  car.gear = Math.max(1, Math.min(6, Math.floor(spdRatio * 5.6) + 1));
  const gearMin = (car.gear - 1) / 6;
  const gearSpan = 1 / 6;
  car.rpm = Math.max(0.2, Math.min(1, 0.28 + ((spdRatio - gearMin) / gearSpan) * 0.72));

  // Drift detection & mute-proof tire marks / smoke
  const slipRatio = Math.abs(vLat) / Math.max(80, Math.abs(vFwd));
  car.drifting = (Math.abs(vLat) > 42 && car.speed > 130) || (handbrake && car.speed > 120);
  car.driftIntensity = car.drifting ? Math.min(1, slipRatio * 2.2) : 0;

  if (car.drifting || (car.braking && car.speed > 260)) {
    const rearX = car.x - newFx * (car.spec.length * 0.34);
    const rearY = car.y - newFy * (car.spec.length * 0.34);
    const halfTrack = car.spec.width * 0.36;
    const alpha = car.drifting ? 0.45 : 0.28;
    emitSkidmark(fx, rearX + newRx * halfTrack, rearY + newRy * halfTrack, newFx, newFy, alpha, car.onGravel);
    emitSkidmark(fx, rearX - newRx * halfTrack, rearY - newRy * halfTrack, newFx, newFy, alpha, car.onGravel);
    if (car.drifting) {
      emitDriftSmoke(fx, rearX + newRx * halfTrack, rearY + newRy * halfTrack, -car.vx * 0.15, -car.vy * 0.15, car.onGravel);
      emitDriftSmoke(fx, rearX - newRx * halfTrack, rearY - newRy * halfTrack, -car.vx * 0.15, -car.vy * 0.15, car.onGravel);
    }
  }

  // Track barrier boundary & scrape sparks
  const maxOffset = halfRoad + 44;
  const postProj = projectToTrack(track, car.x, car.y, car.sampleIdx);
  if (Math.abs(postProj.lateral) > maxOffset) {
    const sign = postProj.lateral >= 0 ? 1 : -1;
    const push = Math.abs(postProj.lateral) - maxOffset;
    car.x -= postProj.nx * sign * push;
    car.y -= postProj.ny * sign * push;
    const vn = car.vx * postProj.nx + car.vy * postProj.ny;
    if (vn * sign > 0) {
      car.vx -= postProj.nx * vn * 1.35;
      car.vy -= postProj.ny * vn * 1.35;
    }
    car.vx *= 0.88;
    car.vy *= 0.88;
    car.scraping = true;
    emitScrapeSparks(
      fx,
      car.x + postProj.nx * sign * (car.spec.width * 0.48),
      car.y + postProj.ny * sign * (car.spec.width * 0.48),
      -car.vx * 0.35 - postProj.nx * sign * 80,
      -car.vy * 0.35 - postProj.ny * sign * 80,
      5,
    );
  }

  // Update lap progress
  const prevS = car.s;
  const currS = postProj.s;
  let ds = currS - prevS;
  if (ds < -track.totalLength * 0.5) {
    ds += track.totalLength;
    if (!car.finished) {
      const lapTime = raceTime - car.lapStartTime;
      if (car.lap >= 1 && lapTime > 6) {
        car.bestLap = Math.min(car.bestLap, lapTime);
      }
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

export function resolveTrackAndCarCollisions(cars, fx) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = (a.spec.width + b.spec.width) * 0.56;
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.52;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const sepVel = rvx * nx + rvy * ny;
        if (sepVel < 0) {
          const impulse = -sepVel * 0.55;
          a.vx -= nx * impulse;
          a.vy -= ny * impulse;
          b.vx += nx * impulse;
          b.vy += ny * impulse;
          a.scraping = true;
          b.scraping = true;
          emitScrapeSparks(fx, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.vx + b.vx) * 0.25, (a.vy + b.vy) * 0.25, 6);
        }
      }
    }
  }
}
