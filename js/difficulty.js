import { CONFIG } from './config.js';

// Resolves the current difficulty phase from elapsed survival time.
// PHASES must be sorted ascending by startSec (they are, in config.js).
export function getPhaseForTime(elapsedSec) {
  let current = CONFIG.PHASES[0];
  for (const phase of CONFIG.PHASES) {
    if (elapsedSec >= phase.startSec) current = phase;
    else break;
  }
  return current;
}

// Speed ramps continuously with survival time, capped by the current
// phase's ceiling. Because phase ceilings only increase over time,
// this stays monotonic (no speed drops at phase boundaries).
export function getSpeedForTime(elapsedSec, phase) {
  const ramped = CONFIG.WORLD.BASE_SPEED + elapsedSec * CONFIG.WORLD.SPEED_RAMP_PER_SEC;
  return Math.min(phase.speedCap, ramped);
}
