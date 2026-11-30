import { createRNG, dist, clamp, createWorld, gatherNearestResource, eatBerry, toggleTorch, craftBuilding, stepWorld } from './world.js';
import { drawWorld, drawHUD, drawTitle, drawEnd, addFloater } from './render.js';
import { stageShot, paintShot } from './shots.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;

// Audio Synth
let audioCtx = null;
let muted = false;

function initAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audioCtx = new AudioContext();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function beep(freq, durMs, type = 'sine', gainVal = 0.1) {
  if (muted || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + durMs / 1000);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + durMs / 1000);
  } catch (e) {
    // ignore audio errors
  }
}

function playChop() { beep(880, 60, 'square', 0.12); }
function playPickup() { beep(1200, 80, 'sine', 0.1); }
function playEat() { beep(600, 100, 'triangle', 0.1); }
function playCraft() {
  beep(440, 80, 'sine', 0.15);
  setTimeout(() => beep(660, 120, 'sine', 0.15), 90);
}
function playRepel() { beep(150, 200, 'sawtooth', 0.2); }
function playGameOver() {
  [400, 300, 200, 100].forEach((f, i) => {
    setTimeout(() => beep(f, 200, 'sawtooth', 0.2), i * 180);
  });
}
function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => {
    setTimeout(() => beep(f, 150, 'sine', 0.15), i * 120);
  });
}

// State & Input
const keys = {};
let mouseX = 0, mouseY = 0;
let buildGhost = null; // null | 'campfire' | 'shelter' | 'torch'
let paused = false;
let gameStarted = false;
let lastGameOverState = null;

const urlParams = new URLSearchParams(window.location.search);
const shotParam = urlParams.get('shot');
const seedParam = parseInt(urlParams.get('seed') || '1', 10);

let world = createWorld(seedParam);

if (shotParam && ctx) {
  paintShot(ctx, shotParam, seedParam);
} else {
  // Event listeners
  window.addEventListener('keydown', (e) => {
    initAudio();
    keys[e.key.toLowerCase()] = true;
    keys[e.code] = true;

    if (!gameStarted && (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'w' || e.key.toLowerCase() === 'a' || e.key.toLowerCase() === 's' || e.key.toLowerCase() === 'd')) {
      gameStarted = true;
      world.status = 'playing';
      return;
    }

    if (e.key.toLowerCase() === 'm') {
      muted = !muted;
    }
    if (e.key.toLowerCase() === 'p' && world.status === 'playing') {
      paused = !paused;
    }
    if (e.key.toLowerCase() === 'r') {
      world = createWorld(Math.floor(Math.random() * 100000));
      world.status = 'playing';
      gameStarted = true;
      paused = false;
      buildGhost = null;
    }

    // Hotbar slots 1-5
    if (['1', '2', '3', '4', '5'].includes(e.key)) {
      world.hero.selectedSlot = parseInt(e.key, 10);
    }

    // Eat berry on Q
    if (e.key.toLowerCase() === 'q') {
      if (eatBerry(world)) {
        playEat();
      }
    }

    // Cycle build ghost on B
    if (e.key.toLowerCase() === 'b') {
      const types = [null, 'campfire', 'shelter', 'torch'];
      const idx = types.indexOf(buildGhost);
      buildGhost = types[(idx + 1) % types.length];
      playPickup();
    }

    // E to gather / interact
    if (e.key.toLowerCase() === 'e') {
      const res = gatherNearestResource(world, 3.5);
      if (res) {
        playChop();
        const label = `+${res.amount} ${res.kind.charAt(0).toUpperCase() + res.kind.slice(1)}`;
        addFloater(label, res.x, res.y);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    keys[e.code] = false;
  });

  if (canvas) {
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    });

    canvas.addEventListener('click', (e) => {
      initAudio();
      if (!gameStarted) {
        gameStarted = true;
        world.status = 'playing';
        return;
      }
      if (world.status === 'survived' || world.status === 'fallen') {
        world = createWorld(Math.floor(Math.random() * 100000));
        world.status = 'playing';
        gameStarted = true;
        paused = false;
        buildGhost = null;
        return;
      }
      if (paused) return;

      // Check if clicking near a wolf to repel
      const camX = world.hero.x * 40 - canvas.width / 2;
      const camY = world.hero.y * 40 - canvas.height / 2;
      const worldClickX = (mouseX + camX) / 40;
      const worldClickY = (mouseY + camY) / 40;

      let repelledWolf = false;
      for (const w of world.wolves) {
        if (dist(worldClickX, worldClickY, w.x, w.y) < 2.5) {
          w.state = 'flee';
          world.score.wolvesRepelled = (world.score.wolvesRepelled || 0) + 1;
          playRepel();
          addFloater('Repelled!', w.x, w.y);
          repelledWolf = true;
          break;
        }
      }
      if (repelledWolf) return;

      if (buildGhost) {
        if (craftBuilding(world, buildGhost)) {
          playCraft();
          addFloater(`Built ${buildGhost}!`, world.hero.x, world.hero.y);
          buildGhost = null;
        } else {
          beep(200, 100, 'sawtooth', 0.1);
        }
      } else {
        const res = gatherNearestResource(world, 3.5);
        if (res) {
          playChop();
          const label = `+${res.amount} ${res.kind.charAt(0).toUpperCase() + res.kind.slice(1)}`;
          addFloater(label, res.x, res.y);
        }
      }
    });
  }
}

let lastTime = performance.now();

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  if (ctx && canvas) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!gameStarted || (world.status === 'title' && !gameStarted)) {
      drawTitle(ctx, world);
      ctx.fillStyle = '#fff';
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press any key or click to start surviving', canvas.width / 2, canvas.height / 2 + 120);
    } else if (world.status === 'survived' || world.status === 'fallen') {
      if (lastGameOverState !== world.status) {
        lastGameOverState = world.status;
        if (world.status === 'survived') playWin();
        else playGameOver();
      }
      drawEnd(ctx, world);
    } else {
      if (!paused) {
        let up = keys['w'] || keys['arrowup'] || keys['KeyW'] || keys['ArrowUp'];
        let down = keys['s'] || keys['arrowdown'] || keys['KeyS'] || keys['ArrowDown'];
        let left = keys['a'] || keys['arrowleft'] || keys['KeyA'] || keys['ArrowLeft'];
        let right = keys['d'] || keys['arrowright'] || keys['KeyD'] || keys['ArrowRight'];

        let dx = (right ? 1 : 0) - (left ? 1 : 0);
        let dy = (down ? 1 : 0) - (up ? 1 : 0);

        if (dx !== 0 && dy !== 0) {
          dx *= 0.7071;
          dy *= 0.7071;
        }

        const input = {
          dx,
          dy,
          moveX: dx,
          moveY: dy,
          up: !!up,
          down: !!down,
          left: !!left,
          right: !!right,
          keys
        };

        if (Math.abs(dx) > Math.abs(dy)) {
          if (dx > 0) world.hero.facing = 'right';
          else if (dx < 0) world.hero.facing = 'left';
        } else if (Math.abs(dy) > 0) {
          if (dy > 0) world.hero.facing = 'down';
          else if (dy < 0) world.hero.facing = 'up';
        }

        world = stepWorld(world, dt, input);
      }

      drawWorld(ctx, world, dt);
      drawHUD(ctx, world);

      if (buildGhost) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(canvas.width / 2 - 120, canvas.height - 90, 240, 30);
        ctx.fillStyle = '#ffcc00';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`BUILD MODE: ${buildGhost.toUpperCase()} (Click to Place, B to cycle)`, canvas.width / 2, canvas.height - 70);
        ctx.restore();
      }

      if (paused) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
        ctx.font = '20px sans-serif';
        ctx.fillText('Press P to Resume', canvas.width / 2, canvas.height / 2 + 50);
        ctx.restore();
      }
    }
  }

  requestAnimationFrame(gameLoop);
}

if (!shotParam) requestAnimationFrame(gameLoop);
