/**
 * PhishGuard Nexus SOC — Procedural Web Audio Synthesizer
 * Generates subtle, non-copyrighted cybersecurity UI cues.
 * Muted by default; only plays after explicit user interaction.
 */

class IntroAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = true;
    this.lastPhaseId = 0;
  }

  setMuted(muted) {
    this.muted = muted;
    if (!muted) {
      this._ensureContext();
    }
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playPhaseCue(phaseId) {
    if (this.muted || phaseId === this.lastPhaseId) return;
    this.lastPhaseId = phaseId;
    const ctx = this._ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Subtle cyber tone progression per phase
      const freqMap = {
        1: 220,
        2: 330,
        3: 392,
        4: 440,
        5: 494,
        6: 523.25,
        7: 587.33,
        8: 659.25,
        9: 783.99,
        10: 880,
      };
      osc.type = phaseId >= 6 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freqMap[phaseId] || 440, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch {
      // Ignore audio errors safely
    }
  }

  dispose() {
    this.lastPhaseId = 0;
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}

export const introAudio = new IntroAudioEngine();
