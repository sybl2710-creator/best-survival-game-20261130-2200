import { CONFIG } from './config.js';
import { Random } from './random.js';

export class World {
  constructor(seed = 42) {
    this.player = {
      x: CONFIG.worldWidth / 2,
      y: CONFIG.worldHeight / 2,
      radius: 16,
      health: CONFIG.playerMaxHealth,
      maxHealth: CONFIG.playerMaxHealth,
      hunger: CONFIG.playerMaxHunger,
      maxHunger: CONFIG.playerMaxHunger,
      inventory: {
        wood: 12,
        stone: 8,
        berries: 5,
        torch: 2,
        campfire: 1,
      },
      facing: 'down',
    };

    this.objects = [];
    this.wolves = [];
    this.floatingTexts = [];
    this.dayTime = 0;
    this.currentDay = 1;
    this.gameState = 'title';
    this.shotMode = null;
    this.stats = {
      gathered: 0,
      built: 0,
      wolvesRepelled: 0,
    };

    this.rng = new Random(seed);
    this.generateIsland();
  }

  generateIsland() {
    this.objects = [];
    this.wolves = [];
    const centerX = CONFIG.worldWidth / 2;
    const centerY = CONFIG.worldHeight / 2;

    this.objects.push({
      id: 'obj_start_fire',
      type: 'campfire',
      x: centerX + 60,
      y: centerY,
      health: 100,
      maxHealth: 100,
      lit: true,
    });

    this.objects.push({
      id: 'obj_start_shelter',
      type: 'shelter',
      x: centerX - 80,
      y: centerY - 40,
      health: 200,
      maxHealth: 200,
    });

    for (let i = 0; i < 60; i++) {
      const angle = this.rng.range(0, Math.PI * 2);
      const dist = this.rng.range(150, 950);
      const x = centerX + Math.cos(angle) * dist;
      const y = centerY + Math.sin(angle) * dist;
      const typeList = ['tree', 'tree', 'rock', 'bush'];
      const type = this.rng.choice(typeList);
      const maxHealth = type === 'tree' ? 50 : type === 'rock' ? 70 : 20;
      this.objects.push({
        id: `obj_${i}`,
        type,
        x,
        y,
        health: maxHealth,
        maxHealth,
      });
    }
  }

  addFloatingText(text, x, y, color = '#4ade80') {
    this.floatingTexts.push({ text, x, y, alpha: 1.0, color });
  }

  update(dt) {
    if (this.gameState !== 'playing') return;

    this.dayTime += dt;
    if (this.dayTime >= CONFIG.dayDuration) {
      this.dayTime = 0;
      this.currentDay++;
      if (this.currentDay > CONFIG.winDays) {
        this.gameState = 'victory';
        return;
      }
    }

    const isNight = (this.dayTime / CONFIG.dayDuration) > CONFIG.dayPhaseRatio;

    const hungerDrain = CONFIG.hungerDrainRate * (isNight ? CONFIG.nightHungerMultiplier : 1.0) * dt;
    this.player.hunger = Math.max(0, this.player.hunger - hungerDrain);

    if (this.player.hunger <= 0) {
      this.player.health -= 5 * dt;
    }

    let nearCampfire = false;
    for (const obj of this.objects) {
      if (obj.type === 'campfire' && obj.lit) {
        const dx = obj.x - this.player.x;
        const dy = obj.y - this.player.y;
        if (Math.hypot(dx, dy) < 140) {
          nearCampfire = true;
          break;
        }
      }
    }

    if (nearCampfire && this.player.health < this.player.maxHealth) {
      this.player.health = Math.min(this.player.maxHealth, this.player.health + 8 * dt);
    }

    if (this.player.health <= 0) {
      this.gameState = 'gameover';
      return;
    }

    if (isNight) {
      const targetWolvesCount = Math.min(6, this.currentDay + 1);
      if (this.wolves.length < targetWolvesCount && Math.random() < 0.05) {
        const angle = this.rng.range(0, Math.PI * 2);
        const dist = 600;
        this.wolves.push({
          id: `wolf_${Date.now()}_${Math.random()}`,
          x: this.player.x + Math.cos(angle) * dist,
          y: this.player.y + Math.sin(angle) * dist,
          speed: 110 + this.currentDay * 10,
          health: 40,
        });
      }
    } else {
      this.wolves = [];
    }

    for (let i = this.wolves.length - 1; i >= 0; i--) {
      const wolf = this.wolves[i];
      const dx = this.player.x - wolf.x;
      const dy = this.player.y - wolf.y;
      const dist = Math.hypot(dx, dy);

      let scared = false;
      for (const obj of this.objects) {
        if ((obj.type === 'campfire' && obj.lit) || obj.type === 'torch') {
          if (Math.hypot(obj.x - wolf.x, obj.y - wolf.y) < 110) {
            scared = true;
            break;
          }
        }
      }

      if (scared) {
        wolf.x -= (dx / (dist || 1)) * wolf.speed * dt * 0.8;
        wolf.y -= (dy / (dist || 1)) * wolf.speed * dt * 0.8;
      } else if (dist > 20) {
        wolf.x += (dx / dist) * wolf.speed * dt;
        wolf.y += (dy / dist) * wolf.speed * dt;
      }

      if (dist < 28) {
        this.player.health -= 15 * dt;
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 25 * dt;
      if (!this.shotMode) {
        ft.alpha -= 0.8 * dt;
        if (ft.alpha <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      } else {
        ft.alpha = 1.0;
      }
    }
  }
}
