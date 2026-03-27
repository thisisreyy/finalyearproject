// Sound Manager for retro arcade-style game sounds
class SoundManager {
  private audioContext: AudioContext | null = null;
  private backgroundMusic: HTMLAudioElement | null = null;
  private musicGain: GainNode | null = null;
  private isMusicEnabled = true;
  private isSfxEnabled = true;
  private isMusicPlaying = false;

  // Path to background music file (place your MP3 in the public folder)
  private musicPath = '/music.mp3';

  private initAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  // Play a simple beep sound
  private playBeep(frequency: number, duration: number, type: OscillatorType = 'square', volume: number = 0.3) {
    if (!this.isSfxEnabled) return;

    this.initAudioContext();
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = type;

    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + duration / 1000);
  }

  // Player 1 move sound (orange) - lower pitched
  playPlayer1Move() {
    this.playBeep(523.25, 100, 'square', 0.2); // C5
  }

  // Player 2 move sound (cyan) - higher pitched
  playPlayer2Move() {
    this.playBeep(783.99, 100, 'square', 0.2); // G5
  }

  // Box capture sound - ascending notes
  playBoxCapture() {
    this.playBeep(659.25, 80, 'sine', 0.25); // E5
    setTimeout(() => this.playBeep(783.99, 80, 'sine', 0.25), 80); // G5
    setTimeout(() => this.playBeep(987.77, 120, 'sine', 0.25), 160); // B5
  }

  // Game over sound - descending victory fanfare
  playGameOver() {
    const notes = [783.99, 659.25, 523.25, 659.25, 783.99];
    notes.forEach((note, index) => {
      setTimeout(() => {
        this.playBeep(note, index === notes.length - 1 ? 400 : 150, 'sine', 0.3);
      }, index * 150);
    });
  }

  // Start background music
  startBackgroundMusic() {
    if (!this.isMusicEnabled || this.isMusicPlaying) return;

    if (!this.backgroundMusic) {
      this.backgroundMusic = new Audio(this.musicPath);
      this.backgroundMusic.loop = true;
      this.backgroundMusic.volume = 0.3;
    }

    this.backgroundMusic.play().catch((error) => {
      console.log('Music playback failed:', error);
    });

    this.isMusicPlaying = true;
  }

  // Stop background music
  stopBackgroundMusic() {
    if (this.backgroundMusic) {
      this.backgroundMusic.pause();
      this.backgroundMusic.currentTime = 0;
    }
    this.isMusicPlaying = false;
  }

  // Toggle music on/off
  toggleMusicEnabled(enabled: boolean) {
    this.isMusicEnabled = enabled;
    if (enabled) {
      this.startBackgroundMusic();
    } else {
      this.stopBackgroundMusic();
    }
  }

  // Toggle SFX on/off
  toggleSfxEnabled(enabled: boolean) {
    this.isSfxEnabled = enabled;
  }

  getMusicEnabled() {
    return this.isMusicEnabled;
  }

  getSfxEnabled() {
    return this.isSfxEnabled;
  }
}

// Singleton instance
export const soundManager = new SoundManager();
