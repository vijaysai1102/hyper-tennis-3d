export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.speechSynth = window.speechSynthesis;
  }

  initContext() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.speechSynth && muted) {
      this.speechSynth.cancel();
    }
  }

  /**
   * Synthesizes realistic racket string & frame impact.
   */
  playRacketHit(power = 0.8, shotType = 'flat') {
    if (this.isMuted) return;
    this.initContext();

    const now = this.ctx.currentTime;

    // 1. String snap oscillator
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = shotType === 'topspin' ? 240 : (shotType === 'slice' ? 320 : 190);
    osc.frequency.setValueAtTime(baseFreq * (0.9 + power * 0.3), now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

    oscGain.gain.setValueAtTime(0.6 * power, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);

    // 2. High frequency impact burst (Felt & graphite frame crack)
    const bufferSize = this.ctx.sampleRate * 0.05;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = shotType === 'slice' ? 3500 : 2200;
    filter.Q.value = 3.0;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.7 * power, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);
    noise.start(now);
  }

  /**
   * Synthesizes court bounce thump tailored to surface acoustics.
   */
  playCourtBounce(surfaceType = 'Hard Court (DecoTurf)', speedKmh = 80) {
    if (this.isMuted) return;
    this.initContext();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';

    // Different frequency based on court surface
    let startFreq = 120;
    let duration = 0.07;
    if (surfaceType.includes('Clay')) {
      startFreq = 85; // Deep muffled thud
      duration = 0.09;
    } else if (surfaceType.includes('Grass')) {
      startFreq = 140; // Soft grass rustle
      duration = 0.05;
    }

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + duration);

    const volume = Math.min(0.8, (speedKmh / 120) * 0.5 + 0.2);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  /**
   * Synthesizes net cord scrape sound.
   */
  playNetTape() {
    if (this.isMuted) return;
    this.initContext();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(450, now);
    osc.frequency.linearRampToValueAtTime(150, now + 0.12);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /**
   * Synthesizes crowd applause and cheers on aces/winners.
   */
  playCrowdCheer(intensity = 0.8) {
    if (this.isMuted) return;
    this.initContext();

    const now = this.ctx.currentTime;
    const duration = 1.8;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const envelope = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * envelope;
    }

    const crowd = this.ctx.createBufferSource();
    crowd.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    crowd.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    crowd.start(now);
  }

  /**
   * Speaks official tennis umpire score and fault calls.
   */
  speakUmpireCall(phrase) {
    if (this.isMuted || !this.speechSynth) return;

    try {
      this.speechSynth.cancel();
      const utterance = new SpeechSynthesisUtterance(phrase);
      utterance.rate = 1.05;
      utterance.pitch = 0.95;
      utterance.volume = 0.9;
      this.speechSynth.speak(utterance);
    } catch (e) {
      // SpeechSynthesis graceful fallback
    }
  }
}
