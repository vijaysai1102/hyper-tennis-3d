import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { Aerodynamics } from './Aerodynamics.js';

export class Ball {
  constructor(scene) {
    this.scene = scene;
    this.aero = new Aerodynamics();

    // State vectors
    this.position = new THREE.Vector3(0, 1.2, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.spin = new THREE.Vector3(0, 0, 0); // Angular velocity in rad/s: x = topspin/backspin, y = sidespin, z = curve

    this.radius = this.aero.RADIUS; // 0.0335m
    this.inPlay = false;
    this.lastHitter = null; // 'player' | 'ai'
    this.bounceCount = 0;
    this.lastBouncePos = new THREE.Vector3();
    this.bounceHistory = [];
    this.shotType = 'flat'; // 'flat' | 'topspin' | 'slice' | 'lob' | 'dropshot' | 'serve'
    this.speedKmh = 0;
    this.speedMph = 0;

    this.createMesh();
    this.createShadow();
    this.createTrail();
  }

  createMesh() {
    // Canvas texture for standard optic yellow felt tennis ball with curved white seams
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Base yellow-green felt
    ctx.fillStyle = '#ccff00';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle felt texture noise
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
    }

    // Classic tennis seam curves
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(128, 128, 100, 70, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(384, 128, 100, 70, 0, 0, Math.PI * 2);
    ctx.stroke();

    const ballTexture = new THREE.CanvasTexture(canvas);
    ballTexture.wrapS = THREE.RepeatWrapping;
    ballTexture.wrapT = THREE.RepeatWrapping;

    const geometry = new THREE.SphereGeometry(this.radius, 32, 24);
    const material = new THREE.MeshStandardMaterial({
      map: ballTexture,
      roughness: 0.85,
      metalness: 0.05,
      emissive: 0x223300,
      emissiveIntensity: 0.1
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = false;
    this.scene.add(this.mesh);
  }

  createShadow() {
    // Ground shadow circle that scales and fades with ball height
    const shadowGeo = new THREE.PlaneGeometry(this.radius * 2.8, this.radius * 2.8);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const sCtx = shadowCanvas.getContext('2d');

    const grad = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.65)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.3)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 64, 64);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false
    });

    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.005;
    this.scene.add(this.shadowMesh);
  }

  createTrail() {
    // Dynamic trajectory ribbon
    this.maxTrailPoints = 20;
    this.trailPoints = [];
    for (let i = 0; i < this.maxTrailPoints; i++) {
      this.trailPoints.push(new THREE.Vector3(0, 1, 0));
    }

    const trailGeo = new THREE.BufferGeometry().setFromPoints(this.trailPoints);
    this.trailMaterial = new THREE.LineBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.6,
      linewidth: 2
    });

    this.trailLine = new THREE.Line(trailGeo, this.trailMaterial);
    this.trailLine.frustumCulled = false;
    this.scene.add(this.trailLine);
  }

  update(dt, surface) {
    if (!this.inPlay) {
      this.syncMeshPosition();
      return;
    }

    // 1. Aerodynamics step (Drag + Magnus + Gravity + Spin Decay)
    this.aero.integrate(this, dt);

    // 2. Compute current speeds
    const speedMs = this.velocity.length();
    this.speedKmh = speedMs * 3.6;
    this.speedMph = speedMs * 2.23694;

    // 3. Court Surface Bounce Collision
    const bounced = this.aero.resolveCourtBounce(this, surface);
    if (bounced) {
      this.lastBouncePos.copy(this.position);
      this.bounceHistory.push({
        pos: this.position.clone(),
        speedKmh: this.speedKmh,
        time: performance.now()
      });
    }

    // 4. Ball Visual Rotation (spin visualization)
    const spinSpeed = this.spin.length();
    if (spinSpeed > 0.1) {
      this.mesh.rotation.x += this.spin.x * dt;
      this.mesh.rotation.y += this.spin.y * dt;
      this.mesh.rotation.z += this.spin.z * dt;
    }

    // 5. Update Trail and Mesh
    this.syncMeshPosition();
    this.updateTrail();
    this.updateShadow();
  }

  syncMeshPosition() {
    this.mesh.position.copy(this.position);
  }

  updateShadow() {
    this.shadowMesh.position.x = this.position.x;
    this.shadowMesh.position.z = this.position.z;
    // Scale shadow with height
    const heightFactor = Math.max(0.1, 1.0 - this.position.y * 0.15);
    this.shadowMesh.scale.set(heightFactor, heightFactor, 1);
    this.shadowMesh.material.opacity = Math.max(0.08, 0.65 * heightFactor);
  }

  updateTrail() {
    this.trailPoints.unshift(this.position.clone());
    if (this.trailPoints.length > this.maxTrailPoints) {
      this.trailPoints.pop();
    }
    this.trailLine.geometry.setFromPoints(this.trailPoints);

    // Color trail based on spin type
    if (this.shotType === 'topspin') {
      this.trailMaterial.color.setHex(0xf97316); // Bright orange
    } else if (this.shotType === 'slice') {
      this.trailMaterial.color.setHex(0x38bdf8); // Ice blue
    } else if (this.shotType === 'dropshot') {
      this.trailMaterial.color.setHex(0xa855f7); // Purple
    } else {
      this.trailMaterial.color.setHex(0xfacc15); // Neon yellow
    }
  }

  reset(x = 0, y = 1.0, z = -12.0) {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.spin.set(0, 0, 0);
    this.inPlay = false;
    this.bounceCount = 0;
    this.lastHitter = null;
    this.bounceHistory = [];
    for (let i = 0; i < this.maxTrailPoints; i++) {
      this.trailPoints[i].copy(this.position);
    }
    this.syncMeshPosition();
    this.updateShadow();
  }

  /**
   * Fast forward-trajectory simulation for AI prediction and Hawk-Eye review.
   */
  predictTrajectory(maxTime = 2.0, timeStep = 0.02, surface) {
    const trajectory = [];
    const simPos = this.position.clone();
    const simVel = this.velocity.clone();
    const simSpin = this.spin.clone();
    let simBounceCount = this.bounceCount;

    const dummyBall = {
      position: simPos,
      velocity: simVel,
      spin: simSpin,
      bounceCount: simBounceCount
    };

    let t = 0;
    while (t < maxTime) {
      this.aero.integrate(dummyBall, timeStep);
      const bounced = this.aero.resolveCourtBounce(dummyBall, surface);

      trajectory.push({
        time: t,
        position: dummyBall.position.clone(),
        velocity: dummyBall.velocity.clone(),
        bounced: bounced,
        bounceCount: dummyBall.bounceCount
      });

      if (dummyBall.bounceCount >= 2) break; // End after double bounce
      t += timeStep;
    }

    return trajectory;
  }
}
