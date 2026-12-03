// Entrypoint: Three.js 3D WebGL renderer, fixed-step race simulation, dynamic chase-cam, and deterministic shot mode

import * as THREE from '../vendor/three.module.min.js';
import { TRACK_CIRCUITS, buildTrackSpline, sampleTrackAt } from './tracks.js';
import { CAR_CLASSES } from './cars.js';
import { buildSculptedCarMesh, syncCarMeshTransform } from './carModels.js';
import { buildRaceScene, buildShowroomScene } from './world3d.js';
import { createParticleSystem3D, emitDriftSmoke3D, emitFinishConfetti3D, emitScrapeSparks3D, emitSkidmark3D, updateParticles3D } from './particles3d.js';
import { stepCarPhysics, resolveCarCollisions } from './physics.js';
import { createAiField, updateAiDriver } from './ai.js';
import { drawRaceHud, drawShowroomHud } from './hud.js';
import { createAudioSynth, ensureAudioStarted, playScrapeSound, playStartBeep, updateEngineAudio } from './audio.js';

const FIXED_DT = 1 / 60;

export function initGame() {
  const glCanvas = document.getElementById('webgl-canvas');
  const hudCanvas = document.getElementById('hud-canvas');
  const hudCtx = hudCanvas.getContext('2d');

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(1280, 720, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const raceCam = new THREE.PerspectiveCamera(58, 1280 / 720, 0.4, 1400);
  const showCam = new THREE.PerspectiveCamera(38, 1280 / 720, 0.2, 120);
  showCam.position.set(0, 4.1, 14.8);
  showCam.lookAt(0, -0.85, 0);

  const showroom = buildShowroomScene(renderer);
  const audio = createAudioSynth();

  const state = {
    mode: 'garage',
    camMode: 0, // 0: Chase, 1: Hood, 2: Broadcast
    selectedTrackIdx: 0,
    selectedCarIdx: 0,
    renderer,
    raceCam,
    showCam,
    showroom,
    world: null,
    track: null,
    fx: null,
    cars: [],
    player: null,
    standings: [],
    raceTime: 0,
    menuTime: 0,
    launch: { active: false, timer: 0, lightsLit: 0, go: false, goFade: 0 },
    camPos: new THREE.Vector3(),
    camLook: new THREE.Vector3(),
    keys: new Set(),
    mouseBoost: false,
    confettiFired: false,
    audio,
  };

  loadRaceCircuit(state, 0, 0);
  bindControls(hudCanvas, state);

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    runShotMode(hudCtx, state, shot);
    window.__SHOT_READY = true;
    return;
  }

  startRenderLoop(hudCtx, state);
}

function disposeRaceWorld(world) {
  if (!world) return;
  world.scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
  if (world.envRT) world.envRT.dispose();
  if (world.skyTexture) world.skyTexture.dispose();
}

export function loadRaceCircuit(state, trackIdx, carIdx) {
  disposeRaceWorld(state.world);
  state.selectedTrackIdx = trackIdx;
  state.selectedCarIdx = carIdx;
  const circuit = TRACK_CIRCUITS[trackIdx];
  state.track = buildTrackSpline(circuit);
  state.world = buildRaceScene(state.renderer, state.track);
  state.fx = createParticleSystem3D(state.world.scene);
  state.cars = createAiField(state.track, CAR_CLASSES[carIdx].id);
  state.player = state.cars.find((c) => c.isPlayer);
  state.standings = [...state.cars];
  state.raceTime = 0;
  state.confettiFired = false;
  state.launch = { active: true, timer: 0, lightsLit: 0, go: false, goFade: 0 };

  const isTwilight = circuit.theme === 'twilight';
  for (const c of state.cars) {
    c.mesh = buildSculptedCarMesh(c, state.world.envMap);
    state.world.scene.add(c.mesh.root);
    syncCarMeshTransform(c, isTwilight);
  }
  snapChaseCamera(state);
}

function snapChaseCamera(state) {
  const p = state.player;
  const fx = Math.cos(p.angle);
  const fz = Math.sin(p.angle);
  state.camPos.set(p.x - fx * 9.5, p.y + 3.8, p.z - fz * 9.5);
  state.camLook.set(p.x + fx * 12, p.y + 1.2, p.z + fz * 12);
  state.raceCam.position.copy(state.camPos);
  state.raceCam.lookAt(state.camLook);
}

export function stepRaceFrame(state, dt) {
  if (state.mode === 'garage') {
    state.menuTime += dt;
    updateEngineAudio(state.audio, state.player, false);
    state.showroom.showroomCars.forEach((sc, idx) => {
      sc.root.rotation.y = 0.42 + Math.sin(state.menuTime * 0.65 + idx * 0.8) * 0.16;
    });
    return;
  }

  const playerInput = readPlayerInput(state);
  const isTwilight = state.track.circuit.theme === 'twilight';

  if (state.launch.active) {
    state.launch.timer += dt;
    const prevLights = state.launch.lightsLit;
    if (!state.launch.go) {
      state.launch.lightsLit = Math.min(5, Math.floor(state.launch.timer / 0.55) + 1);
      if (state.launch.lightsLit > prevLights) playStartBeep(state.audio, false);
      const targetRpm = playerInput.throttle > 0 ? 0.78 : 0.25;
      state.player.rpm += (targetRpm - state.player.rpm) * Math.min(1, dt * 6);
      syncGantryLights(state);
      if (state.launch.timer >= 3.1) {
        state.launch.go = true;
        playStartBeep(state.audio, true);
        if (state.player.rpm >= 0.60 && state.player.rpm <= 0.88) state.player.boostTimer = 0.9;
      }
      updateChaseCamera(state, dt);
      return;
    } else {
      state.launch.goFade += dt;
      syncGantryLights(state);
      if (state.launch.goFade > 1.0) state.launch.active = false;
    }
  }

  state.raceTime += dt;
  for (const car of state.cars) {
    const input = car.isPlayer && !car.finished
      ? playerInput
      : updateAiDriver(car, state.track, state.cars, state.player);
    stepCarPhysics(car, input, state.track, state.cars, state.fx, dt, state.raceTime);
  }
  resolveCarCollisions(state.cars, state.fx);
  if (state.player.scraping) playScrapeSound(state.audio);

  if (state.player.finished && !state.confettiFired) {
    state.confettiFired = true;
    emitFinishConfetti3D(state.fx, state.player.x, state.player.y, state.player.z);
  }

  for (const car of state.cars) syncCarMeshTransform(car, isTwilight);
  updateParticles3D(state.fx, dt);

  state.standings = [...state.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });

  updateChaseCamera(state, dt);
  updateEngineAudio(state.audio, state.player, state.mode === 'race' && !state.player.finished);
}

function syncGantryLights(state) {
  const { gantryLights } = state.world;
  for (let i = 0; i < gantryLights.length; i++) {
    if (state.launch.go) {
      gantryLights[i].emissive.setHex(0x22c55e);
      gantryLights[i].emissiveIntensity = 2.8;
    } else if (i < state.launch.lightsLit) {
      gantryLights[i].emissive.setHex(0xff2424);
      gantryLights[i].emissiveIntensity = 3.2;
    } else {
      gantryLights[i].emissiveIntensity = 0.0;
    }
  }
}

function readPlayerInput(state) {
  const k = state.keys;
  return {
    throttle: (k.has('KeyW') || k.has('ArrowUp')) ? 1 : 0,
    brake: (k.has('KeyS') || k.has('ArrowDown')) ? 1 : 0,
    steer: ((k.has('KeyD') || k.has('ArrowRight')) ? 1 : 0) - ((k.has('KeyA') || k.has('ArrowLeft')) ? 1 : 0),
    handbrake: k.has('Space'),
    boost: k.has('ShiftLeft') || k.has('ShiftRight') || state.mouseBoost,
  };
}

function updateChaseCamera(state, dt) {
  const p = state.player;
  const fx = Math.cos(p.angle);
  const fz = Math.sin(p.angle);
  const rx = -fz;
  const rz = fx;
  const spdFrac = Math.min(1, p.speed / p.spec.topSpeed);

  let targetPos;
  let targetLook;
  if (state.camMode === 1) {
    targetPos = new THREE.Vector3(p.x + fx * 0.6, p.y + 1.45, p.z + fz * 0.6);
    targetLook = new THREE.Vector3(p.x + fx * 22, p.y + 1.1, p.z + fz * 22);
  } else if (state.camMode === 2) {
    targetPos = new THREE.Vector3(p.x - fx * 15, p.y + 11.5, p.z - fz * 15);
    targetLook = new THREE.Vector3(p.x + fx * 10, p.y + 0.8, p.z + fz * 10);
  } else {
    const dist = 8.4 + spdFrac * 2.2;
    const height = 3.25 + spdFrac * 0.45;
    const driftSwing = p.lateralSpeed * 0.08;
    targetPos = new THREE.Vector3(p.x - fx * dist + rx * driftSwing, p.y + height, p.z - fz * dist + rz * driftSwing);
    targetLook = new THREE.Vector3(p.x + fx * 15, p.y + 1.1, p.z + fz * 15);
  }

  state.camPos.lerp(targetPos, Math.min(1, dt * 8));
  state.camLook.lerp(targetLook, Math.min(1, dt * 10));
  state.raceCam.fov = 56 + spdFrac * 14 + (p.boosting ? 5 : 0);
  state.raceCam.updateProjectionMatrix();
  state.raceCam.position.copy(state.camPos);
  state.raceCam.lookAt(state.camLook);

  // Move directional sun shadow frustum with player car
  state.world.sun.position.set(p.x + 55, p.y + 85, p.z + 45);
  state.world.sun.target.position.set(p.x, p.y, p.z);
}

export function bindControls(canvas, state) {
  window.addEventListener('keydown', (e) => {
    ensureAudioStarted(state.audio);
    state.keys.add(e.code);
    if (e.code === 'KeyM') state.audio.muted = !state.audio.muted;
    if (e.code === 'KeyC') state.camMode = (state.camMode + 1) % 3;
    if (e.code === 'Escape') state.mode = state.mode === 'garage' ? 'race' : 'garage';
    if (e.code === 'KeyR' && state.mode === 'race') {
      loadRaceCircuit(state, state.selectedTrackIdx, state.selectedCarIdx);
    }
    if (state.mode === 'garage' && (e.code === 'Enter' || e.code === 'Space')) {
      loadRaceCircuit(state, state.selectedTrackIdx, state.selectedCarIdx);
      state.mode = 'race';
    }
  });
  window.addEventListener('keyup', (e) => state.keys.delete(e.code));

  canvas.addEventListener('mousedown', (e) => {
    ensureAudioStarted(state.audio);
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 1280;
    const my = ((e.clientY - rect.top) / rect.height) * 720;

    if (state.mode === 'garage') {
      for (let i = 0; i < CAR_CLASSES.length; i++) {
        const cx = 44 + i * 302;
        if (mx >= cx && mx <= cx + 286 && my >= 434 && my <= 558) {
          state.selectedCarIdx = i;
          return;
        }
      }
      for (let i = 0; i < TRACK_CIRCUITS.length; i++) {
        const tx = 44 + i * 302;
        if (mx >= tx && mx <= tx + 286 && my >= 574 && my <= 648) {
          state.selectedTrackIdx = i;
          return;
        }
      }
      if (mx >= 44 && mx <= 334 && my >= 660 && my <= 704) {
        loadRaceCircuit(state, state.selectedTrackIdx, state.selectedCarIdx);
        state.mode = 'race';
      }
    } else {
      state.mouseBoost = true;
    }
  });
  window.addEventListener('mouseup', () => { state.mouseBoost = false; });
}

function placeCar3D(track, car, s, lat, yawSlip, speed, lap) {
  const pt = sampleTrackAt(track, s);
  car.x = pt.x + pt.nx * lat;
  car.y = pt.y + lat * Math.sin(pt.bank);
  car.z = pt.z + pt.nz * lat;
  car.angle = pt.angle + yawSlip;
  car.vx = Math.cos(pt.angle) * speed;
  car.vz = Math.sin(pt.angle) * speed;
  car.speed = speed;
  car.forwardSpeed = speed;
  car.s = pt.s;
  car.lap = lap;
  car.totalProgress = (lap - 1) * track.totalLength + pt.s;
}

export function runShotMode(hudCtx, state, shot) {
  if (shot === 'garage') {
    state.mode = 'garage';
    state.selectedCarIdx = 0;
    state.selectedTrackIdx = 0;
    state.renderer.render(state.showroom.scene, state.showCam);
    drawShowroomHud(hudCtx, state);
    return;
  }

  if (shot === 'start') {
    // Kuroshio Ring twilight 3D starting grid under 4/5 glowing red F1 gantry lights
    loadRaceCircuit(state, 2, 0);
    state.mode = 'race';
    state.launch = { active: true, timer: 2.15, lightsLit: 4, go: false, goFade: 0 };
    state.player.rpm = 0.75;
    syncGantryLights(state);
    const p = state.player;
    const fx = Math.cos(p.angle);
    const fz = Math.sin(p.angle);
    state.raceCam.fov = 56;
    state.raceCam.updateProjectionMatrix();
    state.raceCam.position.set(p.x - fx * 12.5 - fz * 3.0, p.y + 4.4, p.z - fz * 12.5 + fx * 3.0);
    state.raceCam.lookAt(p.x + fx * 18, p.y + 3.2, p.z + fz * 18);
  } else if (shot === 'cover') {
    // Riviera Marina 3D chase-cam hairpin drift: Veloce GT3 hero, glowing brake discs, smoke, sparks, Aurelia F1 & Solara LMH
    loadRaceCircuit(state, 0, 0);
    state.mode = 'race';
    state.launch.active = false;
    state.raceTime = 38.42;

    const apex = state.track.apexZones[0];
    // Position player right over the green painted BRAKE zone entering Marina Hairpin with vivid drift smoke & KERS flames!
    const baseS = apex ? apex.s - 22 : 275;
    placeCar3D(state.track, state.player, baseS, -2.2, 0.28, 60, 2);
    state.player.braking = true;
    state.player.drifting = true;
    state.player.boosting = true;
    state.player.steerAngle = -0.36;
    state.player.pitch = 0.045;
    state.player.roll = 0.075;
    state.player.gear = 4;
    state.player.rpm = 0.86;
    state.player.draftCharge = 0.84;

    // Rival Aurelia F1 just ahead hugging the red/white inner apex kerb
    placeCar3D(state.track, state.cars[0], baseS + 14, -3.5, 0.08, 60, 2);
    // Rival Solara LMH scraping outer barrier in a shower of crisp yellow-white sparks
    placeCar3D(state.track, state.cars[1], baseS + 6.5, 6.2, -0.14, 52, 2);
    state.cars[1].braking = true;
    // Rival Strada WRC right behind in our rear-view mirror!
    placeCar3D(state.track, state.cars[2], baseS - 11, 2.2, 0.14, 57, 2);
    placeCar3D(state.track, state.cars[4], baseS + 26, -1.2, 0.04, 61, 2);
    placeCar3D(state.track, state.cars[5], baseS - 22, -2.5, 0.05, 55, 2);
    placeCar3D(state.track, state.cars[6], baseS - 34, 2.5, 0.02, 54, 2);
    placeCar3D(state.track, state.cars[7], baseS - 46, -1.5, 0.02, 53, 2);

    // Paint authentic 3D skidmarks & rich billowing sunlit drift smoke behind player GT3
    for (let k = 0; k < 26; k++) {
      const pt = sampleTrackAt(state.track, baseS - 24 + k * 1.0);
      const lat = -0.4 + (-2.2 - (-0.4)) * (k / 26);
      const wx = pt.x + pt.nx * lat;
      const wz = pt.z + pt.nz * lat;
      emitSkidmark3D(state.fx, wx + pt.nx * 0.85, pt.y, wz + pt.nz * 0.85, pt.angle);
      emitSkidmark3D(state.fx, wx - pt.nx * 0.85, pt.y, wz - pt.nz * 0.85, pt.angle);
      if (k > 6) {
        emitDriftSmoke3D(state.fx, wx - pt.ux * 2.0 + pt.nx * 0.9, pt.y, wz - pt.uz * 2.0 + pt.nz * 0.9, -pt.ux * 6, -pt.uz * 6, false);
        emitDriftSmoke3D(state.fx, wx - pt.ux * 2.0 - pt.nx * 0.9, pt.y, wz - pt.uz * 2.0 - pt.nz * 0.9, -pt.ux * 6, -pt.uz * 6, false);
        emitDriftSmoke3D(state.fx, wx - pt.ux * 2.8, pt.y + 0.3, wz - pt.uz * 2.8, -pt.ux * 5, -pt.uz * 5, false);
      }
    }
    // Crisp bright spark streaks off rival Solara LMH
    for (let k = 0; k < 6; k++) {
      emitScrapeSparks3D(state.fx, state.cars[1].x + 0.9, state.cars[1].y + 0.25, state.cars[1].z, -state.cars[1].vx, -state.cars[1].vz, 9);
    }
    for (let f = 0; f < 4; f++) updateParticles3D(state.fx, FIXED_DT);

    for (const c of state.cars) syncCarMeshTransform(c, false);
    state.standings = [...state.cars].sort((a, b) => b.totalProgress - a.totalProgress);

    // Lower, closer, aggressive chase camera planting pure-red Veloce GT3 large in foreground!
    const p = state.player;
    const fx = Math.cos(p.angle - 0.14);
    const fz = Math.sin(p.angle - 0.14);
    const rx = -fz;
    const rz = fx;
    state.raceCam.fov = 62;
    state.raceCam.updateProjectionMatrix();
    state.raceCam.position.set(p.x - fx * 6.9 - rx * 1.7, p.y + 2.75, p.z - fz * 6.9 - rz * 1.7);
    state.raceCam.lookAt(p.x + fx * 16, p.y + 1.05, p.z + fz * 16);
    state.world.sun.position.set(p.x + 55, p.y + 85, p.z + 45);
    state.world.sun.target.position.set(p.x, p.y, p.z);
  } else if (shot === 'finish') {
    // Valdoro Pass golden-hour front-3/4 photo-finish crossing under checkered gantry with 3D confetti
    loadRaceCircuit(state, 1, 0);
    state.mode = 'race';
    state.launch.active = false;
    state.raceTime = 54.18;
    const L = state.track.totalLength;

    placeCar3D(state.track, state.player, 6.5, -2.2, 0.03, 72, 3);
    state.player.totalProgress = 3 * L + 6.5;
    state.player.finished = true;
    state.player.finishTime = 54.18;
    state.player.boosting = true;
    state.player.gear = 6;
    state.player.rpm = 0.94;
    state.player.draftCharge = 0.88;

    placeCar3D(state.track, state.cars[0], L - 2.0, 2.8, 0, 71, 3);
    state.cars[0].totalProgress = 3 * L - 2.0;
    placeCar3D(state.track, state.cars[1], L - 8.5, -5.0, 0.02, 70, 3);
    state.cars[1].totalProgress = 3 * L - 8.5;
    placeCar3D(state.track, state.cars[2], L - 15.5, 1.5, 0, 68, 3);
    state.cars[2].totalProgress = 3 * L - 15.5;
    placeCar3D(state.track, state.cars[4], L - 24, -2.5, 0, 66, 3);
    placeCar3D(state.track, state.cars[5], L - 32, 3.0, 0, 65, 3);
    placeCar3D(state.track, state.cars[6], L - 40, -1.0, 0, 64, 3);
    placeCar3D(state.track, state.cars[7], L - 48, 2.0, 0, 63, 3);

    emitFinishConfetti3D(state.fx, state.player.x - 2, state.player.y, state.player.z);
    for (let f = 0; f < 14; f++) updateParticles3D(state.fx, FIXED_DT);
    for (const c of state.cars) syncCarMeshTransform(c, false);

    state.standings = [state.player, state.cars[0], state.cars[1], state.cars[2], state.cars[4], state.cars[5], state.cars[6], state.cars[7]];

    // Dramatic front-3/4 finish camera looking back at the 3-wide sprint bursting under the checkered gantry!
    const p = state.player;
    const fx = Math.cos(p.angle);
    const fz = Math.sin(p.angle);
    const rx = -fz;
    const rz = fx;
    state.raceCam.fov = 56;
    state.raceCam.updateProjectionMatrix();
    state.raceCam.position.set(p.x + fx * 12.5 + rx * 5.8, p.y + 3.6, p.z + fz * 12.5 + rz * 5.8);
    state.raceCam.lookAt(p.x - fx * 6, p.y + 1.8, p.z - fz * 6);
    state.world.sun.position.set(p.x + 55, p.y + 85, p.z + 45);
    state.world.sun.target.position.set(p.x, p.y, p.z);
  }

  state.renderer.render(state.world.scene, state.raceCam);
  drawRaceHud(hudCtx, state, state.raceCam);
}

export function startRenderLoop(hudCtx, state) {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= FIXED_DT) {
      stepRaceFrame(state, FIXED_DT);
      acc -= FIXED_DT;
    }
    if (state.mode === 'garage') {
      state.renderer.render(state.showroom.scene, state.showCam);
      drawShowroomHud(hudCtx, state);
    } else {
      state.renderer.render(state.world.scene, state.raceCam);
      drawRaceHud(hudCtx, state, state.raceCam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

initGame();
