// =========================================================
// SECTION 1: SETUP, SOUND ENGINE, THEME, STATE & CONTROLS
// =========================================================

// 1. Grab HTML Elements
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const soundToggleBtn = document.getElementById("sound-toggle");
const soundIcon = document.getElementById("sound-icon");
const soundLabel = document.getElementById("sound-label");

const themeToggleBtn = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const themeLabel = document.getElementById("theme-label");

const scoreDisplay = document.getElementById("score-display");
const coinsDisplay = document.getElementById("coins-display");
const distanceDisplay = document.getElementById("distance-display");
const bestDisplay = document.getElementById("best-display");
const progressFill = document.getElementById("progress-fill");
const boardBtn = document.getElementById("board-btn");
const boardsDisplay = document.getElementById("boards-display");

const startScreen = document.getElementById("start-screen");
const gameoverScreen = document.getElementById("gameover-screen");
const winScreen = document.getElementById("win-screen");

const startBtn = document.getElementById("start-btn");
const retryBtn = document.getElementById("retry-btn");
const playAgainBtn = document.getElementById("play-again-btn");

const gameoverScore = document.getElementById("gameover-score");
const gameoverCoins = document.getElementById("gameover-coins");
const gameoverDistance = document.getElementById("gameover-distance");

const winSubtitle = document.getElementById("win-subtitle");
const winScore = document.getElementById("win-score");
const winCoins = document.getElementById("win-coins");
const winDistance = document.getElementById("win-distance");

// 2. Web Audio API Synthesizer (Zero External Audio Files)
let audioCtx = null;
let soundEnabled = localStorage.getItem("subway-surfer-sound") !== "off";

function getAudioContext() {
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtxClass) return null;
    audioCtx = new AudioCtxClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freqStart, freqEnd, duration, type = "sine", volume = 0.14, delay = 0) {
  const ctxAudio = getAudioContext();
  if (!ctxAudio) return;

  const now = ctxAudio.currentTime + delay;
  const osc = ctxAudio.createOscillator();
  const gain = ctxAudio.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctxAudio.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoise(duration, volume = 0.16, delay = 0) {
  const ctxAudio = getAudioContext();
  if (!ctxAudio) return;

  const now = ctxAudio.currentTime + delay;
  const bufferSize = Math.floor(ctxAudio.sampleRate * duration);
  const buffer = ctxAudio.createBuffer(1, bufferSize, ctxAudio.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctxAudio.createBufferSource();
  noise.buffer = buffer;

  const filter = ctxAudio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(950, now);

  const gain = ctxAudio.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctxAudio.destination);

  noise.start(now);
  noise.stop(now + duration);
}

const SoundFX = {
  click() {
    playTone(520, 680, 0.06, "triangle", 0.09);
  },
  switchLane() {
    playTone(260, 420, 0.07, "triangle", 0.1);
  },
  jump() {
    playTone(220, 620, 0.16, "sine", 0.14);
  },
  roll() {
    playTone(340, 110, 0.14, "sawtooth", 0.08);
    playNoise(0.1, 0.06);
  },
  coin() {
    playTone(988, 988, 0.07, "sine", 0.12, 0);
    playTone(1319, 1319, 0.13, "sine", 0.12, 0.055);
  },
  pickupBoard() {
    playTone(440, 880, 0.12, "triangle", 0.13, 0);
    playTone(660, 1320, 0.18, "sine", 0.13, 0.09);
  },
  activateBoard() {
    playTone(180, 740, 0.24, "sawtooth", 0.1, 0);
    playTone(520, 1040, 0.22, "sine", 0.12, 0.06);
  },
  boardBlast() {
    playNoise(0.28, 0.22);
    playTone(520, 90, 0.32, "sawtooth", 0.16, 0);
    playTone(880, 220, 0.26, "triangle", 0.14, 0.04);
  },
  whistle() {
    playTone(2150, 2450, 0.14, "sine", 0.1, 0);
    playTone(2450, 2050, 0.18, "sine", 0.1, 0.15);
  },
  stumble() {
    playNoise(0.16, 0.18);
    playTone(160, 70, 0.18, "sawtooth", 0.15);
    this.whistle();
  },
  crash() {
    playNoise(0.32, 0.24);
    playTone(190, 45, 0.35, "sawtooth", 0.18);
    playTone(140, 40, 0.38, "square", 0.12, 0.06);
  },
  busted() {
    playNoise(0.18, 0.18);
    playTone(880, 660, 0.22, "triangle", 0.14, 0);
    playTone(660, 440, 0.28, "triangle", 0.14, 0.22);
  },
  milestone() {
    playTone(523, 523, 0.1, "triangle", 0.13, 0);
    playTone(659, 659, 0.1, "triangle", 0.13, 0.1);
    playTone(784, 784, 0.12, "triangle", 0.13, 0.2);
    playTone(1047, 1047, 0.25, "triangle", 0.14, 0.32);
  }
};

function updateSoundUI() {
  if (soundEnabled) {
    soundIcon.textContent = "🔊";
    soundLabel.textContent = "Sound On";
  } else {
    soundIcon.textContent = "🔇";
    soundLabel.textContent = "Muted";
  }
}

soundToggleBtn.addEventListener("click", (e) => {
  soundEnabled = !soundEnabled;
  localStorage.setItem("subway-surfer-sound", soundEnabled ? "on" : "off");
  updateSoundUI();
  if (soundEnabled) SoundFX.click();
  e.currentTarget.blur();
});

// 3. Canvas Color Palettes (Sunny Day & Cyberpunk Neon Night)
const CANVAS_THEMES = {
  light: {
    skyTop: "#0ea5e9",
    skyBottom: "#e0f2fe",
    sunOrMoon: "#fde047",
    sunGlow: "rgba(253, 224, 71, 0.32)",
    buildingFar: "#94a3b8",
    buildingNear: "#64748b",
    windowLight: "#e2e8f0",
    neonTrim: null,
    groundSide: "#cbd5e1",
    trackBase: "#475569",
    trackEdge: "#f97316",
    railColor: "#e2e8f0",
    sleeperColor: "#334155",
    shadowColor: "rgba(15, 23, 42, 0.32)"
  },
  dark: {
    skyTop: "#030712",
    skyBottom: "#1e1b4b",
    sunOrMoon: "#f8fafc",
    sunGlow: "rgba(165, 180, 252, 0.25)",
    buildingFar: "#172038",
    buildingNear: "#0b1120",
    windowLight: "#22d3ee",
    neonTrim: "#ec4899",
    groundSide: "#070b16",
    trackBase: "#151d33",
    trackEdge: "#22d3ee",
    railColor: "#64748b",
    sleeperColor: "#0b1120",
    shadowColor: "rgba(0, 0, 0, 0.6)"
  }
};

let currentTheme = localStorage.getItem("subway-surfer-theme") || "light";
let highScore = Number(localStorage.getItem("subway-surfer-highscore")) || 0;

function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("subway-surfer-theme", theme);

  if (theme === "dark") {
    themeIcon.textContent = "☀️";
    themeLabel.textContent = "Light Mode";
  } else {
    themeIcon.textContent = "🌙";
    themeLabel.textContent = "Dark Mode";
  }
}

themeToggleBtn.addEventListener("click", (e) => {
  applyTheme(currentTheme === "light" ? "dark" : "light");
  SoundFX.click();
  e.currentTarget.blur();
});

// 4. Game & Perspective Constants
const W = canvas.width;          // 480px
const H = canvas.height;         // 640px
const HORIZON_Y = 180;           // Where tracks converge in the distance
const GROUND_Y = 560;            // Where the runner's feet touch the ground
const CAMERA_DEPTH = 18;         // Controls 3D perspective strength
const LANE_WIDTH = 122;          // Width of each lane at the player's position
const MAX_Z = 120;               // Distance ahead where obstacles spawn

const MILESTONE_STEP = 1000;     // Arch & +500 bonus every 1000m (endless!)
const BASE_SPEED = 28;           // Starting speed (meters per second)
const MAX_SPEED = 62;            // Top speed cap on long endless runs
const GRAVITY = 1550;            // Pulls player down during jump
const JUMP_FORCE = 640;          // Upward jump velocity
const FAST_FALL_SPEED = 900;     // Downward slam when pressing Down mid-air
const ROLL_DURATION = 0.65;      // Seconds spent rolling/ducking
const BOARD_DURATION = 10.0;     // Seconds a Hoverboard shield stays active

// 5. Ambient Sky Elements (Animated on Title Screen & During Gameplay)
const clouds = [
  { x: 55, y: 46, scale: 0.9, speed: 10 },
  { x: 210, y: 34, scale: 1.15, speed: 7 },
  { x: 350, y: 62, scale: 0.8, speed: 12 },
  { x: 135, y: 76, scale: 0.68, speed: 8.5 }
];

const stars = [
  { x: 38, y: 28, r: 1.4, phase: 0.2 },
  { x: 92, y: 62, r: 1.1, phase: 1.7 },
  { x: 148, y: 24, r: 1.6, phase: 2.5 },
  { x: 205, y: 48, r: 1.2, phase: 0.9 },
  { x: 272, y: 22, r: 1.5, phase: 3.1 },
  { x: 328, y: 56, r: 1.1, phase: 4.2 },
  { x: 408, y: 32, r: 1.4, phase: 1.1 },
  { x: 452, y: 72, r: 1.2, phase: 2.9 },
  { x: 64, y: 88, r: 1.0, phase: 5.0 },
  { x: 244, y: 78, r: 1.3, phase: 3.8 }
];

// 6. Game State & Entities
const state = {
  status: "idle",       // "idle" | "playing" | "gameover"
  score: 0,
  coins: 0,
  distance: 0,
  speed: BASE_SPEED,
  trackOffset: 0,
  spawnTimer: 0,
  nextMilestone: MILESTONE_STEP,
  milestoneText: "",
  milestoneTimer: 0,
  runStartBest: highScore,
  gameOverCooldown: 0,
  ambientTime: 0,
  lastTime: performance.now()
};

const player = {
  lane: 0,
  targetLane: 0,
  y: 0,
  vy: 0,
  wasAirborne: false,
  isRolling: false,
  rollTimer: 0,
  stumbleTimer: 0,
  boards: 1,            // Start every run with 1 Hoverboard ready!
  boardTimer: 0,
  invulnTimer: 0,
  trailTimer: 0,
  runCycle: 0
};

const police = {
  lane: 0,
  z: -2.4,
  isClose: true,
  chaseTimer: 4.5,
  runCycle: 0
};

let shakeTimer = 0;
let obstacles = [];
let coins = [];
let powerups = [];
let particles = [];
let popups = [];
let shockwaves = [];

// 7. Visual Effects Helpers (Particles, Popups & Shockwaves)
function spawnParticles(x, y, color, count = 10, spread = 160) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 35 + Math.random() * spread;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      size: 2.5 + Math.random() * 3.5,
      color,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6
    });
  }
}

function spawnPopup(x, y, text, color = "#fde047") {
  popups.push({
    x,
    y,
    text,
    color,
    life: 0.85,
    maxLife: 0.85
  });
}

function spawnShockwave(x, y, color = "#22d3ee") {
  shockwaves.push({
    x,
    y,
    radius: 14,
    maxRadius: 170,
    color,
    life: 0.42,
    maxLife: 0.42
  });
}

// 8. Reset & Start Game
function resetGameState() {
  state.score = 0;
  state.coins = 0;
  state.distance = 0;
  state.speed = BASE_SPEED;
  state.trackOffset = 0;
  state.spawnTimer = 0.8;
  state.nextMilestone = MILESTONE_STEP;
  state.milestoneText = "";
  state.milestoneTimer = 0;
  state.runStartBest = highScore;
  state.gameOverCooldown = 0;

  player.lane = 0;
  player.targetLane = 0;
  player.y = 0;
  player.vy = 0;
  player.wasAirborne = false;
  player.isRolling = false;
  player.rollTimer = 0;
  player.stumbleTimer = 0;
  player.boards = 1;
  player.boardTimer = 0;
  player.invulnTimer = 0;
  player.trailTimer = 0;
  player.runCycle = 0;

  police.lane = 0;
  police.z = -2.4;
  police.isClose = true;
  police.chaseTimer = 4.5;
  police.runCycle = 0;

  shakeTimer = 0;
  obstacles = [];
  coins = [];
  powerups = [];
  particles = [];
  popups = [];
  shockwaves = [];

  updateHUD();
}

function startGame() {
  resetGameState();
  state.status = "playing";

  startScreen.classList.add("hidden");
  gameoverScreen.classList.add("hidden");
  winScreen.classList.add("hidden");

  SoundFX.whistle();
}

// 9. Player Movement & Hoverboard Actions
function moveLeft() {
  if (state.status !== "playing") return;
  if (player.targetLane > -1) {
    player.targetLane -= 1;
    SoundFX.switchLane();
  }
}

function moveRight() {
  if (state.status !== "playing") return;
  if (player.targetLane < 1) {
    player.targetLane += 1;
    SoundFX.switchLane();
  }
}

function jump() {
  if (state.status !== "playing") return;
  if (player.y === 0) {
    player.vy = JUMP_FORCE;
    player.wasAirborne = true;
    player.isRolling = false;
    player.rollTimer = 0;
    SoundFX.jump();

    const p = project(player.lane, 0, 0);
    spawnParticles(p.x, p.groundY, "rgba(255, 255, 255, 0.7)", 6, 70);
  }
}

function roll() {
  if (state.status !== "playing") return;
  if (player.y > 0) {
    player.vy = -FAST_FALL_SPEED;
  }
  player.isRolling = true;
  player.rollTimer = ROLL_DURATION;
  SoundFX.roll();

  const p = project(player.lane, player.y, 0);
  spawnParticles(p.x, p.y, "#f97316", 6, 85);
}

function activateHoverboard() {
  if (state.status !== "playing") return;
  if (player.boards <= 0 || player.boardTimer > 0) return;

  player.boards -= 1;
  player.boardTimer = BOARD_DURATION;
  SoundFX.activateBoard();

  const p = project(player.lane, player.y + 10, 0);
  spawnShockwave(p.x, p.y, "#22d3ee");
  spawnParticles(p.x, p.y, "#22d3ee", 14, 150);
  spawnPopup(p.x, p.y - 75, "HOVERBOARD!", "#22d3ee");
  updateHUD();
}

// 10. Keyboard Controls
window.addEventListener("keydown", (event) => {
  const key = event.key;

  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
    event.preventDefault();
  }

  if (state.status !== "playing" && (key === "Enter" || key === " ")) {
    if (state.status === "idle" || state.gameOverCooldown <= 0) {
      startGame();
    }
    return;
  }

  switch (key) {
    case "ArrowLeft":
    case "a":
    case "A":
      moveLeft();
      break;
    case "ArrowRight":
    case "d":
    case "D":
      moveRight();
      break;
    case "ArrowUp":
    case "w":
    case "W":
    case " ":
      jump();
      break;
    case "ArrowDown":
    case "s":
    case "S":
      roll();
      break;
    case "Shift":
    case "h":
    case "H":
      activateHoverboard();
      break;
  }
});

// 11. Touch Swipe & Double-Tap Controls
let touchStartX = 0;
let touchStartY = 0;
let lastTapTime = 0;

canvas.addEventListener("touchstart", (event) => {
  const touch = event.changedTouches[0];
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
}, { passive: true });

canvas.addEventListener("touchend", (event) => {
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;
  const minSwipe = 30;

  if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
    // Double-tap on mobile activates Hoverboard!
    const now = performance.now();
    if (now - lastTapTime < 300) {
      activateHoverboard();
    }
    lastTapTime = now;
    return;
  }

  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > minSwipe) moveRight();
    else if (dx < -minSwipe) moveLeft();
  } else {
    if (dy < -minSwipe) jump();
    else if (dy > minSwipe) roll();
  }
}, { passive: true });

// 12. Button Click Listeners
startBtn.addEventListener("click", startGame);
retryBtn.addEventListener("click", startGame);
playAgainBtn.addEventListener("click", startGame);
boardBtn.addEventListener("click", (e) => {
  activateHoverboard();
  e.currentTarget.blur();
});

// =========================================================
// SECTION 2: SPAWNING, PHYSICS, COLLISIONS & HIGH SCORE
// =========================================================

const TRAIN_COLORS = ["#ef4444", "#3b82f6", "#10b981", "#a855f7"];

function spawnWave() {
  const lanes = [-1, 0, 1];
  for (let i = lanes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
  }

  const blockedCount = Math.random() < 0.65 ? 2 : 1;
  const blockedLanes = lanes.slice(0, blockedCount);
  const safeLane = lanes[lanes.length - 1];

  blockedLanes.forEach((lane) => {
    const rollType = Math.random();
    let type = "train";
    let length = 24;

    if (rollType < 0.45) {
      type = "train";
      length = 24;
    } else if (rollType < 0.75) {
      type = "low";
      length = 2.5;
    } else {
      type = "high";
      length = 2.5;
    }

    obstacles.push({
      lane,
      z: MAX_Z,
      type,
      length,
      color: TRAIN_COLORS[Math.floor(Math.random() * TRAIN_COLORS.length)]
    });
  });

  // Occasionally spawn a collectible Hoverboard in the safe lane
  const spawnBoardPickup = Math.random() < 0.14 && player.boards < 5;

  if (spawnBoardPickup) {
    powerups.push({
      lane: safeLane,
      z: MAX_Z + 6,
      y: 26,
      type: "board",
      collected: false
    });
    return;
  }

  const lowBarrier = obstacles.find(
    (obs) => obs.z === MAX_Z && obs.type === "low"
  );

  if (lowBarrier && Math.random() < 0.45) {
    const arcOffsets = [
      { dz: -8, y: 15 },
      { dz: -4, y: 65 },
      { dz: 0,  y: 95 },
      { dz: 4,  y: 65 },
      { dz: 8,  y: 15 }
    ];
    arcOffsets.forEach((pt) => {
      coins.push({
        lane: lowBarrier.lane,
        z: MAX_Z + pt.dz,
        y: pt.y,
        collected: false
      });
    });
  } else {
    for (let i = 0; i < 5; i++) {
      coins.push({
        lane: safeLane,
        z: MAX_Z + i * 5.5,
        y: 15,
        collected: false
      });
    }
  }
}

function updateAmbient(dt) {
  state.ambientTime += dt;

  // Drift clouds gently across the sky
  clouds.forEach((cloud) => {
    cloud.x += cloud.speed * dt;
    if (cloud.x > W + 55) {
      cloud.x = -55;
    }
  });

  // Subtle track glide on title screen so opening the game feels alive
  if (state.status === "idle") {
    state.trackOffset = (state.trackOffset + 8 * dt) % 10;
  }

  // Cooldown so accidental Space presses on crash don't skip the score screen
  if (state.gameOverCooldown > 0) {
    state.gameOverCooldown = Math.max(0, state.gameOverCooldown - dt);
  }

  if (shakeTimer > 0) {
    shakeTimer = Math.max(0, shakeTimer - dt);
  }

  // Update active particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 320 * dt;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  // Update floating text popups
  for (let i = popups.length - 1; i >= 0; i--) {
    const pop = popups[i];
    pop.y -= 42 * dt;
    pop.life -= dt;
    if (pop.life <= 0) popups.splice(i, 1);
  }

  // Update expanding shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.life -= dt;
    const progress = 1 - sw.life / sw.maxLife;
    sw.radius = 14 + (sw.maxRadius - 14) * progress;
    if (sw.life <= 0) shockwaves.splice(i, 1);
  }
}

function updateGame(dt) {
  if (state.status !== "playing") return;

  state.speed = Math.min(MAX_SPEED, BASE_SPEED + (state.distance / 100) * 1.1);

  const moveZ = state.speed * dt;
  state.distance += moveZ;
  state.score += moveZ * 10;
  state.trackOffset = (state.trackOffset + moveZ) % 10;

  // Reward every 1000m milestone without stopping the run
  if (state.distance >= state.nextMilestone) {
    state.score += 500;
    state.milestoneText = `${state.nextMilestone}m MILESTONE! +500`;
    state.milestoneTimer = 2.6;
    state.nextMilestone += MILESTONE_STEP;
    SoundFX.milestone();

    const p = project(player.lane, player.y + 60, 0);
    spawnParticles(p.x, p.y, "#4ade80", 16, 170);
  }

  if (state.milestoneTimer > 0) {
    state.milestoneTimer = Math.max(0, state.milestoneTimer - dt);
  }

  player.lane += (player.targetLane - player.lane) * Math.min(1, 14 * dt);

  if (player.y > 0 || player.vy > 0) {
    player.y += player.vy * dt;
    player.vy -= GRAVITY * dt;
    if (player.y <= 0) {
      player.y = 0;
      player.vy = 0;
      if (player.wasAirborne) {
        player.wasAirborne = false;
        const p = project(player.lane, 0, 0);
        spawnParticles(p.x, p.groundY, "rgba(226, 232, 240, 0.7)", 5, 65);
      }
    }
  }

  if (player.isRolling) {
    player.rollTimer -= dt;
    if (player.rollTimer <= 0) {
      player.isRolling = false;
      player.rollTimer = 0;
    }
  }

  if (player.stumbleTimer > 0) {
    player.stumbleTimer = Math.max(0, player.stumbleTimer - dt);
  }

  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }

  // Hoverboard countdown & neon thruster trail
  if (player.boardTimer > 0) {
    player.boardTimer = Math.max(0, player.boardTimer - dt);
    player.trailTimer -= dt;
    if (player.trailTimer <= 0) {
      player.trailTimer = 0.035;
      const p = project(player.lane, player.y + 6, 0);
      const trailColor = Math.random() < 0.5 ? "#22d3ee" : "#ec4899";
      particles.push({
        x: p.x + (Math.random() - 0.5) * 20,
        y: p.y + 2,
        vx: (Math.random() - 0.5) * 28,
        vy: 55 + Math.random() * 40,
        size: 3 + Math.random() * 2.5,
        color: trailColor,
        life: 0.25,
        maxLife: 0.25
      });
    }
  }

  player.runCycle += dt * (state.speed * 0.45);

  // Police Chase AI
  if (police.isClose) {
    police.chaseTimer -= dt;
    if (police.chaseTimer <= 0) {
      police.isClose = false;
    }
  }

  const targetPoliceZ = police.isClose ? -2.4 : -7.5;
  police.z += (targetPoliceZ - police.z) * Math.min(1, 3.5 * dt);
  police.lane += (player.lane - police.lane) * Math.min(1, 6.5 * dt);
  police.runCycle += dt * (state.speed * 0.52);

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnWave();
    state.spawnTimer = Math.max(0.7, 44 / state.speed);
  }

  // Obstacles movement & collisions
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    obs.z -= moveZ;

    if (obs.stumbled || player.invulnTimer > 0) continue;

    const inZRange = obs.z <= 2.2 && obs.z + obs.length >= -1.2;
    const inSameLane = Math.abs(player.lane - obs.lane) < 0.52;

    if (inZRange && inSameLane) {
      let crashed = true;

      if (obs.type === "low" && player.y >= 48) {
        crashed = false;
      } else if (obs.type === "high" && player.isRolling && player.y < 15) {
        crashed = false;
      }

      if (crashed) {
        // Hoverboard shield absorbs ANY crash and blasts nearby obstacles!
        if (player.boardTimer > 0) {
          player.boardTimer = 0;
          player.invulnTimer = 1.0;
          shakeTimer = 0.28;
          SoundFX.boardBlast();

          const p = project(player.lane, player.y + 35, 0);
          spawnShockwave(p.x, p.y, "#22d3ee");
          spawnParticles(p.x, p.y, "#22d3ee", 16, 210);
          spawnParticles(p.x, p.y, "#ec4899", 12, 190);
          spawnPopup(p.x, p.y - 45, "BOARD SAVED!", "#22d3ee");

          // Clear immediate obstacles ahead so player has safe breathing room
          obstacles = obstacles.filter((o) => o.z > 36 || o.z + o.length < -4);
          break;
        }

        if (obs.type === "train") {
          police.isClose = true;
          police.z = -1.4;
          police.lane = player.lane;
          shakeTimer = 0.28;
          const p = project(player.lane, player.y + 35, 0);
          spawnParticles(p.x, p.y, "#ef4444", 18, 200);
          triggerGameOver("train");
          return;
        }

        if (police.isClose) {
          police.z = -1.1;
          police.lane = player.lane;
          shakeTimer = 0.28;
          const p = project(player.lane, player.y + 35, 0);
          spawnParticles(p.x, p.y, "#3b82f6", 16, 180);
          triggerGameOver("busted");
          return;
        } else {
          obs.stumbled = true;
          police.isClose = true;
          police.chaseTimer = 7.0;
          police.z = -5.5;
          player.stumbleTimer = 0.35;
          shakeTimer = 0.25;
          SoundFX.stumble();

          const p = project(player.lane, player.y + 35, 0);
          spawnParticles(p.x, p.y, "#facc15", 10, 130);
          spawnPopup(p.x, p.y - 45, "STUMBLED!", "#facc15");
        }
      }
    }
  }

  obstacles = obstacles.filter((obs) => obs.z + obs.length > -12);

  // Coins movement & pickups
  for (let i = 0; i < coins.length; i++) {
    const coin = coins[i];
    coin.z -= moveZ;

    if (!coin.collected) {
      const inZ = Math.abs(coin.z) < 2.6;
      const inLane = Math.abs(player.lane - coin.lane) < 0.55;
      const inHeight = Math.abs(player.y + 30 - coin.y) < 60;

      if (inZ && inLane && inHeight) {
        coin.collected = true;
        state.coins += 1;
        state.score += 50;
        SoundFX.coin();

        const p = project(coin.lane, coin.y, 0);
        spawnParticles(p.x, p.y, "#fde047", 7, 110);
        spawnPopup(p.x, p.y - 12, "+50", "#fde047");
      }
    }
  }

  coins = coins.filter((coin) => !coin.collected && coin.z > -10);

  // Hoverboard power-up pickups
  for (let i = 0; i < powerups.length; i++) {
    const item = powerups[i];
    item.z -= moveZ;

    if (!item.collected) {
      const inZ = Math.abs(item.z) < 2.8;
      const inLane = Math.abs(player.lane - item.lane) < 0.58;
      const inHeight = Math.abs(player.y + 30 - item.y) < 70;

      if (inZ && inLane && inHeight) {
        item.collected = true;
        player.boards = Math.min(5, player.boards + 1);
        SoundFX.pickupBoard();

        const p = project(item.lane, item.y, 0);
        spawnParticles(p.x, p.y, "#22d3ee", 12, 140);
        spawnPopup(p.x, p.y - 18, "+1 BOARD", "#22d3ee");
      }
    }
  }

  powerups = powerups.filter((item) => !item.collected && item.z > -10);

  updateHUD();
}

function updateHUD() {
  const roundedScore = Math.floor(state.score);
  const roundedDistance = Math.floor(state.distance);
  const milestonePercent = ((state.distance % MILESTONE_STEP) / MILESTONE_STEP) * 100;

  scoreDisplay.textContent = roundedScore;
  coinsDisplay.textContent = state.coins;
  distanceDisplay.textContent = `${roundedDistance}m`;
  bestDisplay.textContent = Math.max(highScore, roundedScore);
  progressFill.style.width = `${milestonePercent}%`;

  if (player.boardTimer > 0) {
    boardsDisplay.textContent = `${Math.ceil(player.boardTimer)}s`;
    boardBtn.classList.add("is-active");
    boardBtn.classList.remove("is-empty");
  } else {
    boardsDisplay.textContent = player.boards;
    boardBtn.classList.remove("is-active");
    boardBtn.classList.toggle("is-empty", player.boards <= 0);
  }
}

function triggerGameOver(reason = "train") {
  state.status = "gameover";
  state.gameOverCooldown = 0.45;

  const finalScore = Math.floor(state.score);
  const finalDistance = Math.floor(state.distance);
  const beatRecord =
    finalScore > state.runStartBest &&
    (state.runStartBest > 0 || finalDistance >= 500);

  if (finalScore > highScore) {
    highScore = finalScore;
    localStorage.setItem("subway-surfer-highscore", String(highScore));
  }

  updateHUD();

  if (beatRecord) {
    SoundFX.milestone();
    winSubtitle.textContent =
      reason === "busted"
        ? "Caught by the police, but you set a new record!"
        : "You crashed, but you smashed your personal best!";
    winScore.textContent = finalScore;
    winCoins.textContent = state.coins;
    winDistance.textContent = `${finalDistance}m`;
    winScreen.classList.remove("hidden");
  } else {
    if (reason === "busted") {
      SoundFX.busted();
    } else {
      SoundFX.crash();
    }

    const titleEl = gameoverScreen.querySelector(".lose-heading");
    const subEl = gameoverScreen.querySelector(".overlay-subtitle");

    if (reason === "busted") {
      titleEl.textContent = "Busted!";
      subEl.textContent = "You stumbled and the police caught you.";
    } else {
      titleEl.textContent = "Wiped Out!";
      subEl.textContent = "You crashed straight into a train.";
    }

    gameoverScore.textContent = finalScore;
    gameoverCoins.textContent = state.coins;
    gameoverDistance.textContent = `${finalDistance}m`;
    gameoverScreen.classList.remove("hidden");
  }
}

// =========================================================
// SECTION 3: 3D PERSPECTIVE RENDERING & CONTINUOUS LOOP
// =========================================================

function project(lane, worldY, z) {
  const safeZ = Math.max(-CAMERA_DEPTH + 3, z);
  const scale = CAMERA_DEPTH / (CAMERA_DEPTH + safeZ);
  const x = W / 2 + lane * LANE_WIDTH * scale;
  const groundY = HORIZON_Y + (GROUND_Y - HORIZON_Y) * scale;
  const y = groundY - worldY * scale;
  return { x, y, groundY, scale };
}

function drawBackground(theme) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, HORIZON_Y);

  if (currentTheme === "dark") {
    // Twinkling stars
    stars.forEach((s) => {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(state.ambientTime * 1.8 + s.phase));
      ctx.fillStyle = `rgba(248, 250, 252, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Soft drifting daytime clouds
    clouds.forEach((c) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      ctx.beginPath();
      ctx.arc(c.x, c.y, 16 * c.scale, 0, Math.PI * 2);
      ctx.arc(c.x + 15 * c.scale, c.y - 5 * c.scale, 18 * c.scale, 0, Math.PI * 2);
      ctx.arc(c.x + 32 * c.scale, c.y, 14 * c.scale, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Sun / Moon ambient glow
  ctx.fillStyle = theme.sunGlow;
  ctx.beginPath();
  ctx.arc(388, 60, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.sunOrMoon;
  ctx.beginPath();
  ctx.arc(388, 60, 22, 0, Math.PI * 2);
  ctx.fill();

  if (currentTheme === "dark") {
    ctx.fillStyle = theme.skyTop;
    ctx.beginPath();
    ctx.arc(397, 54, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far city silhouette
  const farBuildings = [
    [0, 52, 68], [58, 60, 92], [128, 48, 60],
    [186, 65, 82], [260, 54, 70], [326, 68, 95], [405, 75, 74]
  ];
  ctx.fillStyle = theme.buildingFar;
  farBuildings.forEach(([bx, bw, bh]) => {
    ctx.fillRect(bx, HORIZON_Y - bh, bw, bh);
    if (theme.neonTrim) {
      ctx.fillStyle = "rgba(34, 211, 238, 0.45)";
      ctx.fillRect(bx, HORIZON_Y - bh, bw, 2);
      ctx.fillStyle = theme.buildingFar;
    }
  });

  // Near city buildings with windows & dark-mode neon roof trims
  const nearBuildings = [
    [14, 46, 54], [96, 54, 72], [215, 50, 58],
    [300, 48, 64], [385, 58, 52]
  ];
  nearBuildings.forEach(([bx, bw, bh]) => {
    ctx.fillStyle = theme.buildingNear;
    ctx.fillRect(bx, HORIZON_Y - bh, bw, bh);

    if (theme.neonTrim) {
      ctx.fillStyle = theme.neonTrim;
      ctx.fillRect(bx, HORIZON_Y - bh, bw, 2.5);
    }

    ctx.fillStyle = theme.windowLight;
    for (let wy = HORIZON_Y - bh + 8; wy < HORIZON_Y - 8; wy += 12) {
      for (let wx = bx + 8; wx < bx + bw - 10; wx += 12) {
        ctx.fillRect(wx, wy, 5, 6);
      }
    }
  });
}

function drawTrack(theme) {
  ctx.fillStyle = theme.groundSide;
  ctx.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);

  const farL = project(-1.58, 0, MAX_Z);
  const farR = project(1.58, 0, MAX_Z);
  const nearL = project(-1.58, 0, -10);
  const nearR = project(1.58, 0, -10);

  ctx.fillStyle = theme.trackBase;
  ctx.beginPath();
  ctx.moveTo(farL.x, farL.y);
  ctx.lineTo(farR.x, farR.y);
  ctx.lineTo(nearR.x, nearR.y);
  ctx.lineTo(nearL.x, nearL.y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = theme.trackEdge;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(farL.x, farL.y);
  ctx.lineTo(nearL.x, nearL.y);
  ctx.moveTo(farR.x, farR.y);
  ctx.lineTo(nearR.x, nearR.y);
  ctx.stroke();

  ctx.strokeStyle = theme.sleeperColor;
  for (let z = MAX_Z - state.trackOffset; z > -8; z -= 10) {
    const left = project(-1.48, 0, z);
    const right = project(1.48, 0, z);
    ctx.lineWidth = Math.max(1, 5 * left.scale);
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
  }

  ctx.strokeStyle = theme.railColor;
  ctx.lineWidth = 2;
  [-1, 0, 1].forEach((lane) => {
    [-0.28, 0.28].forEach((offset) => {
      const start = project(lane + offset, 0, MAX_Z);
      const end = project(lane + offset, 0, -10);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    });
  });

  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.lineWidth = 2;
  [-0.5, 0.5].forEach((divider) => {
    const start = project(divider, 0, MAX_Z);
    const end = project(divider, 0, -10);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  });
}

function drawMilestoneArch() {
  const nearestMilestone = Math.max(
    MILESTONE_STEP,
    Math.round(state.distance / MILESTONE_STEP) * MILESTONE_STEP
  );
  const archZ = nearestMilestone - state.distance;
  if (archZ > MAX_Z || archZ < -6) return;

  const cols = 12;
  for (let i = 0; i < cols; i++) {
    const laneA = -1.5 + (i * 3) / cols;
    const laneB = -1.5 + ((i + 1) * 3) / cols;
    const fA = project(laneA, 0, archZ);
    const fB = project(laneB, 0, archZ);
    const bA = project(laneA, 0, archZ + 3);
    const bB = project(laneB, 0, archZ + 3);

    ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#0f172a";
    ctx.beginPath();
    ctx.moveTo(fA.x, fA.y);
    ctx.lineTo(fB.x, fB.y);
    ctx.lineTo(bB.x, bB.y);
    ctx.lineTo(bA.x, bA.y);
    ctx.closePath();
    ctx.fill();
  }

  const leftBase = project(-1.55, 0, archZ);
  const rightBase = project(1.55, 0, archZ);
  const leftTop = project(-1.55, 145, archZ);
  const rightTop = project(1.55, 145, archZ);
  const bannerHeight = 32 * leftBase.scale;

  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = Math.max(2, 8 * leftBase.scale);
  ctx.beginPath();
  ctx.moveTo(leftBase.x, leftBase.y);
  ctx.lineTo(leftTop.x, leftTop.y);
  ctx.moveTo(rightBase.x, rightBase.y);
  ctx.lineTo(rightTop.x, rightTop.y);
  ctx.stroke();

  ctx.fillStyle = "#16a34a";
  ctx.fillRect(leftTop.x, leftTop.y, rightTop.x - leftTop.x, bannerHeight);

  if (leftBase.scale > 0.25) {
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${Math.max(10, Math.floor(20 * leftBase.scale))}px Outfit, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `${nearestMilestone}m ZONE`,
      (leftTop.x + rightTop.x) / 2,
      leftTop.y + bannerHeight / 2
    );
  }
}

function drawTrain(obs) {
  const backZ = Math.min(MAX_Z, obs.z + obs.length);
  if (backZ <= -7 || obs.z > MAX_Z) return;

  const frontZ = Math.max(-7, obs.z);
  const halfW = 0.42;
  const height = 104;

  const flb = project(obs.lane - halfW, 0, frontZ);
  const frb = project(obs.lane + halfW, 0, frontZ);
  const flt = project(obs.lane - halfW, height, frontZ);
  const frt = project(obs.lane + halfW, height, frontZ);

  const blb = project(obs.lane - halfW, 0, backZ);
  const brb = project(obs.lane + halfW, 0, backZ);
  const blt = project(obs.lane - halfW, height, backZ);
  const brt = project(obs.lane + halfW, height, backZ);

  ctx.fillStyle = currentTheme === "dark" ? "#334155" : "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(flt.x, flt.y);
  ctx.lineTo(frt.x, frt.y);
  ctx.lineTo(brt.x, brt.y);
  ctx.lineTo(blt.x, blt.y);
  ctx.closePath();
  ctx.fill();

  if (obs.lane < 0) {
    ctx.fillStyle = obs.color;
    ctx.beginPath();
    ctx.moveTo(frt.x, frt.y);
    ctx.lineTo(frb.x, frb.y);
    ctx.lineTo(brb.x, brb.y);
    ctx.lineTo(brt.x, brt.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fill();
  } else if (obs.lane > 0) {
    ctx.fillStyle = obs.color;
    ctx.beginPath();
    ctx.moveTo(flt.x, flt.y);
    ctx.lineTo(flb.x, flb.y);
    ctx.lineTo(blb.x, blb.y);
    ctx.lineTo(blt.x, blt.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fill();
  }

  if (obs.z >= -5) {
    const faceW = frt.x - flt.x;
    const faceH = flb.y - flt.y;

    ctx.fillStyle = obs.color;
    ctx.fillRect(flt.x, flt.y, faceW, faceH);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(
      flt.x + faceW * 0.12,
      flt.y + faceH * 0.14,
      faceW * 0.76,
      faceH * 0.34
    );

    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fillRect(
      flt.x + faceW * 0.16,
      flt.y + faceH * 0.18,
      faceW * 0.22,
      faceH * 0.24
    );

    const lightR = Math.max(2, faceW * 0.08);
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(flt.x + faceW * 0.22, flt.y + faceH * 0.72, lightR, 0, Math.PI * 2);
    ctx.arc(flt.x + faceW * 0.78, flt.y + faceH * 0.72, lightR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(flt.x, flb.y - faceH * 0.12, faceW, faceH * 0.12);
  }
}

function drawLowBarrier(obs) {
  if (obs.z < -6 || obs.z > MAX_Z) return;

  const pL = project(obs.lane - 0.42, 0, obs.z);
  const pR = project(obs.lane + 0.42, 0, obs.z);
  const w = pR.x - pL.x;
  const h = 44 * pL.scale;
  const topY = pL.y - h;
  const postW = Math.max(2, w * 0.1);

  ctx.fillStyle = "#475569";
  ctx.fillRect(pL.x + w * 0.08, topY, postW, h);
  ctx.fillRect(pR.x - w * 0.08 - postW, topY, postW, h);

  const barH = h * 0.52;
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(pL.x, topY, w, barH);

  ctx.fillStyle = "#ffffff";
  const stripes = 4;
  const stripeW = w / (stripes * 2);
  for (let i = 0; i < stripes; i++) {
    ctx.fillRect(pL.x + i * stripeW * 2 + stripeW * 0.4, topY, stripeW, barH);
  }
}

function drawHighBarrier(obs) {
  if (obs.z < -6 || obs.z > MAX_Z) return;

  const pL = project(obs.lane - 0.44, 0, obs.z);
  const pR = project(obs.lane + 0.44, 0, obs.z);
  const w = pR.x - pL.x;
  const totalH = 108 * pL.scale;
  const clearanceH = 48 * pL.scale;
  const signH = totalH - clearanceH;
  const topY = pL.y - totalH;
  const postW = Math.max(2, w * 0.09);

  ctx.fillStyle = "#334155";
  ctx.fillRect(pL.x, topY, postW, totalH);
  ctx.fillRect(pR.x - postW, topY, postW, totalH);

  ctx.fillStyle = "#facc15";
  ctx.fillRect(pL.x, topY, w, signH);

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(pL.x, topY + signH * 0.72, w, signH * 0.28);

  if (pL.scale > 0.35) {
    ctx.fillStyle = "#0f172a";
    ctx.font = `800 ${Math.max(8, Math.floor(14 * pL.scale))}px Outfit, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ROLL", pL.x + w / 2, topY + signH * 0.38);
  }
}

function drawCoin(coin, theme) {
  if (coin.z < -6 || coin.z > MAX_Z) return;

  const p = project(coin.lane, coin.y, coin.z);
  const r = Math.max(3, 14 * p.scale);
  const spin = Math.abs(Math.cos(state.ambientTime * 7 + coin.z * 0.2));
  const rx = Math.max(r * 0.28, r * spin);

  ctx.fillStyle = theme.shadowColor;
  ctx.beginPath();
  ctx.ellipse(p.x, p.groundY, r * 0.85, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, r, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * 0.72, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPowerup(item, theme) {
  if (item.z < -6 || item.z > MAX_Z) return;

  const bob = Math.sin(state.ambientTime * 5 + item.z) * 7;
  const p = project(item.lane, item.y + bob, item.z);
  const s = p.scale;

  // Ground glow shadow
  ctx.fillStyle = "rgba(34, 211, 238, 0.35)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.groundY, 24 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(state.ambientTime * 3) * 0.16);

  // Outer aura
  ctx.fillStyle = "rgba(34, 211, 238, 0.25)";
  ctx.beginPath();
  ctx.arc(0, 0, 26 * s, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Hoverboard deck
  const bw = 42 * s;
  const bh = 14 * s;
  ctx.fillStyle = "#06b6d4";
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 7 * s);
  ctx.fill();

  ctx.fillStyle = "#ec4899";
  ctx.beginPath();
  ctx.roundRect(-bw * 0.34, -bh * 0.28, bw * 0.68, bh * 0.56, 4 * s);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-bw * 0.3, 0, 2.2 * s, 0, Math.PI * 2);
  ctx.arc(bw * 0.3, 0, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPlayer(theme) {
  const ridingBoard = player.boardTimer > 0;
  const hoverLift = ridingBoard ? 12 + Math.sin(state.ambientTime * 11) * 3.5 : 0;
  const idleBob = state.status === "idle" ? Math.sin(state.ambientTime * 4) * 2.5 : 0;
  const p = project(player.lane, player.y + hoverLift + idleBob, 0);

  // Dynamic shadow (cyan glow when on Hoverboard)
  const shadowScale = Math.max(0.45, 1 - (player.y + hoverLift) / 220);
  ctx.fillStyle = ridingBoard ? "rgba(34, 211, 238, 0.48)" : theme.shadowColor;
  ctx.beginPath();
  ctx.ellipse(p.x, p.groundY + 2, 26 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);

  // Brief blink while invulnerable right after a Hoverboard blast-save
  if (player.invulnTimer > 0 && Math.floor(state.ambientTime * 18) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  if (state.status === "gameover") {
    ctx.rotate(0.28);
  } else if (player.stumbleTimer > 0) {
    ctx.rotate(Math.sin(state.ambientTime * 55) * 0.18);
  } else if (ridingBoard) {
    ctx.rotate((player.targetLane - player.lane) * 0.22);
  }

  // Draw Neon Hoverboard beneath feet if active
  if (ridingBoard) {
    ctx.fillStyle = "rgba(34, 211, 238, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 5, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#06b6d4";
    ctx.beginPath();
    ctx.roundRect(-28, -4, 56, 12, 6);
    ctx.fill();

    ctx.fillStyle = "#ec4899";
    ctx.beginPath();
    ctx.roundRect(-20, -1, 40, 6, 3);
    ctx.fill();

    // Neon energy shield ring around runner
    ctx.strokeStyle = "rgba(34, 211, 238, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -45, 32, 54, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (player.isRolling) {
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.roundRect(-22, -34, 44, 28, 12);
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(-14, -30, 28, 16, 6);
    ctx.fill();

    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.arc(0, -34, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-16, -8, 12, 7);
    ctx.fillRect(4, -8, 12, 7);
  } else {
    const stride =
      state.status === "idle" || ridingBoard
        ? 0
        : player.y > 0
          ? 10
          : Math.sin(player.runCycle) * 11;

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-13, -30 + stride * 0.4, 10, 24);
    ctx.fillRect(3, -30 - stride * 0.4, 10, 24);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-14, -8 + stride * 0.4, 12, 8);
    ctx.fillRect(2, -8 - stride * 0.4, 12, 8);

    ctx.fillStyle = "#ea580c";
    ctx.fillRect(-23, -62 - stride * 0.5, 8, 24);
    ctx.fillRect(15, -62 + stride * 0.5, 8, 24);

    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.roundRect(-16, -66, 32, 38, 8);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(-11, -60, 22, 26, 5);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-7, -46, 14, 5);

    ctx.fillStyle = "#fed7aa";
    ctx.beginPath();
    ctx.arc(0, -78, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.arc(0, -81, 13, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-13, -82, 26, 4);
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(-7, -80, 14, 5);
  }

  ctx.restore();
}

function drawPolice(theme) {
  if (police.z <= -7.2) return;

  const idleBob = state.status === "idle" ? Math.sin(state.ambientTime * 4 + 1.2) * 2 : 0;
  const p = project(police.lane, idleBob, police.z);

  ctx.fillStyle = theme.shadowColor;
  ctx.beginPath();
  ctx.ellipse(p.x, p.groundY + 2, 26 * p.scale, 8 * p.scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.scale, p.scale);

  const stride = state.status === "playing" ? Math.sin(police.runCycle) * 11 : 0;

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-14, -30 + stride * 0.4, 11, 24);
  ctx.fillRect(3, -30 - stride * 0.4, 11, 24);

  ctx.fillStyle = "#020617";
  ctx.fillRect(-15, -8 + stride * 0.4, 13, 8);
  ctx.fillRect(2, -8 - stride * 0.4, 13, 8);

  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(-25, -64 - stride * 0.5, 9, 24);

  ctx.fillRect(16, -64 + stride * 0.5, 9, 22);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(18, -46 + stride * 0.5, 6, 12);
  ctx.fillStyle = "rgba(254, 240, 138, 0.75)";
  ctx.beginPath();
  ctx.arc(21, -47 + stride * 0.5, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1e3a8a";
  ctx.beginPath();
  ctx.roundRect(-18, -68, 36, 40, 8);
  ctx.fill();

  ctx.fillStyle = "#020617";
  ctx.fillRect(-18, -36, 36, 6);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(-5, -36, 10, 6);

  ctx.fillStyle = "#facc15";
  ctx.fillRect(-16, -65, 8, 3);
  ctx.fillRect(8, -65, 8, 3);

  ctx.fillStyle = "#fed7aa";
  ctx.beginPath();
  ctx.arc(0, -80, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1e3a8a";
  ctx.beginPath();
  ctx.roundRect(-15, -96, 30, 13, 4);
  ctx.fill();
  ctx.fillStyle = "#020617";
  ctx.fillRect(-16, -85, 32, 4);
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(0, -90, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawEffects() {
  // Subtle high-speed edge streaks once speed ramps up
  if (state.status === "playing" && state.speed > 40) {
    const intensity = Math.min(0.28, (state.speed - 40) / 80);
    ctx.strokeStyle =
      currentTheme === "dark"
        ? `rgba(34, 211, 238, ${intensity})`
        : `rgba(255, 255, 255, ${intensity})`;
    ctx.lineWidth = 2;

    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? 12 + (i * 5) : W - 12 - (i * 5);
      const yPos = ((state.ambientTime * 520 + i * 115) % (H - HORIZON_Y)) + HORIZON_Y;
      ctx.beginPath();
      ctx.moveTo(side, yPos);
      ctx.lineTo(side, yPos + 34);
      ctx.stroke();
    }
  }

  // Expanding shockwave rings
  shockwaves.forEach((sw) => {
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 5 * alpha;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Burst & trail particles
  particles.forEach((pt) => {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Floating score & status popups
  popups.forEach((pop) => {
    const alpha = Math.max(0, pop.life / pop.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "800 15px Outfit, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(2, 6, 23, 0.75)";
    ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  });
}

function drawCanvasBanners() {
  if (state.status !== "playing") return;

  let nextY = 14;

  if (police.isClose) {
    const isRed = Math.floor(state.ambientTime * 5.5) % 2 === 0;
    const pillW = 232;
    const pillH = 28;
    const x = (W - pillW) / 2;

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
    ctx.beginPath();
    ctx.roundRect(x, nextY, pillW, pillH, 999);
    ctx.fill();

    ctx.fillStyle = isRed ? "#ef4444" : "#3b82f6";
    ctx.beginPath();
    ctx.arc(x + 18, nextY + pillH / 2, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 12px Outfit, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("POLICE CLOSE — DON'T STUMBLE!", x + 30, nextY + pillH / 2 + 1);
    ctx.restore();

    nextY += 36;
  }

  if (player.boardTimer > 0) {
    const barW = 190;
    const barH = 24;
    const x = (W - barW) / 2;
    const ratio = player.boardTimer / BOARD_DURATION;

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.beginPath();
    ctx.roundRect(x, nextY, barW, barH, 999);
    ctx.fill();

    ctx.fillStyle = "#06b6d4";
    ctx.beginPath();
    ctx.roundRect(x + 4, nextY + 4, (barW - 8) * ratio, barH - 8, 999);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 11px Outfit, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`HOVERBOARD ${Math.ceil(player.boardTimer)}s`, W / 2, nextY + barH / 2 + 0.5);
    ctx.restore();

    nextY += 32;
  }

  if (state.milestoneTimer > 0 && state.milestoneText) {
    const pillW = 224;
    const pillH = 30;
    const x = (W - pillW) / 2;

    ctx.save();
    ctx.globalAlpha = Math.min(1, state.milestoneTimer * 1.5);
    ctx.fillStyle = "rgba(22, 163, 74, 0.92)";
    ctx.beginPath();
    ctx.roundRect(x, nextY, pillW, pillH, 999);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 13px Outfit, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.milestoneText, W / 2, nextY + pillH / 2 + 1);
    ctx.restore();
  }
}

function drawScene() {
  const theme = CANVAS_THEMES[currentTheme];

  ctx.save();
  if (shakeTimer > 0) {
    const intensity = shakeTimer * 24;
    const dx = (Math.random() - 0.5) * intensity;
    const dy = (Math.random() - 0.5) * intensity;
    ctx.translate(dx, dy);
  }

  drawBackground(theme);
  drawTrack(theme);
  drawMilestoneArch();

  const renderables = [
    { kind: "player", z: 0 },
    { kind: "police", z: police.z }
  ];

  obstacles.forEach((obs) => {
    renderables.push({ kind: "obstacle", z: obs.z, data: obs });
  });

  coins.forEach((coin) => {
    renderables.push({ kind: "coin", z: coin.z, data: coin });
  });

  powerups.forEach((item) => {
    renderables.push({ kind: "powerup", z: item.z, data: item });
  });

  renderables.sort((a, b) => b.z - a.z);

  renderables.forEach((item) => {
    if (item.kind === "player") {
      drawPlayer(theme);
    } else if (item.kind === "police") {
      drawPolice(theme);
    } else if (item.kind === "coin") {
      drawCoin(item.data, theme);
    } else if (item.kind === "powerup") {
      drawPowerup(item.data, theme);
    } else if (item.kind === "obstacle") {
      if (item.data.type === "train") drawTrain(item.data);
      else if (item.data.type === "low") drawLowBarrier(item.data);
      else drawHighBarrier(item.data);
    }
  });

  drawEffects();
  ctx.restore();

  drawCanvasBanners();
}

function gameLoop(timestamp) {
  const dt = Math.min(0.05, (timestamp - state.lastTime) / 1000);
  state.lastTime = timestamp;

  updateAmbient(dt);
  if (state.status === "playing") {
    updateGame(dt);
  }
  drawScene();

  requestAnimationFrame(gameLoop);
}

// Initialize Sound UI, HUD, Theme, and Continuous Live Loop
updateSoundUI();
updateHUD();
applyTheme(currentTheme);
requestAnimationFrame(gameLoop);
