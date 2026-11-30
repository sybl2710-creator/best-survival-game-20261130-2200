export function handleShotParam(world) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  world.shotMode = shot;

  if (shot === 'start') {
    world.gameState = 'title';
  } else if (shot === 'day') {
    world.gameState = 'playing';
    world.dayTime = 15; // Day phase
    world.currentDay = 2;
    world.player.health = 100;
    world.player.hunger = 90;
    world.player.inventory.wood = 15;
    world.player.inventory.stone = 10;
    world.player.inventory.berries = 8;
    world.player.inventory.torch = 2;
    world.player.inventory.campfire = 1;

    // Tree mid-chop next to player with "+2 Wood" floating text
    const px = world.player.x;
    const py = world.player.y;
    if (!world.objects.some(o => o.id === 'shot_tree')) {
      world.objects.push({
        id: 'shot_tree',
        type: 'tree',
        x: px + 45,
        y: py - 15,
        health: 25,
        maxHealth: 50,
      });
    }
    if (!world.floatingTexts.some(ft => ft.text === '+2 Wood')) {
      world.addFloatingText('+2 Wood', px + 45, py - 45, '#4ade80');
    }
  } else if (shot === 'night') {
    world.gameState = 'playing';
    world.dayTime = 58; // Night phase
    world.currentDay = 3;
    world.player.health = 80;
    world.player.hunger = 30; // Hunger low (30)

    const px = world.player.x;
    const py = world.player.y;
    // Lit campfire + shelter + torch built near player
    world.objects.push(
      {
        id: 'shot_night_fire',
        type: 'campfire',
        x: px + 60,
        y: py + 20,
        health: 100,
        maxHealth: 100,
        lit: true,
      },
      {
        id: 'shot_night_shelter',
        type: 'shelter',
        x: px - 70,
        y: py - 30,
        health: 200,
        maxHealth: 200,
      },
      {
        id: 'shot_night_torch',
        type: 'torch',
        x: px + 30,
        y: py - 50,
        health: 100,
        maxHealth: 100,
      }
    );

    // 2 ember wolves closing in
    world.wolves = [
      { id: 'w1', x: px + 140, y: py - 80, speed: 120, health: 40 },
      { id: 'w2', x: px - 130, y: py + 90, speed: 120, health: 40 },
    ];
  } else if (shot === 'end') {
    world.gameState = 'victory';
    world.currentDay = 5;
    world.stats.gathered = 54;
    world.stats.built = 8;
  }

  setTimeout(() => {
    window.__shotReady = true;
  }, 100);

  return true;
}
