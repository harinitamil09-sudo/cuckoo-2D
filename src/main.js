import { AtticAudio } from "./audio.js";
import { AtticEnvironment } from "./attic.js";
import { BellowsMachine } from "./bellows.js";

const canvas = document.getElementById("attic-canvas");
const ctx = canvas.getContext("2d");

const pressureBar = document.getElementById("pressure-bar");
const pressureValue = document.getElementById("pressure-value");
const cuckooCountEl = document.getElementById("cuckoo-count");
const soundToggle = document.getElementById("sound-toggle");

const audio = new AtticAudio();
const attic = new AtticEnvironment();
const bellows = new BellowsMachine();

let width = 0;
let height = 0;
let spaceHeld = false;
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
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space") {
    spaceHeld = false;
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
  bellows.update(dt, spaceHeld, audio, attic);

  attic.draw(ctx, width, height);
  bellows.draw(ctx, width, height);

  const pct = Math.round(bellows.pressure);
  pressureBar.style.width = `${pct}%`;
  pressureValue.textContent = `${pct}%`;
  cuckooCountEl.textContent = String(bellows.cuckooCount);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
