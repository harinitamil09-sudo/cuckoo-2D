export class FrictionMechanism {
  constructor() {
    this.rotation = 0;
    this.angularVelocity = 0;
    this.friction = 0.88; // High-friction drag coefficient
    this.sparks = [];
  }

  update(dt, airflow, hearthTemp) {
    // High heat from Hearth I slightly eases the rusted friction
    const heatRelief = Math.max(0, (hearthTemp - 200) / 700) * 0.25;
    const effectiveFriction = Math.max(0.45, this.friction - heatRelief);

    // Airflow drives torque, resisted by high friction
    const driveTorque = (airflow / 100) * 6.5;
    const drag = this.angularVelocity * effectiveFriction * 2.8;

    this.angularVelocity = Math.max(0, this.angularVelocity + (driveTorque - drag) * dt);
    this.rotation += this.angularVelocity * dt;

    // Spawn friction sparks when grinding under load
    if (this.angularVelocity > 0.6 && effectiveFriction > 0.65 && Math.random() < 0.25) {
      this.sparks.push({
        x: (Math.random() - 0.5) * 16,
        y: (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 60,
        vy: -20 - Math.random() * 50,
        alpha: 1,
      });
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 120 * dt;
      s.alpha -= dt * 2.2;
      if (s.alpha <= 0) this.sparks.splice(i, 1);
    }

    return effectiveFriction;
  }

  draw(ctx, width, height) {
    const benchY = height * 0.72;
    const x = width * 0.14;
    const y = benchY - 125;

    ctx.save();
    ctx.translate(x, y);

    // Heavy iron mounting bracket
    ctx.fillStyle = "#2b2420";
    ctx.strokeStyle = "#14100e";
    ctx.lineWidth = 2;
    ctx.fillRect(-34, -34, 68, 68);
    ctx.strokeRect(-34, -34, 68, 68);

    // Rotating high-friction rusted gear
    ctx.save();
    ctx.rotate(this.rotation);
    ctx.fillStyle = "#6e4736";
    ctx.strokeStyle = "#361e14";
    ctx.lineWidth = 2;
    const teeth = 10;
    const rOuter = 26;
    const rInner = 20;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? rOuter : rInner;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#2b1d14";
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Friction brake shoe pressing against top of gear
    ctx.fillStyle = "#8a5a36";
    ctx.fillRect(-16, -32, 32, 8);

    // Friction sparks
    for (const s of this.sparks) {
      ctx.fillStyle = `rgba(255, 200, 90, ${s.alpha})`;
      ctx.fillRect(s.x, s.y - 24, 2.5, 2.5);
    }

    ctx.font = "11px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#d8c3a2";
    ctx.fillText("High-Friction Clutch", 0, 48);

    ctx.restore();
  }
}
