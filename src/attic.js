export class AtticEnvironment {
  constructor() {
    this.time = 0;
    this.lastTickIndex = -1;
    this.motes = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.008,
      vy: -0.004 - Math.random() * 0.01,
      alpha: 0.2 + Math.random() * 0.45,
    }));
  }

  update(dt, audio) {
    this.time += dt;

    // Gentle clock tick every 1 second
    const tickIndex = Math.floor(this.time);
    if (tickIndex !== this.lastTickIndex) {
      this.lastTickIndex = tickIndex;
      if (audio) {
        audio.playTick(tickIndex % 2 === 1);
      }
    }

    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 0) m.y = 1;
      if (m.x < 0) m.x = 1;
      if (m.x > 1) m.x = 0;
    }
  }

  stirMotes(strength) {
    for (const m of this.motes) {
      m.vx += (Math.random() - 0.3) * strength * 0.03;
      m.vy -= Math.random() * strength * 0.02;
      m.vx = Math.max(-0.08, Math.min(0.08, m.vx));
      m.vy = Math.max(-0.08, Math.min(0.02, m.vy));
    }
  }

  draw(ctx, width, height) {
    const benchY = height * 0.72;

    // 1. Attic back wall gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, benchY);
    wallGrad.addColorStop(0, "#17100c");
    wallGrad.addColorStop(0.55, "#281b13");
    wallGrad.addColorStop(1, "#332217");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle vertical wood paneling lines
    ctx.strokeStyle = "rgba(15, 9, 6, 0.35)";
    ctx.lineWidth = 2;
    for (let x = 0; x < width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, benchY);
      ctx.stroke();
    }

    // 2. Angled attic ceiling beams / rafters
    this.drawRafters(ctx, width, height);

    // 3. Arched attic window (left-center)
    this.drawWindow(ctx, width * 0.22, height * 0.26, Math.min(width, height) * 0.16);

    // 4. Pinned clockwork blueprint on wall
    this.drawBlueprint(ctx, width * 0.44, height * 0.19, 130, 92);

    // 5. Hanging cuckoo clocks & wall gears
    this.drawWallClock(ctx, width * 0.72, height * 0.24, 1.0);
    this.drawWallClock(ctx, width * 0.85, height * 0.31, 0.75);
    this.drawGear(ctx, width * 0.61, height * 0.22, 28, 10, this.time * 0.4, "#8f6938");
    this.drawGear(ctx, width * 0.655, height * 0.27, 19, 8, -this.time * 0.6, "#b48647");

    // 5b. Master Pendulum with rocking escapement animation
    this.drawMasterPendulum(ctx, width * 0.34, height * 0.34);

    // 6. Floorboards below workbench
    const floorGrad = ctx.createLinearGradient(0, benchY, 0, height);
    floorGrad.addColorStop(0, "#1c120c");
    floorGrad.addColorStop(1, "#0f0906");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, benchY, width, height - benchY);

    // 7. Heavy oak workbench
    this.drawWorkbench(ctx, width, height, benchY);

    // 8. Flickering oil lamp on left of workbench
    this.drawOilLamp(ctx, width * 0.14, benchY);

    // 9. Volumetric light beam from window + dust motes
    this.drawLightAndMotes(ctx, width, height);
  }

  drawRafters(ctx, width, height) {
    ctx.fillStyle = "#1a110b";
    ctx.strokeStyle = "#0e0805";
    ctx.lineWidth = 2;

    // Left roof slope
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width * 0.28, 0);
    ctx.lineTo(0, height * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right roof slope
    ctx.beginPath();
    ctx.moveTo(width, 0);
    ctx.lineTo(width * 0.72, 0);
    ctx.lineTo(width, height * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top horizontal beam
    ctx.fillStyle = "#24170f";
    ctx.fillRect(0, 0, width, 26);
  }

  drawWindow(ctx, cx, cy, r) {
    ctx.save();
    // Night sky through window
    const skyGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    skyGrad.addColorStop(0, "#132038");
    skyGrad.addColorStop(1, "#2a3f63");
    ctx.fillStyle = skyGrad;

    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 0, false);
    ctx.lineTo(cx + r, cy + r * 0.9);
    ctx.lineTo(cx - r, cy + r * 0.9);
    ctx.closePath();
    ctx.fill();

    // Moon
    ctx.fillStyle = "#f4ebd0";
    ctx.beginPath();
    ctx.arc(cx + r * 0.35, cy - r * 0.25, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Window frame & mullions
    ctx.strokeStyle = "#3a2518";
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r * 0.9);
    ctx.moveTo(cx - r, cy + r * 0.15);
    ctx.lineTo(cx + r, cy + r * 0.15);
    ctx.stroke();
    ctx.restore();
  }

  drawBlueprint(ctx, x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.04);

    ctx.fillStyle = "#1f3e5a";
    ctx.strokeStyle = "#9ec5e6";
    ctx.lineWidth = 1.5;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Schematic circles
    ctx.beginPath();
    ctx.arc(w * 0.35, h * 0.5, 18, 0, Math.PI * 2);
    ctx.arc(w * 0.68, h * 0.48, 12, 0, Math.PI * 2);
    ctx.moveTo(w * 0.2, h * 0.78);
    ctx.lineTo(w * 0.82, h * 0.78);
    ctx.stroke();

    // Brass pin
    ctx.fillStyle = "#e0b35c";
    ctx.beginPath();
    ctx.arc(w * 0.5, 6, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawWallClock(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Pendulum
    const swing = Math.sin(this.time * Math.PI) * 0.24;
    ctx.save();
    ctx.translate(0, 38);
    ctx.rotate(swing);
    ctx.strokeStyle = "#c89b4b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 56);
    ctx.stroke();
    ctx.fillStyle = "#e4ba61";
    ctx.beginPath();
    ctx.arc(0, 58, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Clock house
    ctx.fillStyle = "#4d2f1c";
    ctx.strokeStyle = "#2b180d";
    ctx.lineWidth = 2;
    ctx.fillRect(-30, -25, 60, 68);
    ctx.strokeRect(-30, -25, 60, 68);

    // Pitched roof
    ctx.fillStyle = "#693f24";
    ctx.beginPath();
    ctx.moveTo(-38, -23);
    ctx.lineTo(0, -54);
    ctx.lineTo(38, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Clock face
    ctx.fillStyle = "#f2e4c9";
    ctx.beginPath();
    ctx.arc(0, 12, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8a6232";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hands
    ctx.strokeStyle = "#24160e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(Math.cos(this.time * 0.2 - Math.PI / 2) * 10, 12 + Math.sin(this.time * 0.2 - Math.PI / 2) * 10);
    ctx.moveTo(0, 12);
    ctx.lineTo(Math.cos(this.time * 1.2 - Math.PI / 2) * 14, 12 + Math.sin(this.time * 1.2 - Math.PI / 2) * 14);
    ctx.stroke();

    ctx.restore();
  }

  drawMasterPendulum(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    // Stepped escapement gear behind the anchor
    const stepAngle = Math.floor(this.time * 2) * (Math.PI / 12);
    this.drawGear(ctx, 0, 0, 22, 12, stepAngle, "#a87c3d");

    // Harmonic swing
    const swing = Math.sin(this.time * Math.PI) * 0.32;

    // Rocking brass escapement anchor
    ctx.save();
    ctx.rotate(swing * 0.6);
    ctx.strokeStyle = "#e0b35c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();

    // Swinging pendulum rod & bob
    ctx.save();
    ctx.rotate(swing);
    ctx.strokeStyle = "#c89b4b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 118);
    ctx.stroke();

    // Brass bob with subtle gleam
    const gleam = 0.7 + Math.sin(this.time * 4) * 0.2;
    ctx.fillStyle = "#e4ba61";
    ctx.strokeStyle = "#6e4c1b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 122, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 245, 210, ${gleam * 0.45})`;
    ctx.beginPath();
    ctx.arc(-5, 117, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Center pivot pin
    ctx.fillStyle = "#f5d28c";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawGear(ctx, x, y, radius, teeth, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#3b2714";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? radius : radius - 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#281b13";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawWorkbench(ctx, width, height, benchY) {
    // Bench top
    const topGrad = ctx.createLinearGradient(0, benchY, 0, benchY + 26);
    topGrad.addColorStop(0, "#684228");
    topGrad.addColorStop(1, "#452a18");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, benchY, width, 26);

    ctx.strokeStyle = "#29170c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, benchY);
    ctx.lineTo(width, benchY);
    ctx.stroke();

    // Bench apron
    ctx.fillStyle = "#362013";
    ctx.fillRect(0, benchY + 26, width, 22);
  }

  drawOilLamp(ctx, x, benchY) {
    const flicker = 0.92 + Math.sin(this.time * 11) * 0.05 + Math.cos(this.time * 17) * 0.03;
    ctx.save();
    // Warm glow
    const glow = ctx.createRadialGradient(x, benchY - 48, 4, x, benchY - 48, 130 * flicker);
    glow.addColorStop(0, "rgba(255, 195, 95, 0.35)");
    glow.addColorStop(1, "rgba(255, 150, 50, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, benchY - 48, 130 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Brass base
    ctx.fillStyle = "#b8893c";
    ctx.fillRect(x - 16, benchY - 18, 32, 18);
    ctx.fillStyle = "#8a6227";
    ctx.fillRect(x - 20, benchY - 6, 40, 6);

    // Glass chimney
    ctx.fillStyle = "rgba(255, 232, 185, 0.22)";
    ctx.strokeStyle = "rgba(255, 225, 170, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, benchY - 44, 14, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flame
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.ellipse(x, benchY - 42, 5 * flicker, 11 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawLightAndMotes(ctx, width, height) {
    ctx.save();
    const wx = width * 0.22;
    const wy = height * 0.26;

    const beamGrad = ctx.createLinearGradient(wx, wy, wx + width * 0.35, height * 0.85);
    beamGrad.addColorStop(0, "rgba(180, 210, 255, 0.10)");
    beamGrad.addColorStop(1, "rgba(180, 210, 255, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(wx - 40, wy - 20);
    ctx.lineTo(wx + 60, wy - 20);
    ctx.lineTo(wx + width * 0.42, height * 0.85);
    ctx.lineTo(wx + width * 0.12, height * 0.85);
    ctx.closePath();
    ctx.fill();

    // Dust motes
    for (const m of this.motes) {
      ctx.fillStyle = `rgba(255, 236, 195, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
