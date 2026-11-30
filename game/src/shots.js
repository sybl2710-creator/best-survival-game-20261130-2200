import { createWorld, createRNG } from './world.js';
import { drawWorld, drawHUD, drawTitle, drawEnd, addFloater } from './render.js';

export function stageShot(name, seed = 1) {
  const world = createWorld(seed);
  const cx = world.mapSize / 2;
  const cy = world.mapSize / 2;
  world.hero.x = cx;
  world.hero.y = cy;

  let mode = 'play';

  if (name === 'start') {
    world.timeOfDay = 40;
    world.isNight = false;
    world.hero.x = cx - 2;
    world.hero.y = cy;
    world.buildings = [{ id: 'cf1', kind: 'campfire', x: cx, y: cy, lit: true }];
    mode = 'title';
  } else if (name === 'day') {
    world.timeOfDay = 20;
    world.isNight = false;
    world.hero.health = 95;
    world.hero.hunger = 85;
    world.hero.inventory = { wood: 12, stone: 5, berries: 3, torch: 1, campfireKit: 1 };
    world.hero.x = cx;
    world.hero.y = cy;
    if (world.resources.length > 0) {
      world.resources[0].x = cx + 2;
      world.resources[0].y = cy;
      world.resources[0].kind = 'tree';
    }
    addFloater('+1 Wood', cx + 2, cy - 1);
    mode = 'play';
  } else if (name === 'night') {
    world.timeOfDay = 60;
    world.isNight = true;
    world.hero.health = 80;
    world.hero.hunger = 18;
    world.hero.isTorchLit = true;
    world.hero.x = cx;
    world.hero.y = cy;
    world.buildings = [
      { id: 'cf1', kind: 'campfire', x: cx, y: cy, lit: true },
      { id: 'sh1', kind: 'shelter', x: cx - 3, y: cy - 2 },
      { id: 't1', kind: 'torch', x: cx + 1, y: cy + 1, lit: true }
    ];
    world.wolves = [
      { id: 'w1', x: cx - 4, y: cy + 3, speed: 4, state: 'chase' },
      { id: 'w2', x: cx + 4, y: cy - 3, speed: 4, state: 'chase' }
    ];
    mode = 'play';
  } else if (name === 'end') {
    world.timeOfDay = 0;
    world.isNight = false;
    world.status = 'survived';
    world.dayCount = 5;
    world.score = { daysSurvived: 5, resourcesGathered: 47, wolvesRepelled: 6 };
    world.hero.x = cx;
    world.hero.y = cy;
    world.buildings = [{ id: 'cf1', kind: 'campfire', x: cx, y: cy, lit: true }];
    mode = 'end';
  }

  return { world, mode };
}

export function paintShot(ctx, name, seed = 1) {
  const { world, mode } = stageShot(name, seed);
  const dt = 0.016;

  drawWorld(ctx, world, dt);
  if (mode === 'title') {
    drawTitle(ctx, world);
  } else if (mode === 'play') {
    drawHUD(ctx, world);
  } else if (mode === 'end') {
    drawEnd(ctx, world);
  }

  drawWorld(ctx, world, dt);
  if (mode === 'title') {
    drawTitle(ctx, world);
  } else if (mode === 'play') {
    drawHUD(ctx, world);
  } else if (mode === 'end') {
    drawEnd(ctx, world);
  }

  if (typeof window !== 'undefined') {
    window.__shotReady = true;
  }
}

