import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { CharacterMesh } from './CharacterMesh.js';

export class Player {
  constructor(scene, isAI = false, options = {}) {
    this.scene = scene;
    this.isAI = isAI;
    this.name = options.name || (isAI ? 'PRO COMPUTER' : 'PLAYER');
    this.country = options.country || (isAI ? '🇨🇭' : '🇺🇸');

    // Movement & Kinematics
    this.position = new THREE.Vector3(0, 0, isAI ? 12.0 : -12.0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.targetPos = new THREE.Vector3().copy(this.position);
    this.speed = 8.5; // Max running speed (m/s)
    this.accel = 35.0;

    // Swing & Strike mechanics
    this.state = 'idle'; // 'idle', 'run', 'backswing', 'swinging', 'follow_through', 'serve_toss', 'serve_hit'
    this.stateTimer = 0;
    this.shotType = 'topspin'; // 'flat', 'topspin', 'slice', 'lob', 'dropshot', 'serve'
    this.aimTarget = new THREE.Vector2(0, isAI ? -9.0 : 9.0); // Court target (x, z)
    this.power = 0.8; // 0.0 to 1.0
    this.isCharging = false;
    this.chargeStartTime = 0;
    this.hasHitThisSwing = false;
    this.swingSide = 'forehand'; // 'forehand' | 'backhand' | 'serve'

    // Mesh
    this.charMesh = new CharacterMesh(isAI, options);
    this.mesh = this.charMesh.group;
    this.mesh.position.copy(this.position);
    if (!isAI) {
      this.mesh.rotation.y = 0; // Faces positive Z (AI side)
    } else {
      this.mesh.rotation.y = Math.PI; // Faces negative Z (Player side)
    }
    this.scene.add(this.mesh);

    this.runCycle = 0;
  }

  update(dt, ball, surface) {
    this.stateTimer += dt;

    // 1. Movement Physics
    const moveDir = new THREE.Vector3().subVectors(this.targetPos, this.position);
    moveDir.y = 0;
    const distToTarget = moveDir.length();

    if (distToTarget > 0.05) {
      moveDir.normalize();
      const currentSpeed = Math.min(this.speed, distToTarget * 6.0);
      this.velocity.x += (moveDir.x * currentSpeed - this.velocity.x) * Math.min(1.0, this.accel * dt);
      this.velocity.z += (moveDir.z * currentSpeed - this.velocity.z) * Math.min(1.0, this.accel * dt);
    } else {
      this.velocity.x *= 0.8;
      this.velocity.z *= 0.8;
    }

    // Apply movement & court bounds clamp
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;

    // Clamp inside tournament arena boundaries
    this.position.x = THREE.MathUtils.clamp(this.position.x, -7.5, 7.5);
    if (this.isAI) {
      this.position.z = THREE.MathUtils.clamp(this.position.z, 2.0, 16.5);
    } else {
      this.position.z = THREE.MathUtils.clamp(this.position.z, -16.5, -2.0);
    }

    this.mesh.position.copy(this.position);

    // 2. Animate Character Skeleton
    this.animateProcedural(dt, ball);
  }

  animateProcedural(dt, ball) {
    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);

    if (this.state === 'swinging' || this.state === 'backswing' || this.state === 'follow_through') {
      this.animateSwing(dt);
    } else if (this.state === 'serve_toss' || this.state === 'serve_hit') {
      this.animateServe(dt);
    } else if (horizontalSpeed > 0.3) {
      this.state = 'run';
      this.runCycle += dt * horizontalSpeed * 3.5;

      // Leg swings
      const legSwing = Math.sin(this.runCycle) * 0.75;
      this.charMesh.rightHipJoint.rotation.x = -0.1 + legSwing;
      this.charMesh.rightKnee.rotation.x = Math.max(0.1, -legSwing * 0.8);
      this.charMesh.leftHipJoint.rotation.x = -0.1 - legSwing;
      this.charMesh.leftKnee.rotation.x = Math.max(0.1, legSwing * 0.8);

      // Arm swings
      this.charMesh.leftShoulder.rotation.x = 0.4 + legSwing * 0.6;
      this.charMesh.rightShoulder.rotation.x = 0.4 - legSwing * 0.6;

      // Bobbing
      this.charMesh.hips.position.y = 0.95 + Math.abs(Math.sin(this.runCycle * 2)) * 0.05;
    } else {
      this.state = 'idle';
      this.charMesh.resetPose();
      // Athletic breathing / bounce
      const idleBounce = Math.sin(this.stateTimer * 4.0) * 0.02;
      this.charMesh.hips.position.y = 0.95 + idleBounce;
    }

    // Dynamic Head Tracking to keep eyes on ball
    if (ball && ball.inPlay) {
      const relBall = ball.position.clone().sub(this.position);
      const lookYaw = Math.atan2(relBall.x, this.isAI ? -relBall.z : relBall.z);
      this.charMesh.neck.rotation.y = THREE.MathUtils.clamp(lookYaw * 0.4, -0.6, 0.6);
    }
  }

  animateSwing(dt) {
    const progress = Math.min(1.0, this.stateTimer / 0.35);

    if (this.swingSide === 'forehand') {
      if (progress < 0.3) {
        // Backswing
        this.charMesh.spine.rotation.y = this.isAI ? -0.5 : 0.5;
        this.charMesh.rightShoulder.rotation.set(0.2, 0.8, 0.3);
        this.charMesh.racketGroup.rotation.set(Math.PI * 0.7, 0, -0.4);
      } else {
        // Forward swing & high topspin follow-through
        const swingT = (progress - 0.3) / 0.7;
        this.charMesh.spine.rotation.y = (this.isAI ? -0.5 : 0.5) * (1 - swingT * 2);
        this.charMesh.rightShoulder.rotation.set(0.9 + swingT * 0.5, -0.6 * swingT, -0.8 * swingT);
        this.charMesh.rightElbow.rotation.set(-1.4 - swingT * 0.6, 0, 0.8 * swingT);
        this.charMesh.racketGroup.rotation.set(Math.PI * 0.3 - swingT * 1.5, 0, 0.5);
      }
    } else if (this.swingSide === 'backhand') {
      if (progress < 0.3) {
        // Backswing coil
        this.charMesh.spine.rotation.y = this.isAI ? 0.6 : -0.6;
        this.charMesh.rightShoulder.rotation.set(0.3, -0.8, -0.4);
      } else {
        // Forward release
        const swingT = (progress - 0.3) / 0.7;
        this.charMesh.spine.rotation.y = (this.isAI ? 0.6 : -0.6) * (1 - swingT * 2);
        this.charMesh.rightShoulder.rotation.set(0.8 + swingT * 0.6, 0.7 * swingT, 0.6 * swingT);
      }
    }

    if (progress >= 1.0) {
      this.state = 'idle';
      this.hasHitThisSwing = false;
    }
  }

  animateServe(dt) {
    const progress = Math.min(1.0, this.stateTimer / 0.7);

    if (progress < 0.4) {
      // Trophy stance & ball toss
      this.charMesh.leftShoulder.rotation.set(2.4, 0.1, 0.2); // Toss arm high
      this.charMesh.rightShoulder.rotation.set(1.5, -0.6, 0.4); // Racket scratched behind back
      this.charMesh.rightElbow.rotation.set(-2.0, 0, 0);
      this.charMesh.spine.rotation.x = -0.2; // Arch back
    } else {
      // Powerful overhead extension
      const strikeT = (progress - 0.4) / 0.6;
      this.charMesh.leftShoulder.rotation.set(0.2, 0, 0);
      this.charMesh.rightShoulder.rotation.set(2.8 - strikeT * 2.2, 0.2, -0.3);
      this.charMesh.rightElbow.rotation.set(-0.2 - strikeT * 0.8, 0, 0);
      this.charMesh.spine.rotation.x = 0.25 * strikeT;
    }

    if (progress >= 1.0) {
      this.state = 'idle';
      this.hasHitThisSwing = false;
    }
  }

  /**
   * Triggers stroke swing towards target coordinate.
   */
  startSwing(shotType, targetX, targetZ, power = 0.8) {
    this.shotType = shotType;
    this.aimTarget.set(targetX, targetZ);
    this.power = THREE.MathUtils.clamp(power, 0.4, 1.2);
    this.state = 'swinging';
    this.stateTimer = 0;
    this.hasHitThisSwing = false;

    // Determine Forehand vs Backhand based on ball side
    this.swingSide = this.isAI ? (this.aimTarget.x > this.position.x ? 'backhand' : 'forehand') : (this.aimTarget.x > this.position.x ? 'forehand' : 'backhand');
  }

  /**
   * Executes physical strike impulse on ball when in sweet-spot range.
   */
  tryHitBall(ball, onHitCallback) {
    if (this.hasHitThisSwing) return false;

    const dx = ball.position.x - this.position.x;
    const dy = ball.position.y - (this.position.y + 0.9);
    const dz = ball.position.z - this.position.z;
    const strikeDistance = Math.hypot(dx, dz);

    // Realistic racket reach radius (approx 1.75 meters)
    if (strikeDistance <= 1.85 && ball.position.y >= 0.25 && ball.position.y <= 3.2) {
      // Check timing quality based on swing progression
      const swingProgress = this.stateTimer / 0.35;
      let timingQuality = 'GOOD';
      let timingPowerMultiplier = 1.0;

      if (swingProgress >= 0.35 && swingProgress <= 0.65) {
        timingQuality = 'PERFECT';
        timingPowerMultiplier = 1.15;
      } else if (swingProgress < 0.35) {
        timingQuality = 'EARLY';
        timingPowerMultiplier = 0.88;
      } else {
        timingQuality = 'LATE';
        timingPowerMultiplier = 0.85;
      }

      this.executeHitPhysics(ball, timingPowerMultiplier, timingQuality);
      this.hasHitThisSwing = true;

      if (onHitCallback) {
        onHitCallback({
          player: this,
          timing: timingQuality,
          speedKmh: ball.speedKmh,
          shotType: this.shotType
        });
      }
      return true;
    }
    return false;
  }

  executeHitPhysics(ball, multiplier, timingQuality) {
    const dirZ = this.isAI ? -1 : 1; // AI hits down (-Z), Player hits up (+Z)
    const targetZ = this.aimTarget.y;
    const targetX = this.aimTarget.x;

    // Direction vector to target
    const toTarget = new THREE.Vector3(targetX - ball.position.x, 0, targetZ - ball.position.z);
    const distanceToTarget = Math.max(8.0, toTarget.length());
    toTarget.normalize();

    // Base shot velocity parameters tailored to shot type
    let baseSpeedMs = 28.0 * this.power * multiplier; // ~100 km/h baseline
    let launchAngleDeg = 8.5; // Launch elevation angle above horizon
    let spinTopspin = 0;
    let spinSlice = 0;
    let spinSide = (Math.random() - 0.5) * 8.0;

    switch (this.shotType) {
      case 'topspin':
        baseSpeedMs = (27.0 + this.power * 8.0) * multiplier; // 100-130 km/h
        launchAngleDeg = 11.5; // Higher clearance over net
        spinTopspin = (dirZ > 0 ? 1 : -1) * (110.0 + this.power * 50.0); // 1000 - 1500 RPM
        break;

      case 'slice':
        baseSpeedMs = (24.0 + this.power * 4.0) * multiplier; // 85-105 km/h
        launchAngleDeg = 6.0; // Low skim over net
        spinSlice = (dirZ > 0 ? -1 : 1) * (85.0 + this.power * 35.0); // Heavy backspin
        break;

      case 'flat':
        baseSpeedMs = (32.0 + this.power * 10.0) * multiplier; // 120-150 km/h rocket
        launchAngleDeg = 7.0;
        spinTopspin = (dirZ > 0 ? 1 : -1) * 20.0;
        break;

      case 'lob':
        baseSpeedMs = (22.0 + this.power * 4.0) * multiplier;
        launchAngleDeg = 38.0; // High defensive/offensive arc
        spinTopspin = (dirZ > 0 ? 1 : -1) * 40.0;
        break;

      case 'dropshot':
        baseSpeedMs = 14.5 * multiplier; // Gentle touch
        launchAngleDeg = 16.0;
        spinSlice = (dirZ > 0 ? -1 : 1) * 95.0; // Heavy backspin to die on bounce
        break;

      case 'serve':
        baseSpeedMs = (36.0 + this.power * 14.0) * multiplier; // 130-180 km/h serve
        launchAngleDeg = -2.5; // Downward trajectory from high toss point
        spinTopspin = (dirZ > 0 ? 1 : -1) * 45.0;
        break;
    }

    const rad = THREE.MathUtils.degToRad(launchAngleDeg);
    const horizSpeed = baseSpeedMs * Math.cos(rad);
    const vertSpeed = baseSpeedMs * Math.sin(rad);

    // Apply impulse to ball
    ball.velocity.x = toTarget.x * horizSpeed + (Math.random() - 0.5) * (timingQuality === 'PERFECT' ? 0.3 : 1.2);
    ball.velocity.y = vertSpeed;
    ball.velocity.z = toTarget.z * horizSpeed;

    // Apply Magnus spin
    ball.spin.x = spinTopspin || spinSlice;
    ball.spin.y = spinSide;
    ball.spin.z = (toTarget.x * -10.0);

    ball.lastHitter = this.isAI ? 'ai' : 'player';
    ball.bounceCount = 0;
    ball.shotType = this.shotType;
    ball.inPlay = true;
  }
}
