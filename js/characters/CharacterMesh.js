import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class CharacterMesh {
  constructor(isAI = false, options = {}) {
    this.isAI = isAI;
    this.primaryColor = options.primaryColor || (isAI ? 0xdc2626 : 0x0284c7); // AI Red vs Player Cyan
    this.secondaryColor = options.secondaryColor || (isAI ? 0x1e293b : 0xf8fafc);
    this.skinColor = options.skinColor || (isAI ? 0xd4a373 : 0xf1c27d);
    this.racketColor = options.racketColor || (isAI ? 0x111827 : 0x0369a1);

    this.group = new THREE.Group();
    this.buildSkeleton();
  }

  buildSkeleton() {
    // Materials
    const skinMat = new THREE.MeshStandardMaterial({ color: this.skinColor, roughness: 0.6 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: this.primaryColor, roughness: 0.7 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: this.secondaryColor, roughness: 0.8 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const racketFrameMat = new THREE.MeshStandardMaterial({ color: this.racketColor, roughness: 0.3, metalness: 0.6 });
    const racketStringMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x271c19, roughness: 0.9 });
    const bandMat = new THREE.MeshStandardMaterial({ color: this.isAI ? 0xffffff : 0xa3e635, roughness: 0.5 });

    // Base Root
    this.root = new THREE.Group();
    this.group.add(this.root);

    // Hips / Pelvis
    this.hips = new THREE.Group();
    this.hips.position.y = 0.95;
    this.root.add(this.hips);

    const pelvisGeo = new THREE.CylinderGeometry(0.18, 0.16, 0.22, 12);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, shortsMat);
    pelvisMesh.castShadow = true;
    this.hips.add(pelvisMesh);

    // Spine / Torso
    this.spine = new THREE.Group();
    this.spine.position.y = 0.12;
    this.hips.add(this.spine);

    const torsoGeo = new THREE.CylinderGeometry(0.23, 0.18, 0.42, 12);
    const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
    torsoMesh.position.y = 0.21;
    torsoMesh.castShadow = true;
    this.spine.add(torsoMesh);

    // Chest / Shoulders
    this.chest = new THREE.Group();
    this.chest.position.y = 0.42;
    this.spine.add(this.chest);

    // Neck & Head
    this.neck = new THREE.Group();
    this.neck.position.y = 0.05;
    this.chest.add(this.neck);

    const headGeo = new THREE.SphereGeometry(0.12, 16, 16);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.position.y = 0.16;
    headMesh.castShadow = true;
    this.neck.add(headMesh);

    // Headband
    const bandGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.04, 16);
    const bandMesh = new THREE.Mesh(bandGeo, bandMat);
    bandMesh.position.y = 0.20;
    this.neck.add(bandMesh);

    // Hair
    const hairGeo = new THREE.SphereGeometry(0.125, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const hairMesh = new THREE.Mesh(hairGeo, hairMat);
    hairMesh.position.y = 0.18;
    this.neck.add(hairMesh);

    // --- ARMS ---
    // Right Arm (Dominant Racquet Arm)
    this.rightShoulder = new THREE.Group();
    this.rightShoulder.position.set(0.26, 0.0, 0);
    this.chest.add(this.rightShoulder);

    const rUpperArmGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.28, 8);
    const rUpperArmMesh = new THREE.Mesh(rUpperArmGeo, skinMat);
    rUpperArmMesh.position.y = -0.14;
    rUpperArmMesh.castShadow = true;
    this.rightShoulder.add(rUpperArmMesh);

    this.rightElbow = new THREE.Group();
    this.rightElbow.position.y = -0.28;
    this.rightShoulder.add(this.rightElbow);

    const rForearmGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.26, 8);
    const rForearmMesh = new THREE.Mesh(rForearmGeo, skinMat);
    rForearmMesh.position.y = -0.13;
    rForearmMesh.castShadow = true;
    this.rightElbow.add(rForearmMesh);

    this.rightHand = new THREE.Group();
    this.rightHand.position.y = -0.26;
    this.rightElbow.add(this.rightHand);

    // Tennis Racquet attached to Right Hand
    this.racketGroup = new THREE.Group();
    this.racketGroup.position.set(0, -0.05, 0.05);
    this.racketGroup.rotation.x = Math.PI / 2;
    this.rightHand.add(this.racketGroup);

    // Racquet Handle
    const handleGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.22, 8);
    const handleMesh = new THREE.Mesh(handleGeo, bandMat);
    handleMesh.position.y = -0.11;
    this.racketGroup.add(handleMesh);

    // Racquet Throat
    const throatGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6);
    const throatMesh = new THREE.Mesh(throatGeo, racketFrameMat);
    throatMesh.position.y = 0.04;
    this.racketGroup.add(throatMesh);

    // Racquet Head (Oval Torus)
    const headFrameGeo = new THREE.TorusGeometry(0.16, 0.014, 8, 24);
    const headFrameMesh = new THREE.Mesh(headFrameGeo, racketFrameMat);
    headFrameMesh.position.y = 0.24;
    headFrameMesh.scale.set(0.8, 1.2, 1);
    headFrameMesh.castShadow = true;
    this.racketGroup.add(headFrameMesh);

    // Strings (Grid plane inside head)
    const stringsGeo = new THREE.PlaneGeometry(0.24, 0.36, 6, 8);
    const stringsMesh = new THREE.Mesh(stringsGeo, racketStringMat);
    stringsMesh.position.y = 0.24;
    this.racketGroup.add(stringsMesh);

    // Left Arm (Support Arm)
    this.leftShoulder = new THREE.Group();
    this.leftShoulder.position.set(-0.26, 0.0, 0);
    this.chest.add(this.leftShoulder);

    const lUpperArmMesh = new THREE.Mesh(rUpperArmGeo, skinMat);
    lUpperArmMesh.position.y = -0.14;
    lUpperArmMesh.castShadow = true;
    this.leftShoulder.add(lUpperArmMesh);

    this.leftElbow = new THREE.Group();
    this.leftElbow.position.y = -0.28;
    this.leftShoulder.add(this.leftElbow);

    const lForearmMesh = new THREE.Mesh(rForearmGeo, skinMat);
    lForearmMesh.position.y = -0.13;
    lForearmMesh.castShadow = true;
    this.leftElbow.add(lForearmMesh);

    this.leftHand = new THREE.Group();
    this.leftHand.position.y = -0.26;
    this.leftElbow.add(this.leftHand);

    // --- LEGS ---
    // Right Leg
    this.rightHipJoint = new THREE.Group();
    this.rightHipJoint.position.set(0.12, -0.1, 0);
    this.hips.add(this.rightHipJoint);

    const thighGeo = new THREE.CylinderGeometry(0.08, 0.065, 0.42, 8);
    const rThighMesh = new THREE.Mesh(thighGeo, shortsMat);
    rThighMesh.position.y = -0.21;
    rThighMesh.castShadow = true;
    this.rightHipJoint.add(rThighMesh);

    this.rightKnee = new THREE.Group();
    this.rightKnee.position.y = -0.42;
    this.rightHipJoint.add(this.rightKnee);

    const shinGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.42, 8);
    const rShinMesh = new THREE.Mesh(shinGeo, skinMat);
    rShinMesh.position.y = -0.21;
    rShinMesh.castShadow = true;
    this.rightKnee.add(rShinMesh);

    const rShoeGeo = new THREE.BoxGeometry(0.11, 0.08, 0.24);
    const rShoeMesh = new THREE.Mesh(rShoeGeo, shoeMat);
    rShoeMesh.position.set(0, -0.44, 0.04);
    rShoeMesh.castShadow = true;
    this.rightKnee.add(rShoeMesh);

    // Left Leg
    this.leftHipJoint = new THREE.Group();
    this.leftHipJoint.position.set(-0.12, -0.1, 0);
    this.hips.add(this.leftHipJoint);

    const lThighMesh = new THREE.Mesh(thighGeo, shortsMat);
    lThighMesh.position.y = -0.21;
    lThighMesh.castShadow = true;
    this.leftHipJoint.add(lThighMesh);

    this.leftKnee = new THREE.Group();
    this.leftKnee.position.y = -0.42;
    this.leftHipJoint.add(this.leftKnee);

    const lShinMesh = new THREE.Mesh(shinGeo, skinMat);
    lShinMesh.position.y = -0.21;
    lShinMesh.castShadow = true;
    this.leftKnee.add(lShinMesh);

    const lShoeMesh = new THREE.Mesh(rShoeGeo, shoeMat);
    lShoeMesh.position.set(0, -0.44, 0.04);
    lShoeMesh.castShadow = true;
    this.leftKnee.add(lShoeMesh);
  }

  /**
   * Resets all joint angles to natural athletic ready stance.
   */
  resetPose() {
    this.hips.position.y = 0.95;
    this.spine.rotation.set(0.1, 0, 0);
    this.chest.rotation.set(0, 0, 0);
    this.neck.rotation.set(-0.1, 0, 0);

    // Arms ready holding racket
    this.rightShoulder.rotation.set(0.6, -0.3, 0.4);
    this.rightElbow.rotation.set(-1.2, 0, 0.5);
    this.leftShoulder.rotation.set(0.4, 0.4, -0.3);
    this.leftElbow.rotation.set(-1.0, 0, -0.4);

    // Knees slightly bent for readiness
    this.rightHipJoint.rotation.set(-0.2, 0, 0.1);
    this.rightKnee.rotation.set(0.4, 0, 0);
    this.leftHipJoint.rotation.set(-0.2, 0, -0.1);
    this.leftKnee.rotation.set(0.4, 0, 0);
  }
}
