/**
 * Aerodynamic physics simulation for tennis ball in 3D flight.
 * Implements Runge-Kutta 4th Order (RK4) integration, aerodynamic drag,
 * Magnus effect (spin-induced lift/dip/curve), and surface bounce collisions.
 */

export class Aerodynamics {
  constructor() {
    // Physical constants (Standard ITF tennis ball)
    this.MASS = 0.0577;             // kg
    this.RADIUS = 0.0335;           // meters
    this.AREA = Math.PI * this.RADIUS * this.RADIUS; // ~0.003526 m^2
    this.AIR_DENSITY = 1.225;       // kg/m^3 at sea level, 15°C
    this.GRAVITY = 9.81;            // m/s^2
    this.SPIN_DECAY = 0.12;         // Spin damping per second in air
    this.DRAG_COEFF_BASE = 0.55;    // Felt ball base drag coefficient
    this.LIFT_COEFF_MAX = 0.38;     // Maximum Magnus lift coefficient
  }

  /**
   * Calculates instantaneous acceleration vector [ax, ay, az] given velocity and angular velocity.
   */
  computeAcceleration(vx, vy, vz, wx, wy, wz) {
    const vMag = Math.hypot(vx, vy, vz);
    if (vMag < 0.001) {
      return { ax: 0, ay: -this.GRAVITY, az: 0 };
    }

    const spinMag = Math.hypot(wx, wy, wz);
    const spinParam = spinMag > 0.001 ? (this.RADIUS * spinMag) / vMag : 0;

    // 1. Aerodynamic Drag: F_d = -0.5 * rho * Cd * A * v^2
    const cd = this.DRAG_COEFF_BASE + 0.15 * Math.min(1.0, spinParam);
    const dragMagnitude = 0.5 * this.AIR_DENSITY * cd * this.AREA * (vMag * vMag);
    const fDragX = -dragMagnitude * (vx / vMag);
    const fDragY = -dragMagnitude * (vy / vMag);
    const fDragZ = -dragMagnitude * (vz / vMag);

    // 2. Magnus Effect (Lift/Dip/Side curve): F_m = S * (omega x v)
    let fMagX = 0, fMagY = 0, fMagZ = 0;
    if (spinMag > 0.01) {
      // Cross product (omega x v)
      const crossX = wy * vz - wz * vy;
      const crossY = wz * vx - wx * vz;
      const crossZ = wx * vy - wy * vx;
      const crossMag = Math.hypot(crossX, crossY, crossZ);

      if (crossMag > 0.001) {
        const cl = Math.min(this.LIFT_COEFF_MAX, 0.42 * spinParam);
        const magnusMagnitude = 0.5 * this.AIR_DENSITY * cl * this.AREA * (vMag * vMag);
        fMagX = magnusMagnitude * (crossX / crossMag);
        fMagY = magnusMagnitude * (crossY / crossMag);
        fMagZ = magnusMagnitude * (crossZ / crossMag);
      }
    }

    // 3. Gravity: F_g = [0, -m*g, 0]
    const fGravY = -this.MASS * this.GRAVITY;

    // Total Acceleration: a = (F_drag + F_magnus + F_gravity) / m
    const ax = (fDragX + fMagX) / this.MASS;
    const ay = (fDragY + fMagY + fGravY) / this.MASS;
    const az = (fDragZ + fMagZ) / this.MASS;

    return { ax, ay, az };
  }

  /**
   * Runge-Kutta 4th Order (RK4) integration step for ball trajectory.
   */
  integrate(ball, dt) {
    // Clamp delta time to prevent physics tunneling
    const maxDt = 0.0166;
    let remaining = dt;

    while (remaining > 0) {
      const step = Math.min(remaining, maxDt);
      this.rk4Step(ball, step);
      remaining -= step;
    }

    // Spin decay over time
    const spinDecayFactor = Math.exp(-this.SPIN_DECAY * dt);
    ball.spin.x *= spinDecayFactor;
    ball.spin.y *= spinDecayFactor;
    ball.spin.z *= spinDecayFactor;
  }

  rk4Step(ball, dt) {
    const p = ball.position;
    const v = ball.velocity;
    const s = ball.spin;

    // k1
    const a1 = this.computeAcceleration(v.x, v.y, v.z, s.x, s.y, s.z);

    // k2
    const v2x = v.x + 0.5 * dt * a1.ax;
    const v2y = v.y + 0.5 * dt * a1.ay;
    const v2z = v.z + 0.5 * dt * a1.az;
    const a2 = this.computeAcceleration(v2x, v2y, v2z, s.x, s.y, s.z);

    // k3
    const v3x = v.x + 0.5 * dt * a2.ax;
    const v3y = v.y + 0.5 * dt * a2.ay;
    const v3z = v.z + 0.5 * dt * a2.az;
    const a3 = this.computeAcceleration(v3x, v3y, v3z, s.x, s.y, s.z);

    // k4
    const v4x = v.x + dt * a3.ax;
    const v4y = v.y + dt * a3.ay;
    const v4z = v.z + dt * a3.az;
    const a4 = this.computeAcceleration(v4x, v4y, v4z, s.x, s.y, s.z);

    // Update position and velocity
    p.x += (dt / 6) * (v.x + 2 * (v2x + v3x) + v4x);
    p.y += (dt / 6) * (v.y + 2 * (v2y + v3y) + v4y);
    p.z += (dt / 6) * (v.z + 2 * (v2z + v3z) + v4z);

    v.x += (dt / 6) * (a1.ax + 2 * (a2.ax + a3.ax) + a4.ax);
    v.y += (dt / 6) * (a1.ay + 2 * (a2.ay + a3.ay) + a4.ay);
    v.z += (dt / 6) * (a1.az + 2 * (a2.az + a3.az) + a4.az);
  }

  /**
   * Resolves ball contact and bounce physics with court surface.
   */
  resolveCourtBounce(ball, surface) {
    if (ball.position.y <= this.RADIUS && ball.velocity.y < 0) {
      // Snap position above court plane
      ball.position.y = this.RADIUS;

      // 1. Vertical Restitution
      ball.velocity.y = -ball.velocity.y * surface.restitution;

      // 2. Tangential friction & spin transfer
      // Topspin (positive wx for forward rolling) accelerates the ball forward on bounce
      const spinKickZ = ball.spin.x * this.RADIUS * surface.spinTransfer;
      const spinKickX = -ball.spin.z * this.RADIUS * surface.spinTransfer;

      ball.velocity.z = ball.velocity.z * surface.ballDeceleration + (ball.velocity.z > 0 ? spinKickZ : -spinKickZ);
      ball.velocity.x = ball.velocity.x * (1.0 - surface.friction * 0.4) + spinKickX;

      // Spin dampens & partially reverses after court bite
      ball.spin.x *= 0.45;
      ball.spin.y *= 0.60;
      ball.spin.z *= 0.45;

      ball.bounceCount++;
      return true;
    }
    return false;
  }
}
