// Manages the DOM/CSS overlay screens and HUD widgets. Gameplay
// (game.js) tells this module what to show; this module never touches
// game state directly, and gameplay code never touches the DOM directly.

const els = {
  boot: document.getElementById('screen-boot'),
  menu: document.getElementById('screen-menu'),
  hud: document.getElementById('screen-hud'),
  pause: document.getElementById('screen-pause'),
  gameover: document.getElementById('screen-gameover'),

  btnStart: document.getElementById('btn-start'),
  btnPause: document.getElementById('btn-pause'),
  btnResume: document.getElementById('btn-resume'),
  btnRestart: document.getElementById('btn-restart'),

  menuHighScore: document.getElementById('menu-high-score'),
  hudScore: document.getElementById('hud-score'),
  finalScore: document.getElementById('final-score'),
  finalHighScore: document.getElementById('final-high-score'),
  newBestBadge: document.getElementById('new-best-badge'),
  deathReason: document.getElementById('death-reason'),

  touchZone: document.getElementById('touch-zone'),
  dashButton: document.getElementById('dash-button'),
  dashMeterWrap: document.getElementById('dash-meter-wrap'),
  dashMeterFill: document.getElementById('dash-meter-fill'),

  nearMissLayer: document.getElementById('near-miss-layer'),

  debugPanel: document.getElementById('debug-panel'),
  debugSpeed: document.getElementById('debug-speed'),
  debugPhase: document.getElementById('debug-phase'),
  debugPattern: document.getElementById('debug-pattern'),
  debugDashCd: document.getElementById('debug-dash-cd'),
  debugCombo: document.getElementById('debug-combo'),
};

const allScreens = [els.boot, els.menu, els.hud, els.pause, els.gameover];

function showOnly(...screensToShow) {
  for (const el of allScreens) {
    el.classList.toggle('hidden', !screensToShow.includes(el));
  }
}

const DEATH_REASONS = {
  GROUND: 'Hit a ground obstacle — jump earlier next time.',
  TALL: 'Clipped a tall obstacle — jump a beat earlier for full clearance.',
  OVERHEAD: 'Jumped into an overhead hazard — stay grounded or dash through it.',
  LASER: 'Hit a barrier — barriers can only be passed with a dash.',
};

export const ui = {
  els,

  showBoot() {
    showOnly(els.boot);
    els.dashButton.classList.add('hidden');
    els.dashMeterWrap.classList.add('hidden');
  },

  showMenu(highScore) {
    els.menuHighScore.textContent = highScore;
    showOnly(els.menu);
    els.dashButton.classList.add('hidden');
    els.dashMeterWrap.classList.add('hidden');
  },

  showPlaying() {
    showOnly(els.hud);
    els.dashButton.classList.remove('hidden');
    els.dashMeterWrap.classList.remove('hidden');
  },

  showPaused() {
    // HUD stays visible underneath the pause panel; dash controls
    // hide while paused since dash is a no-op outside PLAYING.
    showOnly(els.hud, els.pause);
    els.dashButton.classList.add('hidden');
    els.dashMeterWrap.classList.add('hidden');
  },

  showGameOver({ score, highScore, isNewBest, deathTypeId }) {
    els.finalScore.textContent = Math.floor(score);
    els.finalHighScore.textContent = Math.floor(highScore);
    els.newBestBadge.classList.toggle('hidden', !isNewBest);
    els.deathReason.textContent = DEATH_REASONS[deathTypeId] || '';
    showOnly(els.gameover);
    els.dashButton.classList.add('hidden');
    els.dashMeterWrap.classList.add('hidden');
  },

  updateScore(score) {
    els.hudScore.textContent = Math.floor(score);
  },

  updateDashMeter(readiness01) {
    els.dashMeterFill.style.width = `${Math.round(readiness01 * 100)}%`;
    els.dashMeterWrap.classList.toggle('ready', readiness01 >= 1);
  },

  // Floating "NEAR MISS! +25" style popup. Purely cosmetic DOM node,
  // removed after its animation finishes.
  showNearMissPopup(comboCount, bonus) {
    const el = document.createElement('div');
    el.className = 'near-miss-popup';
    el.textContent = comboCount > 1 ? `NEAR MISS ×${comboCount}  +${bonus}` : `NEAR MISS!  +${bonus}`;
    els.nearMissLayer.appendChild(el);
    setTimeout(() => el.remove(), 900);
  },

  setDebugVisible(visible) {
    els.debugPanel.classList.toggle('hidden', !visible);
  },

  updateDebug({ speed, phaseLabel, patternId, dashCooldownSec, combo }) {
    els.debugSpeed.textContent = Math.round(speed);
    els.debugPhase.textContent = phaseLabel;
    els.debugPattern.textContent = patternId || '-';
    els.debugDashCd.textContent = dashCooldownSec.toFixed(1);
    els.debugCombo.textContent = combo;
  },

  bindButtons({ onStart, onPauseToggle, onResume, onRestart }) {
    els.btnStart.addEventListener('click', onStart);
    els.btnPause.addEventListener('click', onPauseToggle);
    els.btnResume.addEventListener('click', onResume);
    els.btnRestart.addEventListener('click', onRestart);
  },
};
