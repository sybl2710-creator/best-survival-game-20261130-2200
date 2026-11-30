export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  worldWidth: 2400,
  worldHeight: 2400,
  tileSize: 40,
  dayDuration: 75,
  dayPhaseRatio: 0.6,
  winDays: 5,
  playerSpeed: 220,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  hungerDrainRate: 1.2,
  nightHungerMultiplier: 1.6,
  inventorySlots: 5,
};

export const ITEMS = {
  wood: { id: 'wood', name: 'Wood', icon: '🪵', maxStack: 99 },
  stone: { id: 'stone', name: 'Stone', icon: '🪨', maxStack: 99 },
  berries: { id: 'berries', name: 'Berries', icon: '🫐', maxStack: 50 },
  torch: { id: 'torch', name: 'Torch', icon: '🔥', maxStack: 20 },
  campfire: { id: 'campfire', name: 'Campfire Kit', icon: '⛺', maxStack: 10 },
  shelter: { id: 'shelter', name: 'Shelter Kit', icon: '🏠', maxStack: 10 },
};

export const RECIPES = [
  {
    result: 'campfire',
    name: 'Campfire',
    ingredients: { wood: 5, stone: 3 },
  },
  {
    result: 'shelter',
    name: 'Shelter',
    ingredients: { wood: 8, stone: 2 },
  },
  {
    result: 'torch',
    name: 'Torch',
    ingredients: { wood: 2, stone: 1 },
  },
];
