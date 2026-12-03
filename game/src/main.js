// Entrypoint, input handling, fixed-step race simulation, deterministic shot mode, and render loop

import { TRACK_CIRCUITS, buildTrackSpline, sampleTrackAt } from './tracks.js';
import { CAR_CLASSES } from './cars.js';
import { stepCarPhysics, resolveTrackAndCarCollisions } from './physics.js';
import { createAiDrivers, updateAiDriver } from './ai.js';
import { createParticleSystem, emitDriftSmoke, emitFinishConfetti, emitScrapeSparks, emitSkidmark, updateParticles } from './particles.js';
import { bakeTrackCanvas, renderWorldFrame } from './renderer.js';
import { drawGarageOverlay, drawTelemetryHud } from './hud.js';
import { createAudioSynth, ensureAudioStarted, playScrapeSound, playStartBeep, updateEngineAudio } from './audio.js';

const FIXED_DT = 1 / 60;

export function initGame() {
  const canvas = document.getElementById('race-canvas');
  const ctx = canvas.getContext('2d');
  const audio = createAudioSynth();

  const state = {
    mode: 'garage',
    selectedTrackIdx: 0,
    selectedCarIdx: 0,
    track: null,
    trackCanvas: null,
    fx: null,
    cars: [],
    player: null,
    standings: [],
    raceTime: 0,
    menuTime: 0,
    launch: { active: false, timer: 0, lightsLit: 0, go: false, goFade: 0 },
    camera: { x: 0, y: 0, zoom: 1.08 },
    keys: new Set(),
    mouseBoost: false,
    confettiFired: false,
    audio,
  };

  loadCircuitAndGrid(state, 0, 0);
  bindControls(canvas, state);

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    runShotMode(ctx, state, shot);
    window.__SHOT_READY = true;
    return;
  }

  startRenderLoop(ctx, state);
}

export function loadCircuitAndGrid(state, trackIdx, carIdx) {
  state.selectedTrackIdx = trackIdx;
  state.selectedCarIdx = carIdx;
  const circuit = TRACK_CIRCUITS[trackIdx];
  state.track = buildTrackSpline(circuit);
  state.trackCanvas = bakeTrackCanvas(state.track);
  state.fx = createParticleSystem(state.track.bounds);
  state.cars = createAiDrivers(state.track, CAR_CLASSES[carIdx].id);
  state.player = state.cars.find((c) => c.isPlayer);
  state.standings = [...state.cars];
  state.raceTime = 0;
  state.confettiFired = false;
  state.launch = { active: true, timer: 0, lightsLit: 0, go: false, goFade: 0 };
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
  state.camera.zoom = 1.12;
}

export function stepRaceFrame(state, dt) {
  if (state.mode === 'garage') {
    const pt = sampleTrackAt(state.track, (state.menuTime * 110) % state.track.totalLength);
    state.menuTime += dt;
    state.camera.x = pt.x;
    state.camera.y = pt.y;
    state.camera.zoom = 0.84;
    return;
  }

  const playerInput = readPlayerInput(state);

  // 5-light F1 start countdown with rev-zone sweet spot
  if (state.launch.active) {
    state.launch.timer += dt;
    const prevLights = state.launch.lightsLit;
    if (!state.launch.go) {
      state.launch.lightsLit = Math.min(5, Math.floor(state.launch.timer / 0.55) + 1);
      if (state.launch.lightsLit > prevLights) playStartBeep(state.audio, false);

      // Player can rev engine on the grid to hit the green launch zone
      const targetRpm = playerInput.throttle > 0 ? 0.78 : 0.25;
      state.player.rpm += (targetRpm - state.player.rpm) * Math.min(1, dt * 6);

      if (state.launch.timer >= 3.1) {
        state.launch.go = true;
        playStartBeep(state.audio, true);
        if (state.player.rpm >= 0.60 && state.player.rpm <= 0.88) {
          state.player.boostTimer = 0.85;
        }
      }
      updateParticles(state.fx, dt);
      updateCamera(state, dt);
      return;
    } else {
      state.launch.goFade += dt;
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
  resolveTrackAndCarCollisions(state.cars, state.fx);
  if (state.player.scraping) playScrapeSound(state.audio);

  if (state.player.finished && !state.confettiFired) {
    state.confettiFired = true;
    emitFinishConfetti(state.fx, state.player.x, state.player.y, 90);
  }

  state.standings = [...state.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });

  updateParticles(state.fx, dt);
  updateCamera(state, dt);
  updateEngineAudio(state.audio, state.player, state.mode === 'race' && !state.player.finished);
}

function readPlayerInput(state) {
  const k = state.keys;
  const throttle = (k.has('KeyW') || k.has('ArrowUp')) ? 1 : 0;
  const brake = (k.has('KeyS') || k.has('ArrowDown')) ? 1 : 0;
  const left = (k.has('KeyA') || k.has('ArrowLeft')) ? 1 : 0;
  const right = (k.has('KeyD') || k.has('ArrowRight')) ? 1 : 0;
  return {
    throttle,
    brake,
    steer: right - left,
    handbrake: k.has('Space'),
    boost: k.has('ShiftLeft') || k.has('ShiftRight') || state.mouseBoost,
  };
}

function updateCamera(state, dt) {
  const p = state.player;
  const lead = Math.min(130, p.speed * 0.24);
  const targetX = p.x + Math.cos(p.angle) * lead;
  const targetY = p.y + Math.sin(p.angle) * lead;
  const targetZoom = 1.15 - Math.min(0.20, (p.speed / p.spec.topSpeed) * 0.20);
  state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 6.5);
  state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 6.5);
  state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, dt * 4.5);
}

export function bindControls(canvas, state) {
  window.addEventListener('keydown', (e) => {
    ensureAudioStarted(state.audio);
    state.keys.add(e.code);
    if (e.code === 'KeyM') state.audio.muted = !state.audio.muted;
    if (e.code === 'Escape') state.mode = state.mode === 'garage' ? 'race' : 'garage';
    if (e.code === 'KeyR' && state.mode === 'race') {
      loadCircuitAndGrid(state, state.selectedTrackIdx, state.selectedCarIdx);
    }
    if (state.mode === 'garage' && (e.code === 'Enter' || e.code === 'Space')) {
      loadCircuitAndGrid(state, state.selectedTrackIdx, state.selectedCarIdx);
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
      // Car card selection
      for (let i = 0; i < CAR_CLASSES.length; i++) {
        const cx = 52 + i * 300;
        if (mx >= cx && mx <= cx + 278 && my >= 136 && my <= 364) {
          state.selectedCarIdx = i;
          return;
        }
      }
      // Track card selection (4 circuits)
      for (let i = 0; i < TRACK_CIRCUITS.length; i++) {
        const tx = 52 + i * 300;
        if (mx >= tx && mx <= tx + 278 && my >= 394 && my <= 590) {
          loadCircuitAndGrid(state, i, state.selectedCarIdx);
          return;
        }
      }
      // Start Race button
      if (mx >= 52 && mx <= 364 && my >= 618 && my <= 674) {
        loadCircuitAndGrid(state, state.selectedTrackIdx, state.selectedCarIdx);
        state.mode = 'race';
      }
    } else {
      state.mouseBoost = true;
    }
  });

  window.addEventListener('mouseup', () => {
    state.mouseBoost = false;
  });
}

export function runShotMode(ctx, state, shot) {
  if (shot === 'garage') {
    loadCircuitAndGrid(state, 0, 0);
    state.mode = 'garage';
    state.raceTime = 6.2;
    stepRaceFrame(state, FIXED_DT);
  } else if (shot === 'start') {
    // Kuroshio Ring twilight starting grid under 4/5 glowing red F1 lights
    loadCircuitAndGrid(state, 2, 0);
    state.mode = 'race';
    state.launch = { active: true, timer: 2.15, lightsLit: 4, go: false, goFade: 0 };
    state.player.rpm = 0.74;
    // Slight exhaust puffs behind grid cars
    for (const c of state.cars) {
      const rx = c.x - Math.cos(c.angle) * (c.spec.length * 0.56);
      const ry = c.y - Math.sin(c.angle) * (c.spec.length * 0.56);
      emitDriftSmoke(state.fx, rx, ry, -Math.cos(c.angle) * 28, -Math.sin(c.angle) * 28, false);
    }
    const startPt = state.track.samples[0];
    state.camera.x = startPt.x - startPt.ux * 92;
    state.camera.y = startPt.y - startPt.uy * 92;
    state.camera.zoom = 1.02;
  } else if (shot === 'cover') {
    // Riviera Marina Lap 2/3 hairpin battle: trail-braking drift + smoke + skidmarks + barrier sparks + azure bay
    loadCircuitAndGrid(state, 0, 0);
    state.mode = 'race';
    state.launch.active = false;
    state.raceTime = 38.42;

    const apex = state.track.apexZones[0];
    const baseS = apex ? apex.s - 25 : 1380;
    placeCarOnTrack(state.track, state.player, baseS, -24, 0.34, 338, 2);
    state.player.braking = true;
    state.player.drifting = true;
    state.player.steerAngle = -0.34;
    state.player.gear = 3;
    state.player.rpm = 0.82;
    state.player.draftCharge = 0.78;

    // Rival Formula just ahead exiting apex
    placeCarOnTrack(state.track, state.cars[0], baseS + 108, -14, 0.14, 355, 2);
    // Rival Race Truck scraping outer barrier in a shower of sparks!
    placeCarOnTrack(state.track, state.cars[2], baseS - 44, 62, -0.18, 304, 2);
    state.cars[2].scraping = true;
    // Rival Rally Hatch close behind diving inside
    placeCarOnTrack(state.track, state.cars[1], baseS - 118, -32, 0.12, 344, 2);
    placeCarOnTrack(state.track, state.cars[4], baseS - 210, 18, 0.05, 330, 2);
    placeCarOnTrack(state.track, state.cars[5], baseS - 290, -18, 0.04, 322, 2);

    // Paint authentic curved skidmarks & billowing sunlit drift smoke along player entry arc
    for (let k = 0; k < 28; k++) {
      const pt = sampleTrackAt(state.track, baseS - 155 + k * 6);
      const lat = -4 + (-24 - (-4)) * (k / 28);
      const wx = pt.x + pt.nx * lat;
      const wy = pt.y + pt.ny * lat;
      emitSkidmark(state.fx, wx + pt.nx * 9, wy + pt.ny * 9, pt.ux, pt.uy, 0.54, false);
      emitSkidmark(state.fx, wx - pt.nx * 9, wy - pt.ny * 9, pt.ux, pt.uy, 0.54, false);
      if (k > 8) {
        emitDriftSmoke(state.fx, wx - pt.ux * 16, wy - pt.uy * 16, -pt.ux * 26, -pt.uy * 26, false);
        emitDriftSmoke(state.fx, wx - pt.ux * 22 + pt.nx * 8, wy - pt.uy * 22 + pt.ny * 8, -pt.ux * 18, -pt.uy * 18, false);
      }
    }
    // Bright barrier scrape sparks off the Race Truck (unmistakable at thumbnail scale)
    for (let k = 0; k < 7; k++) {
      emitScrapeSparks(state.fx, state.cars[2].x + 14, state.cars[2].y + 10, -state.cars[2].vx * 0.55, -state.cars[2].vy * 0.55, 10);
    }
    for (let f = 0; f < 3; f++) updateParticles(state.fx, FIXED_DT);

    state.standings = [state.cars[0], state.player, state.cars[2], state.cars[1], state.cars[4], state.cars[5]];
    state.camera.x = state.player.x + 85;
    state.camera.y = state.player.y - 25;
    state.camera.zoom = 1.06;
  } else if (shot === 'finish') {
    // Valdoro Pass Lap 3/3 photo-finish 3-wide sprint across checkered gantry with confetti
    loadCircuitAndGrid(state, 1, 0);
    state.mode = 'race';
    state.launch.active = false;
    state.raceTime = 54.18;

    const L = state.track.totalLength;
    placeCarOnTrack(state.track, state.player, 28, -18, 0, 462, 3);
    state.player.totalProgress = 3 * L + 28;
    state.player.finished = true;
    state.player.finishTime = 54.18;
    state.player.boosting = true;
    state.player.gear = 6;
    state.player.rpm = 0.94;
    state.player.draftCharge = 0.88;

    placeCarOnTrack(state.track, state.cars[0], L - 34, 26, 0, 454, 3);
    state.cars[0].totalProgress = 3 * L - 34;
    placeCarOnTrack(state.track, state.cars[1], L - 76, -42, 0.04, 446, 3);
    state.cars[1].totalProgress = 3 * L - 76;
    placeCarOnTrack(state.track, state.cars[2], L - 134, 16, 0, 430, 3);
    state.cars[2].totalProgress = 3 * L - 134;
    placeCarOnTrack(state.track, state.cars[4], L - 210, -20, 0, 422, 3);
    state.cars[4].totalProgress = 3 * L - 210;
    placeCarOnTrack(state.track, state.cars[5], L - 290, 24, 0, 415, 3);
    state.cars[5].totalProgress = 3 * L - 290;

    emitFinishConfetti(state.fx, state.player.x + 18, state.player.y - 24, 72);
    for (let f = 0; f < 14; f++) updateParticles(state.fx, FIXED_DT);

    state.standings = [state.player, state.cars[0], state.cars[1], state.cars[2], state.cars[4], state.cars[5]];
    state.camera.x = state.player.x - 42;
    state.camera.y = state.player.y;
    state.camera.zoom = 1.04;
  }

  renderWorldFrame(ctx, state);
  if (state.mode === 'garage') drawGarageOverlay(ctx, state);
  else drawTelemetryHud(ctx, state);
}

function placeCarOnTrack(track, car, s, lat, yawSlip, speed, lap) {
  const pt = sampleTrackAt(track, s);
  car.x = pt.x + pt.nx * lat;
  car.y = pt.y + pt.ny * lat;
  car.angle = pt.angle + yawSlip;
  car.vx = Math.cos(pt.angle) * speed;
  car.vy = Math.sin(pt.angle) * speed;
  car.speed = speed;
  car.forwardSpeed = speed;
  car.s = pt.s;
  car.lap = lap;
  car.totalProgress = (lap - 1) * track.totalLength + pt.s;
}

export function startRenderLoop(ctx, state) {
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
    renderWorldFrame(ctx, state);
    if (state.mode === 'garage') drawGarageOverlay(ctx, state);
    else drawTelemetryHud(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

initGame();
