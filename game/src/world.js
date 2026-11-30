// EMBERFALL ISLE - Pure simulation world module (Dependency-free plain JS)

// Seeded RNG (Mulberry32)
export function createRNG(seed) {
  let s = seed | 0;
  return function() {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dist(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// Island & World Generator
export function createWorld(seed = 12345) {
  const rng = createRNG(seed);
  const mapSize = 60; // world units width/height
  
  // Generate tiles (grid or list)
  const tiles = [];
  const radius = 22;
  const centerX = mapSize / 2;
  const centerY = mapSize / 2;

  for (let y = 0; y < mapSize; y++) {
    for (let x = 0; x < mapSize; x++) {
      const d = dist(x, y, centerX, centerY);
      let type = 'sea';
      if (d < radius - 4) {
        type = 'grass';
      } else if (d < radius) {
        type = 'shore';
      }
      tiles.push({ x, y, type });
    }
  }

  // Hero state
  const hero = {
    x: centerX,
    y: centerY,
    vx: 0,
    vy: 0,
    speed: 8,
    health: 100,
    maxHealth: 100,
    hunger: 100,
    maxHunger: 100,
    facing: 'down',
    selectedSlot: 1, // 1: wood, 2: stone, 3: berries, 4: torch, 5: campfireKit
    inventory: {
      wood: 5,
      stone: 3,
      berries: 5,
      torch: 1,
      campfireKit: 1
    },
    isTorchLit: false,
    attackCooldown: 0
  };

  // Resources scattered on island
  const resources = [];
  const resourceCount = { trees: 14, rocks: 10, bushes: 12 };

  // Helper to find random valid grass position
  function randomGrassPos() {
    for (let i = 0; i < 50; i++) {
      const rx = centerX + (rng() * 32 - 16);
      const ry = centerY + (rng() * 32 - 16);
      if (dist(rx, ry, centerX, centerY) < radius - 6) {
        return { x: rx, y: ry };
      }
    }
    return { x: centerX + 2, y: centerY + 2 };
  }

  for (let i = 0; i < resourceCount.trees; i++) {
    const pos = randomGrassPos();
    resources.push({
      id: 'tree_' + i,
      kind: 'tree',
      x: pos.x,
      y: pos.y,
      amount: 3, // wood yield
      maxAmount: 3
    });
  }

  for (let i = 0; i < resourceCount.rocks; i++) {
    const pos = randomGrassPos();
    resources.push({
      id: 'rock_' + i,
      kind: 'rock',
      x: pos.x,
      y: pos.y,
      amount: 3, // stone yield
      maxAmount: 3
    });
  }

  for (let i = 0; i < resourceCount.bushes; i++) {
    const pos = randomGrassPos();
    resources.push({
      id: 'bush_' + i,
      kind: 'bush',
      x: pos.x,
      y: pos.y,
      amount: 3, // berry yield
      maxAmount: 3
    });
  }

  // Wolf den location in the distance (near edge of island)
  const wolfDen = {
    x: centerX + 18,
    y: centerY - 18
  };

  // Buildings placed by player
  const buildings = [];

  // Wolves active in world
  const wolves = [];

  // Clock & Game state (~75s cycle: 45s day, 30s night)
  const world = {
    seed,
    mapSize,
    tiles,
    hero,
    resources,
    buildings,
    wolves,
    wolfDen,
    timeOfDay: 0, // 0 to 75 seconds
    dayDuration: 75,
    dayTime: 45, // first 45s day
    nightTime: 30, // next 30s night
    isNight: false,
    dayCount: 1,
    status: 'playing', // 'playing' | 'survived' | 'fallen'
    score: {
      daysSurvived: 0,
      resourcesGathered: 0,
      wolvesRepelled: 0
    },
    elapsedTotal: 0
  };

  return world;
}

// --- CHUNK_2_MARKER ---

// Gathering helpers
export function gatherNearestResource(world, maxRange = 3.5) {
  const hero = world.hero;
  let nearest = null;
  let minDist = Infinity;

  for (const res of world.resources) {
    if (res.amount <= 0) continue;
    const d = dist(hero.x, hero.y, res.x, res.y);
    if (d < maxRange && d < minDist) {
      minDist = d;
      nearest = res;
    }
  }

  if (nearest) {
    nearest.amount -= 1;
    world.score.resourcesGathered += 1;
    if (nearest.kind === 'tree') {
      hero.inventory.wood += 1;
      return { kind: 'wood', amount: 1, x: nearest.x, y: nearest.y };
    } else if (nearest.kind === 'rock') {
      hero.inventory.stone += 1;
      return { kind: 'stone', amount: 1, x: nearest.x, y: nearest.y };
    } else if (nearest.kind === 'bush') {
      hero.inventory.berries += 1;
      return { kind: 'berries', amount: 1, x: nearest.x, y: nearest.y };
    }
  }
  return null;
}

export function eatBerry(world) {
  const hero = world.hero;
  if (hero.inventory.berries > 0 && hero.hunger < hero.maxHunger) {
    hero.inventory.berries -= 1;
    hero.hunger = clamp(hero.hunger + 25, 0, hero.maxHunger);
    return true;
  }
  return false;
}

export function toggleTorch(world) {
  const hero = world.hero;
  if (hero.inventory.torch > 0) {
    hero.isTorchLit = !hero.isTorchLit;
    return true;
  }
  hero.isTorchLit = false;
  return false;
}

export function craftBuilding(world, type) {
  const hero = world.hero;
  const centerX = world.mapSize / 2;
  const centerY = world.mapSize / 2;
  const radius = 22;

  // Do not place in water/shore
  if (dist(hero.x, hero.y, centerX, centerY) > radius - 5) {
    return false;
  }

  if (type === 'campfire') {
    if (hero.inventory.wood >= 5 && hero.inventory.stone >= 3) {
      hero.inventory.wood -= 5;
      hero.inventory.stone -= 3;
      world.buildings.push({
        id: 'campfire_' + world.buildings.length,
        kind: 'campfire',
        x: hero.x,
        y: hero.y,
        lit: true
      });
      return true;
    }
  } else if (type === 'shelter') {
    if (hero.inventory.wood >= 8) {
      hero.inventory.wood -= 8;
      world.buildings.push({
        id: 'shelter_' + world.buildings.length,
        kind: 'shelter',
        x: hero.x,
        y: hero.y
      });
      return true;
    }
  } else if (type === 'torch') {
    if (hero.inventory.wood >= 1 && hero.inventory.stone >= 1) {
      hero.inventory.wood -= 1;
      hero.inventory.stone -= 1;
      hero.inventory.torch += 1;
      return true;
    }
  }
  return false;
}

// Step simulation function
export function stepWorld(world, dt, input = {}) {
  if (world.status !== 'playing') return world;

  const hero = world.hero;
  const centerX = world.mapSize / 2;
  const centerY = world.mapSize / 2;
  const islandRadius = 22;

  // 1. Hero Movement
  let moveX = 0;
  let moveY = 0;
  if (input.left) moveX -= 1;
  if (input.right) moveX -= -1;
  if (input.up) moveY -= 1;
  if (input.down) moveY -= -1;

  if (moveX !== 0 || moveY !== 0) {
    const len = Math.sqrt(moveX * moveX + moveY * moveY);
    moveX /= len;
    moveY /= len;
    hero.x += moveX * hero.speed * dt;
    hero.y += moveY * hero.speed * dt;

    if (Math.abs(moveX) > Math.abs(moveY)) {
      hero.facing = moveX > 0 ? 'right' : 'left';
    } else {
      hero.facing = moveY > 0 ? 'down' : 'up';
    }
  }

  // Constrain hero to island bounds
  const distFromCenter = dist(hero.x, hero.y, centerX, centerY);
  if (distFromCenter > islandRadius - 2) {
    const angle = Math.atan2(hero.y - centerY, hero.x - centerX);
    hero.x = centerX + Math.cos(angle) * (islandRadius - 2);
    hero.y = centerY + Math.sin(angle) * (islandRadius - 2);
  }

  // 2. Clock & Day/Night Cycle (~75s cycle: 45s day, 30s night)
  world.elapsedTotal += dt;
  world.timeOfDay += dt;

  const prevIsNight = world.isNight;
  world.isNight = world.timeOfDay >= world.dayTime;

  if (world.timeOfDay >= world.dayDuration) {
    world.timeOfDay = 0;
    world.dayCount += 1;
    world.score.daysSurvived += 1;
  }

  // Win condition: dawn of day 5 (dayCount reaches 5)
  if (world.dayCount >= 5) {
    world.status = 'survived';
    return world;
  }

  // 3. Hunger & Health
  const hungerDrainRate = world.isNight ? 0.8 : 0.4;
  hero.hunger = clamp(hero.hunger - hungerDrainRate * dt, 0, hero.maxHunger);

  if (hero.hunger <= 0) {
    hero.health = clamp(hero.health - 5 * dt, 0, hero.maxHealth);
  } else {
    // Check campfire regen
    let nearCampfire = false;
    for (const b of world.buildings) {
      if (b.kind === 'campfire' && b.lit && dist(hero.x, hero.y, b.x, b.y) < 5) {
        nearCampfire = true;
        break;
      }
    }
    if (nearCampfire && hero.health < hero.maxHealth) {
      hero.health = clamp(hero.health + 3 * dt, 0, hero.maxHealth);
    }
  }

  if (hero.health <= 0) {
    world.status = 'fallen';
    return world;
  }

  // 4. Wolf Spawning & AI
  // Spawn wolves at dusk
  const targetWolfCount = world.isNight ? world.dayCount : 0;
  while (world.wolves.length < targetWolfCount) {
    world.wolves.push({
      id: 'wolf_' + Math.random(),
      x: world.wolfDen.x + (Math.random() * 4 - 2),
      y: world.wolfDen.y + (Math.random() * 4 - 2),
      speed: 5.5,
      state: 'chase' // chase, flee, bite
    });
  }
  if (!world.isNight) {
    // Clear wolves during day
    world.wolves.length = 0;
  }

  // Wolf update loop
  for (const wolf of world.wolves) {
    const dToHero = dist(wolf.x, wolf.y, hero.x, hero.y);

    // Check if scared off by campfire or lit torch
    let scared = false;
    if (hero.isTorchLit && dToHero < 5) {
      scared = true;
    }
    for (const b of world.buildings) {
      if (b.kind === 'campfire' && b.lit && dist(wolf.x, wolf.y, b.x, b.y) < 5) {
        scared = true;
        break;
      }
    }

    if (scared) {
      // Flee away from hero / campfire
      const angle = Math.atan2(wolf.y - hero.y, wolf.x - hero.x);
      wolf.x += Math.cos(angle) * wolf.speed * dt;
      wolf.y += Math.sin(angle) * wolf.speed * dt;
      wolf.state = 'flee';
    } else {
      // Chase hero
      const angle = Math.atan2(hero.y - wolf.y, hero.x - wolf.x);
      wolf.x += Math.cos(angle) * wolf.speed * dt;
      wolf.y += Math.sin(angle) * wolf.speed * dt;
      wolf.state = 'chase';

      // Bite on contact
      if (dToHero < 1.5) {
        hero.health = clamp(hero.health - 15 * dt, 0, hero.maxHealth);
        world.score.wolvesRepelled += 0.01; // incremental scoring
      }
    }
  }

  return world;
}

