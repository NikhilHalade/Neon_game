import { CONFIG } from './config.js';
import { Obstacle } from './obstacle.js';

// Every pattern is a hand-authored sequence of obstacle types with a
// `delay` (seconds) from the PREVIOUS obstacle's spawn moment. Because
// delay is time-based rather than distance-based, the reaction gap a
// player actually experiences between obstacles stays constant no
// matter how fast the world is scrolling - that's what keeps later,
// faster phases fair rather than "randomly impossible."
//
// Each step's delay must be >= CONFIG.MIN_REACTION_SEC[requiredAction]
// for the obstacle being spawned. This is asserted at load time below,
// so an unfair pattern authored by mistake fails loudly in dev rather
// than shipping.

const PATTERNS = {
  // Single ground obstacle. The baseline "how does jump work" pattern.
  A: { minPhase: 1, steps: [{ type: 'GROUND', delay: 0 }] },

  // Two ground obstacles with a real gap - teaches landing-then-reacting
  // rather than button-mashing.
  B: {
    minPhase: 1,
    steps: [
      { type: 'GROUND', delay: 0 },
      { type: 'GROUND', delay: 1.3 },
    ],
  },

  // Ground obstacle into a taller one - the second requires a more
  // precisely timed jump (less clearance margin).
  C: {
    minPhase: 2,
    steps: [
      { type: 'GROUND', delay: 0 },
      { type: 'TALL', delay: 1.0 },
    ],
  },

  // Jump obstacle immediately followed by an overhead hazard - the
  // player must land and then NOT jump again (or dash if mistimed).
  D: {
    minPhase: 3,
    steps: [
      { type: 'TALL', delay: 0 },
      { type: 'OVERHEAD', delay: 1.3 },
    ],
  },

  // Solo overhead hazard - the dedicated teaching pattern for
  // "don't jump into this one."
  E: { minPhase: 2, steps: [{ type: 'OVERHEAD', delay: 0 }] },

  // Solo laser barrier - the dedicated teaching pattern for dash.
  F: { minPhase: 2, steps: [{ type: 'LASER', delay: 0 }] },

  // Ground obstacle then a laser - use jump on the first, save the
  // dash for the one that actually needs it.
  G: {
    minPhase: 3,
    steps: [
      { type: 'GROUND', delay: 0 },
      { type: 'LASER', delay: 1.2 },
    ],
  },

  // Overhead into ground - tests switching from "stay low" back to
  // "jump" cleanly.
  H: {
    minPhase: 4,
    steps: [
      { type: 'OVERHEAD', delay: 0 },
      { type: 'GROUND', delay: 1.0 },
    ],
  },

  // Triple ground/tall combo - rhythm test for experienced players.
  I: {
    minPhase: 5,
    steps: [
      { type: 'GROUND', delay: 0 },
      { type: 'GROUND', delay: 1.1 },
      { type: 'TALL', delay: 1.0 },
    ],
  },

  // Laser then overhead - dash first, then still have to read the
  // next hazard correctly rather than coasting on the dash.
  J: {
    minPhase: 5,
    steps: [
      { type: 'LASER', delay: 0 },
      { type: 'OVERHEAD', delay: 1.3 },
    ],
  },
};

// --- Fairness validation (runs once at module load) -----------------------
// If a pattern is authored with a gap tighter than the type's minimum
// fair reaction time, throw immediately rather than silently shipping
// an unfair sequence.
for (const [id, pattern] of Object.entries(PATTERNS)) {
  for (const step of pattern.steps) {
    const def = CONFIG.OBSTACLE_TYPES[step.type];
    const minReaction = CONFIG.MIN_REACTION_SEC[def.requiredAction];
    if (step.delay > 0 && step.delay < minReaction) {
      throw new Error(
        `Pattern ${id}: step ${step.type} has delay ${step.delay}s, ` +
          `below minimum fair reaction time ${minReaction}s for action "${def.requiredAction}".`
      );
    }
  }
}

export class PatternSpawner {
  constructor() {
    this.obstacles = [];
    this.reset();
  }

  reset() {
    this.obstacles = [];
    this._elapsedSec = 0;
    this._pendingSteps = []; // remaining steps of the current pattern
    this._stepTimer = 0; // seconds until the next pending step spawns
    this._restTimer = 1.0; // initial grace period before first pattern
    this._activePatternId = null;
    this._lastPatternId = null;
  }

  _pickPattern(phase) {
    // Avoid immediate back-to-back repeats of the same pattern when
    // the pool is big enough to do so.
    const filtered = phase.patternPool.filter((id) => id !== this._lastPatternId);
    const choices = filtered.length > 0 ? filtered : phase.patternPool;
    const id = choices[Math.floor(Math.random() * choices.length)];
    this._lastPatternId = id;
    return id;
  }

  _beginPattern(phase) {
    const id = this._pickPattern(phase);
    this._activePatternId = id;
    this._pendingSteps = PATTERNS[id].steps.slice();
    this._stepTimer = 0; // first step spawns immediately
  }

  // dt in seconds, speed in px/s, phase = current CONFIG.PHASES entry.
  update(dt, speed, phase) {
    this._elapsedSec += dt;

    for (const o of this.obstacles) o.update(dt, speed);
    this.obstacles = this.obstacles.filter((o) => !o.isOffscreen());

    if (this._pendingSteps.length === 0) {
      // Between patterns - counting down the rest gap.
      this._restTimer -= dt;
      if (this._restTimer <= 0) {
        this._beginPattern(phase);
      }
      return;
    }

    this._stepTimer -= dt;
    if (this._stepTimer <= 0) {
      const step = this._pendingSteps.shift();
      this.obstacles.push(new Obstacle(step.type, CONFIG.LOGICAL_WIDTH + 20));
      if (this._pendingSteps.length > 0) {
        this._stepTimer = this._pendingSteps[0].delay;
      } else {
        // Pattern finished - queue the rest gap before the next one.
        const [min, max] = phase.restGapSec;
        this._restTimer = min + Math.random() * (max - min);
      }
    }
  }

  render(ctx) {
    for (const o of this.obstacles) o.render(ctx);
  }
}
