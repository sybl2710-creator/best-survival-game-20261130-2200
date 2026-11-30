import { CONFIG } from './config.js';
import { World } from './world.js';
import { InputHandler } from './input.js';
import { Renderer } from './render.js';
import { audio } from './audio.js';
import { handleShotParam } from './shots.js';

const canvas = document.getElementById('gameCanvas');
const world = new World(12345);
const input = new InputHandler(canvas);
const renderer = new Renderer(canvas);

const isShotMode = handleShotParam(world);

input.onAction = (action) => {
  if (world.gameState === 'title') {
    world.gameState = 'playing';
    return;
  }
  if ((world.gameState === 'gameover' || world.gameState === 'victory') && input.keys['r']) {
    world.gameState = 'playing';
    world.currentDay = 1;
    world.player.health = CONFIG.playerMaxHealth;
    world.player.hunger = CONFIG.playerMaxHunger;
    world.generateIsland();
    return;
  }
  if (action === 'pause') {
    if (world.gameState === 'playing') world.gameState = 'paused';
    else if (world.gameState === 'paused') world.gameState = 'playing';
  }
  if (action === 'mute') {
    audio.muted = !audio.muted;
  }
  if (action === 'eat') {
    if (world.player.inventory.berries > 0 && world.player.hunger < CONFIG.playerMaxHunger) {
      world.player.inventory.berries--;
      world.player.hunger = Math.min(CONFIG.playerMaxHunger, world.player.hunger + 25);
      audio.playPickup();
      world.addFloatingText('+25 Hunger', world.player.x, world.player.y - 20, '#f97316');
    }
  }
  if (action === 'toggleBuild') {
    const keys = ['campfire', 'shelter', 'torch'];
    const currentBuild = input.buildMode;
    const nextIdx = currentBuild ? (keys.indexOf(currentBuild) + 1) % keys.length : 0;
    input.buildMode = keys[nextIdx];
    world.addFloatingText(`Build: ${input.buildMode.toUpperCase()}`, world.player.x, world.player.y - 20, '#38bdf8');
  }
  if (action === 'click' && world.gameState === 'playing') {
    const camX = world.player.x - CONFIG.canvasWidth / 2;
    const camY = world.player.y - CONFIG.canvasHeight / 2;
    const worldClickX = input.mouse.x + camX;
    const worldClickY = input.mouse.y + camY;

    let acted = false;
    for (let i = world.objects.length - 1; i >= 0; i--) {
      const obj = world.objects[i];
      const dist = Math.hypot(obj.x - worldClickX, obj.y - worldClickY);
      if (dist < 40) {
        acted = true;
        if (obj.type === 'tree') {
          obj.health -= 25;
          audio.playChop();
          world.addFloatingText('+2 Wood', obj.x, obj.y, '#4ade80');
          world.player.inventory.wood = (world.player.inventory.wood || 0) + 2;
          world.stats.gathered += 2;
          if (obj.health <= 0) {
            world.objects.splice(i, 1);
          }
        } else if (obj.type === 'rock') {
          obj.health -= 25;
          audio.playChop();
          world.addFloatingText('+2 Stone', obj.x, obj.y, '#94a3b8');
          world.player.inventory.stone = (world.player.inventory.stone || 0) + 2;
          world.stats.gathered += 2;
          if (obj.health <= 0) {
            world.objects.splice(i, 1);
          }
        } else if (obj.type === 'bush') {
          audio.playPickup();
          world.addFloatingText('+3 Berries', obj.x, obj.y, '#f43f5e');
          world.player.inventory.berries = (world.player.inventory.berries || 0) + 3;
          world.stats.gathered += 3;
          world.objects.splice(i, 1);
        } else if (obj.type === 'campfire' && !obj.lit) {
          obj.lit = true;
          audio.playCraft();
          world.addFloatingText('Lit Campfire', obj.x, obj.y, '#f97316');
        }
        break;
      }
    }

    if (!acted && input.buildMode) {
      const costMap = {
        campfire: { wood: 5, stone: 3 },
        shelter: { wood: 8, stone: 2 },
        torch: { wood: 2, stone: 1 },
      };
      const cost = costMap[input.buildMode];
      if (cost && (world.player.inventory.wood >= cost.wood && world.player.inventory.stone >= cost.stone)) {
        world.player.inventory.wood -= cost.wood;
        world.player.inventory.stone -= cost.stone;
        audio.playCraft();
        world.objects.push({
          id: `built_${Date.now()}`,
          type: input.buildMode,
          x: worldClickX,
          y: worldClickY,
          health: 100,
          maxHealth: 100,
          lit: input.buildMode === 'campfire' || input.buildMode === 'torch',
        });
        world.stats.built++;
        world.addFloatingText(`Built ${input.buildMode}!`, worldClickX, worldClickY, '#facc15');
        input.buildMode = null;
      } else {
        world.addFloatingText('Not enough resources!', world.player.x, world.player.y - 20, '#ef4444');
      }
    }
  }
};

let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (world.gameState === 'playing') {
    let dx = 0;
    let dy = 0;
    if (input.keys['w'] || input.keys['arrowup']) dy -= 1;
    if (input.keys['s'] || input.keys['arrowdown']) dy += 1;
    if (input.keys['a'] || input.keys['arrowleft']) dx -= 1;
    if (input.keys['d'] || input.keys['arrowright']) dx += 1;

    if (dx !== 0 && dy !== 0) {
      dx *= 0.7071;
      dy *= 0.7071;
    }

    world.player.x += dx * CONFIG.playerSpeed * dt;
    world.player.y += dy * CONFIG.playerSpeed * dt;

    const centerX = CONFIG.worldWidth / 2;
    const centerY = CONFIG.worldHeight / 2;
    const distFromCenter = Math.hypot(world.player.x - centerX, world.player.y - centerY);
    if (distFromCenter > 950) {
      const angle = Math.atan2(world.player.y - centerY, world.player.x - centerX);
      world.player.x = centerX + Math.cos(angle) * 950;
      world.player.y = centerY + Math.sin(angle) * 950;
    }

    world.update(dt);
  }

  renderer.render(world);
  input.resetFrame();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
