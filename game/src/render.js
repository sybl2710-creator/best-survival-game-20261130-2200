import { CONFIG, ITEMS } from './config.js';
import { World } from './world.js';

export class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
  }

  render(world) {
    const { ctx } = this;
    ctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

    if (world.gameState === 'title') {
      this.renderTitleScreen();
      return;
    }

    const camX = world.player.x - CONFIG.canvasWidth / 2;
    const camY = world.player.y - CONFIG.canvasHeight / 2;

    ctx.save();
    ctx.translate(-camX, -camY);

    this.renderIslandAndTerrain();
    this.renderObjects(world);
    this.renderWolves(world);
    this.renderPlayer(world);
    this.renderFloatingTexts(world);

    ctx.restore();

    this.renderLightingOverlay(world);
    this.renderHUD(world);

    if (world.gameState === 'gameover' || world.gameState === 'victory') {
      this.renderEndScreen(world);
    } else if (world.gameState === 'paused') {
      this.renderPauseScreen();
    }
  }

  renderIslandAndTerrain() {
    const { ctx } = this;
    ctx.fillStyle = '#0284c7'; // bright daylight sea
    ctx.fillRect(0, 0, CONFIG.worldWidth, CONFIG.worldHeight);

    const centerX = CONFIG.worldWidth / 2;
    const centerY = CONFIG.worldHeight / 2;
    const radius = 1000;

    const grad = ctx.createRadialGradient(centerX, centerY, 100, centerX, centerY, radius);
    grad.addColorStop(0, '#84cc16'); // lush bright grass
    grad.addColorStop(0.5, '#65a30d');
    grad.addColorStop(0.85, '#d97706'); // warm sand shore
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Note: Diagonal line artifact has been removed.
  }

  renderObjects(world) {
    const { ctx } = this;
    for (const obj of world.objects) {
      ctx.save();
      ctx.translate(obj.x, obj.y);

      if (obj.type === 'tree') {
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(-8, -10, 16, 20);
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(0, -20, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(-8, -24, 16, 0, Math.PI * 2);
        ctx.fill();
      } else if (obj.type === 'rock') {
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.roundRect(-18, -14, 36, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.roundRect(-10, -10, 20, 16, 4);
        ctx.fill();
      } else if (obj.type === 'bush') {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(-10, 0, 14, 0, Math.PI * 2);
        ctx.arc(10, 0, 14, 0, Math.PI * 2);
        ctx.arc(0, -10, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f43f5e';
        [-8, 6, 0].forEach((bx, i) => {
          ctx.beginPath();
          ctx.arc(bx, -6 + (i * 4), 4, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (obj.type === 'campfire') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-14, -6, 28, 12);
        ctx.fillRect(-6, -14, 12, 28);
        if (obj.lit) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(0, -10, 14 + Math.sin(Date.now() * 0.01) * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(0, -12, 8 + Math.cos(Date.now() * 0.015) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (obj.type === 'shelter') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-25, -20, 50, 40);
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.moveTo(-32, -20);
        ctx.lineTo(0, -45);
        ctx.lineTo(32, -20);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(-10, -5, 20, 25);
      } else if (obj.type === 'torch') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-3, -15, 6, 30);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(0, -18, 10 + Math.sin(Date.now() * 0.012) * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  renderWolves(world) {
    const { ctx } = this;
    for (const wolf of world.wolves) {
      ctx.save();
      ctx.translate(wolf.x, wolf.y);

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body (larger)
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(18, -8, 14, 0, Math.PI * 2);
      ctx.fill();

      // Ears
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.moveTo(14, -20);
      ctx.lineTo(18, -12);
      ctx.lineTo(22, -20);
      ctx.fill();

      // Bright glowing red eyes
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(22, -10, 4, 0, Math.PI * 2);
      ctx.arc(14, -10, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Ember particles around wolf
      ctx.fillStyle = '#f97316';
      [-15, 5, 25].forEach((ex, i) => {
        ctx.beginPath();
        ctx.arc(ex + Math.sin(Date.now() * 0.02 + i) * 6, -15 + (i * 4), 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }
  }

  renderPlayer(world) {
    const { ctx } = this;
    const p = world.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Shadow under hero
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, p.radius + 2, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Orange cloak (bigger, distinct)
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    // Hood / upper body
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(0, -6, 13, 0, Math.PI * 2);
    ctx.fill();

    // Visible face / eyes
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, -8, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-3, -10, 2, 2);
    ctx.fillRect(1, -10, 2, 2);

    ctx.restore();
  }

  renderFloatingTexts(world) {
    const { ctx } = this;
    ctx.font = 'bold 16px sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000000';
    for (const ft of world.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = ft.alpha;
      ctx.fillStyle = ft.color || '#facc15';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  renderLightingOverlay(world) {
    const { ctx } = this;
    const cycleRatio = world.dayTime / CONFIG.dayDuration;
    const isNight = cycleRatio > CONFIG.dayPhaseRatio;

    // Draw moon and stars in sky during night or late dusk
    if (cycleRatio > CONFIG.dayPhaseRatio - 0.15) {
      ctx.save();
      const skyAlpha = isNight ? 1.0 : ((cycleRatio - (CONFIG.dayPhaseRatio - 0.15)) / 0.15);
      ctx.globalAlpha = skyAlpha;

      // Stars
      ctx.fillStyle = '#fef08a';
      const starCoords = [
        [150, 80], [320, 120], [600, 70], [850, 140], [1050, 90],
        [200, 220], [500, 190], [780, 230], [1120, 180], [90, 300]
      ];
      starCoords.forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Moon
      const moonX = CONFIG.canvasWidth - 160;
      const moonY = 100;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0a0e1a'; // crescent shadow
      ctx.beginPath();
      ctx.arc(moonX - 10, moonY - 4, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    if (!isNight && cycleRatio < CONFIG.dayPhaseRatio - 0.1) return;

    const darkAlpha = isNight ? 0.50 : ((cycleRatio - (CONFIG.dayPhaseRatio - 0.1)) / 0.1) * 0.50;

    const offCanvas = document.createElement('canvas');
    offCanvas.width = CONFIG.canvasWidth;
    offCanvas.height = CONFIG.canvasHeight;
    const offCtx = offCanvas.getContext('2d');

    offCtx.fillStyle = `rgba(10, 14, 26, ${darkAlpha})`;
    offCtx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

    offCtx.globalCompositeOperation = 'destination-out';

    const camX = world.player.x - CONFIG.canvasWidth / 2;
    const camY = world.player.y - CONFIG.canvasHeight / 2;

    const punchLight = (wx, wy, radius) => {
      const sx = wx - camX;
      const sy = wy - camY;
      const grad = offCtx.createRadialGradient(sx, sy, 10, sx, sy, radius);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      offCtx.fillStyle = grad;
      offCtx.beginPath();
      offCtx.arc(sx, sy, radius, 0, Math.PI * 2);
      offCtx.fill();
    };

    punchLight(world.player.x, world.player.y, 240);

    for (const obj of world.objects) {
      if ((obj.type === 'campfire' && obj.lit) || obj.type === 'torch') {
        punchLight(obj.x, obj.y, 320);
      }
    }

    ctx.drawImage(offCanvas, 0, 0);
  }

  renderHUD(world) {
    const { ctx } = this;
    const p = world.player;

    ctx.fillStyle = 'rgba(20, 16, 14, 0.85)';
    ctx.strokeStyle = '#443228';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(20, 20, 350, 95, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#f3efe6';

    ctx.fillText(`DAY ${world.currentDay} / ${CONFIG.winDays}`, 35, 45);

    ctx.fillText('HP', 35, 70);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(105, 58, 225, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(105, 58, (p.health / p.maxHealth) * 225, 14);

    ctx.fillStyle = '#f3efe6';
    ctx.fillText('HUNGER', 35, 98);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(105, 86, 225, 14);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(105, 86, (p.hunger / p.maxHunger) * 225, 14);

    const barWidth = CONFIG.inventorySlots * 64 + 20;
    const barX = (CONFIG.canvasWidth - barWidth) / 2;
    const barY = CONFIG.canvasHeight - 80;

    ctx.fillStyle = 'rgba(20, 16, 14, 0.9)';
    ctx.strokeStyle = '#573d31';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barWidth, 64, 10);
    ctx.fill();
    ctx.stroke();

    const keys = ['wood', 'stone', 'berries', 'torch', 'campfire'];
    keys.forEach((key, i) => {
      const slotX = barX + 10 + i * 64;
      const slotY = barY + 8;
      const item = ITEMS[key];
      const count = p.inventory[key] || 0;

      ctx.strokeStyle = '#785b48';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(40, 32, 28, 0.8)';
      ctx.beginPath();
      ctx.roundRect(slotX, slotY, 48, 48, 6);
      ctx.fill();
      ctx.stroke();

      if (item) {
        ctx.font = '22px sans-serif';
        ctx.fillText(item.icon, slotX + 12, slotY + 32);
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.fillText(count.toString(), slotX + 28, slotY + 42);
      }
    });

    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#d4d4d8';
    ctx.fillText('WASD: Move | Click: Gather/Attack | Q: Eat Berries | B: Build | P: Pause', CONFIG.canvasWidth - 520, 30);
  }

  renderTitleScreen() {
    const { ctx } = this;
    const w = CONFIG.canvasWidth;
    const h = CONFIG.canvasHeight;

    // 1. Warm orange-to-purple sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#2e1065'); // deep purple
    skyGrad.addColorStop(0.4, '#7c2d12'); // deep orange-red
    skyGrad.addColorStop(0.7, '#ea580c'); // bright orange
    skyGrad.addColorStop(1, '#fde047'); // yellow sunset horizon
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Low sun with glow
    const sunX = w * 0.75;
    const sunY = h * 0.55;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 120);
    sunGlow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    sunGlow.addColorStop(0.5, 'rgba(249, 115, 22, 0.5)');
    sunGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 35, 0, Math.PI * 2);
    ctx.fill();

    // 3. Dark sea band at bottom
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, h * 0.7, w, h * 0.3);

    // 4. Island silhouette with palm/tree shapes
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.75);
    ctx.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.6, h * 0.72);
    ctx.quadraticCurveTo(w * 0.8, h * 0.68, w, h * 0.75);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Tree silhouettes on island
    [0.15, 0.22, 0.65, 0.75, 0.82].forEach((ratio, i) => {
      const tx = w * ratio;
      const ty = h * 0.7;
      ctx.fillStyle = '#111827';
      ctx.fillRect(tx - 4, ty - 30, 8, 30);
      ctx.beginPath();
      ctx.arc(tx, ty - 35, 20 + (i % 2) * 5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 5. Lit campfire glow and hero figure near it on title screen
    const fireX = w * 0.45;
    const fireY = h * 0.78;
    const fireGlow = ctx.createRadialGradient(fireX, fireY, 5, fireX, fireY, 100);
    fireGlow.addColorStop(0, 'rgba(249, 115, 22, 0.8)');
    fireGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = fireGlow;
    ctx.beginPath();
    ctx.arc(fireX, fireY, 100, 0, Math.PI * 2);
    ctx.fill();

    // Campfire logs & fire
    ctx.fillStyle = '#78350f';
    ctx.fillRect(fireX - 12, fireY - 4, 24, 8);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(fireX, fireY - 8, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(fireX, fireY - 10, 6, 0, Math.PI * 2);
    ctx.fill();

    // Hero figure near campfire
    const heroX = fireX - 45;
    const heroY = fireY + 5;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(heroX, heroY + 8, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(heroX, heroY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(heroX, heroY - 4, 10, 0, Math.PI * 2);
    ctx.fill();

    // Subtle vertical gradient scrim (transparent at the top, dark only near the bottom behind the text)
    const scrimGrad = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.85);
    scrimGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
    scrimGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.3)');
    scrimGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, 0, w, h);

    // Title text on top
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 12;

    ctx.font = 'bold 58px sans-serif';
    ctx.fillStyle = '#ea580c';
    ctx.fillText('EMBERFALL ISLE', w / 2, h / 2 - 50);

    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#fed7aa';
    ctx.fillText('Survive 5 volcanic cycles against hunger and ember wolves.', w / 2, h / 2 + 10);

    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#facc15';
    ctx.fillText('CLICK ANYWHERE TO START SURVIVAL', w / 2, h / 2 + 80);

    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
  }

  renderPauseScreen() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('PAUSED', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#a1a1aa';
    ctx.fillText('Press P to Resume', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2 + 50);
    ctx.textAlign = 'left';
  }

  renderEndScreen(world) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(10, 8, 7, 0.85)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

    ctx.textAlign = 'center';
    const isWin = world.gameState === 'victory';

    ctx.font = 'bold 48px sans-serif';
    ctx.fillStyle = isWin ? '#4ade80' : '#ef4444';
    ctx.fillText(isWin ? 'DAWN OF DAY 5 — YOU SURVIVED' : 'YOU HAVE FALLEN', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2 - 60);

    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#f3efe6';
    ctx.fillText(`Days Survived: ${world.currentDay} | Gathered: ${world.stats.gathered} | Built: ${world.stats.built}`, CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2);

    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#facc15';
    ctx.fillText('PRESS R TO RESTART', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2 + 60);
    ctx.textAlign = 'left';
  }
}
