import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { StadiumProps } from './StadiumProps.js';
import { CourtSurfaces } from '../physics/CourtSurfaces.js';

export class CourtEnvironments {
  constructor(scene) {
    this.scene = scene;
    this.currentLocation = CourtSurfaces.NEW_YORK;

    this.cityGroup = new THREE.Group();
    this.courtGroup = new THREE.Group();
    this.scene.add(this.cityGroup);
    this.scene.add(this.courtGroup);

    this.stadiumProps = new StadiumProps(this.courtGroup);
    this.stadiumProps.buildProps();

    this.buildSkyDome();
    this.buildCourtFloor();
    this.loadLocation(this.currentLocation.id);
  }

  buildSkyDome() {
    const skyGeo = new THREE.SphereGeometry(180, 32, 24);
    this.skyMat = new THREE.MeshBasicMaterial({
      color: 0x0a1128,
      side: THREE.BackSide
    });
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyMesh);
  }

  buildCourtFloor() {
    // 1. Court Marking Canvas Texture (Exact ITF Dimensions: 23.77m x 10.97m outer, 8.23m singles)
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 2048;
    this.courtCanvas = canvas;
    this.courtCtx = canvas.getContext('2d');

    this.courtTexture = new THREE.CanvasTexture(canvas);
    this.courtTexture.anisotropy = 16;

    // Court Surface Mesh
    const courtGeo = new THREE.PlaneGeometry(16.0, 30.0);
    this.courtMat = new THREE.MeshStandardMaterial({
      map: this.courtTexture,
      roughness: 0.85,
      metalness: 0.05
    });

    this.courtMesh = new THREE.Mesh(courtGeo, this.courtMat);
    this.courtMesh.rotation.x = -Math.PI / 2;
    this.courtMesh.position.y = 0;
    this.courtMesh.receiveShadow = true;
    this.courtGroup.add(this.courtMesh);

    // Outer Stadium Apron Surround
    const apronGeo = new THREE.PlaneGeometry(80.0, 100.0);
    this.apronMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.95
    });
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

    // Background court color
    ctx.fillStyle = '#' + courtColorHex.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, w, h);

    // Subtle surface texture grain
    for (let i = 0; i < 25000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }

    // Court Dimensions Mapping in Canvas Pixels
    // Total court mesh is 16m x 30m
    const mToPxX = w / 16.0;
    const mToPxY = h / 30.0;
    const centerX = w / 2;
    const centerY = h / 2;

    const toPxX = (m) => centerX + m * mToPxX;
    const toPxY = (m) => centerY + m * mToPxY;

    // Draw White Lines (ITF 5cm width)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.05 * mToPxX;
    ctx.lineCap = 'square';

    // Doubles Baselines (Z = ±11.885m) & Sidelines (X = ±5.485m)
    const xDoubles = 5.485;
    const xSingles = 4.115;
    const zBase = 11.885;
    const zService = 6.40;

    // Outer Doubles Boundary
    ctx.strokeRect(toPxX(-xDoubles), toPxY(-zBase), (xDoubles * 2) * mToPxX, (zBase * 2) * mToPxY);

    // Singles Sidelines
    ctx.beginPath();
    ctx.moveTo(toPxX(-xSingles), toPxY(-zBase));
    ctx.lineTo(toPxX(-xSingles), toPxY(zBase));
    ctx.moveTo(toPxX(xSingles), toPxY(-zBase));
    ctx.lineTo(toPxX(xSingles), toPxY(zBase));

    // Service Lines (Z = ±6.40m)
    ctx.moveTo(toPxX(-xSingles), toPxY(-zService));
    ctx.lineTo(toPxX(xSingles), toPxY(-zService));
    ctx.moveTo(toPxX(-xSingles), toPxY(zService));
    ctx.lineTo(toPxX(xSingles), toPxY(zService));

    // Center Service Line (between Z = -6.40m and Z = 6.40m)
    ctx.moveTo(toPxX(0), toPxY(-zService));
    ctx.lineTo(toPxX(0), toPxY(zService));

    // Center Baseline Marks
    ctx.moveTo(toPxX(0), toPxY(-zBase));
    ctx.lineTo(toPxX(0), toPxY(-zBase + 0.15));
    ctx.moveTo(toPxX(0), toPxY(zBase));
    ctx.lineTo(toPxX(0), toPxY(zBase - 0.15));

    ctx.stroke();

    this.courtTexture.needsUpdate = true;
  }

  loadLocation(locationId) {
    const loc = CourtSurfaces[locationId] || CourtSurfaces.NEW_YORK;
    this.currentLocation = loc;

    // Update Court Colors
    this.redrawCourtTexture(loc.courtColor);
    this.apronMat.color.setHex(loc.outerCourtColor);
    this.skyMat.color.setHex(loc.skyColorTop);

    // Clear Previous City Landmark models
    while (this.cityGroup.children.length > 0) {
      this.cityGroup.remove(this.cityGroup.children[0]);
    }

    // Build specific city 3D landmark backdrops
    switch (loc.id) {
      case 'NEW_YORK':
        this.buildNewYorkSkyline();
        break;
      case 'LOS_ANGELES':
        this.buildLosAngelesLandscape();
        break;
      case 'SEATTLE':
        this.buildSeattleSpaceNeedle();
        break;
      case 'DALLAS':
        this.buildDallasMetropolis();
        break;
    }
  }

  buildNewYorkSkyline() {
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 });
    const litMat = new THREE.MeshBasicMaterial({ color: 0xfef08a }); // Warm illuminated windows

    // Manhattan Skyscrapers in background (Z = -50 to -90, X = -80 to 80)
    for (let i = -70; i <= 70; i += 12) {
      const height = 35 + Math.random() * 45;
      const width = 8 + Math.random() * 6;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(width, height, width), bldgMat);
      bldg.position.set(i, height / 2, -55 - Math.random() * 30);
      this.cityGroup.add(bldg);

      // Glowing window stripes
      if (Math.random() > 0.3) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.8, height * 0.7), litMat);
        win.position.set(bldg.position.x, height / 2, bldg.position.z + width / 2 + 0.1);
        this.cityGroup.add(win);
      }
    }

    // Empire State Building silhouette centerpiece
    const esbBase = new THREE.Mesh(new THREE.BoxGeometry(14, 65, 14), bldgMat);
    esbBase.position.set(0, 32.5, -70);
    this.cityGroup.add(esbBase);

    const esbSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.5, 25, 8), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
    esbSpire.position.set(0, 77.5, -70);
    this.cityGroup.add(esbSpire);

    // Red beacon light on spire
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    beacon.position.set(0, 90, -70);
    this.cityGroup.add(beacon);
  }

  buildLosAngelesLandscape() {
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x431407, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });

    // Distant Santa Monica Hills
    for (let i = -80; i <= 80; i += 25) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(28, 26, 8), hillMat);
      hill.position.set(i, 8, -60 - Math.random() * 20);
      hill.scale.set(1.5, 1, 1);
      this.cityGroup.add(hill);
    }

    // Iconic California Palm Trees surrounding stadium
    const palmPositions = [
      { x: -16, z: -22 }, { x: -16, z: -10 }, { x: -16, z: 10 }, { x: -16, z: 22 },
      { x: 16, z: -22 }, { x: 16, z: -10 }, { x: 16, z: 10 }, { x: 16, z: 22 }
    ];

    palmPositions.forEach(pos => {
      const palmGroup = new THREE.Group();
      palmGroup.position.set(pos.x, 0, pos.z);

      // Curved Trunk
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 9, 8), trunkMat);
      trunk.position.y = 4.5;
      trunk.rotation.z = (Math.random() - 0.5) * 0.15;
      palmGroup.add(trunk);

      // Palm Fronds (Star canopy)
      for (let f = 0; f < 8; f++) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 2.8), palmLeafMat);
        frond.position.set(0, 9.0, 0);
        frond.rotation.y = (f / 8) * Math.PI * 2;
        frond.rotation.x = 0.45;
        palmGroup.add(frond);
      }

      this.cityGroup.add(palmGroup);
    });
  }

  buildSeattleSpaceNeedle() {
    const needleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03 });

    // 3D Space Needle Landmark in Background (Center-Left)
    const snGroup = new THREE.Group();
    snGroup.position.set(-15, 0, -65);

    // Tripod Legs
    for (let leg = 0; leg < 3; leg++) {
      const angle = (leg / 3) * Math.PI * 2;
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 50, 6), needleMat);
      legMesh.position.set(Math.cos(angle) * 3.5, 25, Math.sin(angle) * 3.5);
      legMesh.rotation.x = Math.sin(angle) * 0.05;
      legMesh.rotation.z = -Math.cos(angle) * 0.05;
      snGroup.add(legMesh);
    }

    // Observation Flying Saucer Disc
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(9, 6, 2.5, 24), needleMat);
    saucer.position.y = 48;
    snGroup.add(saucer);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.4, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    halo.position.y = 48;
    halo.rotation.x = Math.PI / 2;
    snGroup.add(halo);

    // Spire Antenna
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.5, 22, 8), needleMat);
    spire.position.y = 59;
    snGroup.add(spire);

    this.cityGroup.add(snGroup);

    // Evergreen Pine Trees
    for (let x = -60; x <= 60; x += 10) {
      if (Math.abs(x) > 10) {
        const pine = new THREE.Group();
        pine.position.set(x, 0, -45 - Math.random() * 15);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 6), trunkMat);
        trunk.position.y = 1.5;
        pine.add(trunk);

        for (let tier = 0; tier < 3; tier++) {
          const foliage = new THREE.Mesh(new THREE.ConeGeometry(2.5 - tier * 0.6, 3.5, 7), pineMat);
          foliage.position.y = 3.5 + tier * 2.2;
          pine.add(foliage);
        }
        this.cityGroup.add(pine);
      }
    }
  }

  buildDallasMetropolis() {
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, metalness: 0.9, roughness: 0.1 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });

    // Reunion Tower Landmark (Right side)
    const towerGroup = new THREE.Group();
    towerGroup.position.set(25, 0, -60);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 52, 12), darkMat);
    shaft.position.y = 26;
    towerGroup.add(shaft);

    // Geodesic Sphere Ball
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(6.5, 16, 16), sphereMat);
    sphere.position.y = 52;
    towerGroup.add(sphere);

    const innerSphere = new THREE.Mesh(new THREE.SphereGeometry(5.8, 12, 12), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
    innerSphere.position.y = 52;
    towerGroup.add(innerSphere);

    this.cityGroup.add(towerGroup);

    // Modern Dallas High-Rises
    for (let i = -60; i <= 50; i += 16) {
      const height = 40 + Math.random() * 30;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(10, height, 10), glassMat);
      bldg.position.set(i, height / 2, -65 - Math.random() * 20);
      this.cityGroup.add(bldg);
    }
  }
}
