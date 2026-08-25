import { CONFIG } from './config.js';

export class Player {
  constructor() {
    this.width = CONFIG.PLAYER.WIDTH;
    this.height = CONFIG.PLAYER.HEIGHT;
    this.x = CONFIG.PLAYER.X_POSITION;
    this.groundY = CONFIG.LOGICAL_HEIGHT - CONFIG.GROUND_HEIGHT;
    this.reset();
  }

  reset() {
    this.y = this.groundY - this.height;
    this.velocityY = 0;
    this.onGround = true;
    this.squash = 1;

    // Dash state
    this.isDashing = false;
    this.dashTimer = 0; // counts down while dashing
    this.dashCooldownTimer = 0; // counts down after a dash ends
    this.dashBufferedJump = false; // if jump was pressed during dash, honor it right after
  }

  jump() {
    if (this.isDashing) {
      // Buffer the input rather than dropping it, so a jump pressed
      // mid-dash still feels responsive once the dash ends.
      this.dashBufferedJump = true;
      return;
    }
    if (!this.onGround) return;
    this.velocityY = CONFIG.PLAYER.JUMP_VELOCITY;
    this.onGround = false;
    this.squash = 1.25;
  }

  dash() {
    if (this.isDashing) return false;
    if (this.dashCooldownTimer > 0) return false;
    this.isDashing = true;
    this.dashTimer = CONFIG.DASH.DURATION_SEC;
    this.dashCooldownTimer = CONFIG.DASH.COOLDOWN_SEC;
    return true;
  }

  // 0..1, for a HUD cooldown meter. 1 = fully ready.
  getDashReadiness() {
    if (this.dashCooldownTimer <= 0) return 1;
    return 1 - this.dashCooldownTimer / CONFIG.DASH.COOLDOWN_SEC;
  }

  update(dt) {
    // Dash timers
    if (this.isDashing) {
      this.dashTimer -= dt;
      if (this.dashTimer <= 0) {
        this.isDashing = false;
        if (this.dashBufferedJump) {
          this.dashBufferedJump = false;
          // Only honor the buffered jump if it's still recent-feeling
          // and the player is in a state where jumping makes sense.
          if (this.onGround) {
            this.velocityY = CONFIG.PLAYER.JUMP_VELOCITY;
            this.onGround = false;
            this.squash = 1.25;
          }
        }
      }
    }
    if (this.dashCooldownTimer > 0) {
      this.dashCooldownTimer -= dt;
      if (this.dashCooldownTimer < 0) this.dashCooldownTimer = 0;
    }

    // Physics still runs during a dash (dash grants invulnerability,
    // not flight) so jump arcs remain predictable and combinable.
    this.velocityY += CONFIG.PLAYER.GRAVITY * dt;
    if (this.velocityY > CONFIG.PLAYER.MAX_FALL_SPEED) {
      this.velocityY = CONFIG.PLAYER.MAX_FALL_SPEED;
    }
    this.y += this.velocityY * dt;

    const floorY = this.groundY - this.height;
    if (this.y >= floorY) {
      this.y = floorY;
      this.velocityY = 0;
      if (!this.onGround) this.squash = 0.8;
      this.onGround = true;
    }

    this.squash += (1 - this.squash) * Math.min(1, dt * 10);
  }

  getBounds() {
    const inset = 6;
    return {
      x: this.x + inset,
      y: this.y + inset,
      width: this.width - inset * 2,
      height: this.height - inset * 2,
    };
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;

    // Afterimage trail while dashing - cheap, reads clearly as
    // "currently invulnerable" without needing particle assets.
    if (this.isDashing) {
      for (let i = 1; i <= 3; i++) {
        ctx.globalAlpha = 0.18 * (4 - i);
        ctx.fillStyle = '#ffd23c';
        ctx.fillRect(this.x - i * 14, this.y, this.width, this.height);
      }
      ctx.globalAlpha = 1;
    }

    ctx.translate(cx, cy);
    ctx.scale(1 / this.squash, this.squash);
    ctx.translate(-cx, -cy);

    const bodyColor = this.isDashing ? '#ffd23c' : '#2ee6d6';
    ctx.fillStyle = bodyColor;
    ctx.shadowColor = bodyColor;
    ctx.shadowBlur = this.isDashing ? 26 : 16;
    ctx.fillRect(this.x, this.y, this.width, this.height);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(this.x + 6, this.y + 10, this.width - 12, 8);

    ctx.restore();
  }
}
