export class HearthsSystem {
  constructor() {
    this.hearths = [
      { id: 1, label: "Hearth I", temp: 120, embers: [], overheated: false },
      { id: 2, label: "Hearth II", temp: 85, embers: [], overheated: false },
    ];
    this.ambientTemp = 25;
    this.overheatTemp = 750;
    this.maxTemp = 900;
    this.valveMode = "both"; // "both" | "h1" | "h2"
  }

  cycleValve() {
    const order = ["both", "h1", "h2"];
    const idx = order.indexOf(this.valveMode);
    this.valveMode = order[(idx + 1) % order.length];
    return this.valveMode;
  }

  getValveLabel() {
    if (this.valveMode === "h1") return "Hearth I";
    if (this.valveMode === "h2") return "Hearth II";
    return "Both";
  }

  update(dt, airflow, bellowsActive) {
    const h1 = this.hearths[0];
    const h2 = this.hearths[1];

    // Direct airflow routing from bellows to both hearths
    const totalBoost = (airflow / 100) * (bellowsActive ? 150 : 50);
    const s1 = this.valveMode === "both" ? 0.5 : this.valveMode === "h1" ? 1 : 0;
    const s2 = this.valveMode === "both" ? 0.5 : this.valveMode === "h2" ? 1 : 0;

    h1.temp += totalBoost * s1 * dt;
    h2.temp += totalBoost * s2 * dt;

    // Connected brass duct transfers heat between Hearth I and Hearth II
    const diff = h1.temp - h2.temp;
    const transfer = diff * 0.45 * dt;
    h1.temp -= transfer * 0.35;
    h2.temp += transfer;

    // Natural cooling toward ambient & overheat check
    for (const h of this.hearths) {
      h.temp -= (h.temp - this.ambientTemp) * 0.06 * dt;
      h.temp = Math.max(this.ambientTemp, Math.min(this.maxTemp, h.temp));
      h.overheated = h.temp >= this.overheatTemp;

      // Spawn embers when hot
      if (h.temp > 220 && Math.random() < (h.temp / this.maxTemp) * 0.35) {
        h.embers.push({
          x: (Math.random() - 0.5) * 34,
          y: 0,
          vx: (Math.random() - 0.5) * 18,
          vy: -25 - Math.random() * 40,
          alpha: 0.9,
          r: 1.5 + Math.random() * 2,
        });
      }

      for (let i = h.embers.length - 1; i >= 0; i--) {
        const e = h.embers[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.alpha -= dt * 0.9;
        if (e.alpha <= 0) h.embers.splice(i, 1);
      }
    }
  }

  getPositions(width, height) {
    const benchY = height * 0.72;
    const h1X = width * 0.74;
    const h2X = width * 0.89;
    return { benchY, h1X, h2X };
  }

  draw(ctx, width, height) {
    const { benchY, h1X, h2X } = this.getPositions(width, height);
    const bellowsPipeX = width * 0.48 + 150 * 1.25;

    ctx.save();

    // 1. Connecting brass air/heat duct from bellows to Hearth I, and Hearth I to Hearth II
    ctx.strokeStyle = "#9e7330";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(bellowsPipeX, benchY - 28);
    ctx.lineTo(h1X, benchY - 28);
    ctx.lineTo(h2X, benchY - 28);
    ctx.stroke();

    // Highlight on connecting duct
    ctx.strokeStyle = "#e0b35c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bellowsPipeX, benchY - 30);
    ctx.lineTo(h2X, benchY - 30);
    ctx.stroke();

    // Brass diverter valve at junction before Hearth I
    const valveX = (bellowsPipeX + h1X) * 0.5;
    const valveY = benchY - 28;
    ctx.fillStyle = "#d1a14d";
    ctx.strokeStyle = "#2b180d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(valveX, valveY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Valve handle angle indicates routing
    const angle = this.valveMode === "h1" ? -0.6 : this.valveMode === "h2" ? 0.6 : 0;
    ctx.save();
    ctx.translate(valveX, valveY);
    ctx.rotate(angle);
    ctx.fillStyle = "#9c4b27";
    ctx.fillRect(-12, -3, 24, 6);
    ctx.restore();

    // 2. Draw both hearths
    this.drawHearth(ctx, h1X, benchY, this.hearths[0]);
    this.drawHearth(ctx, h2X, benchY, this.hearths[1]);

    ctx.restore();
  }

  drawHearth(ctx, x, benchY, hearth) {
    const heatRatio = (hearth.temp - this.ambientTemp) / (this.maxTemp - this.ambientTemp);
    const w = 78;
    const h = 84;
    const topY = benchY - h;

    ctx.save();

    // Warm glow behind hearth
    if (heatRatio > 0.1) {
      const glow = ctx.createRadialGradient(x, benchY - 28, 6, x, benchY - 28, 70 + heatRatio * 55);
      glow.addColorStop(0, `rgba(255, 120, 30, ${0.2 + heatRatio * 0.45})`);
      glow.addColorStop(1, "rgba(255, 80, 10, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, benchY - 28, 70 + heatRatio * 55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brick/stone forge body
    ctx.fillStyle = "#3b2c26";
    ctx.strokeStyle = "#1c120e";
    ctx.lineWidth = 2;
    ctx.fillRect(x - w / 2, topY, w, h);
    ctx.strokeRect(x - w / 2, topY, w, h);

    // Chimney flue
    ctx.fillStyle = "#2b201c";
    ctx.fillRect(x - 16, topY - 36, 32, 36);
    ctx.strokeRect(x - 16, topY - 36, 32, 36);

    // Firebox opening
    ctx.fillStyle = "#140b08";
    ctx.beginPath();
    ctx.arc(x, benchY - 26, 22, Math.PI, 0, false);
    ctx.lineTo(x + 22, benchY - 6);
    ctx.lineTo(x - 22, benchY - 6);
    ctx.closePath();
    ctx.fill();

    // Glowing coal bed & flames
    const flameH = 8 + heatRatio * 26;
    const coalGrad = ctx.createLinearGradient(x, benchY - 6, x, benchY - 6 - flameH);
    coalGrad.addColorStop(0, "#ff4d00");
    coalGrad.addColorStop(0.6, "#ff9e1b");
    coalGrad.addColorStop(1, "rgba(255, 230, 120, 0)");
    ctx.fillStyle = coalGrad;
    ctx.beginPath();
    ctx.ellipse(x, benchY - 12, 18, flameH * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Embers
    for (const e of hearth.embers) {
      ctx.fillStyle = `rgba(255, 190, 70, ${e.alpha})`;
      ctx.beginPath();
      ctx.arc(x + e.x, benchY - 16 + e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Forge Temperature Indicator (vertical thermometer on right side of hearth)
    const indX = x + w / 2 + 10;
    const indY = topY + 10;
    const indH = 64;
    ctx.fillStyle = "#1f1510";
    ctx.strokeStyle = "#8a6232";
    ctx.lineWidth = 1.5;
    ctx.fillRect(indX, indY, 10, indH);
    ctx.strokeRect(indX, indY, 10, indH);

    const fillH = Math.max(2, heatRatio * (indH - 4));
    const tempColor = heatRatio > 0.75 ? "#ff4d2e" : heatRatio > 0.4 ? "#ffaa2b" : "#d97a36";
    ctx.fillStyle = tempColor;
    ctx.fillRect(indX + 2, indY + indH - 2 - fillH, 6, fillH);

    // Label & numeric temperature
    ctx.font = "11px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = hearth.overheated ? "#ff5c40" : "#f5d28c";
    ctx.fillText(hearth.overheated ? "⚠ OVERHEAT!" : hearth.label, x, topY - 42);
    ctx.fillStyle = tempColor;
    ctx.fillText(`${Math.round(hearth.temp)}°C`, x, topY + 16);

    ctx.restore();
  }
}
