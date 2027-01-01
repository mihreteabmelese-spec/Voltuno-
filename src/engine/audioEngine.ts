// Optional Web Audio API synthesizer for Piezo Buzzer tone() / noTone()

class BuzzerAudioEngine {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private muted = true;
  private currentFreq = 0;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stop();
    } else if (this.currentFreq > 0) {
      this.play(this.currentFreq);
    }
  }

  play(freq: number): void {
    this.currentFreq = Math.max(0, Math.min(8000, freq));
    if (this.muted || this.currentFreq < 20) {
      this.silence();
      return;
    }
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.osc || !this.gain) {
        this.osc = this.ctx.createOscillator();
        this.gain = this.ctx.createGain();
        this.osc.type = 'square';
        this.gain.gain.value = 0.035;
        this.osc.connect(this.gain);
        this.gain.connect(this.ctx.destination);
        this.osc.start();
      }
      this.osc.frequency.setTargetAtTime(this.currentFreq, this.ctx.currentTime, 0.01);
      this.gain.gain.setTargetAtTime(0.035, this.ctx.currentTime, 0.01);
    } catch {
      // Audio playback blocked or unavailable in headless environment
    }
  }

  private silence(): void {
    if (this.gain && this.ctx) {
      try {
        this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015);
      } catch {
        // noop
      }
    }
  }

  stop(): void {
    this.currentFreq = 0;
    this.silence();
    if (this.osc) {
      try {
        this.osc.stop();
        this.osc.disconnect();
      } catch {
        // noop
      }
      this.osc = null;
    }
    if (this.gain) {
      try {
        this.gain.disconnect();
      } catch {
        // noop
      }
      this.gain = null;
    }
  }
}

export const buzzerAudio = new BuzzerAudioEngine();
