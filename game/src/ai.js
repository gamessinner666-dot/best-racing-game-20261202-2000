// 8-car close-pack racing AI with lookahead braking, live state tags, and gentle pack elasticity

import { sampleTrackAt } from './tracks.js';
import { AI_RIVALS, createCarEntity } from './cars.js';

export function createAiField(track, playerCarId) {
  const cars = [];
  const startS = track.totalLength - 8;
  const playerSlot = 3; // P4 on staggered 8-car grid for immediate overtaking drama

  let aiIdx = 0;
  for (let slot = 0; slot < 8; slot++) {
    const s = (startS - slot * 8.5 + track.totalLength) % track.totalLength;
    const pt = sampleTrackAt(track, s);
    const side = slot % 2 === 0 ? -1 : 1;
    const lat = side * (track.roadWidth * 0.22);
    const x = pt.x + pt.nx * lat;
    const z = pt.z + pt.nz * lat;

    if (slot === playerSlot) {
      cars.push(createCarEntity({
        id: 'player',
        name: 'YOU',
        tag: 'YOU',
        carId: playerCarId,
        isPlayer: true,
        x,
        y: pt.y,
        z,
        angle: pt.angle,
        s,
        gridSlot: slot,
      }));
    } else {
      const rival = AI_RIVALS[aiIdx++];
      cars.push(createCarEntity({
        id: `ai_${slot}`,
        name: rival.name,
        tag: rival.tag,
        carId: rival.carId,
        number: rival.number,
        isPlayer: false,
        primary: rival.primary,
        secondary: rival.secondary,
        x,
        y: pt.y,
        z,
        angle: pt.angle,
        s,
        gridSlot: slot,
      }));
    }
  }
  return cars;
}

export function applyPackPacing(aiCar, playerCar) {
  if (!playerCar || playerCar.finished) return 1.0;
  const gap = aiCar.totalProgress - playerCar.totalProgress;
  if (gap > 65) return 0.92;
  if (gap > 32) return 0.96;
  if (gap < -60) return 1.07;
  if (gap < -28) return 1.03;
  return 1.0;
}

export function updateAiDriver(car, track, allCars, playerCar) {
  const lookAhead = 18 + car.speed * 0.35;
  const targetPt = sampleTrackAt(track, car.s + lookAhead);
  const farPt = sampleTrackAt(track, car.s + lookAhead + 24);

  const apexBias = Math.abs(farPt.curvature) > 0.0085
    ? (farPt.curvature > 0 ? 1 : -1) * (track.roadWidth * 0.28)
    : car.aiLane;

  let avoidOffset = 0;
  for (const other of allCars) {
    if (other.id === car.id) continue;
    const ds = (other.s - car.s + track.totalLength) % track.totalLength;
    if (ds > 3 && ds < 18 && Math.abs(other.lateralOffset - car.lateralOffset) < 4.5) {
      avoidOffset = other.lateralOffset > 0 ? -5.0 : 5.0;
      break;
    }
  }

  const desiredLat = Math.max(-track.roadWidth * 0.35, Math.min(track.roadWidth * 0.35, apexBias + avoidOffset));
  const tx = targetPt.x + targetPt.nx * desiredLat;
  const tz = targetPt.z + targetPt.nz * desiredLat;

  let desiredAngle = Math.atan2(tz - car.z, tx - car.x) - car.angle;
  while (desiredAngle > Math.PI) desiredAngle -= Math.PI * 2;
  while (desiredAngle < -Math.PI) desiredAngle += Math.PI * 2;

  const steer = Math.max(-1, Math.min(1, desiredAngle * 2.4));
  const upcomingCurv = Math.max(Math.abs(targetPt.curvature), Math.abs(farPt.curvature));
  const pace = applyPackPacing(car, playerCar) * car.aiSkill;
  const cornerTargetSpeed = upcomingCurv > 0.0065
    ? Math.sqrt((car.spec.grip * 1.15) / upcomingCurv) * 6.3 * pace
    : car.spec.topSpeed * pace;

  let throttle = 1.0;
  let brake = 0.0;
  if (car.forwardSpeed > cornerTargetSpeed * 1.05) {
    throttle = 0.0;
    brake = Math.min(1, (car.forwardSpeed - cornerTargetSpeed) / 22);
    car.aiState = 'BRAKING';
  } else if (car.drafting) {
    car.aiState = 'DRAFTING';
  } else if (Math.abs(avoidOffset) > 0.1) {
    car.aiState = 'DEFENDING';
  } else {
    car.aiState = upcomingCurv > 0.011 ? 'APEX' : 'PUSHING';
  }

  return {
    throttle,
    brake,
    steer,
    handbrake: upcomingCurv > 0.016 && Math.abs(desiredAngle) > 0.45 && car.speed > 34,
    boost: car.draftCharge > 0.84 && upcomingCurv < 0.0055,
  };
}
