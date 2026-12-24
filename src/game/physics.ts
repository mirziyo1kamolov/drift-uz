import type { ClippingZone, WorldCollider } from './maps';
import type { CarTuningConfig } from './multiplayerTypes';
import { computePerformanceStats, type ComputedStats, type VehicleSpec } from './vehicles';

export interface VehicleInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left)..1 (right)
  handbrake: boolean;
  shiftUp?: boolean;
  shiftDown?: boolean;
}

export interface VehiclePhysicsState {
  x: number;
  y: number;
  z: number;
  yaw: number; // radians, 0 faces -Z
  vx: number; // world velocity X
  vz: number; // world velocity Z
  angularVel: number;
  steerAngle: number;
  wheelSpin: number;
  pitch: number;
  roll: number;
  rpm: number;
  gear: number; // -1 reverse, 1..N forward
  speedKmh: number;
  driftAngleDeg: number;
  drifting: boolean;
  turboBar: number; // 0..1
  // Drift scoring
  activeDriftScore: number;
  totalDriftScore: number;
  bestDriftScore: number;
  combo: number;
  comboTimer: number;
  rank: string;
  damagePct: number;
  lastCollisionForce: number;
  driftIntensity: number; // 0..1 for smoke/skids/audio
  inClippingZone: boolean;
}

export function createInitialPhysicsState(x = 0, z = 0, yaw = 0): VehiclePhysicsState {
  return {
    x,
    y: 0,
    z,
    yaw,
    vx: 0,
    vz: 0,
    angularVel: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    rpm: 850,
    gear: 1,
    speedKmh: 0,
    driftAngleDeg: 0,
    drifting: false,
    turboBar: 0,
    activeDriftScore: 0,
    totalDriftScore: 0,
    bestDriftScore: 0,
    combo: 1,
    comboTimer: 0,
    rank: 'D',
    damagePct: 0,
    lastCollisionForce: 0,
    driftIntensity: 0,
    inClippingZone: false,
  };
}

function scoreToRank(score: number): string {
  if (score >= 8000) return 'S+';
  if (score >= 4500) return 'S';
  if (score >= 2500) return 'A';
  if (score >= 1200) return 'B';
  if (score >= 450) return 'C';
  return 'D';
}

export function stepVehiclePhysics(
  state: VehiclePhysicsState,
  input: VehicleInput,
  spec: VehicleSpec,
  tuning: CarTuningConfig,
  colliders: WorldCollider[],
  clippingZones: ClippingZone[],
  isWet: boolean,
  manualGearbox: boolean,
  dtRaw: number,
  onBankScore?: (score: number, bestCombo: number) => void,
  onCollision?: (intensity: number) => void
): void {
  const dt = Math.min(0.05, Math.max(0.001, dtRaw));
  const stats: ComputedStats = computePerformanceStats(spec, tuning);

  state.lastCollisionForce = 0;

  // Forward (-Z when yaw=0) and Right (+X when yaw=0) unit vectors
  const fx = -Math.sin(state.yaw);
  const fz = -Math.cos(state.yaw);
  const rx = Math.cos(state.yaw);
  const rz = -Math.sin(state.yaw);

  // Decompose velocity into car local frame
  let forwardVel = state.vx * fx + state.vz * fz;
  let lateralVel = state.vx * rx + state.vz * rz;

  // Smooth steering response with speed-sensitive reduction
  const speedAbs = Math.abs(forwardVel);
  const maxSteerAngle = 0.62 - Math.min(0.24, speedAbs * 0.0048);
  const targetSteer = -input.steer * maxSteerAngle;
  const steerRate = input.steer !== 0 ? 7.8 : 10.5;
  state.steerAngle += (targetSteer - state.steerAngle) * Math.min(1, steerRate * dt);

  // Tire grip & wet weather modifier
  const weatherGrip = isWet ? 0.76 : 1.0;
  const compoundMult =
    tuning.tireCompound === 'semi-slick' ? 1.18 :
    tuning.tireCompound === 'sport' ? 1.0 :
    tuning.tireCompound === 'street' ? 0.90 : 0.80;

  const baseGrip = compoundMult * weatherGrip * (0.94 + (tuning.wheelWidth - 1.0) * 0.16);
  const rearDiffBonus = tuning.differential === 'welded' ? 0.28 : tuning.differential === 'lsd' ? 0.15 : 0;

  // Determine drivetrain torque bias (respects authentic FWD / RWD / AWD!)
  const isRwd = stats.drivetrain === 'RWD';
  const isAwd = stats.drivetrain === 'AWD';
  const isFwd = stats.drivetrain === 'FWD';

  // Engine force & top speed limiter
  const maxSpeedMs = stats.topSpeedKmh / 3.6;
  const accelBase = (stats.horsepower / stats.massKg) * 44.5; // tuned for snappy arcade-sim realism
  let longForce = 0;

  if (input.throttle > 0) {
    if (forwardVel < -1.0) {
      longForce += accelBase * 1.45 * input.throttle;
    } else if (forwardVel < maxSpeedMs) {
      const topFalloff = Math.max(0.15, 1 - Math.pow(forwardVel / maxSpeedMs, 2.2));
      longForce += accelBase * topFalloff * input.throttle;
    }
  }

  if (input.brake > 0) {
    if (forwardVel > 0.8) {
      longForce -= (13.5 + stats.braking * 0.08) * weatherGrip * input.brake;
    } else if (forwardVel > -14) {
      longForce -= accelBase * 0.55 * input.brake;
    }
  }

  if (input.handbrake) {
    longForce -= Math.sign(forwardVel) * Math.min(Math.abs(forwardVel) * 4.5, 9.5);
  }

  // Rolling resistance & aerodynamic drag
  const aeroDrag = 0.0042 * forwardVel * Math.abs(forwardVel);
  const rollDrag = forwardVel * 0.34;
  longForce -= aeroDrag + rollDrag;

  forwardVel += longForce * dt;

  // Steering & Drift angular dynamics
  const speedTurnFactor = Math.min(1, speedAbs / 3.8);
  const reverseSign = forwardVel >= -0.2 ? 1 : -1;
  let desiredYawRate = state.steerAngle * (1.85 + Math.min(1.1, speedAbs / 18)) * speedTurnFactor * reverseSign;

  // Drivetrain + handbrake oversteer kick!
  const throttleOversteer =
    isRwd && input.throttle > 0.35 ? (0.48 + rearDiffBonus) * input.throttle :
    isAwd && input.throttle > 0.5 ? 0.25 * input.throttle :
    isFwd && input.throttle > 0.65 && Math.abs(state.steerAngle) > 0.2 ? 0.08 : 0;

  if (input.handbrake && speedAbs > 3.5) {
    desiredYawRate *= 1.65;
  } else if (throttleOversteer > 0 && Math.abs(state.steerAngle) > 0.14 && speedAbs > 4.5) {
    desiredYawRate *= 1 + throttleOversteer * 0.9;
  }

  const yawLerp = input.handbrake ? 5.2 : 6.4 * Math.min(1.3, 0.85 + tuning.stiffness * 0.25);
  state.angularVel += (desiredYawRate - state.angularVel) * Math.min(1, yawLerp * dt);
  state.yaw += state.angularVel * dt;

  // Lateral tire friction (lower friction = bigger sustained drift angles!)
  let latGrip = 6.2 * baseGrip;
  if (input.handbrake) {
    latGrip *= 0.24;
  } else if (isRwd && input.throttle > 0.45 && Math.abs(lateralVel) > 1.2) {
    latGrip *= Math.max(0.32, 0.58 - rearDiffBonus * 0.55);
  } else if (isAwd && input.throttle > 0.55 && Math.abs(lateralVel) > 1.8) {
    latGrip *= 0.68;
  } else if (isFwd && input.throttle > 0.6 && Math.abs(state.steerAngle) > 0.25) {
    latGrip *= 0.85;
  }

  // Apply gentle lateral decay so car slides smoothly into predictable drifts
  lateralVel += -lateralVel * Math.min(1, latGrip * dt);

  // Subtle rear push during drift so player can hold huge sweeping corners
  if (!input.handbrake && Math.abs(lateralVel) > 1.4 && input.throttle > 0.4 && (isRwd || isAwd)) {
    const driftPush = (isRwd ? 3.2 : 1.8) * input.throttle * Math.sign(forwardVel || 1);
    forwardVel += driftPush * dt * 0.18;
  }

  // Reconstruct world velocity using updated yaw
  const nfx = -Math.sin(state.yaw);
  const nfz = -Math.cos(state.yaw);
  const nrx = Math.cos(state.yaw);
  const nrz = -Math.sin(state.yaw);

  state.vx = nfx * forwardVel + nrx * lateralVel;
  state.vz = nfz * forwardVel + nrz * lateralVel;

  // Integrate position
  const prevX = state.x;
  const prevZ = state.z;
  state.x += state.vx * dt;
  state.z += state.vz * dt;

  // Soft outer world boundary
  const maxBound = 440;
  if (Math.abs(state.x) > maxBound) {
    state.x = Math.sign(state.x) * maxBound;
    state.vx *= -0.35;
  }
  if (Math.abs(state.z) > maxBound) {
    state.z = Math.sign(state.z) * maxBound;
    state.vz *= -0.35;
  }

  // Collision check against map AABBs
  const carRadius = Math.max(spec.width * 0.56, 1.05);
  for (const col of colliders) {
    const closestX = Math.max(col.minX, Math.min(state.x, col.maxX));
    const closestZ = Math.max(col.minZ, Math.min(state.z, col.maxZ));
    const dx = state.x - closestX;
    const dz = state.z - closestZ;
    const d2 = dx * dx + dz * dz;
    if (d2 < carRadius * carRadius) {
      const dist = Math.sqrt(d2) || 0.001;
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = carRadius - dist;
      state.x += nx * overlap;
      state.z += nz * overlap;

      const impactSpeed = Math.hypot(state.vx, state.vz);
      state.vx *= 0.42;
      state.vz *= 0.42;
      state.x = prevX * 0.15 + state.x * 0.85;
      state.z = prevZ * 0.15 + state.z * 0.85;

      if (impactSpeed > 4.2) {
        const force = Math.min(1, impactSpeed / 28);
        state.lastCollisionForce = force;
        state.damagePct = Math.min(100, state.damagePct + force * 14);
        // Hard crash cancels active unbanked drift combo
        if (force > 0.35 && state.activeDriftScore > 0) {
          state.activeDriftScore = 0;
          state.combo = 1;
          state.comboTimer = 0;
        }
        onCollision?.(force);
      }
      break;
    }
  }

  // Suspension pitch/roll weight transfer visualization
  const targetPitch = Math.max(-0.07, Math.min(0.07, -longForce * 0.0022 / tuning.stiffness));
  const targetRoll = Math.max(-0.085, Math.min(0.085, lateralVel * 0.0065 / tuning.stiffness));
  state.pitch += (targetPitch - state.pitch) * Math.min(1, 9 * dt);
  state.roll += (targetRoll - state.roll) * Math.min(1, 9 * dt);

  // Wheel rotation & speed
  state.speedKmh = forwardVel * 3.6;
  state.wheelSpin += (forwardVel / Math.max(0.22, spec.wheelRadius)) * dt;

  // Gearbox & RPM calculation
  const absKmh = Math.abs(state.speedKmh);
  if (manualGearbox) {
    if (input.shiftUp && state.gear < spec.gears) state.gear += 1;
    if (input.shiftDown && state.gear > -1) state.gear -= 1;
  } else {
    if (forwardVel < -0.5) {
      state.gear = -1;
    } else {
      const ratio = Math.min(0.99, absKmh / Math.max(60, stats.topSpeedKmh));
      state.gear = Math.max(1, Math.min(spec.gears, Math.floor(ratio * spec.gears) + 1));
    }
  }

  const gearTop = state.gear < 0 ? 45 : (stats.topSpeedKmh / spec.gears) * state.gear;
  const gearBottom = state.gear <= 1 ? 0 : (stats.topSpeedKmh / spec.gears) * (state.gear - 1);
  const gearProgress = Math.max(0, Math.min(1, (absKmh - gearBottom) / Math.max(18, gearTop - gearBottom)));
  const targetRpm = 880 + gearProgress * (spec.redlineRpm - 1100) + input.throttle * 420;
  state.rpm += (Math.min(spec.redlineRpm + 250, targetRpm) - state.rpm) * Math.min(1, 10 * dt);

  const targetTurbo = stats.hasTurbo ? Math.max(0, (state.rpm - 2100) / (spec.redlineRpm - 1800)) * input.throttle : 0;
  state.turboBar += (targetTurbo - state.turboBar) * Math.min(1, 6 * dt);

  // Drift angle calculation
  const velMag = Math.hypot(forwardVel, lateralVel);
  let slipAngleDeg = 0;
  if (velMag > 2.2) {
    slipAngleDeg = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(lateralVel, Math.max(0.5, Math.abs(forwardVel)))));
  }
  state.driftAngleDeg = slipAngleDeg;

  // Clipping zone bonus check
  state.inClippingZone = false;
  let zoneMult = 1.0;
  for (const cz of clippingZones) {
    const d = Math.hypot(state.x - cz.x, state.z - cz.z);
    if (d <= cz.radius) {
      state.inClippingZone = true;
      zoneMult = Math.max(zoneMult, cz.bonusMultiplier);
    }
  }

  // Professional drift scoring (never rewards straight driving!)
  const isQualifyingDrift = absKmh >= 14 && slipAngleDeg >= 10 && slipAngleDeg <= 88;
  state.drifting = isQualifyingDrift;

  if (isQualifyingDrift) {
    const angleFactor = Math.min(2.4, slipAngleDeg / 24);
    const speedFactor = Math.min(2.8, absKmh / 42);
    const pts = angleFactor * speedFactor * zoneMult * 105 * dt;
    state.activeDriftScore += pts;
    state.comboTimer = 2.6;
    const targetCombo = Math.min(10, 1 + Math.floor(state.activeDriftScore / 600));
    state.combo = Math.max(state.combo, targetCombo);
    state.driftIntensity = Math.min(1, 0.35 + (slipAngleDeg / 32) * (absKmh / 45) + (input.handbrake ? 0.4 : 0));
  } else if (input.handbrake && absKmh > 6) {
    state.driftIntensity = Math.min(1, state.driftIntensity + dt * 4.5);
  } else if (input.throttle > 0.7 && absKmh < 38 && Math.abs(state.steerAngle) > 0.12) {
    // Launch burnout smoke!
    state.driftIntensity = Math.min(0.85, state.driftIntensity + dt * 3.0);
  } else {
    state.driftIntensity = Math.max(0, state.driftIntensity - dt * 2.8);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0 && state.activeDriftScore > 0) {
        const banked = Math.round(state.activeDriftScore * state.combo);
        state.totalDriftScore += banked;
        state.bestDriftScore = Math.max(state.bestDriftScore, banked);
        onBankScore?.(banked, state.combo);
        state.activeDriftScore = 0;
        state.combo = 1;
      }
    }
  }

  state.rank = scoreToRank(state.activeDriftScore > 0 ? state.activeDriftScore * state.combo : state.totalDriftScore);
}

// Lightweight math helper import-free for pure physics module
const THREE = {
  MathUtils: {
    radToDeg: (rad: number) => rad * (180 / Math.PI),
  },
};
