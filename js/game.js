import { CONFIG } from './config.js';
import { Player } from './player.js';
import { PatternSpawner } from './patterns.js';
import { getPhaseForTime, getSpeedForTime } from './difficulty.js';
import { ui } from './ui.js';
import { audio } from './audio.js';
import { monetization } from './monetization.js';
import { getHighScore, tryUpdateHighScore } from './storage.js';

export const GameState = Object.freeze({
  BOOT: 'BOOT',
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
});

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

// Vertical gap between two AABBs that are (assumed) not colliding.
// Returns 0 if they overlap vertically (e.g. player passed through an
// obstacle horizontally while dashing) - that's the tightest possible
// "near miss," which is the correct read for a well-timed dash.
function verticalGap(a, b) {
  if (a.y + a.height <= b.y) return b.y - (a.y + a.height);
  if (b.y + b.height <= a.y) return a.y - (b.y + b.height);
  return 0;
}

function horizontallyOverlapping(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x;
}

export class Game {
  constructor() {
    this.state = GameState.BOOT;
    this.player = new Player();
    this.spawner = new PatternSpawner();
    this.score = 0;
    this.survivalSec = 0;
    this.speed = CONFIG.WORLD.BASE_SPEED;
    this.phase = CONFIG.PHASES[0];
    this.groundY = CONFIG.LOGICAL_HEIGHT - CONFIG.GROUND_HEIGHT;
    this.groundScrollX = 0;
    this.highScore = getHighScore();
    this.nearMissCombo = 0;
    this.lastDeathTypeId = null;
    this.debugVisible = false;
  }

  // --- State transitions -------------------------------------------------

  goToMenu() {
    this.state = GameState.MENU;
    ui.showMenu(this.highScore);
  }

  startRun() {
    this.player.reset();
    this.spawner.reset();
    this.score = 0;
    this.survivalSec = 0;
    this.phase = CONFIG.PHASES[0];
    this.speed = CONFIG.WORLD.BASE_SPEED;
    this.nearMissCombo = 0;
    this.state = GameState.PLAYING;
    ui.showPlaying();
    ui.updateScore(0);
    ui.updateDashMeter(1);
    monetization.trackEvent('run_start');
  }

  requestJump() {
    if (this.state === GameState.PLAYING) {
      this.player.jump();
    } else if (this.state === GameState.MENU || this.state === GameState.GAME_OVER) {
      this.startRun();
    }
  }

  requestDash() {
    if (this.state !== GameState.PLAYING) return;
    const started = this.player.dash();
    if (started) audio.play('dash');
  }

  togglePause() {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
      ui.showPaused();
    } else if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      ui.showPlaying();
    }
  }

  toggleDebug() {
    this.debugVisible = !this.debugVisible;
    ui.setDebugVisible(this.debugVisible);
  }

  _onCollision(obstacle) {
    audio.play('collide');
    this.lastDeathTypeId = obstacle.typeId;
    this.state = GameState.GAME_OVER;
    const isNewBest = tryUpdateHighScore(this.score);
    if (isNewBest) this.highScore = Math.floor(this.score);
    monetization.trackEvent('run_end', {
      score: Math.floor(this.score),
      deathType: obstacle.typeId,
      isNewBest,
    });
    ui.showGameOver({
      score: this.score,
      highScore: this.highScore,
      isNewBest,
      deathTypeId: obstacle.typeId,
    });
  }

  restart() {
    this.startRun();
  }

  // --- Near-miss / combo scoring ------------------------------------------

  _processNearMiss(obstacle) {
    const playerBounds = this.player.getBounds();
    const obstacleBounds = obstacle.getBounds();

    if (horizontallyOverlapping(playerBounds, obstacleBounds)) {
      const gap = verticalGap(playerBounds, obstacleBounds);
      if (gap < obstacle.minVerticalGapSeen) obstacle.minVerticalGapSeen = gap;
    }

    const hasFullyPassed = obstacle.x + obstacle.width < playerBounds.x;
    if (hasFullyPassed && !obstacle.resolved) {
      obstacle.resolved = true;
      if (obstacle.minVerticalGapSeen <= CONFIG.NEAR_MISS.THRESHOLD_PX) {
        this.nearMissCombo += 1;
        const bonus = CONFIG.NEAR_MISS.BASE_BONUS * this.nearMissCombo;
        this.score += bonus;
        ui.showNearMissPopup(this.nearMissCombo, bonus);
        audio.play('nearmiss');
      } else {
        // Comfortable, non-close clearance resets the streak - the
        // combo is a reward for consistently risky play, not for
        // merely surviving.
        this.nearMissCombo = 0;
      }
    }
  }

  // --- Fixed-timestep update ---------------------------------------------
  update(dt) {
    if (this.state !== GameState.PLAYING) return;

    this.survivalSec += dt;
    this.phase = getPhaseForTime(this.survivalSec);
    this.speed = getSpeedForTime(this.survivalSec, this.phase);

    this.player.update(dt);
    this.spawner.update(dt, this.speed, this.phase);
    this.groundScrollX -= this.speed * dt;

    const speedRatio = this.speed / CONFIG.WORLD.BASE_SPEED;
    this.score += CONFIG.SCORE.PER_SECOND * speedRatio * dt;
    ui.updateScore(this.score);
    ui.updateDashMeter(this.player.getDashReadiness());

    // Collision check - skipped entirely while dashing (phase-through).
    if (!this.player.isDashing) {
      const playerBounds = this.player.getBounds();
      for (const obstacle of this.spawner.obstacles) {
        if (rectsOverlap(playerBounds, obstacle.getBounds())) {
          this._onCollision(obstacle);
          return;
        }
      }
    }

    for (const obstacle of this.spawner.obstacles) {
      this._processNearMiss(obstacle);
    }

    if (this.debugVisible) {
      ui.updateDebug({
        speed: this.speed,
        phaseLabel: this.phase.label,
        patternId: this.spawner._activePatternId,
        dashCooldownSec: this.player.dashCooldownTimer,
        combo: this.nearMissCombo,
      });
    }
  }

  // --- Rendering (canvas) -------------------------------------------------
  render(ctx) {
    const w = CONFIG.LOGICAL_WIDTH;
    const h = CONFIG.LOGICAL_HEIGHT;

    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#141428';
    for (let i = 0; i < 8; i++) {
      const bw = 60;
      const bh = 60 + ((i * 37) % 120);
      const bx = i * 140 - ((this.groundScrollX * 0.2) % 140);
      ctx.fillRect(bx, this.groundY - bh, bw, bh);
    }

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, this.groundY, w, CONFIG.GROUND_HEIGHT);
    ctx.strokeStyle = '#2ee6d6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.lineTo(w, this.groundY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(46,230,214,0.25)';
    ctx.lineWidth = 2;
    const tickSpacing = 40;
    const offset = ((this.groundScrollX % tickSpacing) + tickSpacing) % tickSpacing;
    for (let x = -tickSpacing + offset; x < w; x += tickSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, this.groundY + 10);
      ctx.lineTo(x + 16, this.groundY + 10);
      ctx.stroke();
    }

    this.spawner.render(ctx);
    this.player.render(ctx);

    if (this.debugVisible && this.state === GameState.PLAYING) {
      this._renderDebugHitboxes(ctx);
    }
  }

  _renderDebugHitboxes(ctx) {
    ctx.save();
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 1.5;
    const pb = this.player.getBounds();
    ctx.strokeRect(pb.x, pb.y, pb.width, pb.height);

    ctx.strokeStyle = '#ff0055';
    for (const o of this.spawner.obstacles) {
      const ob = o.getBounds();
      ctx.strokeRect(ob.x, ob.y, ob.width, ob.height);
    }
    ctx.restore();
  }
}
