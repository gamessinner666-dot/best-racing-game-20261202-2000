// Close-pack racing-line AI with curvature lookahead braking and gentle pack elasticity

import { sampleTrackAt } from './tracks.js';
import { AI_LIVERIES, createCarEntity } from './cars.js';

export function createAiDrivers(track, playerCarId) {
  const cars = [];
  const startS = track.totalLength - 48;

  // Player starts P4 on a 6-car staggered grid for immediate action
  const playerSlot = 3;
  const aiPool = AI_LIVERIES.filter((_, idx) => idx < 5);

  let aiIdx = 0;
  for (let slot = 0; slot < 6; slot++) {
    const s = (startS - slot * 62 + track.totalLength) % track.totalLength;
    const pt = sampleTrackAt(track, s);
    const side = slot % 2 === 0 ? -1 : 1;
    const lat = side * (track.roadWidth * 0.21);
    const x = pt.x + pt.nx * lat;
    const y = pt.y + pt.ny * lat;

    if (slot === playerSlot) {
      cars.push(createCarEntity({
        id: 'player',
        name: 'YOU',
        carId: playerCarId,
        isPlayer: true,
        x,
        y,
        angle: pt.angle,
        s,
        gridSlot: slot,
      }));
    } else {
      const livery = aiPool[aiIdx++];
      cars.push(createCarEntity({
        id: `ai_${slot}`,
        name: livery.name,
        carId: livery.carId,
        isPlayer: false,
        primary: livery.primary,
        secondary: livery.secondary,
        x,
        y,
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
  // Subtle rubber-banding keeps the 6-car pack competitive without feeling artificial
  if (gap > 340) return 0.93;
  if (gap > 160) return 0.97;
  if (gap < -320) return 1.06;
  if (gap < -140) return 1.03;
  return 1.0;
}

export function updateAiDriver(car, track, allCars, playerCar) {
  const lookAheadDist = 115 + car.speed * 0.24;
  const targetPt = sampleTrackAt(track, car.s + lookAheadDist);
  const farPt = sampleTrackAt(track, car.s + lookAheadDist + 145);

  // Seek inside apex on sharp corners, otherwise hold assigned racing lane
  const apexBias = Math.abs(farPt.curvature) > 0.0022
    ? (farPt.curvature > 0 ? 1 : -1) * (track.roadWidth * 0.27)
    : car.aiLane;

  // Overtaking lane shift if another car is directly ahead
  let avoidOffset = 0;
  for (const other of allCars) {
    if (other.id === car.id) continue;
    const ds = (other.s - car.s + track.totalLength) % track.totalLength;
    if (ds > 15 && ds < 110 && Math.abs(other.lateralOffset - car.lateralOffset) < 34) {
      avoidOffset = other.lateralOffset > 0 ? -36 : 36;
      break;
    }
  }

  const desiredLat = Math.max(-track.roadWidth * 0.34, Math.min(track.roadWidth * 0.34, apexBias + avoidOffset));
  const tx = targetPt.x + targetPt.nx * desiredLat;
  const ty = targetPt.y + targetPt.ny * desiredLat;

  let desiredAngle = Math.atan2(ty - car.y, tx - car.x) - car.angle;
  while (desiredAngle > Math.PI) desiredAngle -= Math.PI * 2;
  while (desiredAngle < -Math.PI) desiredAngle += Math.PI * 2;

  const steer = Math.max(-1, Math.min(1, desiredAngle * 2.5));

  // Curvature-lookahead early braking
  const upcomingCurv = Math.max(Math.abs(targetPt.curvature), Math.abs(farPt.curvature));
  const pace = applyPackPacing(car, playerCar) * car.aiSkill;
  const cornerTargetSpeed = upcomingCurv > 0.0016
    ? Math.sqrt((car.spec.grip * 1.15) / upcomingCurv) * 18.6 * pace
    : car.spec.topSpeed * pace;

  let throttle = 1.0;
  let brake = 0.0;
  if (car.forwardSpeed > cornerTargetSpeed * 1.05) {
    throttle = 0.0;
    brake = Math.min(1, (car.forwardSpeed - cornerTargetSpeed) / 140);
  } else if (car.forwardSpeed > cornerTargetSpeed * 0.96) {
    throttle = 0.45;
  }

  return {
    throttle,
    brake,
    steer,
    handbrake: upcomingCurv > 0.0042 && Math.abs(desiredAngle) > 0.48 && car.speed > 210,
    boost: car.draftCharge > 0.85 && upcomingCurv < 0.0014,
  };
}
