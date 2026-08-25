import { CONFIG } from './config.js';

// Thin wrapper around localStorage. Fails safe (returns defaults)
// if localStorage is unavailable (privacy mode, embedded iframe, etc.)
// -- important since this will later run inside portal iframes.

function isStorageAvailable() {
  try {
    const testKey = '__neonDash_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch (e) {
    return false;
  }
}

const available = isStorageAvailable();

export function getHighScore() {
  if (!available) return 0;
  const raw = window.localStorage.getItem(CONFIG.STORAGE_KEY);
  const value = parseInt(raw, 10);
  return Number.isFinite(value) ? value : 0;
}

export function setHighScore(score) {
  if (!available) return;
  window.localStorage.setItem(CONFIG.STORAGE_KEY, String(Math.floor(score)));
}

// Returns true if the new score is a new high score (and persists it).
export function tryUpdateHighScore(score) {
  const current = getHighScore();
  const rounded = Math.floor(score);
  if (rounded > current) {
    setHighScore(rounded);
    return true;
  }
  return false;
}
