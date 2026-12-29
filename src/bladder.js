export class AirBladder {
  constructor({ label = "Bladder", capacity = 50, offsetX = 0, offsetY = 0, color = "#7c3622" } = {}) {
    this.label = label;
    this.capacity = capacity;
    this.volume = 0;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.color = color;
  }

  get inflation() {
    return this.capacity > 0 ? Math.min(1, this.volume / this.capacity) : 0;
  }

  fill(amount) {
    const prev = this.volume;
    this.volume = Math.min(this.capacity, this.volume + amount);
    return this.volume - prev;
  }

  release(amount) {
    const released = Math.min(this.volume, amount);
    this.volume -= released;
    return released;
  }

  draw(ctx, anchorX, anchorY) {
    const x = anchorX + this.offsetX;
    const y = anchorY + this.offsetY;
    const inf = this.inflation;

    // Swell radius based on inflation
    const rx = 14 + inf * 12;
    const ry = 18 + inf * 14;

    ctx.save();

    // Brass connector stem
    ctx.strokeStyle = "#b9893b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + ry * 0.6);
    ctx.lineTo(x, anchorY);
    ctx.stroke();

    // Leather bladder pouch
    ctx.fillStyle = this.color;
    ctx.strokeStyle = "#2b120b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle highlight when inflated
    if (inf > 0.1) {
      ctx.fillStyle = `rgba(255, 220, 175, ${0.08 + inf * 0.16})`;
      ctx.beginPath();
      ctx.ellipse(x - rx * 0.28, y - ry * 0.25, rx * 0.35, ry * 0.4, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brass collar at bottom
    ctx.fillStyle = "#d1a14d";
    ctx.fillRect(x - 6, y + ry - 3, 12, 5);

    ctx.restore();
  }
}
