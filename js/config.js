// Central place for all tunable numbers. Keep balancing changes here,
// not scattered across gameplay files.

export const CONFIG = {
  FIXED_TIMESTEP_MS: 1000 / 60,
  MAX_FRAME_DELTA_MS: 250,

  LOGICAL_WIDTH: 960,
  LOGICAL_HEIGHT: 540,

  GROUND_HEIGHT: 80,

  PLAYER: {
    WIDTH: 40,
    HEIGHT: 48,
    X_POSITION: 140,
    GRAVITY: 2600,
    JUMP_VELOCITY: -920,
    MAX_FALL_SPEED: 1400,
  },

  DASH: {
    DURATION_SEC: 0.32,
    COOLDOWN_SEC: 1.7,
    // Grace window after dash ends where a *new* jump input is still
    // honored immediately (avoids feeling like inputs got "eaten").
    INPUT_BUFFER_SEC: 0.12,
  },

  WORLD: {
    BASE_SPEED: 340,
    MAX_SPEED: 780,
    SPEED_RAMP_PER_SEC: 5,
  },

  // Obstacle type definitions. Every type declares its own geometry and
  // the "required action" a fair player must take, used by the pattern
  // system to guarantee reachable/learnable sequences (see patterns.js).
  OBSTACLE_TYPES: {
    GROUND: {
      id: 'GROUND',
      width: 34,
      height: 50,
      placement: 'ground', // sits on the ground line
      requiredAction: 'jump',
      color: '#ff3caa',
    },
    TALL: {
      id: 'TALL',
      width: 34,
      height: 96,
      placement: 'ground',
      requiredAction: 'jump-precise', // clears with less margin than GROUND
      color: '#ff6a3c',
    },
    OVERHEAD: {
      id: 'OVERHEAD',
      width: 130,
      height: 300, // extends this far down from the top of the screen
      placement: 'overhead',
      requiredAction: 'stay-low', // jumping into it is what kills you
      color: '#c23cff',
    },
    LASER: {
      id: 'LASER',
      width: 22,
      height: 'full', // spans from top of screen to the ground
      placement: 'full',
      requiredAction: 'dash', // cannot be jumped over; must phase through
      color: '#ffe63c',
    },
  },

  // Minimum fair reaction time (seconds) required before an obstacle of
  // a given requiredAction, given the player is starting from neutral
  // (not mid-recovery from a previous obstacle). Used to validate/author
  // pattern spacing - see patterns.js.
  MIN_REACTION_SEC: {
    jump: 0.65,
    'jump-precise': 0.85,
    'stay-low': 0.55,
    dash: 0.6,
  },

  // Difficulty phases, gated by survival time (seconds). Each phase
  // defines a speed ceiling for that phase and which pattern IDs are
  // eligible to be picked, plus the rest gap between patterns.
  PHASES: [
    {
      id: 1,
      label: 'Phase 1',
      startSec: 0,
      speedCap: 380,
      patternPool: ['A', 'B'],
      restGapSec: [1.6, 2.2],
    },
    {
      id: 2,
      label: 'Phase 2',
      startSec: 15,
      speedCap: 460,
      patternPool: ['A', 'B', 'C', 'E', 'F'],
      restGapSec: [1.4, 2.0],
    },
    {
      id: 3,
      label: 'Phase 3',
      startSec: 30,
      speedCap: 560,
      patternPool: ['B', 'C', 'D', 'E', 'F', 'G'],
      restGapSec: [1.2, 1.8],
    },
    {
      id: 4,
      label: 'Phase 4',
      startSec: 60,
      speedCap: 680,
      patternPool: ['C', 'D', 'F', 'G', 'H'],
      restGapSec: [1.0, 1.6],
    },
    {
      id: 5,
      label: 'Phase 5',
      startSec: 90,
      speedCap: 780,
      patternPool: ['D', 'G', 'H', 'I', 'J'],
      restGapSec: [0.9, 1.4],
    },
  ],

  NEAR_MISS: {
    // If an obstacle is cleared with less than this vertical gap (px),
    // it counts as a near miss.
    THRESHOLD_PX: 26,
    BASE_BONUS: 25,
    POPUP_LIFETIME_SEC: 0.9,
  },

  SCORE: {
    PER_SECOND: 10,
  },

  STORAGE_KEY: 'neonDash.highScore.v2',
};
