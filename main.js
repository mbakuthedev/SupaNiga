// SUPANIGA – The Broken Way (Prototype)
// Simple canvas/platformer scaffold with momentum, balance meter, and Protect Carry "brace"

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

// Camera and world
const WORLD_LENGTH = 3200; // pixels
let cameraX = 0;

// Input
const keys = {
  left: false,
  right: false,
  jump: false,
  brace: false,
};

// Edge-triggered inputs (for platformer-grade jump feel)
let jumpPressed = false;
let jumpReleased = false;

window.addEventListener("keydown", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
  if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
  if (e.code === "Space") {
    if (!keys.jump) jumpPressed = true;
    keys.jump = true;
  }
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.brace = true;
});

window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
  if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
  if (e.code === "Space") {
    if (keys.jump) jumpReleased = true;
    keys.jump = false;
  }
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.brace = false;
});

// Balance meter (0–100)
let balance = 80;
const meterFill = document.getElementById("meter-fill");

function updateBalanceDisplay() {
  const clamped = Math.max(0, Math.min(100, balance));
  const pct = (clamped / 100) * 100;
  meterFill.style.width = `${pct}%`;
  if (clamped > 60) {
    meterFill.style.background =
      "linear-gradient(90deg, #22c55e, #eab308)"; // green to amber
  } else if (clamped > 30) {
    meterFill.style.background =
      "linear-gradient(90deg, #eab308, #f97316)"; // amber to orange
  } else {
    meterFill.style.background =
      "linear-gradient(90deg, #f97316, #ef4444)"; // orange to red
  }
}

// Platforms – rough greybox of "broken way"
const platforms = [
  { x: 0, y: 420, w: 800, h: 40 }, // start bridge
  { x: 880, y: 380, w: 220, h: 30 },
  { x: 1150, y: 330, w: 230, h: 30 },
  // spinning steel hazard gap
  { x: 1500, y: 420, w: 300, h: 40 },
  { x: 1900, y: 360, w: 200, h: 30 }, // narrow path
  { x: 2200, y: 280, w: 200, h: 24 }, // high broken over void
  { x: 2550, y: 320, w: 280, h: 32 }, // safe platform near chapter end
];

// Simple hazards (represented visually; only one for now)
const hazards = [
  { x: 1380, y: 390, r: 26 }, // spinning steel near gap
];

// Player with Elder on back
const player = {
  x: 80,
  y: 200,
  w: 36,
  h: 64,
  vx: 0,
  vy: 0,
  dir: 1,
  grounded: false,
  carrying: true,
};

// Movement tuning (v2)
// Goal: momentum jumps that reliably clear gaps, with forgiving input timing.
const GRAVITY_UP = 1750; // gravity while rising (holding jump can reduce this slightly)
const GRAVITY_DOWN = 2400; // stronger fall gravity for snappy landing
const MOVE_ACCEL_GROUND = 4200;
const MOVE_ACCEL_AIR = 2200;
const MOVE_FRICTION_GROUND = 3600;
const MOVE_DRAG_AIR = 250; // light air drag (keeps momentum)
const MAX_RUN_SPEED = 520;
const JUMP_VELOCITY_MIN = -720; // standing/slow jump
const JUMP_VELOCITY_MAX = -860; // full-speed momentum jump
const COYOTE_TIME = 0.10;
const JUMP_BUFFER = 0.12;
const JUMP_CUT_MULT = 0.45; // releasing jump early cuts upward velocity

// Cutscene and dialogue
const overlayEl = document.getElementById("overlay");
const dialogueEl = document.getElementById("dialogue");
const dialogueSpeakerEl = document.getElementById("dialogue-speaker");
const dialogueTextEl = document.getElementById("dialogue-text");

// Character sprite (SVG image)
const supanigaSpriteImg = document.getElementById("supaniga-sprite");

let overlayState = "opening"; // "opening" | "none" | "chapter_end"
let overlayIndex = 0;
let overlayAdvanceCooldown = 0;

const openingBeats = [
  {
    title: "SUPANIGA",
    lines: [
      "In every age, strength is tested—not by what it can lift…",
      "but by what it chooses to carry.",
    ],
    prompt: "Press any key to continue",
  },
  {
    title: "THE BROKEN WAY",
    lines: [
      "A collapsing city. A worn bridge. An old woman on his back.",
      "He steps forward, not for glory—but for duty.",
    ],
    prompt: "Press any key to begin",
  },
];

const chapterEndBeat = {
  title: "CHAPTER I – CORE REVEAL",
  lines: [
    "True power is not speed. Not force.",
    "But persistence—with care.",
  ],
  prompt: "Press R to run again",
};

function renderOverlay() {
  overlayEl.innerHTML = "";

  if (overlayState === "opening") {
    const beat = openingBeats[overlayIndex];
    const h2 = document.createElement("h2");
    h2.textContent = beat.title;
    overlayEl.appendChild(h2);
    beat.lines.forEach((line) => {
      const p = document.createElement("p");
      p.textContent = line;
      overlayEl.appendChild(p);
    });
    const hold = document.createElement("p");
    hold.className = "tagline";
    hold.textContent = "HOLD STRONG. MOVE FORWARD.";
    overlayEl.appendChild(hold);
    const prompt = document.createElement("p");
    prompt.className = "prompt";
    prompt.textContent = beat.prompt;
    overlayEl.appendChild(prompt);
    overlayEl.style.display = "flex";
  } else if (overlayState === "chapter_end") {
    const beat = chapterEndBeat;
    const h2 = document.createElement("h2");
    h2.textContent = beat.title;
    overlayEl.appendChild(h2);
    beat.lines.forEach((line) => {
      const p = document.createElement("p");
      p.textContent = line;
      overlayEl.appendChild(p);
    });
    const tagline = document.createElement("p");
    tagline.className = "tagline";
    tagline.textContent = "SUPANIGA — Strength is what you carry.";
    overlayEl.appendChild(tagline);
    const prompt = document.createElement("p");
    prompt.className = "prompt";
    prompt.textContent = beat.prompt;
    overlayEl.appendChild(prompt);
    overlayEl.style.display = "flex";
  } else {
    overlayEl.style.display = "none";
  }
}

renderOverlay();

window.addEventListener("keydown", () => {
  if (overlayAdvanceCooldown > 0) return;
  if (overlayState === "opening") {
    overlayIndex++;
    if (overlayIndex >= openingBeats.length) {
      overlayState = "none";
    }
    overlayAdvanceCooldown = 0.2;
    renderOverlay();
  } else if (overlayState === "chapter_end") {
    // R to restart
  }
});

// Dialogue helper
let midLevelDialogueShown = false;
let levelTransitionDialogueShown = false;
let dialogueTimer = 0;

function showDialogue(speaker, text, seconds = 4) {
  dialogueSpeakerEl.textContent = speaker.toUpperCase();
  dialogueTextEl.textContent = text;
  dialogueEl.style.display = "block";
  dialogueTimer = seconds;
}

function updateDialogue(dt) {
  if (dialogueTimer > 0) {
    dialogueTimer -= dt;
    if (dialogueTimer <= 0) {
      dialogueEl.style.display = "none";
    }
  }
}

// Physics / collision
function getGroundedState(px, py, w, h, vy) {
  let grounded = false;
  let newY = py + vy;
  let finalVy = vy;

  for (const p of platforms) {
    const wasAbove = py + h <= p.y;
    const isFalling = vy >= 0;
    const willPassPlatform =
      newY + h >= p.y && newY + h <= p.y + p.h && px + w > p.x && px < p.x + p.w;
    if (wasAbove && isFalling && willPassPlatform) {
      newY = p.y - h;
      finalVy = 0;
      grounded = true;
    }
  }

  if (newY + h > H + 200) {
    // fell into the void – soft reset near last safe platform
    balance -= 25;
    newY = 200;
    player.x = 2600;
    finalVy = 0;
  }

  return { grounded, y: newY, vy: finalVy };
}

function resetLevel() {
  player.x = 80;
  player.y = 200;
  player.vx = 0;
  player.vy = 0;
  player.grounded = false;
  balance = 80;
  cameraX = 0;
  overlayState = "opening";
  overlayIndex = 0;
  midLevelDialogueShown = false;
  levelTransitionDialogueShown = false;
  renderOverlay();
  updateBalanceDisplay();
}

window.addEventListener("keydown", (e) => {
  if (overlayState === "chapter_end" && e.code === "KeyR") {
    overlayState = "none";
    renderOverlay();
    resetLevel();
  }
});

// Main update loop
let lastTime = performance.now();

function update(dt) {
  if (overlayState !== "none") {
    overlayAdvanceCooldown = Math.max(0, overlayAdvanceCooldown - dt);
    updateDialogue(dt);
    jumpPressed = false;
    jumpReleased = false;
    return;
  }

  // Jump timers/state
  if (typeof player.coyoteTimer !== "number") player.coyoteTimer = 0;
  if (typeof player.jumpBufferTimer !== "number") player.jumpBufferTimer = 0;

  player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  if (jumpPressed) player.jumpBufferTimer = JUMP_BUFFER;

  // Horizontal movement with momentum (different ground/air handling)
  const accel = player.grounded ? MOVE_ACCEL_GROUND : MOVE_ACCEL_AIR;
  if (keys.left) {
    player.vx -= accel * dt;
    player.dir = -1;
  } else if (keys.right) {
    player.vx += accel * dt;
    player.dir = 1;
  } else {
    if (player.grounded) {
      // friction only on ground (do NOT kill long-jump momentum in air)
      if (player.vx > 0) player.vx = Math.max(0, player.vx - MOVE_FRICTION_GROUND * dt);
      if (player.vx < 0) player.vx = Math.min(0, player.vx + MOVE_FRICTION_GROUND * dt);
    } else {
      // light drag in air
      if (player.vx > 0) player.vx = Math.max(0, player.vx - MOVE_DRAG_AIR * dt);
      if (player.vx < 0) player.vx = Math.min(0, player.vx + MOVE_DRAG_AIR * dt);
    }
  }

  // Clamp run speed
  if (player.vx > MAX_RUN_SPEED) player.vx = MAX_RUN_SPEED;
  if (player.vx < -MAX_RUN_SPEED) player.vx = -MAX_RUN_SPEED;

  // Coyote time refresh
  if (player.grounded) {
    player.coyoteTimer = COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  // Jump execute (buffered + coyote)
  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    // Momentum jump scales with current run speed
    const speed01 = Math.min(1, Math.abs(player.vx) / MAX_RUN_SPEED);
    const jumpV =
      JUMP_VELOCITY_MIN + (JUMP_VELOCITY_MAX - JUMP_VELOCITY_MIN) * speed01;

    player.vy = jumpV;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
  }

  // Variable jump height: releasing jump early cuts the upward velocity
  if (jumpReleased && player.vy < 0) {
    player.vy *= JUMP_CUT_MULT;
  }

  // Apply gravity with snappy fall
  const goingUp = player.vy < 0;
  let g = goingUp ? GRAVITY_UP : GRAVITY_DOWN;
  // Holding jump slightly reduces gravity while rising (more hang time => longer jump)
  if (goingUp && keys.jump) g *= 0.78;
  player.vy += g * dt;

  // Integrate X
  player.x += player.vx * dt;
  if (player.x < 0) player.x = 0;
  if (player.x > WORLD_LENGTH - player.w) player.x = WORLD_LENGTH - player.w;

  // Collision and landing impact
  const prevVy = player.vy;
  const ground = getGroundedState(player.x, player.y, player.w, player.h, player.vy * dt);
  const wasAirborne = !player.grounded;
  player.y = ground.y;
  player.vy = ground.vy;
  player.grounded = ground.grounded;

  if (player.grounded && wasAirborne) {
    // Landing impact: harsher if falling faster and not bracing
    const impactSpeed = Math.abs(prevVy);
    // Retuned for new jump arcs (less punishing, still rewards bracing)
    let impact = impactSpeed / 260;
    if (keys.brace) {
      impact *= 0.45; // Protect Carry – he braces and shields the Elder
    }
    balance -= impact;
    if (impact > 5 && !keys.brace) {
      showDialogue(
        "Elderly Woman",
        "Careful, my son. Strength without control only breaks what it holds.",
        4
      );
    }
  }

  // Passive recovery while running carefully
  if (player.grounded && Math.abs(player.vx) < MAX_RUN_SPEED * 0.5) {
    balance += 10 * dt;
  }

  balance = Math.max(0, Math.min(100, balance));
  updateBalanceDisplay();

  // Camera follows player
  cameraX = player.x - W * 0.3;
  if (cameraX < 0) cameraX = 0;
  if (cameraX > WORLD_LENGTH - W) cameraX = WORLD_LENGTH - W;

  // Mid-level dialogue trigger (after first major hurdle)
  if (!midLevelDialogueShown && player.x > 1550) {
    midLevelDialogueShown = true;
    showDialogue(
      "Elderly Woman",
      "You’ve grown stronger than you know.",
      4
    );
    setTimeout(() => {
      showDialogue(
        "Man",
        "I was strong before. Carrying you… that’s what taught me control.",
        4
      );
    }, 4200);
  }

  // Level transition dialogue – “You may put me down.”
  if (!levelTransitionDialogueShown && player.x > 2150) {
    levelTransitionDialogueShown = true;
    showDialogue(
      "Elderly Woman",
      "You may put me down.",
      4
    );
    setTimeout(() => {
      showDialogue(
        "Man",
        "I will not.",
        4
      );
    }, 4200);
  }

  // Chapter end: reaching safe platform near end
  if (player.x > 2600) {
    overlayState = "chapter_end";
    renderOverlay();
  }

  updateDialogue(dt);

  // Clear edge-triggered input flags after processing this frame
  jumpPressed = false;
  jumpReleased = false;
}

function drawBackground() {
  // Sky gradient is in CSS; here we add silhouettes
  const skyTop = 40;
  const horizon = H * 0.55;

  // Distant city blocks
  ctx.save();
  ctx.translate(-cameraX * 0.4, 0);
  ctx.fillStyle = "#020617";
  ctx.fillRect(cameraX * 0.4, skyTop, W + 400, horizon);

  const blockColors = ["#020617", "#030712", "#050816"];

  for (let i = -2; i < 16; i++) {
    const baseX = i * 260;
    const height = 180 + ((i * 73) % 80);
    ctx.fillStyle = blockColors[Math.abs(i) % blockColors.length];
    ctx.fillRect(
      baseX,
      horizon - height,
      180,
      height
    );
    // glowing ritual markings
    ctx.strokeStyle = "rgba(234,179,8,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(baseX + 90, horizon - height + 70, 22, 0, Math.PI * 2);
    ctx.moveTo(baseX + 90, horizon - height + 48);
    ctx.lineTo(baseX + 90, horizon - height + 92);
    ctx.stroke();
  }

  ctx.restore();

  // Ground haze
  const grd = ctx.createLinearGradient(0, horizon, 0, H);
  grd.addColorStop(0, "rgba(15,23,42,0.2)");
  grd.addColorStop(1, "rgba(15,23,42,0.9)");
  ctx.fillStyle = grd;
  ctx.fillRect(0, horizon, W, H - horizon);
}

function drawPlatformsAndHazards() {
  ctx.save();
  ctx.translate(-cameraX, 0);

  // platforms
  for (const p of platforms) {
    const edgeGradient = ctx.createLinearGradient(
      p.x,
      p.y,
      p.x,
      p.y + p.h
    );
    edgeGradient.addColorStop(0, "#1f2937");
    edgeGradient.addColorStop(1, "#020617");
    ctx.fillStyle = edgeGradient;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // highlight edge
    ctx.strokeStyle = "rgba(148,163,184,0.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.w, p.y);
    ctx.stroke();
  }

  // gap darkness
  ctx.fillStyle = "rgba(15,23,42,0.92)";
  ctx.fillRect(900, 420, 480, H - 420);

  // hazards (spinning blades)
  const t = performance.now() / 400;
  for (const h of hazards) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(t);
    ctx.strokeStyle = "#9ca3af";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(h.r, 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#e5e7eb";
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(-cameraX, 0);

  const px = player.x;
  const py = player.y;

  // Shadow
  ctx.fillStyle = "rgba(15,23,42,0.85)";
  ctx.beginPath();
  ctx.ellipse(
    px + player.w / 2,
    py + player.h,
    player.w * 0.7,
    10,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Prefer drawing the editable SVG sprite if loaded; otherwise fall back to a simple placeholder
  if (supanigaSpriteImg && supanigaSpriteImg.complete && supanigaSpriteImg.naturalWidth > 0) {
    // Slight bob to communicate weight/persistence
    const bob = player.grounded ? Math.sin(performance.now() / 90) * 1.2 : 0;

    // Draw glow cue when bracing (Protect Carry)
    if (keys.brace) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(250,204,21,0.12)";
      ctx.beginPath();
      ctx.arc(px + player.w / 2, py + player.h / 2, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    // Mirror for facing direction
    if (player.dir === -1) {
      ctx.translate(px + player.w, 0);
      ctx.scale(-1, 1);
      ctx.translate(-px, 0);
    }

    // Sprite draw rect (we scale SVG to player size + a bit for head/boots)
    const drawW = 92;
    const drawH = 92;
    const drawX = px - (drawW - player.w) / 2;
    const drawY = py - 26 + bob;

    ctx.drawImage(supanigaSpriteImg, drawX, drawY, drawW, drawH);

    // Charm glint when bracing
    if (keys.brace) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(250,204,21,0.7)";
      ctx.beginPath();
      ctx.arc(drawX + 22, drawY + 60, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  } else {
    // Fallback placeholder
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(px, py + 12, player.w, player.h - 12);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(px + 4, py + 18, player.w - 8, player.h - 26);

    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(px + player.w / 2, py + 10, 10, 0, Math.PI * 2);
    ctx.fill();

    if (keys.brace) {
      ctx.strokeStyle = "rgba(250,204,21,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px + player.w / 2, py + player.h / 2, player.w, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function loop(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);

  ctx.clearRect(0, 0, W, H);
  drawBackground();
  drawPlatformsAndHazards();
  drawPlayer();

  requestAnimationFrame(loop);
}

updateBalanceDisplay();
requestAnimationFrame(loop);

