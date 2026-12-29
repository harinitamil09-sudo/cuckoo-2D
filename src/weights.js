export class CuckooWeights {
  constructor() {
    this.weights = [
      { xRatio: 0.2, phase: 0.0, speed: 1.45, range: 0.24 },
      { xRatio: 0.39, phase: 2.1, speed: 1.95, range: 0.26 },
      { xRatio: 0.62, phase: 4.3, speed: 1.2, range: 0.22 },
    ];
  }

  update(dt, player, width, height) {
    const playerPos = player.getWorldPos(width, height);
    const groundY = height * 0.88;
    const now = performance.now() * 0.001;

    for (const w of this.weights) {
      const wx = w.xRatio * width;
      const t = (Math.sin(now * w.speed + w.phase) + 1) * 0.5; // 0..1
      const wy = groundY - 22 - t * (height * w.range);

      // Simple AABB/circle obstacle collision with player
      const dx = playerPos.x - wx;
      const dy = playerPos.y - 36 - wy;
      if (Math.abs(dx) < 22 && Math.abs(dy) < 34) {
        const pushDir = dx >= 0 ? 1 : -1;
        player.vx = pushDir * 240;
        player.xRatio = Math.max(0.05, Math.min(0.95, player.xRatio + (pushDir * 8) / width));
      }
    }
  }

  draw(ctx, width, height) {
    const groundY = height * 0.88;
    const now = performance.now() * 0.001;

    ctx.save();
    for (const w of this.weights) {
      const wx = w.xRatio * width;
      const t = (Math.sin(now * w.speed + w.phase) + 1) * 0.5;
      const wy = groundY - 22 - t * (height * w.range);

      // Brass chain from ceiling
      ctx.strokeStyle = "#8a6232";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(wx, 26);
      ctx.lineTo(wx, wy - 18);
      ctx.stroke();
      ctx.setLineDash([]);

      // Heavy pinecone/cylinder brass weight
      ctx.fillStyle = "#7a5228";
      ctx.strokeStyle = "#2b180d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(wx - 11, wy - 18, 22, 36, 6);
      ctx.fill();
      ctx.stroke();

      // Brass bands
      ctx.fillStyle = "#d1a14d";
      ctx.fillRect(wx - 11, wy - 10, 22, 4);
      ctx.fillRect(wx - 11, wy + 6, 22, 4);
    }
    ctx.restore();
  }
}
