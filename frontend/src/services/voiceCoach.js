class VoiceCoach {
  constructor() {
    this.enabled = true;
    this.cooldownSeconds = 4.0;
    this.rate = 1.05;
    this.pitch = 1.0;
    this.volume = 1.0;
    this.lastSpokenMap = new Map();
  }

  speak(text, severity = 'warning') {
    if (!this.enabled || !text || !('speechSynthesis' in window)) {
      return;
    }

    const now = Date.now() / 1000;
    const lastSpoken = this.lastSpokenMap.get(text) || 0;

    if (now - lastSpoken < this.cooldownSeconds) {
      return; // Suppress duplicate repetition
    }

    this.lastSpokenMap.set(text, now);

    // Cancel current queue if it's critical
    if (severity === 'critical') {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = this.rate;
    utterance.pitch = this.pitch;
    utterance.volume = this.volume;

    window.speechSynthesis.speak(utterance);
  }

  speakRepCount(count) {
    if (!this.enabled || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(String(count));
    utterance.rate = 1.2;
    utterance.pitch = 1.1;
    utterance.volume = this.volume;
    window.speechSynthesis.speak(utterance);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  setRate(rate) {
    this.rate = Math.max(0.5, Math.min(2.0, rate));
  }

  setVolume(volume) {
    this.volume = Math.max(0.0, Math.min(1.0, volume));
  }
}

export const voiceCoach = new VoiceCoach();
