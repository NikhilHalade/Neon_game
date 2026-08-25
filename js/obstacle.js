import { CONFIG } from './config.js';

let _nextId = 1;

export class Obstacle {
  constructor(typeId, spawnX) {
    const def = CONFIG.OBSTACLE_TYPES[typeId];
    this.id = _nextId++;
    this.typeId = typeId;
    this.requiredAction = def.requiredAction;
    this.color = def.color;
    this.width = def.width;
    this.placement = def.placement;

    const groundY = CONFIG.LOGICAL_HEIGHT - CONFIG.GROUND_HEIGHT;

    if (def.placement === 'ground') {
      this.height = def.height;
      this.y = groundY - this.height;
    } else if (def.placement === 'overhead') {
      this.height = def.height; // distance down from screen top
      this.y = 0;
    } else if (def.placement === 'full') {
      this.height = groundY; // spans top of screen to the ground line
      this.y = 0;
    }

    this.x = spawnX;

    // Near-miss tracking (see game.js). We track the closest vertical
    // gap seen while horizontally near the player, then resolve it once
    // the obstacle has fully passed.
    this.everNear = false;
    this.minVerticalGapSeen = Infinity;
    this.resolved = false; // near-miss/safe-pass judged, only once
  }

  update(dt, speed) {
    this.x -= speed * dt;
  }

  isOffscreen() {
    return this.x + this.width < -20;
  }

  getBounds() {
    const inset = this.placement === 'full' ? 3 : 4;
    return {
      x: this.x + inset,
      y: this.y + inset,
      width: this.width - inset * 2,
      height: this.height - inset * 2,
    };
  }

  render(ctx) {
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;

    if (this.typeId === 'LASER') {
      // Pulsing barrier - clear telegraph that this one is dangerous
      // and different from a jumpable obstacle.
      const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 90);
      ctx.globalAlpha = 0.85;
      ctx.shadowBlur = 18 * pulse;
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.globalAlpha = 1;
    } else if (this.typeId === 'OVERHEAD') {
      ctx.shadowBlur = 14;
      ctx.fillRect(this.x, this.y, this.width, this.height);
      // Hazard stripes on the leading edge so it doesn't read as scenery.
      ctx.fillStyle = '#0a0a12';
      for (let i = 0; i < this.width; i += 16) {
        ctx.fillRect(this.x + i, this.y + this.height - 10, 8, 10);
      }
    } else {
      ctx.shadowBlur = 14;
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    ctx.shadowBlur = 0;
  }
}
