// Placeholder audio module. No real sound assets in the prototype phase
// (see project scope), but the interface is here so game.js/player.js
// can call it now and real sounds can be dropped in later without
// touching gameplay code.

class AudioManager {
  constructor() {
    this.muted = true; // no assets yet; muted by default
  }

  play(_soundId) {
    if (this.muted) return;
    // Future: play an <audio>/WebAudio clip keyed by soundId.
  }

  setMuted(value) {
    this.muted = value;
  }
}

export const audio = new AudioManager();
