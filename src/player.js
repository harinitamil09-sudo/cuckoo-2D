export class Player {
  constructor() {
    this.xRatio = 0.28; // Normalized horizontal position (0..1)
    this.vx = 0;
    this.yOffset = 0; // Vertical offset above ground (<= 0 when jumping)
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.walkTime = 0;
    this.isGrounded = true;
  }

  update(dt, input, width, height) {
    const moveSpeed = 260; // px/sec
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    if (dir !== 0) {
      this.facing = dir;
      this.vx += (dir * moveSpeed - this.vx) * Math.min(1, dt * 14);
      this.walkTime += dt * 10;
    } else {
      this.vx += (0 - this.vx) * Math.min(1, dt * 12);
    }

    // Update normalized x position
    if (width > 0) {
      this.xRatio += (this.vx * dt) / width;
      this.xRatio = Math.max(0.05, Math.min(0.95, this.xRatio));
    }

    // Jump
    if (input.jump && this.isGrounded) {
      this.vy = -420;
      this.isGrounded = false;
    }

    // Gravity
    if (!this.isGrounded) {
      this.vy += 1150 * dt;
      this.yOffset += this.vy * dt;
      if (this.yOffset >= 0) {
        this.yOffset = 0;
        this.vy = 0;
        this.isGrounded = true;
      }
    }
  }

  getWorldPos(width, height) {
    const groundY = height * 0.88;
    return {
      x: this.xRatio * width,
      y: groundY + this.yOffset,
      groundY,
    };
  }

  draw(ctx, width, height) {
    const { x, y, groundY } = this.getWorldPos(width, height);
    const speedRatio = Math.min(1, Math.abs(this.vx) / 220);
    const swing = Math.sin(this.walkTime) * 10 * speedRatio;
    const bob = Math.abs(Math.cos(this.walkTime)) * 3 * speedRatio;

    ctx.save();

    // Ground shadow
    const shadowScale = Math.max(0.45, 1 + this.yOffset / 180);
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, groundY + 2, 22 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y - bob);
    ctx.scale(this.facing, 1);

    // Back leg
    ctx.strokeStyle = "#2b1d14";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, -26);
    ctx.lineTo(-4 - swing, -4);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = "#3d291c";
    ctx.beginPath();
    ctx.moveTo(4, -26);
    ctx.lineTo(4 + swing, -4);
    ctx.stroke();

    // Torso (clockmaker vest + shirt)
    ctx.fillStyle = "#5c3b24";
    ctx.strokeStyle = "#26150a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-13, -60, 26, 36, 6);
    ctx.fill();
    ctx.stroke();

    // Leather apron
    ctx.fillStyle = "#7a4427";
    ctx.fillRect(-10, -52, 20, 28);

    // Brass buckle
    ctx.fillStyle = "#e0b35c";
    ctx.fillRect(-4, -44, 8, 5);

    // Head
    ctx.fillStyle = "#e8c39e";
    ctx.strokeStyle = "#3b2516";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -74, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair / cap
    ctx.fillStyle = "#3a2314";
    ctx.beginPath();
    ctx.arc(-1, -78, 13, Math.PI, 0, false);
    ctx.fill();

    // Brass goggles on forehead
    ctx.fillStyle = "#d1a14d";
    ctx.fillRect(2, -83, 11, 6);
    ctx.fillStyle = "#8ecae6";
    ctx.fillRect(4, -82, 7, 4);

    // Eye
    ctx.fillStyle = "#24160e";
    ctx.beginPath();
    ctx.arc(6, -73, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Front arm
    ctx.strokeStyle = "#d9b08c";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(2, -54);
    ctx.lineTo(6 - swing * 0.7, -34);
    ctx.stroke();

    ctx.restore();
  }
}
