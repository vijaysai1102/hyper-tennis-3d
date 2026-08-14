import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class NetPhysics {
  constructor() {
    // Official ITF Tennis Net Specifications
    this.CENTER_HEIGHT = 0.914; // 36 inches at center strap
    this.POST_HEIGHT = 1.070;   // 42 inches at net posts
    this.POST_X = 6.40;         // Half-width to net posts (meters)
    this.TAPE_THICKNESS = 0.05; // White cord tape thickness
  }

  /**
   * Returns exact net height at any given lateral X position across the court.
   */
  getNetHeight(x) {
    const clampedX = Math.min(Math.abs(x), this.POST_X);
    const curveRatio = (clampedX / this.POST_X) ** 2;
    return this.CENTER_HEIGHT + (this.POST_HEIGHT - this.CENTER_HEIGHT) * curveRatio;
  }

  /**
   * Checks and resolves ball collision with net mesh and top white tape.
   */
  checkNetCollision(ball) {
    const prevZ = ball.position.z - ball.velocity.z * 0.016;
    const currZ = ball.position.z;

    // Check if ball crossed net plane at Z = 0
    const crossedNet = (prevZ < 0 && currZ >= 0) || (prevZ > 0 && currZ <= 0) || Math.abs(currZ) < 0.12;

    if (crossedNet && Math.abs(ball.position.x) <= this.POST_X + 0.2) {
      const netHeight = this.getNetHeight(ball.position.x);
      const ballBottom = ball.position.y - ball.radius;
      const ballTop = ball.position.y + ball.radius;

      // 1. Ball clearly cleared above net
      if (ballBottom > netHeight) {
        return { hit: false };
      }

      // 2. Ball clipped the top tape cord (Dynamic Tape Deflection / Let)
      if (ballTop >= netHeight - 0.04 && ballBottom <= netHeight + 0.03) {
        // Damping forward momentum and slight upward pop
        ball.velocity.z *= 0.55;
        ball.velocity.y = Math.max(1.5, Math.abs(ball.velocity.y) * 0.8 + 1.2);
        ball.velocity.x *= 0.8;
        // Random spin perturbation
        ball.spin.x *= 0.3;
        ball.spin.y += (Math.random() - 0.5) * 10;

        return { hit: true, type: 'tape', let: true };
      }

      // 3. Direct Net Mesh Hit (Stops forward progress, drops down)
      if (ballTop < netHeight - 0.04) {
        ball.position.z = Math.sign(ball.position.z || 1) * 0.08;
        ball.velocity.z = -ball.velocity.z * 0.12; // Tiny rebound off mesh
        ball.velocity.x *= 0.15;
        ball.velocity.y = Math.min(ball.velocity.y, 0) - 1.0; // Drops to court
        ball.spin.set(0, 0, 0);

        return { hit: true, type: 'mesh', let: false };
      }
    }

    return { hit: false };
  }
}
