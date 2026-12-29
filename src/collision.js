export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function getPlayerBounds(player, width, height) {
  const pos = player.getWorldPos(width, height);
  return {
    x: pos.x - 14,
    y: pos.y - 82,
    w: 28,
    h: 82,
  };
}

export function resolveObstacleCollisions(player, obstacles, width, height) {
  const pBox = getPlayerBounds(player, width, height);
  let hit = false;

  for (const obs of obstacles) {
    if (rectsOverlap(pBox, obs)) {
      hit = true;
      const pCenterX = pBox.x + pBox.w * 0.5;
      const oCenterX = obs.x + obs.w * 0.5;
      const pushDir = pCenterX >= oCenterX ? 1 : -1;

      player.vx = pushDir * 250;
      player.xRatio = Math.max(0.05, Math.min(0.95, player.xRatio + (pushDir * 10) / width));
    }
  }

  return hit;
}
