class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.65;

  constructor() {
    try {
      const savedEnabled = localStorage.getItem('chess_arena_sound_enabled');
      const savedVol = localStorage.getItem('chess_arena_sound_volume');
      if (savedEnabled !== null) this.enabled = savedEnabled === 'true';
      if (savedVol !== null) this.volume = Math.min(1, Math.max(0, Number(savedVol)));
    } catch {
      // Ignore storage access errors
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(value: boolean): void {
    this.enabled = value;
    try {
      localStorage.setItem('chess_arena_sound_enabled', String(value));
    } catch {
      // Ignore
    }
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value));
    try {
      localStorage.setItem('chess_arena_sound_volume', String(this.volume));
    } catch {
      // Ignore
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.25,
    delay = 0
  ): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, gainPeak * this.volume), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMove(): void {
    this.playTone(260, 0.07, 'triangle', 0.28);
    this.playTone(170, 0.05, 'sine', 0.18, 0.015);
  }

  playCapture(): void {
    this.playTone(185, 0.11, 'sawtooth', 0.22);
    this.playTone(110, 0.12, 'triangle', 0.3, 0.01);
  }

  playCheck(): void {
    this.playTone(540, 0.14, 'sine', 0.24);
    this.playTone(720, 0.18, 'triangle', 0.2, 0.07);
  }

  playCheckmate(): void {
    this.playTone(440, 0.16, 'triangle', 0.22, 0);
    this.playTone(554.37, 0.16, 'triangle', 0.22, 0.09);
    this.playTone(659.25, 0.28, 'sine', 0.26, 0.18);
    this.playTone(880, 0.42, 'sine', 0.24, 0.28);
  }

  playGameStart(): void {
    this.playTone(392, 0.12, 'sine', 0.2, 0);
    this.playTone(523.25, 0.18, 'sine', 0.22, 0.09);
  }

  playGameEnd(): void {
    this.playTone(523.25, 0.14, 'triangle', 0.2, 0);
    this.playTone(392, 0.24, 'sine', 0.22, 0.11);
  }
}

export const soundManager = new SoundManager();
