import type { SoundName, SoundPlayer } from "../model/types";

// Melodía de fondo: notas en Hz (0 = silencio).
const BASS = [110, 0, 110, 0, 131, 0, 131, 0, 98, 0, 98, 0, 147, 0, 123, 0];
const LEAD = [440, 523, 659, 523, 523, 659, 784, 659, 392, 494, 587, 494, 587, 698, 587, 494];

/** Efectos y música generados con Web Audio, sin archivos que descargar. */
export class AudioManager implements SoundPlayer {
  sfxEnabled = true;
  private ctx: AudioContext | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private lastShot = 0;

  /** Debe llamarse desde un toque o clic: el navegador lo exige. */
  unlock(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        this.ctx = null;
      }
    }
    void this.ctx?.resume();
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number,
    delay = 0,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  play(name: SoundName): void {
    if (!this.sfxEnabled || !this.ctx) return;
    switch (name) {
      case "shoot": {
        // Evita saturar el audio cuando hay disparo rápido.
        const now = this.ctx.currentTime;
        if (now - this.lastShot < 0.08) return;
        this.lastShot = now;
        this.tone(880, 0.08, "square", 0.035, 320);
        break;
      }
      case "hit":
        this.tone(300, 0.06, "square", 0.05, 160);
        break;
      case "explosion":
        this.tone(180, 0.25, "sawtooth", 0.09, 40);
        break;
      case "powerup":
        this.tone(523, 0.09, "triangle", 0.1);
        this.tone(784, 0.14, "triangle", 0.1, undefined, 0.09);
        break;
      case "playerHit":
        this.tone(220, 0.4, "sawtooth", 0.14, 50);
        break;
      case "bossWarning":
        for (let i = 0; i < 4; i++) this.tone(196, 0.25, "square", 0.08, 185, i * 0.5);
        break;
      case "levelUp":
        [523, 659, 784].forEach((f, i) => this.tone(f, 0.14, "triangle", 0.1, undefined, i * 0.11));
        break;
      case "gameOver":
        [392, 330, 262, 196].forEach((f, i) =>
          this.tone(f, 0.25, "triangle", 0.11, undefined, i * 0.2),
        );
        break;
      case "victory":
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
          this.tone(f, 0.18, "triangle", 0.11, undefined, i * 0.14),
        );
        break;
    }
  }

  startMusic(): void {
    if (this.musicTimer || !this.ctx) return;
    this.musicTimer = setInterval(() => {
      const i = this.step % BASS.length;
      const bass = BASS[i] ?? 0;
      const lead = LEAD[i] ?? 0;
      if (bass) this.tone(bass, 0.16, "triangle", 0.06);
      if (lead) this.tone(lead, 0.1, "square", 0.012);
      this.step += 1;
    }, 170);
  }

  stopMusic(): void {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}