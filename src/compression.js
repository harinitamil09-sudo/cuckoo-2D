export class CompressionMechanism {
  constructor() {
    this.flywheelAngle = 0;
    this.pistonOffset = 0;
    this.airflow = 0; // 0..100
    this.airStreams = [];
  }

  update(dt, pressure, compressionDelta) {
    // Target airflow driven by manifold pressure + active compression stroke
    const strokeBoost = compressionDelta > 0.002 ? compressionDelta * 140 : 0;
    const targetAirflow = Math.min(100, pressure * 0.85 + strokeBoost);
    this.airflow += (targetAirflow - this.airflow) * Math.min(1, dt * 8);

    // Spin flywheel & drive piston proportional to airflow
    const speed = 1.2 + (this.airflow / 100) * 10;
    this.flywheelAngle += speed * dt;
    this.pistonOffset = Math.sin(this.flywheelAngle) * 10;

    // Spawn airflow stream particles along the brass duct when airflow > 8
    if (this.airflow > 8 && Math.random() < (this.airflow / 100) * 0.65) {
      this.airStreams.push({
        t: 0, // 0..1 progress along manifold
        speed: 0.45 + (this.airflow / 100) * 0.9,
        alpha: 0.75,
      });
    }

    for (let i = this.airStreams.length - 1; i >= 0; i--) {
      const s = this.airStreams[i];
      s.t += s.speed * dt;
      s.alpha = Math.max(0, 0.8 * (1 - s.t));
      if (s.t >= 1) {
        this.airStreams.splice(i, 1);
      }
    }
  }

  draw(ctx, width, height) {
    const benchY = height * 0.72;
    const baseX = width * 0.48;
    const pipeY = benchY - 28;
    const mechX = baseX + 195;
    const mechY = pipeY - 12;

    ctx.save();

    // 1. Brass compressor housing & reciprocating piston
    ctx.fillStyle = "#4f3422";
    ctx.strokeStyle = "#26150a";
    ctx.lineWidth = 1.8;
    ctx.fillRect(mechX - 18, mechY - 16, 36, 28);
    ctx.strokeRect(mechX - 18, mechY - 16, 36, 28);

    // Piston rod
    ctx.strokeStyle = "#e0b35c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mechX - 12, mechY - 2);
    ctx.lineTo(mechX + 8 + this.pistonOffset, mechY - 2);
    ctx.stroke();

    // Spinning brass flywheel
    ctx.save();
    ctx.translate(mechX + 20, mechY - 2);
    ctx.rotate(this.flywheelAngle);
    ctx.strokeStyle = "#c89b4b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 14);
    ctx.stroke();
    ctx.restore();

    // 2. Animated airflow streaks along the manifold toward the hearths
    const startX = baseX + 70;
    const endX = width * 0.89;
    for (const s of this.airStreams) {
      const px = startX + (endX - startX) * s.t;
      ctx.strokeStyle = `rgba(210, 235, 255, ${s.alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px - 14, pipeY);
      ctx.lineTo(px, pipeY);
      ctx.stroke();
    }

    ctx.restore();
  }
}
