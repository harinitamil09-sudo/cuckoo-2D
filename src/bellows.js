import { AirBladder } from "./bladder.js";

export class BellowsMachine {
  constructor() {
    this.compression = 0; // 0 = expanded, 1 = compressed
    this.prevCompression = 0;
    this.pressure = 0; // 0..100
    this.cuckooCount = 0;
    this.cuckooTimer = 0; // > 0 while cuckoo bird is popped out
    this.puffs = [];
    this.isDragging = false;
    this.leverAnchor = { x: 0, y: 0 };
    this.leverTip = { x: 0, y: 0 };
    this.bladders = [
      new AirBladder({ label: "Primary", capacity: 50, offsetX: 88, offsetY: -54, color: "#7c3622" }),
      new AirBladder({ label: "Reserve", capacity: 50, offsetX: 128, offsetY: -46, color: "#692c1b" }),
    ];
  }

  getGeometry(width, height) {
    const benchY = height * 0.72;
    const baseX = width * 0.48;
    return { benchY, baseX };
  }

  isPointNearLever(px, py) {
    const dx = px - this.leverTip.x;
    const dy = py - this.leverTip.y;
    if (Math.hypot(dx, dy) < 42) return true;

    // Also allow clicking near the middle of the lever arm
    const midX = (this.leverAnchor.x + this.leverTip.x) * 0.5;
    const midY = (this.leverAnchor.y + this.leverTip.y) * 0.5;
    return Math.hypot(px - midX, py - midY) < 36;
  }

  setCompressionFromPointer(py, width, height) {
    const { benchY } = this.getGeometry(width, height);
    const minY = benchY - 210;
    const maxY = benchY - 70;
    const t = (py - minY) / (maxY - minY);
    this.compression = Math.max(0, Math.min(1, t));
  }

  update(dt, spaceHeld, audio, attic) {
    this.prevCompression = this.compression;

    if (spaceHeld && !this.isDragging) {
      // Auto-pump oscillation when holding Space
      const osc = (Math.sin(performance.now() * 0.008) + 1) * 0.5;
      this.compression += (osc - this.compression) * Math.min(1, dt * 14);
    } else if (!this.isDragging) {
      // Spring return to expanded state
      this.compression += (0 - this.compression) * Math.min(1, dt * 5.5);
    }

    // Pumping down builds pressure and fills air bladders
    const delta = this.compression - this.prevCompression;
    if (delta > 0.004) {
      const gain = delta * 88;
      this.pressure = Math.min(100, this.pressure + gain);
      for (const bladder of this.bladders) {
        bladder.fill(gain * 0.45);
      }
      if (audio) audio.playBellowsWhoosh(Math.min(1, delta * 18));
      if (attic && delta > 0.02) attic.stirMotes(delta * 10);
    } else {
      // Air bladders steadily release stored air to sustain pressure
      let sustained = 0;
      for (const bladder of this.bladders) {
        sustained += bladder.release(dt * 8);
      }
      this.pressure = Math.max(0, Math.min(100, this.pressure - dt * 10 + sustained * 0.6));
    }

    // Trigger cuckoo whistle at full pressure
    if (this.pressure >= 99.5 && this.cuckooTimer <= 0) {
      this.cuckooTimer = 1.15;
      this.cuckooCount += 1;
      this.pressure = 22;
      if (audio) audio.playCuckoo();
      if (attic) attic.stirMotes(1.6);
      this.spawnPuffs(14);
    }

    if (this.cuckooTimer > 0) {
      this.cuckooTimer = Math.max(0, this.cuckooTimer - dt);
    }

    // Update air puffs
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += dt * 18;
      p.alpha -= dt * 1.1;
      if (p.alpha <= 0) {
        this.puffs.splice(i, 1);
      }
    }
  }

  spawnPuffs(count) {
    for (let i = 0; i < count; i++) {
      this.puffs.push({
        x: this.whistlePos ? this.whistlePos.x : 0,
        y: this.whistlePos ? this.whistlePos.y : 0,
        vx: 40 + Math.random() * 90,
        vy: -50 - Math.random() * 70,
        r: 5 + Math.random() * 6,
        alpha: 0.75,
      });
    }
  }

  draw(ctx, width, height) {
    const { benchY, baseX } = this.getGeometry(width, height);
    const bellowsW = 150;
    const minH = 44;
    const maxH = 128;
    const currentH = maxH - this.compression * (maxH - minH);
    const bottomY = benchY - 14;
    const topY = bottomY - currentH;

    ctx.save();

    // 1. Wooden base plate on workbench
    ctx.fillStyle = "#52321d";
    ctx.strokeStyle = "#26150a";
    ctx.lineWidth = 2;
    ctx.fillRect(baseX - bellowsW * 0.65, bottomY, bellowsW * 1.3, 14);
    ctx.strokeRect(baseX - bellowsW * 0.65, bottomY, bellowsW * 1.3, 14);

    // 2. Brass manifold pipe to gauge & cuckoo box
    const pipeY = benchY - 28;
    ctx.strokeStyle = "#b9893b";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(baseX + bellowsW * 0.45, pipeY);
    ctx.lineTo(baseX + bellowsW * 1.25, pipeY);
    ctx.lineTo(baseX + bellowsW * 1.25, benchY - 115);
    ctx.stroke();

    // Pipe highlight
    ctx.strokeStyle = "#ebc673";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(baseX + bellowsW * 0.45, pipeY - 2);
    ctx.lineTo(baseX + bellowsW * 1.25 - 2, pipeY - 2);
    ctx.stroke();

    // 3. Accordion leather bellows
    const folds = 5;
    const foldH = currentH / folds;
    for (let i = 0; i < folds; i++) {
      const y0 = topY + i * foldH;
      const y1 = y0 + foldH;
      const inset = 14;

      ctx.fillStyle = i % 2 === 0 ? "#6e2c1e" : "#4f1d13";
      ctx.strokeStyle = "#2b0f09";
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(baseX - bellowsW * 0.5, y0);
      ctx.lineTo(baseX + bellowsW * 0.5, y0);
      ctx.lineTo(baseX + bellowsW * 0.5 - inset, (y0 + y1) * 0.5);
      ctx.lineTo(baseX + bellowsW * 0.5, y1);
      ctx.lineTo(baseX - bellowsW * 0.5, y1);
      ctx.lineTo(baseX - bellowsW * 0.5 + inset, (y0 + y1) * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 4. Top wooden paddle of bellows
    ctx.fillStyle = "#6e4427";
    ctx.strokeStyle = "#26150a";
    ctx.lineWidth = 2;
    ctx.fillRect(baseX - bellowsW * 0.58, topY - 14, bellowsW * 1.16, 14);
    ctx.strokeRect(baseX - bellowsW * 0.58, topY - 14, bellowsW * 1.16, 14);

    // 5. Pump lever & brass fulcrum
    const fulcrumX = baseX - bellowsW * 0.72;
    const fulcrumY = benchY - 95;
    this.leverAnchor = { x: baseX, y: topY - 7 };

    // Fulcrum post
    ctx.fillStyle = "#8a6227";
    ctx.fillRect(fulcrumX - 6, fulcrumY, 12, benchY - fulcrumY);

    // Lever arm extending left from top paddle through fulcrum
    const dx = fulcrumX - this.leverAnchor.x;
    const dy = fulcrumY - this.leverAnchor.y;
    const tipX = fulcrumX + dx * 0.85;
    const tipY = fulcrumY + dy * 0.85;
    this.leverTip = { x: tipX, y: tipY };

    ctx.strokeStyle = "#d1a14d";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(this.leverAnchor.x, this.leverAnchor.y);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Wooden handle grip
    ctx.fillStyle = this.isDragging ? "#f5c25b" : "#9c4b27";
    ctx.strokeStyle = "#2b1409";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fulcrum pin
    ctx.fillStyle = "#f2cf7e";
    ctx.beginPath();
    ctx.arc(fulcrumX, fulcrumY, 6, 0, Math.PI * 2);
    ctx.fill();

    // 6. Air Bladders mounted on the manifold
    for (const bladder of this.bladders) {
      bladder.draw(ctx, baseX, pipeY);
    }

    // 7. Pressure Gauge on the pipe
    this.drawGauge(ctx, baseX + bellowsW * 0.92, pipeY - 36, 26);

    // 7. Cuckoo Whistle Box at end of pipe
    const boxX = baseX + bellowsW * 1.25;
    const boxY = benchY - 145;
    this.whistlePos = { x: boxX + 26, y: boxY + 12 };
    this.drawCuckooBox(ctx, boxX, boxY);

    // 8. Air puffs
    for (const p of this.puffs) {
      ctx.fillStyle = `rgba(240, 236, 225, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawGauge(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = "#b8893c";
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f4ead5";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Danger zone arc
    ctx.strokeStyle = "#c94a38";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r - 5, -0.3, 0.7);
    ctx.stroke();

    // Needle
    const angle = -Math.PI * 0.8 + (this.pressure / 100) * (Math.PI * 1.5);
    ctx.strokeStyle = "#2b180d";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * (r - 6), y + Math.sin(angle) * (r - 6));
    ctx.stroke();

    ctx.fillStyle = "#8a6227";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCuckooBox(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = "#5c3820";
    ctx.strokeStyle = "#29170b";
    ctx.lineWidth = 2;
    ctx.fillRect(x - 28, y - 24, 56, 56);
    ctx.strokeRect(x - 28, y - 24, 56, 56);

    // Brass roof
    ctx.fillStyle = "#b8893c";
    ctx.beginPath();
    ctx.moveTo(x - 34, y - 24);
    ctx.lineTo(x, y - 48);
    ctx.lineTo(x + 34, y - 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Little cuckoo door
    ctx.fillStyle = "#1c1008";
    ctx.fillRect(x - 12, y - 8, 24, 26);

    // Pop-out cuckoo bird when triggered
    if (this.cuckooTimer > 0) {
      const pop = Math.sin((this.cuckooTimer / 1.15) * Math.PI);
      const bx = x + pop * 22;
      const by = y + 4;

      ctx.fillStyle = "#d99b38";
      ctx.beginPath();
      ctx.ellipse(bx, by, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Beak
      ctx.fillStyle = "#f5d28c";
      ctx.beginPath();
      ctx.moveTo(bx + 9, by - 2);
      ctx.lineTo(bx + 17, by);
      ctx.lineTo(bx + 9, by + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
