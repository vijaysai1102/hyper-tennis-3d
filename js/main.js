import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { CourtEnvironments } from './environments/CourtEnvironments.js';
import { CourtSurfaces } from './physics/CourtSurfaces.js';
import { Ball } from './physics/Ball.js';
import { NetPhysics } from './physics/NetPhysics.js';
import { Player } from './characters/Player.js';
import { TennisAI } from './ai/TennisAI.js';
import { ScoreSystem } from './systems/ScoreSystem.js';
import { HawkeyeReview } from './systems/HawkeyeReview.js';
import { CameraController } from './systems/CameraController.js';
import { AudioEngine } from './systems/AudioEngine.js';
import { UIManager } from './ui/UIManager.js';

class TennisGame {
  constructor() {
    this.gameState = 'SERVE_READY'; // 'SERVE_READY', 'SERVE_TOSS', 'RALLY', 'POINT_ENDED', 'HAWKEYE_REVIEW', 'MATCH_OVER'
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

    // Perspective Camera (Broadcast standard 45° FOV)
    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 400);

    // High quality WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    // Directional Sunlight & Stadium Ambient
    this.ambientLight = new THREE.AmbientLight(0x334155, 0.85);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xffeedd, 1.3);
    this.sunLight.position.set(15, 30, 20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 80;
    this.sunLight.shadow.camera.left = -20;
    this.sunLight.shadow.camera.right = 20;
    this.sunLight.shadow.camera.top = 25;
    this.sunLight.shadow.camera.bottom = -25;
    this.sunLight.shadow.bias = -0.0005;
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
    // 3D Ball
    this.ball = new Ball(this.scene);

    // Human Player (South side, -Z)
    this.player = new Player(this.scene, false, { name: 'PLAYER 1', country: '🇺🇸' });

    // Pro Computer AI Opponent (North side, +Z)
    this.ai = new Player(this.scene, true, { name: 'PRO COMPUTER', country: '🇨🇭' });
    this.tennisAI = new TennisAI(this.ai, 'GRAND_SLAM_LEGEND');
  }

  initSystems() {
    this.cameraCtrl = new CameraController(this.camera);
    this.hawkeye = new HawkeyeReview(this.scene, this.camera);

    this.scoreSystem = new ScoreSystem(
      (data) => this.ui.updateScoreboard(data),
      (matchWinner) => {
        this.gameState = 'MATCH_OVER';
        this.ui.showAnnouncement(`🏆 MATCH WON BY ${matchWinner}!`, 5000);
        this.audio.speakUmpireCall(`Game, Set, and Match, won by ${matchWinner}`);
        this.audio.playCrowdCheer(1.0);
      }
    );

    this.ui = new UIManager({
      onLocationChange: (locId) => this.switchLocation(locId),
      onDifficultyChange: (diff) => {
        this.tennisAI.configureDifficulty(diff);
        this.ui.showAnnouncement(`DIFFICULTY: ${diff.replace('_', ' ')}`, 1500);
      },
      onCycleCamera: () => this.cycleCameraMode(),
      onRestart: () => this.restartGame(),
      onAudioToggle: (muted) => this.audio.setMuted(muted)
    });

    this.ui.updateTournamentVenue(this.courtEnv.currentLocation);
  }

  switchLocation(locId) {
    this.courtEnv.loadLocation(locId);
    const loc = this.courtEnv.currentLocation;
    this.ui.updateTournamentVenue(loc);
    this.ui.showAnnouncement(`VENUE: ${loc.name.toUpperCase()}`, 2000);

    // Update Lighting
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

      // Quick Camera switch via key 'C'
      if (e.code === 'KeyC') {
        this.cycleCameraMode();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  setupNewPoint() {
    const isPlayerServer = this.scoreSystem.server === 'player';
    const serveSide = this.scoreSystem.serveSide; // 'deuce' or 'ad'

    if (isPlayerServer) {
      // Player Serves
      const serveX = serveSide === 'deuce' ? -2.2 : 2.2;
      this.player.position.set(serveX, 0, -12.5);
      this.player.targetPos.copy(this.player.position);
      this.player.mesh.position.copy(this.player.position);

      // AI Receiver positioning
      const aiReceiverX = serveSide === 'deuce' ? -2.5 : 2.5;
      this.ai.position.set(aiReceiverX, 0, 12.5);
      this.ai.targetPos.copy(this.ai.position);
      this.ai.mesh.position.copy(this.ai.position);

      this.ball.reset(serveX + 0.3, 1.2, -12.3);
      this.gameState = 'SERVE_READY';
      this.ui.showAnnouncement(`SERVICE: ${this.scoreSystem.serveCount === 1 ? '1ST SERVE' : '2ND SERVE'}`, 1200);
    } else {
      // AI Serves
      const receiverX = serveSide === 'deuce' ? 2.5 : -2.5;
      this.player.position.set(receiverX, 0, -12.5);
      this.player.targetPos.copy(this.player.position);
      this.player.mesh.position.copy(this.player.position);

      this.gameState = 'RALLY';
      this.tennisAI.startServeRoutine(serveSide, this.ball, (hitData) => this.handleHitEvent(hitData));
      this.ui.showAnnouncement(`AI SERVICE`, 1200);
    }
  }

  handlePlayerInput(dt) {
    if (this.gameState === 'MATCH_OVER' || this.hawkeye.isActive) return;

    // Movement: WASD or Arrow keys
    const moveVector = new THREE.Vector3();
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveVector.z += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveVector.z -= 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveVector.x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveVector.x += 1;

    if (moveVector.lengthSq() > 0) {
      moveVector.normalize();
      const sprintMult = this.keys['ShiftLeft'] || this.keys['ShiftRight'] ? 1.25 : 1.0;
      this.player.targetPos.x = this.player.position.x + moveVector.x * this.player.speed * sprintMult * 0.15;
      this.player.targetPos.z = this.player.position.z + moveVector.z * this.player.speed * sprintMult * 0.15;
    }

    // Shot charge & execution
    const isChargingTopspin = this.keys['Space'] || this.keys['KeyJ'];
    const isChargingSlice = this.keys['KeyK'];
    const isChargingFlat = this.keys['KeyL'];
    const isChargingLob = this.keys['KeyI'];
    const isChargingDrop = this.keys['KeyO'];

    const anyChargeKey = isChargingTopspin || isChargingSlice || isChargingFlat || isChargingLob || isChargingDrop;

    // 1. Serving from South (-Z)
    if (this.gameState === 'SERVE_READY' && anyChargeKey) {
      // Start serve toss
      this.gameState = 'SERVE_TOSS';
      this.player.state = 'serve_toss';
      this.player.stateTimer = 0;
      this.ball.position.set(this.player.position.x + 0.25, 1.2, this.player.position.z + 0.3);
      this.ball.velocity.set(0, 5.4, 0); // Toss apex ~2.8m high
      this.ball.inPlay = true;
      this.serveTossApexTime = performance.now();
      return;
    }

    if (this.gameState === 'SERVE_TOSS') {
      // Striking the serve near apex
      const timeSinceToss = (performance.now() - this.serveTossApexTime) / 1000;
      const height = this.ball.position.y;

      if (anyChargeKey && height >= 2.0 && timeSinceToss >= 0.35) {
        this.gameState = 'RALLY';
        this.player.state = 'serve_hit';
        this.player.stateTimer = 0.3;

        // Target opponent service box
        const targetX = this.scoreSystem.serveSide === 'deuce' ? -2.2 : 2.2;
        const targetZ = 5.2;

        let shotType = 'serve';
        if (isChargingSlice) shotType = 'slice';
        if (isChargingTopspin) shotType = 'topspin';

        const power = 0.85 + (this.keys['KeyL'] ? 0.25 : 0);
        this.player.startSwing(shotType, targetX, targetZ, power);
        this.player.tryHitBall(this.ball, (hitData) => this.handleHitEvent(hitData));
      }
      return;
    }

    // 2. Regular Rally Charging & Swings
    if (this.gameState === 'RALLY') {
      if (anyChargeKey) {
        if (!this.player.isCharging) {
          this.player.isCharging = true;
          this.player.chargeStartTime = performance.now();
        }
        const chargeDuration = (performance.now() - this.player.chargeStartTime) / 1000;
        const power01 = Math.min(1.0, chargeDuration / 0.8);
        this.ui.updatePowerBar(power01);
      } else if (this.player.isCharging) {
        // Key released -> Execute swing
        const chargeDuration = (performance.now() - this.player.chargeStartTime) / 1000;
        const power = THREE.MathUtils.clamp(0.6 + (chargeDuration / 0.8) * 0.5, 0.6, 1.15);
        this.player.isCharging = false;
        this.ui.updatePowerBar(0);

        // Compute aim target based on held direction keys
        let aimX = 0;
        let aimZ = 10.5; // Deep AI baseline
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) aimX = -3.4; // Down the line left / crosscourt
        if (this.keys['KeyD'] || this.keys['ArrowRight']) aimX = 3.4; // Crosscourt right
        if (this.keys['KeyW'] || this.keys['ArrowUp']) aimZ = 11.2;  // Deep depth
        if (this.keys['KeyS'] || this.keys['ArrowDown']) aimZ = 6.5; // Short angle

        let shotType = 'topspin';
        if (isChargingSlice) shotType = 'slice';
        if (isChargingFlat) shotType = 'flat';
        if (isChargingLob) shotType = 'lob';
        if (isChargingDrop) shotType = 'dropshot';

        this.player.startSwing(shotType, aimX, aimZ, power);
      }

      // Check racket contact if player is swinging
      if (this.player.state === 'swinging') {
        this.player.tryHitBall(this.ball, (hitData) => this.handleHitEvent(hitData));
      }
    }
  }

  handleHitEvent(hitData) {
    const isPlayer = hitData.player === this.player;

    // 1. Web Audio Racket Impact
    this.audio.playRacketHit(hitData.player.power, hitData.shotType);

    // 2. Camera Shake on heavy shots
    if (this.ball.speedMph > 95) {
      this.cameraCtrl.shake(0.25);
    }

    // 3. UI Feedback & Radar Gun
    this.ui.updateRadar(this.ball.speedMph, this.ball.speedKmh, hitData.shotType);
    if (isPlayer) {
      this.ui.showShotFeedback(hitData.timing, hitData.shotType);
    }

    this.scoreSystem.currentRallyLength++;
  }

  handleBallBounce() {
    const surface = this.courtEnv.currentLocation;
    this.audio.playCourtBounce(surface.surfaceType, this.ball.speedKmh);

    // Evaluate point logic if ball bounces
    const isServe = this.scoreSystem.currentRallyLength <= 1;
    const landing = this.scoreSystem.checkBallLanding(
      this.ball.position.x,
      this.ball.position.z,
      isServe,
      this.scoreSystem.server
    );

    // First bounce out of bounds
    if (this.ball.bounceCount === 1) {
      if (!landing.inBounds) {
        this.handleOutOrFault(landing);
      }
    }

    // Second bounce (Double bounce) -> Point over!
    if (this.ball.bounceCount >= 2 && this.gameState === 'RALLY') {
      const winner = this.ball.lastHitter || 'player';
      const reason = this.scoreSystem.currentRallyLength <= 1 ? 'ace' : 'winner';
      this.endPoint(winner, reason, `${winner === 'player' ? 'PLAYER' : 'COMPUTER'} WINNER!`);
    }
  }

  handleOutOrFault(landing) {
    if (this.gameState !== 'RALLY' && this.gameState !== 'SERVE_TOSS') return;

    const isServe = this.scoreSystem.currentRallyLength <= 1;

    // Check if close call -> Trigger Hawk-Eye Review!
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
    this.gameState = 'POINT_ENDED';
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
    this.gameState = 'POINT_ENDED';
    setTimeout(() => {
      if (this.gameState !== 'MATCH_OVER') {
        this.setupNewPoint();
      }
    }, 1800);
  }

  animate() {
    requestAnimationFrame(this.animate);

    const dt = 0.0166; // 60 FPS delta
    const surface = this.courtEnv.currentLocation;

    // 1. Process Human Controls
    this.handlePlayerInput(dt);

    // 2. Process AI Pro Logic
    if (this.gameState === 'RALLY' || this.tennisAI.tacticalMode === 'serving') {
      this.tennisAI.update(dt, this.ball, this.player, surface, (hitData) => this.handleHitEvent(hitData));
    }

    // 3. Update Character Rigs
    this.player.update(dt, this.ball, surface);
    this.ai.update(dt, this.ball, surface);

    // 4. Update Ball Aerodynamics & Bounce
    const prevBounces = this.ball.bounceCount;
    this.ball.update(dt, surface);
    if (this.ball.bounceCount > prevBounces) {
      this.handleBallBounce();
    }

    // 5. Net Collision Check
    const netResult = this.netPhysics.checkNetCollision(this.ball);
    if (netResult.hit) {
      if (netResult.let) {
        this.audio.playNetTape();
        this.ui.showAnnouncement('NET CORD!', 1200);
      } else {
        this.audio.playNetTape();
        const errorPlayer = this.ball.lastHitter || 'player';
        const winner = errorPlayer === 'player' ? 'ai' : 'player';
        this.endPoint(winner, 'error', 'NET!');
      }
    }

    // 6. Camera Follow
    if (!this.hawkeye.isActive) {
      this.cameraCtrl.update(dt, this.player, this.ai, this.ball);
    }

    // 7. Render 3D Scene
    this.renderer.render(this.scene, this.camera);
  }
}

// Bootstrap on DOM ready
window.addEventListener('DOMContentLoaded', () => {
  new TennisGame();
});
