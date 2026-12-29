// Playable Conservatory Keeper Character with Idle & Walking 2D Animations

class ConservatoryKeeper {
  constructor() {
    this.x = 180;
    this.y = 200;
    this.vx = 0;
    this.vy = 0;
    this.targetX = 180;
    this.targetY = 200;
    this.speed = 230; // px per second
    this.accel = 14; // smoothing factor
    this.facing = 1; // 1 = right, -1 = left
    this.isWalking = false;
    this.walkCycle = 0;
    this.idleTime = 0;
    this.keys = new Set();
  }

  moveTo(x, y) {
    this.targetX = x;
    this.targetY = y;
  }

  update(dt, boundsWidth, boundsHeight, obstacles = []) {
    let dx = 0;
    let dy = 0;

    // Keyboard movement (WASD / Arrows)
    if (this.keys.has("ArrowLeft") || this.keys.has("a") || this.keys.has("A")) dx -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("d") || this.keys.has("D")) dx += 1;
    if (this.keys.has("ArrowUp") || this.keys.has("w") || this.keys.has("W")) dy -= 1;
    if (this.keys.has("ArrowDown") || this.keys.has("s") || this.keys.has("S")) dy += 1;

    let desiredVx = 0;
    let desiredVy = 0;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      desiredVx = (dx / len) * this.speed;
      desiredVy = (dy / len) * this.speed;
      this.targetX = this.x;
      this.targetY = this.y;
    } else {
      const tdx = this.targetX - this.x;
      const tdy = this.targetY - this.y;
      const dist = Math.hypot(tdx, tdy);

      if (dist > 4) {
        desiredVx = (tdx / dist) * this.speed;
        desiredVy = (tdy / dist) * this.speed;
      }
    }

    // Smooth exponential interpolation for silky acceleration & deceleration
    const blend = 1 - Math.exp(-this.accel * dt);
    this.vx += (desiredVx - this.vx) * blend;
    this.vy += (desiredVy - this.vy) * blend;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const currentSpeed = Math.hypot(this.vx, this.vy);
    this.isWalking = currentSpeed > 12;
    if (Math.abs(this.vx) > 8) {
      this.facing = this.vx > 0 ? 1 : -1;
    }

    // Clamp within stage walls and zero velocity on impact
    const pad = 26;
    if (this.x <= pad) {
      this.x = pad;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x >= boundsWidth - pad) {
      this.x = boundsWidth - pad;
      if (this.vx > 0) this.vx = 0;
    }
    if (this.y <= pad + 16) {
      this.y = pad + 16;
      if (this.vy < 0) this.vy = 0;
    } else if (this.y >= boundsHeight - pad) {
      this.y = boundsHeight - pad;
      if (this.vy > 0) this.vy = 0;
    }

    // Circle-vs-circle collision against planted bell-jar objects
    const playerRadius = 14;
    for (const obs of obstacles) {
      const ox = this.x - obs.x;
      const oy = this.y - obs.y;
      const dist = Math.hypot(ox, oy);
      const minDist = playerRadius + obs.r;
      if (dist > 0 && dist < minDist) {
        const push = minDist - dist;
        this.x += (ox / dist) * push;
        this.y += (oy / dist) * push;
      }
    }

    if (this.isWalking) {
      this.walkCycle += dt * 11;
    } else {
      this.idleTime += dt * 3;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    const bob = this.isWalking
      ? Math.abs(Math.sin(this.walkCycle)) * -4
      : Math.sin(this.idleTime) * 1.8;

    const legSwing = this.isWalking ? Math.sin(this.walkCycle) * 7 : 0;
    const armSwing = this.isWalking ? Math.cos(this.walkCycle) * 6 : Math.sin(this.idleTime * 0.8) * 1.5;

    // Soft ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 22, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);

    // Boots (walking stride)
    ctx.strokeStyle = "#4a3222";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(-4 + legSwing, 20);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, 10);
    ctx.lineTo(4 - legSwing, 20);
    ctx.stroke();

    // Flowing Emerald Cloak
    ctx.fillStyle = "#1f5c48";
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.quadraticCurveTo(-14, 8, -11 - legSwing * 0.3, 15);
    ctx.lineTo(11 + legSwing * 0.2, 15);
    ctx.quadraticCurveTo(13, 6, 9, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass-trimmed Tunic collar
    ctx.fillStyle = "#d4af37";
    ctx.beginPath();
    ctx.ellipse(0, -6, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = "#f4d3b8";
    ctx.beginPath();
    ctx.arc(0, -15, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Expressive Eye
    ctx.fillStyle = "#1a2822";
    ctx.beginPath();
    ctx.arc(3.5, -15.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheek
    ctx.fillStyle = "rgba(241, 148, 138, 0.45)";
    ctx.beginPath();
    ctx.arc(1.5, -13, 2, 0, Math.PI * 2);
    ctx.fill();

    // Wide-brimmed Botanical Hat
    ctx.fillStyle = "#173d30";
    ctx.strokeStyle = "#e8c872";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -21, 15, 4, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-8, -21);
    ctx.quadraticCurveTo(0, -34, 8, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden Moonbell flower on hat brim
    ctx.fillStyle = "#f0d78c";
    ctx.beginPath();
    ctx.arc(-6, -22, 3, 0, Math.PI * 2);
    ctx.fill();

    // Tuning-fork / Chime Wand in hand
    ctx.save();
    ctx.translate(8, -2 + armSwing * 0.4);
    ctx.rotate(this.isWalking ? 0.25 : 0.1 + Math.sin(this.idleTime) * 0.06);
    ctx.strokeStyle = "#e8c872";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10, -12);
    ctx.stroke();

    // Glowing wand tip
    ctx.fillStyle = "#76d7c4";
    ctx.shadowColor = "#76d7c4";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(10, -12, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}

window.ConservatoryKeeper = ConservatoryKeeper;
