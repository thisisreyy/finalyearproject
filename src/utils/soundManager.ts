// Sound Manager for retro arcade-style game sounds
class SoundManager {
  private audioContext: AudioContext | null = null;
  private backgroundMusic: OscillatorNode | null = null;
  private musicGain: GainNode | null = null;
  private isMusicPlaying = false;
  private currentNoteIndex = 0;
  private musicInterval: number | null = null;

  // Tetris-style melody (simplified)
  private melody = [
    { note: 659.25, duration: 400 }, // E5
    { note: 493.88, duration: 200 }, // B4
    { note: 523.25, duration: 200 }, // C5
    { note: 587.33, duration: 400 }, // D5
    { note: 523.25, duration: 200 }, // C5
    { note: 493.88, duration: 200 }, // B4
    { note: 440.00, duration: 400 }, // A4
    { note: 440.00, duration: 200 }, // A4
    { note: 523.25, duration: 200 }, // C5
    { note: 659.25, duration: 400 }, // E5
    { note: 587.33, duration: 200 }, // D5
    { note: 523.25, duration: 200 }, // C5
    { note: 493.88, duration: 600 }, // B4
    { note: 523.25, duration: 200 }, // C5
    { note: 587.33, duration: 400 }, // D5
    { note: 659.25, duration: 400 }, // E5
    { note: 523.25, duration: 400 }, // C5
    { note: 440.00, duration: 400 }, // A4
    { note: 440.00, duration: 400 }, // A4
  ];

  private initAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  // Play a simple beep sound
  private playBeep(frequency: number, duration: number, type: OscillatorType = 'square', volume: number = 0.3) {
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
    if (this.isMusicPlaying) return;

    this.initAudioContext();
    if (!this.audioContext) return;

    this.isMusicPlaying = true;
    this.currentNoteIndex = 0;

    this.playNextNote();
  }

  private playNextNote() {
    if (!this.isMusicPlaying || !this.audioContext) return;

    const currentNote = this.melody[this.currentNoteIndex];

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = currentNote.note;
    oscillator.type = 'square';

    gainNode.gain.setValueAtTime(0.08, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + (currentNote.duration / 1000) * 0.8);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + currentNote.duration / 1000);

    this.currentNoteIndex = (this.currentNoteIndex + 1) % this.melody.length;

    this.musicInterval = window.setTimeout(() => {
      this.playNextNote();
    }, currentNote.duration);
  }

  // Stop background music
  stopBackgroundMusic() {
    this.isMusicPlaying = false;
    if (this.musicInterval) {
      clearTimeout(this.musicInterval);
      this.musicInterval = null;
    }
    if (this.backgroundMusic) {
      this.backgroundMusic.stop();
      this.backgroundMusic = null;
    }
    if (this.musicGain) {
      this.musicGain.disconnect();
      this.musicGain = null;
    }
  }

  // Toggle music on/off
  toggleMusic() {
    if (this.isMusicPlaying) {
      this.stopBackgroundMusic();
    } else {
      this.startBackgroundMusic();
    }
    return this.isMusicPlaying;
  }

  getMusicState() {
    return this.isMusicPlaying;
  }
}

// Singleton instance
export const soundManager = new SoundManager();
