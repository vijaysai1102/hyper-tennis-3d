import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class StadiumProps {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);
  }

  buildProps() {
    this.createNet();
    this.createUmpireChair();
    this.createPlayerBenches();
    this.createAdvertisingBoards();
    this.createStadiumGrandstands();
    this.createFloodlightTowers();
  }

  createNet() {
    const netGroup = new THREE.Group();

    // Steel Net Posts at x = ±6.4m
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 });
    const postGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.15, 16);

    const postL = new THREE.Mesh(postGeo, postMat);
    postL.position.set(-6.4, 0.575, 0);
    postL.castShadow = true;
    netGroup.add(postL);

    const postR = new THREE.Mesh(postGeo, postMat);
    postR.position.set(6.4, 0.575, 0);
    postR.castShadow = true;
    netGroup.add(postR);

    // Singles Sticks at x = ±5.03m
    const stickMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.7 });
    const stickGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.07, 8);

    const stickL = new THREE.Mesh(stickGeo, stickMat);
    stickL.position.set(-5.03, 0.535, 0);
    netGroup.add(stickL);

    const stickR = new THREE.Mesh(stickGeo, stickMat);
    stickR.position.set(5.03, 0.535, 0);
    netGroup.add(stickR);

    // Net Mesh Texture (Semi-transparent diamond grid)
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 64; i += 8) {
      ctx.moveTo(i, 0); ctx.lineTo(i, 64);
      ctx.moveTo(0, i); ctx.lineTo(64, i);
    }
    ctx.stroke();

    const netTexture = new THREE.CanvasTexture(canvas);
    netTexture.wrapS = THREE.RepeatWrapping;
    netTexture.wrapT = THREE.RepeatWrapping;
    netTexture.repeat.set(80, 6);

    const netMeshGeo = new THREE.PlaneGeometry(12.8, 0.95);
    const netMeshMat = new THREE.MeshStandardMaterial({
      map: netTexture,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      roughness: 0.9
    });

    const netMesh = new THREE.Mesh(netMeshGeo, netMeshMat);
    netMesh.position.set(0, 0.48, 0);
    netMesh.castShadow = true;
    netGroup.add(netMesh);

    // Top White Tape Band
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const tapeGeo = new THREE.BoxGeometry(12.8, 0.06, 0.03);
    const tapeMesh = new THREE.Mesh(tapeGeo, tapeMat);
    tapeMesh.position.set(0, 0.94, 0);
    netGroup.add(tapeMesh);

    // Center Net Strap
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const strapGeo = new THREE.BoxGeometry(0.06, 0.92, 0.04);
    const strapMesh = new THREE.Mesh(strapGeo, strapMat);
    strapMesh.position.set(0, 0.46, 0);
    netGroup.add(strapMesh);

    this.group.add(netGroup);
  }

  createUmpireChair() {
    const chairGroup = new THREE.Group();
    chairGroup.position.set(7.5, 0, 0);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.6, roughness: 0.3 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

    // Ladder struts
    const strutGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.8, 8);
    const strut1 = new THREE.Mesh(strutGeo, metalMat);
    strut1.position.set(-0.3, 1.4, -0.3);
    strut1.rotation.z = -0.1;
    chairGroup.add(strut1);

    const strut2 = new THREE.Mesh(strutGeo, metalMat);
    strut2.position.set(0.3, 1.4, -0.3);
    strut2.rotation.z = 0.1;
    chairGroup.add(strut2);

    // High Seat Platform
    const seatGeo = new THREE.BoxGeometry(0.7, 0.08, 0.7);
    const seat = new THREE.Mesh(seatGeo, seatMat);
    seat.position.set(0, 2.2, 0);
    chairGroup.add(seat);

    // Backrest & Canopy
    const backGeo = new THREE.BoxGeometry(0.7, 0.6, 0.06);
    const back = new THREE.Mesh(backGeo, seatMat);
    back.position.set(0, 2.55, 0.32);
    chairGroup.add(back);

    const canopyGeo = new THREE.BoxGeometry(1.0, 0.05, 1.0);
    const canopy = new THREE.Mesh(canopyGeo, metalMat);
    canopy.position.set(0, 3.1, 0);
    chairGroup.add(canopy);

    // Umpire Model
    const umpireSkin = new THREE.MeshStandardMaterial({ color: 0xd4a373 });
    const umpireSuit = new THREE.MeshStandardMaterial({ color: 0x1e3a8a });
    const uBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.5, 8), umpireSuit);
    uBody.position.set(0, 2.5, 0);
    chairGroup.add(uBody);

    const uHead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), umpireSkin);
    uHead.position.set(0, 2.85, 0);
    chairGroup.add(uHead);

    this.group.add(chairGroup);
  }

  createPlayerBenches() {
    const benchGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });

    [-1, 1].forEach(side => {
      const bench = new THREE.Group();
      bench.position.set(-7.5, 0, side * 3.5);

      const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 1.6), woodMat);
      seatPlank.position.set(0, 0.45, 0);
      seatPlank.castShadow = true;
      bench.add(seatPlank);

      // Towel & Gatorade bottles
      const towelMat = new THREE.MeshStandardMaterial({ color: side > 0 ? 0xffffff : 0x38bdf8 });
      const towel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.4), towelMat);
      towel.position.set(0, 0.51, -0.4);
      bench.add(towel);

      const bottleMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.2 });
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), bottleMat);
      bottle.position.set(0, 0.58, 0.4);
      bench.add(bottle);

      benchGroup.add(bench);
    });

    this.group.add(benchGroup);
  }

  createAdvertisingBoards() {
    const sponsors = ['ROLEX', 'EMIRATES', 'WILSON', 'HEAD', 'BNP PARIBAS', 'YONEX'];
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });

    // Perimeter board behind baselines at Z = ±17.5m and sides X = ±9.5m
    const zPositions = [-18.0, 18.0];
    zPositions.forEach(z => {
      const wallGeo = new THREE.BoxGeometry(19.0, 1.1, 0.2);
      const wall = new THREE.Mesh(wallGeo, boardMat);
      wall.position.set(0, 0.55, z);
      wall.receiveShadow = true;
      this.group.add(wall);
    });

    const xPositions = [-9.5, 9.5];
    xPositions.forEach(x => {
      const wallGeo = new THREE.BoxGeometry(0.2, 1.1, 36.0);
      const wall = new THREE.Mesh(wallGeo, boardMat);
      wall.position.set(x, 0.55, 0);
      wall.receiveShadow = true;
      this.group.add(wall);
    });
  }

  createStadiumGrandstands() {
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const crowdColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xffffff, 0x8b5cf6, 0x06b6d4];

    // Tiered stadium seating around court
    [-24, 24].forEach(z => {
      for (let tier = 0; tier < 4; tier++) {
        const stepGeo = new THREE.BoxGeometry(28, 1.2, 2.5);
        const step = new THREE.Mesh(stepGeo, standMat);
        step.position.set(0, 1.2 + tier * 1.2, z + Math.sign(z) * tier * 2.2);
        this.group.add(step);

        // Animated crowd spectator dots
        for (let i = -12; i <= 12; i += 1.2) {
          if (Math.random() > 0.15) {
            const cColor = crowdColors[Math.floor(Math.random() * crowdColors.length)];
            const cMat = new THREE.MeshBasicMaterial({ color: cColor });
            const spectator = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), cMat);
            spectator.position.set(i + (Math.random() - 0.5) * 0.3, 1.2 + tier * 1.2 + 0.8, z + Math.sign(z) * tier * 2.2);
            this.group.add(spectator);
          }
        }
      }
    });

    [-14, 14].forEach(x => {
      for (let tier = 0; tier < 4; tier++) {
        const stepGeo = new THREE.BoxGeometry(2.5, 1.2, 38);
        const step = new THREE.Mesh(stepGeo, standMat);
        step.position.set(x + Math.sign(x) * tier * 2.2, 1.2 + tier * 1.2, 0);
        this.group.add(step);
      }
    });
  }

  createFloodlightTowers() {
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const cornerCoords = [
      { x: -12, z: -20 },
      { x: 12, z: -20 },
      { x: -12, z: 20 },
      { x: 12, z: 20 }
    ];

    cornerCoords.forEach(pos => {
      const towerGroup = new THREE.Group();
      towerGroup.position.set(pos.x, 0, pos.z);

      // Steel truss mast
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 12, 8), towerMat);
      mast.position.y = 6.0;
      towerGroup.add(mast);

      // Light head array
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.4), towerMat);
      head.position.set(0, 12.0, 0);
      head.lookAt(0, 0, 0);
      towerGroup.add(head);

      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), lampMat);
      lamp.position.set(0, 12.0, 0.22);
      lamp.lookAt(0, 0, 0);
      towerGroup.add(lamp);

      this.group.add(towerGroup);
    });
  }
}
