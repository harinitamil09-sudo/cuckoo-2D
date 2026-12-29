export class ZeroFrictionMechanism {
  constructor() {
    this.rotation = 0;
    this.angularVelocity = 0.6; // Starts with gentle perpetual spin
  }

  update(dt, airflow) {
    // Airflow accelerates the flywheel; zero friction means it never slows down
    if (airflow > 5) {
      const accel = (airflow / 100) * 3.2;
      this.angularVelocity = Math.min(18, this.angularVelocity + accel * dt);
    }
    this.rotation += this.angularVelocity * dt;
  }

  getRpm() {
    return Math.round((this.angularVelocity / (Math.PI * 2)) * 60);
  }

  draw(ctx, width, height) {
    const benchY = height * 0.72;
    const x = width * 0.25;
    const y = benchY - 125;

    ctx.save();
    ctx.translate(x, y);

    // Jewel-bearing magnetic aura
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 38);
    glow.addColorStop(0, "rgba(124, 198, 254, 0.25)");
    glow.addColorStop(1, "rgba(124, 198, 254, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();

    // Brass pedestal frame
    ctx.strokeStyle = "#b8893c";
    ctx.lineWidth = 3;
    ctx.strokeRect(-30, -30, 60, 60);

    // Spinning zero-friction flywheel
    ctx.save();
    ctx.rotate(this.rotation);
    ctx.strokeStyle = "#f5d28c";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.stroke();
    }

    // Jewel-bearing center
    ctx.fillStyle = "#7cc6fe";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.font = "11px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#9ec5e6";
    ctx.fillText("Zero-Friction Flywheel", 0, 48);

    ctx.restore();
  }
}
