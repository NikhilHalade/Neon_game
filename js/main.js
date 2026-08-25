import { CONFIG } from './config.js';
import { Game, GameState } from './game.js';
import { InputManager } from './input.js';
import { ui } from './ui.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const gameRoot = document.getElementById('game-root');

const game = new Game();
const input = new InputManager();

// --- Canvas sizing / scaling ----------------------------------------------
// The game is designed around a fixed logical resolution (CONFIG.LOGICAL_*).
// We letterbox that into whatever the real viewport is, rather than
// stretching, so the aspect ratio and gameplay proportions never distort.

function resizeCanvas() {
  const availableWidth = gameRoot.clientWidth;
  const availableHeight = gameRoot.clientHeight;

  const logicalAspect = CONFIG.LOGICAL_WIDTH / CONFIG.LOGICAL_HEIGHT;
  const availableAspect = availableWidth / availableHeight;

  let cssWidth;
  let cssHeight;

  if (availableAspect > logicalAspect) {
    // Viewport is wider than the game -> letterbox left/right.
    cssHeight = availableHeight;
    cssWidth = cssHeight * logicalAspect;
  } else {
    // Viewport is taller/narrower than the game -> letterbox top/bottom.
    cssWidth = availableWidth;
    cssHeight = cssWidth / logicalAspect;
  }

  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;

  const dpr = Math.min(window.devicePixelRatio || 1, 2); // cap DPR for perf
  canvas.width = Math.round(CONFIG.LOGICAL_WIDTH * dpr);
  canvas.height = Math.round(CONFIG.LOGICAL_HEIGHT * dpr);

  // Draw everything in logical coordinates; this scale makes 1 unit
  // in our drawing code equal 1 logical pixel regardless of DPR.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  // Keep the touch zone matched to the canvas's on-screen box.
  const touchZone = document.getElementById('touch-zone');
  touchZone.style.width = `${cssWidth}px`;
  touchZone.style.height = `${cssHeight}px`;
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', resizeCanvas);

// --- Input wiring ------------------------------------------------------

input.bind(document.getElementById('touch-zone'), document.getElementById('dash-button'));
input.onJump(() => game.requestJump());
input.onDash(() => game.requestDash());
input.onPauseToggle(() => game.togglePause());
input.onDebugToggle(() => game.toggleDebug());

ui.bindButtons({
  onStart: () => game.startRun(),
  onPauseToggle: () => game.togglePause(),
  onResume: () => game.togglePause(),
  onRestart: () => game.restart(),
});

// --- Fixed-timestep loop -------------------------------------------------
// Update runs at a fixed dt for consistent physics; rendering happens
// once per animation frame using the latest state (no interpolation
// needed at this simple scale, but structured so it could be added).

const FIXED_DT_SEC = CONFIG.FIXED_TIMESTEP_MS / 1000;
let lastTime = 0;
let accumulator = 0;

function loop(currentTime) {
  requestAnimationFrame(loop);

  if (lastTime === 0) {
    lastTime = currentTime;
    return;
  }

  let frameDelta = currentTime - lastTime;
  lastTime = currentTime;
  frameDelta = Math.min(frameDelta, CONFIG.MAX_FRAME_DELTA_MS);

  accumulator += frameDelta;

  while (accumulator >= CONFIG.FIXED_TIMESTEP_MS) {
    game.update(FIXED_DT_SEC);
    accumulator -= CONFIG.FIXED_TIMESTEP_MS;
  }

  game.render(ctx);
}

// --- Boot ------------------------------------------------------------

function boot() {
  resizeCanvas();
  ui.showBoot();

  // Boot screen is instant here (no real assets to preload yet), but
  // keeping the state/transition in place means adding real asset
  // preloading later is a one-function change, not a restructure.
  setTimeout(() => {
    game.goToMenu();
  }, 300);

  requestAnimationFrame(loop);
}

boot();
