import { CourtSurfaces } from '../physics/CourtSurfaces.js';

export class UIManager {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;

    this.cacheElements();
    this.bindEvents();
    this.renderLocationCards();
  }

  cacheElements() {
    // Top Scoreboard
    this.tournamentTitle = document.getElementById('tournament-title');
    this.tournamentLocation = document.getElementById('tournament-location');
    this.playerRow = document.getElementById('player-score-row');
    this.aiRow = document.getElementById('ai-score-row');
    this.playerSet1 = document.getElementById('player-set1');
    this.aiSet1 = document.getElementById('ai-set1');
    this.playerPoint = document.getElementById('player-point');
    this.aiPoint = document.getElementById('ai-point');

    // Feedback & Radar
    this.feedbackPill = document.getElementById('shot-feedback-pill');
    this.announcementBanner = document.getElementById('announcement-banner');
    this.radarSpeed = document.getElementById('radar-speed');
    this.radarType = document.getElementById('radar-type');
    this.powerBar = document.getElementById('power-charge-bar');
    this.cameraBadge = document.getElementById('camera-mode-badge');

    // Modals
    this.locationsModal = document.getElementById('locations-modal');
    this.statsModal = document.getElementById('stats-modal');
    this.helpModal = document.getElementById('help-modal');

    // Stats elements
    this.statsPlayerAces = document.getElementById('stats-player-aces');
    this.statsAiAces = document.getElementById('stats-ai-aces');
    this.statsPlayerWinners = document.getElementById('stats-player-winners');
    this.statsAiWinners = document.getElementById('stats-ai-winners');
    this.statsPlayerErrors = document.getElementById('stats-player-errors');
    this.statsAiErrors = document.getElementById('stats-ai-errors');
    this.statsLongestRally = document.getElementById('stats-longest-rally');
  }

  bindEvents() {
    // Top bar buttons
    document.getElementById('btn-locations')?.addEventListener('click', () => this.openModal(this.locationsModal));
    document.getElementById('btn-stats')?.addEventListener('click', () => this.openModal(this.statsModal));
    document.getElementById('btn-help')?.addEventListener('click', () => this.openModal(this.helpModal));
    document.getElementById('btn-restart')?.addEventListener('click', () => {
      if (this.callbacks.onRestart) this.callbacks.onRestart();
    });

    // Close buttons
    document.querySelectorAll('.modal-close-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal-backdrop');
        if (modal) this.closeModal(modal);
      });
    });

    // Camera badge click
    this.cameraBadge?.addEventListener('click', () => {
      if (this.callbacks.onCycleCamera) this.callbacks.onCycleCamera();
    });

    // Difficulty buttons
    document.querySelectorAll('.btn-diff').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.btn-diff').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const diff = btn.dataset.diff;
        if (this.callbacks.onDifficultyChange) this.callbacks.onDifficultyChange(diff);
      });
    });

    // Audio toggle button
    const audioBtn = document.getElementById('btn-audio');
    let isMuted = false;
    audioBtn?.addEventListener('click', () => {
      isMuted = !isMuted;
      audioBtn.style.opacity = isMuted ? '0.4' : '1';
      if (this.callbacks.onAudioToggle) this.callbacks.onAudioToggle(isMuted);
    });
  }

  openModal(modal) {
    if (modal) modal.classList.add('open');
  }

  closeModal(modal) {
    if (modal) modal.classList.remove('open');
  }

  renderLocationCards() {
    const grid = document.getElementById('location-grid');
    if (!grid) return;

    grid.innerHTML = '';
    Object.values(CourtSurfaces).forEach(loc => {
      const card = document.createElement('div');
      card.className = `location-card ${loc.id === 'NEW_YORK' ? 'selected' : ''}`;
      card.dataset.locId = loc.id;

      card.innerHTML = `
        <div class="location-header">
          <span class="location-name">${loc.name}</span>
        </div>
        <div class="location-landmark">${loc.landmark}</div>
        <div class="location-surface-tag">${loc.surfaceType}</div>
        <div class="location-description">${loc.description}</div>
        <div class="surface-physics-stats">
          <div>BOUNCE: ${Math.round(loc.restitution * 100)}%</div>
          <div>FRICTION: ${Math.round(loc.friction * 100)}%</div>
        </div>
      `;

      card.addEventListener('click', () => {
        document.querySelectorAll('.location-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        if (this.callbacks.onLocationChange) this.callbacks.onLocationChange(loc.id);
        this.closeModal(this.locationsModal);
      });

      grid.appendChild(card);
    });
  }

  updateScoreboard(data) {
    if (!this.playerRow || !this.aiRow) return;

    // Server dot indicator
    if (data.server === 'player') {
      this.playerRow.classList.add('serving');
      this.aiRow.classList.remove('serving');
    } else {
      this.aiRow.classList.add('serving');
      this.playerRow.classList.remove('serving');
    }

    // Sets & Games
    if (this.playerSet1) this.playerSet1.textContent = data.games[0];
    if (this.aiSet1) this.aiSet1.textContent = data.games[1];

    // Points display (0, 15, 30, 40, AD, or Tiebreak score)
    if (this.playerPoint) {
      this.playerPoint.textContent = data.pointDisplay[0];
      this.playerPoint.className = `game-point ${data.pointDisplay[0] === 'AD' ? 'advantage' : ''}`;
    }
    if (this.aiPoint) {
      this.aiPoint.textContent = data.pointDisplay[1];
      this.aiPoint.className = `game-point ${data.pointDisplay[1] === 'AD' ? 'advantage' : ''}`;
    }

    // Update Match stats modal
    if (data.stats) {
      if (this.statsPlayerAces) this.statsPlayerAces.textContent = data.stats.player.aces;
      if (this.statsAiAces) this.statsAiAces.textContent = data.stats.ai.aces;
      if (this.statsPlayerWinners) this.statsPlayerWinners.textContent = data.stats.player.winners;
      if (this.statsAiWinners) this.statsAiWinners.textContent = data.stats.ai.winners;
      if (this.statsPlayerErrors) this.statsPlayerErrors.textContent = data.stats.player.errors;
      if (this.statsAiErrors) this.statsAiErrors.textContent = data.stats.ai.errors;
      if (this.statsLongestRally) this.statsLongestRally.textContent = `${data.stats.longestRally} SHOTS`;
    }
  }

  updateTournamentVenue(locationObj) {
    if (this.tournamentTitle) this.tournamentTitle.textContent = `${locationObj.name.toUpperCase()} OPEN`;
    if (this.tournamentLocation) this.tournamentLocation.textContent = locationObj.venue;
  }

  showShotFeedback(timingQuality, shotType) {
    if (!this.feedbackPill) return;

    this.feedbackPill.textContent = `${timingQuality}! ${shotType.toUpperCase()}`;
    this.feedbackPill.className = `shot-feedback-pill visible ${timingQuality.toLowerCase()}`;

    clearTimeout(this.feedbackTimer);
    this.feedbackTimer = setTimeout(() => {
      this.feedbackPill.classList.remove('visible');
    }, 1400);
  }

  showAnnouncement(text, durationMs = 1800) {
    if (!this.announcementBanner) return;

    this.announcementBanner.textContent = text;
    this.announcementBanner.classList.add('visible');

    clearTimeout(this.announcementTimer);
    this.announcementTimer = setTimeout(() => {
      this.announcementBanner.classList.remove('visible');
    }, durationMs);
  }

  updateRadar(speedMph, speedKmh, shotType) {
    if (!this.radarSpeed || !this.radarType) return;

    this.radarSpeed.textContent = Math.round(speedMph);
    this.radarType.textContent = `${shotType} • ${Math.round(speedKmh)} KM/H`;
  }

  updatePowerBar(power01) {
    if (this.powerBar) {
      this.powerBar.style.width = `${Math.min(100, Math.round(power01 * 100))}%`;
    }
  }

  setCameraModeBadge(modeText) {
    if (this.cameraBadge) {
      this.cameraBadge.textContent = `CAM: ${modeText}`;
    }
  }
}
