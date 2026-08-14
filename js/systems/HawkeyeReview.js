import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class HawkeyeReview {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.isActive = false;

    this.createReviewMesh();
  }

  createReviewMesh() {
    // 3D Ball Impact Mark (Felt deformation oval on court)
    const markGeo = new THREE.RingGeometry(0.01, 0.055, 32);
    const markMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0
    });

    this.impactMesh = new THREE.Mesh(markGeo, markMat);
    this.impactMesh.rotation.x = -Math.PI / 2;
    this.impactMesh.position.y = 0.006;
    this.scene.add(this.impactMesh);
  }

  startReview(bouncePos, inBounds, distCm, onCompleteCallback) {
    this.isActive = true;

    // Show impact mark at bounce position
    this.impactMesh.position.x = bouncePos.x;
    this.impactMesh.position.z = bouncePos.z;
    this.impactMesh.material.color.setHex(inBounds ? 0xa3e635 : 0xef4444);
    this.impactMesh.material.opacity = 0.9;

    // Position camera for cinematic overhead Hawk-Eye line review angle
    const targetCamPos = new THREE.Vector3(
      bouncePos.x + (bouncePos.x > 0 ? 1.5 : -1.5),
      2.2,
      bouncePos.z + (bouncePos.z > 0 ? 1.5 : -1.5)
    );

    // Trigger UI Overlay
    const hawkeyeOverlay = document.getElementById('hawkeye-overlay');
    const decisionEl = document.getElementById('hawkeye-decision');
    const distanceEl = document.getElementById('hawkeye-distance');

    if (hawkeyeOverlay && decisionEl && distanceEl) {
      decisionEl.textContent = inBounds ? 'IN' : 'OUT';
      decisionEl.className = `hawkeye-decision ${inBounds ? 'in' : 'out'}`;
      distanceEl.textContent = `${distCm} CM ${inBounds ? 'INSIDE' : 'OUTSIDE'} LINE`;
      hawkeyeOverlay.classList.add('active');
    }

    // Auto-complete review after 2.8 seconds
    setTimeout(() => {
      this.impactMesh.material.opacity = 0;
      if (hawkeyeOverlay) hawkeyeOverlay.classList.remove('active');
      this.isActive = false;
      if (onCompleteCallback) onCompleteCallback();
    }, 2800);
  }
}
