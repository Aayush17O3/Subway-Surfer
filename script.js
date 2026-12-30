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

// 2. Web Audio API Synthesizer (Zero External Audio Files Needed)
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
  filter.frequency.setValueAtTime(900, now);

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
  whistle() {
    // Classic police chase whistle chirp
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

soundToggleBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  localStorage.setItem("subway-surfer-sound", soundEnabled ? "on" : "off");
  updateSoundUI();
  if (soundEnabled) SoundFX.click();
});

// 3. Canvas Color Palettes for Light Mode (Day) & Dark Mode (Night)
const CANVAS_THEMES = {
  light: {
    skyTop: "#38bdf8",
    skyBottom: "#bae6fd",
    sunOrMoon: "#fde047",
    buildingFar: "#94a3b8",
    buildingNear: "#64748b",
    windowLight: "#e2e8f0",
    groundSide: "#cbd5e1",
    trackBase: "#475569",
    trackEdge: "#f97316",
    railColor: "#e2e8f0",
    sleeperColor: "#334155",
    shadowColor: "rgba(15, 23, 42, 0.35)"
  },
  dark: {
    skyTop: "#020617",
    skyBottom: "#1e1b4b",
    sunOrMoon: "#f8fafc",
    buildingFar: "#1e293b",
    buildingNear: "#0f172a",
    windowLight: "#facc15",
    groundSide: "#0f172a",
    trackBase: "#1e293b",
    trackEdge: "#fb923c",
    railColor: "#64748b",
    sleeperColor: "#0f172a",
    shadowColor: "rgba(0, 0, 0, 0.55)"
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

  if (typeof drawScene === "function") {
    drawScene();
  }
}

themeToggleBtn.addEventListener("click", () => {
  applyTheme(currentTheme === "light" ? "dark" : "light");
  SoundFX.click();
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

// 5. Game State & Entities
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
  lastTime: 0,
  animationId: null
};

const player = {
  lane: 0,
  targetLane: 0,
  y: 0,
  vy: 0,
  isRolling: false,
  rollTimer: 0,
  stumbleTimer: 0,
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

// Reset all values for a fresh run (used by Start, Retry, and Play Again)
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

  player.lane = 0;
  player.targetLane = 0;
  player.y = 0;
  player.vy = 0;
  player.isRolling = false;
  player.rollTimer = 0;
  player.stumbleTimer = 0;
  player.runCycle = 0;

  police.lane = 0;
  police.z = -2.4;
  police.isClose = true;
  police.chaseTimer = 4.5;
  police.runCycle = 0;

  shakeTimer = 0;
  obstacles = [];
  coins = [];

  updateHUD();
}

function startGame() {
  if (state.animationId) {
    cancelAnimationFrame(state.animationId);
  }

  resetGameState();
  state.status = "playing";
  state.lastTime = performance.now();

  startScreen.classList.add("hidden");
  gameoverScreen.classList.add("hidden");
  winScreen.classList.add("hidden");

  SoundFX.whistle();
  state.animationId = requestAnimationFrame(gameLoop);
}

// 6. Player Movement Actions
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
    player.isRolling = false;
    player.rollTimer = 0;
    SoundFX.jump();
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
}

// 7. Keyboard Controls
window.addEventListener("keydown", (event) => {
  const key = event.key;

  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
    event.preventDefault();
  }

  if (state.status !== "playing" && (key === "Enter" || key === " ")) {
    startGame();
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
  }
});

// 8. Touch Swipe Controls (for phones/tablets)
let touchStartX = 0;
let touchStartY = 0;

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

  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > minSwipe) moveRight();
    else if (dx < -minSwipe) moveLeft();
  } else {
    if (dy < -minSwipe) jump();
    else if (dy > minSwipe) roll();
  }
}, { passive: true });

// 9. Menu Button Click Listeners (Start, Retry & Play Again)
startBtn.addEventListener("click", startGame);
retryBtn.addEventListener("click", startGame);
playAgainBtn.addEventListener("click", startGame);

// =========================================================
// SECTION 2: SPAWNING, PHYSICS, COLLISIONS & HIGH SCORE
// =========================================================

const TRAIN_COLORS = ["#ef4444", "#3b82f6", "#10b981", "#8b5cf6"];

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
  if (shakeTimer > 0) {
    shakeTimer = Math.max(0, shakeTimer - dt);
  }

  player.runCycle += dt * (state.speed * 0.45);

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

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    obs.z -= moveZ;

    if (obs.stumbled) continue;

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
        if (obs.type === "train") {
          police.isClose = true;
          police.z = -1.4;
          police.lane = player.lane;
          shakeTimer = 0.25;
          triggerGameOver("train");
          return;
        }

        if (police.isClose) {
          police.z = -1.1;
          police.lane = player.lane;
          shakeTimer = 0.25;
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
        }
      }
    }
  }

  obstacles = obstacles.filter((obs) => obs.z + obs.length > -12);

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
      }
    }
  }

  coins = coins.filter((coin) => !coin.collected && coin.z > -10);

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
}

function triggerGameOver(reason = "train") {
  state.status = "gameover";
  if (state.animationId) {
    cancelAnimationFrame(state.animationId);
    state.animationId = null;
  }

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

  drawScene();
}

// =========================================================
// SECTION 3: 3D PERSPECTIVE RENDERING & MAIN GAME LOOP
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
    ctx.fillStyle = "rgba(248, 250, 252, 0.75)";
    const stars = [
      [42, 30], [95, 62], [150, 24], [210, 50],
      [275, 22], [330, 58], [410, 34], [450, 74]
    ];
    stars.forEach(([sx, sy]) => {
      ctx.fillRect(sx, sy, 2, 2);
    });
  }

  ctx.fillStyle = theme.sunOrMoon;
  ctx.beginPath();
  ctx.arc(385, 64, 24, 0, Math.PI * 2);
  ctx.fill();

  if (currentTheme === "dark") {
    ctx.fillStyle = theme.skyTop;
    ctx.beginPath();
    ctx.arc(394, 58, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  const farBuildings = [
    [0, 52, 68], [58, 60, 92], [128, 48, 60],
    [186, 65, 82], [260, 54, 70], [326, 68, 95], [405, 75, 74]
  ];
  ctx.fillStyle = theme.buildingFar;
  farBuildings.forEach(([bx, bw, bh]) => {
    ctx.fillRect(bx, HORIZON_Y - bh, bw, bh);
  });

  const nearBuildings = [
    [14, 46, 54], [96, 54, 72], [215, 50, 58],
    [300, 48, 64], [385, 58, 52]
  ];
  nearBuildings.forEach(([bx, bw, bh]) => {
    ctx.fillStyle = theme.buildingNear;
    ctx.fillRect(bx, HORIZON_Y - bh, bw, bh);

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

  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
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
    ctx.font = `800 ${Math.max(10, Math.floor(20 * leftBase.scale))}px system-ui, sans-serif`;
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

  ctx.fillStyle = currentTheme === "dark" ? "#475569" : "#e2e8f0";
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
    ctx.font = `800 ${Math.max(8, Math.floor(14 * pL.scale))}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ROLL", pL.x + w / 2, topY + signH * 0.38);
  }
}

function drawCoin(coin, theme) {
  if (coin.z < -6 || coin.z > MAX_Z) return;

  const p = project(coin.lane, coin.y, coin.z);
  const r = Math.max(3, 14 * p.scale);
  const spin = Math.abs(Math.cos(performance.now() * 0.007 + coin.z * 0.2));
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

function drawPlayer(theme) {
  const p = project(player.lane, player.y, 0);

  const shadowScale = Math.max(0.45, 1 - player.y / 220);
  ctx.fillStyle = theme.shadowColor;
  ctx.beginPath();
  ctx.ellipse(p.x, p.groundY + 2, 24 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);

  if (state.status === "gameover") {
    ctx.rotate(0.28);
  } else if (player.stumbleTimer > 0) {
    ctx.rotate(Math.sin(performance.now() * 0.06) * 0.18);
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
    const stride = player.y > 0 ? 10 : Math.sin(player.runCycle) * 11;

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

  const p = project(police.lane, 0, police.z);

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
  ctx.fillStyle = "rgba(254, 240, 138, 0.7)";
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

function drawCanvasBanners() {
  if (state.status !== "playing") return;

  if (police.isClose) {
    const isRed = Math.floor(performance.now() / 180) % 2 === 0;
    const pillW = 230;
    const pillH = 28;
    const x = (W - pillW) / 2;
    const y = 14;

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.beginPath();
    ctx.roundRect(x, y, pillW, pillH, 999);
    ctx.fill();

    ctx.fillStyle = isRed ? "#ef4444" : "#3b82f6";
    ctx.beginPath();
    ctx.arc(x + 18, y + pillH / 2, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("POLICE CLOSE — DON'T STUMBLE!", x + 30, y + pillH / 2 + 1);
    ctx.restore();
  }

  if (state.milestoneTimer > 0 && state.milestoneText) {
    const pillW = 220;
    const pillH = 30;
    const x = (W - pillW) / 2;
    const y = police.isClose ? 50 : 14;

    ctx.save();
    ctx.globalAlpha = Math.min(1, state.milestoneTimer * 1.5);
    ctx.fillStyle = "rgba(22, 163, 74, 0.92)";
    ctx.beginPath();
    ctx.roundRect(x, y, pillW, pillH, 999);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.milestoneText, W / 2, y + pillH / 2 + 1);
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

  renderables.sort((a, b) => b.z - a.z);

  renderables.forEach((item) => {
    if (item.kind === "player") {
      drawPlayer(theme);
    } else if (item.kind === "police") {
      drawPolice(theme);
    } else if (item.kind === "coin") {
      drawCoin(item.data, theme);
    } else if (item.kind === "obstacle") {
      if (item.data.type === "train") drawTrain(item.data);
      else if (item.data.type === "low") drawLowBarrier(item.data);
      else drawHighBarrier(item.data);
    }
  });

  ctx.restore();

  drawCanvasBanners();
}

function gameLoop(timestamp) {
  const dt = Math.min(0.05, (timestamp - state.lastTime) / 1000);
  state.lastTime = timestamp;

  updateGame(dt);
  drawScene();

  if (state.status === "playing") {
    state.animationId = requestAnimationFrame(gameLoop);
  }
}

// Initialize Sound UI, HUD best score, theme, and idle scene
updateSoundUI();
updateHUD();
applyTheme(currentTheme);
