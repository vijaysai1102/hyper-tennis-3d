import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class CameraController {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'BROADCAST'; // 'BROADCAST' | 'DYNAMIC_ACTION' | 'THIRD_PERSON' | 'FIRST_PERSON'

    this.currentPos = new THREE.Vector3(0, 7.5, -22.0);
    this.currentLookAt = new THREE.Vector3(0, 1.0, 0);

    this.shakeIntensity = 0;
  }

  setMode(newMode) {
    this.mode = newMode;
  }

  shake(amount = 0.3) {
    this.shakeIntensity = Math.min(1.0, this.shakeIntensity + amount);
  }

  update(dt, player, ai, ball) {
    const targetPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();

    switch (this.mode) {
      case 'BROADCAST': {
        // High TV Broadcast position behind player court
        const ballZFactor = ball.inPlay ? ball.position.z * 0.15 : 0;
        const ballXFactor = ball.inPlay ? ball.position.x * 0.25 : 0;

        targetPos.set(ballXFactor, 8.2 + Math.abs(ballZFactor) * 0.3, -22.5);
        targetLook.set(ball.position.x * 0.4, 0.8, ball.position.z * 0.3);
        break;
      }

      case 'DYNAMIC_ACTION': {
        // Dynamic chase follow cam
        const pPos = player.position;
        targetPos.set(pPos.x * 0.6, 3.8, pPos.z - 6.5);
        targetLook.set(ball.inPlay ? ball.position.x * 0.5 : 0, 1.2, ball.inPlay ? ball.position.z * 0.7 : 4.0);
        break;
      }

      case 'THIRD_PERSON': {
        // Over-the-shoulder
        const pPos = player.position;
        targetPos.set(pPos.x + 0.5, 2.2, pPos.z - 3.2);
        targetLook.set(pPos.x, 1.4, pPos.z + 10.0);
        break;
      }

      case 'FIRST_PERSON': {
        // First Person Player Eye Level
        const pPos = player.position;
        targetPos.set(pPos.x, 1.7, pPos.z + 0.1);
        targetLook.set(ball.inPlay ? ball.position.x : 0, 1.4, ball.inPlay ? ball.position.z : 12.0);
        break;
      }
    }

    // Smooth Lerp
    const lerpSpeed = Math.min(1.0, dt * 6.5);
    this.currentPos.lerp(targetPos, lerpSpeed);
    this.currentLookAt.lerp(targetLook, lerpSpeed);

    // Apply Camera Shake
    if (this.shakeIntensity > 0.01) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 0.4;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 0.4;
      this.camera.position.set(this.currentPos.x + sx, this.currentPos.y + sy, this.currentPos.z);
      this.shakeIntensity *= Math.exp(-dt * 6.0);
    } else {
      this.camera.position.copy(this.currentPos);
      this.shakeIntensity = 0;
    }

    this.camera.lookAt(this.currentLookAt);
  }
}
