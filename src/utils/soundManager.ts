// Sound Manager for retro arcade-style game sounds
interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

const AUDIO_SETTINGS_KEY = 'dots_boxes_audio_settings';

const loadAudioSettings = (): { music: boolean; sfx: boolean } => {
  try {
    const saved = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return { music: true, sfx: true };
};

const saveAudioSettings = (music: boolean, sfx: boolean) => {
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify({ music, sfx }));
  } catch {}
};

class SoundManager {
  private audioContext: AudioContext | null = null;
  private backgroundMusic: HTMLAudioElement | null = null;
  private isMusicEnabled: boolean;
  private isSfxEnabled: boolean;
  private isMusicPlaying = false;
  private musicPath = '/music.mp3';

  constructor() {
    const settings = loadAudioSettings();
    this.isMusicEnabled = settings.music;
    this.isSfxEnabled = settings.sfx;
  }

  private initAudioContext() {
    if (!this.audioContext) {
      const win = window as WebkitWindow;
      this.audioContext = new (window.AudioContext || win.webkitAudioContext!)();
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

  playBoxCapture() {
    this.playBeep(523.25, 60, 'sine', 0.3);
    setTimeout(() => this.playBeep(659.25, 60, 'sine', 0.3), 60);
    setTimeout(() => this.playBeep(783.99, 60, 'sine', 0.3), 120);
    setTimeout(() => this.playBeep(1046.50, 200, 'sine', 0.35), 180);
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

    this.backgroundMusic.play().catch(() => {});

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
    saveAudioSettings(this.isMusicEnabled, this.isSfxEnabled);
    if (enabled) {
      this.startBackgroundMusic();
    } else {
      this.stopBackgroundMusic();
    }
  }

  toggleSfxEnabled(enabled: boolean) {
    this.isSfxEnabled = enabled;
    saveAudioSettings(this.isMusicEnabled, this.isSfxEnabled);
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
