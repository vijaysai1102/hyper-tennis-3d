/**
 * Grand Slam 3D - Ultra-Realistic Tennis Simulation Game Engine
 * Features:
 * - Interactive AI Serve Ready State ("Press Any Key or Click to Ready")
 * - Ultra-vibrant high-contrast 3D architectural city skylines (New York, Los Angeles, Seattle, Dallas)
 * - Gradient sky domes and Arthur Ashe / Dallas arena grandstands with spectator crowds
 * - Right-handed character skeletal rig with authentic two-handed ready stance
 * - Inverted movement mapping with directional body turning
 * - Aerodynamic Magnus effect trajectory integration (RK4)
 * - Pro AI opponent, audio synthesis, Hawk-Eye electronic review, and broadcast HUD
 */

(function() {
  'use strict';

  // ==========================================
  // 1. COURT SURFACES & VENUE DEFINITIONS
  // ==========================================
  const CourtSurfaces = {
    NEW_YORK: {
      id: 'NEW_YORK',
      name: 'New York City',
      venue: 'Arthur Ashe Stadium / Flushing Meadows',
      landmark: 'Manhattan Skyline & Empire State',
      surfaceType: 'Hard Court (DecoTurf)',
      restitution: 0.76,
      friction: 0.52,
      spinTransfer: 0.45,
      ballDeceleration: 0.98,
      courtColor: 0x1d4ed8,    // US Open DecoTurf Blue
      outerCourtColor: 0x15803d,// Classic Green Surrounds
      lineColor: 0xffffff,
      skyGradient: ['#030712', '#1e3a8a', '#3b82f6', '#fbbf24'],
      sunLightColor: 0xffedd5,
      sunIntensity: 1.55,
      ambientColor: 0x64748b,
      ambientIntensity: 0.95,
      description: 'Championship DecoTurf hard court framed by Arthur Ashe stadium grandstands and the towering Manhattan skyline (Empire State & Chrysler Buildings).'
    },
    LOS_ANGELES: {
      id: 'LOS_ANGELES',
      name: 'Los Angeles',
      venue: 'Beverly Hills Sunset Tennis Club',
      landmark: 'Hollywood Hills & DTLA Skyline',
      surfaceType: 'Red Clay Court',
      restitution: 0.82,
      friction: 0.68,
      spinTransfer: 0.70,
      ballDeceleration: 0.92,
      courtColor: 0xc2410c,    // Terracotta Clay Red
      outerCourtColor: 0x9a3412,// Deep Brick Red
      lineColor: 0xf8fafc,
      skyGradient: ['#1e1b4b', '#831843', '#ea580c', '#fde047'],
      sunLightColor: 0xffedd5,
      sunIntensity: 1.70,
      ambientColor: 0x9a3412,
      ambientIntensity: 1.00,
      description: 'Slow, high-kick red clay court set against the golden-hour Hollywood Hills, Hollywood sign, and swaying Beverly Hills palm trees.'
    },
    SEATTLE: {
      id: 'SEATTLE',
      name: 'Seattle',
      venue: 'Emerald Sound Tennis Stadium',
      landmark: 'Space Needle & Mount Rainier',
      surfaceType: 'Lush Grass Court',
      restitution: 0.64,
      friction: 0.38,
      spinTransfer: 0.35,
      ballDeceleration: 0.99,
      courtColor: 0x15803d,    // Emerald Grass
      outerCourtColor: 0x166534,// Deep Forest Green
      lineColor: 0xffffff,
      skyGradient: ['#0284c7', '#38bdf8', '#7dd3fc', '#e0f2fe'],
      sunLightColor: 0xffffff,
      sunIntensity: 1.65,
      ambientColor: 0x94a3b8,
      ambientIntensity: 1.35,
      description: 'Fast, slick grass surface with the iconic 3D Space Needle, snow-capped Mount Rainier, and Pacific Northwest evergreen pines in background.'
    },
    DALLAS: {
      id: 'DALLAS',
      name: 'Dallas',
      venue: 'Lone Star Modern Arena',
      landmark: 'Reunion Tower & Downtown High-Rises',
      surfaceType: 'Championship Acrylic',
      restitution: 0.74,
      friction: 0.49,
      spinTransfer: 0.48,
      ballDeceleration: 0.97,
      courtColor: 0x0284c7,    // Sky Cyan
      outerCourtColor: 0x0f172a,// Slate Navy
      lineColor: 0xffffff,
      skyGradient: ['#09090b', '#1e1b4b', '#0369a1', '#38bdf8'],
      sunLightColor: 0xffffff,
      sunIntensity: 1.55,
      ambientColor: 0x475569,
      ambientIntensity: 0.90,
      description: 'Modern acrylic arena under bright floodlights featuring the glowing Reunion Tower sphere and neon-outlined Bank of America Plaza.'
    }
  };

  // ==========================================
  // 2. AERODYNAMICS & PHYSICS INTEGRATOR (RK4)
  // ==========================================
  class Aerodynamics {
    constructor() {
      this.MASS = 0.0577;             // kg
      this.RADIUS = 0.0335;           // meters
      this.AREA = Math.PI * this.RADIUS * this.RADIUS;
      this.AIR_DENSITY = 1.225;       // kg/m^3
      this.GRAVITY = 9.81;            // m/s^2
      this.SPIN_DECAY = 0.12;
      this.DRAG_COEFF_BASE = 0.55;
      this.LIFT_COEFF_MAX = 0.38;
    }

    computeAcceleration(vx, vy, vz, wx, wy, wz) {
      const vMag = Math.hypot(vx, vy, vz);
      if (vMag < 0.001) return { ax: 0, ay: -this.GRAVITY, az: 0 };

      const spinMag = Math.hypot(wx, wy, wz);
      const spinParam = spinMag > 0.001 ? (this.RADIUS * spinMag) / vMag : 0;

      // 1. Aerodynamic Drag
      const cd = this.DRAG_COEFF_BASE + 0.15 * Math.min(1.0, spinParam);
      const dragMag = 0.5 * this.AIR_DENSITY * cd * this.AREA * (vMag * vMag);
      const fDragX = -dragMag * (vx / vMag);
      const fDragY = -dragMag * (vy / vMag);
      const fDragZ = -dragMag * (vz / vMag);

      // 2. Magnus Effect (Lift / Downward Dip)
      let fMagX = 0, fMagY = 0, fMagZ = 0;
      if (spinMag > 0.01) {
        const crossX = wy * vz - wz * vy;
        const crossY = wz * vx - wx * vz;
        const crossZ = wx * vy - wy * vx;
        const crossMag = Math.hypot(crossX, crossY, crossZ);

        if (crossMag > 0.001) {
          const cl = Math.min(this.LIFT_COEFF_MAX, 0.42 * spinParam);
          const magnusMag = 0.5 * this.AIR_DENSITY * cl * this.AREA * (vMag * vMag);
          fMagX = magnusMag * (crossX / crossMag);
          fMagY = magnusMag * (crossY / crossMag);
          fMagZ = magnusMag * (crossZ / crossMag);
        }
      }

      // 3. Gravity Force
      const fGravY = -this.MASS * this.GRAVITY;

      return {
        ax: (fDragX + fMagX) / this.MASS,
        ay: (fDragY + fMagY + fGravY) / this.MASS,
        az: (fDragZ + fMagZ) / this.MASS
      };
    }

    integrate(ball, dt) {
      const maxDt = 0.0166;
      let remaining = dt;
      while (remaining > 0) {
        const step = Math.min(remaining, maxDt);
        this.rk4Step(ball, step);
        remaining -= step;
      }
      const decay = Math.exp(-this.SPIN_DECAY * dt);
      ball.spin.x *= decay;
      ball.spin.y *= decay;
      ball.spin.z *= decay;
    }

    rk4Step(ball, dt) {
      const p = ball.position;
      const v = ball.velocity;
      const s = ball.spin;

      const a1 = this.computeAcceleration(v.x, v.y, v.z, s.x, s.y, s.z);

      const v2x = v.x + 0.5 * dt * a1.ax;
      const v2y = v.y + 0.5 * dt * a1.ay;
      const v2z = v.z + 0.5 * dt * a1.az;
      const a2 = this.computeAcceleration(v2x, v2y, v2z, s.x, s.y, s.z);

      const v3x = v.x + 0.5 * dt * a2.ax;
      const v3y = v.y + 0.5 * dt * a2.ay;
      const v3z = v.z + 0.5 * dt * a2.az;
      const a3 = this.computeAcceleration(v3x, v3y, v3z, s.x, s.y, s.z);

      const v4x = v.x + dt * a3.ax;
      const v4y = v.y + dt * a3.ay;
      const v4z = v.z + dt * a3.az;
      const a4 = this.computeAcceleration(v4x, v4y, v4z, s.x, s.y, s.z);

      p.x += (dt / 6) * (v.x + 2 * (v2x + v3x) + v4x);
      p.y += (dt / 6) * (v.y + 2 * (v2y + v3y) + v4y);
      p.z += (dt / 6) * (v.z + 2 * (v2z + v3z) + v4z);

      v.x += (dt / 6) * (a1.ax + 2 * (a2.ax + a3.ax) + a4.ax);
      v.y += (dt / 6) * (a1.ay + 2 * (a2.ay + a3.ay) + a4.ay);
      v.z += (dt / 6) * (a1.az + 2 * (a2.az + a3.az) + a4.az);
    }

    resolveCourtBounce(ball, surface) {
      if (ball.position.y <= this.RADIUS && ball.velocity.y < 0) {
        ball.position.y = this.RADIUS;
        ball.velocity.y = -ball.velocity.y * surface.restitution;

        const spinKickZ = ball.spin.x * this.RADIUS * surface.spinTransfer;
        const spinKickX = -ball.spin.z * this.RADIUS * surface.spinTransfer;

        ball.velocity.z = ball.velocity.z * surface.ballDeceleration + (ball.velocity.z > 0 ? spinKickZ : -spinKickZ);
        ball.velocity.x = ball.velocity.x * (1.0 - surface.friction * 0.4) + spinKickX;

        ball.spin.x *= 0.45;
        ball.spin.y *= 0.60;
        ball.spin.z *= 0.45;

        ball.bounceCount++;
        return true;
      }
      return false;
    }
  }

  // ==========================================
  // 3. 3D BALL & MOTION TRAIL
  // ==========================================
  class Ball {
    constructor(scene) {
      this.scene = scene;
      this.aero = new Aerodynamics();

      this.position = new THREE.Vector3(0, 1.2, 0);
      this.velocity = new THREE.Vector3(0, 0, 0);
      this.spin = new THREE.Vector3(0, 0, 0);

      this.radius = this.aero.RADIUS;
      this.inPlay = false;
      this.lastHitter = null;
      this.bounceCount = 0;
      this.lastBouncePos = new THREE.Vector3();
      this.shotType = 'flat';
      this.speedKmh = 0;
      this.speedMph = 0;

      this.createMesh();
      this.createShadow();
      this.createTrail();
    }

    createMesh() {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ccff00';
      ctx.fillRect(0, 0, 256, 128);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(64, 64, 50, 35, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(192, 64, 50, 35, 0, 0, Math.PI * 2);
      ctx.stroke();

      const texture = new THREE.CanvasTexture(canvas);
      const geo = new THREE.SphereGeometry(this.radius, 24, 16);
      const mat = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.8,
        metalness: 0.05
      });

      this.mesh = new THREE.Mesh(geo, mat);
      this.mesh.castShadow = true;
      this.scene.add(this.mesh);
    }

    createShadow() {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, 'rgba(0,0,0,0.6)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);

      const tex = new THREE.CanvasTexture(canvas);
      const geo = new THREE.PlaneGeometry(this.radius * 2.8, this.radius * 2.8);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });

      this.shadowMesh = new THREE.Mesh(geo, mat);
      this.shadowMesh.rotation.x = -Math.PI / 2;
      this.shadowMesh.position.y = 0.005;
      this.scene.add(this.shadowMesh);
    }

    createTrail() {
      this.maxTrailPoints = 16;
      this.trailPoints = [];
      for (let i = 0; i < this.maxTrailPoints; i++) {
        this.trailPoints.push(new THREE.Vector3(0, 1, 0));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(this.trailPoints);
      this.trailMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.65 });
      this.trailLine = new THREE.Line(geo, this.trailMat);
      this.trailLine.frustumCulled = false;
      this.scene.add(this.trailLine);
    }

    update(dt, surface) {
      if (!this.inPlay) {
        this.mesh.position.copy(this.position);
        return;
      }

      this.aero.integrate(this, dt);

      const speedMs = this.velocity.length();
      this.speedKmh = speedMs * 3.6;
      this.speedMph = speedMs * 2.23694;

      const bounced = this.aero.resolveCourtBounce(this, surface);
      if (bounced) {
        this.lastBouncePos.copy(this.position);
      }

      this.mesh.position.copy(this.position);

      this.shadowMesh.position.x = this.position.x;
      this.shadowMesh.position.z = this.position.z;
      const hFactor = Math.max(0.1, 1.0 - this.position.y * 0.15);
      this.shadowMesh.scale.set(hFactor, hFactor, 1);
      this.shadowMesh.material.opacity = Math.max(0.08, 0.65 * hFactor);

      this.trailPoints.unshift(this.position.clone());
      if (this.trailPoints.length > this.maxTrailPoints) this.trailPoints.pop();
      this.trailLine.geometry.setFromPoints(this.trailPoints);
    }

    reset(x = 0, y = 1.0, z = -12.0) {
      this.position.set(x, y, z);
      this.velocity.set(0, 0, 0);
      this.spin.set(0, 0, 0);
      this.inPlay = false;
      this.bounceCount = 0;
      this.lastHitter = null;
      for (let i = 0; i < this.maxTrailPoints; i++) this.trailPoints[i].copy(this.position);
      this.mesh.position.copy(this.position);
      this.shadowMesh.position.set(x, 0.005, z);
    }

    predictTrajectory(maxTime = 2.0, timeStep = 0.02, surface) {
      const trajectory = [];
      const dummy = {
        position: this.position.clone(),
        velocity: this.velocity.clone(),
        spin: this.spin.clone(),
        bounceCount: this.bounceCount
      };

      let t = 0;
      while (t < maxTime) {
        this.aero.integrate(dummy, timeStep);
        const bounced = this.aero.resolveCourtBounce(dummy, surface);
        trajectory.push({
          time: t,
          position: dummy.position.clone(),
          velocity: dummy.velocity.clone(),
          bounced: bounced,
          bounceCount: dummy.bounceCount
        });
        if (dummy.bounceCount >= 2) break;
        t += timeStep;
      }
      return trajectory;
    }
  }

  // ==========================================
  // 4. NET PHYSICS
  // ==========================================
  class NetPhysics {
    constructor() {
      this.CENTER_HEIGHT = 0.914;
      this.POST_HEIGHT = 1.070;
      this.POST_X = 6.40;
    }

    getNetHeight(x) {
      const clampedX = Math.min(Math.abs(x), this.POST_X);
      const ratio = (clampedX / this.POST_X) ** 2;
      return this.CENTER_HEIGHT + (this.POST_HEIGHT - this.CENTER_HEIGHT) * ratio;
    }

    checkNetCollision(ball) {
      if (!ball.inPlay) return { hit: false };

      const prevZ = ball.position.z - ball.velocity.z * 0.016;
      const currZ = ball.position.z;
      const crossed = (prevZ < 0 && currZ >= 0) || (prevZ > 0 && currZ <= 0) || Math.abs(currZ) < 0.15;

      if (crossed && Math.abs(ball.position.x) <= this.POST_X + 0.2) {
        const netH = this.getNetHeight(ball.position.x);
        const ballBot = ball.position.y - ball.radius;
        const ballTop = ball.position.y + ball.radius;

        if (ballBot > netH) return { hit: false };

        // Net tape cord (deflects and continues over the net)
        if (ballTop >= netH - 0.04 && ballBot <= netH + 0.04) {
          ball.velocity.z *= 0.55;
          ball.velocity.y = Math.max(1.4, Math.abs(ball.velocity.y) * 0.7 + 1.0);
          ball.velocity.x *= 0.8;
          return { hit: true, type: 'tape', let: true };
        }

        // Net mesh (ball hits net and stops dead)
        if (ballTop < netH - 0.04) {
          ball.inPlay = false;
          ball.position.z = Math.sign(prevZ || 1) * 0.18;
          ball.velocity.set(0, -2.0, 0);
          return { hit: true, type: 'mesh', let: false };
        }
      }
      return { hit: false };
    }
  }

  // ==========================================
  // 5. 3D CHARACTER RIG & RIGHT-HAND RACQUET
  // ==========================================
  class CharacterMesh {
    constructor(isAI = false, options = {}) {
      this.isAI = isAI;
      this.primaryColor = options.primaryColor || (isAI ? 0xdc2626 : 0x0284c7);
      this.secondaryColor = options.secondaryColor || (isAI ? 0x1e293b : 0xf8fafc);
      this.skinColor = options.skinColor || (isAI ? 0xd4a373 : 0xf1c27d);

      this.group = new THREE.Group();
      this.buildSkeleton();
    }

    createRacketStringTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 320;
      const ctx = canvas.getContext('2d');

      ctx.clearRect(0, 0, 256, 320);

      // Oval string bed boundary
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(128, 160, 108, 145, 0, 0, Math.PI * 2);
      ctx.clip();

      // Translucent string sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();

      // Main strings (vertical)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.0;
      for (let x = 32; x <= 224; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, 10);
        ctx.lineTo(x, 310);
        ctx.stroke();
      }

      // Cross strings (horizontal)
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.8;
      for (let y = 30; y <= 290; y += 14) {
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(246, y);
        ctx.stroke();
      }

      // Red Stencil Logo in center sweet-spot ('W')
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(85, 120);
      ctx.lineTo(105, 200);
      ctx.lineTo(128, 145);
      ctx.lineTo(151, 200);
      ctx.lineTo(171, 120);
      ctx.stroke();

      ctx.restore();

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    }

    buildSkeleton() {
      const skinMat = new THREE.MeshStandardMaterial({ color: this.skinColor, roughness: 0.6 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: this.primaryColor, roughness: 0.7 });
      const shortsMat = new THREE.MeshStandardMaterial({ color: this.secondaryColor, roughness: 0.8 });
      const racketMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
      const racketHeadMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.6, roughness: 0.2 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });

      this.root = new THREE.Group();
      this.group.add(this.root);

      this.hips = new THREE.Group();
      this.hips.position.y = 0.95;
      this.root.add(this.hips);

      const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.22, 10), shortsMat);
      pelvis.castShadow = true;
      this.hips.add(pelvis);

      this.spine = new THREE.Group();
      this.spine.position.y = 0.12;
      this.hips.add(this.spine);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.18, 0.42, 10), shirtMat);
      torso.position.y = 0.21;
      torso.castShadow = true;
      this.spine.add(torso);

      this.chest = new THREE.Group();
      this.chest.position.y = 0.42;
      this.spine.add(this.chest);

      this.neck = new THREE.Group();
      this.neck.position.y = 0.05;
      this.chest.add(this.neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), skinMat);
      head.position.y = 0.16;
      head.castShadow = true;
      this.neck.add(head);

      // --- LEFT ARM (Main Racquet Arm) ---
      this.leftShoulder = new THREE.Group();
      this.leftShoulder.position.set(-0.26, 0, 0);
      this.chest.add(this.leftShoulder);

      const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.28, 8), skinMat);
      lArm.position.y = -0.14;
      this.leftShoulder.add(lArm);

      this.leftElbow = new THREE.Group();
      this.leftElbow.position.y = -0.28;
      this.leftShoulder.add(this.leftElbow);

      const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.26, 8), skinMat);
      lForearm.position.y = -0.13;
      this.leftElbow.add(lForearm);

      this.leftHand = new THREE.Group();
      this.leftHand.position.y = -0.26;
      this.leftElbow.add(this.leftHand);

      const lHandMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
      this.leftHand.add(lHandMesh);

      // High-resolution Pro Racquet with Net Strings mounted to Left Hand
      this.racketGroup = new THREE.Group();
      this.racketGroup.position.set(0, 0, 0.06);
      this.leftHand.add(this.racketGroup);

      // Grip handle with black wrap
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.26, 8), racketMat);
      handle.position.y = 0.13;
      this.racketGroup.add(handle);

      // Racquet Throat (V-shaft)
      const throatL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.11, 6), racketHeadMat);
      throatL.position.set(-0.035, 0.30, 0);
      throatL.rotation.z = 0.32;
      this.racketGroup.add(throatL);

      const throatR = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.11, 6), racketHeadMat);
      throatR.position.set(0.035, 0.30, 0);
      throatR.rotation.z = -0.32;
      this.racketGroup.add(throatR);

      // Red Graphite Head Hoop
      const headFrame = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 10, 24), racketHeadMat);
      headFrame.position.y = 0.44;
      headFrame.scale.set(0.85, 1.22, 1);
      this.racketGroup.add(headFrame);

      // Authentic Racquet Net Strings with Criss-Cross Pattern
      const stringTex = this.createRacketStringTexture();
      const stringMat = new THREE.MeshBasicMaterial({
        map: stringTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const strings = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.42), stringMat);
      strings.position.y = 0.44;
      this.racketGroup.add(strings);

      // --- RIGHT ARM (Support Hand for Ready Stance) ---
      this.rightShoulder = new THREE.Group();
      this.rightShoulder.position.set(0.26, 0, 0);
      this.chest.add(this.rightShoulder);

      const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.28, 8), skinMat);
      rArm.position.y = -0.14;
      this.rightShoulder.add(rArm);

      this.rightElbow = new THREE.Group();
      this.rightElbow.position.y = -0.28;
      this.rightShoulder.add(this.rightElbow);

      const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.26, 8), skinMat);
      rForearm.position.y = -0.13;
      this.rightElbow.add(rForearm);

      this.rightHand = new THREE.Group();
      this.rightHand.position.y = -0.26;
      this.rightElbow.add(this.rightHand);

      const rHandMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
      this.rightHand.add(rHandMesh);

      // --- LEGS & SHOES ---
      this.rightHipJoint = new THREE.Group();
      this.rightHipJoint.position.set(0.12, -0.1, 0);
      this.hips.add(this.rightHipJoint);

      const rThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.42, 8), shortsMat);
      rThigh.position.y = -0.21;
      this.rightHipJoint.add(rThigh);

      this.rightKnee = new THREE.Group();
      this.rightKnee.position.y = -0.42;
      this.rightHipJoint.add(this.rightKnee);

      const rShin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.42, 8), skinMat);
      rShin.position.y = -0.21;
      this.rightKnee.add(rShin);

      const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.24), shoeMat);
      rShoe.position.set(0, -0.44, 0.04);
      this.rightKnee.add(rShoe);

      this.leftHipJoint = new THREE.Group();
      this.leftHipJoint.position.set(-0.12, -0.1, 0);
      this.hips.add(this.leftHipJoint);

      const lThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.42, 8), shortsMat);
      lThigh.position.y = -0.21;
      this.leftHipJoint.add(lThigh);

      this.leftKnee = new THREE.Group();
      this.leftKnee.position.y = -0.42;
      this.leftHipJoint.add(this.leftKnee);

      const lShin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.42, 8), skinMat);
      lShin.position.y = -0.21;
      this.leftKnee.add(lShin);

      const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.24), shoeMat);
      lShoe.position.set(0, -0.44, 0.04);
      this.leftKnee.add(lShoe);
    }

    resetPose() {
      this.hips.position.y = 0.95;
      this.spine.rotation.set(0.12, 0, 0);
      this.chest.rotation.set(0, 0, 0);
      this.neck.rotation.set(-0.1, 0, 0);

      // Realistic Ready Stance holding Racquet Grip with main arm
      this.leftShoulder.rotation.set(0.45, -0.2, 0.3);
      this.leftElbow.rotation.set(-1.25, 0, -0.35);
      this.racketGroup.rotation.set(0.6, 0.2, 0.2);

      // Support Hand supports throat of racquet
      this.rightShoulder.rotation.set(0.4, -0.5, -0.25);
      this.rightElbow.rotation.set(-1.15, 0, 0.25);

      this.rightHipJoint.rotation.set(-0.2, 0, 0.12);
      this.rightKnee.rotation.set(0.35, 0, 0);
      this.leftHipJoint.rotation.set(-0.2, 0, -0.12);
      this.leftKnee.rotation.set(0.35, 0, 0);
    }
  }

  // ==========================================
  // 6. PLAYER CONTROLLER
  // ==========================================
  class Player {
    constructor(scene, isAI = false, options = {}) {
      this.scene = scene;
      this.isAI = isAI;
      this.name = options.name || (isAI ? 'PRO COMPUTER' : 'PLAYER');

      this.position = new THREE.Vector3(0, 0, isAI ? 12.0 : -12.0);
      this.velocity = new THREE.Vector3(0, 0, 0);
      this.speed = 10.2;

      this.state = 'idle';
      this.stateTimer = 0;
      this.shotType = 'topspin';
      this.aimTarget = new THREE.Vector2(0, isAI ? -9.0 : 9.0);
      this.power = 0.8;
      this.isCharging = false;
      this.chargeStartTime = 0;
      this.hasHitThisSwing = false;
      this.swingSide = 'forehand';

      this.charMesh = new CharacterMesh(isAI, options);
      this.mesh = this.charMesh.group;
      this.mesh.position.copy(this.position);
      this.mesh.rotation.y = isAI ? Math.PI : 0;
      this.scene.add(this.mesh);

      this.runCycle = 0;
    }

    update(dt, ball) {
      this.stateTimer += dt;

      // Direct, responsive court position update
      this.position.x += this.velocity.x * dt;
      this.position.z += this.velocity.z * dt;

      // Restrict within singles court boundaries
      this.position.x = THREE.MathUtils.clamp(this.position.x, -7.0, 7.0);
      if (this.isAI) {
        this.position.z = THREE.MathUtils.clamp(this.position.z, 2.5, 16.0);
      } else {
        this.position.z = THREE.MathUtils.clamp(this.position.z, -16.0, -2.5);
      }

      this.mesh.position.copy(this.position);
      this.animateProcedural(dt, ball);
    }

    animateProcedural(dt, ball) {
      const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);

      if (this.state === 'swinging' || this.state === 'backswing' || this.state === 'follow_through') {
        this.animateSwing(dt);
      } else if (this.state === 'serve_toss' || this.state === 'serve_hit') {
        this.animateServe(dt);
      } else if (hSpeed > 0.3) {
        this.state = 'run';
        this.runCycle += dt * hSpeed * 3.6;

        // Turn body smoothly towards movement direction
        if (!this.isAI) {
          const moveAngle = Math.atan2(this.velocity.x, Math.max(0.1, this.velocity.z + 1.0));
          this.mesh.rotation.y = THREE.MathUtils.lerp(this.mesh.rotation.y, moveAngle * 0.45, dt * 10.0);
        }

        const leg = Math.sin(this.runCycle) * 0.75;
        this.charMesh.rightHipJoint.rotation.x = -0.1 + leg;
        this.charMesh.rightKnee.rotation.x = Math.max(0.1, -leg * 0.8);
        this.charMesh.leftHipJoint.rotation.x = -0.1 - leg;
        this.charMesh.leftKnee.rotation.x = Math.max(0.1, leg * 0.8);

        this.charMesh.leftShoulder.rotation.x = 0.4 + leg * 0.6;
        this.charMesh.rightShoulder.rotation.x = 0.4 - leg * 0.6;
        this.charMesh.hips.position.y = 0.95 + Math.abs(Math.sin(this.runCycle * 2)) * 0.05;
      } else {
        this.state = 'idle';
        this.charMesh.resetPose();
        if (!this.isAI) {
          this.mesh.rotation.y = THREE.MathUtils.lerp(this.mesh.rotation.y, 0, dt * 10.0);
        }
        this.charMesh.hips.position.y = 0.95 + Math.sin(this.stateTimer * 4.0) * 0.02;
      }

      if (ball && ball.inPlay) {
        const rel = ball.position.clone().sub(this.position);
        const yaw = Math.atan2(rel.x, this.isAI ? -rel.z : rel.z);
        this.charMesh.neck.rotation.y = THREE.MathUtils.clamp(yaw * 0.4, -0.6, 0.6);
      }
    }

    animateSwing(dt) {
      const p = Math.min(1.0, this.stateTimer / 0.35);

      if (this.swingSide === 'forehand') {
        if (p < 0.3) {
          const t = p / 0.3;
          this.charMesh.spine.rotation.y = 0.65 * t;
          this.charMesh.leftShoulder.rotation.set(0.3, -0.9 * t, 0.6 * t);
          this.charMesh.leftElbow.rotation.set(-1.1, 0, -0.4);
          this.charMesh.racketGroup.rotation.set(0.8, 0.4, 0.6);
          this.charMesh.rightShoulder.rotation.set(0.6 * t, 0.5 * t, 0);
        } else {
          const t = (p - 0.3) / 0.7;
          this.charMesh.spine.rotation.y = 0.65 - t * 1.35;
          this.charMesh.leftShoulder.rotation.set(0.3 + t * 1.1, -0.9 + t * 1.6, 0.6 - t * 1.2);
          this.charMesh.leftElbow.rotation.set(-1.1 - t * 0.5, 0, -0.4);
          this.charMesh.racketGroup.rotation.set(0.8 - t * 1.8, 0, -0.4);
        }
      } else {
        if (p < 0.3) {
          const t = p / 0.3;
          this.charMesh.spine.rotation.y = -0.75 * t;
          this.charMesh.leftShoulder.rotation.set(0.4, 0.8 * t, -0.5 * t);
          this.charMesh.rightShoulder.rotation.set(0.5, 0.4 * t, -0.3);
        } else {
          const t = (p - 0.3) / 0.7;
          this.charMesh.spine.rotation.y = -0.75 + t * 1.45;
          this.charMesh.leftShoulder.rotation.set(0.4 + t * 0.9, 0.8 - t * 1.6, -0.5 + t * 0.9);
          this.charMesh.racketGroup.rotation.set(0.4 + t * 1.2, 0, -0.2);
        }
      }

      if (p >= 1.0) {
        this.state = 'idle';
        this.hasHitThisSwing = false;
      }
    }

    animateServe(dt) {
      const p = Math.min(1.0, this.stateTimer / 0.7);

      if (p < 0.4) {
        const t = p / 0.4;
        this.charMesh.rightShoulder.rotation.set(2.6 * t, -0.1, -0.2);
        this.charMesh.leftShoulder.rotation.set(1.6 * t, -0.6 * t, 0.4 * t);
        this.charMesh.leftElbow.rotation.set(-1.8 * t, 0, 0);
        this.charMesh.spine.rotation.x = -0.25 * t;
      } else {
        const t = (p - 0.4) / 0.6;
        this.charMesh.rightShoulder.rotation.set(2.6 - t * 2.4, 0, 0);
        this.charMesh.leftShoulder.rotation.set(1.6 + t * 1.0, -0.6 + t * 0.9, 0.4 - t * 0.2);
        this.charMesh.leftElbow.rotation.set(-1.8 + t * 1.6, 0, 0);
        this.charMesh.spine.rotation.x = -0.25 + t * 0.5;
      }

      if (p >= 1.0) {
        this.state = 'idle';
        this.hasHitThisSwing = false;
      }
    }

    startSwing(shotType, targetX, targetZ, power = 0.8) {
      this.shotType = shotType;
      this.aimTarget.set(targetX, targetZ);
      this.power = THREE.MathUtils.clamp(power, 0.4, 1.2);
      this.state = 'swinging';
      this.stateTimer = 0;
      this.hasHitThisSwing = false;
      this.swingSide = this.aimTarget.x >= (this.isAI ? this.position.x : -this.position.x) ? 'forehand' : 'backhand';
    }

    tryHitBall(ball, onHitCallback) {
      if (this.hasHitThisSwing) return false;

      const dx = ball.position.x - this.position.x;
      const dz = ball.position.z - this.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 2.1 && ball.position.y >= 0.25 && ball.position.y <= 3.4) {
        const prog = this.stateTimer / 0.35;
        let timing = 'GOOD';
        let mult = 1.0;

        if (prog >= 0.30 && prog <= 0.70) {
          timing = 'PERFECT';
          mult = 1.15;
        } else if (prog < 0.30) {
          timing = 'EARLY';
          mult = 0.88;
        } else {
          timing = 'LATE';
          mult = 0.85;
        }

        this.executeHitPhysics(ball, mult, timing);
        this.hasHitThisSwing = true;

        if (onHitCallback) {
          onHitCallback({
            player: this,
            timing: timing,
            speedKmh: ball.speedKmh,
            shotType: this.shotType
          });
        }
        return true;
      }
      return false;
    }

    executeHitPhysics(ball, mult, timing) {
      const dirZ = this.isAI ? -1 : 1;
      const targetZ = this.aimTarget.y;
      const targetX = this.aimTarget.x;

      const toTarget = new THREE.Vector3(targetX - ball.position.x, 0, targetZ - ball.position.z).normalize();

      let baseSpeed = 28.0 * this.power * mult;
      let angleDeg = 8.5;
      let spinTop = 0;
      let spinSlice = 0;

      switch (this.shotType) {
        case 'topspin':
          baseSpeed = (27.0 + this.power * 8.0) * mult;
          angleDeg = 11.5;
          spinTop = (dirZ > 0 ? 1 : -1) * (110.0 + this.power * 50.0);
          break;
        case 'slice':
          baseSpeed = (24.0 + this.power * 4.0) * mult;
          angleDeg = 6.0;
          spinSlice = (dirZ > 0 ? -1 : 1) * (85.0 + this.power * 35.0);
          break;
        case 'flat':
          baseSpeed = (32.0 + this.power * 10.0) * mult;
          angleDeg = 7.0;
          spinTop = (dirZ > 0 ? 1 : -1) * 20.0;
          break;
        case 'lob':
          baseSpeed = (22.0 + this.power * 4.0) * mult;
          angleDeg = 38.0;
          spinTop = (dirZ > 0 ? 1 : -1) * 40.0;
          break;
        case 'dropshot':
          baseSpeed = 14.5 * mult;
          angleDeg = 16.0;
          spinSlice = (dirZ > 0 ? -1 : 1) * 95.0;
          break;
        case 'serve':
          baseSpeed = (36.0 + this.power * 14.0) * mult;
          angleDeg = -2.5;
          spinTop = (dirZ > 0 ? 1 : -1) * 45.0;
          break;
      }

      const rad = THREE.MathUtils.degToRad(angleDeg);
      const horiz = baseSpeed * Math.cos(rad);
      const vert = baseSpeed * Math.sin(rad);

      ball.velocity.x = toTarget.x * horiz + (Math.random() - 0.5) * (timing === 'PERFECT' ? 0.2 : 0.9);
      ball.velocity.y = vert;
      ball.velocity.z = toTarget.z * horiz;

      ball.spin.x = spinTop || spinSlice;
      ball.spin.y = (Math.random() - 0.5) * 8.0;
      ball.spin.z = toTarget.x * -10.0;

      ball.lastHitter = this.isAI ? 'ai' : 'player';
      ball.bounceCount = 0;
      ball.shotType = this.shotType;
      ball.inPlay = true;
    }
  }

  // ==========================================
  // 7. HIGH-IQ COMPUTER AI
  // ==========================================
  class TennisAI {
    constructor(aiPlayer, difficulty = 'GRAND_SLAM_LEGEND') {
      this.ai = aiPlayer;
      this.configureDifficulty(difficulty);
      this.predictedIntercept = new THREE.Vector3(0, 0, 12.0);
      this.hasTargetIntercept = false;
      this.reactionTimer = 0;
      this.tacticalMode = 'baseline_rally';
    }

    configureDifficulty(level) {
      this.difficulty = level;
      switch (level) {
        case 'CLUB_PRO':
          this.reactionDelay = 0.18;
          this.predictionError = 0.45;
          this.powerVariance = 0.15;
          this.shotQualityFactor = 0.88;
          break;
        case 'TOURNAMENT_SEED':
          this.reactionDelay = 0.10;
          this.predictionError = 0.20;
          this.powerVariance = 0.08;
          this.shotQualityFactor = 0.95;
          break;
        case 'GRAND_SLAM_LEGEND':
        default:
          this.reactionDelay = 0.04;
          this.predictionError = 0.05;
          this.powerVariance = 0.03;
          this.shotQualityFactor = 1.05;
          break;
      }
    }

    update(dt, ball, humanPlayer, surface, onHitCallback) {
      this.reactionTimer += dt;

      if (this.tacticalMode === 'serving') return;

      if (ball.inPlay && ball.velocity.z > 0.5) {
        if (this.reactionTimer >= this.reactionDelay) {
          this.calculateOptimalIntercept(ball, surface);
        }

        if (this.hasTargetIntercept) {
          const moveDir = new THREE.Vector3(this.predictedIntercept.x - this.ai.position.x, 0, this.predictedIntercept.z - this.ai.position.z);
          const dist = moveDir.length();
          if (dist > 0.1) {
            moveDir.normalize();
            this.ai.velocity.x = moveDir.x * this.ai.speed;
            this.ai.velocity.z = moveDir.z * this.ai.speed;
          } else {
            this.ai.velocity.x = 0;
            this.ai.velocity.z = 0;
          }

          const distToBall = Math.hypot(ball.position.x - this.ai.position.x, ball.position.z - this.ai.position.z);
          if (distToBall < 2.0 && ball.position.y > 0.3 && ball.position.y < 2.8 && ball.position.z > 8.0) {
            if (this.ai.state !== 'swinging' && !this.ai.hasHitThisSwing) {
              this.chooseStrategicShot(ball, humanPlayer);
              this.ai.startSwing(this.selectedShotType, this.selectedTarget.x, this.selectedTarget.z, this.selectedPower);
            }
          }
        }
      } else {
        this.hasTargetIntercept = false;
        const bisectX = humanPlayer ? -humanPlayer.position.x * 0.25 : 0;
        const targetX = THREE.MathUtils.clamp(bisectX, -2.5, 2.5);
        const targetZ = 12.0;

        const moveDir = new THREE.Vector3(targetX - this.ai.position.x, 0, targetZ - this.ai.position.z);
        if (moveDir.length() > 0.2) {
          moveDir.normalize();
          this.ai.velocity.x = moveDir.x * this.ai.speed * 0.65;
          this.ai.velocity.z = moveDir.z * this.ai.speed * 0.65;
        } else {
          this.ai.velocity.x = 0;
          this.ai.velocity.z = 0;
        }
      }

      if (this.ai.state === 'swinging') {
        this.ai.tryHitBall(ball, onHitCallback);
      }
    }

    calculateOptimalIntercept(ball, surface) {
      const traj = ball.predictTrajectory(2.2, 0.02, surface);
      let best = null;

      for (let i = 0; i < traj.length; i++) {
        const step = traj[i];
        if (step.bounceCount >= 1 && step.position.z > 7.0 && step.position.y >= 0.65 && step.position.y <= 1.4) {
          best = step.position.clone();
          break;
        }
      }

      if (!best && traj.length > 0) {
        for (let i = traj.length - 1; i >= 0; i--) {
          if (traj[i].position.z > 6.0) {
            best = traj[i].position.clone();
            break;
          }
        }
      }

      if (best) {
        const errX = (Math.random() - 0.5) * this.predictionError;
        const errZ = (Math.random() - 0.5) * this.predictionError * 0.5;
        this.predictedIntercept.set(
          THREE.MathUtils.clamp(best.x + errX, -6.0, 6.0),
          0,
          THREE.MathUtils.clamp(best.z + 0.5 + errZ, 8.5, 14.5)
        );
        this.hasTargetIntercept = true;
      }
    }

    chooseStrategicShot(ball, humanPlayer) {
      const pPos = humanPlayer.position;
      const rnd = Math.random();

      let targetX = 0;
      let targetZ = -10.5;
      let shotType = 'topspin';
      let power = 0.85 * this.shotQualityFactor;

      if (pPos.x > 1.2) {
        targetX = -3.2 + (Math.random() - 0.5) * 0.4;
        targetZ = -10.8;
        shotType = rnd > 0.35 ? 'topspin' : 'flat';
        power = 0.92 * this.shotQualityFactor;
      } else if (pPos.x < -1.2) {
        targetX = 3.2 + (Math.random() - 0.5) * 0.4;
        targetZ = -10.8;
        shotType = rnd > 0.35 ? 'topspin' : 'flat';
        power = 0.92 * this.shotQualityFactor;
      } else {
        targetX = (rnd > 0.5 ? 3.0 : -3.0) + (Math.random() - 0.5) * 0.5;
        targetZ = -10.5;
        shotType = rnd > 0.25 ? 'topspin' : 'slice';
      }

      if (pPos.z < -14.5 && rnd < 0.20 && this.difficulty === 'GRAND_SLAM_LEGEND') {
        shotType = 'dropshot';
        targetX = rnd > 0.5 ? 2.2 : -2.2;
        targetZ = -3.5;
        power = 0.6;
      } else if (pPos.z > -6.5) {
        if (rnd < 0.45) {
          shotType = 'lob';
          targetX = (Math.random() - 0.5) * 3.0;
          targetZ = -11.5;
          power = 0.85;
        } else {
          shotType = 'flat';
          targetX = pPos.x > 0 ? -3.4 : 3.4;
          targetZ = -10.5;
          power = 1.05;
        }
      }

      this.selectedShotType = shotType;
      this.selectedTarget = { x: targetX, z: targetZ };
      this.selectedPower = THREE.MathUtils.clamp(power + (Math.random() - 0.5) * this.powerVariance, 0.5, 1.15);
    }

    startServeRoutine(serveSide, ball, onHitCallback) {
      this.tacticalMode = 'serving';
      const serveX = serveSide === 'deuce' ? -2.2 : 2.2;
      this.ai.position.set(serveX, 0, 12.5);
      this.ai.velocity.set(0, 0, 0);
      this.ai.mesh.position.copy(this.ai.position);

      ball.reset(serveX + 0.3, 1.2, 12.3);
      this.ai.state = 'serve_toss';
      this.ai.stateTimer = 0;

      setTimeout(() => {
        if (this.tacticalMode === 'serving') {
          ball.position.set(serveX + 0.3, 1.3, 12.2);
          ball.velocity.set(0, 5.2, 0);
          ball.inPlay = true;

          setTimeout(() => {
            if (this.tacticalMode === 'serving') {
              this.ai.state = 'serve_hit';
              this.ai.stateTimer = 0.4;

              const targetBoxX = serveSide === 'deuce' ? 2.2 : -2.2;
              const targetBoxZ = -4.8;
              this.ai.startSwing('serve', targetBoxX, targetBoxZ, 0.95 * this.shotQualityFactor);
              this.ai.tryHitBall(ball, onHitCallback);
              this.tacticalMode = 'baseline_rally';
            }
          }, 550);
        }
      }, 400);
    }
  }

  // ==========================================
  // 8. REALISTIC 3D ARCHITECTURAL VENUES
  // ==========================================
  class CourtEnvironments {
    constructor(scene) {
      this.scene = scene;
      this.currentLocation = CourtSurfaces.NEW_YORK;

      this.cityGroup = new THREE.Group();
      this.courtGroup = new THREE.Group();
      this.scene.add(this.cityGroup);
      this.scene.add(this.courtGroup);

      this.buildSkyDome();
      this.buildCourtFloor();
      this.buildStadiumProps();
      this.loadLocation(this.currentLocation.id);
    }

    buildSkyDome() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      this.skyCanvas = canvas;
      this.skyCtx = canvas.getContext('2d');
      this.skyTexture = new THREE.CanvasTexture(canvas);

      const skyGeo = new THREE.SphereGeometry(220, 32, 18);
      this.skyMat = new THREE.MeshBasicMaterial({ map: this.skyTexture, side: THREE.BackSide });
      this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
      this.scene.add(this.skyMesh);
    }

    updateSkyGradient(colors) {
      const ctx = this.skyCtx;
      const w = this.skyCanvas.width;
      const h = this.skyCanvas.height;

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(0.35, colors[1]);
      grad.addColorStop(0.70, colors[2]);
      grad.addColorStop(1.0, colors[3]);

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      this.skyTexture.needsUpdate = true;
    }

    buildCourtFloor() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 2048;
      this.courtCanvas = canvas;
      this.courtCtx = canvas.getContext('2d');

      this.courtTexture = new THREE.CanvasTexture(canvas);

      const courtGeo = new THREE.PlaneGeometry(16.0, 30.0);
      this.courtMat = new THREE.MeshStandardMaterial({
        map: this.courtTexture,
        roughness: 0.85,
        metalness: 0.05
      });
      this.courtMesh = new THREE.Mesh(courtGeo, this.courtMat);
      this.courtMesh.rotation.x = -Math.PI / 2;
      this.courtMesh.receiveShadow = true;
      this.courtGroup.add(this.courtMesh);

      const apronGeo = new THREE.PlaneGeometry(80.0, 100.0);
      this.apronMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.95 });
      this.apronMesh = new THREE.Mesh(apronGeo, this.apronMat);
      this.apronMesh.rotation.x = -Math.PI / 2;
      this.apronMesh.position.y = -0.01;
      this.apronMesh.receiveShadow = true;
      this.courtGroup.add(this.apronMesh);
    }

    redrawCourtTexture(courtColorHex) {
      const ctx = this.courtCtx;
      const w = this.courtCanvas.width;
      const h = this.courtCanvas.height;

      ctx.fillStyle = '#' + courtColorHex.toString(16).padStart(6, '0');
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 16000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }

      const mToPxX = w / 16.0;
      const mToPxY = h / 30.0;
      const cx = w / 2;
      const cy = h / 2;

      const toX = (m) => cx + m * mToPxX;
      const toY = (m) => cy + m * mToPxY;

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.05 * mToPxX;

      const xD = 5.485;
      const xS = 4.115;
      const zB = 11.885;
      const zS = 6.40;

      ctx.strokeRect(toX(-xD), toY(-zB), xD * 2 * mToPxX, zB * 2 * mToPxY);

      ctx.beginPath();
      ctx.moveTo(toX(-xS), toY(-zB)); ctx.lineTo(toX(-xS), toY(zB));
      ctx.moveTo(toX(xS), toY(-zB)); ctx.lineTo(toX(xS), toY(zB));

      ctx.moveTo(toX(-xS), toY(-zS)); ctx.lineTo(toX(xS), toY(-zS));
      ctx.moveTo(toX(-xS), toY(zS)); ctx.lineTo(toX(xS), toY(zS));

      ctx.moveTo(toX(0), toY(-zS)); ctx.lineTo(toX(0), toY(zS));
      ctx.moveTo(toX(0), toY(-zB)); ctx.lineTo(toX(0), toY(-zB + 0.15));
      ctx.moveTo(toX(0), toY(zB)); ctx.lineTo(toX(0), toY(zB - 0.15));
      ctx.stroke();

      this.courtTexture.needsUpdate = true;
    }

    buildStadiumProps() {
      // Net Posts
      const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 });
      const postGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.15, 8);

      const pL = new THREE.Mesh(postGeo, postMat);
      pL.position.set(-6.4, 0.575, 0);
      this.courtGroup.add(pL);

      const pR = new THREE.Mesh(postGeo, postMat);
      pR.position.set(6.4, 0.575, 0);
      this.courtGroup.add(pR);

      // Net Mesh & White Top Tape
      const netMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
      const netMesh = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 0.95), netMat);
      netMesh.position.set(0, 0.48, 0);
      this.courtGroup.add(netMesh);

      const tapeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      const tapeMesh = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.06, 0.03), tapeMat);
      tapeMesh.position.set(0, 0.94, 0);
      this.courtGroup.add(tapeMesh);

      // Low LED Sponsor Boards along court perimeter
      const ledMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 });
      [-17.0, 17.0].forEach(z => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.75, 0.2), ledMat);
        wall.position.set(0, 0.375, z);
        this.courtGroup.add(wall);
      });
      [-9.5, 9.5].forEach(x => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.75, 34.0), ledMat);
        wall.position.set(x, 0.375, 0);
        this.courtGroup.add(wall);
      });

      // 🎾 Chair Umpire Tower, 6 Ball Kids, and Line Umpires
      this.buildOfficialsAndBallCrew();
    }

    // 🎾 OFFICIAL TOURNAMENT CHAIR UMPIRE, LINE JUDGES & BALL CREW
    buildOfficialsAndBallCrew() {
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 });
      const umpireBlazerMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 }); // Navy Blazer
      const umpirePantsMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }); // Cream Slacks
      const ballCrewShirtMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 }); // Sky Cyan Polo
      const ballCrewShortsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }); // Dark Navy Shorts
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
      const capMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
      const ballMat = new THREE.MeshStandardMaterial({ color: 0xccff00, roughness: 0.8 });
      const chairFrameMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.2 });
      const chairSeatMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.6 });

      // ==========================================
      // 1. ELEVATED CHAIR UMPIRE TOWER (X = -7.0m, Z = 0)
      // ==========================================
      const umpireTower = new THREE.Group();
      umpireTower.position.set(-7.0, 0, 0);

      // Four angled steel frame legs
      const legGeo = new THREE.CylinderGeometry(0.035, 0.04, 2.5, 6);
      [[-0.45, -0.45], [-0.45, 0.45], [0.45, -0.45], [0.45, 0.45]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, chairFrameMat);
        leg.position.set(lx, 1.25, lz);
        leg.rotation.z = -lx * 0.12;
        umpireTower.add(leg);
      });

      // Ladder Rungs
      for (let r = 0.4; r <= 2.2; r += 0.35) {
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), chairFrameMat);
        rung.position.set(0, r, 0.45);
        rung.rotation.z = Math.PI / 2;
        umpireTower.add(rung);
      }

      // High Platform & Bucket Seat (Y = 2.45m)
      const platform = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.0), chairFrameMat);
      platform.position.y = 2.45;
      umpireTower.add(platform);

      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), chairSeatMat);
      seatBase.position.set(0, 2.52, -0.05);
      umpireTower.add(seatBase);

      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.08), chairSeatMat);
      seatBack.position.set(-0.25, 2.82, -0.05);
      seatBack.rotation.y = Math.PI / 2;
      umpireTower.add(seatBack);

      // Desk console & microphone
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.35), chairFrameMat);
      desk.position.set(0.3, 2.85, -0.05);
      umpireTower.add(desk);

      const micBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), chairFrameMat);
      micBoom.position.set(0.4, 3.05, 0.05);
      micBoom.rotation.z = -0.6;
      umpireTower.add(micBoom);

      // Overhead Sun Shade Canopy
      const canopyPole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), chairFrameMat);
      canopyPole1.position.set(-0.4, 3.15, -0.4);
      umpireTower.add(canopyPole1);

      const canopyPole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), chairFrameMat);
      canopyPole2.position.set(-0.4, 3.15, 0.4);
      umpireTower.add(canopyPole2);

      const canopyHood = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 1.2), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 }));
      canopyHood.position.set(0.05, 3.85, 0);
      canopyHood.rotation.z = 0.08;
      umpireTower.add(canopyHood);

      // 3D Chair Umpire Figure (Sitting in chair, looking right (+X) into court)
      const umpireFig = new THREE.Group();
      umpireFig.position.set(0, 2.52, -0.05);
      umpireFig.rotation.y = Math.PI / 2;

      // Legs / Slacks
      const uThighs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.38), umpirePantsMat);
      uThighs.position.set(0, 0.12, 0.12);
      umpireFig.add(uThighs);

      const uShins = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.14), umpirePantsMat);
      uShins.position.set(0, -0.12, 0.28);
      umpireFig.add(uShins);

      // Torso (Navy Blazer)
      const uTorso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.28), umpireBlazerMat);
      uTorso.position.set(0, 0.42, 0);
      umpireFig.add(uTorso);

      // Head with headset and sunglasses
      const uHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), skinMat);
      uHead.position.set(0, 0.78, 0);
      umpireFig.add(uHead);

      const uCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8), capMat);
      uCap.position.set(0, 0.88, 0);
      umpireFig.add(uCap);

      const uGlasses = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.08), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      uGlasses.position.set(0, 0.78, 0.12);
      umpireFig.add(uGlasses);

      // Arms on scoring desk
      const uArmL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), umpireBlazerMat);
      uArmL.position.set(-0.24, 0.38, 0.14);
      uArmL.rotation.x = -1.1;
      umpireFig.add(uArmL);

      const uArmR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), umpireBlazerMat);
      uArmR.position.set(0.24, 0.38, 0.14);
      uArmR.rotation.x = -1.1;
      umpireFig.add(uArmR);

      umpireTower.add(umpireFig);
      this.courtGroup.add(umpireTower);

      // ==========================================
      // 2. BALL CREW (6 ATHLETIC BALL KIDS)
      // ==========================================

      // Helper: Standing Ball Kid (Baseline / Corners)
      const createStandingBallKid = (x, z, rotY, holdingBalls = true) => {
        const kid = new THREE.Group();
        kid.position.set(x, 0, z);
        kid.rotation.y = rotY;

        // Legs / Socks / Shoes
        const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.65, 6), skinMat);
        lLeg.position.set(-0.10, 0.36, 0);
        kid.add(lLeg);

        const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.65, 6), skinMat);
        rLeg.position.set(0.10, 0.36, 0);
        kid.add(rLeg);

        const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.18), shoeMat);
        lShoe.position.set(-0.10, 0.04, 0.03);
        kid.add(lShoe);

        const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.18), shoeMat);
        rShoe.position.set(0.10, 0.04, 0.03);
        kid.add(rShoe);

        // Shorts
        const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), ballCrewShortsMat);
        shorts.position.set(0, 0.72, 0);
        kid.add(shorts);

        // Torso (Cyan / Blue Tournament Polo)
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.22), ballCrewShirtMat);
        torso.position.set(0, 0.98, 0);
        kid.add(torso);

        // Head & Visor
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat);
        head.position.set(0, 1.28, 0);
        kid.add(head);

        const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 8), capMat);
        visor.position.set(0, 1.36, 0.04);
        kid.add(visor);

        // Arms (Attentive posture holding balls or behind back)
        if (holdingBalls) {
          const armL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.07), ballCrewShirtMat);
          armL.position.set(-0.20, 0.92, 0.10);
          armL.rotation.x = -0.7;
          kid.add(armL);

          const armR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.07), ballCrewShirtMat);
          armR.position.set(0.20, 0.92, 0.10);
          armR.rotation.x = -0.7;
          kid.add(armR);

          // 2 Yellow Tennis Balls held in hands
          const ball1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), ballMat);
          ball1.position.set(-0.20, 0.82, 0.22);
          kid.add(ball1);

          const ball2 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), ballMat);
          ball2.position.set(0.20, 0.82, 0.22);
          kid.add(ball2);
        } else {
          const armL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), ballCrewShirtMat);
          armL.position.set(-0.19, 0.90, -0.06);
          armL.rotation.x = 0.3;
          kid.add(armL);

          const armR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), ballCrewShirtMat);
          armR.position.set(0.19, 0.90, -0.06);
          armR.rotation.x = 0.3;
          kid.add(armR);
        }

        this.courtGroup.add(kid);
      };

      // Helper: Crouching / Kneeling Net Ball Kid
      const createNetBallKid = (x, z, rotY) => {
        const kid = new THREE.Group();
        kid.position.set(x, 0, z);
        kid.rotation.y = rotY;

        // Kneeling Legs
        const thighL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.32), ballCrewShortsMat);
        thighL.position.set(-0.12, 0.22, 0.04);
        kid.add(thighL);

        const thighR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.32), ballCrewShortsMat);
        thighR.position.set(0.12, 0.22, 0.04);
        kid.add(thighR);

        const shinL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.24, 0.10), skinMat);
        shinL.position.set(-0.12, 0.10, 0.20);
        kid.add(shinL);

        const shinR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.24, 0.10), skinMat);
        shinR.position.set(0.12, 0.10, 0.20);
        kid.add(shinR);

        // Torso leaned forward alertly
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.22), ballCrewShirtMat);
        torso.position.set(0, 0.46, -0.04);
        torso.rotation.x = 0.35;
        kid.add(torso);

        // Head looking across net
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat);
        head.position.set(0, 0.72, 0.06);
        kid.add(head);

        const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 8), capMat);
        visor.position.set(0, 0.80, 0.09);
        kid.add(visor);

        // Hands resting on knees in ready stance
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.07), ballCrewShirtMat);
        armL.position.set(-0.18, 0.38, 0.12);
        armL.rotation.x = -0.5;
        kid.add(armL);

        const armR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.07), ballCrewShirtMat);
        armR.position.set(0.18, 0.38, 0.12);
        armR.rotation.x = -0.5;
        kid.add(armR);

        this.courtGroup.add(kid);
      };

      // 2 Net Ball Kids (Kneeling beside net posts facing court)
      createNetBallKid(-6.6, -1.2, Math.PI / 2); // West Net Kid
      createNetBallKid(6.6, 1.2, -Math.PI / 2);  // East Net Kid

      // 4 Corner / Baseline Ball Kids (Standing in corners behind baselines)
      createStandingBallKid(-6.8, -15.5, 0.15, true);   // South-West
      createStandingBallKid(6.8, -15.5, -0.15, true);   // South-East
      createStandingBallKid(-6.8, 15.5, Math.PI - 0.15, false); // North-West
      createStandingBallKid(6.8, 15.5, Math.PI + 0.15, true);  // North-East

      // ==========================================
      // 3. LINE UMPIRES / JUDGES (Service & Baseline Chairs)
      // ==========================================
      const createLineJudge = (x, z, rotY) => {
        const judgeGroup = new THREE.Group();
        judgeGroup.position.set(x, 0, z);
        judgeGroup.rotation.y = rotY;

        // Line Judge Chair
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.6), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 }));
        chair.position.y = 0.35;
        judgeGroup.add(chair);

        // Seated Line Judge
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.24), umpireBlazerMat);
        torso.position.set(0, 0.85, 0);
        judgeGroup.add(torso);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat);
        head.position.set(0, 1.15, 0);
        judgeGroup.add(head);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 8), capMat);
        cap.position.set(0, 1.22, 0.02);
        judgeGroup.add(cap);

        this.courtGroup.add(judgeGroup);
      };

      // Service Line Judges & Baseline Judges
      createLineJudge(-7.8, -6.4, Math.PI / 2);  // South Service Line
      createLineJudge(7.8, 6.4, -Math.PI / 2);   // North Service Line
      createLineJudge(0, -16.2, 0);              // South Center Baseline Judge
      createLineJudge(0, 16.2, Math.PI);         // North Center Baseline Judge
    }

    loadLocation(locId) {
      const loc = CourtSurfaces[locId] || CourtSurfaces.NEW_YORK;
      this.currentLocation = loc;

      this.redrawCourtTexture(loc.courtColor);
      this.apronMat.color.setHex(loc.outerCourtColor);
      this.updateSkyGradient(loc.skyGradient);

      while (this.cityGroup.children.length > 0) {
        this.cityGroup.remove(this.cityGroup.children[0]);
      }

      // Build iconic 3D city skylines positioned in the direct forward field of view
      switch (loc.id) {
        case 'NEW_YORK': this.buildNewYorkSkyline(); break;
        case 'LOS_ANGELES': this.buildLosAngelesLandscape(); break;
        case 'SEATTLE': this.buildSeattleSpaceNeedle(); break;
        case 'DALLAS': this.buildDallasMetropolis(); break;
      }
    }

    // 🏟️ FULL 360° STADIUM GRANDSTANDS & 3D SPECTATOR PEOPLE (ALL VENUES)
    build360StadiumGrandstands(seatColor = 0x2563eb, wallColor = 0x1e293b) {
      const grandstandMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 });
      const seatMat = new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.6 });
      const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      // Shared spectator palettes
      const shirtPalette = [
        0xffffff, 0xdc2626, 0x2563eb, 0xfacc15, 0x16a34a,
        0x9333ea, 0xe11d48, 0x0284c7, 0xf97316, 0x14b8a6,
        0xf43f5e, 0x8b5cf6, 0x475569, 0xfef08a, 0x38bdf8
      ];
      const skinPalette = [0xf1c27d, 0xd4a373, 0x8d5524, 0xffdbac, 0xc68642, 0xe0ac69];
      const hatPalette = [0x1e293b, 0xdc2626, 0x2563eb, 0xfacc15, 0xffffff, 0x16a34a];

      // Helper to generate individual 3D spectator people seated on each tier
      const createSpectatorRow = (count, startX, startZ, endX, endZ, tierY, rotY = 0) => {
        for (let i = 0; i < count; i++) {
          const frac = (i + 0.5) / count;
          const px = THREE.MathUtils.lerp(startX, endX, frac);
          const pz = THREE.MathUtils.lerp(startZ, endZ, frac);

          const person = new THREE.Group();
          person.position.set(px, tierY, pz);
          person.rotation.y = rotY;

          // 1. Torso (Colorful Spectator Shirt)
          const shirtCol = shirtPalette[(i * 3 + Math.floor(tierY * 7)) % shirtPalette.length];
          const shirtMat = new THREE.MeshStandardMaterial({ color: shirtCol, roughness: 0.7 });
          const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.26), shirtMat);
          torso.position.y = 0.22;
          person.add(torso);

          // 2. Head with realistic skin tone
          const skinCol = skinPalette[(i * 2 + Math.floor(tierY)) % skinPalette.length];
          const skinMat = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.6 });
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), skinMat);
          head.position.y = 0.52;
          person.add(head);

          // 3. Hats / Caps on ~40% of spectators
          if ((i + Math.floor(tierY)) % 3 === 0) {
            const hatCol = hatPalette[(i * 5) % hatPalette.length];
            const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 8), new THREE.MeshStandardMaterial({ color: hatCol }));
            hat.position.y = 0.62;
            person.add(hat);
          }

          // 4. Arms / Shoulders
          const armCol = (i % 4 === 0) ? skinMat : shirtMat;
          const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), armCol);
          leftArm.position.set(-0.23, 0.18, 0.04);
          leftArm.rotation.x = -0.4;
          person.add(leftArm);

          const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), armCol);
          rightArm.position.set(0.23, 0.18, 0.04);
          rightArm.rotation.x = -0.4;
          person.add(rightArm);

          this.cityGroup.add(person);
        }
      };

      // 1. NORTH GRANDSTAND (+Z, behind AI: Z = 18m to 28m)
      for (let tier = 0; tier < 5; tier++) {
        const standH = 1.0 + tier * 1.5;
        const standZ = 18.0 + tier * 2.2;
        const standW = 36 + tier * 4.5;
        const stand = new THREE.Mesh(new THREE.BoxGeometry(standW, 1.5, 2.1), grandstandMat);
        stand.position.set(0, standH, standZ);
        this.cityGroup.add(stand);

        const seatBench = new THREE.Mesh(new THREE.BoxGeometry(standW * 0.98, 0.15, 0.9), seatMat);
        seatBench.position.set(0, standH + 0.8, standZ - 0.2);
        this.cityGroup.add(seatBench);

        // 24 Real 3D Spectators per Tier (120 People)
        const halfW = (standW * 0.92) / 2;
        createSpectatorRow(24, -halfW, standZ, halfW, standZ, standH + 0.85, Math.PI);
      }

      // North VIP Luxury Suites & LED Ribbon
      const vipSuitesN = new THREE.Mesh(new THREE.BoxGeometry(46, 2.2, 0.4), grandstandMat);
      vipSuitesN.position.set(0, 9.0, 27.5);
      this.cityGroup.add(vipSuitesN);
      const vipGlassN = new THREE.Mesh(new THREE.PlaneGeometry(44, 1.8), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 }));
      vipGlassN.position.set(0, 9.0, 27.25);
      this.cityGroup.add(vipGlassN);

      const ledN = new THREE.Mesh(new THREE.PlaneGeometry(36, 0.8), ledMat);
      ledN.position.set(0, 4.2, 22.8);
      this.cityGroup.add(ledN);

      // 2. SOUTH GRANDSTAND (-Z, behind Player: Z = -18m to -28m)
      for (let tier = 0; tier < 5; tier++) {
        const standH = 1.0 + tier * 1.5;
        const standZ = -18.0 - tier * 2.2;
        const standW = 36 + tier * 4.5;
        const stand = new THREE.Mesh(new THREE.BoxGeometry(standW, 1.5, 2.1), grandstandMat);
        stand.position.set(0, standH, standZ);
        this.cityGroup.add(stand);

        const seatBench = new THREE.Mesh(new THREE.BoxGeometry(standW * 0.98, 0.15, 0.9), seatMat);
        seatBench.position.set(0, standH + 0.8, standZ + 0.2);
        this.cityGroup.add(seatBench);

        // 24 Real 3D Spectators per Tier (120 People)
        const halfW = (standW * 0.92) / 2;
        createSpectatorRow(24, -halfW, standZ, halfW, standZ, standH + 0.85, 0);
      }

      // South Broadcast Booth & LED Ribbon
      const vipSuitesS = new THREE.Mesh(new THREE.BoxGeometry(46, 2.2, 0.4), grandstandMat);
      vipSuitesS.position.set(0, 9.0, -27.5);
      this.cityGroup.add(vipSuitesS);
      const vipGlassS = new THREE.Mesh(new THREE.PlaneGeometry(44, 1.8), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 }));
      vipGlassS.position.set(0, 9.0, -27.25);
      vipGlassS.rotation.y = Math.PI;
      this.cityGroup.add(vipGlassS);

      const ledS = new THREE.Mesh(new THREE.PlaneGeometry(36, 0.8), ledMat);
      ledS.position.set(0, 4.2, -22.8);
      ledS.rotation.y = Math.PI;
      this.cityGroup.add(ledS);

      // 3. EAST GRANDSTAND (+X: X = 13.5m to 24.5m)
      for (let tier = 0; tier < 5; tier++) {
        const standH = 1.0 + tier * 1.5;
        const standX = 13.5 + tier * 2.2;
        const standL = 40 + tier * 4.0;
        const stand = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, standL), grandstandMat);
        stand.position.set(standX, standH, 0);
        this.cityGroup.add(stand);

        const seatBench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, standL * 0.98), seatMat);
        seatBench.position.set(standX - 0.2, standH + 0.8, 0);
        this.cityGroup.add(seatBench);

        // 22 Real 3D Spectators per Tier (110 People)
        const halfL = (standL * 0.90) / 2;
        createSpectatorRow(22, standX, -halfL, standX, halfL, standH + 0.85, -Math.PI / 2);
      }

      // 4. WEST GRANDSTAND (-X: X = -13.5m to -24.5m)
      for (let tier = 0; tier < 5; tier++) {
        const standH = 1.0 + tier * 1.5;
        const standX = -13.5 - tier * 2.2;
        const standL = 40 + tier * 4.0;
        const stand = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, standL), grandstandMat);
        stand.position.set(standX, standH, 0);
        this.cityGroup.add(stand);

        const seatBench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, standL * 0.98), seatMat);
        seatBench.position.set(standX + 0.2, standH + 0.8, 0);
        this.cityGroup.add(seatBench);

        // 22 Real 3D Spectators per Tier (110 People)
        const halfL = (standL * 0.90) / 2;
        createSpectatorRow(22, standX, -halfL, standX, halfL, standH + 0.85, Math.PI / 2);
      }

      // 5. 4 CORNER MEGA FLOODLIGHT TOWERS (X=±17m, Z=±24m)
      [[-17, 24], [17, 24], [-17, -24], [17, -24]].forEach(([x, z]) => {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.75, 28, 6), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85 }));
        pylon.position.set(x, 14, z);
        this.cityGroup.add(pylon);

        const bank = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xffedd5 }));
        bank.position.set(x, 28, z);
        this.cityGroup.add(bank);
      });
    }

    // 🗽 NEW YORK CITY (Arthur Ashe Stadium Bowl & 360° Manhattan Panorama)
    buildNewYorkSkyline() {
      this.build360StadiumGrandstands(0x2563eb, 0x1e293b);

      const bldgLimestoneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.35, metalness: 0.15 });
      const bldgSteelMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, roughness: 0.25, metalness: 0.75 });
      const bldgGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.85 });
      const windowLitMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const windowCyanMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });

      // 1. NORTH MANHATTAN HIGH-RISES (Midtown, Z = 30m to 54m)
      for (let i = -72; i <= 72; i += 5.5) {
        if (Math.abs(i) < 8 || Math.abs(i + 18) < 6) continue;

        const h = 32 + (Math.sin(i * 0.42) * 0.5 + 0.5) * 52;
        const w = 5.2 + (Math.abs(i) % 4);
        const zPos = 30 + (Math.abs(i * 7) % 22);
        const mat = (Math.abs(i) % 3 === 0) ? bldgLimestoneMat : ((Math.abs(i) % 3 === 1) ? bldgSteelMat : bldgGlassMat);

        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
        bldg.position.set(i, h / 2, zPos);
        this.cityGroup.add(bldg);

        const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.84), (i % 2 === 0) ? windowLitMat : windowCyanMat);
        win.position.set(i, h / 2, zPos - w / 2 - 0.05);
        this.cityGroup.add(win);
      }

      // Empire State Building (Centered at X=0, Z=33m, Height = 104m)
      const esbGroup = new THREE.Group();
      esbGroup.position.set(0, 0, 33);
      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(16, 28, 16), bldgLimestoneMat); tier1.position.y = 14; esbGroup.add(tier1);
      const winESB1 = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 24), windowLitMat); winESB1.position.set(0, 14, -8.05); esbGroup.add(winESB1);
      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(12.5, 24, 12.5), bldgLimestoneMat); tier2.position.y = 40; esbGroup.add(tier2);
      const winESB2 = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 20), windowLitMat); winESB2.position.set(0, 40, -6.3); esbGroup.add(winESB2);
      const tier3 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 20, 8.5), bldgSteelMat); tier3.position.y = 62; esbGroup.add(tier3);
      const winESB3 = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 16), windowLitMat); winESB3.position.set(0, 62, -4.3); esbGroup.add(winESB3);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 4.0, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 })); crown.position.y = 77; esbGroup.add(crown);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 14, 8), bldgSteelMat); mast.position.y = 89; esbGroup.add(mast);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.2, 16, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); spire.position.y = 104; esbGroup.add(spire);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 })); beacon.position.y = 113; esbGroup.add(beacon);
      this.cityGroup.add(esbGroup);

      // Chrysler Building (X = -18, Z = 31m)
      const chrysGroup = new THREE.Group();
      chrysGroup.position.set(-18, 0, 31);
      const chShaft = new THREE.Mesh(new THREE.BoxGeometry(10, 54, 10), bldgSteelMat); chShaft.position.y = 27; chrysGroup.add(chShaft);
      const winChrys = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 48), windowLitMat); winChrys.position.set(0, 27, -5.05); chrysGroup.add(winChrys);
      const chCrown = new THREE.Mesh(new THREE.ConeGeometry(4.8, 16, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.1 })); chCrown.position.y = 62; chrysGroup.add(chCrown);
      const chSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.9, 20, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); chSpire.position.y = 80; chrysGroup.add(chSpire);
      this.cityGroup.add(chrysGroup);

      // 2. SOUTH SKYLINE (Lower Manhattan / Brooklyn & One World Trade Center, Z = -32m to -56m)
      for (let i = -70; i <= 70; i += 6) {
        if (Math.abs(i) < 8) continue;
        const h = 28 + (Math.abs(i * 3) % 44);
        const w = 5.0 + (Math.abs(i) % 3);
        const zPos = -32 - (Math.abs(i * 5) % 20);
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), (i % 2 === 0) ? bldgGlassMat : bldgLimestoneMat);
        bldg.position.set(i, h / 2, zPos);
        this.cityGroup.add(bldg);

        const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.82), windowLitMat);
        win.position.set(i, h / 2, zPos + w / 2 + 0.05);
        win.rotation.y = Math.PI;
        this.cityGroup.add(win);
      }

      // One World Trade Center Spire (X = 0, Z = -38m, Height = 112m)
      const wtcGroup = new THREE.Group();
      wtcGroup.position.set(0, 0, -38);
      const wtcShaft = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 7.2, 76, 8), bldgGlassMat);
      wtcShaft.position.y = 38;
      wtcGroup.add(wtcShaft);
      const wtcSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.4, 36, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      wtcSpire.position.y = 94;
      wtcGroup.add(wtcSpire);
      const wtcBeacon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      wtcBeacon.position.y = 113;
      wtcGroup.add(wtcBeacon);
      this.cityGroup.add(wtcGroup);

      // 3. EAST SKYLINE (Queensboro Towers & Midtown East, X = 28m to 52m)
      for (let z = -45; z <= 45; z += 9) {
        const h = 26 + (Math.abs(z * 4) % 38);
        const w = 5.5;
        const xPos = 28 + (Math.abs(z * 3) % 18);
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bldgSteelMat);
        bldg.position.set(xPos, h / 2, z);
        this.cityGroup.add(bldg);

        const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.82), windowCyanMat);
        win.position.set(xPos - w / 2 - 0.05, h / 2, z);
        win.rotation.y = -Math.PI / 2;
        this.cityGroup.add(win);
      }

      // 4. WEST SKYLINE (Hudson Yards & Central Park Tree Canopy, X = -28m to -52m)
      for (let z = -45; z <= 45; z += 9) {
        const h = 30 + (Math.abs(z * 5) % 45);
        const w = 6.0;
        const xPos = -28 - (Math.abs(z * 3) % 18);
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bldgGlassMat);
        bldg.position.set(xPos, h / 2, z);
        this.cityGroup.add(bldg);

        const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.82), windowLitMat);
        win.position.set(xPos + w / 2 + 0.05, h / 2, z);
        win.rotation.y = Math.PI / 2;
        this.cityGroup.add(win);
      }
    }

    // 🌴 LOS ANGELES (360° Sunset Hills, DTLA, Beverly Hills & Palms)
    buildLosAngelesLandscape() {
      this.build360StadiumGrandstands(0x9333ea, 0x3b0764);

      const hillMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
      const letterMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.2 });

      // 1. NORTH: Hollywood Hills Ridge Panorama & "HOLLYWOOD" Sign
      for (let i = -75; i <= 75; i += 16) {
        const hillH = 22 + (Math.cos(i * 0.15) * 0.5 + 0.5) * 16;
        const hill = new THREE.Mesh(new THREE.ConeGeometry(22, hillH, 7), hillMat);
        hill.position.set(i, hillH / 2 - 2, 38 + (Math.abs(i) % 12));
        this.cityGroup.add(hill);
      }

      const letters = ['H', 'O', 'L', 'L', 'Y', 'W', 'O', 'O', 'D'];
      letters.forEach((char, idx) => {
        const xPos = -14 + idx * 3.5;
        const signPost = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 0.3), letterMat);
        signPost.position.set(xPos, 14.5, 34);
        this.cityGroup.add(signPost);
      });

      // 2. SOUTH: Downtown LA Skyscrapers (US Bank Tower Cylinder, Z = -36m)
      const usBankGroup = new THREE.Group();
      usBankGroup.position.set(0, 0, -36);
      const usBankBase = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.0, 52, 16), glassMat);
      usBankBase.position.y = 26;
      usBankGroup.add(usBankBase);
      const usBankCrown = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 6, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      usBankCrown.position.y = 55;
      usBankGroup.add(usBankCrown);
      this.cityGroup.add(usBankGroup);

      for (let i = -50; i <= 50; i += 12) {
        if (Math.abs(i) < 8) continue;
        const h = 26 + (Math.abs(i * 3) % 32);
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(7, h, 7), glassMat);
        bldg.position.set(i, h / 2, -38 - (Math.abs(i) % 14));
        this.cityGroup.add(bldg);
      }

      // 3. EAST & WEST: Sunset Hills & Palm Tree Avenues (360° Surrounding)
      const palmCoords = [
        {x:-22,z:18}, {x:-22,z:0}, {x:-22,z:-18},
        {x:22,z:18}, {x:22,z:0}, {x:22,z:-18},
        {x:-12,z:30}, {x:12,z:30}, {x:-12,z:-30}, {x:12,z:-30}
      ];

      palmCoords.forEach(pos => {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 12, 8), trunkMat);
        trunk.position.set(pos.x, 6.0, pos.z);
        this.cityGroup.add(trunk);

        for (let f = 0; f < 12; f++) {
          const frond = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 3.4), leafMat);
          frond.position.set(pos.x, 12.0, pos.z);
          frond.rotation.y = (f / 12) * Math.PI * 2;
          frond.rotation.x = 0.45;
          this.cityGroup.add(frond);
        }
      });
    }

    // 🌲 SEATTLE (360° Space Needle, Mt. Rainier, Cascades & Alpine Pine Forests)
    buildSeattleSpaceNeedle() {
      this.build360StadiumGrandstands(0x059669, 0x064e3b);

      const steelMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.2 });
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.9 });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.85, roughness: 0.2 });
      const chaletWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
      const windowLitMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      // 1. NORTH: Space Needle & Seattle Downtown High-Rises (Z = 34m)
      const snGroup = new THREE.Group();
      snGroup.position.set(-12, 0, 34);

      for (let leg = 0; leg < 3; leg++) {
        const angle = (leg / 3) * Math.PI * 2;
        const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 48, 6), steelMat);
        legMesh.position.set(Math.cos(angle) * 3.5, 24, Math.sin(angle) * 3.5);
        snGroup.add(legMesh);
      }

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 48, 8), new THREE.MeshStandardMaterial({ color: 0x64748b }));
      core.position.y = 24;
      snGroup.add(core);

      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 5.8, 2.8, 20), steelMat);
      saucer.position.y = 48;
      snGroup.add(saucer);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(8.4, 0.45, 6, 20), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      halo.position.y = 48;
      halo.rotation.x = Math.PI / 2;
      snGroup.add(halo);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.6, 24, 6), steelMat);
      spire.position.y = 60;
      snGroup.add(spire);
      this.cityGroup.add(snGroup);

      // Downtown Seattle Glass Towers (North)
      for (let x = 6; x <= 50; x += 9) {
        const h = 28 + (x % 5) * 6;
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(7, h, 7), glassMat);
        bldg.position.set(x, h / 2, 36);
        this.cityGroup.add(bldg);

        const win = new THREE.Mesh(new THREE.PlaneGeometry(6.2, h * 0.8), windowLitMat);
        win.position.set(x, h / 2, 32.4);
        this.cityGroup.add(win);
      }

      // 2. SOUTH (BEHIND PLAYER): Massive Snow-Capped Mount Rainier & Alpine Ridges (Z = -34m to -60m)
      const mtnRainier = new THREE.Group();
      mtnRainier.position.set(0, 0, -48);
      const mtnBase = new THREE.Mesh(new THREE.ConeGeometry(46, 44, 16), rockMat);
      mtnBase.position.y = 22;
      mtnRainier.add(mtnBase);
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(24, 22, 16), snowMat);
      snowCap.position.y = 35;
      mtnRainier.add(snowCap);
      this.cityGroup.add(mtnRainier);

      // Flanking Ridge Peaks (South-East & South-West)
      [-32, 32].forEach(ox => {
        const ridge = new THREE.Group();
        ridge.position.set(ox, 0, -44);
        const rBase = new THREE.Mesh(new THREE.ConeGeometry(26, 32, 12), rockMat);
        rBase.position.y = 16;
        ridge.add(rBase);
        const rSnow = new THREE.Mesh(new THREE.ConeGeometry(14, 15, 12), snowMat);
        rSnow.position.y = 25;
        ridge.add(rSnow);
        this.cityGroup.add(ridge);
      });

      // Mountain Chalet Lodges (South)
      [-16, 16].forEach(cx => {
        const lodge = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 8), chaletWoodMat);
        lodge.position.set(cx, 3, -33);
        this.cityGroup.add(lodge);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(8, 4, 4), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
        roof.position.set(cx, 7, -33);
        roof.rotation.y = Math.PI / 4;
        this.cityGroup.add(roof);

        const win = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), windowLitMat);
        win.position.set(cx, 3, -28.9);
        win.rotation.y = Math.PI;
        this.cityGroup.add(win);
      });

      // 3. 360° EVERGREEN PINE FORESTS (Densely encircling all 4 sides)
      for (let angle = 0; angle < Math.PI * 2; angle += 0.12) {
        const r = 30 + (Math.sin(angle * 9) * 0.5 + 0.5) * 18;
        const px = Math.cos(angle) * r;
        const pz = Math.sin(angle) * r;
        if (Math.abs(px) < 16 && Math.abs(pz) < 22) continue; // Outside stadium

        const pineH = 7.5 + (Math.abs(Math.round(angle * 10)) % 6);
        const pine = new THREE.Mesh(new THREE.ConeGeometry(2.4, pineH, 6), pineMat);
        pine.position.set(px, pineH / 2, pz);
        this.cityGroup.add(pine);
      }
    }

    // 🏙️ DALLAS (360° Reunion Tower, Bank of America, Fountain Place & Skyline Canyon)
    buildDallasMetropolis() {
      this.build360StadiumGrandstands(0x0284c7, 0x0f172a);

      const glassMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.92, roughness: 0.15 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });
      const neonGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const windowLitMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      // 1. NORTH: Reunion Tower & Bank of America Plaza (Z = 34m)
      const towerGroup = new THREE.Group();
      towerGroup.position.set(16, 0, 34);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 48, 8), steelMat); shaft.position.y = 24; towerGroup.add(shaft);
      const sphereMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(6.6, 16, 16), sphereMat); sphere.position.y = 49; towerGroup.add(sphere);
      const innerSphere = new THREE.Mesh(new THREE.SphereGeometry(5.8, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfde047 })); innerSphere.position.y = 49; towerGroup.add(innerSphere);
      this.cityGroup.add(towerGroup);

      const boaGroup = new THREE.Group();
      boaGroup.position.set(-16, 0, 34);
      const boaBody = new THREE.Mesh(new THREE.BoxGeometry(10, 54, 10), glassMat); boaBody.position.y = 27; boaGroup.add(boaBody);
      const winBoa = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 48), windowLitMat); winBoa.position.set(0, 27, -5.05); boaGroup.add(winBoa);
      [-5.0, 5.0].forEach(ox => {
        const neon = new THREE.Mesh(new THREE.BoxGeometry(0.3, 54, 0.3), neonGreenMat);
        neon.position.set(ox, 27, -5.05);
        boaGroup.add(neon);
      });
      this.cityGroup.add(boaGroup);

      // Fountain Place Prism Glass Tower (X = 32, Z = 36)
      const fountain = new THREE.Mesh(new THREE.ConeGeometry(8.5, 52, 4), glassMat);
      fountain.position.set(32, 26, 36);
      fountain.rotation.y = Math.PI / 4;
      this.cityGroup.add(fountain);

      // 2. SOUTH SKYLINE (Z = -34m to -50m)
      for (let i = -55; i <= 55; i += 9) {
        const h = 28 + (Math.abs(i * 3) % 36);
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(7.5, h, 7.5), (i % 2 === 0) ? glassMat : steelMat);
        bldg.position.set(i, h / 2, -34 - (Math.abs(i * 3) % 16));
        this.cityGroup.add(bldg);

        const win = new THREE.Mesh(new THREE.PlaneGeometry(6.6, h * 0.8), windowLitMat);
        win.position.set(i, h / 2, -34 - (Math.abs(i * 3) % 16) + 3.8);
        win.rotation.y = Math.PI;
        this.cityGroup.add(win);
      }

      // 3. EAST & WEST SKYLINE (X = ±28m to ±50m)
      [-1, 1].forEach(side => {
        for (let z = -40; z <= 40; z += 10) {
          const h = 26 + (Math.abs(z * 4) % 34);
          const xPos = side * (28 + (Math.abs(z * 3) % 16));
          const bldg = new THREE.Mesh(new THREE.BoxGeometry(7, h, 7), (z % 2 === 0) ? glassMat : steelMat);
          bldg.position.set(xPos, h / 2, z);
          this.cityGroup.add(bldg);

          const win = new THREE.Mesh(new THREE.PlaneGeometry(6.2, h * 0.8), windowLitMat);
          win.position.set(xPos - side * 3.55, h / 2, z);
          win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          this.cityGroup.add(win);
        }
      });
    }
  }

  // ==========================================
  // 9. SCORING & HAWKEYE ENGINE
  // ==========================================
  class ScoreSystem {
    constructor(onScoreChange, onMatchEnd) {
      this.onScoreChange = onScoreChange;
      this.onMatchEnd = onMatchEnd;
      this.resetMatch();
    }

    resetMatch() {
      this.points = [0, 0];
      this.games = [0, 0];
      this.sets = [0, 0];
      this.server = 'player';
      this.serveSide = 'deuce';
      this.serveCount = 1;
      this.isTiebreak = false;
      this.tiebreakPoints = [0, 0];
      this.currentRallyLength = 0;

      this.stats = {
        player: { aces: 0, doubleFaults: 0, winners: 0, errors: 0 },
        ai: { aces: 0, doubleFaults: 0, winners: 0, errors: 0 },
        longestRally: 0
      };

      this.notifyScore();
    }

    notifyScore() {
      if (this.onScoreChange) {
        try {
          this.onScoreChange({
            points: this.isTiebreak ? this.tiebreakPoints : this.points,
            pointDisplay: this.getPointDisplay(),
            games: this.games,
            sets: this.sets,
            server: this.server,
            serveSide: this.serveSide,
            serveCount: this.serveCount,
            isTiebreak: this.isTiebreak,
            stats: this.stats
          });
        } catch (e) {}
      }
    }

    getPointDisplay() {
      if (this.isTiebreak) return [`${this.tiebreakPoints[0]}`, `${this.tiebreakPoints[1]}`];
      const p0 = this.points[0], p1 = this.points[1];
      if (p0 >= 3 && p1 >= 3) {
        if (p0 === p1) return ['40', '40'];
        return p0 > p1 ? ['AD', '40'] : ['40', 'AD'];
      }
      const labels = ['0', '15', '30', '40'];
      return [labels[p0] || '0', labels[p1] || '0'];
    }

    awardPoint(winner, reason = 'winner') {
      const wIdx = winner === 'player' ? 0 : 1;
      const lIdx = winner === 'player' ? 1 : 0;
      const wKey = winner;
      const lKey = winner === 'player' ? 'ai' : 'player';

      if (this.currentRallyLength > this.stats.longestRally) {
        this.stats.longestRally = this.currentRallyLength;
      }
      this.currentRallyLength = 0;

      if (reason === 'ace') this.stats[wKey].aces++;
      else if (reason === 'winner') this.stats[wKey].winners++;
      else if (reason === 'error') this.stats[lKey].errors++;

      if (this.isTiebreak) {
        this.awardTiebreakPoint(wIdx);
      } else {
        this.awardRegularPoint(wIdx, lIdx);
      }

      this.serveCount = 1;
      this.serveSide = this.serveSide === 'deuce' ? 'ad' : 'deuce';
      this.notifyScore();
    }

    awardRegularPoint(wIdx, lIdx) {
      const pW = this.points[wIdx];
      const pL = this.points[lIdx];

      if (pW === 3 && pL < 3) {
        this.winGame(wIdx);
      } else if (pW >= 3 && pL >= 3) {
        if (pW === pL) this.points[wIdx]++;
        else if (pW > pL) this.winGame(wIdx);
        else this.points[lIdx]--;
      } else {
        this.points[wIdx]++;
      }
    }

    awardTiebreakPoint(wIdx) {
      this.tiebreakPoints[wIdx]++;
      const tpW = this.tiebreakPoints[wIdx];
      const tpL = this.tiebreakPoints[1 - wIdx];

      if (tpW >= 7 && tpW - tpL >= 2) {
        this.winGame(wIdx);
      } else {
        const total = this.tiebreakPoints[0] + this.tiebreakPoints[1];
        if (total % 2 === 1) {
          this.server = this.server === 'player' ? 'ai' : 'player';
        }
      }
    }

    winGame(wIdx) {
      this.games[wIdx]++;
      this.points = [0, 0];
      this.tiebreakPoints = [0, 0];

      const gW = this.games[wIdx];
      const gL = this.games[1 - wIdx];

      if (this.isTiebreak || (gW >= 6 && gW - gL >= 2)) {
        this.sets[wIdx]++;
        this.games = [0, 0];
        this.isTiebreak = false;
        if (this.onMatchEnd) this.onMatchEnd(wIdx === 0 ? 'PLAYER 1' : 'PRO COMPUTER');
      } else if (gW === 6 && gL === 6) {
        this.isTiebreak = true;
        this.tiebreakPoints = [0, 0];
      }

      this.server = this.server === 'player' ? 'ai' : 'player';
    }

    registerFault(serverKey) {
      if (this.serveCount === 1) {
        this.serveCount = 2;
        this.notifyScore();
        return 'FAULT';
      } else {
        this.stats[serverKey].doubleFaults++;
        const receiver = serverKey === 'player' ? 'ai' : 'player';
        this.awardPoint(receiver, 'error');
        return 'DOUBLE_FAULT';
      }
    }

    checkBallLanding(x, z, isServe = false, serverSide = 'player') {
      const SINGLES_X = 4.115;
      const BASELINE_Z = 11.885;
      const SERVICE_Z = 6.40;

      if (isServe) {
        let targetXMin = 0, targetXMax = SINGLES_X;
        let targetZMin = 0, targetZMax = SERVICE_Z;

        if (serverSide === 'player') {
          targetZMin = 0.0; targetZMax = SERVICE_Z;
          if (this.serveSide === 'deuce') { targetXMin = 0.0; targetXMax = SINGLES_X; }
          else { targetXMin = -SINGLES_X; targetXMax = 0.0; }
        } else {
          targetZMin = -SERVICE_Z; targetZMax = 0.0;
          if (this.serveSide === 'deuce') { targetXMin = 0.0; targetXMax = SINGLES_X; }
          else { targetXMin = -SINGLES_X; targetXMax = 0.0; }
        }

        const inBounds = x >= targetXMin - 0.03 && x <= targetXMax + 0.03 && z >= targetZMin - 0.03 && z <= targetZMax + 0.03;
        const distEdge = Math.min(Math.abs(x - targetXMin), Math.abs(x - targetXMax), Math.abs(z - targetZMin), Math.abs(z - targetZMax));

        return {
          inBounds,
          isCloseCall: distEdge < 0.12,
          distToLineCm: Math.round(distEdge * 100),
          reason: inBounds ? 'GOOD_SERVE' : 'SERVICE_FAULT'
        };
      }

      const inBounds = Math.abs(x) <= SINGLES_X + 0.03 && Math.abs(z) <= BASELINE_Z + 0.03;
      const minEdgeDist = Math.min(Math.abs(Math.abs(x) - SINGLES_X), Math.abs(Math.abs(z) - BASELINE_Z));

      return {
        inBounds,
        isCloseCall: minEdgeDist < 0.10,
        distToLineCm: Math.round(minEdgeDist * 100),
        reason: inBounds ? 'IN' : 'OUT'
      };
    }
  }

  // ==========================================
  // 10. HAWKEYE REVIEW
  // ==========================================
  class HawkeyeReview {
    constructor(scene) {
      this.scene = scene;
      this.isActive = false;

      const markGeo = new THREE.RingGeometry(0.01, 0.055, 16);
      const markMat = new THREE.MeshBasicMaterial({ color: 0xa3e635, side: THREE.DoubleSide, transparent: true, opacity: 0 });
      this.impactMesh = new THREE.Mesh(markGeo, markMat);
      this.impactMesh.rotation.x = -Math.PI / 2;
      this.impactMesh.position.y = 0.006;
      this.scene.add(this.impactMesh);
    }

    startReview(bouncePos, inBounds, distCm, onComplete) {
      this.isActive = true;
      this.impactMesh.position.set(bouncePos.x, 0.006, bouncePos.z);
      this.impactMesh.material.color.setHex(inBounds ? 0xa3e635 : 0xef4444);
      this.impactMesh.material.opacity = 0.9;

      const hawkeyeOverlay = document.getElementById('hawkeye-overlay');
      const decisionEl = document.getElementById('hawkeye-decision');
      const distanceEl = document.getElementById('hawkeye-distance');

      if (hawkeyeOverlay && decisionEl && distanceEl) {
        decisionEl.textContent = inBounds ? 'IN' : 'OUT';
        decisionEl.className = `hawkeye-decision ${inBounds ? 'in' : 'out'}`;
        distanceEl.textContent = `${distCm} CM ${inBounds ? 'INSIDE' : 'OUTSIDE'} LINE`;
        hawkeyeOverlay.classList.add('active');
      }

      setTimeout(() => {
        this.impactMesh.material.opacity = 0;
        if (hawkeyeOverlay) hawkeyeOverlay.classList.remove('active');
        this.isActive = false;
        if (onComplete) onComplete();
      }, 2500);
    }
  }

  // ==========================================
  // 11. CAMERA CONTROLLER (Broadcast & 360° Free Look Orbit)
  // ==========================================
  class CameraController {
    constructor(camera) {
      this.camera = camera;
      this.mode = 'BROADCAST';
      this.currentPos = new THREE.Vector3(0, 4.8, -19.5);
      this.currentLookAt = new THREE.Vector3(0, 2.2, 20.0);
      this.shakeIntensity = 0;

      // 360 Orbit Free Look Parameters
      this.freeLookYaw = 0;       // horizontal orbit angle around target
      this.freeLookPitch = 0.22;  // vertical orbit angle (above court)
      this.freeLookDistance = 22; // distance from orbit center
      this.freeLookTarget = new THREE.Vector3(0, 2.0, 0); // orbit center (middle court)
      this.isDragging = false;
      this.prevPointerPos = { x: 0, y: 0 };

      this.initOrbitControls();
    }

    initOrbitControls() {
      window.addEventListener('pointerdown', (e) => {
        if (this.mode !== 'FREE_LOOK') return;
        if (e.target.closest('.interactive, button, .modal-backdrop, .modal-card, .location-card, .modal-close-btn, .modal-footer-close-btn')) return;
        this.isDragging = true;
        this.prevPointerPos = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener('pointermove', (e) => {
        if (this.mode !== 'FREE_LOOK' || !this.isDragging) return;
        const dx = e.clientX - this.prevPointerPos.x;
        const dy = e.clientY - this.prevPointerPos.y;
        this.prevPointerPos = { x: e.clientX, y: e.clientY };

        this.freeLookYaw -= dx * 0.0075;
        this.freeLookPitch = THREE.MathUtils.clamp(this.freeLookPitch + dy * 0.0055, -0.25, 1.45);
      });

      window.addEventListener('pointerup', () => {
        this.isDragging = false;
      });

      window.addEventListener('wheel', (e) => {
        if (this.mode !== 'FREE_LOOK') return;
        this.freeLookDistance = THREE.MathUtils.clamp(this.freeLookDistance + e.deltaY * 0.02, 6.0, 75.0);
      }, { passive: true });
    }

    setMode(m) { 
      this.mode = m; 
      if (m === 'FREE_LOOK') {
        this.freeLookYaw = 0;
        this.freeLookPitch = 0.22;
        this.freeLookDistance = 22;
      }
    }

    shake(amt = 0.3) { this.shakeIntensity = Math.min(1.0, this.shakeIntensity + amt); }

    update(dt, player, ai, ball) {
      const targetPos = new THREE.Vector3();
      const targetLook = new THREE.Vector3();

      switch (this.mode) {
        case 'FREE_LOOK': {
          // Spherical Orbit coordinates around court center
          const cosPitch = Math.cos(this.freeLookPitch);
          const sinPitch = Math.sin(this.freeLookPitch);
          const cosYaw = Math.cos(this.freeLookYaw);
          const sinYaw = Math.sin(this.freeLookYaw);

          targetPos.set(
            this.freeLookTarget.x + this.freeLookDistance * cosPitch * sinYaw,
            Math.max(0.8, this.freeLookTarget.y + this.freeLookDistance * sinPitch),
            this.freeLookTarget.z - this.freeLookDistance * cosPitch * cosYaw
          );
          targetLook.copy(this.freeLookTarget);
          break;
        }
        case 'BROADCAST': {
          // TV broadcast camera height framing the towering skyline across upper half
          const bZ = ball.inPlay ? ball.position.z * 0.12 : 0;
          const bX = ball.inPlay ? ball.position.x * 0.20 : 0;
          targetPos.set(bX * 0.5, 4.8 + Math.abs(bZ) * 0.2, -19.5);
          targetLook.set(ball.position.x * 0.35, 2.2, ball.position.z * 0.2 + 10.0);
          break;
        }
        case 'DYNAMIC_ACTION': {
          const p = player.position;
          targetPos.set(p.x * 0.5, 3.2, p.z - 5.5);
          targetLook.set(ball.inPlay ? ball.position.x * 0.4 : 0, 1.8, ball.inPlay ? ball.position.z * 0.6 : 6.0);
          break;
        }
        case 'THIRD_PERSON': {
          const p = player.position;
          targetPos.set(p.x + 0.3, 2.2, p.z - 3.2);
          targetLook.set(p.x, 1.6, p.z + 12.0);
          break;
        }
        case 'FIRST_PERSON': {
          const p = player.position;
          targetPos.set(p.x, 1.7, p.z + 0.1);
          targetLook.set(ball.inPlay ? ball.position.x : 0, 1.5, ball.inPlay ? ball.position.z : 14.0);
          break;
        }
      }

      const lerpSpd = this.mode === 'FREE_LOOK' ? Math.min(1.0, dt * 14.0) : Math.min(1.0, dt * 6.5);
      this.currentPos.lerp(targetPos, lerpSpd);
      this.currentLookAt.lerp(targetLook, lerpSpd);

      if (this.shakeIntensity > 0.01 && this.mode !== 'FREE_LOOK') {
        const sx = (Math.random() - 0.5) * this.shakeIntensity * 0.4;
        const sy = (Math.random() - 0.5) * this.shakeIntensity * 0.4;
        this.camera.position.set(this.currentPos.x + sx, this.currentPos.y + sy, this.currentPos.z);
        this.shakeIntensity *= Math.exp(-dt * 6.0);
      } else {
        this.camera.position.copy(this.currentPos);
      }

      this.camera.lookAt(this.currentLookAt);
    }
  }

  // ==========================================
  // 12. WEB AUDIO PROCEDURAL SYNTHESIZER
  // ==========================================
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.isMuted = false;
      this.speechSynth = window.speechSynthesis;
    }

    initContext() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    setMuted(m) {
      this.isMuted = m;
      if (this.speechSynth && m) this.speechSynth.cancel();
    }

    playRacketHit(power = 0.8, shotType = 'flat') {
      if (this.isMuted) return;
      this.initContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      const baseFreq = shotType === 'topspin' ? 240 : (shotType === 'slice' ? 320 : 190);
      osc.frequency.setValueAtTime(baseFreq * (0.9 + power * 0.3), now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

      gain.gain.setValueAtTime(0.5 * power, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playCourtBounce(surfaceType = 'Hard Court', speedKmh = 80) {
      if (this.isMuted) return;
      this.initContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      let freq = surfaceType.includes('Clay') ? 85 : 120;
      let dur = 0.07;

      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + dur);

      const vol = Math.min(0.7, (speedKmh / 120) * 0.5 + 0.2);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    }

    playNetTape() {
      if (this.isMuted) return;
      this.initContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.linearRampToValueAtTime(120, now + 0.12);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playCrowdCheer(intensity = 0.8) {
      if (this.isMuted) return;
      this.initContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const dur = 1.6;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1100;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.3 * intensity, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + dur);

      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
    }

    speakUmpireCall(text) {
      if (this.isMuted || !this.speechSynth) return;
      try {
        this.speechSynth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.05;
        u.volume = 0.9;
        this.speechSynth.speak(u);
      } catch (e) {}
    }
  }

  // ==========================================
  // 13. UI MANAGER & INTERACTION WIRING
  // ==========================================
  class UIManager {
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.invertControls = false;
      this.cacheElements();
      this.bindEvents();
      this.renderLocationCards();
    }

    cacheElements() {
      this.tournamentTitle = document.getElementById('tournament-title');
      this.tournamentLocation = document.getElementById('tournament-location');
      this.playerRow = document.getElementById('player-score-row');
      this.aiRow = document.getElementById('ai-score-row');
      this.playerSet1 = document.getElementById('player-set1');
      this.aiSet1 = document.getElementById('ai-set1');
      this.playerPoint = document.getElementById('player-point');
      this.aiPoint = document.getElementById('ai-point');

      this.feedbackPill = document.getElementById('shot-feedback-pill');
      this.announcementBanner = document.getElementById('announcement-banner');
      this.radarSpeed = document.getElementById('radar-speed');
      this.radarType = document.getElementById('radar-type');
      this.powerBar = document.getElementById('power-charge-bar');
      this.cameraBadge = document.getElementById('camera-mode-badge');

      this.locationsModal = document.getElementById('locations-modal');
      this.statsModal = document.getElementById('stats-modal');
      this.helpModal = document.getElementById('help-modal');

      this.statsPlayerAces = document.getElementById('stats-player-aces');
      this.statsAiAces = document.getElementById('stats-ai-aces');
      this.statsPlayerWinners = document.getElementById('stats-player-winners');
      this.statsAiWinners = document.getElementById('stats-ai-winners');
      this.statsPlayerErrors = document.getElementById('stats-player-errors');
      this.statsAiErrors = document.getElementById('stats-ai-errors');
      this.statsLongestRally = document.getElementById('stats-longest-rally');
      this.btnInvertControls = document.getElementById('btn-invert-controls');
    }

    bindEvents() {
      // Top bar action buttons
      const btnFreelook = document.getElementById('btn-freelook');
      if (btnFreelook) {
        btnFreelook.onclick = (e) => {
          e.stopPropagation();
          if (this.callbacks.onToggleFreeLook) this.callbacks.onToggleFreeLook();
        };
      }

      const btnLoc = document.getElementById('btn-locations');
      if (btnLoc) btnLoc.onclick = () => this.openModal(this.locationsModal);

      const btnStats = document.getElementById('btn-stats');
      if (btnStats) btnStats.onclick = () => this.openModal(this.statsModal);

      const btnHelp = document.getElementById('btn-help');
      if (btnHelp) btnHelp.onclick = () => this.openModal(this.helpModal);

      const btnRestart = document.getElementById('btn-restart');
      if (btnRestart) btnRestart.onclick = () => {
        if (this.callbacks.onRestart) this.callbacks.onRestart();
      };

      const badge = document.getElementById('tournament-badge-btn');
      if (badge) badge.onclick = () => this.openModal(this.locationsModal);

      // 1-Click Quick Venue Switcher Buttons
      document.querySelectorAll('.venue-pill-btn').forEach(pill => {
        pill.onclick = (e) => {
          e.stopPropagation();
          const locId = pill.dataset.loc;
          document.querySelectorAll('.venue-pill-btn').forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          if (this.callbacks.onLocationChange) this.callbacks.onLocationChange(locId);
        };
      });

      // Bulletproof Capture-Phase Document Click Listener for All Modals
      document.addEventListener('click', (e) => {
        const closeBtn = e.target.closest('#close-locations-btn, #footer-close-locations-btn, #close-stats-btn, #footer-close-stats-btn, #close-help-btn, #footer-close-help-btn, .modal-close-btn, .modal-footer-close-btn');
        if (closeBtn) {
          e.preventDefault();
          e.stopPropagation();
          const modal = closeBtn.closest('.modal-backdrop');
          this.closeModal(modal);
          return;
        }

        if (e.target.classList && e.target.classList.contains('modal-backdrop') && e.target.classList.contains('open')) {
          e.preventDefault();
          e.stopPropagation();
          this.closeModal(e.target);
        }
      }, true);

      document.addEventListener('pointerdown', (e) => {
        const closeBtn = e.target.closest('#close-locations-btn, #footer-close-locations-btn, #close-stats-btn, #footer-close-stats-btn, #close-help-btn, #footer-close-help-btn, .modal-close-btn, .modal-footer-close-btn');
        if (closeBtn) {
          e.stopPropagation();
        }
      }, true);

      // Direct explicit modal closer bindings for all buttons & crosses
      const setupModalCloser = (btnId, modalEl) => {
        const btn = document.getElementById(btnId);
        if (btn) {
          btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.closeModal(modalEl);
          };
          btn.onpointerdown = (e) => e.stopPropagation();
        }
      };

      setupModalCloser('close-locations-btn', this.locationsModal);
      setupModalCloser('footer-close-locations-btn', this.locationsModal);
      setupModalCloser('close-stats-btn', this.statsModal);
      setupModalCloser('footer-close-stats-btn', this.statsModal);
      setupModalCloser('close-help-btn', this.helpModal);
      setupModalCloser('footer-close-help-btn', this.helpModal);

      // Generic fallback for any class-based close buttons
      document.querySelectorAll('.modal-close-btn, .modal-footer-close-btn').forEach(btn => {
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const modal = btn.closest('.modal-backdrop');
          this.closeModal(modal);
        };
        btn.onpointerdown = (e) => e.stopPropagation();
      });

      // Close modal on backdrop click
      document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
        backdrop.onclick = (e) => {
          if (e.target === backdrop) {
            e.preventDefault();
            e.stopPropagation();
            this.closeModal(backdrop);
          }
        };
        backdrop.onpointerdown = (e) => {
          if (e.target === backdrop) {
            e.stopPropagation();
          }
        };
      });

      // Escape key closes all open modals
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeModal();
        }
      });

      // Camera badge click
      if (this.cameraBadge) {
        this.cameraBadge.onclick = () => {
          if (this.callbacks.onCycleCamera) this.callbacks.onCycleCamera();
        };
      }

      // Difficulty selector buttons
      document.querySelectorAll('.btn-diff').forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll('.btn-diff').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const diff = btn.dataset.diff;
          if (this.callbacks.onDifficultyChange) this.callbacks.onDifficultyChange(diff);
        };
      });

      // Optional Control Invert Button
      if (this.btnInvertControls) {
        this.btnInvertControls.onclick = () => {
          this.invertControls = !this.invertControls;
          this.btnInvertControls.textContent = `Invert Controls: ${this.invertControls ? 'ON' : 'OFF'}`;
          this.btnInvertControls.classList.toggle('active', this.invertControls);
          this.showAnnouncement(`CONTROLS: ${this.invertControls ? 'INVERTED' : 'NORMAL'}`, 1500);
        };
      }

      // Audio toggle button
      const audioBtn = document.getElementById('btn-audio');
      let isMuted = false;
      if (audioBtn) {
        audioBtn.onclick = () => {
          isMuted = !isMuted;
          audioBtn.style.opacity = isMuted ? '0.4' : '1';
          if (this.callbacks.onAudioToggle) this.callbacks.onAudioToggle(isMuted);
        };
      }
    }

    openModal(modal) {
      document.querySelectorAll('.modal-backdrop').forEach(m => {
        m.classList.remove('open');
        m.style.display = 'none';
      });
      if (modal) {
        modal.style.display = 'flex';
        void modal.offsetWidth;
        modal.classList.add('open');
      }
    }

    closeModal(modal) {
      if (modal) {
        modal.classList.remove('open');
        modal.style.display = 'none';
      } else {
        document.querySelectorAll('.modal-backdrop').forEach(m => {
          m.classList.remove('open');
          m.style.display = 'none';
        });
      }
    }

    renderLocationCards() {
      const grid = document.getElementById('location-grid');
      if (!grid) return;

      grid.innerHTML = '';
      Object.values(CourtSurfaces).forEach(loc => {
        const card = document.createElement('div');
        card.className = `location-card ${loc.id === 'NEW_YORK' ? 'selected' : ''}`;
        card.dataset.locId = loc.id;

        card.innerHTML = `
          <div class="location-header">
            <span class="location-name">${loc.name}</span>
          </div>
          <div class="location-landmark">${loc.landmark}</div>
          <div class="location-surface-tag">${loc.surfaceType}</div>
          <div class="location-description">${loc.description}</div>
          <div class="surface-physics-stats">
            <div>BOUNCE: ${Math.round(loc.restitution * 100)}%</div>
            <div>FRICTION: ${Math.round(loc.friction * 100)}%</div>
          </div>
        `;

        card.onclick = (e) => {
          e.stopPropagation();
          document.querySelectorAll('.location-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          if (this.callbacks.onLocationChange) this.callbacks.onLocationChange(loc.id);
          this.closeModal(this.locationsModal);
        };

        grid.appendChild(card);
      });
    }

    updateScoreboard(data) {
      if (!this.playerRow || !this.aiRow) return;

      if (data.server === 'player') {
        this.playerRow.classList.add('serving');
        this.aiRow.classList.remove('serving');
      } else {
        this.aiRow.classList.add('serving');
        this.playerRow.classList.remove('serving');
      }

      if (this.playerSet1) this.playerSet1.textContent = data.games[0];
      if (this.aiSet1) this.aiSet1.textContent = data.games[1];

      if (this.playerPoint) {
        this.playerPoint.textContent = data.pointDisplay[0];
        this.playerPoint.className = `game-point ${data.pointDisplay[0] === 'AD' ? 'advantage' : ''}`;
      }
      if (this.aiPoint) {
        this.aiPoint.textContent = data.pointDisplay[1];
        this.aiPoint.className = `game-point ${data.pointDisplay[1] === 'AD' ? 'advantage' : ''}`;
      }

      if (data.stats) {
        if (this.statsPlayerAces) this.statsPlayerAces.textContent = data.stats.player.aces;
        if (this.statsAiAces) this.statsAiAces.textContent = data.stats.ai.aces;
        if (this.statsPlayerWinners) this.statsPlayerWinners.textContent = data.stats.player.winners;
        if (this.statsAiWinners) this.statsAiWinners.textContent = data.stats.ai.winners;
        if (this.statsPlayerErrors) this.statsPlayerErrors.textContent = data.stats.player.errors;
        if (this.statsAiErrors) this.statsAiErrors.textContent = data.stats.ai.errors;
        if (this.statsLongestRally) this.statsLongestRally.textContent = `${data.stats.longestRally} SHOTS`;
      }
    }

    updateTournamentVenue(locationObj) {
      if (this.tournamentTitle) this.tournamentTitle.textContent = `${locationObj.name.toUpperCase()} OPEN`;
      if (this.tournamentLocation) this.tournamentLocation.textContent = locationObj.venue;

      document.querySelectorAll('.venue-pill-btn').forEach(pill => {
        if (pill.dataset.loc === locationObj.id) {
          pill.classList.add('active');
        } else {
          pill.classList.remove('active');
        }
      });
    }

    showShotFeedback(timing, shotType) {
      if (!this.feedbackPill) return;
      this.feedbackPill.textContent = `${timing}! ${shotType.toUpperCase()}`;
      this.feedbackPill.className = `shot-feedback-pill visible ${timing.toLowerCase()}`;

      clearTimeout(this.feedbackTimer);
      this.feedbackTimer = setTimeout(() => {
        this.feedbackPill.classList.remove('visible');
      }, 1400);
    }

    showAnnouncement(text, durationMs = 1800) {
      if (!this.announcementBanner) return;
      this.announcementBanner.textContent = text;
      this.announcementBanner.classList.add('visible');

      clearTimeout(this.announcementTimer);
      this.announcementTimer = setTimeout(() => {
        this.announcementBanner.classList.remove('visible');
      }, durationMs);
    }

    updateRadar(speedMph, speedKmh, shotType) {
      if (!this.radarSpeed || !this.radarType) return;
      this.radarSpeed.textContent = Math.round(speedMph);
      this.radarType.textContent = `${shotType} • ${Math.round(speedKmh)} KM/H`;
    }

    updatePowerBar(power01) {
      if (this.powerBar) {
        this.powerBar.style.width = `${Math.min(100, Math.round(power01 * 100))}%`;
      }
    }

    setCameraModeBadge(modeText) {
      if (this.cameraBadge) {
        this.cameraBadge.textContent = `CAM: ${modeText}`;
      }
    }
  }

  // ==========================================
  // 14. MAIN GAME ORCHESTRATOR
  // ==========================================
  class TennisGame {
    constructor() {
      this.gameState = 'SERVE_READY';
      this.stateTimer = 0;
      this.keys = {};
      this.serveTossApexTime = 0;

      this.initGraphics();
      this.initAudio();
      this.initCourt();
      this.initEntities();
      this.initSystems();
      this.initControls();

      this.setupNewPoint();
      this.animate = this.animate.bind(this);
      requestAnimationFrame(this.animate);
    }

    initGraphics() {
      this.container = document.getElementById('canvas-container');
      this.scene = new THREE.Scene();

      this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 400);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.container.appendChild(this.renderer.domElement);

      this.ambientLight = new THREE.AmbientLight(0x64748b, 0.95);
      this.scene.add(this.ambientLight);

      this.sunLight = new THREE.DirectionalLight(0xffedd5, 1.55);
      this.sunLight.position.set(15, 35, -25); // Illuminates northern buildings and stadium grandstands from camera perspective
      this.sunLight.target.position.set(0, 5, 25);
      this.scene.add(this.sunLight.target);
      this.sunLight.castShadow = true;
      this.scene.add(this.sunLight);

      window.addEventListener('resize', () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });
    }

    initAudio() {
      this.audio = new AudioEngine();
    }

    initCourt() {
      this.courtEnv = new CourtEnvironments(this.scene);
      this.netPhysics = new NetPhysics();
    }

    initEntities() {
      this.ball = new Ball(this.scene);
      this.player = new Player(this.scene, false, { name: 'PLAYER 1', country: '🇺🇸' });
      this.ai = new Player(this.scene, true, { name: 'PRO COMPUTER', country: '🇨🇭' });
      this.tennisAI = new TennisAI(this.ai, 'GRAND_SLAM_LEGEND');
    }

    initSystems() {
      this.cameraCtrl = new CameraController(this.camera);
      this.hawkeye = new HawkeyeReview(this.scene);

      this.ui = new UIManager({
        onLocationChange: (locId) => this.switchLocation(locId),
        onDifficultyChange: (diff) => {
          this.tennisAI.configureDifficulty(diff);
          this.ui.showAnnouncement(`DIFFICULTY: ${diff.replace('_', ' ')}`, 1500);
        },
        onToggleFreeLook: () => this.toggleFreeLook(),
        onCycleCamera: () => this.cycleCameraMode(),
        onRestart: () => this.restartGame(),
        onAudioToggle: (muted) => this.audio.setMuted(muted)
      });

      this.scoreSystem = new ScoreSystem(
        (data) => this.ui.updateScoreboard(data),
        (winner) => {
          this.gameState = 'MATCH_OVER';
          this.ui.showAnnouncement(`🏆 MATCH WON BY ${winner}!`, 5000);
          this.audio.speakUmpireCall(`Game, Set, and Match, won by ${winner}`);
          this.audio.playCrowdCheer(1.0);
        }
      );

      this.ui.updateTournamentVenue(this.courtEnv.currentLocation);
      this.scoreSystem.notifyScore();
    }

    toggleFreeLook() {
      const btn = document.getElementById('btn-freelook');
      if (this.cameraCtrl.mode === 'FREE_LOOK') {
        this.cameraCtrl.setMode('BROADCAST');
        this.ui.setCameraModeBadge('BROADCAST');
        if (btn) btn.classList.remove('active');
        this.ui.showAnnouncement('TV BROADCAST VIEW', 1200);
      } else {
        this.cameraCtrl.setMode('FREE_LOOK');
        this.ui.setCameraModeBadge('360° FREE LOOK');
        if (btn) btn.classList.add('active');
        this.ui.showAnnouncement('👁️ 360° FREE LOOK: Drag to rotate • Scroll to zoom', 4000);
      }
    }

    switchLocation(locId) {
      this.courtEnv.loadLocation(locId);
      const loc = this.courtEnv.currentLocation;
      this.ui.updateTournamentVenue(loc);
      this.ui.showAnnouncement(`VENUE: ${loc.name.toUpperCase()}`, 2000);

      this.sunLight.color.setHex(loc.sunLightColor);
      this.sunLight.intensity = loc.sunIntensity;
      this.ambientLight.color.setHex(loc.ambientColor);
      this.ambientLight.intensity = loc.ambientIntensity;
    }

    cycleCameraMode() {
      const modes = ['BROADCAST', 'DYNAMIC_ACTION', 'THIRD_PERSON', 'FIRST_PERSON'];
      const nextIdx = (modes.indexOf(this.cameraCtrl.mode) + 1) % modes.length;
      const newMode = modes[nextIdx];
      this.cameraCtrl.setMode(newMode);
      this.ui.setCameraModeBadge(newMode.replace('_', ' '));
    }

    restartGame() {
      this.scoreSystem.resetMatch();
      this.setupNewPoint();
      this.ui.showAnnouncement('MATCH RESTARTED', 1500);
    }

    initControls() {
      window.addEventListener('keydown', (e) => {
        this.keys[e.code] = true;
        this.keys[e.key] = true;
        if (e.code === 'KeyC' || e.key === 'c' || e.key === 'C') this.cycleCameraMode();

        // Handle Receiver Ready on any key press
        if (this.gameState === 'AI_SERVE_WAITING_FOR_READY') {
          this.triggerPlayerReadyForAIServe();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
        this.keys[e.key] = false;
      });

      window.addEventListener('pointerdown', () => {
        this.audio.initContext();
        if (this.gameState === 'AI_SERVE_WAITING_FOR_READY') {
          this.triggerPlayerReadyForAIServe();
        }
      });
    }

    triggerPlayerReadyForAIServe() {
      if (this.gameState !== 'AI_SERVE_WAITING_FOR_READY') return;
      this.gameState = 'RALLY';
      this.ui.showAnnouncement('RECEIVER READY!', 1000);
      const serveSide = this.scoreSystem.serveSide;
      setTimeout(() => {
        this.tennisAI.startServeRoutine(serveSide, this.ball, (hitData) => this.handleHitEvent(hitData));
      }, 350);
    }

    setupNewPoint() {
      const isPlayerServer = this.scoreSystem.server === 'player';
      const serveSide = this.scoreSystem.serveSide;

      if (isPlayerServer) {
        const serveX = serveSide === 'deuce' ? 2.2 : -2.2;
        this.player.position.set(serveX, 0, -12.5);
        this.player.velocity.set(0, 0, 0);
        this.player.mesh.position.copy(this.player.position);

        const aiReceiverX = serveSide === 'deuce' ? -2.5 : 2.5;
        this.ai.position.set(aiReceiverX, 0, 12.5);
        this.ai.velocity.set(0, 0, 0);
        this.ai.mesh.position.copy(this.ai.position);

        this.ball.reset(serveX + 0.3, 1.2, -12.3);
        this.gameState = 'SERVE_READY';
        this.ui.showAnnouncement(`YOUR SERVE: ${this.scoreSystem.serveCount === 1 ? '1ST SERVE' : '2ND SERVE'} (Press Space)`, 2000);
      } else {
        const receiverX = serveSide === 'deuce' ? -2.5 : 2.5;
        this.player.position.set(receiverX, 0, -12.5);
        this.player.velocity.set(0, 0, 0);
        this.player.mesh.position.copy(this.player.position);

        const aiServeX = serveSide === 'deuce' ? -2.2 : 2.2;
        this.ai.position.set(aiServeX, 0, 12.5);
        this.ai.velocity.set(0, 0, 0);
        this.ai.mesh.position.copy(this.ai.position);

        this.ball.reset(aiServeX + 0.3, 1.2, 12.3);
        this.gameState = 'AI_SERVE_WAITING_FOR_READY';
        this.ui.showAnnouncement(`🎾 COMPUTER SERVING — PRESS ANY KEY OR CLICK TO READY`, 10000);
      }
    }

    handlePlayerInput() {
      if (this.gameState === 'MATCH_OVER' || this.hawkeye.isActive) return;

      // Direct Flipped Horizontal Movement Mapping
      const rawRight = this.keys['ArrowRight'] || this.keys['KeyD'] || this.keys['d'] || this.keys['D'] || this.keys['Right'];
      const rawLeft = this.keys['ArrowLeft'] || this.keys['KeyA'] || this.keys['a'] || this.keys['A'] || this.keys['Left'];
      const isUp = this.keys['ArrowUp'] || this.keys['KeyW'] || this.keys['w'] || this.keys['W'] || this.keys['Up'];
      const isDown = this.keys['ArrowDown'] || this.keys['KeyS'] || this.keys['s'] || this.keys['S'] || this.keys['Down'];

      const move = new THREE.Vector3(0, 0, 0);
      if (rawRight) move.x -= 1;
      if (rawLeft) move.x += 1;
      if (isUp) move.z += 1;
      if (isDown) move.z -= 1;

      if (move.lengthSq() > 0) {
        move.normalize();
        const sprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.keys['Shift'] ? 1.3 : 1.0;
        this.player.velocity.x = move.x * this.player.speed * sprint;
        this.player.velocity.z = move.z * this.player.speed * sprint;
      } else {
        this.player.velocity.x *= 0.65;
        this.player.velocity.z *= 0.65;
      }

      const isTopspin = this.keys['Space'] || this.keys['KeyJ'] || this.keys['j'] || this.keys['J'] || this.keys[' '];
      const isSlice = this.keys['KeyK'] || this.keys['k'] || this.keys['K'];
      const isFlat = this.keys['KeyL'] || this.keys['l'] || this.keys['L'];
      const isLob = this.keys['KeyI'] || this.keys['i'] || this.keys['I'];
      const isDrop = this.keys['KeyO'] || this.keys['o'] || this.keys['O'];

      const anyCharge = isTopspin || isSlice || isFlat || isLob || isDrop;

      if (this.gameState === 'SERVE_READY' && anyCharge) {
        this.gameState = 'SERVE_TOSS';
        this.player.state = 'serve_toss';
        this.player.stateTimer = 0;
        this.ball.position.set(this.player.position.x + 0.25, 1.2, this.player.position.z + 0.3);
        this.ball.velocity.set(0, 5.4, 0);
        this.ball.inPlay = true;
        this.serveTossApexTime = performance.now();
        return;
      }

      if (this.gameState === 'SERVE_TOSS') {
        const timeSince = (performance.now() - this.serveTossApexTime) / 1000;
        const h = this.ball.position.y;

        if (anyCharge && h >= 2.0 && timeSince >= 0.35) {
          this.gameState = 'RALLY';
          this.player.state = 'serve_hit';
          this.player.stateTimer = 0.3;

          const targetX = this.scoreSystem.serveSide === 'deuce' ? 2.2 : -2.2;
          const targetZ = 5.2;

          let shotType = 'serve';
          if (isSlice) shotType = 'slice';
          if (isTopspin) shotType = 'topspin';

          const power = 0.85 + (isFlat ? 0.25 : 0);
          this.player.startSwing(shotType, targetX, targetZ, power);
          this.player.tryHitBall(this.ball, (hitData) => this.handleHitEvent(hitData));
        }
        return;
      }

      if (this.gameState === 'RALLY') {
        if (anyCharge) {
          if (!this.player.isCharging) {
            this.player.isCharging = true;
            this.player.chargeStartTime = performance.now();
          }
          const dur = (performance.now() - this.player.chargeStartTime) / 1000;
          this.ui.updatePowerBar(Math.min(1.0, dur / 0.8));
        } else if (this.player.isCharging) {
          const dur = (performance.now() - this.player.chargeStartTime) / 1000;
          const power = THREE.MathUtils.clamp(0.6 + (dur / 0.8) * 0.5, 0.6, 1.15);
          this.player.isCharging = false;
          this.ui.updatePowerBar(0);

          let aimX = 0;
          let aimZ = 10.5;
          if (rawLeft) aimX = 3.4;
          if (rawRight) aimX = -3.4;
          if (isUp) aimZ = 11.2;
          if (isDown) aimZ = 6.5;

          let shotType = 'topspin';
          if (isSlice) shotType = 'slice';
          if (isFlat) shotType = 'flat';
          if (isLob) shotType = 'lob';
          if (isDrop) shotType = 'dropshot';

          this.player.startSwing(shotType, aimX, aimZ, power);
        }

        if (this.player.state === 'swinging') {
          this.player.tryHitBall(this.ball, (hitData) => this.handleHitEvent(hitData));
        }
      }
    }

    handleHitEvent(hitData) {
      const isPlayer = hitData.player === this.player;

      this.audio.playRacketHit(hitData.player.power, hitData.shotType);

      if (this.ball.speedMph > 95) {
        this.cameraCtrl.shake(0.25);
      }

      this.ui.updateRadar(this.ball.speedMph, this.ball.speedKmh, hitData.shotType);
      if (isPlayer) {
        this.ui.showShotFeedback(hitData.timing, hitData.shotType);
      }

      this.scoreSystem.currentRallyLength++;
    }

    handleBallBounce() {
      const surface = this.courtEnv.currentLocation;
      this.audio.playCourtBounce(surface.surfaceType, this.ball.speedKmh);

      const isServe = this.scoreSystem.currentRallyLength <= 1;
      const landing = this.scoreSystem.checkBallLanding(
        this.ball.position.x,
        this.ball.position.z,
        isServe,
        this.scoreSystem.server
      );

      if (this.ball.bounceCount === 1) {
        if (!landing.inBounds) {
          this.handleOutOrFault(landing);
        }
      }

      if (this.ball.bounceCount >= 2 && this.gameState === 'RALLY') {
        const winner = this.ball.lastHitter || 'player';
        const reason = this.scoreSystem.currentRallyLength <= 1 ? 'ace' : 'winner';
        this.endPoint(winner, reason, `${winner === 'player' ? 'PLAYER' : 'COMPUTER'} WINNER!`);
      }
    }

    handleOutOrFault(landing) {
      if (this.gameState !== 'RALLY' && this.gameState !== 'SERVE_TOSS') return;

      const isServe = this.scoreSystem.currentRallyLength <= 1;

      if (landing.isCloseCall && Math.random() > 0.4) {
        this.gameState = 'HAWKEYE_REVIEW';
        this.hawkeye.startReview(this.ball.position, landing.inBounds, landing.distToLineCm, () => {
          this.resolveFaultOrOut(isServe, landing);
        });
        return;
      }

      this.resolveFaultOrOut(isServe, landing);
    }

    resolveFaultOrOut(isServe, landing) {
      if (isServe) {
        const serverKey = this.scoreSystem.server;
        const result = this.scoreSystem.registerFault(serverKey);

        if (result === 'FAULT') {
          this.ui.showAnnouncement('FAULT! 2ND SERVE', 1500);
          this.audio.speakUmpireCall('Fault');
          this.resetToNextServe();
        } else {
          this.ui.showAnnouncement('DOUBLE FAULT!', 1800);
          this.audio.speakUmpireCall('Double fault');
          this.resetToNextServe();
        }
      } else {
        const errorPlayer = this.ball.lastHitter;
        const winner = errorPlayer === 'player' ? 'ai' : 'player';
        this.endPoint(winner, 'error', 'OUT!');
        this.audio.speakUmpireCall('Out');
      }
    }

    endPoint(winner, reason, announcementText) {
      if (this.gameState === 'POINT_ENDED' || this.gameState === 'MATCH_OVER') return;
      this.gameState = 'POINT_ENDED';
      this.ball.inPlay = false;

      this.scoreSystem.awardPoint(winner, reason);
      this.ui.showAnnouncement(announcementText, 1800);

      if (reason === 'ace' || reason === 'winner') {
        this.audio.playCrowdCheer(0.85);
      }

      setTimeout(() => {
        if (this.gameState !== 'MATCH_OVER') {
          this.setupNewPoint();
        }
      }, 2200);
    }

    resetToNextServe() {
      if (this.gameState === 'POINT_ENDED' || this.gameState === 'MATCH_OVER') return;
      this.gameState = 'POINT_ENDED';
      this.ball.inPlay = false;

      setTimeout(() => {
        if (this.gameState !== 'MATCH_OVER') {
          this.setupNewPoint();
        }
      }, 1800);
    }

    animate() {
      requestAnimationFrame(this.animate);

      const dt = 0.0166;
      const surface = this.courtEnv.currentLocation;

      this.handlePlayerInput();

      if (this.gameState === 'RALLY' || this.tennisAI.tacticalMode === 'serving') {
        this.tennisAI.update(dt, this.ball, this.player, surface, (hitData) => this.handleHitEvent(hitData));
      }

      this.player.update(dt, this.ball);
      this.ai.update(dt, this.ball);

      const prevBounces = this.ball.bounceCount;
      this.ball.update(dt, surface);
      if (this.ball.bounceCount > prevBounces) {
        this.handleBallBounce();
      }

      if (this.ball.inPlay && (this.gameState === 'RALLY' || this.gameState === 'SERVE_TOSS')) {
        const netResult = this.netPhysics.checkNetCollision(this.ball);
        if (netResult.hit) {
          this.audio.playNetTape();
          if (netResult.let) {
            this.ui.showAnnouncement('NET CORD!', 1200);
          } else {
            const errorPlayer = this.ball.lastHitter || 'player';
            const winner = errorPlayer === 'player' ? 'ai' : 'player';
            this.endPoint(winner, 'error', 'NET!');
          }
        }
      }

      if (!this.hawkeye.isActive) {
        this.cameraCtrl.update(dt, this.player, this.ai, this.ball);
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  function init() {
    if (typeof THREE === 'undefined') {
      console.error('Three.js library is required.');
      return;
    }
    window.game = new TennisGame();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
