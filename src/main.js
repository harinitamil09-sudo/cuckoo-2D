import { AtticAudio } from "./audio.js";
import { AtticEnvironment } from "./attic.js";
import { BellowsMachine } from "./bellows.js";
import { Player } from "./player.js";
import { HearthsSystem } from "./hearth.js";
import { CompressionMechanism } from "./compression.js";

const canvas = document.getElementById("attic-canvas");
const ctx = canvas.getContext("2d");

const pressureBar = document.getElementById("pressure-bar");
const pressureValue = document.getElementById("pressure-value");
const cuckooCountEl = document.getElementById("cuckoo-count");
const hearth1TempEl = document.getElementById("hearth1-temp");
const hearth2TempEl = document.getElementById("hearth2-temp");
const airflowValueEl = document.getElementById("airflow-value");
const soundToggle = document.getElementById("sound-toggle");

const audio = new AtticAudio();
const attic = new AtticEnvironment();
const bellows = new BellowsMachine();
const player = new Player();
const hearths = new HearthsSystem();
const compressor = new CompressionMechanism();

let width = 0;
let height = 0;
let spaceHeld = false;
let interactHeld = false;
const input = { left: false, right: false, jump: false };
let lastTime = performance.now();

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
  }
});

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
  } else if (e.code === "KeyE") {
    unlockAudio();
    interactHeld = true;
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
  } else if (e.code === "KeyE") {
    interactHeld = false;
  }
});

soundToggle.addEventListener("click", () => {
  unlockAudio();
  const next = !audio.enabled;
  audio.setEnabled(next);
  soundToggle.textContent = next ? "🔊 Sound: On" : "🔇 Sound: Off";
});

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  attic.update(dt, audio);
  player.update(dt, input, width, height);

  const playerPos = player.getWorldPos(width, height);
  const { baseX } = bellows.getGeometry(width, height);
  const nearBellows = Math.abs(playerPos.x - baseX) < 130;

  const bellowsActive = spaceHeld || (nearBellows && interactHeld) || bellows.isDragging;
  bellows.update(dt, spaceHeld || (nearBellows && interactHeld), audio, attic);
  const compDelta = bellows.compression - bellows.prevCompression;
  compressor.update(dt, bellows.pressure, compDelta);
  hearths.update(dt, compressor.airflow, bellowsActive);

  attic.draw(ctx, width, height);
  hearths.draw(ctx, width, height);
  bellows.draw(ctx, width, height);
  compressor.draw(ctx, width, height);
  player.draw(ctx, width, height);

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
  hearth1TempEl.textContent = `${Math.round(hearths.hearths[0].temp)}°C`;
  hearth2TempEl.textContent = `${Math.round(hearths.hearths[1].temp)}°C`;
  airflowValueEl.textContent = `${Math.round(compressor.airflow)} CFM`;

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
