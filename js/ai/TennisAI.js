import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class TennisAI {
  constructor(aiPlayer, difficulty = 'GRAND_SLAM_LEGEND') {
    this.ai = aiPlayer;
    this.difficulty = difficulty;

    // AI Settings based on difficulty level
    this.configureDifficulty(difficulty);

    // AI Strategic state
    this.predictedIntercept = new THREE.Vector3(0, 0, 12.0);
    this.hasTargetIntercept = false;
    this.reactionTimer = 0;
    this.lastDecisionTime = 0;
    this.tacticalMode = 'baseline_rally'; // 'baseline_rally' | 'attacking_net' | 'recovering' | 'serving'
  }

  configureDifficulty(level) {
    this.difficulty = level;
    switch (level) {
      case 'CLUB_PRO':
        this.reactionDelay = 0.18;    // Reaction lag in seconds
        this.predictionError = 0.45;   // Target coordinate inaccuracy (meters)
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
        this.reactionDelay = 0.04;    // Lightning Novak/Roger anticipation
        this.predictionError = 0.05;
        this.powerVariance = 0.03;
        this.shotQualityFactor = 1.05;
        break;
    }
  }

  update(dt, ball, humanPlayer, surface, onHitCallback) {
    this.reactionTimer += dt;

    // 1. Serving State
    if (this.tacticalMode === 'serving') {
      this.handleAIServe(ball, onHitCallback);
      return;
    }

    // 2. Ball is heading towards AI (+Z direction)
    if (ball.inPlay && ball.velocity.z > 0.5) {
      if (this.reactionTimer >= this.reactionDelay) {
        this.calculateOptimalIntercept(ball, surface);
      }

      if (this.hasTargetIntercept) {
        // Move towards intercept point
        this.ai.targetPos.x = this.predictedIntercept.x;
        this.ai.targetPos.z = this.predictedIntercept.z;

        // Check if ball is in hitting window
        const distToBall = Math.hypot(ball.position.x - this.ai.position.x, ball.position.z - this.ai.position.z);
        const ballHeight = ball.position.y;

        // Trigger swing when ball is approaching strike zone
        if (distToBall < 2.0 && ballHeight > 0.3 && ballHeight < 2.8 && ball.position.z > 8.0) {
          if (this.ai.state !== 'swinging' && !this.ai.hasHitThisSwing) {
            this.chooseStrategicShot(ball, humanPlayer);
            this.ai.startSwing(this.selectedShotType, this.selectedTarget.x, this.selectedTarget.z, this.selectedPower);
          }
        }
      }
    } else {
      // 3. Ball is heading towards Player side (-Z): AI recovers to baseline center
      this.hasTargetIntercept = false;
      this.recoverCourtPosition(humanPlayer);
    }

    // Attempt hit resolution
    if (this.ai.state === 'swinging') {
      this.ai.tryHitBall(ball, onHitCallback);
    }
  }

  /**
   * Runs physics forward trajectory prediction to find exact post-bounce strike coordinate.
   */
  calculateOptimalIntercept(ball, surface) {
    const trajectory = ball.predictTrajectory(2.2, 0.02, surface);
    let bestPoint = null;

    for (let i = 0; i < trajectory.length; i++) {
      const step = trajectory[i];
      // Find point after bounce where ball is in comfortable hitting height (0.7m to 1.3m) on AI's side (Z > 5)
      if (step.bounceCount >= 1 && step.position.z > 7.0 && step.position.y >= 0.65 && step.position.y <= 1.4) {
        bestPoint = step.position.clone();
        break;
      }
    }

    if (!bestPoint && trajectory.length > 0) {
      // Fallback: take latest point in AI court
      for (let i = trajectory.length - 1; i >= 0; i--) {
        if (trajectory[i].position.z > 6.0) {
          bestPoint = trajectory[i].position.clone();
          break;
        }
      }
    }

    if (bestPoint) {
      // Add slight difficulty-dependent error
      const errX = (Math.random() - 0.5) * this.predictionError;
      const errZ = (Math.random() - 0.5) * this.predictionError * 0.5;

      // Position AI slightly behind the ball impact point to strike cleanly
      this.predictedIntercept.set(
        THREE.MathUtils.clamp(bestPoint.x + errX, -6.0, 6.0),
        0,
        THREE.MathUtils.clamp(bestPoint.z + 0.5 + errZ, 8.5, 14.5)
      );
      this.hasTargetIntercept = true;
    }
  }

  /**
   * Tactical positioning recovery: Centers itself and covers open angles.
   */
  recoverCourtPosition(humanPlayer) {
    // Ideal baseline recovery center
    const idealZ = 12.0;
    // Slight shift opposite to human player's extreme angle to bisect return cone
    const bisectX = humanPlayer ? -humanPlayer.position.x * 0.25 : 0;

    this.ai.targetPos.x = THREE.MathUtils.clamp(bisectX, -2.5, 2.5);
    this.ai.targetPos.z = idealZ;
  }

  /**
   * High-IQ shot selection: Explores open court, player depth, and shot variations.
   */
  chooseStrategicShot(ball, humanPlayer) {
    const pPos = humanPlayer.position;
    const rnd = Math.random();

    // Default target: Deep into opponent court (-Z)
    let targetX = 0;
    let targetZ = -10.5; // Near player baseline
    let shotType = 'topspin';
    let power = 0.85 * this.shotQualityFactor;

    // 1. Exploit human court positioning (Crosscourt / Down-the-line)
    if (pPos.x > 1.2) {
      // Human is on right side -> target left corner
      targetX = -3.2 + (Math.random() - 0.5) * 0.4;
      targetZ = -10.8;
      shotType = rnd > 0.35 ? 'topspin' : 'flat';
      power = 0.92 * this.shotQualityFactor;
    } else if (pPos.x < -1.2) {
      // Human is on left side -> target right corner
      targetX = 3.2 + (Math.random() - 0.5) * 0.4;
      targetZ = -10.8;
      shotType = rnd > 0.35 ? 'topspin' : 'flat';
      power = 0.92 * this.shotQualityFactor;
    } else {
      // Human is centered -> alternate sharp angles or deep heavy topspin
      targetX = (rnd > 0.5 ? 3.0 : -3.0) + (Math.random() - 0.5) * 0.5;
      targetZ = -10.5;
      shotType = rnd > 0.25 ? 'topspin' : 'slice';
    }

    // 2. Exploit depth (Drop shot vs Passing shot)
    if (pPos.z < -14.5 && rnd < 0.20 && this.difficulty === 'GRAND_SLAM_LEGEND') {
      // Human is camped way behind baseline -> sneaky drop shot!
      shotType = 'dropshot';
      targetX = (rnd > 0.5 ? 2.2 : -2.2);
      targetZ = -3.5;
      power = 0.6;
    } else if (pPos.z > -6.5) {
      // Human approached net -> Topspin Lob or fast flat drive passing shot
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

  /**
   * Handles AI Serve execution.
   */
  startServeRoutine(serveSide, ball, onHitCallback) {
    this.tacticalMode = 'serving';
    // Position AI at baseline for serve (Deuce court vs Ad court)
    const serveX = serveSide === 'deuce' ? 2.0 : -2.0;
    this.ai.position.set(serveX, 0, 12.5);
    this.ai.targetPos.copy(this.ai.position);
    this.ai.mesh.position.copy(this.ai.position);

    // Ball held in hand
    ball.reset(serveX + 0.3, 1.2, 12.3);

    // Start serve animation sequence
    this.ai.state = 'serve_toss';
    this.ai.stateTimer = 0;

    // Simulate ball toss upward
    setTimeout(() => {
      if (this.tacticalMode === 'serving') {
        ball.position.set(serveX + 0.3, 1.3, 12.2);
        ball.velocity.set(0, 5.2, 0); // Toss apex ~2.8m
        ball.inPlay = true;

        // Strike at apex
        setTimeout(() => {
          if (this.tacticalMode === 'serving') {
            this.ai.state = 'serve_hit';
            this.ai.stateTimer = 0.4;

            // Target service box
            const targetBoxX = serveSide === 'deuce' ? -2.2 : 2.2;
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
