import { AtticAudio } from "./audio.js";
import { AtticEnvironment } from "./attic.js";
import { BellowsMachine } from "./bellows.js";
import { Player } from "./player.js";
import { HearthsSystem } from "./hearth.js";
import { CompressionMechanism } from "./compression.js";
import { FrictionMechanism } from "./friction.js";
import { ZeroFrictionMechanism } from "./zeroFriction.js";
import { CuckooWeights } from "./weights.js";
import { resolveObstacleCollisions } from "./collision.js";

const canvas = document.getElementById("attic-canvas");
const ctx = canvas.getContext("2d");

const pressureBar = document.getElementById("pressure-bar");
const pressureValue = document.getElementById("pressure-value");
const cuckooCountEl = document.getElementById("cuckoo-count");
const hearth1Bar = document.getElementById("hearth1-bar");
const hearth1TempEl = document.getElementById("hearth1-temp");
const hearth2Bar = document.getElementById("hearth2-bar");
const hearth2TempEl = document.getElementById("hearth2-temp");
const airflowBar = document.getElementById("airflow-bar");
const airflowValueEl = document.getElementById("airflow-value");
const valveToggle = document.getElementById("valve-toggle");
const frictionStatusEl = document.getElementById("friction-status");
const zeroFrictionRpmEl = document.getElementById("zero-friction-rpm");
const roomStateToggle = document.getElementById("room-state-toggle");
const levelToggle = document.getElementById("level-toggle");
const instantRestartBtn = document.getElementById("instant-restart-btn");
const soundToggle = document.getElementById("sound-toggle");
const endScreen = document.getElementById("end-screen");
const endTitle = document.getElementById("end-title");
const endMessage = document.getElementById("end-message");
const restartBtn = document.getElementById("restart-btn");

const audio = new AtticAudio();
const attic = new AtticEnvironment();
const bellows = new BellowsMachine();
const player = new Player();
const hearths = new HearthsSystem();
const compressor = new CompressionMechanism();
const frictionMech = new FrictionMechanism();
const zeroFrictionMech = new ZeroFrictionMechanism();
const cuckooWeights = new CuckooWeights();

let width = 0;
let height = 0;
let spaceHeld = false;
let interactHeld = false;
let manualDownHeld = false;
let roomState = "high-friction"; // "high-friction" | "zero-friction"
let currentLevel = 1; // 1 = Tutorial (no moving obstacles), 2 = Cuckoo Weights
const input = { left: false, right: false, jump: false };
let hitFlashTimer = 0;
let overheatTimer = 0;
let gameEnded = false;
const floatingTexts = [];
let lastTime = performance.now();

function spawnFloatingText(text, x, y, color = "#f5d28c") {
  floatingTexts.push({ text, x, y, vy: -36, alpha: 1, color });
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

// Unlock Web Audio on first user interaction
function unlockAudio() {
  audio.init();
}

canvas.addEventListener("pointerdown", (e) => {
  unlockAudio();
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;

  if (bellows.isPointNearLever(px, py)) {
    bellows.isDragging = true;
    canvas.classList.add("dragging");
    canvas.setPointerCapture(e.pointerId);
    bellows.setCompressionFromPointer(py, width, height);
    return;
  }

  // Click directly on the brass diverter valve on the manifold
  const { benchY, h1X } = hearths.getPositions(width, height);
  const bellowsPipeX = width * 0.48 + 150 * 1.25;
  const valveX = (bellowsPipeX + h1X) * 0.5;
  const valveY = benchY - 28;
  if (Math.hypot(px - valveX, py - valveY) < 22) {
    hearths.cycleValve();
    valveToggle.textContent = hearths.getValveLabel();
  }
});

canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    unlockAudio();
    const delta = e.deltaY > 0 ? 0.14 : -0.14;
    bellows.compression = Math.max(0, Math.min(1, bellows.compression + delta));
  },
  { passive: false }
);

canvas.addEventListener("pointermove", (e) => {
  if (!bellows.isDragging) return;
  const rect = canvas.getBoundingClientRect();
  const py = e.clientY - rect.top;
  bellows.setCompressionFromPointer(py, width, height);
});

function stopDrag() {
  bellows.isDragging = false;
  canvas.classList.remove("dragging");
}

canvas.addEventListener("pointerup", stopDrag);
canvas.addEventListener("pointercancel", stopDrag);

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    unlockAudio();
    spaceHeld = true;
  } else if (e.code === "KeyA" || e.code === "ArrowLeft") {
    unlockAudio();
    input.left = true;
  } else if (e.code === "KeyD" || e.code === "ArrowRight") {
    unlockAudio();
    input.right = true;
  } else if (e.code === "KeyW" || e.code === "ArrowUp") {
    unlockAudio();
    input.jump = true;
  } else if (e.code === "KeyS" || e.code === "ArrowDown") {
    unlockAudio();
    manualDownHeld = true;
  } else if (e.code === "KeyE") {
    unlockAudio();
    interactHeld = true;
  } else if (e.code === "KeyV") {
    unlockAudio();
    hearths.cycleValve();
    valveToggle.textContent = hearths.getValveLabel();
  } else if (e.code === "KeyR") {
    unlockAudio();
    toggleRoomState();
  } else if (e.code === "Backspace") {
    e.preventDefault();
    unlockAudio();
    resetGame();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space") {
    spaceHeld = false;
  } else if (e.code === "KeyA" || e.code === "ArrowLeft") {
    input.left = false;
  } else if (e.code === "KeyD" || e.code === "ArrowRight") {
    input.right = false;
  } else if (e.code === "KeyW" || e.code === "ArrowUp") {
    input.jump = false;
  } else if (e.code === "KeyS" || e.code === "ArrowDown") {
    manualDownHeld = false;
  } else if (e.code === "KeyE") {
    interactHeld = false;
  }
});

function toggleRoomState() {
  roomState = roomState === "high-friction" ? "zero-friction" : "high-friction";
  roomStateToggle.textContent = roomState === "high-friction" ? "High-Friction" : "Zero-Friction";
  audio.playValveClick();
  spawnFloatingText(`Room: ${roomStateToggle.textContent}`, width * 0.2, height * 0.55, "#7cc6fe");
}

roomStateToggle.addEventListener("click", () => {
  unlockAudio();
  toggleRoomState();
});

levelToggle.addEventListener("click", () => {
  unlockAudio();
  currentLevel = currentLevel === 1 ? 2 : 1;
  levelToggle.textContent = currentLevel === 1 ? "1 · Tutorial" : "2 · Weights";
});

valveToggle.addEventListener("click", () => {
  unlockAudio();
  hearths.cycleValve();
  valveToggle.textContent = hearths.getValveLabel();
  audio.playValveClick();
  spawnFloatingText(`Valve: ${hearths.getValveLabel()}`, width * 0.65, height * 0.64, "#f5d28c");
});

function showEndScreen(won, title, message) {
  gameEnded = true;
  endTitle.textContent = title;
  endTitle.style.color = won ? "#f5d28c" : "#ff6b52";
  endMessage.textContent = message;
  endScreen.classList.remove("hidden");
}

function resetGame() {
  bellows.pressure = 0;
  bellows.cuckooCount = 0;
  bellows.compression = 0;
  hearths.hearths[0].temp = 120;
  hearths.hearths[1].temp = 85;
  hearths.hearths[0].overheated = false;
  hearths.hearths[1].overheated = false;
  player.xRatio = 0.28;
  player.vx = 0;
  player.yOffset = 0;
  player.vy = 0;
  player.isGrounded = true;
  overheatTimer = 0;
  hitFlashTimer = 0;
  floatingTexts.length = 0;
  gameEnded = false;
  endScreen.classList.add("hidden");
}

restartBtn.addEventListener("click", (e) => {
  e.currentTarget.blur();
  resetGame();
});
instantRestartBtn.addEventListener("click", (e) => {
  e.currentTarget.blur();
  unlockAudio();
  resetGame();
  spawnFloatingText("Restarted!", width * 0.5, height * 0.45, "#f5d28c");
});

soundToggle.addEventListener("click", (e) => {
  e.currentTarget.blur();
  unlockAudio();
  const next = !audio.enabled;
  audio.setEnabled(next);
  soundToggle.textContent = next ? "🔊 Sound: On" : "🔇 Sound: Off";
});

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!gameEnded) {
    attic.update(dt, audio);
    player.update(dt, input, width, height);

    const playerPos = player.getWorldPos(width, height);
    const { baseX } = bellows.getGeometry(width, height);
    const nearBellows = Math.abs(playerPos.x - baseX) < 130;

    if (manualDownHeld && !bellows.isDragging) {
      bellows.compression = Math.min(1, bellows.compression + dt * 4.5);
    }

    const bellowsActive = spaceHeld || (nearBellows && interactHeld) || bellows.isDragging || manualDownHeld;
    bellows.update(dt, spaceHeld || (nearBellows && interactHeld), audio, attic);
    const compDelta = bellows.compression - bellows.prevCompression;
    compressor.update(dt, bellows.pressure, compDelta);
    hearths.update(dt, compressor.airflow, bellowsActive);
    const effectiveFriction = frictionMech.update(dt, compressor.airflow, hearths.hearths[0].temp);
    zeroFrictionMech.update(dt, compressor.airflow);
    if (currentLevel === 2) {
      const obstacleBoxes = cuckooWeights.getBounds(width, height);
      if (resolveObstacleCollisions(player, obstacleBoxes, width, height)) {
        if (hitFlashTimer <= 0) {
          audio.playBump();
          const pPos = player.getWorldPos(width, height);
          spawnFloatingText("Bump!", pPos.x, pPos.y - 90, "#ff6b52");
        }
        hitFlashTimer = 0.25;
      }
    }
    if (hitFlashTimer > 0) {
      hitFlashTimer = Math.max(0, hitFlashTimer - dt);
    }

    // Update floating feedback texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.alpha -= dt * 0.85;
      if (ft.alpha <= 0) floatingTexts.splice(i, 1);
    }

    // Win condition: 3 Cuckoo Calls
    if (bellows.cuckooCount >= 3) {
      audio.playVictory();
      showEndScreen(true, "🎉 Workshop Mastered!", "You triggered 3 Cuckoo Calls without overheating the hearths!");
    }

    // Lose condition: Either hearth overheated for 3 seconds
    if (hearths.hearths[0].overheated || hearths.hearths[1].overheated) {
      overheatTimer += dt;
      if (overheatTimer >= 3.0) {
        showEndScreen(false, "🔥 Forge Overheated!", "A hearth overheated for too long. Switch the valve [V] or ease off the bellows!");
      }
    } else {
      overheatTimer = Math.max(0, overheatTimer - dt * 0.5);
    }

    frictionStatusEl.textContent = `${effectiveFriction > 0.7 ? "High" : "Eased"} (${Math.round(effectiveFriction * 100)}%)`;
  }

  attic.draw(ctx, width, height);
  if (roomState === "high-friction") {
    frictionMech.draw(ctx, width, height);
  } else {
    zeroFrictionMech.draw(ctx, width, height);
  }
  hearths.draw(ctx, width, height);
  bellows.draw(ctx, width, height);
  compressor.draw(ctx, width, height);
  if (currentLevel === 2) {
    cuckooWeights.draw(ctx, width, height);
    ctx.save();
    ctx.font = "14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(26, 18, 12, 0.82)";
    ctx.fillRect(width * 0.5 - 245, 22, 490, 32);
    ctx.strokeStyle = "#c94a38";
    ctx.strokeRect(width * 0.5 - 245, 22, 490, 32);
    ctx.fillStyle = "#ff9e7d";
    ctx.fillText("Level 2: Dodge the moving cuckoo weights & keep hearths hot!", width * 0.5, 43);
    ctx.restore();
  } else {
    // Tutorial banner for Level 1
    ctx.save();
    ctx.font = "14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(26, 18, 12, 0.82)";
    ctx.fillRect(width * 0.5 - 245, 22, 490, 32);
    ctx.strokeStyle = "#c49552";
    ctx.strokeRect(width * 0.5 - 245, 22, 490, 32);
    ctx.fillStyle = "#f5d28c";
    ctx.fillText("Level 1 (Tutorial): Walk [A/D] & pump [E] or [Space] to heat hearths!", width * 0.5, 43);
    ctx.restore();
  }
  player.draw(ctx, width, height);

  if (hitFlashTimer > 0) {
    const pPos = player.getWorldPos(width, height);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 92, 64, ${hitFlashTimer * 3})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pPos.x, pPos.y - 40, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw floating feedback texts
  ctx.save();
  ctx.font = "bold 14px Georgia, serif";
  ctx.textAlign = "center";
  for (const ft of floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.alpha);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();

  if (nearBellows) {
    ctx.save();
    ctx.font = "13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(26, 18, 12, 0.85)";
    ctx.fillRect(baseX - 72, height * 0.72 - 195, 144, 24);
    ctx.strokeStyle = "#c49552";
    ctx.strokeRect(baseX - 72, height * 0.72 - 195, 144, 24);
    ctx.fillStyle = "#f5d28c";
    ctx.fillText("Hold [E] to Pump", baseX, height * 0.72 - 179);
    ctx.restore();
  }

  const pct = Math.round(bellows.pressure);
  pressureBar.style.width = `${pct}%`;
  pressureValue.textContent = `${pct}%`;
  cuckooCountEl.textContent = String(bellows.cuckooCount);
  const h1Temp = hearths.hearths[0].temp;
  const h2Temp = hearths.hearths[1].temp;
  const h1Pct = Math.round(((h1Temp - hearths.ambientTemp) / (hearths.maxTemp - hearths.ambientTemp)) * 100);
  const h2Pct = Math.round(((h2Temp - hearths.ambientTemp) / (hearths.maxTemp - hearths.ambientTemp)) * 100);
  const airPct = Math.round(compressor.airflow);

  hearth1Bar.style.width = `${Math.max(0, Math.min(100, h1Pct))}%`;
  hearth1TempEl.textContent = `${Math.round(h1Temp)}°C${hearths.hearths[0].overheated ? " 🔥" : ""}`;
  hearth1TempEl.style.color = hearths.hearths[0].overheated ? "#ff5c40" : "#f5d28c";
  hearth2Bar.style.width = `${Math.max(0, Math.min(100, h2Pct))}%`;
  hearth2TempEl.textContent = `${Math.round(h2Temp)}°C${hearths.hearths[1].overheated ? " 🔥" : ""}`;
  hearth2TempEl.style.color = hearths.hearths[1].overheated ? "#ff5c40" : "#f5d28c";
  airflowBar.style.width = `${Math.max(0, Math.min(100, airPct))}%`;
  airflowValueEl.textContent = `${airPct} CFM`;
  zeroFrictionRpmEl.textContent = `${zeroFrictionMech.getRpm()} RPM (0%)`;

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
